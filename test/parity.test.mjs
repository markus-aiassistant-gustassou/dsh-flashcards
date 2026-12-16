import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { mergeStates, contentKey, normalizeState } from '../lib/merge.js';
import { comExplicacao, evolucaoSemanal, semanaDe } from '../lib/anotacoes.js';
import { allCards, nextRecord, queueForToday, snoozeRecord } from '../lib/logic.js';
import { applyThemeResult, applyThemeTombstones, renameTheme, themeKey } from '../lib/themes.js';
import { todayISO } from '../lib/logic.js';
import { fakeRequire } from './helpers/client-fakes.mjs';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

let definition;
const window = {
  __ModuleLoader__: { load(d) { definition = d; } },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
};
vm.runInContext(source, vm.createContext({ window, console }), { filename: 'client.js' });
const client = definition.factory(fakeRequire({
  createElement() {}, useState() {}, useMemo() {}, useEffect() {},
})).__test;

const CORPUS = [
  [
    { version: 2, progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null },
    { version: 2, progress: { q27: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-13', at: '2026-12-09T11:00:00.000Z' } }, cards: [], deleted: [], last: null },
  ],
  [
    { version: 2, progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null },
    { version: 2, progress: { q3: { stage: 0, hits: 0, misses: 1, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null },
  ],
  [
    { version: 2, progress: {}, cards: [{ id: 'c1', numero: 'Chat 1', materia: 'A', tema: 'B', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null },
    { version: 2, progress: {}, cards: [], deleted: [], last: null },
  ],
  [
    { version: 2, progress: {}, cards: [], deleted: [{ id: 'c1', at: '2026-12-09T11:00:00.000Z' }], last: null },
    { version: 2, progress: { c1: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z' } }, cards: [{ id: 'c1', materia: 'A', tema: 'B', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null },
  ],
  [
    { q3: { stage: 2, hits: 3, misses: 1, nextDue: '2026-12-20' } },
    { version: 2, progress: { q3: { stage: 3, hits: 4, misses: 1, nextDue: '2026-12-30', at: '2026-12-09T10:00:00.000Z' } }, cards: [], deleted: [], last: null },
  ],
  [
    { version: 2, progress: {}, cards: [{ id: 'c1', numero: 'Extra 1', materia: 'A', tema: 'B', pergunta: 'p', resposta: 'r', dica: 'um', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null },
    { version: 2, progress: {}, cards: [{ id: 'c1', numero: 'Extra 1', materia: 'A', tema: 'B', pergunta: 'p', resposta: 'r', dica: 'dois', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null },
  ],
  // Arquivo antigo sem mapa de temas: os dois lados semeiam igual, e o lado
  // que já tem tema mais novo vence.
  [
    { version: 2, progress: { c1: { hits: 2, misses: 0, at: '2026-12-09T10:00:00.000Z' } }, cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }], deleted: [], last: null },
    { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 4, misses: 0, at: '2026-12-09T11:00:00.000Z' } }, last: null },
  ],
  // Mesmo tema, níveis diferentes: o mais novo vence nas duas ordens.
  [
    { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: '2026-12-09T10:00:00.000Z' } }, last: null },
    { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 5, misses: 1, at: '2026-12-09T11:00:00.000Z' } }, last: null },
  ],
  // Dois cartões iguais com tags diferentes não podem se perder na fusão.
  [
    { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', tag: 'Área - um', at: '2026-12-09T10:00:00.000Z' }], deleted: [], themes: {}, last: null },
    { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', tag: 'Área - dois', at: '2026-12-09T10:00:00.000Z' }], deleted: [], themes: {}, last: null },
  ],
  // 0.7.0: sequência, causas e dia da resposta entram na fusão e na chave.
  [
    {
      version: 2,
      progress: {
        q3: {
          stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', at: '2026-12-09T10:00:00.000Z',
          streak: 0, causas: { conceito: 1, conta: 0, leitura: 0 }, ultimaCausa: 'conceito',
          answeredOn: '2026-12-09',
        },
      },
      cards: [], deleted: [], last: null,
    },
    {
      version: 2,
      progress: {
        q3: {
          stage: 0, hits: 0, misses: 1, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z',
          streak: 1, causas: { conceito: 0, conta: 1, leitura: 0 }, ultimaCausa: 'conta',
          answeredOn: '2026-12-09',
        },
      },
      cards: [], deleted: [], last: null,
    },
  ],
  // Imagem do cartão entra na chave e desempata pelo id.
  [
    {
      version: 2,
      progress: {},
      cards: [{
        id: 'c1', pergunta: 'p', resposta: 'r', at: 't1',
        imagem: { id: 'a'.repeat(64), mediaType: 'image/png', width: 1, height: 1, alt: '' },
      }],
      deleted: [],
    },
    {
      version: 2,
      progress: {},
      cards: [{
        id: 'c1', pergunta: 'p', resposta: 'r', at: 't1',
        imagem: { id: 'b'.repeat(64), mediaType: 'image/png', width: 1, height: 1, alt: '' },
      }],
      deleted: [],
    },
  ],
  // Edição de texto e arquivamento entram na chave e na fusão.
  [
    {
      version: 2,
      progress: {},
      cards: [],
      deleted: [],
      edits: { q3: { pergunta: 'a', resposta: 'r', dica: '', dica2: '', at: 't1' } },
      ocultos: { q27: { at: 't1', oculto: true } },
    },
    {
      version: 2,
      progress: {},
      cards: [],
      deleted: [],
      edits: { q3: { pergunta: 'b', resposta: 'r', dica: '', dica2: '', at: 't2' } },
      ocultos: { q27: { at: 't2', oculto: false } },
    },
  ],
  // Motivo original do cartão entra na chave do cartão.
  [
    { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: 'conta', at: 't1' }], deleted: [], themes: {}, last: null },
    { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: '', at: 't1' }], deleted: [], themes: {}, last: null },
  ],
  // 0.12.0: o mapa de constância entra na chave e a união não duplica dia.
  [
    { version: 3, progress: {}, cards: [], deleted: [], daily: { '2026-12-09': ['q3', 'q27'], '2026-12-08': ['q40'] } },
    { version: 3, progress: {}, cards: [], deleted: [], daily: { '2026-12-09': ['q3', 'q49'] } },
  ],
  // Arquivo 2 sem mapa: os dois lados migram a partir de `answeredOn`.
  [
    {
      version: 2,
      progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', answeredOn: '2026-12-09' } },
      cards: [],
      deleted: [],
      themes: {},
    },
    {
      version: 3,
      progress: {},
      cards: [],
      deleted: [],
      daily: { '2026-12-09': ['q27'] },
    },
  ],
  // Versão 4: a explicação escrita entra na chave e a mais nova vence.
  [
    { version: 4, progress: {}, cards: [], deleted: [], explicacoes: { q3: { texto: 'pensei em 4!', at: 't1' } } },
    { version: 4, progress: {}, cards: [], deleted: [], explicacoes: { q3: { texto: 'dividi por 2', at: 't2' } } },
  ],
  // Versão 4: o retrato da semana entra na chave, e o mais antigo vence.
  [
    { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 2, m: 1 } } } } },
    { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't2', temas: { 'area-um': { h: 5, m: 3 } } } } },
  ],
  // Versão 4: no mesmo carimbo da semana, cada contador fica com o maior.
  [
    { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 4, m: 1 } } } } },
    { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 2, m: 3 }, 'area-dois': { h: 1, m: 0 } } } } },
  ],
  // Versão 4: a explicação de um cartão removido de vez some das duas metades.
  [
    { version: 4, progress: {}, cards: [], deleted: [{ id: 'c1', at: 't2' }], explicacoes: { c1: { texto: 'some', at: 't1' } } },
    { version: 4, progress: {}, cards: [], deleted: [], explicacoes: { c1: { texto: 'some', at: 't1' } } },
  ],
];

test('a fusão do painel e a do servidor chegam ao mesmo conteúdo', () => {
  for (const [a, b] of CORPUS) {
    const host = mergeStates(normalizeState(a), normalizeState(b));
    const panel = client.mergeStates(client.migrateState(a), client.migrateState(b));
    assert.equal(contentKey(host), client.contentKey(panel), 'divergiu em ' + JSON.stringify([a, b]));
  }
});

test('a fusão é simétrica também no empate de horário', () => {
  for (const [a, b] of CORPUS) {
    const left = mergeStates(normalizeState(a), normalizeState(b));
    const right = mergeStates(normalizeState(b), normalizeState(a));
    assert.equal(contentKey(left), contentKey(right));
    const panelLeft = client.mergeStates(client.migrateState(a), client.migrateState(b));
    const panelRight = client.mergeStates(client.migrateState(b), client.migrateState(a));
    assert.equal(client.contentKey(panelLeft), client.contentKey(panelRight));
  }
});

test('a semana e a evolução são as mesmas nas duas metades', () => {
  for (const dia of ['2026-01-01', '2026-01-04', '2026-12-12', '2026-12-31', '2027-01-01', '2024-12-30']) {
    assert.equal(semanaDe(dia), client.semanaDe(dia), 'semana divergiu em ' + dia);
  }
  const semanas = {
    '2026-W49': { at: 'b', temas: { tema: { h: 2, m: 1 } } },
    '2026-W50': { at: 'c', temas: { tema: { h: 5, m: 2 } } },
  };
  const temas = { tema: { label: 'Tema', level: 3, hits: 8, misses: 4, at: 'x' } };
  assert.deepEqual(
    evolucaoSemanal(semanas, '2026-12-12', temas),
    client.evolucaoSemanal(semanas, '2026-12-12', temas),
  );
});

test('a explicação tem o mesmo limite e o mesmo corte nas duas metades', () => {
  const longo = 'x'.repeat(900);
  assert.deepEqual(comExplicacao({}, 'q3', longo, 't1'), client.comExplicacao({}, 'q3', longo, 't1'));
  const antes = { q3: { texto: 'antes', at: 't1' } };
  assert.deepEqual(comExplicacao(antes, 'q3', '', 't2'), client.comExplicacao(antes, 'q3', '', 't2'));
});

test('versão do painel bate com a do pacote', () => {
  assert.equal(client.VERSION, pkg.version);
});

test('fuso horário é o mesmo nas duas metades', () => {
  const instant = new Date('2026-12-10T00:30:00.000Z');
  assert.equal(todayISO('America/Sao_Paulo', instant), '2026-12-09');
  assert.equal(client.todayISO('America/Sao_Paulo', instant), '2026-12-09');
  assert.equal(todayISO('Etc/UTC', instant), '2026-12-10');
  assert.equal(client.todayISO('Etc/UTC', instant), '2026-12-10');
});

test('arquivo de versão futura não perde cartões', () => {
  const futuro = {
    version: 4,
    progress: { q3: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-20' } },
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }],
    deleted: [],
  };
  const estado = client.migrateState(futuro);
  assert.equal(estado.cards.length, 1);
  assert.equal(estado.progress.q3.stage, 2);
});

test('importação não reutiliza identificação de cartão de base nem repetida', () => {
  const backup = {
    app: 'dsh-flashcards',
    version: 2,
    progress: {},
    cards: [
      { id: 'q3', pergunta: 'p', resposta: 'r' },
      { id: 'rep', pergunta: 'p1', resposta: 'r1' },
      { id: 'rep', pergunta: 'p2', resposta: 'r2' },
    ],
  };
  const parsed = client.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  const ids = parsed.state.cards.map((card) => card.id);
  assert.equal(new Set(ids).size, 3);
  assert.equal(ids.includes('q3'), false);
});

test('a importação cria lápides para todo cartão que não está no arquivo', () => {
  const stones = client.tombstonesForImport(
    [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    [{ id: 'b' }],
    '2026-12-09T12:00:00.000Z',
  );
  assert.deepEqual(stones, [
    { id: 'a', at: '2026-12-09T12:00:00.000Z' },
    { id: 'c', at: '2026-12-09T12:00:00.000Z' },
  ]);
});


test('a semente de temas é a mesma nas duas metades', () => {
  const legado = {
    version: 2,
    progress: { c1: { hits: 3, misses: 1, at: '2026-12-09T10:00:00.000Z' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const host = normalizeState(legado);
  const painel = client.migrateState(legado);
  assert.deepEqual(painel.themes, host.themes);
  assert.equal(client.contentKey({ ...painel, last: null }), contentKey(host));
});


test('a troca de nome do tema chega ao mesmo conteúdo nas duas metades', () => {
  const bruto = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-antiga': { label: 'Área antiga', level: 4, hits: 5, misses: 1, at: 't0' } },
  };
  const hostAntes = normalizeState(bruto);
  const hostDepois = {
    ...hostAntes,
    ...renameTheme(hostAntes.themes, hostAntes.themeDeleted, hostAntes.tags, allCards(hostAntes), 'area-antiga', 'Área nova', 't1'),
  };

  const painelAntes = client.migrateState(bruto);
  const painelDepois = client.renameThemeInState(painelAntes, 'area-antiga', 'Área nova', 't1');

  assert.equal(contentKey(hostDepois), client.contentKey(painelDepois));
  assert.deepEqual(hostDepois.themeDeleted, painelDepois.themeDeleted);
  assert.equal(hostDepois.themes['area-nova'].level, painelDepois.themes['area-nova'].level);
});

test('a fusão de trocas de tag e lápides converge nas duas metades', () => {
  const a = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-nova': { label: 'Área nova', level: 2, hits: 2, misses: 0, at: 't2' } },
    tags: { q3: { tag: 'Área nova', at: 't2' } },
    themeDeleted: [{ key: 'area-antiga', at: 't2' }],
  };
  const b = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-antiga': { label: 'Área antiga', level: 2, hits: 2, misses: 0, at: 't1' } },
    tags: { q3: { tag: 'Área antiga', at: 't1' } },
    themeDeleted: [],
  };
  const host = mergeStates(normalizeState(a), normalizeState(b));
  const painel = client.mergeStates(client.migrateState(a), client.migrateState(b));
  assert.equal(contentKey(host), client.contentKey(painel));
  assert.equal(host.themes['area-antiga'], undefined);
  assert.equal(painel.themes['area-antiga'], undefined);
  assert.equal(host.tags.q3.tag, 'Área nova');
  assert.equal(painel.tags.q3.tag, 'Área nova');
});

test('a agenda nova é a mesma nas duas metades', () => {
  const anteriores = [
    undefined,
    {},
    { stage: 2, hits: 2, misses: 1, streak: 1 },
    { stage: 4, hits: 4, misses: 0 },
    { stage: 1, hits: 0, misses: 2, causas: { conceito: 1 } },
  ];
  const respostas = [
    { ok: true, cardId: 'q3', today: '2026-12-09', at: '2026-12-09T10:00:00.000Z' },
    { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-09', at: '2026-12-09T10:00:00.000Z' },
    { ok: false, causa: 'conta', cardId: 'q55', today: '2026-12-09' },
    { ok: false, cardId: 'q27', today: '2026-12-09' },
  ];
  for (const anterior of anteriores) {
    for (const resposta of respostas) {
      assert.deepEqual(
        client.nextRecord(anterior, resposta),
        nextRecord(anterior, resposta),
        'divergiu em ' + JSON.stringify([anterior, resposta]),
      );
      assert.deepEqual(
        client.snoozeRecord(anterior, '2026-12-09', 't1'),
        snoozeRecord(anterior, '2026-12-09', 't1'),
      );
    }
  }
});

test('a fila do dia com teto é a mesma nas duas metades', () => {
  const progress = {
    q3: { answeredOn: '2026-12-09', nextDue: '2026-12-20' },
    q27: { nextDue: '2026-12-01', streak: 2 },
    q28: { nextDue: '2026-12-09', streak: 0 },
  };
  const host = queueForToday(progress, allCards({ cards: [] }), {}, '2026-12-09', 4).map((card) => card.id);
  const painel = client.queueForToday(progress, client.CARDS, {}, '2026-12-09', 4).map((card) => card.id);
  assert.deepEqual(host, painel);
});

test('o placar do tema com motivo é o mesmo nas duas metades', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const entrada = { tag: 'Área - assunto', acertos: 0, erros: 1, causa: 'leitura', at: 't1' };
  assert.deepEqual(client.applyThemeResult(temas, entrada), applyThemeResult(temas, entrada));
});

test('a semente de temas também soma os motivos nas duas metades', () => {
  const legado = {
    version: 2,
    progress: { c1: { hits: 0, misses: 2, causas: { conceito: 2 }, at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const host = normalizeState(legado);
  const painel = client.migrateState(legado);
  assert.deepEqual(painel.themes, host.themes);
  assert.equal(host.themes['area-assunto'].causas.conceito, 2);
});

test('a fusão do painel normaliza estados crus como o host', () => {
  const a = {
    version: 2,
    progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20', at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r', at: 't1' }],
    deleted: [],
  };
  const b = {
    version: 2,
    progress: { q27: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-15', at: 't2' } },
    cards: [],
    deleted: [{ id: 'c1', at: 't3' }],
  };
  const host = mergeStates(normalizeState(a), normalizeState(b));
  const painel = client.mergeStates(a, b);
  assert.equal(contentKey(host), client.contentKey(painel));
  assert.equal(painel.cards.length, 0);
  assert.equal(painel.progress.c1, undefined);
});

test('a chave longa e a lápide antiga são iguais nas duas metades', () => {
  const tag = 'Área - ' + 'z'.repeat(70);
  assert.equal(client.themeKey(tag), themeKey(tag));
  const nova = themeKey(tag);
  const antiga = nova.slice(0, 64).replace(/-+$/, '');
  const themes = { [nova]: { label: tag, level: 1, hits: 1, misses: 0, at: 't1' } };
  const deleted = [{ key: antiga, at: 't2' }];
  assert.deepEqual(client.applyThemeTombstones(themes, deleted), applyThemeTombstones(themes, deleted));
});
