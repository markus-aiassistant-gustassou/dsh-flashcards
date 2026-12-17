import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { submitDifficulty } from '../src/host/submit.ts';
import { asTestState } from './fixtures/state.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-submit-'));
}

test('uma conversa acrescenta um cartão completo e marcado', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      now: new Date('2026-12-09T12:00:00.000Z'),
      input: {
        materia: 'Matemática',
        tema: 'Porcentagem',
        pergunta: 'Quanto é 20% de 150?',
        resposta: '30. 20% é 1/5 de 150.',
        tipo: 'questao_errada',
        referencia: 'Prova 2024, Q12',
      },
    });
    assert.equal(result.total, 1);
    assert.equal(result.card.origem, 'chat');
    assert.equal(result.card.numero, 'Chat 1');
    assert.equal(result.card.at, '2026-12-09T12:00:00.000Z');
    const saved = asTestState(await store.read());
    assert.equal(saved.cards.length, 1);
    assert.equal(saved.cards[0]?.resposta, '30. 20% é 1/5 de 150.');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a segunda dificuldade não apaga a primeira', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await submitDifficulty({ store, input: { materia: 'Física', tema: 'Espelho', pergunta: 'O que é?', resposta: 'Imagem atrás.' } });
    const second = await submitDifficulty({ store, input: { materia: 'História', tema: 'Atenas', pergunta: 'O que é?', resposta: 'Democracia direta.' } });
    assert.equal(second.total, 2);
    assert.equal(second.card.numero, 'Chat 2');
    const saved = asTestState(await store.read());
    assert.deepEqual(saved.cards.map((card) => card.tema), ['Espelho', 'Atenas']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('dificuldade sem pergunta ou resposta é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(() => submitDifficulty({ store, input: { materia: 'Matemática', tema: 'X', pergunta: '', resposta: 'y' } }), /pergunta/);
    await assert.rejects(() => submitDifficulty({ store, input: { materia: 'Matemática', tema: 'X', pergunta: 'x', resposta: '' } }), /resposta/);
    assert.equal(await store.read(), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a dica enviada pela conversa é guardada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Física',
        tema: 'Espelho plano',
        pergunta: 'Onde fica a imagem?',
        resposta: 'Atrás do espelho, à mesma distância.',
        dica: 'Desenhe o espelho como uma linha e marque a imagem do outro lado.',
      },
    });
    assert.equal(result.card.dica, 'Desenhe o espelho como uma linha e marque a imagem do outro lado.');
    const saved = asTestState(await store.read());
    assert.equal(saved.cards[0]?.dica, 'Desenhe o espelho como uma linha e marque a imagem do outro lado.');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('dificuldade sem dica continua entrando', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: { materia: 'História', tema: 'Atenas', pergunta: 'Como decidiam?', resposta: 'Em assembleia.' },
    });
    assert.equal(result.card.dica, '');
    const saved = asTestState(await store.read());
    assert.equal(saved.cards[0]?.dica, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('dica acima de 400 caracteres é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(() => submitDifficulty({
      store,
      input: { materia: 'Física', tema: 'Espelho', pergunta: 'p', resposta: 'r', dica: 'a'.repeat(401) },
    }), /dica/);
    assert.equal(await store.read(), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('resposta com passos mantém as quebras de linha', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Matemática',
        tema: 'Porcentagem',
        pergunta: 'Quanto é 20% de 150?',
        resposta: '20% de 150 = 0,2 x 150\n= 30\nGabarito: 30',
      },
    });
    assert.equal(result.card.resposta, '20% de 150 = 0,2 x 150\n= 30\nGabarito: 30');
    const saved = asTestState(await store.read());
    assert.equal(saved.cards[0]?.resposta?.split('\n').length, 3);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('identificações não colidem em criações seguidas', async () => {
  const { buildCard } = await import('../src/host/card.ts');
  const now = new Date('2026-12-09T12:00:00.000Z');
  const ids = new Set<string>();
  for (let index = 0; index < 2000; index++) {
    ids.add(buildCard(
      { materia: 'x', tema: 'x', tag: 'x', pergunta: 'x', resposta: 'y', tipo: 'outro', referencia: '' },
      [],
      now,
      { prefix: 'Chat', origem: 'chat' },
    ).id);
  }
  assert.equal(ids.size, 2000);
});

test('numeração não repete depois de remover um cartão', async () => {
  const { nextNumero } = await import('../src/host/card.ts');
  assert.equal(nextNumero([{ numero: 'Chat 1' }, { numero: 'Chat 3' }], 'Chat'), 'Chat 4');
  assert.equal(nextNumero([{ numero: 'Extra 2' }], 'Extra'), 'Extra 3');
  assert.equal(nextNumero([], 'Extra'), 'Extra 1');
});

test('a tag enviada pela conversa é guardada e o tema nasce no nível 0', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Química',
        tema: 'Função oxigenada',
        tag: 'Química orgânica - funções oxigenadas',
        pergunta: 'Qual é a função?',
        resposta: 'Ácido carboxílico.',
      },
    });
    assert.equal(result.card.tag, 'Química orgânica - funções oxigenadas');
    const saved = asTestState(await store.read());
    assert.equal(saved.cards[0]?.tag, 'Química orgânica - funções oxigenadas');
    assert.equal(saved.themes['quimica-organica-funcoes-oxigenadas']?.level, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('sem tag, ela sai de matéria e tema', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: { materia: 'Matemática', tema: 'Porcentagem', pergunta: 'p', resposta: 'r' },
    });
    assert.equal(result.card.tag, 'Matemática - Porcentagem');
    const saved = asTestState(await store.read());
    assert.ok(saved.themes['matematica-porcentagem']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('tag acima de 80 caracteres é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(() => submitDifficulty({
      store,
      input: { materia: 'Física', tema: 'Espelho', tag: 'a'.repeat(81), pergunta: 'p', resposta: 'r' },
    }), /80/);
    assert.equal(await store.read(), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('tag com acento, maiúscula e espaços repetidos é normalizada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Química',
        tema: 'Ligações',
        tag: '  QUÍMICA   orgânica – ligações  ',
        pergunta: 'p',
        resposta: 'r',
      },
    });
    assert.equal(result.card.tag, 'QUÍMICA orgânica - ligações');
    const saved = asTestState(await store.read());
    assert.ok(saved.themes['quimica-organica-ligacoes']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a dificuldade guarda o motivo e soma no tema sem custar degrau', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await store.mutate((state) => ({
      ...state,
      version: 2,
      themes: {
        'quimica-organica-funcoes-oxigenadas': {
          label: 'Química orgânica - funções oxigenadas',
          level: 4, hits: 5, misses: 1, at: 't0',
          causas: { conceito: 0, conta: 0, leitura: 0 },
        },
      },
    }));
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Química',
        tema: 'Função oxigenada',
        tag: 'Química orgânica - funções oxigenadas',
        pergunta: 'Qual é a função oxigenada da niacina?',
        resposta: 'Ácido carboxílico.',
        tipo: 'questao_errada',
        causa: 'conceito',
      },
    });
    assert.equal(result.card.causaOriginal, 'conceito');
    const saved = asTestState(await store.read());
    const tema = saved.themes['quimica-organica-funcoes-oxigenadas'];
    assert.equal(tema?.level, 4);
    assert.equal(tema?.misses, 1);
    assert.equal(tema?.hits, 5);
    assert.equal(tema?.causas?.conceito, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('motivo inválido é recusado', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(
      submitDifficulty({
        store,
        input: {
          materia: 'Química', tema: 'Função oxigenada',
          pergunta: 'p', resposta: 'r', causa: 'pressa',
        },
      }),
      /causa/,
    );
    assert.equal((await store.read()), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a variação herda matéria, tema e tag do cartão original', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        materia: 'Outra matéria',
        tema: 'Outro tema',
        tag: 'Tema - inventado',
        pergunta: 'Uma senha com 4 vogais e 3 algarismos, quantas?',
        resposta: '4! x 10^3.',
        dica: 'Separe letras e números.',
        dica2: 'Comece pela ordem das vogais.',
        variacaoDe: 'q3',
      },
    });
    assert.equal(result.card.variacaoDe, 'q3');
    assert.equal(result.card.materia, 'Matemática');
    assert.equal(result.card.tema, 'Combinatória');
    assert.equal(result.card.tag, 'Análise combinatória - princípio multiplicativo');
    assert.equal(result.card.numero, 'Variacao 1');
    assert.equal(result.card.dica2, 'Comece pela ordem das vogais.');
    assert.equal(result.parentNumero, 'Q3');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('variação de variação é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const primeira = await submitDifficulty({
      store,
      input: {
        materia: 'Matemática', tema: 'Combinatória',
        pergunta: 'Variante um', resposta: 'r', variacaoDe: 'q3',
      },
    });
    await assert.rejects(
      submitDifficulty({
        store,
        input: {
          materia: 'Matemática', tema: 'Combinatória',
          pergunta: 'Variante dois', resposta: 'r', variacaoDe: primeira.card.id,
        },
      }),
      /variacao de variacao/,
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('variação sem cartão original é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(
      submitDifficulty({
        store,
        input: {
          materia: 'Matemática', tema: 'Combinatória',
          pergunta: 'Variante', resposta: 'r', variacaoDe: 'nao-existe',
        },
      }),
      /cartao existente/,
    );
    assert.equal(await store.read(), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a segunda dica acima de 400 caracteres é recusada', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(
      submitDifficulty({
        store,
        input: {
          materia: 'Matemática', tema: 'Porcentagem',
          pergunta: 'p', resposta: 'r', dica2: 'x'.repeat(401),
        },
      }),
      /segunda dica/,
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
