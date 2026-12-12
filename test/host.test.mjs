import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { apply } from '../index.js';

function makeAgent(id, cwd) {
  const sections = [];
  const tools = [];
  const guards = [];
  const listeners = [];
  const agent = {
    id,
    session: { header: { cwd } },
    ctx: {
      effect(fn) {
        const cleanup = fn();
        return typeof cleanup === 'function' ? cleanup : () => {};
      },
      systemPrompt: {
        section(definition) {
          sections.push(definition);
          return () => {};
        },
      },
      tools: {
        register(definition, options) {
          tools.push({ definition, options });
          return () => {};
        },
        guard(definition) {
          guards.push(definition);
          return () => {};
        },
      },
      on(name, listener) {
        listeners.push({ name, listener });
        return () => {};
      },
    },
  };
  return { agent, sections, tools, guards, listeners };
}

function makeCtx(agents) {
  const routes = [];
  const events = new Map();
  return {
    routes,
    events,
    effect(fn) {
      const cleanup = fn();
      return typeof cleanup === 'function' ? cleanup : () => {};
    },
    on(name, listener) {
      const list = events.get(name) ?? [];
      list.push(listener);
      events.set(name, list);
      return () => {};
    },
    webServer: {
      register(route) {
        routes.push(route);
        return () => {};
      },
    },
    agents: { list: () => agents.map((entry) => entry.agent) },
  };
}

function makeReq(method, url, body) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  stream.method = method;
  stream.url = url;
  stream.headers = { host: 'localhost:3079' };
  return stream;
}

function makeRes() {
  const chunks = [];
  return {
    statusCode: 0,
    headers: {},
    setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
    end(chunk) { if (chunk !== undefined) chunks.push(Buffer.from(chunk)); this.body = Buffer.concat(chunks).toString('utf8'); },
    get json() { return JSON.parse(this.body); },
  };
}

test('a ferramenta só aparece na pasta configurada e obedece o modo', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    const dentro = makeAgent('sessao-estudo', '/estudos');
    const fora = makeAgent('sessao-outra', '/root/Ambiente');
    const ctx = makeCtx([dentro, fora]);
    apply(ctx, { workspaceRoots: ['/estudos'] });

    assert.equal(dentro.tools.length, 3);
    assert.equal(dentro.sections.length, 2);
    assert.equal(dentro.guards.length, 1);
    assert.equal(dentro.listeners.length, 1);
    assert.equal(fora.tools.length, 0);
    assert.equal(fora.guards.length, 0);
    assert.equal(fora.listeners.length, 0);

    const tool = dentro.tools.find((entry) => entry.definition.name === 'registrar_dificuldade');
    assert.ok(tool, 'falta a ferramenta de dificuldade');
    assert.equal(typeof tool.definition.execute, 'function');
    assert.equal(tool.options.when(), true);
    assert.ok(dentro.sections[0].text().includes('registrar_dificuldade'));

    const handler = ctx.routes[0].handler;

    const saved = await tool.definition.execute({
      materia: 'Matemática',
      tema: 'Porcentagem',
      pergunta: 'Quanto é 20% de 150?',
      resposta: '30',
      dica: 'Vinte por cento é a quinta parte: divida por 5.',
    });
    assert.equal(saved.ok, true);
    assert.equal(tool.definition.parameters.properties.dica.type, 'string');
    assert.deepEqual(tool.definition.parameters.required, ['materia', 'tema', 'pergunta', 'resposta', 'tag']);
    const state = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(state.cards.length, 1);
    assert.equal(state.cards[0].origem, 'chat');
    assert.equal(state.cards[0].dica, 'Vinte por cento é a quinta parte: divida por 5.');

    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { submitFromChats: false }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(tool.options.when(), false);
    assert.equal(dentro.sections[0].text(), '');

    // O modo desligado precisa impedir a gravação mesmo se a ferramenta for chamada.
    await assert.rejects(() => tool.definition.execute({
      materia: 'Física',
      tema: 'Espelho',
      pergunta: 'O que é?',
      resposta: 'Imagem atrás.',
    }), /desligado/);
  } finally {
    delete process.env.DSH_FLASHCARDS_DIR;
    await fs.rm(dir, { recursive: true, force: true });
  }
});


function toolNamed(tools, name) {
  return tools.find((entry) => entry.definition.name === name);
}

async function withHarness(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    await fs.writeFile(
      path.join(dir, 'settings.json'),
      JSON.stringify({ allowedDomains: ['exemplo.com.br'] }),
      'utf8',
    );
    const dentro = makeAgent('sessao-estudo', '/estudos');
    const ctx = makeCtx([dentro]);
    apply(ctx, { workspaceRoots: ['/estudos'] });
    return await fn(dentro, ctx, dir);
  } finally {
    delete process.env.DSH_FLASHCARDS_DIR;
    // O guard grava a tentativa barrada sem esperar. Sem esta folga, a
    // gravação pode recriar o arquivo no meio da limpeza e o rmdir falha.
    await new Promise((resolve) => setTimeout(resolve, 150));
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

test('a ferramenta de dificuldade exige a tag e já deixa o tema no painel', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const tool = toolNamed(dentro.tools, 'registrar_dificuldade');
    assert.equal(tool.definition.parameters.properties.tag.type, 'string');
    assert.ok(tool.definition.parameters.required.includes('tag'));

    await tool.definition.execute({
      materia: 'Química',
      tema: 'Função oxigenada',
      tag: 'Química orgânica - funções oxigenadas',
      pergunta: 'Qual é a função oxigenada?',
      resposta: 'Ácido carboxílico.',
    });

    const state = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(state.cards[0].tag, 'Química orgânica - funções oxigenadas');
    assert.equal(state.themes['quimica-organica-funcoes-oxigenadas'].level, 0);
    // A lista de temas do prompt é atualizada depois da gravação.
    assert.match(dentro.sections[0].text(), /Química orgânica - funções oxigenadas/);
  });
});

test('registrar resultado soma acertos e desconta erros do nível do tema', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const result = toolNamed(dentro.tools, 'registrar_resultado');
    assert.ok(result, 'falta a ferramenta de resultado');
    assert.deepEqual(result.definition.parameters.required, ['tag']);

    const subiu = await result.definition.execute({
      tag: 'Química orgânica - funções oxigenadas',
      acertos: 5,
    });
    assert.equal(subiu.nivel, 5);
    assert.equal(subiu.acertos, 5);
    assert.equal(subiu.erros, 0);

    const desceu = await result.definition.execute({
      tag: 'Química orgânica - funções oxigenadas',
      erros: 1,
    });
    assert.equal(desceu.nivel, 4);
    assert.equal(desceu.erros, 1);
    assert.match(desceu.mensagem, /nível 4 de 5/);

    const state = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    const tema = state.themes['quimica-organica-funcoes-oxigenadas'];
    assert.equal(tema.level, 4);
    assert.equal(tema.hits, 5);
    assert.equal(tema.misses, 1);
  });
});

test('registrar resultado aplica lote misto e cria tema novo no nível do saldo', async () => {
  await withHarness(async (dentro) => {
    const result = toolNamed(dentro.tools, 'registrar_resultado');
    const resposta = await result.definition.execute({
      tag: 'Cartografia - sensoriamento remoto',
      acertos: 3,
      erros: 1,
      referencia: 'lista de exercícios',
    });
    assert.equal(resposta.nivel, 2);
    assert.equal(resposta.acertos, 3);
    assert.equal(resposta.erros, 1);
  });
});

test('registrar resultado recusa lote vazio, negativo, fracionado e acima de 20', async () => {
  await withHarness(async (dentro) => {
    const result = toolNamed(dentro.tools, 'registrar_resultado');
    const semTag = () => result.definition.execute({ acertos: 1 });
    await assert.rejects(semTag, /tag/);
    await assert.rejects(() => result.definition.execute({ tag: 'Área - assunto', acertos: 0, erros: 0 }), /pelo menos um acerto ou um erro/);
    await assert.rejects(() => result.definition.execute({ tag: 'Área - assunto', acertos: -1 }), /0 a 20/);
    await assert.rejects(() => result.definition.execute({ tag: 'Área - assunto', erros: 21 }), /0 a 20/);
    await assert.rejects(() => result.definition.execute({ tag: 'Área - assunto', acertos: 1.5 }), /0 a 20/);
  });
});

test('com o modo desligado, as duas ferramentas de cartão recusam a chamada', async () => {
  await withHarness(async (dentro, ctx) => {
    const handler = ctx.routes[0].handler;
    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { submitFromChats: false }), res);
    assert.equal(res.statusCode, 200);

    const deCartao = dentro.tools.filter((entry) => entry.definition.name !== 'liberar_fonte');
    assert.equal(deCartao.length, 2);
    for (const entry of deCartao) {
      assert.equal(entry.options.when(), false);
    }
    // A trava de fontes é independente do envio de cartões.
    assert.equal(toolNamed(dentro.tools, 'liberar_fonte').options.when(), true);
    await assert.rejects(() => toolNamed(dentro.tools, 'registrar_dificuldade').definition.execute({
      materia: 'Física',
      tema: 'Espelho',
      tag: 'Óptica geométrica - espelho plano',
      pergunta: 'Onde fica a imagem?',
      resposta: 'Atrás do espelho.',
    }), /desligado/);
    await assert.rejects(() => toolNamed(dentro.tools, 'registrar_resultado').definition.execute({
      tag: 'Óptica geométrica - espelho plano',
      acertos: 1,
    }), /desligado/);
  });
});

test('o prompt fica curto e a regra da tag mora na descrição da ferramenta', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    const dentro = makeAgent('sessao-prompt', '/estudos');
    const ctx = makeCtx([dentro]);
    apply(ctx, { workspaceRoots: ['/estudos'] });
    const texto = dentro.sections[0].text();
    assert.ok(texto.length < 1100, 'o prompt passou de 1100 caracteres: ' + texto.length);
    assert.match(texto, /registrar_dificuldade/);
    assert.match(texto, /registrar_resultado/);
    const ferramenta = toolNamed(dentro.tools, 'registrar_dificuldade');
    assert.match(ferramenta.definition.parameters.properties.tag.description, /80 caracteres/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a trava barra a leitura fora da lista e registra a tentativa', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const guard = dentro.guards[0];
    const bloqueado = guard({ name: 'web_fetch', arguments: { url: 'https://google.com/busca' } });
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
      guard({ name: 'modlens_read_image', arguments: { path: 'https://google.com/print.png' } }),
      /Fonte bloqueada/,
    );

    // A gravação do log é assíncrona e não pode derrubar a recusa.
    const { readBlocked } = await import('../lib/sources-log.js');
    let lista = [];
    for (let i = 0; i < 100 && lista.length === 0; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      lista = await readBlocked(dir);
    }
    assert.ok(lista.some((item) => item.host === 'google.com'), 'a tentativa deveria estar no log');
  });
});

test('desligar a trava libera a próxima leitura, e lista vazia bloqueia tudo', async () => {
  await withHarness(async (dentro, ctx) => {
    const guard = dentro.guards[0];
    const handler = ctx.routes[0].handler;

    let res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { sourcesEnabled: false }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(guard({ name: 'web_fetch', arguments: { url: 'https://google.com' } }), undefined);

    res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { sourcesEnabled: true, allowedDomains: [] }), res);
    assert.equal(res.statusCode, 200);
    assert.match(guard({ name: 'web_fetch', arguments: { url: 'https://exemplo.com.br' } }), /lista de fontes está vazia/);
  });
});

test('o pedido de liberação passa por aprovação e o já liberado segue direto', async () => {
  await withHarness(async (dentro) => {
    const gate = dentro.listeners[0].listener;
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
    const handler = ctx.routes[0].handler;
    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { allowSourceRequests: false }), res);
    assert.equal(res.statusCode, 200);

    const tool = toolNamed(dentro.tools, 'liberar_fonte');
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

    const handler = ctx.routes[0].handler;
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

test('a pasta salva nas configurações vence o padrão do patch', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-pasta-'));
  const estudo = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-estudo-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    await fs.writeFile(
      path.join(dir, 'settings.json'),
      JSON.stringify({ workspaceRoots: [estudo] }),
      'utf8',
    );
    const dentro = makeAgent('sessao-estudo', estudo);
    const fora = makeAgent('sessao-antiga', '/estudos');
    const ctx = makeCtx([dentro, fora]);
    apply(ctx, { workspaceRoots: ['/estudos'] });

    assert.equal(dentro.tools.length, 3);
    assert.equal(dentro.sections.length, 2);
    assert.equal(fora.tools.length, 0);
    assert.equal(fora.sections.length, 0);
  } finally {
    delete process.env.DSH_FLASHCARDS_DIR;
    await new Promise((resolve) => setTimeout(resolve, 150));
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    await fs.rm(estudo, { recursive: true, force: true });
  }
});
