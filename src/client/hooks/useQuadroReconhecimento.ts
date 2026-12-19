import { getRuntime } from '../runtime.ts';
import {
  ErroReconhecimento,
  reconhecerImagemDoQuadro,
  type CodigoErroReconhecimento,
} from '../lib/reconhecimento-quadro.ts';

/** Situação da conversão da escrita em texto. */
export type StatusReconhecimento = 'ocioso' | 'convertendo' | 'pronto' | 'erro';

export interface QuadroReconhecimentoState {
  status: StatusReconhecimento;
  texto: string;
  codigoErro: CodigoErroReconhecimento | null;
  converter: (dataUrl: string) => void;
  alterarTexto: (texto: string) => void;
  limparTexto: () => void;
}

/** Guarda o texto reconhecido da sessão, sem tocar nos traços do quadro. */
export function useQuadroReconhecimento(): QuadroReconhecimentoState {
  const { React } = getRuntime();
  const [status, setStatus] = React.useState<StatusReconhecimento>('ocioso');
  const [texto, setTexto] = React.useState('');
  const [codigoErro, setCodigoErro] = React.useState<CodigoErroReconhecimento | null>(null);

  const converter = (dataUrl: string): void => {
    if (status === 'convertendo') return;
    setStatus('convertendo');
    setCodigoErro(null);
    void reconhecerImagemDoQuadro(dataUrl)
      .then((reconhecido) => {
        setTexto(reconhecido);
        setStatus('pronto');
      })
      .catch((erro: unknown) => {
        setCodigoErro(erro instanceof ErroReconhecimento ? erro.codigo : 'falha');
        setStatus('erro');
      });
  };

  return {
    status,
    texto,
    codigoErro,
    converter,
    alterarTexto: (novo) => {
      setTexto(novo);
      if (status === 'pronto' || status === 'erro') setStatus('ocioso');
    },
    limparTexto: () => {
      setTexto('');
      setCodigoErro(null);
      setStatus('ocioso');
    },
  };
}
