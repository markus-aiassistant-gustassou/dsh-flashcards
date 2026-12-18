import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../src/host/index.ts';
import {
  guardBlock,
  makeAgent,
  makeCtx,
  makeReq,
  makeRes,
  toolNamed,
  withHarness,
} from './fixtures/host-harness.ts';

test('a ferramenta só aparece na pasta configurada e obedece o modo', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    const dentro = makeAgent('sessao-estudo', '/estudos');
    const fora = makeAgent('sessao-outra', '/root/Ambiente');
    const ctx = makeCtx([dentro, fora]);
    apply(ctx, { workspaceRoots: ['/estudos'] });

    assert.equal(dentro.tools.length, 5);
    assert.equal(dentro.sections.length, 4);
    assert.equal(dentro.guards.length, 1);
    assert.equal(dentro.listeners.length, 1);
    assert.equal(fora.tools.length, 0);
    assert.equal(fora.guards.length, 0);
    assert.equal(fora.listeners.length, 0);

    const tool = dentro.tools.find((entry) => entry.definition.name === 'registrar_dificuldade');
    assert.ok(tool, 'falta a ferramenta de dificuldade');
    assert.equal(typeof tool.definition.execute, 'function');
    assert.equal(tool.options.when(), true);
    assert.ok(dentro.sections[0]?.text().includes('registrar_dificuldade'));

    const handler = ctx.routes[0]!.handler;

    const saved = await tool.definition.execute({
      materia: 'Matemática',
      tema: 'Porcentagem',
      pergunta: 'Quanto é 20% de 150?',
      resposta: '30',
      dica: 'Vinte por cento é a quinta parte: divida por 5.',
    });
    assert.equal(saved.ok, true);
    assert.equal(tool.definition.parameters.properties.dica.type, 'string');
    assert.deepEqual(tool.definition.parameters.required, ['materia', 'tema', 'pergunta', 'resposta', 'tag', 'alternativas', 'correta']);
    const state = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(state.cards.length, 1);
    assert.equal(state.cards[0].origem, 'chat');
    assert.equal(state.cards[0].dica, 'Vinte por cento é a quinta parte: divida por 5.');

    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { submitFromChats: false }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(tool.options.when(), false);
    assert.equal(dentro.sections[0]?.text(), '');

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

test('a ferramenta de dificuldade exige alternativas e guarda a correta no cartão', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const tool = toolNamed(dentro.tools, 'registrar_dificuldade');
    assert.ok(tool, 'falta a ferramenta de dificuldade');
    const propriedades = tool.definition.parameters.properties as unknown as Record<string, Record<string, unknown>>;
    assert.equal(propriedades.alternativas?.type, 'array');
    assert.equal(propriedades.alternativas?.minItems, 2);
    assert.equal(propriedades.alternativas?.maxItems, 5);
    assert.equal(propriedades.correta?.type, 'integer');
    assert.equal(tool.definition.description.includes('distintas'), false);
    assert.ok(tool.definition.parameters.required.includes('alternativas'));
    assert.ok(tool.definition.parameters.required.includes('correta'));

    await tool.definition.execute({
      materia: 'Matemática',
      tema: 'Porcentagem',
      tag: 'Matemática - porcentagem',
      pergunta: 'Quanto é 20% de 150?',
      resposta: '30',
      alternativas: ['20', '30', '40'],
      correta: 1,
    });

    const state = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.deepEqual(state.cards[0].alternativas, ['20', '30', '40']);
    assert.equal(state.cards[0].correta, 1);
  });
});

test('a ferramenta de dificuldade exige a tag e já deixa o tema no painel', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const tool = toolNamed(dentro.tools, 'registrar_dificuldade');
    assert.ok(tool, 'falta a ferramenta de dificuldade');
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
    assert.match(dentro.sections[0]!.text(), /Química orgânica - funções oxigenadas/);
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
    assert.ok(result, 'falta a ferramenta de resultado');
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
    assert.ok(result, 'falta a ferramenta de resultado');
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
    const handler = ctx.routes[0]!.handler;
    const res = makeRes();
    await handler(makeReq('POST', '/dsh-flashcards/settings', { submitFromChats: false }), res);
    assert.equal(res.statusCode, 200);

    const deCartao = dentro.tools.filter((entry) => entry.definition.name === 'registrar_dificuldade'
      || entry.definition.name === 'registrar_resultado');
    assert.equal(deCartao.length, 2);
    for (const entry of deCartao) {
      assert.equal(entry.options.when(), false);
    }
    // A trava de fontes e a consulta são independentes do envio de cartões.
    assert.equal(toolNamed(dentro.tools, 'liberar_fonte')!.options.when(), true);
    assert.equal(toolNamed(dentro.tools, 'consultar_flashcards')!.options.when(), true);
    await assert.rejects(() => toolNamed(dentro.tools, 'registrar_dificuldade')!.definition.execute({
      materia: 'Física',
      tema: 'Espelho',
      tag: 'Óptica geométrica - espelho plano',
      pergunta: 'Onde fica a imagem?',
      resposta: 'Atrás do espelho.',
    }), /desligado/);
    await assert.rejects(() => toolNamed(dentro.tools, 'registrar_resultado')!.definition.execute({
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
    const texto = dentro.sections[0]!.text();
    assert.ok(texto.length < 1100, 'o prompt passou de 1100 caracteres: ' + texto.length);
    assert.match(texto, /registrar_dificuldade/);
    assert.match(texto, /registrar_resultado/);
    assert.match(texto, /alternativas/i);
    const ferramenta = toolNamed(dentro.tools, 'registrar_dificuldade');
    assert.ok(ferramenta, 'falta a ferramenta de dificuldade');
    assert.match(ferramenta.definition.parameters.properties.tag.description, /80 caracteres/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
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

    assert.equal(dentro.tools.length, 5);
    assert.equal(dentro.sections.length, 4);
    assert.equal(fora.tools.length, 0);
    assert.equal(fora.sections.length, 0);
  } finally {
    delete process.env.DSH_FLASHCARDS_DIR;
    await new Promise<void>((resolve) => setTimeout(resolve, 150));
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    await fs.rm(estudo, { recursive: true, force: true });
  }
});

test('consultar_flashcards lê o painel sem gravar e responde por tipo', async () => {
  await withHarness(async (dentro, ctx, dir) => {
    const tool = toolNamed(dentro.tools, 'consultar_flashcards');
    assert.ok(tool, 'falta a ferramenta de consulta');
    assert.equal(tool.definition.parameters.additionalProperties, false);

    const semEstado = await fs.readFile(path.join(dir, 'state.json'), 'utf8').catch(() => '');
    const resumo = await tool.definition.execute({ tipo: 'resumo', limite: 3 });
    assert.equal(resumo.ok, true);
    assert.equal(resumo.tipo, 'resumo');
    assert.match(resumo.texto, /Painel de flashcards em \d{4}-\d{2}-\d{2}/);
    assert.match(resumo.texto, /Cartões: 11/);
    assert.match(resumo.texto, /vencendo hoje: 11/);
    const depois = await fs.readFile(path.join(dir, 'state.json'), 'utf8').catch(() => '');
    assert.equal(depois, semEstado, 'a consulta não pode gravar o estado');

    await toolNamed(dentro.tools, 'registrar_dificuldade')!.definition.execute({
      materia: 'Química',
      tema: 'Função oxigenada',
      tag: 'Química orgânica - funções oxigenadas',
      pergunta: 'Qual é a função oxigenada?',
      resposta: 'Ácido carboxílico.',
    });

    const hoje = await tool.definition.execute({ tipo: 'hoje', limite: 20 });
    assert.match(hoje.texto, /Fila de hoje:/);
    assert.match(hoje.texto, /Chat 1 · Química · Função oxigenada/);
    assert.match(hoje.texto, /12 vencidos, 8 na fila, teto de 8/);

    const tema = await tool.definition.execute({ tipo: 'tema', tag: 'quimica organica funcoes oxigenadas' });
    assert.equal(tema.encontrado, true);
    assert.match(tema.texto, /Tema Química orgânica - funções oxigenadas: nível 0 de 5/);

    const temaAproximado = await tool.definition.execute({ tipo: 'tema', tag: 'funções oxigenadas' });
    assert.equal(temaAproximado.encontrado, true);

    const inexistente = await tool.definition.execute({ tipo: 'tema', tag: 'astrofísica quântica' });
    assert.equal(inexistente.encontrado, false);
    assert.match(inexistente.texto, /Não encontrei esse tema/);

    const diag = await tool.definition.execute({ tipo: 'diagnostico', limite: 2 });
    assert.match(diag.texto, /Acerto por matéria/);
    const linhas = diag.texto.split('\n').filter((linha) => linha.startsWith('- '));
    assert.ok(linhas.length <= 2, 'o limite de linhas deveria valer: ' + linhas.length);
  });
});

test('consultar_flashcards aceita um tipo desconhecido como resumo', async () => {
  await withHarness(async (dentro) => {
    const tool = toolNamed(dentro.tools, 'consultar_flashcards');
    assert.ok(tool, 'falta a ferramenta de consulta');
    const semTipo = await tool.definition.execute({});
    assert.equal(semTipo.tipo, 'resumo');
    const estranho = await tool.definition.execute({ tipo: 'planilha' });
    assert.equal(estranho.tipo, 'resumo');
    assert.equal(typeof estranho.texto, 'string');
  });
});
