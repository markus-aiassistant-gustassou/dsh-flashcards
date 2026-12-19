import type { ChangeEvent, ClipboardEvent, Dispatch, ReactElement, SetStateAction } from 'react';
import type { Causas } from '../../shared/causas.ts';
import type { DiagnosticoRow, ThemeRankingRow } from '../../shared/logic.ts';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AMBAR, AZUL, estilos, FUNDO_SUAVE, TEXTO, VERDE, VERMELHO } from '../styles.ts';
import type {
  CardEditDraft, EvolucaoView, Flashcard, HiddenMap, ProgressRecord, ThemeStatusFilter,
} from '../types.ts';
import { listaCausas } from '../lib/format.ts';
import { TemaLinha } from './TemaLinha.ts';
import { botaoClaro, pilula } from './ui.ts';

export interface DashboardTemasProps {
  temas: readonly ThemeRankingRow[];
  temasFiltrados: readonly ThemeRankingRow[];
  showAllThemes: boolean;
  setShowAllThemes: (value: boolean) => void;
  causasGerais: Causas;
  diagnostico: readonly DiagnosticoRow[];
  piorMateria: DiagnosticoRow | null;
  materiasDisponiveis: readonly (readonly [string, number])[];
  cartoesPorTema: Map<string, Flashcard[]>;
  ocultos: HiddenMap;
  progress: Record<string, ProgressRecord>;
  current: Flashcard | null;
  today: string;
  statusFiltro: ThemeStatusFilter;
  setStatusFiltro: (value: ThemeStatusFilter) => void;
  materiaFiltro: string;
  setMateriaFiltro: (value: string) => void;
  busca: string;
  setBusca: (value: string) => void;
  filtrosAtivos: boolean;
  limparFiltros: () => void;
  editingTheme: string;
  setEditingTheme: (value: string) => void;
  themeDraft: string;
  setThemeDraft: (value: string) => void;
  saveThemeName: (key: string) => void;
  detalheTema: string;
  setDetalheTema: (value: string) => void;
  mesclando: string;
  setMesclando: (value: string) => void;
  destinoMescla: string;
  setDestinoMescla: (value: string) => void;
  salvarMescla: (fromKey: string, fromLabel: string) => void;
  treinarTema: (key: string, label: string) => void;
  mostrarArquivados: boolean;
  setMostrarArquivados: (value: boolean) => void;
  editandoCartao: string;
  editDraft: CardEditDraft | null;
  setEditDraft: Dispatch<SetStateAction<CardEditDraft | null>>;
  setEditandoCartao: (value: string) => void;
  salvarEdicao: (cardId: string) => void;
  abrirEdicao: (card: Flashcard) => void;
  arquivarCartao: (cardId: string, oculto: boolean) => void;
  revisarAgora: () => void;
  enviandoImagem: string;
  escolherImagem: (alvo: string) => void;
  removerImagem: (alvo: string) => void;
  colarImagem: (event: ClipboardEvent<HTMLDivElement>, alvo: string) => void;
  evolucao: EvolucaoView | null;
  t?: Translator;
}

export function DashboardTemas(props: DashboardTemasProps): ReactElement {
  const { h, primitives } = getRuntime();
  const {
    temas, temasFiltrados, showAllThemes, setShowAllThemes, causasGerais,
    diagnostico, piorMateria, materiasDisponiveis, cartoesPorTema, ocultos,
    progress, current, today, statusFiltro, setStatusFiltro, materiaFiltro,
    setMateriaFiltro, busca, setBusca, filtrosAtivos, limparFiltros,
    editingTheme, setEditingTheme, themeDraft, setThemeDraft, saveThemeName,
    detalheTema, setDetalheTema, mesclando, setMesclando, destinoMescla,
    setDestinoMescla, salvarMescla, treinarTema, mostrarArquivados, setMostrarArquivados,
    editandoCartao, editDraft, setEditDraft, setEditandoCartao, salvarEdicao,
    abrirEdicao, arquivarCartao, revisarAgora, enviandoImagem, escolherImagem,
    removerImagem, colarImagem, evolucao,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;

  const atencao = temas.filter((item) => item.level <= 1 && item.misses > 0).length;
  const piorPercent = piorMateria && piorMateria.taxa !== null ? Math.round(piorMateria.taxa * 100) : null;
  const resumoTemas = (temas.length === 0
    ? t('themesSummaryEmpty')
    : (atencao === 0 ? t('themesSummaryNoAttention') : t('themesSummaryAttention', { count: atencao })))
    + (piorMateria && piorPercent !== null ? t('worstMateriaSuffix', {
      materia: piorMateria.materia,
      percent: piorPercent,
    }) : '');
  const temasVisiveis = showAllThemes ? temasFiltrados : temasFiltrados.slice(0, 8);
  const motivosGerais = listaCausas(causasGerais, t);

  const blocoDiagnostico = diagnostico.length > 0
    ? h('div', { style: { marginTop: '8px' } },
        h('div', { style: { ...estilos.muted, fontWeight: 600, marginBottom: '4px' } }, t('diagnosisTitle')),
        diagnostico.map((row) => h(primitives.Button, {
          key: row.materia,
          variant: 'ghost',
          onClick: () => setMateriaFiltro(row.materia),
          title: t('diagnosisFilterTitle', { materia: row.materia }),
          style: {
            display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
            height: 'auto', padding: '4px 0', justifyContent: 'flex-start',
            textAlign: 'left', color: TEXTO,
          },
        },
          h('span', { style: { fontSize: '12px', minWidth: '82px', fontWeight: 600 } }, row.materia),
          h('span', {
            style: {
              flex: 1, height: '6px', borderRadius: '3px', background: FUNDO_SUAVE,
              overflow: 'hidden', display: 'inline-block', minWidth: '60px',
            },
          }, row.taxa === null ? null : h('span', {
            style: {
              display: 'block',
              width: Math.max(2, Math.round(row.taxa * 100)) + '%',
              height: '100%',
              background: row.taxa < 0.5 ? VERMELHO : row.taxa < 0.75 ? AMBAR : VERDE,
            },
          })),
          h('span', { style: { ...estilos.muted, minWidth: '64px', textAlign: 'right' } },
            row.taxa === null ? t('noData') : Math.round(row.taxa * 100) + '%'),
          h('span', { style: { ...estilos.muted, minWidth: '54px', textAlign: 'right' } },
            contar(t, row.erros, 'missOne', 'missMany')))))
    : null;

  const barraFiltros = h('div', { style: { marginTop: '8px' } },
    h('div', { style: { ...estilos.linha, gap: '6px' } },
      pilula(t('filterAll'), statusFiltro === 'todos', () => setStatusFiltro('todos'), 'todos'),
      pilula(t('filterAttention'), statusFiltro === 'atencao', () => setStatusFiltro('atencao'), 'atencao'),
      pilula(t('filterDueToday'), statusFiltro === 'hoje', () => setStatusFiltro('hoje'), 'hoje'),
      pilula(t('filterMastered'), statusFiltro === 'dominados', () => setStatusFiltro('dominados'), 'dominados'),
      pilula(t('filterEmpacotados'), statusFiltro === 'empacotados', () => setStatusFiltro('empacotados'), 'empacotados')),
    materiasDisponiveis.length > 0
      ? h('div', { style: { ...estilos.linha, gap: '6px', marginTop: '6px' } },
          pilula(t('filterAllSubjects'), materiaFiltro === '', () => setMateriaFiltro(''), 'materia-todas'),
          materiasDisponiveis.map(([materia, quantidade]) => pilula(
            materia + ' (' + quantidade + ')',
            materiaFiltro === materia,
            () => setMateriaFiltro(materia),
            'materia-' + materia,
          )))
      : null,
    h('div', { style: { ...estilos.linha, marginTop: '6px', alignItems: 'center' } },
      h('div', { style: { flex: '1 1 240px', minWidth: 180 } },
        h(primitives.Input, {
          className: 'fc-input',
          value: busca,
          placeholder: t('searchPlaceholder'),
          'aria-label': t('searchAria'),
          onChange: (e: ChangeEvent<HTMLInputElement>) => setBusca(e.target.value),
        })),
      busca !== '' ? botaoClaro(t('btnClearSearch'), () => setBusca('')) : null),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('themesCount', { shown: temasFiltrados.length, total: temas.length })
      + (filtrosAtivos ? t('activeFiltersSuffix') : '')));

  return h('details', { style: { marginTop: '14px' } },
    h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
      t('themesDetails', { count: temas.length, summary: resumoTemas })),
    motivosGerais
      ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
          t('causesSummary', { list: motivosGerais }))
      : null,
    temas.length === 0
      ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
          t('themesEmpty'))
      : h('div', {},
          blocoDiagnostico,
          barraFiltros,
          temasFiltrados.length === 0
            ? h('div', { style: { ...estilos.muted, marginTop: '8px' } },
                t('noFilteredThemes') + ' ',
                botaoClaro(t('btnClearFilters'), limparFiltros))
            : h('div', { style: { marginTop: '4px' } },
                temasVisiveis.map((item) => h(TemaLinha, {
                  key: item.key,
                  item,
                  temas,
                  editingTheme,
                  themeDraft,
                  setEditingTheme,
                  setThemeDraft,
                  saveThemeName,
                  detalheTema,
                  setDetalheTema,
                  mesclando,
                  setMesclando,
                  destinoMescla,
                  setDestinoMescla,
                  salvarMescla,
                  treinarTema,
                  mostrarArquivados,
                  setMostrarArquivados,
                  cartoesPorTema,
                  ocultos,
                  progress,
                  current,
                  today,
                  editandoCartao,
                  editDraft,
                  setEditDraft,
                  setEditandoCartao,
                  salvarEdicao,
                  abrirEdicao,
                  arquivarCartao,
                  revisarAgora,
                  enviandoImagem,
                  escolherImagem,
                  removerImagem,
                  colarImagem,
                  evolucao,
                  t,
                })),
                temasFiltrados.length > 8
                  ? h('div', { style: { marginTop: '8px' } },
                      botaoClaro(showAllThemes ? t('btnShowLessThemes') : t('btnShowAllThemes', { count: temasFiltrados.length }),
                        () => setShowAllThemes(!showAllThemes)))
                  : null)));
}
