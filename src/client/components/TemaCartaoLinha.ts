import type { ClipboardEvent, Dispatch, ReactElement, SetStateAction } from 'react';
import { LEECH_AT, normalizeRecord } from '../../shared/logic.ts';
import { isHidden } from '../../shared/overrides.ts';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, BORDA, estilos, MUTED, TEXTO } from '../styles.ts';
import type { CardEditDraft, Flashcard, HiddenMap, ProgressRecord } from '../types.ts';
import { fmtDate } from '../lib/format.ts';
import { area, botao, botaoClaro, campo, campoImagem } from './ui.ts';

export interface TemaCartaoLinhaProps {
  card: Flashcard;
  progress: Record<string, ProgressRecord>;
  ocultos: HiddenMap;
  current: Flashcard | null;
  today: string;
  editandoCartao: string;
  editDraft: CardEditDraft | null;
  setEditDraft: Dispatch<SetStateAction<CardEditDraft | null>>;
  salvarEdicao: (cardId: string) => void;
  abrirEdicao: (card: Flashcard) => void;
  arquivarCartao: (cardId: string, oculto: boolean) => void;
  revisarAgora: () => void;
  enviandoImagem: string;
  escolherImagem: (alvo: string) => void;
  removerImagem: (alvo: string) => void;
  colarImagem: (event: ClipboardEvent<HTMLDivElement>, alvo: string) => void;
  setEditandoCartao: (cardId: string) => void;
  t?: Translator;
}

export function TemaCartaoLinha(props: TemaCartaoLinhaProps): ReactElement {
  const { h } = getRuntime();
  const {
    card, progress, ocultos, current, today,
    editandoCartao, editDraft, setEditDraft, salvarEdicao, abrirEdicao,
    arquivarCartao, revisarAgora, enviandoImagem, escolherImagem,
    removerImagem, colarImagem, setEditandoCartao,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const rec = normalizeRecord(progress[card.id]);
  const oculto = isHidden(ocultos, card.id);
  const naFila = current !== null && current.id === card.id;
  const resumo = card.pergunta.length > 140 ? card.pergunta.slice(0, 140) + '…' : card.pergunta;
  const editando = editandoCartao === card.id && editDraft;
  return h('div', { style: { padding: '8px 0', borderTop: BORDA } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '10px', alignItems: 'baseline', flexWrap: 'wrap' } },
      h('div', { style: { fontSize: '12px', fontWeight: 600, color: oculto ? MUTED : TEXTO } },
        card.numero + (oculto ? t('cardArchivedSuffix') : '') + (naFila ? t('cardInQueueSuffix') : '')),
      h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
        botaoClaro(t('btnEdit'), () => abrirEdicao(card)),
        oculto
          ? botaoClaro(t('btnRestore'), () => arquivarCartao(card.id, false))
          : botaoClaro(t('btnArchive'), () => arquivarCartao(card.id, true)),
        oculto ? null : botaoClaro(t('btnReviewNow'), revisarAgora))),
    h('div', { style: { ...estilos.muted, marginTop: '3px' } }, resumo),
    h('div', { style: { ...estilos.muted, marginTop: '2px' } },
      (rec.nextDue ? t('nextReview', { date: fmtDate(rec.nextDue, today) }) : t('noReview'))
      + ' · ' + contar(t, rec.hits, 'hitOne', 'hitMany')
      + ' · ' + contar(t, rec.misses, 'missOne', 'missMany')
      + (rec.streak >= LEECH_AT ? t('streakSuffix', { count: rec.streak }) : '')),
    editando
      ? h('div', { style: { marginTop: '8px' }, onPaste: (e: ClipboardEvent<HTMLDivElement>) => colarImagem(e, 'edicao') },
          area(t('formLabelStatement'), editDraft.pergunta, (v) => setEditDraft({ ...editDraft, pergunta: v }), t('formPlaceholderStatement'), 6),
          area(t('formLabelResolution'), editDraft.resposta, (v) => setEditDraft({ ...editDraft, resposta: v }), t('formPlaceholderResolution')),
          campo(t('formLabelHint'), editDraft.dica, (v) => setEditDraft({ ...editDraft, dica: v }), t('formPlaceholderHint'), 400),
          campo(t('formLabelHint2'), editDraft.dica2, (v) => setEditDraft({ ...editDraft, dica2: v }), t('formPlaceholderHint2'), 400),
          campoImagem(editDraft.imagem, enviandoImagem === 'edicao', () => escolherImagem('edicao'), () => removerImagem('edicao'), t),
          h('div', { style: estilos.linha },
            botao(t('btnSaveEdit'), AZUL, () => salvarEdicao(card.id)),
            botaoClaro(t('btnCancel'), () => { setEditandoCartao(''); setEditDraft(null); })))
      : null);
}
