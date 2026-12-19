import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { withHarness } from './fixtures/host-harness.ts';
import { makeReq, run, withGuard, withStore } from './fixtures/route-harness.ts';
import { PREFIX } from '../src/host/route.ts';
import { createSimuladoCustomStore, SIMULADO_CUSTOM_FILE } from '../src/host/simulado-custom-store.ts';

const ENTRADA = {
  titulo: 'Simulado de Porcentagem',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['20', '25', '30', '35', '40'],
      correta: 2,
      explicacao: '20% de 150 é 30.',
    },
  ],
};

test('a ferramenta criar_simulado grava o simulado sem tocar no estado de revisão', async () => {
  await withHarness(async (dentro, _ctx, dir) => {
    const tool = dentro.tools.find((entry) => entry.definition.name === 'criar_simulado');
    assert.ok(tool, 'falta a ferramenta de simulado');
    assert.equal(tool.options.when(), true);
    assert.ok(dentro.sections.some((section) => section.name === 'flashcards:simulado'
      && section.text().includes('criar_simulado')));

    const salvo = await tool.definition.execute(ENTRADA);
    assert.equal(salvo.ok, true);
    assert.equal(salvo.titulo, ENTRADA.titulo);
    assert.equal(salvo.total, 1);
    assert.equal(typeof salvo.simuladoId, 'string');

    const arquivo = JSON.parse(await fs.readFile(path.join(dir, SIMULADO_CUSTOM_FILE), 'utf8'));
    assert.equal(arquivo.titulo, ENTRADA.titulo);
    assert.deepEqual(arquivo.questoes[0].alternativas, ENTRADA.questoes[0]?.alternativas);
    await assert.rejects(() => fs.access(path.join(dir, 'state.json')), /ENOENT/);
  });
});

test('pedido inválido não substitui o simulado que já estava salvo', async () => {
  await withHarness(async (dentro, _ctx, dir) => {
    const tool = dentro.tools.find((entry) => entry.definition.name === 'criar_simulado')!;
    const primeiro = await tool.definition.execute(ENTRADA);
    await assert.rejects(
      () => tool.definition.execute({
        ...ENTRADA,
        questoes: [{ ...ENTRADA.questoes[0], correta: 9 }],
      }),
      /questão 1: a alternativa correta precisa ficar entre 0 e 4/,
    );
    const atual = await createSimuladoCustomStore(dir).read();
    assert.equal(atual?.id, primeiro.simuladoId);
    assert.equal(atual?.titulo, ENTRADA.titulo);
    assert.equal(atual?.questoes.length, 1);
  });
});

test('o simulado continua disponível para o chat com o envio de cartões desligado', async () => {
  await withHarness(async (dentro, ctx) => {
    const handler = ctx.routes[0]!.handler;
    await handler(makeReq('POST', PREFIX + '/settings', { submitFromChats: false }), {
      statusCode: 0,
      setHeader() {},
      end() {},
    } as never);
    const tool = dentro.tools.find((entry) => entry.definition.name === 'criar_simulado');
    assert.ok(tool);
    assert.equal(tool.options.when(), true);
    const salvo = await tool.definition.execute(ENTRADA);
    assert.equal(salvo.ok, true);
  });
});

test('GET simulado-custom devolve null, o simulado salvo e recusa método errado', async () => {
  await withStore(async (handler, _store, dir) => {
    const vazio = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(vazio.statusCode, 200);
    assert.equal(vazio.json.simulado, null);

    await createSimuladoCustomStore(dir).save(ENTRADA);
    const lido = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(lido.statusCode, 200);
    assert.equal(lido.json.simulado.titulo, ENTRADA.titulo);
    assert.deepEqual(lido.json.simulado.questoes, ENTRADA.questoes);

    const errado = await run(handler, makeReq('POST', PREFIX + '/simulado-custom', ENTRADA));
    assert.equal(errado.statusCode, 405);
  });
});

test('POST simulado-custom/clear apaga o simulado, é idempotente e não toca no estado', async () => {
  await withStore(async (handler, _store, dir) => {
    const stateFile = path.join(dir, 'state.json');
    await fs.writeFile(stateFile, '{"sentinela":true}\n', 'utf8');
    await createSimuladoCustomStore(dir).save(ENTRADA);

    const apagado = await run(handler, makeReq('POST', PREFIX + '/simulado-custom/clear'));
    assert.equal(apagado.statusCode, 200);
    assert.deepEqual(apagado.json, { ok: true, simulado: null });

    const lido = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(lido.json.simulado, null);
    assert.equal(await fs.readFile(stateFile, 'utf8'), '{"sentinela":true}\n');

    const repetido = await run(handler, makeReq('POST', PREFIX + '/simulado-custom/clear'));
    assert.equal(repetido.statusCode, 200);

    const metodoErrado = await run(handler, makeReq('GET', PREFIX + '/simulado-custom/clear'));
    assert.equal(metodoErrado.statusCode, 405);

    await createSimuladoCustomStore(dir).save(ENTRADA);
    const salvoDeNovo = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(salvoDeNovo.json.simulado.titulo, ENTRADA.titulo);
  });
});

test('POST simulado-custom/clear apaga também um simulado corrompido', async () => {
  await withStore(async (handler, _store, dir) => {
    await fs.writeFile(path.join(dir, SIMULADO_CUSTOM_FILE), '{quebrado', 'utf8');
    const apagado = await run(handler, makeReq('POST', PREFIX + '/simulado-custom/clear'));
    assert.equal(apagado.statusCode, 200);
    const lido = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(lido.json.simulado, null);
  });
});

test('arquivo de simulado corrompido devolve erro e a rota exige sessão', async () => {
  await withStore(async (handler, _store, dir) => {
    await fs.writeFile(path.join(dir, SIMULADO_CUSTOM_FILE), '{quebrado', 'utf8');
    const res = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(res.statusCode, 500);
  });
  await withGuard(() => 401, async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/simulado-custom'));
    assert.equal(res.statusCode, 401);
  });
});
