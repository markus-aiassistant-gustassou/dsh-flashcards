import { createStore } from '../../lib/store.js';

const [dir, tag, quantidade] = process.argv.slice(2);
const store = createStore(dir);
const total = Number(quantidade) || 0;
for (let i = 0; i < total; i += 1) {
  await store.mutate((state) => ({
    ...state,
    cards: state.cards.concat([{
      id: tag + '-' + i,
      numero: 'N' + i,
      materia: 'Matemática',
      tema: 'Teste',
      pergunta: 'p ' + i,
      resposta: 'r ' + i,
      at: new Date().toISOString(),
    }]),
  }));
}
