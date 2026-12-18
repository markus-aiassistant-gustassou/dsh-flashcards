import type { Dispatch, SetStateAction } from 'react';
import { getRuntime } from '../runtime.ts';
import type { CardDraft, PanelState } from '../types.ts';
import { loadState } from '../lib/state.ts';

export interface PainelBaseState {
  state: PanelState;
  setState: Dispatch<SetStateAction<PanelState>>;
  revealed: boolean;
  setRevealed: Dispatch<SetStateAction<boolean>>;
  hint: number;
  setHint: Dispatch<SetStateAction<number>>;
  showAllThemes: boolean;
  setShowAllThemes: Dispatch<SetStateAction<boolean>>;
  editingTheme: string;
  setEditingTheme: Dispatch<SetStateAction<string>>;
  themeDraft: string;
  setThemeDraft: Dispatch<SetStateAction<string>>;
  showForm: boolean;
  setShowForm: Dispatch<SetStateAction<boolean>>;
  notice: string;
  setNotice: Dispatch<SetStateAction<string>>;
  draft: CardDraft;
  setDraft: Dispatch<SetStateAction<CardDraft>>;
}

export function usePainelBase(): PainelBaseState {
  const { React } = getRuntime();
  const [state, setState] = React.useState<PanelState>(loadState);
  const [revealed, setRevealed] = React.useState(false);
  const [hint, setHint] = React.useState(0);
  const [showAllThemes, setShowAllThemes] = React.useState(false);
  const [editingTheme, setEditingTheme] = React.useState('');
  const [themeDraft, setThemeDraft] = React.useState('');
  const [showForm, setShowForm] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [draft, setDraft] = React.useState<CardDraft>({
    materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '',
    alternativas: ['', ''], correta: 0, imagem: null,
  });
  return {
    state, setState, revealed, setRevealed, hint, setHint, showAllThemes, setShowAllThemes,
    editingTheme, setEditingTheme, themeDraft, setThemeDraft, showForm, setShowForm,
    notice, setNotice, draft, setDraft,
  };
}
