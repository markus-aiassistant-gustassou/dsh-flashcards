import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import type { PanelState } from '../src/client/types.ts';
import { prepararSimuladoCustom, SIMULADO_A, SIMULADO_B } from './helpers/simulado-hook.ts';

/** Serviços falsos do chat: criar, reter, responder e abrir a sessão. */
function ctxDeChatFalso() {
  const prompts: string[] = [];
  const abertas: string[] = [];
  const services: Record<string, unknown> = {
    sessions: {
      create: async () => 'sessao-1',
      retain: () => ({
        ready: Promise.resolve(),
        binding: {
          session: {
            prompt: async (content: Array<{ text: string }>) => {
              prompts.push(content[0]?.text ?? '');
              return { ok: true };
            },
          },
        },
        release: () => {},
      }),
    },
    uiWorkspace: {
      openSession: (id: string) => { abertas.push(id); },
    },
    workspaces: {
      create: async () => ({ workspaceId: 'ws-1' }),
    },
  };
  return {
    appCtx: { get: (name: string) => services[name] ?? null },
    prompts,
    abertas,
  };
}

function estadoDoPainel(): PanelState {
  return {
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: {},
    themeDeleted: [],
    edits: {},
    ocultos: {},
    daily: {},
    explicacoes: {},
    semanas: {},
    last: null,
  };
}


test('gerar novo simulado apaga no servidor, limpa a tela e abre o chat', async () => {
  const chat = ctxDeChatFalso();
  const ctx = await prepararSimuladoCustom(SIMULADO_A, true, {
    workspaceRoot: '/pasta-de-estudos',
    appCtx: chat.appCtx,
  });
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();

    ctx.harness.act((valor) => valor.pedirGeracaoNovo());
    let estado = await ctx.harness.settle();
    assert.equal(estado.confirmandoNovo, true);

    ctx.harness.act((valor) => valor.cancelarGeracaoNovo());
    estado = await ctx.harness.settle();
    assert.equal(estado.confirmandoNovo, false);
    assert.equal(
      ctx.fetches.some((fetch) => fetch.url.endsWith('/clear')),
      false,
      'cancelar não pode apagar',
    );

    ctx.harness.act((valor) => valor.pedirGeracaoNovo());
    ctx.harness.act((valor) => valor.gerarNovoSimulado());
    estado = await ctx.harness.settle(40);

    assert.deepEqual(
      ctx.fetches.filter((fetch) => fetch.url.endsWith('/simulado-custom/clear')),
      [{ url: '/dsh-flashcards/simulado-custom/clear', method: 'POST' }],
    );
    assert.equal(estado.simulado, null);
    assert.equal(estado.tentativa, null);
    assert.equal(estado.confirmandoNovo, false);
    assert.equal(chat.prompts.length, 1);
    assert.match(chat.prompts[0] ?? '', /criar_simulado/);
    assert.deepEqual(chat.abertas, ['sessao-1']);
  } finally {
    ctx.restaurar();
  }
});

test('sem pasta de estudos, gerar novo não apaga o simulado', async () => {
  const ctx = await prepararSimuladoCustom(SIMULADO_A);
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.pedirGeracaoNovo());
    ctx.harness.act((valor) => valor.gerarNovoSimulado());
    const estado = await ctx.harness.settle();

    assert.equal(
      ctx.fetches.some((fetch) => fetch.url.endsWith('/clear')),
      false,
      'sem pasta de estudos nada pode ser apagado',
    );
    assert.equal(estado.simulado?.id, 'sim-a');
    assert.equal(estado.confirmandoNovo, false);
    assert.ok(ctx.notices.includes(
      'Configure a pasta de estudos no painel para criar o simulado pelo chat.',
    ));
  } finally {
    ctx.restaurar();
  }
});

test('falha ao apagar mantém simulado e tentativa e encerra a confirmação', async () => {
  const chat = ctxDeChatFalso();
  const ctx = await prepararSimuladoCustom(SIMULADO_A, true, {
    workspaceRoot: '/pasta-de-estudos',
    appCtx: chat.appCtx,
  });
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.selecionar(2));
    await ctx.harness.settle();
    ctx.mudarClearOk(false);
    ctx.harness.act((valor) => valor.pedirGeracaoNovo());
    ctx.harness.act((valor) => valor.gerarNovoSimulado());
    const estado = await ctx.harness.settle(40);

    assert.equal(chat.prompts.length, 0, 'falha ao apagar não pode abrir o chat');
    assert.equal(estado.simulado?.id, 'sim-a');
    assert.equal(estado.tentativa?.selecionada, 2);
    assert.equal(estado.confirmandoNovo, false);
    assert.ok(ctx.notices.includes('Não consegui descartar o simulado agora. Tente de novo.'));
  } finally {
    ctx.restaurar();
  }
});

test('um simulado novo cancela a confirmação pendente de geração', async () => {
  const ctx = await prepararSimuladoCustom(SIMULADO_A, true, { workspaceRoot: '/pasta-de-estudos' });
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.pedirGeracaoNovo());
    let estado = await ctx.harness.settle();
    assert.equal(estado.confirmandoNovo, true);

    ctx.mudarSimulado(SIMULADO_B);
    ctx.harness.act((valor) => valor.recarregar());
    estado = await ctx.harness.settle();
    assert.equal(estado.simulado?.id, 'sim-b');
    assert.equal(estado.confirmandoNovo, false);
  } finally {
    ctx.restaurar();
  }
});

test('a cadeia real do hook grava o cartão da questão errada uma única vez', async () => {
  const { registrarRespostaDoSimulado } = await import('../src/client/lib/simulado-review.ts');
  let capturado = estadoDoPainel();
  let commits = 0;
  const ctx = await prepararSimuladoCustom(SIMULADO_A, true, {
    registrarQuestaoErrada: (simulado, indice) => {
      const resultado = registrarRespostaDoSimulado(
        capturado,
        simulado,
        indice,
        false,
        '2026-12-18',
        '2026-12-18T15:00:00.000Z',
      );
      if (!resultado.incluido) return false;
      capturado = resultado.state;
      commits += 1;
      return true;
    },
  });
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();

    ctx.harness.act((valor) => valor.selecionar(2));
    ctx.harness.act((valor) => valor.confirmar());
    await ctx.harness.settle();
    assert.equal(commits, 0, 'acerto não pode gravar cartão');

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    let estado = await ctx.harness.settle();
    assert.equal(commits, 1);
    assert.equal(estado.avisoRevisao, true);

    const card = capturado.cards[0];
    assert.equal(capturado.cards.length, 1);
    assert.equal(card?.id, 'sim-sim-a-q1');
    assert.equal(card?.pergunta, 'Quanto é 20% de 150?');
    assert.deepEqual(card?.alternativas, ['Vinte', 'Vinte e cinco', 'Trinta']);
    assert.equal(card?.resposta, 'Resposta correta: C) Trinta');
    assert.equal(card?.materia, 'Simulado');
    assert.equal(capturado.progress['sim-sim-a-q1']?.misses, 1);
    assert.equal(capturado.progress['sim-sim-a-q1']?.nextDue, addDays('2026-12-18', 1));
    assert.ok(capturado.daily['2026-12-18']?.includes('sim-sim-a-q1'));

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(commits, 2);
    assert.equal(estado.avisoRevisao, true);
    assert.equal(capturado.cards.length, 1, 'errar de novo não pode duplicar o cartão');
    assert.equal(capturado.progress['sim-sim-a-q1']?.misses, 2);
  } finally {
    ctx.restaurar();
  }
});
