import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  guardBlock,
  makeReq,
  makeRes,
  toolNamed,
  withHarness,
} from './fixtures/host-harness.ts';

test('a trava barra a leitura fora da lista e registra a tentativa', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const guard = dentro.guards[0]!;
    const bloqueado = guardBlock(guard, { name: 'web_fetch', arguments: { url: 'https://google.com/busca' } });
    assert.equal(typeof bloqueado, 'string');
    assert.match(bloqueado, /Fonte bloqueada pela lista de fontes/);
    assert.match(bloqueado, /exemplo\.com\.br/);
    assert.match(bloqueado, /liberar_fonte/);

    assert.equal(guard({ name: 'web_fetch', arguments: { url: 'https://www.exemplo.com.br/vestibular' } }), undefined);
    assert.equal(guard({ name: 'web_fetch', arguments: { url: 'https://exemplo.com.br.sitefalso.com' } }) !== undefined, true);
    assert.equal(guard({ name: 'read', arguments: { url: 'https://google.com' } }), undefined);
    assert.equal(guard({ name: 'web_fetch', arguments: {} }), undefined);
    assert.equal(guard({ name: 'modlens_read_image', arguments: { path: '/tmp/print.png' } }), undefined);
    assert.match(
      guardBlock(guard, { name: 'modlens_read_image', arguments: { path: 'https://google.com/print.png' } }),
      /Fonte bloqueada/,
    );

    // A gravação do log é assíncrona e não pode derrubar a recusa.
    const { readBlocked } = await import('../src/host/sources-log.ts');
    let lista: Array<{ host: string }> = [];
    const temGoogle = (): boolean => lista.some((item) => item.host === 'google.com');
    for (let i = 0; i < 300 && !temGoogle(); i += 1) {
      await new Promise<void>((resolve) => setTimeout(resolve, 10));
      lista = await readBlocked(dir);
    }
    assert.ok(temGoogle(), 'a tentativa deveria estar no log');
  });
});

test('desligar a trava libera a próxima leitura, e lista vazia bloqueia tudo', async () => {
  await withHarness(async (dentro, ctx) => {
    const guard = dentro.guards[0]!;
    const handler = ctx.routes[0]!.handler;

    let res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { sourcesEnabled: false }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(guard({ name: 'web_fetch', arguments: { url: 'https://google.com' } }), undefined);

    res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { sourcesEnabled: true, allowedDomains: [] }), res);
    assert.equal(res.statusCode, 200);
    assert.match(guardBlock(guard, { name: 'web_fetch', arguments: { url: 'https://exemplo.com.br' } }), /lista de fontes está vazia/);
  });
});

test('o pedido de liberação passa por aprovação e o já liberado segue direto', async () => {
  await withHarness(async (dentro) => {
    const gate = dentro.listeners[0]!.listener;
    const next = async () => ({ kind: 'allow' });

    assert.deepEqual(await gate({ name: 'registrar_dificuldade', arguments: {} }, next), { kind: 'allow' });
    assert.deepEqual(
      await gate({ name: 'liberar_fonte', arguments: { dominio: 'https://exemplo.com.br/x', motivo: 'banca' } }, next),
      { kind: 'allow' },
    );

    const invalido = await gate({ name: 'liberar_fonte', arguments: { dominio: 'br', motivo: 'x' } }, next);
    assert.equal(invalido.kind, 'deny');
    assert.match(invalido.reason, /sufixo genérico/);

    const pedido = await gate({
      name: 'liberar_fonte',
      arguments: { dominio: 'https://unicamp.br/quimica', motivo: 'tabela de funções oxigenadas' },
    }, next);
    assert.equal(pedido.kind, 'ask');
    assert.equal(
      pedido.displayReason.pt,
      'Liberar "unicamp.br" nas fontes de consulta? tabela de funções oxigenadas',
    );
    assert.equal(typeof pedido.displayReason.en, 'string');
    assert.match(pedido.reason, /unicamp\.br/);
  });
});

test('liberar_fonte grava o domínio e recusa entrada inválida', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const tool = toolNamed(dentro.tools, 'liberar_fonte');
    assert.ok(tool, 'falta a ferramenta de liberação');
    assert.deepEqual(tool.definition.parameters.required, ['dominio', 'motivo']);

    const saved = await tool.definition.execute({ dominio: 'https://unicamp.br/fisica', motivo: 'revisão de fórmula' });
    assert.equal(saved.ok, true);
    assert.equal(saved.domain, 'unicamp.br');
    assert.match(saved.mensagem, /liberado/);

    const settings = JSON.parse(await fs.readFile(path.join(dir, 'settings.json'), 'utf8'));
    assert.ok(settings.allowedDomains.includes('unicamp.br'));
    assert.equal(saved.total, settings.allowedDomains.length);

    const repetido = await tool.definition.execute({ dominio: 'exemplo.com.br', motivo: 'banca' });
    assert.match(repetido.mensagem, /já está liberado/);
    assert.equal(repetido.total, settings.allowedDomains.length);

    await assert.rejects(() => tool.definition.execute({ dominio: 'br', motivo: 'x' }), /Domínio inválido/);
  });
});

test('com o pedido desligado, liberar_fonte some e recusa a gravação', async () => {
  await withHarness(async (dentro, ctx) => {
    const handler = ctx.routes[0]!.handler;
    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { allowSourceRequests: false }), res);
    assert.equal(res.statusCode, 200);

    const tool = toolNamed(dentro.tools, 'liberar_fonte');
    assert.ok(tool, 'falta a ferramenta de liberação');
    assert.equal(tool.options.when(), false);
    await assert.rejects(() => tool.definition.execute({ dominio: 'foo.com', motivo: 'x' }), /desligado/);
  });
});

test('o prompt de fontes lista as fontes e a regra de não inventar', async () => {
  await withHarness(async (dentro, ctx) => {
    const fontes = dentro.sections.find((section) => section.name === 'flashcards:fontes');
    assert.ok(fontes, 'falta a seção de fontes no prompt');
    const texto = fontes.text();
    assert.match(texto, /exemplo\.com\.br/);
    assert.match(texto, /liberar_fonte/);
    assert.match(texto, /não encontrou material nas fontes liberadas/);
    assert.match(texto, /não tente contornar/);

    const handler = ctx.routes[0]!.handler;
    let res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { allowedDomains: [] }), res);
    assert.equal(res.statusCode, 200);
    assert.match(fontes.text(), /lista de fontes está vazia/);

    res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', {
      sourcesEnabled: false,
      allowedDomains: ['exemplo.com.br'],
    }), res);
    assert.equal(res.statusCode, 200);
    assert.match(fontes.text(), /trava está desligada/);
    assert.doesNotMatch(fontes.text(), /Fonte bloqueada/);
  });
});
