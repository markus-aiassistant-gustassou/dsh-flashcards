import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarTudo } from './helpers/render-panel.ts';
import { acharBotao, clicar, texto } from './helpers/render-tree.ts';
import { itemDe } from './helpers/test-access.ts';

const CARTAO_Q3 = {
  id: 'q3',
  numero: 'Q3',
  materia: 'Matemática',
  tema: 'Combinatória',
  tag: 'Análise combinatória - princípio multiplicativo',
  pergunta: 'Heloisa vai criar uma senha de 5 caracteres distintos, usando as 4 vogais do nome dela, {a, e, i, o}, e um algarismo de 0 a 9 no fim. Quantas senhas diferentes ela pode formar?',
  resposta: '240',
  dica: 'São duas decisões independentes: a ordem das vogais e o algarismo final.',
  dica2: 'As vogais não se repetem e a ordem importa: 4 x 3 x 2 x 1.',
};

function estadoComVariação(progress: Record<string, unknown> = {}) {
  return {
    ...estadoVazio,
    progress,
    cards: [{
      id: 'v1',
      numero: 'Variacao 1',
      materia: 'Matemática',
      tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Uma senha com 3 consoantes distintas e 2 algarismos, quantas?',
      resposta: 'r',
      dica: 'Separe.',
      dica2: 'Comece pelas consoantes.',
      variacaoDe: 'q3',
      at: '2026-12-09T12:00:00.000Z',
      origem: 'chat',
    }],
  };
}

test('um toque em Ver dicas mostra as duas pistas juntas', () => {
  const textoRender = texto(montar(estadoVazio, { base: { hint: 1 } }));
  assert.match(textoRender, /São duas decisões independentes/);
  assert.match(textoRender, /As vogais não se repetem/);
  assert.match(textoRender, /Pista 1/);
  assert.match(textoRender, /Pista 2, mais perto do primeiro passo/);
  assert.equal(/Mais uma pista/.test(textoRender), false);
  assert.match(textoRender, /Confirmar resposta/);
});

test('revelar a resposta mantém as duas pistas na tela', () => {
  const textoRender = texto(montar(estadoVazio, { base: { revealed: true } }));
  assert.match(textoRender, /Pista 1/);
  assert.match(textoRender, /Pista 2, mais perto do primeiro passo/);
  assert.match(textoRender, /As vogais não se repetem/);
  assert.match(textoRender, /Acertei/);
});

function estadoSoComPista2() {
  return {
    ...estadoVazio,
    cards: [{
      id: 's1',
      numero: 'Variacao 2',
      materia: 'Matemática',
      tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Quantos anagramas tem a palavra SOL?',
      resposta: '6',
      dica2: 'São 3 letras distintas: comece pela primeira posição.',
      variacaoDe: 'q3',
      at: '2026-12-09T12:00:00.000Z',
      origem: 'chat',
    }],
  };
}

test('cartão só com a segunda camada mostra Ver dica no singular', () => {
  const fechado = texto(montar(estadoSoComPista2()));
  assert.match(fechado, /Ver dica(?!s)/);
  assert.equal(/Ver dicas/.test(fechado), false);

  const aberto = texto(montar(estadoSoComPista2(), { base: { hint: 1 } }));
  assert.match(aberto, /Dica, mais perto do primeiro passo/);
  assert.match(aberto, /São 3 letras distintas/);
  assert.equal(/Pista 1/.test(aberto), false);
});

test('cartão de variação mostra de qual cartão ele veio', () => {
  const textoRender = texto(montar(estadoComVariação()));
  assert.match(textoRender, /variação de Q3/);
  assert.match(textoRender, /Uma senha com 3 consoantes distintas/);
});

test('cartão original mostra as variações que tem', () => {
  // A variação respondida com erro deixa o tema no nível 0, então o Q3
  // continua na frente da fila e o cartão original aparece.
  const estado = estadoComVariação({
    v1: { answeredOn: '2026-12-09', nextDue: addDays(HOJE, 1), misses: 1 },
  });
  const textoRender = texto(montar(estado));
  assert.match(textoRender, /Variacao 1 \(respondida\)/);
});

test('o bloco de resultado do acerto oferece a variação', () => {
  const textoRender = texto(montar(estadoVazio, {
    ui: { resultado: { card: CARTAO_Q3, ok: true, causa: '', nextDue: '2026-12-13' } },
  }));
  assert.match(textoRender, /Acertei\. Volta em 13\/12\./);
  assert.match(textoRender, /Gerar variação inédita/);
  assert.match(textoRender, /Fechar/);
  assert.equal(/Destravar no chat/.test(textoRender), false);
});

test('o bloco de resultado do erro oferece destravar e variação', () => {
  const textoRender = texto(montar(estadoVazio, {
    ui: { resultado: { card: CARTAO_Q3, ok: false, causa: 'conceito', nextDue: '2026-12-10' } },
  }));
  assert.match(textoRender, /Errei por lacuna\. Volta em 10\/12\./);
  assert.match(textoRender, /Destravar no chat/);
  assert.match(textoRender, /Gerar variação inédita/);
});

test('com variação pendente, o bloco manda revisar em vez de gerar outra', () => {
  const textoRender = texto(montar(estadoComVariação(), {
    ui: { resultado: { card: CARTAO_Q3, ok: true, causa: '', nextDue: '2026-12-13' } },
  }));
  assert.match(textoRender, /Já existe uma variação pendente: Variacao 1/);
  assert.match(textoRender, /Revisar a variação agora/);
  assert.equal(/Gerar variação inédita/.test(textoRender), false);
});

test('variação vencida fora do teto aparece na lista de prontas', () => {
  const progress: Record<string, unknown> = {};
  for (const id of ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43']) {
    progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  }
  const textoRender = texto(montar(estadoComVariação(progress)));
  assert.match(textoRender, /Variações prontas \(1\)/);
  assert.match(textoRender, /Revisar agora/);
});

test('o formulário manual tem o campo da segunda pista', () => {
  const textoRender = texto(montar(estadoVazio, { base: { showForm: true } }));
  assert.match(textoRender, /Pista 2 \(opcional\)/);
});

interface Chamada {
  tipo: string;
  opts?: Record<string, unknown>;
  id?: string;
  texto?: string;
}

test('Destravar no chat abre a conversa com o texto montado', async () => {
  const chamadas: Chamada[] = [];
  const sessions = {
    async create(opts: Record<string, unknown>) { chamadas.push({ tipo: 'create', opts }); return 's1'; },
    retain(id: string) {
      chamadas.push({ tipo: 'retain', id });
      return {
        ready: Promise.resolve(),
        binding: {
          session: {
            async prompt(content: Array<{ text?: string }>) {
              chamadas.push({ tipo: 'prompt', texto: content[0]?.text ?? '' });
              return { ok: true };
            },
          },
        },
        release() { chamadas.push({ tipo: 'release' }); },
      };
    },
  };
  const uiWorkspace = { openSession(id: string) { chamadas.push({ tipo: 'open', id }); } };
  const { arvore } = montarTudo(estadoVazio, {
    host: { workspaceRoot: '/estudos' },
    ui: { resultado: { card: CARTAO_Q3, ok: false, causa: 'conceito', nextDue: '2026-12-10' } },
  }, { sessions, uiWorkspace });
  const botao = acharBotao(arvore, 'Destravar no chat');
  assert.ok(botao, 'o botão Destravar no chat deveria existir');
  clicar(botao);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(chamadas.map((chamada) => chamada.tipo), ['create', 'retain', 'prompt', 'release', 'open']);
  assert.equal(itemDe(chamadas, 0).opts?.cwd, '/estudos');
  assert.match(itemDe(chamadas, 2).texto ?? '', /Heloisa vai criar uma senha/);
  assert.match(itemDe(chamadas, 2).texto ?? '', /lacuna teórica/i);
  assert.equal(itemDe(chamadas, 4).id, 's1');
});

test('quando o envio falha, a conversa não abre e a referência é liberada', async () => {
  const chamadas: Chamada[] = [];
  const sessions = {
    async create() { chamadas.push({ tipo: 'create' }); return 's1'; },
    retain() {
      chamadas.push({ tipo: 'retain' });
      return {
        ready: Promise.resolve(),
        binding: {
          session: {
            async prompt() {
              chamadas.push({ tipo: 'prompt' });
              return { ok: false, error: { message: 'sessao ocupada' } };
            },
          },
        },
        release() { chamadas.push({ tipo: 'release' }); },
      };
    },
  };
  const uiWorkspace = { openSession() { chamadas.push({ tipo: 'open' }); } };
  const { arvore } = montarTudo(estadoVazio, {
    ui: { resultado: { card: CARTAO_Q3, ok: false, causa: 'conta', nextDue: '2026-12-11' } },
  }, { sessions, uiWorkspace });
  const botao = acharBotao(arvore, 'Destravar no chat');
  assert.ok(botao);
  clicar(botao);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(chamadas.map((chamada) => chamada.tipo), ['create', 'retain', 'prompt', 'release']);
});
