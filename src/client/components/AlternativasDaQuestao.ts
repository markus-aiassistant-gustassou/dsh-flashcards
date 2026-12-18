import type { CSSProperties, ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos, VERDE, VERMELHO } from '../styles.ts';
import { letraAlternativa } from '../lib/simulado-attempt.ts';
import { renderizarTexto, type KatexEngine } from '../lib/math.ts';

const BORDA_NEUTRA = 'var(--dsw-alias-border-l2, rgba(127,127,127,0.35))';
const FUNDO_AZUL = 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)';
const FUNDO_VERDE = 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)';
const FUNDO_VERMELHO = 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)';

export interface AlternativasDaQuestaoProps {
  alternativas: readonly string[];
  correta: number;
  selecionada: number | null;
  revelada: boolean;
  nome: string;
  aoSelecionar: (indice: number) => void;
  katex: KatexEngine | null;
  t?: Translator;
}

interface EstiloAlternativa {
  borderColor: string;
  background: string;
}

function estiloDaAlternativa(
  indice: number,
  selecionada: number | null,
  revelada: boolean,
  correta: number,
): EstiloAlternativa {
  if (!revelada) {
    return selecionada === indice
      ? { borderColor: AZUL, background: FUNDO_AZUL }
      : { borderColor: BORDA_NEUTRA, background: 'transparent' };
  }
  if (indice === correta) return { borderColor: VERDE, background: FUNDO_VERDE };
  if (indice === selecionada) return { borderColor: VERMELHO, background: FUNDO_VERMELHO };
  return { borderColor: BORDA_NEUTRA, background: 'transparent' };
}

function estiloLinhaAlternativa(base: EstiloAlternativa, desabilitada: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '10px 12px',
    marginTop: '6px',
    borderRadius: '8px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: base.borderColor,
    background: base.background,
    cursor: desabilitada ? 'default' : 'pointer',
    lineHeight: 1.45,
    fontSize: '14px',
  };
}

/**
 * Grupo de alternativas compartilhado pelo Simulado do chat e pela fila do
 * dia. Antes de revelar, a escolha fica em azul; depois, a correta fica verde
 * e a escolha errada em vermelho.
 *
 * @param props alternativas, índice correto, escolha, estado de revelação e retorno da seleção
 * @returns grupo de rádio nativo com letras e texto renderizado
 */
export function AlternativasDaQuestao(props: AlternativasDaQuestaoProps): ReactElement {
  const { h } = getRuntime();
  const {
    alternativas, correta, selecionada, revelada, nome, aoSelecionar, katex,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  return h('fieldset', { style: { borderWidth: 0, borderStyle: 'none', padding: 0, margin: 0 } },
    h('legend', { style: { ...estilos.muted, padding: 0, marginBottom: '2px' } }, t('customSimAlternatives')),
    alternativas.map((alternativa, indice) => {
      const estilo = estiloDaAlternativa(indice, selecionada, revelada, correta);
      return h('label', {
        key: 'alternativa-' + nome + '-' + indice,
        style: estiloLinhaAlternativa(estilo, revelada),
      },
        h('input', {
          type: 'radio',
          name: nome,
          checked: selecionada === indice,
          disabled: revelada,
          onChange: () => aoSelecionar(indice),
          style: { marginTop: '3px' },
        }),
        h('span', { style: { fontWeight: 600, minWidth: '18px' } }, letraAlternativa(indice) + '.'),
        h('span', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(alternativa, katex)));
    }));
}
