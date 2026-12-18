import { getRuntime } from '../runtime.ts';

interface EscolhaNaFila {
  cardId: string;
  indice: number;
}

export interface AlternativaDaFilaState {
  selecionada: number | null;
  selecionar: (indice: number) => void;
}

/**
 * Escolha de alternativa do cartão atual da fila do dia. Fica no fim da
 * ordem dos hooks do painel para não mudar os índices já usados nos testes de
 * renderização. A escolha é descartada quando o cartão muda ou quando a
 * revisão deixa de estar revelada.
 *
 * @param cardId identificador do cartão atual
 * @param revealed se a resposta do cartão atual já foi revelada
 * @returns índice escolhido no cartão atual e função para marcar uma alternativa
 */
export function useAlternativaDaFila(cardId: string, revealed: boolean): AlternativaDaFilaState {
  const { React } = getRuntime();
  const [escolha, setEscolha] = React.useState<EscolhaNaFila | null>(null);

  React.useEffect(() => {
    setEscolha(null);
  }, [cardId]);

  React.useEffect(() => {
    if (!revealed) setEscolha(null);
  }, [revealed]);

  const selecionada = escolha && escolha.cardId === cardId ? escolha.indice : null;
  return {
    selecionada,
    selecionar: (indice: number) => setEscolha({ cardId, indice }),
  };
}
