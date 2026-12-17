import { createStore } from '../../src/host/store.ts';

const [dir = '', tag = '', quantidade = ''] = process.argv.slice(2);
if (dir === '') throw new Error('informe a pasta da loja');
const store = createStore(dir);
const total = Number(quantidade) || 0;
for (let i = 0; i < total; i += 1) {
  await store.mutate((state) => {
    const cards = Array.isArray(state.cards) ? state.cards as unknown[] : [];
    return {
      ...state,
      cards: cards.concat([{
        id: tag + '-' + i,
        numero: 'N' + i,
        materia: 'Matemática',
        tema: 'Teste',
        pergunta: 'p ' + i,
        resposta: 'r ' + i,
        at: new Date().toISOString(),
      }]),
    };
  });
}
