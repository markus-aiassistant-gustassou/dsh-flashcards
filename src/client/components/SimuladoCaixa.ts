import type { ReactElement, Ref } from 'react';
import { areaDaMateria } from '../../shared/logic.ts';
import { areaTexto, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos } from '../styles.ts';
import type { SimuladoFiltroStatus } from '../types.ts';
import { botao, botaoClaro, pilula } from './ui.ts';

export interface SimuladoCaixaProps {
  caixaSimulado: boolean;
  setCaixaSimulado: (value: boolean) => void;
  simuladoRef: Ref<HTMLDivElement>;
  treinoLivre: boolean;
  setTreinoLivre: (value: boolean) => void;
  simuladoArea: string;
  escolherAreaSimulado: (area: string) => void;
  simuladoMateria: string;
  escolherMateriaSimulado: (materia: string) => void;
  simuladoStatus: SimuladoFiltroStatus;
  setSimuladoStatus: (value: SimuladoFiltroStatus) => void;
  simuladoQtd: number;
  setSimuladoQtd: (value: number) => void;
  simuladoSegundos: number;
  setSimuladoSegundos: (value: number) => void;
  areasComErro: readonly string[];
  materiasComErro: readonly (readonly [string, number])[];
  iniciarSimulado: () => void;
  t?: Translator;
}

export function SimuladoCaixa(props: SimuladoCaixaProps): ReactElement | null {
  const { h, primitives } = getRuntime();
  const {
    caixaSimulado, setCaixaSimulado, simuladoRef, treinoLivre,
    setTreinoLivre, simuladoArea, escolherAreaSimulado, simuladoMateria,
    escolherMateriaSimulado, simuladoStatus, setSimuladoStatus, simuladoQtd,
    setSimuladoQtd, simuladoSegundos, setSimuladoSegundos, areasComErro,
    materiasComErro, iniciarSimulado,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;

  if (!caixaSimulado) return null;
  const materiasDoFiltro = simuladoArea === ''
    ? materiasComErro
    : materiasComErro.filter(([materia]) => areaDaMateria(materia) === simuladoArea);
  const opcoesTempo: [number, string][] = [
    [120, t('time2min')], [150, t('time25min')], [180, t('time3min')],
  ];

  return h('div', { ref: simuladoRef, style: estilos.caixa },
    h('div', { style: estilos.subtitulo }, t('simTitle')),
    h('div', { style: estilos.meta },
      treinoLivre
        ? t('simDescFree')
        : t('simDescNormal')),
    areasComErro.length > 0
      ? h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
          h('span', { style: estilos.muted }, t('labelArea')),
          pilula(t('pillAll'), simuladoArea === '', () => escolherAreaSimulado(''), 'area-todas'),
          areasComErro.map((area) => pilula(
            areaTexto(t, area),
            simuladoArea === area,
            () => escolherAreaSimulado(area),
            'area-' + area,
          )))
      : null,
    materiasDoFiltro.length > 0
      ? h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
          h('span', { style: estilos.muted }, t('labelSubject')),
          pilula(t('pillAll'), simuladoMateria === '', () => escolherMateriaSimulado(''), 'materia-sim-todas'),
          materiasDoFiltro.map(([materia, quantidade]) => pilula(
            materia + ' (' + quantidade + ')',
            simuladoMateria === materia,
            () => escolherMateriaSimulado(materia),
            'materia-sim-' + materia,
          )))
      : null,
    h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
      h('span', { style: estilos.muted }, t('labelFocus')),
      pilula(t('focusAllErrors'), simuladoStatus === 'todos', () => setSimuladoStatus('todos'), 'foco-todos'),
      pilula(t('focusAttention'), simuladoStatus === 'atencao', () => setSimuladoStatus('atencao'), 'foco-atencao'),
      pilula(t('focusStuck'), simuladoStatus === 'empacotados', () => setSimuladoStatus('empacotados'), 'foco-empacotados')),
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '10px' } },
      h('span', { style: { fontSize: '13px', fontWeight: 600 } }, t('treinoLivreLabel')),
      h(primitives.Switch, {
        checked: treinoLivre,
        onChange: (next: boolean) => setTreinoLivre(next),
        label: t('treinoLivreLabel'),
      })),
    h('div', { style: { ...estilos.linha, marginTop: '8px', alignItems: 'center' } },
      h('span', { style: estilos.muted }, t('labelQuestions')),
      [5, 10, 15].map((quantidade) => pilula(String(quantidade), simuladoQtd === quantidade, () => setSimuladoQtd(quantidade), 'qtd-' + quantidade))),
    h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
      h('span', { style: estilos.muted }, t('labelTimePerItem')),
      opcoesTempo.map(([segundos, rotulo]) => pilula(
        rotulo,
        simuladoSegundos === segundos,
        () => setSimuladoSegundos(segundos),
        'tempo-' + segundos,
      ))),
    h('div', { style: { ...estilos.linha, marginTop: '10px' } },
      botao(t('btnStart'), AZUL, iniciarSimulado),
      botaoClaro(t('btnCancel'), () => setCaixaSimulado(false))));
}
