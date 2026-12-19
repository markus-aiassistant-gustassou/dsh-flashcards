import type { ChangeEvent, ClipboardEvent, Dispatch, ReactElement, SetStateAction } from 'react';
import type { ThemeRankingRow } from '../../shared/logic.ts';
import { isHidden } from '../../shared/overrides.ts';
import { THEME_MAX, THEME_MAX_LEN } from '../../shared/themes.ts';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos } from '../styles.ts';
import type { CardEditDraft, EvolucaoView, Flashcard, HiddenMap, ProgressRecord } from '../types.ts';
import { listaCausas } from '../lib/format.ts';
import { SearchableSelect } from '../searchable.ts';
import { TemaCartaoLinha } from './TemaCartaoLinha.ts';
import { botao, botaoClaro } from './ui.ts';

export interface TemaLinhaProps {
  item: ThemeRankingRow;
  temas: readonly ThemeRankingRow[];
  editingTheme: string;
  themeDraft: string;
  setEditingTheme: (key: string) => void;
  setThemeDraft: (value: string) => void;
  saveThemeName: (key: string) => void;
  detalheTema: string;
  setDetalheTema: (key: string) => void;
  mesclando: string;
  setMesclando: (key: string) => void;
  destinoMescla: string;
  setDestinoMescla: (value: string) => void;
  salvarMescla: (fromKey: string, fromLabel: string) => void;
  treinarTema: (key: string, label: string) => void;
  mostrarArquivados: boolean;
  setMostrarArquivados: (value: boolean) => void;
  cartoesPorTema: Map<string, Flashcard[]>;
  ocultos: HiddenMap;
  progress: Record<string, ProgressRecord>;
  current: Flashcard | null;
  today: string;
  editandoCartao: string;
  editDraft: CardEditDraft | null;
  setEditDraft: Dispatch<SetStateAction<CardEditDraft | null>>;
  setEditandoCartao: (cardId: string) => void;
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

export function TemaLinha(props: TemaLinhaProps): ReactElement {
  const { h, primitives } = getRuntime();
  const {
    item, temas, editingTheme, themeDraft, setEditingTheme, setThemeDraft, saveThemeName,
    detalheTema, setDetalheTema, mesclando, setMesclando, destinoMescla, setDestinoMescla,
    salvarMescla, treinarTema, mostrarArquivados, setMostrarArquivados, cartoesPorTema, ocultos,
    progress, current, today, editandoCartao, editDraft, setEditDraft, setEditandoCartao,
    salvarEdicao, abrirEdicao, arquivarCartao, revisarAgora, enviandoImagem,
    escolherImagem, removerImagem, colarImagem, evolucao,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const editando = editingTheme === item.key;
  const motivos = listaCausas(item.causas, t);
  const doTema = cartoesPorTema.get(item.key) || [];
  const arquivados = doTema.filter((card) => isHidden(ocultos, card.id));
  const visiveis = doTema.filter((card) => !isHidden(ocultos, card.id));
  const detalhando = detalheTema === item.key;
  const mesclandoAqui = mesclando === item.key;
  const semanaPassada = evolucao && evolucao.porTemaSemanaPassada
    ? evolucao.porTemaSemanaPassada[item.key]
    : undefined;

  const barra = (nivel: number): ReactElement => h('span', {
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': THEME_MAX,
    'aria-valuenow': nivel,
    'aria-label': t('levelAria', { level: nivel, max: THEME_MAX }),
    style: estilos.barra,
  }, [0, 1, 2, 3, 4].map((indice) => h('span', {
    key: indice,
    'aria-hidden': true,
    style: indice < nivel ? estilos.celulaCheia : estilos.celulaVazia,
  })));

  const seloDoTema = (): ReactElement | null => {
    if (item.level === THEME_MAX) {
      return h(primitives.Tag, { tone: 'success' }, t('sealMastered'));
    }
    if (item.level === 0 && item.misses > 0) {
      return h(primitives.Tag, { tone: 'warning' }, t('sealAttention'));
    }
    if (item.cards === 0) return h(primitives.Tag, { tone: 'neutral' }, t('sealNoCard'));
    return null;
  };

  return h('div', { style: estilos.temaLinha },
    editando
      ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
          h('div', { style: { flex: '1 1 260px' } },
            h(primitives.Input, {
              className: 'fc-input',
              value: themeDraft,
              maxLength: THEME_MAX_LEN,
              'aria-label': t('ariaNewThemeName'),
              onChange: (e: ChangeEvent<HTMLInputElement>) => setThemeDraft(e.target.value),
            })),
          botao(t('btnSaveThemeName'), AZUL, () => saveThemeName(item.key)),
          botaoClaro(t('btnCancel'), () => { setEditingTheme(''); setThemeDraft(''); }))
      : h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
          h('div', { style: { fontSize: '13px', fontWeight: 600 } }, item.label),
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
            h(primitives.Button, {
              variant: 'ghost',
              size: 'sm',
              onClick: () => setDetalheTema(detalhando ? '' : item.key),
              'aria-expanded': detalhando,
            }, detalhando ? t('btnCloseCards') : t('btnCardsCount', { count: doTema.length })),
            h(primitives.Button, {
              variant: 'ghost',
              size: 'sm',
              onClick: () => { setEditingTheme(item.key); setThemeDraft(item.label); },
            }, t('btnEditThemeName')),
            h(primitives.Button, {
              variant: 'ghost',
              size: 'sm',
              onClick: () => { setMesclando(mesclandoAqui ? '' : item.key); setDestinoMescla(''); },
            }, t('btnMerge')),
            visiveis.length > 0
              ? h(primitives.Button, {
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => treinarTema(item.key, item.label),
                }, t('btnTrainTheme'))
              : null,
            seloDoTema())),
    mesclandoAqui
      ? h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '6px' } },
          h('div', { style: { flex: '1 1 220px', minWidth: 200 } }, h(SearchableSelect, {
            label: t('mergeInto'),
            value: destinoMescla,
            options: temas.filter((row) => row.key !== item.key)
              .map((row) => ({ value: row.key, label: row.label })),
            onChange: (value) => setDestinoMescla(String(value)),
            placeholder: t('chooseTheme'),
            searchLabel: t('searchOptions'),
            emptyMessage: t('noMatches'),
            clearLabel: t('clearSearch'),
          })),
          botao(t('btnMergeAction'), AZUL, () => salvarMescla(item.key, item.label)),
          botaoClaro(t('btnCancel'), () => { setMesclando(''); setDestinoMescla(''); }))
      : null,
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px', flexWrap: 'wrap' } },
      barra(item.level),
      h('span', { style: estilos.muted }, t('levelOf', { level: item.level, max: THEME_MAX })),
      h('span', { style: estilos.muted }, contar(t, item.hits, 'hitOne', 'hitMany')),
      h('span', { style: estilos.muted }, contar(t, item.misses, 'missOne', 'missMany')),
      h('span', { style: estilos.muted }, contar(t, item.cards, 'cardOne', 'cardMany')),
      item.due > 0 ? h('span', { style: { ...estilos.muted, color: AZUL } }, t('dueToday', { count: item.due })) : null),
    motivos ? h('div', { style: { ...estilos.muted, marginTop: '3px' } }, t('motivos', { list: motivos })) : null,
    semanaPassada
      ? h('div', { style: { ...estilos.muted, marginTop: '3px' } },
          t('lastWeekLine', {
            hits: semanaPassada.h,
            misses: semanaPassada.m,
          }))
      : null,
    detalhando
      ? h('div', { style: { marginTop: '6px', paddingLeft: '2px' } },
          doTema.length === 0
            ? h('div', { style: estilos.muted }, t('themeEmpty'))
            : h('div', {},
                h('div', { style: { ...estilos.muted, marginTop: '4px' } },
                  contar(t, visiveis.length, 'activeOne', 'activeMany')
                  + (arquivados.length > 0 ? ' · ' + contar(t, arquivados.length, 'archivedOne', 'archivedMany') : '')),
                (mostrarArquivados ? doTema : visiveis).map((card) => h(TemaCartaoLinha, {
                  key: card.id,
                  card,
                  progress,
                  ocultos,
                  current,
                  today,
                  editandoCartao,
                  editDraft,
                  setEditDraft,
                  salvarEdicao,
                  abrirEdicao,
                  arquivarCartao,
                  revisarAgora,
                  enviandoImagem,
                  escolherImagem,
                  removerImagem,
                  colarImagem,
                  setEditandoCartao,
                  t,
                })),
                arquivados.length > 0
                  ? h('div', { style: { marginTop: '6px' } },
                      botaoClaro(mostrarArquivados ? t('btnHideArchived') : t('btnShowArchived', { count: arquivados.length }),
                        () => setMostrarArquivados(!mostrarArquivados)))
                  : null))
      : null);
}
