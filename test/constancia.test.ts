import { test } from 'node:test';
import assert from 'node:assert';
import {
  adiantarRecord,
  areaDaMateria,
  constancia,
  materiasDaArea,
  montarSimulado,
  nextRecord,
  normalizeRecord,
} from '../src/shared/logic.ts';
import type { SimuladoOptions } from '../src/shared/logic.ts';
import { contentKey, mergeStates, normalizeState } from '../src/shared/merge.ts';
import { comRevisao, dailyFromProgress, mergeDaily, normalizeDaily } from '../src/shared/daily.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';

const T = getClientTestApi(loadClient().plugin);
const HOJE = '2026-12-09';

test('o mapa ignora chave inválida, id repetido e a chave perigosa', () => {
  const mapa = normalizeDaily({
    '2026-12-09': ['q3', 'q3', 'q27', '', '__proto__'],
    '09/12/2026': ['q40'],
    '2026-12-08': ['q40', 7, null],
  });
  assert.deepEqual(mapa, { '2026-12-08': ['q40'], '2026-12-09': ['q27', 'q3'] });
  assert.equal(Object.prototype.hasOwnProperty.call(mapa, '__proto__'), false);
});

test('o mapa guarda só os 90 dias mais recentes', () => {
  const bruto: Record<string, string[]> = {};
  for (let dia = 1; dia <= 100; dia += 1) {
    const data = '2026-' + String(Math.floor((dia - 1) / 28) + 1).padStart(2, '0') + '-'
      + String(((dia - 1) % 28) + 1).padStart(2, '0');
    bruto[data] = ['q3'];
  }
  const mapa = normalizeDaily(bruto);
  const chaves = Object.keys(mapa);
  assert.equal(chaves.length, 90);
  assert.equal(chaves[0], Object.keys(bruto).sort()[10]);
});

test('acrescentar revisão não duplica o cartão no mesmo dia', () => {
  const um = comRevisao({}, HOJE, 'q3');
  const dois = comRevisao(um, HOJE, 'q3');
  assert.deepEqual(dois, { [HOJE]: ['q3'] });
  assert.deepEqual(comRevisao(dois, HOJE, 'q27'), { [HOJE]: ['q27', 'q3'] });
});

test('a união de dois aparelhos não conta o mesmo dia duas vezes', () => {
  const pc = { [HOJE]: ['q3'] };
  const celular = { [HOJE]: ['q3', 'q27'] };
  assert.deepEqual(mergeDaily(pc, celular), { [HOJE]: ['q27', 'q3'] });
  assert.deepEqual(mergeDaily(celular, pc), mergeDaily(pc, celular));
  assert.deepEqual(mergeDaily(pc, {}), normalizeDaily(pc));
});

test('a marca de constância é aditiva: fusão com o disco não a apaga', () => {
  // É o cenário do desfazer: o painel mandaria o mapa sem o id, mas o disco
  // ainda tem a marca, e a união a mantém. Por isso o desfazer não mexe nela.
  const disco = { [HOJE]: ['q3'] };
  assert.deepEqual(mergeDaily({}, disco), { [HOJE]: ['q3'] });
  assert.deepEqual(mergeDaily(disco, {}), { [HOJE]: ['q3'] });
});

test('a migração da versão 2 preenche o mapa pelo último dia respondido', () => {
  const antigo = {
    version: 2,
    progress: {
      q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', answeredOn: HOJE },
      q27: { stage: 0, hits: 0, misses: 1, nextDue: '2026-12-10', answeredOn: '2026-12-08' },
      q40: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-15' },
    },
    cards: [],
    deleted: [],
    themes: {},
  };
  const estado = normalizeState(antigo);
  assert.equal(estado.version, 4);
  assert.deepEqual(estado.daily, { '2026-12-08': ['q27'], [HOJE]: ['q3'] });
  assert.deepEqual(dailyFromProgress(antigo.progress), estado.daily);
});

test('a faixa conta cartões distintos por dia e a sequência ativa', () => {
  const daily = {
    '2026-12-09': ['q3', 'q27'],
    '2026-12-08': ['q3'],
    '2026-12-07': ['q40'],
    '2026-12-05': ['q3'],
  };
  const faixa = constancia(daily, HOJE, { janela: 30 });
  assert.equal(faixa.janela, 30);
  assert.equal(faixa.dias.length, 30);
  const ultimo = faixa.dias[29];
  const anterior = faixa.dias[28];
  const retrasado = faixa.dias[27];
  const vazio = faixa.dias[26];
  assert.ok(ultimo && anterior && retrasado && vazio);
  assert.equal(ultimo.date, HOJE);
  assert.equal(ultimo.count, 2);
  assert.equal(anterior.count, 1);
  assert.equal(retrasado.count, 1);
  assert.equal(vazio.count, 0);
  assert.equal(faixa.total, 5);
  assert.equal(faixa.sequencia, 3);
  assert.equal(faixa.ativaHoje, true);
  assert.equal(faixa.semHistorico, false);
});

test('sem revisão hoje, a sequência termina ontem', () => {
  const daily = { '2026-12-08': ['q3'], '2026-12-07': ['q27'] };
  const faixa = constancia(daily, HOJE, { janela: 30 });
  assert.equal(faixa.ativaHoje, false);
  assert.equal(faixa.sequencia, 2);
});

test('mapa vazio não inventa sequência nem histórico', () => {
  const faixa = constancia({}, HOJE, { janela: 60 });
  assert.equal(faixa.janela, 60);
  assert.equal(faixa.dias.length, 60);
  assert.equal(faixa.total, 0);
  assert.equal(faixa.sequencia, 0);
  assert.equal(faixa.semHistorico, true);
});

test('a janela aceita 30 e 60 e cai em 30 quando o valor é inválido', () => {
  assert.equal(constancia({}, HOJE, { janela: 60 }).janela, 60);
  assert.equal(constancia({}, HOJE, { janela: 45 }).janela, 45);
  assert.equal(constancia({}, HOJE, { janela: 'x' }).janela, 30);
  assert.equal(constancia({}, HOJE, { janela: 0 }).janela, 30);
  assert.equal(constancia({}, HOJE, { janela: 200 }).janela, 30);
});

test('adiantar muda só o vencimento e o carimbo, nunca o histórico', () => {
  const antes = {
    stage: 2, hits: 3, misses: 1, nextDue: '2026-12-20', at: '2026-12-01T10:00:00.000Z',
    streak: 1, causas: { conceito: 1, conta: 0, leitura: 0, chute: 0 }, ultimaCausa: 'conceito',
    answeredOn: '2026-12-01',
  };
  const depois = adiantarRecord(antes, HOJE, '2026-12-09T12:00:00.000Z');
  assert.equal(depois.nextDue, HOJE);
  assert.equal(depois.at, '2026-12-09T12:00:00.000Z');
  assert.equal(depois.stage, 2);
  assert.equal(depois.hits, 3);
  assert.equal(depois.misses, 1);
  assert.equal(depois.streak, 1);
  assert.equal(depois.answeredOn, '2026-12-01');
  assert.deepEqual(depois.causas, antes.causas);
  // O registro de entrada não é alterado.
  assert.equal(antes.nextDue, '2026-12-20');
});

test('a área compara sem acento e sem caixa e cobre as matérias comuns', () => {
  assert.equal(areaDaMateria('Matemática'), 'Exatas');
  assert.equal(areaDaMateria('matematica'), 'Exatas');
  assert.equal(areaDaMateria('QUÍMICA'), 'Exatas');
  assert.equal(areaDaMateria('História'), 'Humanas');
  assert.equal(areaDaMateria('Filosofia'), 'Humanas');
  assert.equal(areaDaMateria('Sociologia'), 'Humanas');
  assert.equal(areaDaMateria('Literatura'), 'Linguagens');
  assert.equal(areaDaMateria('Redação'), 'Linguagens');
  assert.equal(areaDaMateria('Biologia'), 'Biológicas');
  assert.equal(areaDaMateria('Astronomia'), 'Outras');
  assert.equal(areaDaMateria(''), '');
  assert.deepEqual(materiasDaArea('Exatas'), ['Matemática', 'Física', 'Química']);
  assert.deepEqual(materiasDaArea('nada'), []);
});

const CARTOES = [
  { id: 'q3', materia: 'Matemática', tema: 'Combinatória', tag: 'Análise combinatória - princípio multiplicativo' },
  { id: 'q27', materia: 'História', tema: 'Atenas', tag: 'História antiga - democracia ateniense' },
  { id: 'q40', materia: 'Química', tema: 'Função oxigenada', tag: 'Química orgânica - funções oxigenadas' },
  { id: 'q49', materia: 'Biologia', tema: 'Vírus', tag: 'Citologia - vírus e seres acelulares' },
];

const PROGRESSO = {
  q3: { misses: 2, streak: 0 },
  q27: { misses: 1, streak: 0 },
  q40: { misses: 3, streak: 3 },
  q49: { misses: 0 },
};

test('o simulado filtra por área, matéria e foco sem misturar as regras', () => {
  const exatas = montarSimulado(CARTOES, PROGRESSO, { area: 'Exatas', semente: 1 });
  assert.deepEqual([...exatas.itens].sort(), ['q3', 'q40']);
  assert.equal(exatas.disponiveis, 2);

  const historia = montarSimulado(CARTOES, PROGRESSO, { materia: 'História', semente: 1 });
  assert.deepEqual(historia.itens, ['q27']);

  const empacotados = montarSimulado(CARTOES, PROGRESSO, { status: 'empacotados', semente: 1 });
  assert.deepEqual(empacotados.itens, ['q40']);

  // "Só atenção" usa o nível do tema, a mesma regra da lista principal.
  const temas = {
    'analise-combinatoria-principio-multiplicativo': { label: 'Análise combinatória - princípio multiplicativo', level: 1 },
    'historia-antiga-democracia-ateniense': { label: 'História antiga - democracia ateniense', level: 4 },
    'quimica-organica-funcoes-oxigenadas': { label: 'Química orgânica - funções oxigenadas', level: 0 },
  };
  const atencao = montarSimulado(CARTOES, PROGRESSO, { status: 'atencao', themes: temas, semente: 1 });
  assert.deepEqual([...atencao.itens].sort(), ['q3', 'q40']);

  const conflito = montarSimulado(CARTOES, PROGRESSO, { area: 'Exatas', materia: 'História', semente: 1 });
  assert.deepEqual(conflito.itens, []);
  assert.equal(conflito.filtros.area, 'Exatas');
  assert.equal(conflito.filtros.materia, 'História');
});

test('a chave de conteúdo muda quando só a constância muda', () => {
  const base = { version: 3, progress: {}, cards: [], deleted: [] };
  const comUm = { ...base, daily: { [HOJE]: ['q3'] } };
  const comDois = { ...base, daily: { [HOJE]: ['q3', 'q27'] } };
  assert.notEqual(contentKey(comUm), contentKey(comDois));
  assert.equal(contentKey(comUm), contentKey(comUm));
});

test('a constância e o adiantamento usam o estado migrado pelo painel', () => {
  const daily = { '2026-12-09': ['q3'], '2026-12-08': ['q3', 'q27'], '2026-12-06': ['q40'] };
  const doPainel = T.migrateState({ version: 3, progress: {}, cards: [], deleted: [], daily });
  assert.deepEqual(doPainel.daily, normalizeDaily(daily));
  for (const janela of [30, 60, 7, 'x']) {
    assert.deepEqual(constancia(doPainel.daily, HOJE, { janela }), constancia(daily, HOJE, { janela }));
  }
  const anterior = { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-15', answeredOn: HOJE };
  const adiantado = adiantarRecord(anterior, HOJE, '2026-12-09T12:00:00.000Z');
  assert.equal(adiantado.nextDue, HOJE);
  assert.equal(adiantado.answeredOn, HOJE);
  assert.equal(adiantado.stage, 1);
  const panelAdiantado = T.migrateState({
    version: 4,
    progress: { q3: anterior },
    cards: [],
    deleted: [],
    daily,
  });
  const rec = panelAdiantado.progress.q3;
  assert.ok(rec);
  assert.equal(rec.answeredOn, HOJE);
});

test('o simulado filtrado aceita as opções sem misturar as regras', () => {
  const opcoes: SimuladoOptions[] = [
    { area: 'Exatas' },
    { materia: 'História' },
    { status: 'empacotados' },
    { area: 'Exatas', materia: 'História' },
    {},
  ];
  for (const opcao of opcoes) {
    const primeiro = montarSimulado(CARTOES, PROGRESSO, { ...opcao, semente: 7 });
    const segundo = montarSimulado(CARTOES, PROGRESSO, { ...opcao, semente: 7 });
    assert.deepEqual(segundo, primeiro, JSON.stringify(opcao));
    assert.equal(primeiro.filtros.materia, typeof opcao.materia === 'string' ? opcao.materia : '');
    assert.equal(primeiro.filtros.area, typeof opcao.area === 'string' ? opcao.area : '');
    assert.equal(primeiro.filtros.status, typeof opcao.status === 'string' ? opcao.status : 'todos');
  }
});

test('o mapa não interfere no agendamento do cartão', () => {
  const rec = nextRecord(undefined, { ok: true, cardId: 'q3', today: HOJE, at: 't1' });
  assert.equal(rec.answeredOn, HOJE);
  assert.ok(rec.nextDue);
  assert.ok(['2026-12-12', '2026-12-13'].includes(rec.nextDue), 'veio ' + rec.nextDue);
  assert.equal(Object.prototype.hasOwnProperty.call(normalizeRecord(rec), 'days'), false);
  const estado = mergeStates(
    { version: 3, progress: {}, cards: [], deleted: [], daily: { [HOJE]: ['q3'] } },
    { version: 3, progress: { q3: rec }, cards: [], deleted: [] },
  );
  assert.deepEqual(estado.daily, { [HOJE]: ['q3'] });
  const registro = estado.progress.q3;
  assert.ok(registro);
  assert.equal(registro.nextDue, rec.nextDue);
});
