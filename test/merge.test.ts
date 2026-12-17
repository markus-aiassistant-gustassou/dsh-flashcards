import { test } from 'node:test';
import assert from 'node:assert';
import {
  contentKey,
  mergeCards,
  mergeDeleted,
  mergeProgress,
  mergeStates,
  normalizeCards,
  normalizeState,
} from '../src/shared/merge.ts';
import { allCards, nextRecord, snoozeRecord } from '../src/shared/logic.ts';
import { itemDe, valorDe } from './helpers/test-access.ts';

test('cartões diferentes respondidos em aparelhos diferentes sobrevivem', () => {
  const merged = mergeProgress(
    { q3: { stage: 1, at: '2026-12-09T10:00:00.000Z' } },
    { q27: { stage: 2, at: '2026-12-09T11:00:00.000Z' } },
  );
  assert.equal(valorDe(merged, 'q3').stage, 1);
  assert.equal(valorDe(merged, 'q27').stage, 2);
});

test('o mesmo cartão fica com o registro mais recente', () => {
  const novo = { q3: { stage: 1, at: '2026-12-09T12:00:00.000Z' } };
  const velho = { q3: { stage: 3, at: '2026-12-09T10:00:00.000Z' } };
  assert.equal(valorDe(mergeProgress(novo, velho), 'q3').stage, 1);
  assert.equal(valorDe(mergeProgress(velho, novo), 'q3').stage, 1);
});

test('no empate de horário o disco vence', () => {
  const local = { q3: { stage: 1, at: '2026-12-09T10:00:00.000Z' } };
  const disco = { q3: { stage: 2, at: '2026-12-09T10:00:00.000Z' } };
  assert.equal(valorDe(mergeProgress(local, disco), 'q3').stage, 2);
});

test('registro sem carimbo perde para um com carimbo', () => {
  const merged = mergeProgress({ q3: { stage: 1 } }, { q3: { stage: 2, at: '2026-12-09T10:00:00.000Z' } });
  assert.equal(valorDe(merged, 'q3').stage, 2);
});

test('remoção de erro próprio vale nos dois aparelhos', () => {
  const card = { id: 'c1', materia: 'Matemática', at: '2026-12-09T10:00:00.000Z' };
  const depois = [{ id: 'c1', at: '2026-12-09T11:00:00.000Z' }];
  const antes = [{ id: 'c1', at: '2026-12-09T09:00:00.000Z' }];
  assert.equal(mergeCards([card], [], []).length, 1);
  assert.equal(mergeCards([card], [], depois).length, 0);
  assert.equal(mergeCards([card], [], antes).length, 1);
});

test('lápide mais nova vence na fusão', () => {
  const merged = mergeDeleted(
    [{ id: 'c1', at: '2026-12-09T09:00:00.000Z' }],
    [{ id: 'c1', at: '2026-12-09T10:00:00.000Z' }],
  );
  assert.equal(merged.length, 1);
  assert.equal(itemDe(merged, 0).at, '2026-12-09T10:00:00.000Z');
});

test('progresso de cartão removido não volta', () => {
  const local = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [{ id: 'c1', at: '2026-12-09T11:00:00.000Z' }],
    last: null,
  };
  const remoto = {
    version: 2,
    progress: { c1: { stage: 1, at: '2026-12-09T10:00:00.000Z' } },
    cards: [{ id: 'c1', at: '2026-12-09T09:00:00.000Z' }],
    deleted: [],
    last: null,
  };
  const merged = mergeStates(local, remoto);
  assert.equal(merged.cards.length, 0);
  assert.equal(merged.progress.c1, undefined);
});

test('a resposta grava o carimbo usado na fusão', () => {
  const comCarimbo = nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09', at: '2026-12-09T10:00:00.000Z' });
  assert.equal(comCarimbo.at, '2026-12-09T10:00:00.000Z');
  assert.equal(nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09' }).at, '');
  assert.equal(snoozeRecord({}, '2026-12-09', '2026-12-09T11:00:00.000Z').at, '2026-12-09T11:00:00.000Z');
});

test('depois de fundir, os dois lados chegam ao mesmo conteúdo', () => {
  const a = { version: 2, progress: { q3: { stage: 1, at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null };
  const b = { version: 2, progress: { q27: { stage: 2, at: '2026-12-09T09:00:00.000Z' } }, cards: [], deleted: [], last: null };
  assert.equal(contentKey(mergeStates(a, b)), contentKey(mergeStates(b, a)));
});

test('fundir o mesmo estado não muda o conteúdo', () => {
  const a = { version: 2, progress: { q3: { stage: 1, at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null };
  assert.equal(contentKey(mergeStates(a, a)), contentKey(a));
});

test('a chave de conteúdo não depende da ordem dos cartões', () => {
  const c1 = { id: 'c1', materia: 'A', at: '' };
  const c2 = { id: 'c2', materia: 'B', at: '' };
  assert.equal(
    contentKey({ cards: [c1, c2], progress: {}, deleted: [] }),
    contentKey({ cards: [c2, c1], progress: {}, deleted: [] }),
  );
});

test('a dica é preservada na normalização e ausente vira vazio', () => {
  const [com, sem] = normalizeCards([
    { id: 'c1', pergunta: 'p', resposta: 'r', dica: '  pense na metade  ' },
    { id: 'c2', pergunta: 'p', resposta: 'r' },
  ]);
  assert.ok(com);
  assert.ok(sem);
  assert.equal(com.dica, 'pense na metade');
  assert.equal(sem.dica, '');
});

test('cartões com a mesma data e dicas diferentes fundem igual nas duas ordens', () => {
  const um = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'um', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null };
  const dois = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'dois', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null };
  const esquerda = mergeStates(um, dois);
  const direita = mergeStates(dois, um);
  assert.deepEqual(esquerda.cards, direita.cards);
  assert.equal(contentKey(esquerda), contentKey(direita));
  assert.equal(itemDe(esquerda.cards, 0).dica, itemDe(direita.cards, 0).dica);
});

test('o cartão normalizado ganha tag e deriva quando falta', () => {
  const [derivada, explicita] = normalizeCards([
    { id: 'c1', materia: 'Matemática', tema: 'Porcentagem', pergunta: 'p', resposta: 'r' },
    { id: 'c2', pergunta: 'p', resposta: 'r', tag: '  Química   orgânica – ligações ' },
  ]);
  assert.ok(derivada);
  assert.ok(explicita);
  assert.equal(derivada.tag, 'Matemática - Porcentagem');
  assert.equal(explicita.tag, 'Química orgânica - ligações');
});

test('estado antigo sem temas semeia a partir do progresso', () => {
  const antigo = {
    version: 2,
    progress: { c1: { hits: 3, misses: 1, at: '2026-12-09T10:00:00.000Z' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const estado = normalizeState(antigo);
  const tema = valorDe(estado.themes, 'area-assunto');
  assert.equal(tema.level, 2);
  assert.equal(tema.hits, 3);
  assert.equal(tema.misses, 1);
});

test('mapa de temas já existente não é semeado de novo', () => {
  const estado = normalizeState({
    version: 2,
    progress: { c1: { hits: 4, misses: 0 } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 0, hits: 1, misses: 1, at: 't1' } },
    deleted: [],
  });
  const tema = valorDe(estado.themes, 'area-assunto');
  assert.equal(tema.level, 0);
  assert.equal(tema.hits, 1);
});

test('a tag entra na chave de conteúdo e na fusão do cartão', () => {
  const um = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', tag: 'Área - um', at: 't1' }], deleted: [], themes: {} };
  const dois = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', tag: 'Área - dois', at: 't1' }], deleted: [], themes: {} };
  const esquerda = mergeStates(um, dois);
  const direita = mergeStates(dois, um);
  assert.equal(itemDe(esquerda.cards, 0).tag, itemDe(direita.cards, 0).tag);
  assert.equal(contentKey(esquerda), contentKey(direita));
});

test('a chave de conteúdo muda quando só o tema muda', () => {
  const semTema = { version: 2, progress: {}, cards: [], deleted: [], themes: {} };
  const comTema = { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 0, at: 't1' } } };
  assert.notEqual(contentKey(semTema), contentKey(comTema));
});

test('a fusão mantém tema presente de um lado só e escolhe o mais novo', () => {
  const a = { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't1' } } };
  const b = { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-b': { label: 'Área - B', level: 3, hits: 3, misses: 0, at: 't2' } } };
  const merged = mergeStates(a, b);
  assert.deepEqual(Object.keys(merged.themes).sort(), ['area-a', 'area-b']);

  const velho = { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-a': { label: 'Área - A', level: 5, hits: 5, misses: 0, at: 't1' } } };
  const novo = { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-a': { label: 'Área - A', level: 4, hits: 5, misses: 1, at: 't2' } } };
  assert.equal(valorDe(mergeStates(velho, novo).themes, 'area-a').level, 4);
  assert.equal(valorDe(mergeStates(novo, velho).themes, 'area-a').level, 4);
});

test('mapa de temas vazio com progresso é semeado pelos cartões de base', () => {
  const estado = normalizeState({
    version: 2,
    progress: {
      q27: { hits: 1, misses: 0, at: '2026-12-09T10:00:00.000Z' },
      q3: { hits: 0, misses: 1, at: '2026-12-09T09:00:00.000Z' },
    },
    cards: [],
    themes: {},
    deleted: [],
  });
  const atenas = valorDe(estado.themes, 'historia-antiga-democracia-ateniense');
  assert.equal(atenas.level, 1);
  const combinatoria = valorDe(estado.themes, 'analise-combinatoria-principio-multiplicativo');
  assert.equal(combinatoria.level, 0);
  assert.equal(combinatoria.misses, 1);
});

test('estado novo vazio não inventa tema', () => {
  const estado = normalizeState({ version: 2, progress: {}, cards: [], deleted: [], themes: {} });
  assert.deepEqual(estado.themes, {});
});

test('o estado guarda as trocas de tag e a lápide do tema antigo', () => {
  const state = normalizeState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - antiga', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: {
      'area-antiga': { label: 'Área - antiga', level: 2, hits: 2, misses: 0, at: 't0' },
      'area-nova': { label: 'Área - nova', level: 2, hits: 2, misses: 0, at: 't2' },
    },
    tags: { c1: { tag: 'Área - nova', at: 't2' } },
    themeDeleted: [{ key: 'area-antiga', at: 't2' }],
  });
  assert.deepEqual(Object.keys(state.themes), ['area-nova']);
  assert.equal(valorDe(state.tags, 'c1').tag, 'Área - nova');
  assert.deepEqual(state.themeDeleted, [{ key: 'area-antiga', at: 't2' }]);
  const card = allCards(state).find((item) => item.id === 'c1');
  assert.ok(card);
  assert.equal(card.tag, 'Área - nova');
});

test('a fusão aplica a troca de tag e remove o tema renomeado', () => {
  const renomeado = {
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - antiga', pergunta: 'p', resposta: 'r', at: 't0' }],
    deleted: [],
    themes: { 'area-nova': { label: 'Área - nova', level: 3, hits: 3, misses: 0, at: 't2' } },
    tags: { c1: { tag: 'Área - nova', at: 't2' } },
    themeDeleted: [{ key: 'area-antiga', at: 't2' }],
  };
  const atrasado = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-antiga': { label: 'Área - antiga', level: 3, hits: 3, misses: 0, at: 't1' } },
    tags: {},
    themeDeleted: [],
  };
  const direto = mergeStates(renomeado, atrasado);
  const inverso = mergeStates(atrasado, renomeado);
  assert.equal(direto.themes['area-antiga'], undefined);
  assert.equal(inverso.themes['area-antiga'], undefined);
  assert.equal(valorDe(direto.themes, 'area-nova').level, 3);
  assert.equal(valorDe(direto.tags, 'c1').tag, 'Área - nova');
  assert.equal(contentKey(direto), contentKey(inverso));
});

test('a chave de conteúdo enxerga a troca de tag e a lápide do tema', () => {
  const base = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r' }], deleted: [], themes: {} };
  const comTag = { ...base, tags: { c1: { tag: 'Área - nova', at: 't2' } } };
  const comLapide = { ...base, themeDeleted: [{ key: 'area-antiga', at: 't2' }] };
  assert.notEqual(contentKey(base), contentKey(comTag));
  assert.notEqual(contentKey(base), contentKey(comLapide));
});

test('no mesmo carimbo, sequência e motivos desempatam igual nas duas ordens', () => {
  const a = { q3: { stage: 1, hits: 1, misses: 0, at: 't1', streak: 0, causas: { conceito: 2 } } };
  const b = { q3: { stage: 1, hits: 1, misses: 0, at: 't1', streak: 1, causas: { conceito: 1, conta: 1 } } };
  const esquerda = valorDe(mergeProgress(a, b), 'q3');
  const direita = valorDe(mergeProgress(b, a), 'q3');
  assert.deepEqual(esquerda, direita);
  assert.equal(esquerda.streak, 1);
  assert.equal(esquerda.causas.conta, 1);
});

test('a sequência e os motivos entram na chave de conteúdo', () => {
  const base = { version: 2, progress: { c1: { stage: 1, at: 't1' } }, cards: [], deleted: [] };
  const comStreak = { ...base, progress: { c1: { stage: 1, at: 't1', streak: 2 } } };
  const comCausa = { ...base, progress: { c1: { stage: 1, at: 't1', causas: { conta: 1 } } } };
  assert.notEqual(contentKey(base), contentKey(comStreak));
  assert.notEqual(contentKey(base), contentKey(comCausa));
});

test('o cartão com motivo original funde igual nas duas ordens', () => {
  const um = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: 'conta', at: 't1' }], deleted: [] };
  const dois = { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: 'leitura', at: 't1' }], deleted: [] };
  assert.equal(contentKey(mergeStates(um, dois)), contentKey(mergeStates(dois, um)));
});

test('a segunda dica e a variação entram na chave do cartão', () => {
  const base = { version: 2, progress: {}, deleted: [], cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: 't1' }] };
  const comDica2 = { ...base, cards: [{ ...itemDe(base.cards, 0), dica2: 'primeiro passo' }] };
  const comVariacao = { ...base, cards: [{ ...itemDe(base.cards, 0), variacaoDe: 'q3' }] };
  assert.notEqual(contentKey(base), contentKey(comDica2));
  assert.notEqual(contentKey(base), contentKey(comVariacao));
});

test('edição e arquivamento entram na chave e na fusão', () => {
  const base = { version: 2, progress: {}, cards: [], deleted: [], edits: {}, ocultos: {} };
  const comEdicao = {
    ...base,
    edits: { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', at: 't1' } },
  };
  const comOculto = { ...base, ocultos: { q3: { at: 't1', oculto: true } } };
  assert.notEqual(contentKey(base), contentKey(comEdicao));
  assert.notEqual(contentKey(base), contentKey(comOculto));
  assert.equal(contentKey(mergeStates(base, comEdicao)), contentKey(mergeStates(comEdicao, base)));
  assert.equal(contentKey(mergeStates(base, comOculto)), contentKey(mergeStates(comOculto, base)));
});

test('o mapa de arquivamento mais novo vence na fusão', () => {
  const oculto = { version: 2, progress: {}, cards: [], deleted: [], ocultos: { q3: { at: 't1', oculto: true } } };
  const restaurado = { version: 2, progress: {}, cards: [], deleted: [], ocultos: { q3: { at: 't2', oculto: false } } };
  assert.equal(valorDe(mergeStates(oculto, restaurado).ocultos, 'q3').oculto, false);
  assert.equal(valorDe(mergeStates(restaurado, oculto).ocultos, 'q3').oculto, false);
});

test('a imagem entra na chave do cartão', () => {
  const id = 'a'.repeat(64);
  const base = { version: 2, progress: {}, deleted: [], cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: 't1' }] };
  const comImagem = {
    ...base,
    cards: [{ ...itemDe(base.cards, 0), imagem: { id, mediaType: 'image/png', width: 1, height: 1, alt: '' } }],
  };
  assert.notEqual(contentKey(base), contentKey(comImagem));
});

test('cartão apagado some das camadas e a constância fica', () => {
  const base = {
    version: 3,
    progress: { c1: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20', at: 't1' } },
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: 't0' }],
    deleted: [],
    themes: {},
    tags: { c1: { tag: 'Área - assunto', at: 't1' } },
    edits: { c1: { pergunta: 'p2', resposta: 'r2', dica: '', dica2: '', at: 't1' } },
    ocultos: { c1: { at: 't1', oculto: true } },
    daily: { '2026-12-09': ['c1'] },
  };
  const comLapide = { ...base, cards: [], deleted: [{ id: 'c1', at: 't2' }] };
  const fundido = mergeStates(base, comLapide);
  assert.equal(fundido.cards.length, 0);
  assert.equal(fundido.progress.c1, undefined);
  assert.equal(fundido.tags.c1, undefined);
  assert.equal(fundido.edits.c1, undefined);
  assert.equal(fundido.ocultos.c1, undefined);
  assert.deepEqual(fundido.daily['2026-12-09'], ['c1']);

  const ressuscitado = { ...comLapide, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: 't3' }] };
  const voltou = mergeStates(base, ressuscitado);
  assert.equal(voltou.cards.length, 1);
  assert.ok(voltou.tags.c1);
  assert.ok(voltou.edits.c1);
});
