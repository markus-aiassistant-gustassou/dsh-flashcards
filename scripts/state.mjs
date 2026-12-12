#!/usr/bin/env node
/**
 * Leitura e escrita do progresso sem abrir o painel.
 *
 * Uso:
 *   node scripts/state.mjs path
 *   node scripts/state.mjs show
 *   node scripts/state.mjs summary
 *   node scripts/state.mjs temas
 *   node scripts/state.mjs add --materia Matemática --tema Porcentagem \
 *     [--tag "Matemática - Porcentagem"] --pergunta "..." --resposta "..." \
 *     [--dica "..."] [--dica2 "..."] [--causa conceito|conta|leitura] [--variacao <id>]
 *   node scripts/state.mjs resultado --tag "Química orgânica - funções oxigenadas" \
 *     [--acertos 2] [--erros 1]
 *   node scripts/state.mjs nivel --tag "Óptica geométrica - espelho plano" --nivel 4
 *   node scripts/state.mjs respread [--dry-run]
 *   node scripts/state.mjs imagens
 *   node scripts/state.mjs mode
 *   node scripts/state.mjs mode on|off
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createStore } from '../lib/store.js';
import { createSettings } from '../lib/settings.js';
import { dataDir, legacyStateFile } from '../lib/paths.js';
import { STATE_VERSION, normalizeState } from '../lib/merge.js';
import { allCards, respread, summarize, themeRanking, todayISO } from '../lib/logic.js';
import { buildCard } from '../lib/card.js';
import { normalizeSubmission, resolverVariacao } from '../lib/submit.js';
import { normalizeResult, renameStoredTheme, setThemeLevel, submitResult } from '../lib/results.js';
import { applyThemeResult, cleanTag, mergeThemeInto, themeKey } from '../lib/themes.js';
import { imageInventory } from '../lib/images.js';
import { listBackups, readBackup, saveSafetyCopy } from '../lib/backup.js';

const settings = createSettings(dataDir());
const store = createStore(dataDir(), { legacyFile: legacyStateFile(), timeZone: settings.timeZone });
const [, , command, ...rest] = process.argv;

function arg(name) {
  const index = rest.indexOf('--' + name);
  return index >= 0 ? rest[index + 1] : undefined;
}

function text(name, fallback) {
  const value = arg(name);
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

function vazio() {
  return { version: STATE_VERSION, progress: {}, cards: [], deleted: [], themes: {}, daily: {} };
}

async function main() {
  if (command === 'path') {
    console.log(store.file);
    return;
  }
  if (command === 'show') {
    console.log(JSON.stringify(await store.read(), null, 2));
    return;
  }
  if (command === 'summary') {
    const state = (await store.read()) ?? vazio();
    console.log(JSON.stringify(summarize(state, todayISO(settings.timeZone), { limit: settings.dailyLimit }), null, 2));
    return;
  }
  if (command === 'temas') {
    const state = (await store.read()) ?? vazio();
    const temas = themeRanking(state.themes, allCards(state), state.progress, todayISO(settings.timeZone));
    console.log(JSON.stringify({ ok: true, temas }, null, 2));
    return;
  }
  if (command === 'imagens') {
    const state = (await store.read()) ?? vazio();
    const inventario = await imageInventory(path.join(dataDir(), 'images'), allCards(state, { includeHidden: true }));
    console.log(JSON.stringify({ ok: true, ...inventario }, null, 2));
    return;
  }
  if (command === 'backups') {
    const lista = await listBackups(dataDir());
    console.log(JSON.stringify({ ok: true, ...lista }, null, 2));
    return;
  }
  if (command === 'restaurar') {
    const nome = text('de', '');
    if (nome === '') {
      console.error('informe --de <nome do backup>');
      process.exitCode = 2;
      return;
    }
    try {
      const backup = await readBackup(dataDir(), nome);
      let data;
      try {
        data = JSON.parse(backup.text);
      } catch (error) {
        throw new Error('o backup nao e um JSON valido');
      }
      if (!data || data.app !== 'dsh-flashcards' || typeof data.version !== 'number') {
        throw new Error('o arquivo nao parece um backup do dsh-flashcards');
      }
      const atual = await fs.readFile(store.file, 'utf8').catch(() => null);
      if (atual !== null) await saveSafetyCopy(dataDir(), atual, new Date().toISOString());
      const saved = await store.write(normalizeState(data));
      console.log(JSON.stringify({
        ok: true,
        restaurado: nome,
        version: saved.version,
        savedAt: saved.savedAt,
      }, null, 2));
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'nao consegui restaurar');
      process.exitCode = 2;
    }
    return;
  }
  if (command === 'mode') {
    const action = rest[0];
    if (action === 'on' || action === 'off') {
      const saved = await settings.setSubmitFromChats(action === 'on');
      console.log(JSON.stringify({ ok: true, ...saved }, null, 2));
      return;
    }
    console.log(JSON.stringify({ ok: true, ...(await settings.load()) }, null, 2));
    return;
  }
  if (command === 'add') {
    let clean;
    try {
      clean = normalizeSubmission({
        materia: text('materia', 'Geral'),
        tema: text('tema', 'Sem tema'),
        tag: arg('tag'),
        pergunta: text('pergunta', ''),
        resposta: text('resposta', ''),
        dica: text('dica', ''),
        dica2: text('dica2', ''),
        tipo: arg('tipo'),
        referencia: arg('referencia'),
        causa: arg('causa'),
        variacaoDe: arg('variacao'),
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    let card = null;
    let saved;
    try {
      saved = await store.mutate((state) => {
        const cards = Array.isArray(state.cards) ? state.cards : [];
        const resolvida = resolverVariacao(state, clean);
        const base = resolvida.clean;
        card = buildCard(base, cards, new Date(), {
          prefix: base.variacaoDe ? 'Variacao' : 'Extra',
          origem: 'manual',
        });
        const themes = applyThemeResult(state.themes, {
          tag: card.tag,
          acertos: 0,
          erros: 0,
          causa: card.causaOriginal,
          at: card.at,
        });
        return { ...state, version: STATE_VERSION, cards: cards.concat(card), themes };
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    console.log(JSON.stringify({ ok: true, card, savedAt: saved.savedAt }, null, 2));
    return;
  }
  if (command === 'resultado') {
    let clean;
    try {
      clean = normalizeResult({
        tag: text('tag', ''),
        acertos: arg('acertos'),
        erros: arg('erros'),
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    const saved = await submitResult({ store, input: clean });
    console.log(JSON.stringify({
      ok: true,
      tema: saved.theme.label,
      nivel: saved.theme.level,
      acertos: saved.theme.hits,
      erros: saved.theme.misses,
    }, null, 2));
    return;
  }
  if (command === 'renomear') {
    let saved;
    try {
      saved = await renameStoredTheme({
        store,
        tag: text('tag', ''),
        novo: text('novo', ''),
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    console.log(JSON.stringify({
      ok: true,
      tema: saved.theme.label,
      nivel: saved.theme.level,
      cartoes: saved.cards,
    }, null, 2));
    return;
  }
  if (command === 'mesclar') {
    const de = text('de', '');
    const para = text('para', '');
    let resultado;
    try {
      const stamp = new Date().toISOString();
      await store.mutate((state) => {
        const fromKey = themeKey(cleanTag(de));
        const intoKey = themeKey(cleanTag(para));
        const cards = allCards(state, { includeHidden: true });
        const r = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, stamp);
        resultado = { fromKey, intoKey, cartoes: r.count, tema: r.themes[intoKey] || null };
        return { ...state, version: STATE_VERSION, themes: r.themes, themeDeleted: r.themeDeleted, tags: r.tags };
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    console.log(JSON.stringify({
      ok: true,
      juntou: de,
      em: resultado.tema ? resultado.tema.label : para,
      nivel: resultado.tema ? resultado.tema.level : null,
      cartoes: resultado.cartoes,
    }, null, 2));
    return;
  }
  if (command === 'nivel') {
    let saved;
    try {
      saved = await setThemeLevel({
        store,
        tag: text('tag', ''),
        nivel: arg('nivel'),
      });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'dados invalidos');
      process.exitCode = 2;
      return;
    }
    console.log(JSON.stringify({ ok: true, tema: saved.theme.label, nivel: saved.theme.level }, null, 2));
    return;
  }
  if (command === 'respread') {
    const dry = rest.includes('--dry-run') || rest.includes('--dry');
    const today = todayISO(settings.timeZone);
    if (dry) {
      const state = (await store.read()) ?? vazio();
      const result = respread(state, { zone: settings.timeZone, today });
      const progress = result.state.progress || {};
      const rows = Object.keys(progress).map((id) => ({
        id,
        nextDue: progress[id].nextDue,
        answeredOn: progress[id].answeredOn,
        streak: progress[id].streak,
      }));
      console.log(JSON.stringify({ ok: true, dryRun: true, today, changes: result.changes, rows }, null, 2));
      return;
    }
    let changes = [];
    const saved = await store.mutate((state) => {
      const result = respread(state, { zone: settings.timeZone, today });
      changes = result.changes;
      return { ...result.state, version: STATE_VERSION };
    });
    console.log(JSON.stringify({ ok: true, dryRun: false, today, changes, savedAt: saved.savedAt }, null, 2));
    return;
  }
  console.error('comandos: path, show, summary, temas, add, resultado --tag ... [--acertos N] [--erros N], nivel --tag ... --nivel 0..5, renomear --tag ... --novo ..., mesclar --de "..." --para "...", respread [--dry-run], imagens, backups, restaurar --de <nome>, mode on|off');
  process.exitCode = 2;
}

main().catch((error) => {
  console.error('falhou:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
