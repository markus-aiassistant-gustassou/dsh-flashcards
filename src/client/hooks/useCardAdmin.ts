import type { ChangeEvent, ClipboardEvent } from 'react';
import { config } from '../../shared/config.ts';
import { normalizarAlternativas } from '../../shared/card-alternativas.ts';
import { normalizeTag, defaultTag, applyThemeResult } from '../../shared/themes.ts';
import { setHidden, normalizeEdits, normalizeImage } from '../../shared/overrides.ts';
import { defaultT, type Translator } from '../i18n.ts';
import type { Flashcard, PanelState } from '../types.ts';
import { cardDica, cardDica2 } from '../lib/card-utils.ts';
import { newId, nextNumero } from '../lib/format.ts';
import { comprimirImagem, enviarImagem } from '../lib/image.ts';
import type { PanelRefs } from './usePanelRefs.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { RevisaoUiState } from './useRevisaoUiState.ts';
import type { DisplayRuntimeState } from './useDisplayRuntimeState.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';
import type { HostSettingsState } from './useHostSettingsState.ts';

export interface UseCardAdminOptions {
  base: PainelBaseState;
  host: HostSettingsState;
  ui: RevisaoUiState;
  display: DisplayRuntimeState;
  questions: QuestionsPanelState;
  refs: PanelRefs;
  commit: (next: PanelState) => void;
  t?: Translator;
}

export interface CardAdminActions {
  abrirEdicao: (card: Flashcard) => void;
  salvarEdicao: (cardId: string) => void;
  escolherImagem: (alvo: string) => void;
  aoEscolherArquivo: (event: ChangeEvent<HTMLInputElement>) => void;
  removerImagem: (alvo: string) => void;
  colarImagem: (event: ClipboardEvent<HTMLDivElement>, alvo: string) => void;
  arquivarCartao: (cardId: string, oculto: boolean) => void;
  revisarAgora: () => void;
  startSmallCard: (card: Flashcard) => void;
  addCard: () => void;
  confirmarRemoveCard: () => void;
  pedirRemoveCard: (id: string) => void;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return typeof error === 'object' && error !== null && 'message' in error
    && typeof (error as { message?: unknown }).message === 'string'
    ? String((error as { message: unknown }).message)
    : '';
}

export function useCardAdmin(options: UseCardAdminOptions): CardAdminActions {
  const { base, host, ui, display, questions, refs, commit } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const { setNotice, setShowForm, draft, setDraft } = base;
  const { setExtraToday } = host;
  const {
    setEditandoCartao, editDraft, setEditDraft,
  } = ui;
  const { setEnviandoImagem, alvoImagem, setAlvoImagem } = display;
  const { confirmRemove, setConfirmRemove } = questions;
  const { stateRef, imagemRef } = refs;
  const EDIT_LIMITS = {
    pergunta: config.edits.question,
    resposta: config.edits.answer,
    dica: config.edits.hint,
    dica2: config.edits.hint2,
  };
  const EXTRA_STEP = config.daily.extraStep;

  const abrirEdicao = (card: Flashcard): void => {
    if (!card) return;
    setEditandoCartao(card.id);
    setEditDraft({
      pergunta: card.pergunta || '',
      resposta: card.resposta || '',
      dica: cardDica(card),
      dica2: cardDica2(card),
      imagem: normalizeImage(card.imagem),
    });
  };

  const salvarEdicao = (cardId: string): void => {
    if (!editDraft) return;
    const pergunta = editDraft.pergunta.trim();
    const resposta = editDraft.resposta.trim();
    if (pergunta === '' || resposta === '') {
      setNotice(t('noticeEditRequired'));
      return;
    }
    const state = stateRef.current;
    const edits = { ...normalizeEdits(state.edits) };
    edits[cardId] = {
      pergunta: pergunta.slice(0, EDIT_LIMITS.pergunta),
      resposta: resposta.slice(0, EDIT_LIMITS.resposta),
      dica: editDraft.dica.trim().slice(0, EDIT_LIMITS.dica),
      dica2: editDraft.dica2.trim().slice(0, EDIT_LIMITS.dica2),
      imagem: editDraft.imagem || null,
      at: new Date().toISOString(),
    };
    commit({ ...state, edits });
    setEditandoCartao('');
    setEditDraft(null);
    setNotice(t('noticeEditSaved'));
  };

  const escolherImagem = (alvo: string): void => {
    setAlvoImagem(alvo);
    if (imagemRef.current) imagemRef.current.click();
  };

  const anexarImagem = (file: File | null, alvo: string): void => {
    if (!file) return;
    const onde = alvo || alvoImagem;
    setEnviandoImagem(onde === 'edicao' ? 'edicao' : 'nova');
    comprimirImagem(file, t)
      .then((dados) => enviarImagem(dados, t))
      .then((imagem) => {
        if (onde === 'edicao') setEditDraft((atual) => (atual ? { ...atual, imagem } : atual));
        else setDraft((atual) => ({ ...atual, imagem }));
        setNotice(t('noticeImageAttached'));
      })
      .catch((error: unknown) => setNotice(t('noticeImageAttachError', {
        message: errorMessage(error) || t('noticeUnknownError'),
      })))
      .finally(() => setEnviandoImagem(''));
  };

  const aoEscolherArquivo = (event: ChangeEvent<HTMLInputElement>): void => {
    const arquivo = event.target.files && event.target.files[0] ? event.target.files[0] : null;
    event.target.value = '';
    if (arquivo) anexarImagem(arquivo, alvoImagem);
  };

  const removerImagem = (alvo: string): void => {
    if (alvo === 'edicao') setEditDraft((atual) => (atual ? { ...atual, imagem: null } : atual));
    else setDraft((atual) => ({ ...atual, imagem: null }));
  };

  const colarImagem = (event: ClipboardEvent<HTMLDivElement>, alvo: string): void => {
    const itens = event && event.clipboardData && event.clipboardData.items
      ? [...event.clipboardData.items]
      : [];
    const item = itens.find((candidato) => candidato.kind === 'file' && /^image\//.test(candidato.type));
    if (!item) return;
    const arquivo = item.getAsFile();
    if (!arquivo) return;
    event.preventDefault();
    anexarImagem(arquivo, alvo);
  };

  const arquivarCartao = (cardId: string, oculto: boolean): void => {
    const state = stateRef.current;
    commit({ ...state, ocultos: setHidden(state.ocultos, cardId, oculto, new Date().toISOString()) });
    setNotice(oculto ? t('noticeCardArchived') : t('noticeCardRestored'));
  };

  const revisarAgora = (): void => {
    setExtraToday((atual) => atual + EXTRA_STEP);
    setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
  };

  const startSmallCard = (card: Flashcard): void => {
    if (!card) return;
    const tag = card.tag || defaultTag(card.materia, card.tema);
    setDraft({
      materia: card.materia, tema: card.tema, tag, pergunta: '', resposta: '', dica: '', dica2: '',
      alternativas: ['', ''], correta: 0, imagem: null,
    });
    setShowForm(true);
    setNotice(t('noticeSmallCard'));
  };

  const addCard = (): void => {
    const pergunta = draft.pergunta.trim();
    const resposta = draft.resposta.trim();
    if (!pergunta || !resposta) {
      setNotice(t('noticeAddRequired'));
      return;
    }
    const alternativas = draft.alternativas.map((valor) => valor.trim());
    while (alternativas.length > config.simulado.minAlternatives && alternativas[alternativas.length - 1] === '') {
      alternativas.pop();
    }
    const lidas = normalizarAlternativas(alternativas, draft.correta);
    if (!lidas) {
      setNotice(t('noticeAlternativesRequired'));
      return;
    }
    const state = stateRef.current;
    const materia = draft.materia.trim() || 'Geral';
    const tema = draft.tema.trim() || 'Sem tema';
    const at = new Date().toISOString();
    const tag = normalizeTag(draft.tag) || defaultTag(materia, tema);
    const card: Flashcard = {
      id: newId(),
      numero: nextNumero(state.cards, 'Extra'),
      materia,
      tema,
      tag,
      pergunta,
      resposta,
      dica: draft.dica.trim(),
      dica2: draft.dica2.trim(),
      alternativas: lidas.alternativas,
      correta: lidas.correta,
      imagem: draft.imagem || null,
      tipo: 'outro',
      referencia: '',
      origem: 'manual',
      at,
    };
    commit({
      ...state,
      cards: state.cards.concat(card),
      themes: applyThemeResult(state.themes, { tag, acertos: 0, erros: 0, at }),
    });
    setDraft({
      materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '',
      alternativas: ['', ''], correta: 0, imagem: null,
    });
    setShowForm(false);
    setNotice(t('noticeCardAdded'));
  };

  const confirmarRemoveCard = (): void => {
    const id = confirmRemove;
    setConfirmRemove('');
    if (!id) return;
    const state = stateRef.current;
    const progress = { ...state.progress };
    delete progress[id];
    commit({
      ...state,
      cards: state.cards.filter((card) => card.id !== id),
      deleted: (state.deleted || []).concat({ id, at: new Date().toISOString() }),
      progress,
      last: state.last && state.last.cardId === id ? null : state.last,
    });
    setNotice(t('noticeCardRemoved'));
  };

  const pedirRemoveCard = (id: string): void => {
    setConfirmRemove(id);
  };

  return {
    abrirEdicao, salvarEdicao, escolherImagem, aoEscolherArquivo, removerImagem,
    colarImagem, arquivarCartao, revisarAgora, startSmallCard, addCard,
    confirmarRemoveCard, pedirRemoveCard,
  };
}
