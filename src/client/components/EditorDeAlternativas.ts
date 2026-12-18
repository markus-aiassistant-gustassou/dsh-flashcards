import type { ChangeEvent, ReactElement } from 'react';
import { config } from '../../shared/config.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';
import { botaoClaro } from './ui.ts';

export interface EditorDeAlternativasProps {
  alternativas: readonly string[];
  correta: number;
  onChange: (alternativas: string[], correta: number) => void;
  t?: Translator;
}

function letraDaAlternativa(indice: number): string {
  return String.fromCharCode(65 + indice);
}

/**
 * Editor usado no formulário de cartão novo. Começa com duas alternativas e
 * permite acrescentar até cinco; a correta é marcada pelo botão de rádio.
 *
 * @param props alternativas atuais, índice correto e função de atualização
 * @returns grupo de alternativas com rádio, textos e botões de acrescentar e remover
 */
export function EditorDeAlternativas(props: EditorDeAlternativasProps): ReactElement {
  const { h } = getRuntime();
  const { alternativas, correta, onChange } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const minimo = config.simulado.minAlternatives;
  const maximo = config.simulado.maxAlternatives;

  const alterarTexto = (indice: number, valor: string): void => {
    onChange(alternativas.map((alternativa, posicao) => (posicao === indice ? valor : alternativa)), correta);
  };

  const remover = (indice: number): void => {
    if (alternativas.length <= minimo) return;
    const restantes = alternativas.filter((_, posicao) => posicao !== indice);
    let novaCorreta = correta;
    if (indice < correta) novaCorreta -= 1;
    else if (indice === correta) novaCorreta = 0;
    onChange(restantes, Math.min(Math.max(novaCorreta, 0), restantes.length - 1));
  };

  return h('fieldset', { style: { borderWidth: 0, borderStyle: 'none', padding: 0, margin: '0 0 10px' } },
    h('legend', { style: { ...estilos.muted, padding: 0, marginBottom: '4px' } }, t('formAlternativesTitle')),
    alternativas.map((alternativa, indice) => {
      const letra = letraDaAlternativa(indice);
      const rotulo = t('formAlternativeLabel', { letter: letra });
      return h('div', {
        key: 'form-alternativa-' + indice,
        style: { display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' },
      },
        h('input', {
          type: 'radio',
          name: 'form-alternativa-correta',
          checked: correta === indice,
          'aria-label': t('formAlternativeCorrect', { letter: letra }),
          onChange: () => onChange(alternativas.slice(), indice),
          style: { marginTop: '22px' },
        }),
        h('label', { style: { flex: 1 } },
          h('div', { style: { ...estilos.muted, marginBottom: '3px' } }, rotulo),
          h('input', {
            className: 'fc-input',
            'aria-label': rotulo,
            value: alternativa,
            maxLength: config.simulado.maxAlternative,
            onChange: (event: ChangeEvent<HTMLInputElement>) => alterarTexto(indice, event.target.value),
            style: { ...estilos.entrada, width: '100%', boxSizing: 'border-box' },
          })),
        alternativas.length > minimo
          ? botaoClaro(t('formAlternativeRemove', { letter: letra }), () => remover(indice))
          : null);
    }),
    alternativas.length < maximo
      ? h('div', { style: estilos.linha },
          botaoClaro(t('formAlternativeAdd'), () => onChange(alternativas.concat(['']), correta)))
      : null);
}
