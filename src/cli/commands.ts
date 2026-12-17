import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Store, SavedState } from '../host/store.ts';
import type { createSettings } from '../host/settings.ts';
import type { BuiltCard } from '../host/card.ts';
import type { Submission } from '../host/submit.ts';
import type { RespreadChange } from '../shared/logic.ts';
import type { ArgReader } from './parse.ts';
import { STATE_VERSION, emptyState, normalizeState } from '../shared/merge.ts';
import { allCards, respread, summarize, themeRanking, todayISO } from '../shared/logic.ts';
import { buildCard } from '../host/card.ts';
import { normalizeSubmission, resolverVariacao } from '../host/submit.ts';
import { normalizeResult, renameStoredTheme, setThemeLevel, submitResult } from '../host/results.ts';
import { applyThemeResult, cleanTag, mergeThemeInto, themeKey } from '../shared/themes.ts';
import { imageInventory } from '../host/images.ts';
import { listBackups, readBackup, saveSafetyCopy } from '../host/backup.ts';
import { isRecord } from '../shared/state-types.ts';

/** Dependencias compartilhadas pelos subcomandos. */
export interface CliCommandContext {
  readonly command: string | undefined;
  readonly rest: readonly string[];
  readonly args: ArgReader;
  readonly store: Store;
  readonly settings: ReturnType<typeof createSettings>;
  readonly dir: string;
}

interface MergeOutcome {
  fromKey: string;
  intoKey: string;
  cartoes: number;
  tema: { label: string; level: number } | null;
}

/** Mensagem de erro de validacao do comando, com o mesmo codigo de saida 2. */
function reportInvalid(error: unknown, fallback: string): void {
  console.error(error instanceof Error ? error.message : fallback);
  process.exitCode = 2;
}

async function commandRestore(ctx: CliCommandContext): Promise<void> {
  const nome = ctx.args.text('de', '');
  if (nome === '') {
    console.error('informe --de <nome do backup>');
    process.exitCode = 2;
    return;
  }
  try {
    const backup = await readBackup(ctx.dir, nome);
    let data: unknown;
    try {
      data = JSON.parse(backup.text);
    } catch (error) {
      throw new Error('o backup nao e um JSON valido', { cause: error });
    }
    if (!isRecord(data) || data.app !== 'dsh-flashcards' || typeof data.version !== 'number') {
      throw new Error('o arquivo nao parece um backup do dsh-flashcards');
    }
    const atual = await fs.readFile(ctx.store.file, 'utf8').catch(() => null);
    if (atual !== null) await saveSafetyCopy(ctx.dir, atual, new Date().toISOString());
    const saved = await ctx.store.write(normalizeState(data));
    console.log(JSON.stringify({
      ok: true,
      restaurado: nome,
      version: saved.version,
      savedAt: saved.savedAt,
    }, null, 2));
  } catch (error) {
    reportInvalid(error, 'nao consegui restaurar');
  }
}

async function commandAdd(ctx: CliCommandContext): Promise<void> {
  let clean: Submission;
  try {
    clean = normalizeSubmission({
      materia: ctx.args.text('materia', 'Geral'),
      tema: ctx.args.text('tema', 'Sem tema'),
      tag: ctx.args.arg('tag'),
      pergunta: ctx.args.text('pergunta', ''),
      resposta: ctx.args.text('resposta', ''),
      dica: ctx.args.text('dica', ''),
      dica2: ctx.args.text('dica2', ''),
      tipo: ctx.args.arg('tipo'),
      referencia: ctx.args.arg('referencia'),
      causa: ctx.args.arg('causa'),
      variacaoDe: ctx.args.arg('variacao'),
    });
  } catch (error) {
    reportInvalid(error, 'dados invalidos');
    return;
  }
  let card: BuiltCard | null = null;
  let saved: SavedState;
  try {
    saved = await ctx.store.mutate((state) => {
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
    reportInvalid(error, 'dados invalidos');
    return;
  }
  console.log(JSON.stringify({ ok: true, card, savedAt: saved.savedAt }, null, 2));
}

async function commandResult(ctx: CliCommandContext): Promise<void> {
  let clean: ReturnType<typeof normalizeResult>;
  try {
    clean = normalizeResult({
      tag: ctx.args.text('tag', ''),
      acertos: ctx.args.arg('acertos'),
      erros: ctx.args.arg('erros'),
    });
  } catch (error) {
    reportInvalid(error, 'dados invalidos');
    return;
  }
  const saved = await submitResult({ store: ctx.store, input: clean });
  console.log(JSON.stringify({
    ok: true,
    tema: saved.theme.label,
    nivel: saved.theme.level,
    acertos: saved.theme.hits,
    erros: saved.theme.misses,
  }, null, 2));
}

async function commandRename(ctx: CliCommandContext): Promise<void> {
  let saved: Awaited<ReturnType<typeof renameStoredTheme>>;
  try {
    saved = await renameStoredTheme({
      store: ctx.store,
      tag: ctx.args.text('tag', ''),
      novo: ctx.args.text('novo', ''),
    });
  } catch (error) {
    reportInvalid(error, 'dados invalidos');
    return;
  }
  console.log(JSON.stringify({
    ok: true,
    tema: saved.theme.label,
    nivel: saved.theme.level,
    cartoes: saved.cards,
  }, null, 2));
}

async function commandMerge(ctx: CliCommandContext): Promise<void> {
  const de = ctx.args.text('de', '');
  const para = ctx.args.text('para', '');
  const holder: { resultado: MergeOutcome | null } = { resultado: null };
  try {
    const stamp = new Date().toISOString();
    await ctx.store.mutate((state) => {
      const fromKey = themeKey(cleanTag(de));
      const intoKey = themeKey(cleanTag(para));
      const cards = allCards(state, { includeHidden: true });
      const r = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, stamp);
      holder.resultado = { fromKey, intoKey, cartoes: r.count, tema: r.themes[intoKey] || null };
      return { ...state, version: STATE_VERSION, themes: r.themes, themeDeleted: r.themeDeleted, tags: r.tags };
    });
  } catch (error) {
    reportInvalid(error, 'dados invalidos');
    return;
  }
  if (!holder.resultado) {
    reportInvalid(new Error('nao consegui mesclar os temas'), 'dados invalidos');
    return;
  }
  const final = holder.resultado;
  console.log(JSON.stringify({
    ok: true,
    juntou: de,
    em: final.tema ? final.tema.label : para,
    nivel: final.tema ? final.tema.level : null,
    cartoes: final.cartoes,
  }, null, 2));
}

async function commandLevel(ctx: CliCommandContext): Promise<void> {
  let saved: Awaited<ReturnType<typeof setThemeLevel>>;
  try {
    saved = await setThemeLevel({
      store: ctx.store,
      tag: ctx.args.text('tag', ''),
      nivel: ctx.args.arg('nivel'),
    });
  } catch (error) {
    reportInvalid(error, 'dados invalidos');
    return;
  }
  console.log(JSON.stringify({ ok: true, tema: saved.theme.label, nivel: saved.theme.level }, null, 2));
}

async function commandRespread(ctx: CliCommandContext): Promise<void> {
  const dry = ctx.rest.includes('--dry-run') || ctx.rest.includes('--dry');
  const today = todayISO(ctx.settings.timeZone);
  if (dry) {
    const state = (await ctx.store.read()) ?? emptyState();
    const result = respread(state, { zone: ctx.settings.timeZone, today });
    const progress = result.state.progress || {};
    const rows = Object.entries(progress).map(([id, rec]) => ({
      id,
      nextDue: rec.nextDue,
      answeredOn: rec.answeredOn,
      streak: rec.streak,
    }));
    console.log(JSON.stringify({ ok: true, dryRun: true, today, changes: result.changes, rows }, null, 2));
    return;
  }
  let changes: RespreadChange[] = [];
  const saved = await ctx.store.mutate((state) => {
    const result = respread(state, { zone: ctx.settings.timeZone, today });
    changes = result.changes;
    return { ...result.state, version: STATE_VERSION };
  });
  console.log(JSON.stringify({ ok: true, dryRun: false, today, changes, savedAt: saved.savedAt }, null, 2));
}

/**
 * Executa o subcomando pedido e imprime a mesma saida JSON ou mensagem de erro
 * do comando de linha original. Devolve sem lancar nos erros de validacao,
 * usando codigo de saida 2; falhas inesperadas chegam ao chamador.
 *
 * @param ctx comando, argumentos, loja, preferencias e pasta de dados
 */
export async function runCommand(ctx: CliCommandContext): Promise<void> {
  const { command, rest, store, settings, dir } = ctx;
  if (command === 'path') {
    console.log(store.file);
    return;
  }
  if (command === 'show') {
    console.log(JSON.stringify(await store.read(), null, 2));
    return;
  }
  if (command === 'summary') {
    const state = (await store.read()) ?? emptyState();
    console.log(JSON.stringify(summarize(state, todayISO(settings.timeZone), { limit: settings.dailyLimit }), null, 2));
    return;
  }
  if (command === 'temas') {
    const state = (await store.read()) ?? emptyState();
    const temas = themeRanking(state.themes, allCards(state), state.progress, todayISO(settings.timeZone));
    console.log(JSON.stringify({ ok: true, temas }, null, 2));
    return;
  }
  if (command === 'imagens') {
    const state = (await store.read()) ?? emptyState();
    const inventario = await imageInventory(path.join(dir, 'images'), allCards(state, { includeHidden: true }));
    console.log(JSON.stringify({ ok: true, ...inventario }, null, 2));
    return;
  }
  if (command === 'backups') {
    const lista = await listBackups(dir);
    console.log(JSON.stringify({ ok: true, ...lista }, null, 2));
    return;
  }
  if (command === 'restaurar') {
    await commandRestore(ctx);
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
    await commandAdd(ctx);
    return;
  }
  if (command === 'resultado') {
    await commandResult(ctx);
    return;
  }
  if (command === 'renomear') {
    await commandRename(ctx);
    return;
  }
  if (command === 'mesclar') {
    await commandMerge(ctx);
    return;
  }
  if (command === 'nivel') {
    await commandLevel(ctx);
    return;
  }
  if (command === 'respread') {
    await commandRespread(ctx);
    return;
  }
  console.error('comandos: path, show, summary, temas, add, resultado --tag ... [--acertos N] [--erros N], nivel --tag ... --nivel 0..5, renomear --tag ... --novo ..., mesclar --de "..." --para "...", respread [--dry-run], imagens, backups, restaurar --de <nome>, mode on|off');
  process.exitCode = 2;
}
