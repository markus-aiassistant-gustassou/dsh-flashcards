import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { emptyState, mergeStates } from '../lib/merge.js';
import { fakeRequire } from './helpers/client-fakes.mjs';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

function loadClient() {
  let definition;
  const storage = new Map();
  const window = {
    __ModuleLoader__: { load(d) { definition = d; } },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: (k) => { storage.delete(k); },
    },
  };
  const context = vm.createContext({ window, console });
  vm.runInContext(source, context, { filename: 'client.js' });
  assert.ok(definition, 'client.js deveria registrar um módulo');
  const fakeReact = { createElement() {}, useState() {}, useMemo() {} };
  const module = definition.factory(fakeRequire(fakeReact));
  assert.ok(module.__test, 'o módulo deveria expor os ganchos de teste');
  return { test: module.__test, module, storage };
}

const { test: T, module: clientModule } = loadClient();

test('o módulo continua sendo um plugin do DSH', () => {
  assert.equal(typeof clientModule.apply, 'function');
  assert.deepEqual(clientModule.inject, ['slots', 'locale']);
  assert.equal(Object.prototype.propertyIsEnumerable.call(clientModule, '__test'), false);
});

test('o botão de configurações abre este plugin no painel de Plugins', () => {
  const chamadas = [];
  const ctx = {
    get: (nome) => (nome === 'pluginNavigation'
      ? { openBundle: (pacote) => chamadas.push(pacote) }
      : null),
  };
  assert.equal(T.abrirConfiguracoesDoPlugin(ctx), true);
  assert.deepEqual(chamadas, ['@local/dsh-flashcards']);
});

test('o serviço de navegação ausente ou quebrado devolve false', () => {
  assert.equal(T.abrirConfiguracoesDoPlugin(null), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => null }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => ({}) }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => ({ openBundle: 'x' }) }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({
    get: () => ({ openBundle() { throw new Error('sem painel'); } }),
  }), false);
});

test('montarBackup usa o fuso e a lista de cartões que o painel mostra', () => {
  const base = T.migrateState(undefined);
  const state = {
    ...base,
    cards: [{ id: 'extra-1', numero: 'E1', materia: 'Matemática', tema: 'Teste', pergunta: 'p', resposta: 'r', at: '2026-12-10T12:00:00.000Z' }],
  };
  const { today, backup } = T.montarBackup(state, 'America/Sao_Paulo');
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(backup.app, 'dsh-flashcards');
  assert.equal(backup.version, T.STATE_VERSION);
  assert.equal(backup.cards.length, 1);
  assert.equal(backup.cardCount, T.CARDS.length + 1);
});

test('montarImportacao marca para apagar o que nasceu depois do backup', () => {
  const base = T.migrateState(undefined);
  const comCartaoNovo = {
    ...base,
    cards: [{ id: 'novo-1', numero: 'N1', materia: 'Física', tema: 'Teste', pergunta: 'p', resposta: 'r', at: '2026-12-11T00:00:00.000Z' }],
  };
  const imported = {
    ...T.migrateState(undefined),
    cards: [{ id: 'antigo-1', numero: 'A1', materia: 'Física', tema: 'Teste', pergunta: 'pa', resposta: 'ra', at: '2026-12-09T00:00:00.000Z' }],
    daily: { '2026-12-09': ['antigo-1'] },
  };
  const next = T.montarImportacao(comCartaoNovo, imported, '2026-12-12T00:00:00.000Z');
  assert.equal(next.cards.length, 1);
  assert.equal(next.cards[0].id, 'antigo-1');
  assert.ok(next.deleted.some((item) => item.id === 'novo-1'), 'o cartão posterior ao backup deveria virar lápide');
  assert.deepEqual(next.daily['2026-12-09'], ['antigo-1']);
  assert.equal(next.last, null);
});

test('registro ausente vira zeros', () => {
  const r = T.normalizeRecord(undefined);
  assert.equal(r.stage, 0);
  assert.equal(r.hits, 0);
  assert.equal(r.misses, 0);
  assert.equal(r.nextDue, null);
});

test('registro corrompido não vira NaN', () => {
  const r = T.normalizeRecord({ stage: 99, hits: 'x', misses: -2, nextDue: 3 });
  assert.equal(r.stage, T.INTERVALS.length - 1);
  assert.equal(r.hits, 0);
  assert.equal(r.misses, 0);
  assert.equal(r.nextDue, null);
});

test('vencimento respeita o dia de hoje', () => {
  assert.equal(T.isDue(null, '2026-12-09'), true);
  assert.equal(T.isDue({ nextDue: '2026-12-09' }, '2026-12-09'), true);
  assert.equal(T.isDue({ nextDue: '2026-12-10' }, '2026-12-09'), false);
});

test('cartão sem registro entra na fila do dia', () => {
  const due = T.dueCards({}, T.CARDS, '2026-12-09');
  assert.equal(due.length, T.CARDS.length);
});

test('cartão agendado para depois sai da fila do dia', () => {
  const progress = { q3: { stage: 1, nextDue: '2026-12-20', hits: 1, misses: 0 } };
  const due = T.dueCards(progress, T.CARDS, '2026-12-09');
  assert.equal(due.length, T.CARDS.length - 1);
  assert.equal(due.some((c) => c.id === 'q3'), false);
});

test('próximas revisões saem em ordem de data e, no empate, na ordem da lista', () => {
  const list = T.upcomingList({
    q28: { nextDue: '2026-12-12' },
    q3: { nextDue: '2026-12-12' },
    q27: { nextDue: '2026-12-10' },
  }, T.CARDS, '2026-12-09');
  assert.deepEqual(list.map((x) => x.card.id), ['q27', 'q3', 'q28']);
});

function diasAte(hoje, iso) {
  const a = Date.parse(hoje + 'T12:00:00Z');
  const b = Date.parse(iso + 'T12:00:00Z');
  return Math.round((b - a) / 86400000);
}

test('a escada do acerto é 3, 6, 12, 24 e 45 dias, com desvio pequeno', () => {
  const esperado = [[0, 3, 4], [1, 6, 7], [2, 12, 14], [3, 24, 26], [4, 45, 49]];
  for (const [stage, minimo, maximo] of esperado) {
    const r = T.nextRecord({ stage }, { ok: true, cardId: 'q3', today: '2026-12-09' });
    const dias = diasAte('2026-12-09', r.nextDue);
    assert.ok(dias >= minimo && dias <= maximo, 'etapa ' + stage + ' deu ' + dias + ' dias');
    assert.equal(r.stage, Math.min(stage + 1, 4));
  }
});

test('o primeiro acerto nunca cai em 1 dia, como antes', () => {
  for (const card of T.CARDS) {
    const r = T.nextRecord({}, { ok: true, cardId: card.id, today: '2026-12-09' });
    assert.ok(diasAte('2026-12-09', r.nextDue) >= 3, card.id + ' voltou em ' + r.nextDue);
  }
});

test('o sorteio é determinístico e espalha cartões diferentes', () => {
  const um = T.nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09' });
  const dois = T.nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09' });
  assert.equal(um.nextDue, dois.nextDue);
  const datas = new Set(T.CARDS.map((card) => T.nextRecord({}, { ok: true, cardId: card.id, today: '2026-12-09' }).nextDue));
  assert.ok(datas.size >= 2, 'todos os cartões caíram na mesma data: ' + [...datas].join(', '));
});

test('erro por lacuna zera a etapa e volta em 1 dia', () => {
  const prev = { stage: 3, hits: 4, misses: 1, streak: 1, nextDue: '2027-01-01' };
  const r = T.nextRecord(prev, { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(r.hits, 4);
  assert.equal(r.misses, 2);
  assert.equal(r.streak, 2);
  assert.equal(r.causas.conceito, 1);
  assert.equal(r.ultimaCausa, 'conceito');
  assert.equal(r.answeredOn, '2026-12-13');
});

test('erro de conta desce um degrau e volta em 2 dias', () => {
  const r = T.nextRecord({ stage: 3 }, { ok: false, causa: 'conta', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 2);
  assert.equal(r.nextDue, '2026-12-15');
  assert.equal(r.causas.conta, 1);
  assert.equal(r.streak, 1);
});

test('erro de leitura desce dois degraus e não passa do chão', () => {
  const r = T.nextRecord({ stage: 2 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-15');
  const chao = T.nextRecord({ stage: 0 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(chao.stage, 0);
  const um = T.nextRecord({ stage: 3 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(um.stage, 1);
});

test('erro sem motivo mantém o comportamento antigo e não conta motivo', () => {
  const r = T.nextRecord({ stage: 2 }, { ok: false, today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(T.causeTotal(r.causas), 0);
  assert.equal(r.ultimaCausa, '');
});

test('motivo desconhecido é tratado como sem motivo', () => {
  const r = T.nextRecord({ stage: 1 }, { ok: false, causa: 'pressa', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(T.causeTotal(r.causas), 0);
});

test('erros seguidos somam, o acerto zera e o adiar não mexe', () => {
  let r = { stage: 0 };
  for (let i = 0; i < 3; i += 1) {
    r = T.nextRecord(r, { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-09' });
  }
  assert.equal(r.streak, 3);
  assert.equal(T.isLeech(r), true);
  assert.equal(T.dominantCause(r), 'conceito');

  const acerto = T.nextRecord(r, { ok: true, cardId: 'q3', today: '2026-12-10' });
  assert.equal(acerto.streak, 0);
  assert.equal(T.isLeech(acerto), false);

  const adiado = T.snoozeRecord(acerto, '2026-12-11', 'at1');
  assert.equal(adiado.streak, 0);
  assert.equal(adiado.causas.conceito, 3);
});

test('a resposta marca o dia e o adiar não marca', () => {
  const r = T.nextRecord({}, { ok: false, causa: 'conta', today: '2026-12-13' });
  assert.equal(r.answeredOn, '2026-12-13');
  const s = T.snoozeRecord({}, '2026-12-13', 'at1');
  assert.equal(s.answeredOn, null);
  assert.equal(T.reviewsToday({ a: r, b: s }, '2026-12-13'), 1);
});

test('a fila do dia respeita o teto e o excedente fica para depois', () => {
  const fila = T.queueForToday({}, T.CARDS, {}, '2026-12-09', 8);
  assert.equal(fila.length, 8);
  assert.equal(T.dueCards({}, T.CARDS, '2026-12-09').length, 11);
});

test('cartões já respondidos hoje descontam do teto', () => {
  const progress = {};
  for (const card of T.CARDS.slice(0, 3)) {
    progress[card.id] = { answeredOn: '2026-12-09', nextDue: '2026-12-20' };
  }
  assert.equal(T.reviewsToday(progress, '2026-12-09'), 3);
  assert.equal(T.queueForToday(progress, T.CARDS, {}, '2026-12-09', 8).length, 5);
});

test('teto atingido devolve fila vazia, mesmo com cartões vencidos', () => {
  const progress = {};
  for (const card of T.CARDS.slice(0, 8)) {
    progress[card.id] = { answeredOn: '2026-12-09', nextDue: '2026-12-20' };
  }
  assert.equal(T.queueForToday(progress, T.CARDS, {}, '2026-12-09', 8).length, 0);
});

test('teto inválido cai no padrão', () => {
  assert.equal(T.toLimit(0), T.DAILY_LIMIT_DEFAULT);
  assert.equal(T.toLimit(999), T.DAILY_LIMIT_DEFAULT);
  assert.equal(T.toLimit('8'), 8);
});

test('a fila põe o mais atrasado na frente e o empacotado no empate', () => {
  const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const progress = {
    a: { nextDue: '2026-12-09', streak: 0 },
    b: { nextDue: '2026-12-07', streak: 0 },
    c: { nextDue: '2026-12-09', streak: 1 },
  };
  const fila = T.queueForToday(progress, cards, {}, '2026-12-09', 10);
  assert.deepEqual(fila.map((card) => card.id), ['b', 'c', 'a']);
});

test('registro antigo sem sequência deduz pelo total de erros', () => {
  assert.equal(T.normalizeRecord({ hits: 0, misses: 3 }).streak, 3);
  assert.equal(T.normalizeRecord({ hits: 1, misses: 3 }).streak, 0);
  assert.equal(T.normalizeRecord({ hits: 1, misses: 3, streak: 4 }).streak, 4);
});

test('registro antigo sem contadores continua somando', () => {
  const r = T.nextRecord({ nextDue: '2026-01-01' }, { ok: true, cardId: 'q3', today: '2026-12-09' });
  assert.equal(Number.isFinite(r.hits), true);
  assert.equal(r.hits, 1);
  assert.equal(r.misses, 0);
});

test('adiar empurra para amanhã sem contar acerto nem erro', () => {
  const prev = { stage: 2, hits: 3, misses: 1, nextDue: '2026-12-09' };
  const r = T.snoozeRecord(prev, '2026-12-09');
  assert.equal(r.nextDue, '2026-12-10');
  assert.equal(r.stage, 2);
  assert.equal(r.hits, 3);
  assert.equal(r.misses, 1);
});

test('formato antigo migra sem perder o progresso', () => {
  const v1 = { q3: { stage: 2, nextDue: '2026-12-20', hits: 2, misses: 0 } };
  const state = T.migrateState(v1);
  assert.equal(state.version, T.STATE_VERSION);
  assert.deepEqual(Object.keys(state.progress), ['q3']);
  assert.equal(state.progress.q3.stage, 2);
  assert.deepEqual(state.cards, []);
  assert.equal(state.last, null);
});

test('formato novo atravessa a migração intacto', () => {
  const v2 = { version: 2, progress: { q3: { stage: 1, nextDue: '2026-12-12', hits: 1, misses: 0 } }, cards: [], last: null };
  const state = T.migrateState(v2);
  assert.equal(state.version, T.STATE_VERSION);
  assert.equal(state.progress.q3.nextDue, '2026-12-12');
});

test('cartão próprio guarda a dica na migração', () => {
  const state = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: '  comece pelo iodo  ' }],
    deleted: [],
  });
  assert.equal(state.cards[0].dica, 'comece pelo iodo');
});

test('cartão antigo sem dica vira dica vazia', () => {
  const state = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  assert.equal(state.cards[0].dica, '');
  assert.equal(T.cardDica({}), '');
  assert.equal(T.cardDica({ dica: '  veja o desenho  ' }), 'veja o desenho');
});

test('a importação mantém a dica do cartão', () => {
  const backup = {
    app: 'dsh-flashcards', version: 2, progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'pense na figura' }],
  };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.state.cards[0].dica, 'pense na figura');
});

test('exportar e importar fazem ida e volta', () => {
  const state = T.migrateState({ q3: { stage: 2, nextDue: '2026-12-20', hits: 2, misses: 1 } });
  const backup = T.buildBackup(state, T.CARDS, '2026-12-09');
  assert.equal(backup.app, 'dsh-flashcards');
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.state.progress.q3.hits, 2);
  assert.equal(parsed.state.progress.q3.misses, 1);
});

test('arquivo que não é JSON é recusado', () => {
  assert.equal(T.parseBackup('nao e json').ok, false);
});

test('arquivo sem marca do plugin é recusado', () => {
  assert.equal(T.parseBackup('{}').ok, false);
  assert.equal(T.parseBackup(JSON.stringify({ version: 2, progress: {} })).ok, false);
});

test('cartão próprio inválido derruba a importação', () => {
  const backup = { app: 'dsh-flashcards', version: 2, exportedAt: '2026-12-09', progress: {}, cards: [{ materia: 'Matemática' }] };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, false);
});

test('cartão próprio válido entra na importação', () => {
  const backup = {
    app: 'dsh-flashcards', version: 2, exportedAt: '2026-12-09', progress: {},
    cards: [{ id: 'c1', numero: 'Extra', materia: 'Matemática', tema: 'Frações', pergunta: 'Quanto é 1/2 + 1/3?', resposta: '5/6' }],
  };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.state.cards.length, 1);
  assert.equal(parsed.state.cards[0].tema, 'Frações');
});

test('o painel usa os nomes reais das variáveis do tema', () => {
  for (const inventada of ['--dsw-alias-text,', '--dsw-alias-text-muted', '--dsw-alias-border,', '--dsw-alias-surface', '--dsw-alias-accent']) {
    assert.equal(source.includes(inventada), false, 'variável que não existe no tema: ' + inventada);
  }
  for (const real of ['--dsw-alias-label-primary', '--dsw-alias-label-tertiary', '--dsw-alias-border-l2']) {
    assert.equal(source.includes(real), true, 'variável do tema ausente: ' + real);
  }
});

test('estado antigo sem temas é semeado no painel', () => {
  const estado = T.migrateState({
    version: 2,
    progress: { c1: { hits: 3, misses: 1, at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  assert.equal(estado.themes['area-assunto'].level, 2);
  assert.equal(estado.themes['area-assunto'].hits, 3);
});

test('cartão importado sem tag ganha uma pela matéria e pelo tema', () => {
  const cards = T.normalizeCustomCards([
    { id: 'c1', materia: 'Matemática', tema: 'Porcentagem', pergunta: 'p', resposta: 'r' },
  ]);
  assert.equal(cards[0].tag, 'Matemática - Porcentagem');
});

test('responder errado derruba o nível do tema e desfazer devolve', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't0' } },
  });
  const card = base.cards[0];
  const depois = T.answerState(base, card, false, '2026-12-09', 'at1');
  assert.equal(depois.themes['area-assunto'].level, 4);
  assert.equal(depois.themes['area-assunto'].misses, 1);
  assert.equal(depois.last.themes['area-assunto'].level, 5);

  const desfeito = T.undoTheme(depois.last.themes, depois.themes, depois.last.themeKey, 'at2');
  assert.equal(desfeito['area-assunto'].level, 5);
  assert.equal(desfeito['area-assunto'].misses, 0);
});

test('acerto no topo continua 5 e conta o acerto', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't0' } },
  });
  const depois = T.answerState(base, base.cards[0], true, '2026-12-09', 'at1');
  assert.equal(depois.themes['area-assunto'].level, 5);
  assert.equal(depois.themes['area-assunto'].hits, 6);
});

test('erro no chão continua 0 e conta o erro', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 0, hits: 0, misses: 0, at: 't0' } },
  });
  const depois = T.answerState(base, base.cards[0], false, '2026-12-09', 'at1');
  assert.equal(depois.themes['area-assunto'].level, 0);
  assert.equal(depois.themes['area-assunto'].misses, 1);
});

test('adiar não muda o placar do tema', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } },
  });
  const depois = T.snoozeState(base, base.cards[0], '2026-12-09', 'at1');
  assert.deepEqual(depois.themes, base.themes);
  assert.equal(depois.progress.c1.nextDue, '2026-12-10');
});

test('o ranking do painel põe o tema mais fraco na frente', () => {
  const rows = T.themeRanking(
    {
      'area-forte': { label: 'Área - forte', level: 5, hits: 5, misses: 0, at: 't1' },
      'area-fraca': { label: 'Área - fraca', level: 1, hits: 3, misses: 2, at: 't2' },
    },
    [{ id: 'a', tag: 'Área - fraca' }],
    { a: { nextDue: '2026-12-09' } },
    '2026-12-09',
  );
  assert.deepEqual(rows.map((row) => row.key), ['area-fraca', 'area-forte']);
  assert.equal(rows[0].cards, 1);
  assert.equal(rows[0].due, 1);
});

test('o painel também semeia tema vazio com progresso, inclusive de base', () => {
  const estado = T.migrateState({
    version: 2,
    progress: { q27: { hits: 1, misses: 0, at: 't1' }, q3: { hits: 0, misses: 1, at: 't0' } },
    cards: [],
    themes: {},
    deleted: [],
  });
  assert.equal(estado.themes['historia-antiga-democracia-ateniense'].level, 1);
  assert.equal(estado.themes['analise-combinatoria-principio-multiplicativo'].misses, 1);
});

test('o formato antigo v1 também semeia os temas de base', () => {
  const estado = T.migrateState({ q27: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10' } });
  assert.equal(estado.themes['historia-antiga-democracia-ateniense'].level, 1);
});

test('renomear no painel troca a tag dos cartões de base e move o nível', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'optica-geometrica-espelho-plano': { label: 'Óptica geométrica - espelho plano', level: 4, hits: 5, misses: 1, at: 't0' },
    },
  });
  const depois = T.renameThemeInState(base, 'optica-geometrica-espelho-plano', 'Óptica - espelho plano', 't1');
  assert.equal(depois.themes['optica-espelho-plano'].level, 4);
  assert.equal(depois.themes['optica-espelho-plano'].hits, 5);
  assert.equal(depois.themes['optica-geometrica-espelho-plano'], undefined);
  assert.deepEqual(depois.themeDeleted, [{ key: 'optica-geometrica-espelho-plano', at: 't1' }]);

  const cartoes = T.withTagOverrides(T.CARDS, depois.tags);
  const q55 = cartoes.find((card) => card.id === 'q55');
  assert.equal(q55.tag, 'Óptica - espelho plano');
});

test('o ranking do painel mostra o nome novo depois de renomear', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'optica-geometrica-espelho-plano': { label: 'Óptica geométrica - espelho plano', level: 4, hits: 5, misses: 1, at: 't0' },
    },
  });
  const depois = T.renameThemeInState(base, 'optica-geometrica-espelho-plano', 'Óptica - espelho plano', 't1');
  const ranking = T.themeRanking(
    depois.themes,
    T.withTagOverrides(T.CARDS, depois.tags),
    depois.progress,
    '2026-12-09',
  );
  assert.ok(ranking.find((linha) => linha.label === 'Óptica - espelho plano'));
  assert.equal(ranking.some((linha) => linha.label === 'Óptica geométrica - espelho plano'), false);
});

test('renomear no painel recusa nome repetido', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't0' },
      'area-b': { label: 'Área - B', level: 2, hits: 2, misses: 0, at: 't0' },
    },
  });
  assert.throws(() => T.renameThemeInState(base, 'area-a', 'Área - B', 't1'), /ja existe/);
});

test('desfazer devolve a sequência e as causas do cartão', () => {
  const base = T.migrateState({
    version: 2,
    progress: {
      c1: {
        stage: 2, hits: 2, misses: 1, streak: 1, at: 't0',
        causas: { conceito: 1, conta: 0, leitura: 0 }, ultimaCausa: 'conceito',
      },
    },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  const depois = T.answerState(base, base.cards[0], false, '2026-12-09', 'at1', 'conta');
  assert.equal(depois.progress.c1.streak, 2);
  assert.equal(depois.progress.c1.causas.conta, 1);
  assert.equal(depois.themes['area-assunto'].causas.conta, 1);
  assert.equal(depois.last.previous.streak, 1);
  assert.equal(depois.last.previous.causas.conta, 0);
  const desfeito = T.undoTheme(depois.last.themes, depois.themes, depois.last.themeKey, 'at2');
  assert.equal(desfeito['area-assunto'].causas.conta, 0);
});

test('a migração preserva sequência, causas e dia da resposta', () => {
  const estado = T.migrateState({
    version: 2,
    progress: {
      c1: {
        stage: 1, hits: 1, misses: 0, streak: 2,
        causas: { conceito: 2, conta: 0, leitura: 0 }, ultimaCausa: 'conceito',
        answeredOn: '2026-12-09',
      },
    },
    cards: [],
    deleted: [],
    themes: {},
  });
  assert.equal(estado.progress.c1.streak, 2);
  assert.equal(estado.progress.c1.causas.conceito, 2);
  assert.equal(estado.progress.c1.ultimaCausa, 'conceito');
  assert.equal(estado.progress.c1.answeredOn, '2026-12-09');
});

test('cartão enviado com motivo guarda o motivo original', () => {
  const cards = T.normalizeCustomCards([
    { id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: 'conta' },
    { id: 'c2', pergunta: 'p', resposta: 'r', causaOriginal: 'pressa' },
  ], []);
  assert.equal(cards[0].causaOriginal, 'conta');
  assert.equal(cards[1].causaOriginal, '');
});

// ---------------- ponte com o chat ----------------

function servicosFalsos(promptResult) {
  const chamadas = [];
  const sessions = {
    async create(opts) { chamadas.push(['create', opts]); return 's1'; },
    retain(id, opts) {
      chamadas.push(['retain', id, opts.source]);
      return {
        ready: Promise.resolve(),
        binding: {
          session: {
            async prompt(content, mode) {
              chamadas.push(['prompt', content[0].text, mode]);
              return promptResult;
            },
          },
        },
        release() { chamadas.push(['release']); },
      };
    },
  };
  const uiWorkspace = { openSession(id) { chamadas.push(['open', id]); } };
  return { chamadas, sessions, uiWorkspace };
}

test('abrirConversa cria, retém, envia, libera e abre', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const id = await T.abrirConversa({ sessions, uiWorkspace, cwd: '/estudos', texto: 'oi' });
  assert.equal(id, 's1');
  assert.deepEqual(chamadas.map((chamada) => chamada[0]), ['create', 'retain', 'prompt', 'release', 'open']);
  assert.equal(chamadas[0][1].cwd, '/estudos');
  assert.equal(chamadas[1][2], 'gateway');
  assert.equal(chamadas[2][1], 'oi');
  assert.equal(chamadas[2][2], 'queue');
  assert.equal(chamadas[4][1], 's1');
});

test('abrirConversa cria a conversa dentro do workspace da pasta', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const workspaces = {
    async create(input) {
      chamadas.push(['workspace', input]);
      return { workspaceId: 'w1', path: input.path };
    },
  };
  const id = await T.abrirConversa({ sessions, uiWorkspace, workspaces, cwd: '/estudos', texto: 'oi' });
  assert.equal(id, 's1');
  assert.deepEqual(chamadas.map((chamada) => chamada[0]), ['workspace', 'create', 'retain', 'prompt', 'release', 'open']);
  assert.deepEqual(chamadas[0][1], { path: '/estudos' });
  assert.deepEqual(chamadas[1][1], { workspaceId: 'w1' });
});

test('abrirConversa volta ao cwd quando a pasta nao vira workspace', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const workspaces = {
    async create() {
      throw new Error('workspace indisponivel');
    },
  };
  await T.abrirConversa({ sessions, uiWorkspace, workspaces, cwd: '/estudos', texto: 'oi' });
  assert.deepEqual(chamadas[0][1], { cwd: '/estudos' });
});

test('abrirConversa libera a referência e não abre quando o envio falha', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: false, error: { message: 'sessao ocupada' } });
  await assert.rejects(
    T.abrirConversa({ sessions, uiWorkspace, cwd: '', texto: 'oi' }),
    /sessao ocupada/,
  );
  assert.deepEqual(chamadas.map((chamada) => chamada[0]), ['create', 'retain', 'prompt', 'release']);
  assert.equal(chamadas[0][1].cwd, undefined);
});

test('abrirConversa explica quando falta o serviço de conversas', async () => {
  await assert.rejects(T.abrirConversa({ sessions: null, uiWorkspace: {}, texto: 'x' }), /conversas/);
  await assert.rejects(T.abrirConversa({ sessions: {}, uiWorkspace: null, texto: 'x' }), /conversas/);
});

test('o prompt da variação fixa o método e manda registrar com variacaoDe', () => {
  const card = T.CARDS[0];
  const texto = T.montarPromptVariacao({ card, tema: { label: card.tag, level: 0, hits: 0, misses: 1 } });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /variacaoDe: "q3"/);
  assert.match(texto, /dica2/);
  assert.match(texto, /Mantenha o método/);
  assert.match(texto, /nível 0 de 5/);
});

test('o prompt de destravar leva o motivo, o tema e os últimos erros', () => {
  const card = T.CARDS[0];
  const erros = [{ card: T.CARDS[1], rec: { ultimaCausa: 'conta' } }];
  const texto = T.montarPromptDestravar({
    card,
    tema: { label: card.tag, level: 1, hits: 1, misses: 2 },
    motivo: 'conceito',
    erros,
  });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /lacuna teórica/i);
  assert.match(texto, /nível 1 de 5, 1 acertos e 2 erros/);
  assert.match(texto, /Atenas/);
  assert.match(texto, /motivo: conta/);
  assert.match(texto, /Não entregue a resolução completa/);
});

test('o pedido de ajuda leva o tema e os erros e manda explicar sem entregar', () => {
  const card = T.CARDS[0];
  const erros = [{ card: T.CARDS[1], rec: { ultimaCausa: 'conta' } }];
  const texto = T.montarPromptAjuda({
    card,
    tema: { label: card.tag, level: 2, hits: 3, misses: 4 },
    erros,
  });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /Resolução que eu vou conferir/);
  assert.match(texto, /nível 2 de 5, 3 acertos e 4 erros/);
  assert.match(texto, /Atenas/);
  assert.match(texto, /motivo: conta/);
  assert.match(texto, /o que eu já entendi e onde travei/);
  assert.match(texto, /não registre nada no painel/);
  assert.match(texto, /Não entregue a resolução completa/);
});

test('o pedido de ajuda usa a explicação anterior quando existe', () => {
  const card = { numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', pergunta: 'p', resposta: 'r' };
  const texto = T.montarPromptAjuda({
    card, erros: [], explicacao: { texto: 'travei na fração', at: 't1' },
  });
  assert.match(texto, /travei na fração/);
  assert.match(texto, /Tema: Matemática - Combinatória/);
});

test('o histórico do tema junta os últimos erros e ignora outro tema', () => {
  const cards = [
    { id: 'a', tag: 'Área - assunto', numero: 'Q1', pergunta: 'pa' },
    { id: 'b', tag: 'Área - assunto', numero: 'Q2', pergunta: 'pb' },
    { id: 'c', tag: 'Outra - coisa', numero: 'Q3', pergunta: 'pc' },
  ];
  const progress = {
    a: { misses: 1, at: '2026-12-01' },
    b: { misses: 2, at: '2026-12-05' },
    c: { misses: 1, at: '2026-12-09' },
  };
  const linhas = T.errosDoTema(cards, progress, 'Área - assunto', 2);
  assert.deepEqual(linhas.map((item) => item.card.id), ['b', 'a']);
});

test('variação pendente é reconhecida e some depois da resposta', () => {
  const cards = [{ id: 'a' }, { id: 'v', variacaoDe: 'a' }];
  assert.ok(T.variacaoPendenteDe(cards, {}, 'a'));
  assert.equal(T.variacaoPendenteDe(cards, { v: { answeredOn: '2026-12-09' } }, 'a'), null);
  assert.equal(T.cardPai(cards, cards[1]).id, 'a');
});

test('variação pendente vai na frente dos outros cartões do mesmo atraso', () => {
  const cards = [
    { id: 'a', tag: 'Área - assunto' },
    { id: 'v', tag: 'Área - assunto', variacaoDe: 'a' },
    { id: 'b', tag: 'Área - assunto' },
  ];
  const progress = { b: { nextDue: '2026-12-09', streak: 2 } };
  const fila = T.queueForToday(progress, cards, {}, '2026-12-09', 10);
  assert.deepEqual(fila.map((card) => card.id), ['v', 'b', 'a']);
});

// ---------------- matemática e imagens ----------------

test('a divisão de matemática separa inline e bloco do texto comum', () => {
  assert.deepEqual(T.dividirMatematica('sem formula'), [{ tipo: 'texto', valor: 'sem formula' }]);
  assert.deepEqual(T.dividirMatematica('a $x^2$ b'), [
    { tipo: 'texto', valor: 'a ' },
    { tipo: 'inline', valor: 'x^2' },
    { tipo: 'texto', valor: ' b' },
  ]);
  assert.deepEqual(T.dividirMatematica('veja $$\\frac{1}{2}$$ fim'), [
    { tipo: 'texto', valor: 'veja ' },
    { tipo: 'bloco', valor: '\\frac{1}{2}' },
    { tipo: 'texto', valor: ' fim' },
  ]);
  assert.deepEqual(T.dividirMatematica('nao fecha $x'), [{ tipo: 'texto', valor: 'nao fecha $x' }]);
  assert.deepEqual(T.dividirMatematica('vazio $$ $$ fica'), [{ tipo: 'texto', valor: 'vazio $$ $$ fica' }]);
});

test('cifrão de dinheiro não vira fórmula', () => {
  assert.deepEqual(T.dividirMatematica('custa $5 e $10'), [{ tipo: 'texto', valor: 'custa $5 e $10' }]);
  assert.deepEqual(T.dividirMatematica('$ x $ não conta'), [{ tipo: 'texto', valor: '$ x $ não conta' }]);
});

test('a imagem do cartão exige id de sha256 e tipo conhecido', () => {
  const id = 'a'.repeat(64);
  const imagem = T.normalizeImage({ id, mediaType: 'image/png', width: 10.7, height: 0, alt: '  desenho  ' });
  assert.deepEqual(imagem, { id, mediaType: 'image/png', width: 10, height: 0, alt: 'desenho' });
  assert.equal(T.normalizeImage({ id: 'curto', mediaType: 'image/png' }), null);
  assert.equal(T.normalizeImage({ id, mediaType: 'image/gif' }), null);
  assert.equal(T.normalizeImage(null), null);
});

test('a edição com imagem desempata pelo id do arquivo', () => {
  const id = 'a'.repeat(64);
  const outro = 'b'.repeat(64);
  const um = { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: { id, mediaType: 'image/png', width: 1, height: 1, alt: '' }, at: 't1' } };
  const dois = { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: { id: outro, mediaType: 'image/png', width: 1, height: 1, alt: '' }, at: 't1' } };
  assert.deepEqual(T.mergeEdits(um, dois), T.mergeEdits(dois, um));
  const cards = [{ id: 'q3', pergunta: 'velha', resposta: 'r' }];
  assert.equal(T.applyEdits(cards, um)[0].imagem.id, id);
  const sem = T.applyEdits(cards, { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: null, at: 't1' } });
  assert.equal(sem[0].imagem, null);
});

// ---------------- diagnóstico e mini-simulado ----------------

const CARTOES_DIAG = [
  { id: 'a', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pa' },
  { id: 'b', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pb' },
  { id: 'c', materia: 'Física', tag: 'Física - y', pergunta: 'pc' },
  { id: 'd', materia: 'História', tag: 'História - z', pergunta: 'pd' },
];

test('o diagnóstico por matéria ordena da pior taxa para a melhor', () => {
  const progress = {
    a: { hits: 3, misses: 1, at: 't1' },
    c: { hits: 0, misses: 2, at: 't1' },
  };
  const rows = T.diagnosticoPorMateria(CARTOES_DIAG, progress, '2026-12-09');
  assert.deepEqual(rows.map((row) => row.materia), ['Física', 'Matemática', 'História']);
  assert.equal(rows[0].taxa, 0);
  assert.equal(rows[1].taxa, 0.75);
  assert.equal(rows[1].acertos, 3);
  assert.equal(rows[1].erros, 1);
  assert.equal(rows[1].cartoes, 2);
  assert.equal(rows[2].taxa, null);
  assert.equal(rows[2].cartoes, 1);
});

test('o diagnóstico conta pendentes de hoje', () => {
  const progress = { c: { hits: 0, misses: 2, nextDue: '2026-12-20', at: 't1' } };
  const rows = T.diagnosticoPorMateria(CARTOES_DIAG, progress, '2026-12-09');
  const fisica = rows.find((row) => row.materia === 'Física');
  assert.equal(fisica.pendentes, 0);
  const matematica = rows.find((row) => row.materia === 'Matemática');
  assert.equal(matematica.pendentes, 2);
});

function cartoesComErro() {
  return [
    { id: 'm1', materia: 'Matemática', pergunta: 'pm1' },
    { id: 'm2', materia: 'Matemática', pergunta: 'pm2' },
    { id: 'f1', materia: 'Física', pergunta: 'pf1' },
    { id: 'h1', materia: 'História', pergunta: 'ph1' },
  ];
}

test('o simulado mistura matérias e respeita a quantidade', () => {
  const progress = {
    m1: { hits: 0, misses: 1, at: 't1' },
    m2: { hits: 0, misses: 1, at: 't1' },
    f1: { hits: 0, misses: 1, at: 't1' },
    h1: { hits: 0, misses: 1, at: 't1' },
  };
  const lista = T.montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 7 });
  assert.equal(lista.itens.length, 4);
  assert.equal(lista.pedido, 4);
  assert.equal(lista.disponiveis, 4);
  const materias = lista.itens.map((id) => cartoesComErro().find((c) => c.id === id).materia);
  assert.equal(new Set(materias).size, 3);
  // As duas primeiras sempre trocam de matéria.
  assert.notEqual(materias[0], materias[1]);
});

test('o simulado é determinístico com a mesma semente', () => {
  const progress = { m1: { misses: 1 }, m2: { misses: 1 }, f1: { misses: 1 }, h1: { misses: 1 } };
  const um = T.montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 42 });
  const dois = T.montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 42 });
  assert.deepEqual(um, dois);
});

test('o simulado só usa cartões com erro e avisa quando tem menos', () => {
  const progress = { m1: { hits: 3, misses: 0 }, m2: { hits: 0, misses: 2 } };
  const lista = T.montarSimulado(cartoesComErro(), progress, { quantidade: 10, semente: 1 });
  assert.deepEqual(lista.itens, ['m2']);
  assert.equal(lista.disponiveis, 1);
  assert.equal(lista.pedido, 10);
});

test('o simulado sem nenhum erro devolve lista vazia', () => {
  const lista = T.montarSimulado(cartoesComErro(), {}, { quantidade: 5, semente: 1 });
  assert.deepEqual(lista.itens, []);
  assert.equal(lista.disponiveis, 0);
});

test('o relógio do simulado revela sozinho ao chegar a zero', () => {
  const inicio = { fase: 'pergunta', restante: 2, duracao: 2 };
  const um = T.ticSimulado(inicio);
  assert.equal(um.restante, 1);
  assert.equal(um.fase, 'pergunta');
  const zero = T.ticSimulado(um);
  assert.equal(zero.restante, 0);
  assert.equal(zero.fase, 'revelado');
  assert.equal(zero.esgotado, true);
  assert.equal(T.ticSimulado(zero), null);
  assert.equal(T.ticSimulado(null), null);
});

test('os segundos usados respeitam a duração', () => {
  assert.equal(T.segundosUsados({ duracao: 150, restante: 30 }), 120);
  assert.equal(T.segundosUsados({ duracao: 150, restante: 0 }), 150);
  assert.equal(T.segundosUsados({ duracao: 150, restante: 999 }), 0);
  assert.equal(T.segundosUsados(null), 0);
});

test('o resumo do simulado soma acertos, puladas, tempo e matéria', () => {
  const cards = CARTOES_DIAG;
  const simulado = {
    itens: ['a', 'c'],
    respostas: [
      { cardId: 'a', ok: true, causa: '', segundos: 60, esgotado: false },
      { cardId: 'c', ok: null, causa: '', segundos: 150, esgotado: true },
    ],
  };
  const resumo = T.resumirSimulado(simulado, cards);
  assert.equal(resumo.total, 2);
  assert.equal(resumo.acertos, 1);
  assert.equal(resumo.erros, 0);
  assert.equal(resumo.puladas, 1);
  assert.equal(resumo.naoAlcancadas, 0);
  assert.equal(resumo.totalSegundos, 210);
  assert.equal(resumo.mediaSegundos, 105);
  assert.equal(resumo.porMateria.length, 2);
  assert.equal(resumo.itens[0].ok, true);
  assert.equal(resumo.itens[1].pulada, true);
  assert.equal(resumo.itens[1].esgotado, true);
});

test('o resumo mostra itens não alcançados', () => {
  const resumo = T.resumirSimulado({ itens: ['a', 'c'], respostas: [{ cardId: 'a', ok: false, causa: 'conta', segundos: 10 }] }, CARTOES_DIAG);
  assert.equal(resumo.erros, 1);
  assert.equal(resumo.naoAlcancadas, 1);
  assert.equal(resumo.itens[1].respondida, false);
});

test('o desfazer vence a fusão com a resposta já gravada', () => {
  const base = T.migrateState({
    version: 2,
    progress: {
      c1: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20', at: 't0' },
    },
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 1, hits: 1, misses: 0, at: 't0' } },
  });
  const resposta = T.answerState(base, base.cards[0], true, '2026-12-09', 't1');
  const at = 't2';
  const desfeito = {
    ...resposta,
    progress: { ...resposta.progress, c1: { ...resposta.last.previous, at } },
    themes: T.undoTheme(resposta.last.themes, resposta.themes, resposta.last.themeKey, at),
    last: null,
  };
  const disco = mergeStates(emptyState(), T.migrateState(resposta));
  const fundido = T.mergeStates(desfeito, disco);
  assert.equal(fundido.progress.c1.stage, 1);
  assert.equal(fundido.progress.c1.nextDue, '2026-12-20');
  assert.equal(fundido.progress.c1.at, at);
  assert.equal(fundido.themes['area-assunto'].level, 1);
  assert.equal(fundido.themes['area-assunto'].hits, 1);
});

test('desfazer a primeira resposta devolve o cartão para a fila e zera o tema', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  const resposta = T.answerState(base, base.cards[0], true, '2026-12-09', 't1');
  const at = 't2';
  const desfeito = {
    ...resposta,
    progress: { ...resposta.progress, c1: T.registroNeutro(at) },
    themes: T.undoTheme(resposta.last.themes, resposta.themes, resposta.last.themeKey, at),
    last: null,
  };
  const disco = mergeStates(emptyState(), T.migrateState(resposta));
  const fundido = T.mergeStates(desfeito, disco);
  assert.equal(fundido.progress.c1.stage, 0);
  assert.equal(fundido.progress.c1.nextDue, null);
  assert.equal(fundido.progress.c1.answeredOn, null);
  assert.equal(T.isDue(fundido.progress.c1, '2026-12-10'), true);
  assert.equal(fundido.themes['area-assunto'].level, 0);
  assert.equal(fundido.themes['area-assunto'].hits, 0);
});

test('saveState devolve falso quando o navegador recusa a cópia', () => {
  let definition;
  const window = {
    __ModuleLoader__: { load(d) { definition = d; } },
    localStorage: {
      getItem: () => null,
      setItem() { throw new Error('cota cheia'); },
      removeItem: () => {},
    },
  };
  vm.runInContext(source, vm.createContext({ window, console }), { filename: 'client.js' });
  const T2 = definition.factory(fakeRequire({})).__test;
  assert.equal(T2.saveState({ version: 3, progress: {}, cards: [], deleted: [], themes: {} }), false);
});

test('adiantar escolhe a próxima revisão que não foi respondida hoje', () => {
  const futuros = [{ card: { id: 'a' } }, { card: { id: 'b' } }, { card: { id: 'c' } }];
  const progress = {
    a: { nextDue: '2026-12-20', answeredOn: '2026-12-09' },
    b: { nextDue: '2026-12-21', answeredOn: '2026-12-01' },
    c: { nextDue: '2026-12-22', answeredOn: '2026-12-09' },
  };
  assert.equal(T.primeiroAdiantavel(futuros, progress, '2026-12-09').card.id, 'b');
  assert.equal(T.primeiroAdiantavel(futuros, { a: progress.a, c: progress.c }, '2026-12-09'), null);
  assert.equal(T.primeiroAdiantavel([], progress, '2026-12-09'), null);
  assert.equal(T.primeiroAdiantavel([{ card: { id: 'd' } }], { d: { nextDue: '2026-12-25' } }, '2026-12-09').card.id, 'd');
});

test('alvoAdiantavel escolhe pelo id e aceita respondida hoje quando pedido', () => {
  const futuros = [{ card: { id: 'a' } }, { card: { id: 'b' } }];
  const progress = {
    a: { nextDue: '2026-12-20', answeredOn: '2026-12-09' },
    b: { nextDue: '2026-12-21', answeredOn: '2026-12-01' },
    c: { nextDue: '2026-12-22', answeredOn: '2026-12-01' },
    d: { nextDue: '2026-12-09', answeredOn: '2026-12-01' },
  };
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'b').card.id, 'b');
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'c'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'd'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'zzz'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', '').card.id, 'b');
  assert.equal(
    T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a', { permitirRespondidaHoje: true }).card.id,
    'a',
  );
  assert.equal(
    T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a', { permitirRespondidaHoje: false }),
    null,
  );
});

test('413 é reconhecido como corpo grande e 500 não é', () => {
  const grande = T.pushErrorInfo({ status: 413 }, { error: { code: 'body-too-large', message: 'corpo acima' } });
  assert.equal(grande.tooLarge, true);
  assert.equal(grande.message, 'corpo acima');
  const outro = T.pushErrorInfo({ status: 500 }, { error: { code: 'internal', message: 'falhou' } });
  assert.equal(outro.tooLarge, false);
  assert.equal(T.pushErrorInfo({ status: 400 }, null).tooLarge, false);
});

test('responder com explicação grava o texto e o retrato da semana', () => {
  const base = T.migrateState({
    version: 4,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 4, misses: 1, at: 't0' } },
  });
  const depois = T.answerState(
    base, base.cards[0], true, '2026-12-09', '2026-12-09T10:00:00.000Z', '',
    '  somei os dois triângulos  ',
  );
  assert.equal(depois.explicacoes.c1.texto, 'somei os dois triângulos');
  assert.equal(depois.explicacoes.c1.at, '2026-12-09T10:00:00.000Z');
  const semana = T.semanaDe('2026-12-09');
  assert.deepEqual(depois.semanas[semana].temas['area-assunto'], { h: 4, m: 1 });
});

test('responder sem escrever não apaga a explicação da revisão anterior', () => {
  const base = T.migrateState({
    version: 4,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    explicacoes: { c1: { texto: 'o que eu já tinha escrito', at: '2026-12-01T10:00:00.000Z' } },
  });
  const depois = T.answerState(base, base.cards[0], true, '2026-12-09', 'at2', '', '   ');
  assert.equal(depois.explicacoes.c1.texto, 'o que eu já tinha escrito');
});

test('o destravar no chat manda o que eu escrevi e não pede de novo', () => {
  const card = { numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', pergunta: 'p', resposta: 'r' };
  const comTexto = T.montarPromptDestravar({
    card, motivo: 'conta', erros: [], explicacao: { texto: 'travei na fração', at: 't1' },
  });
  assert.match(comTexto, /travei na fração/);
  assert.match(comTexto, /Já contei o que escrevi/);
  assert.doesNotMatch(comTexto, /Comece me perguntando/);

  const semTexto = T.montarPromptDestravar({ card, motivo: '', erros: [] });
  assert.match(semTexto, /Comece me perguntando/);
  assert.doesNotMatch(semTexto, /Já contei o que escrevi/);
});

test('o marcador [[...]] separa texto e lacuna', () => {
  assert.deepEqual(T.dividirLacunas('A área é [[fórmula]].'), [
    { tipo: 'texto', valor: 'A área é ' },
    { tipo: 'lacuna', valor: 'fórmula' },
    { tipo: 'texto', valor: '.' },
  ]);
  assert.deepEqual(T.dividirLacunas('sem marcador'), [{ tipo: 'texto', valor: 'sem marcador' }]);
  assert.deepEqual(T.dividirLacunas('[[um]] e [[dois]]'), [
    { tipo: 'lacuna', valor: 'um' },
    { tipo: 'texto', valor: ' e ' },
    { tipo: 'lacuna', valor: 'dois' },
  ]);
  assert.equal(T.quantasLacunas('[[um]] e [[dois]]'), 2);
  assert.equal(T.quantasLacunas('nada'), 0);
});

test('marcador sem fechamento e marcador vazio continuam texto', () => {
  assert.deepEqual(T.dividirLacunas('abre [[sem fim'), [{ tipo: 'texto', valor: 'abre [[sem fim' }]);
  assert.deepEqual(T.dividirLacunas('[[]] vazio'), [{ tipo: 'texto', valor: '[[]] vazio' }]);
});

test('a lacuna aceita fórmula sem comer o cifrão', () => {
  const partes = T.dividirLacunas('A área é [[$\\frac{(B+b)h}{2}$]].');
  assert.equal(partes[1].tipo, 'lacuna');
  assert.equal(partes[1].valor, '$\\frac{(B+b)h}{2}$');
  assert.equal(partes[2].valor, '.');
});

test('a diferença em dias entre duas datas não escorrega no fuso', () => {
  assert.equal(T.diasEntre('2026-12-12', '2026-12-13'), 1);
  assert.equal(T.diasEntre('2026-12-12', '2026-12-12'), 0);
  assert.equal(T.diasEntre('2026-12-12', '2026-12-10'), -2);
  assert.equal(T.diasEntre('2026-12-12', '2027-04-30'), 139);
  assert.equal(T.diasEntre('2026-02-28', '2026-03-01'), 1);
  assert.equal(T.diasEntre('', '2026-12-12'), null);
  assert.equal(T.diasEntre('2026-02-30', '2026-03-01'), null);
});

test('o campo de CSV escapa aspas, vírgula e quebra de linha', () => {
  assert.equal(T.campoCsv('simples'), 'simples');
  assert.equal(T.campoCsv('com, vírgula'), '"com, vírgula"');
  assert.equal(T.campoCsv('com "aspas"'), '"com ""aspas"""');
  assert.equal(T.campoCsv('linha 1\nlinha 2'), '"linha 1\nlinha 2"');
  assert.equal(T.campoCsv('ponto; e vírgula'), 'ponto; e vírgula');
  assert.equal(T.campoCsv(null), '');
  assert.equal(T.campoCsv(7), '7');
});

test('o CSV de cartões traz BOM, cabeçalho e o progresso', () => {
  const csv = T.csvDeCartoes([
    {
      id: 'c1', numero: 'Chat 1', materia: 'Matemática', tema: 'Porcentagem',
      tag: 'Matemática - Porcentagem', pergunta: 'Quanto é "20%" de 150?',
      resposta: '30', dica: 'Divida por 5.', dica2: '',
    },
    {
      id: 'c2', numero: 'Q3', materia: 'Matemática', tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Senha\ncom 3 letras?', resposta: 'x', dica: '', dica2: '',
    },
  ], {
    c1: { stage: 2, hits: 3, misses: 1, nextDue: '2026-12-20', streak: 0 },
  }, { c2: { at: 't1', oculto: true } });

  assert.ok(csv.startsWith('\ufeff'), 'falta o BOM para o Excel');
  assert.match(csv.slice(1), /^numero,materia,tema,tag,pergunta,resposta,dica,dica2,degrau,acertos,erros,proxima_revisao,sequencia_erros,arquivado/);
  assert.match(csv, /Chat 1,Matemática,Porcentagem,Matemática - Porcentagem,"Quanto é ""20%"" de 150\?",30,Divida por 5\.,,2,3,1,2026-12-20,0,nao/);
  assert.match(csv, /"Senha\ncom 3 letras\?"/);
  const linhas = csv.split('\r\n').filter(Boolean);
  assert.equal(linhas.length, 3);
  assert.ok(linhas[2].startsWith('Q3,Matemática,Combinatória'));
  assert.ok(linhas[2].endsWith(',0,sim'));
  assert.ok(csv.endsWith('\r\n'));
});
