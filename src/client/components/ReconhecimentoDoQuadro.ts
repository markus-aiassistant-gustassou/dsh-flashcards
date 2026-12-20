import type { ChangeEvent, ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos, TEXTO } from '../styles.ts';
import type { StatusReconhecimento } from '../hooks/useQuadroReconhecimento.ts';
import type { CodigoErroReconhecimento } from '../lib/reconhecimento-quadro.ts';
import { botaoClaro } from './ui.ts';

const MENSAGENS_DE_ERRO: Readonly<Record<CodigoErroReconhecimento, string>> = Object.freeze({
  indisponivel: 'boardOcrUnavailable',
  timeout: 'boardOcrTimeout',
  invalida: 'boardOcrInvalidImage',
  grande: 'boardOcrInvalidImage',
  falha: 'boardOcrFailed',
  rede: 'boardOcrNetwork',
});

type AvisoLocal = '' | 'copiado' | 'copiar-falhou' | 'truncou' | 'sem-campo';

/** Resultado de tentar usar o texto reconhecido na explicação do cartão. */
export type ResultadoUsoNaExplicacao = 'ok' | 'truncado' | 'sem-campo';

export interface ReconhecimentoDoQuadroProps {
  status: StatusReconhecimento;
  texto: string;
  codigoErro: CodigoErroReconhecimento | null;
  temTracos: boolean;
  aoConverter: () => void;
  aoAlterarTexto: (texto: string) => void;
  aoUsarNaExplicacao?: (texto: string) => ResultadoUsoNaExplicacao;
  t?: Translator;
}

/** Texto convertido da escrita, editável e com os destinos possíveis, em seção recolhível. */
export function ReconhecimentoDoQuadro(props: ReconhecimentoDoQuadroProps): ReactElement {
  const { h, primitives, React } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const [aviso, setAviso] = React.useState<AvisoLocal>('');
  const convertendo = props.status === 'convertendo';
  const vazio = props.texto === '';

  const copiar = (): void => {
    const navegacao = typeof navigator !== 'undefined' ? navigator : undefined;
    const clipboard = navegacao ? navegacao.clipboard : undefined;
    if (!clipboard || typeof clipboard.writeText !== 'function' || vazio) {
      setAviso('copiar-falhou');
      return;
    }
    void clipboard.writeText(props.texto)
      .then(() => setAviso('copiado'))
      .catch(() => setAviso('copiar-falhou'));
  };

  const usarNaExplicacao = (): void => {
    if (!props.aoUsarNaExplicacao || vazio) return;
    const resultado = props.aoUsarNaExplicacao(props.texto);
    setAviso(resultado === 'ok' ? '' : resultado === 'truncado' ? 'truncou' : 'sem-campo');
  };

  const mensagemAviso = (): string | null => {
    switch (aviso) {
      case 'copiado': return t('boardOcrCopied');
      case 'copiar-falhou': return t('boardOcrCopyFailed');
      case 'truncou': return t('boardOcrTruncated');
      case 'sem-campo': return t('boardOcrNoExplanationField');
      default: return null;
    }
  };

  const avisoTexto = mensagemAviso();
  const botoes: ReactElement[] = [
    h(primitives.Button, {
      key: 'converter',
      variant: 'primary',
      size: 'sm',
      disabled: !props.temTracos || convertendo,
      onClick: props.aoConverter,
    }, convertendo ? t('boardOcrWorking') : t('boardOcrConvert')),
    h(primitives.Button, {
      key: 'copiar',
      variant: 'outline',
      size: 'sm',
      disabled: vazio || convertendo,
      onClick: copiar,
    }, t('boardOcrCopy')),
  ];
  if (props.aoUsarNaExplicacao) {
    botoes.push(h(primitives.Button, {
      key: 'usar',
      variant: 'outline',
      size: 'sm',
      disabled: vazio || convertendo,
      onClick: usarNaExplicacao,
    }, t('boardOcrUseInExplanation')));
  }
  if (!vazio && !convertendo) {
    botoes.push(botaoClaro(t('boardOcrClearText'), () => {
      props.aoAlterarTexto('');
      setAviso('');
    }));
  }

  return h('div', {
    'data-board-ocr': '',
    style: { marginTop: '10px' },
  },
    h('details', {},
      h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
        t('boardOcrTitle')),
      h('div', { style: { marginTop: '6px' } },
        h('label', { style: { display: 'block' } },
          h('textarea', {
            'aria-label': t('boardOcrTitle'),
            value: props.texto,
            rows: 3,
            placeholder: t('boardOcrPlaceholder'),
            disabled: convertendo,
            onChange: (event: ChangeEvent<HTMLTextAreaElement>) => props.aoAlterarTexto(event.target.value),
            style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
          })),
        convertendo
          ? h('div', { 'aria-live': 'polite', style: { ...estilos.muted, marginTop: '6px' } }, t('boardOcrWorking'))
          : null,
        props.status === 'pronto' && vazio
          ? h('div', { style: { ...estilos.muted, marginTop: '6px' } }, t('boardOcrNoText'))
          : null,
        props.status === 'erro' && props.codigoErro
          ? h('div', {
              'aria-live': 'polite',
              style: { marginTop: '6px', color: 'var(--dsw-alias-state-error-primary)' },
            }, t(MENSAGENS_DE_ERRO[props.codigoErro]))
          : null,
        avisoTexto
          ? h('div', { 'aria-live': 'polite', style: { ...estilos.muted, marginTop: '6px' } }, avisoTexto)
          : null,
        h('div', { style: { ...estilos.linha, marginTop: '8px' } }, ...botoes))));
}
