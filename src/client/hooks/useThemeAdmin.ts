import { defaultT, type Translator } from '../i18n.ts';
import type { PanelState } from '../types.ts';
import { mergeThemesInState, renameThemeInState } from '../lib/state-ops.ts';
import type { PanelRefs } from './usePanelRefs.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { RevisaoUiState } from './useRevisaoUiState.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';

export interface UseThemeAdminOptions {
  base: PainelBaseState;
  ui: RevisaoUiState;
  questions: QuestionsPanelState;
  refs: PanelRefs;
  temas: readonly { key: string; label: string }[];
  commit: (next: PanelState) => void;
  t?: Translator;
}

export interface ThemeAdminActions {
  saveThemeName: (key: string) => void;
  salvarMescla: (fromKey: string, fromLabel: string) => void;
  confirmarMescla: () => void;
}

export function useThemeAdmin(options: UseThemeAdminOptions): ThemeAdminActions {
  const { base, ui, questions, refs, temas, commit } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const { setNotice, setEditingTheme, themeDraft, setThemeDraft } = base;
  const {
    setMesclando, setDestinoMescla, destinoMescla, detalheTema, setDetalheTema,
  } = ui;
  const { mergeConfirm, setMergeConfirm } = questions;
  const { stateRef } = refs;

  const saveThemeName = (key: string): void => {
    try {
      const next = renameThemeInState(stateRef.current, key, themeDraft, new Date().toISOString());
      commit(next);
      setEditingTheme('');
      setThemeDraft('');
      setNotice(t('noticeThemeRenamed'));
    } catch (error) {
      const mensagem = error instanceof Error && /ja existe/.test(error.message)
        ? t('noticeThemeExists')
        : (error instanceof Error && /informe a tag/.test(error.message)
          ? t('noticeThemeEmpty')
          : t('noticeThemeRenameError'));
      setNotice(mensagem);
    }
  };

  const salvarMescla = (fromKey: string, fromLabel: string): void => {
    if (destinoMescla === '') {
      setNotice(t('noticeMergeNoTarget'));
      return;
    }
    const destino = temas.find((row) => row.key === destinoMescla);
    const alvo = destino ? destino.label : t('chooseTheme');
    setMergeConfirm({ fromKey, fromLabel, intoKey: destinoMescla, intoLabel: alvo });
  };

  const confirmarMescla = (): void => {
    if (!mergeConfirm) return;
    const { fromKey, intoKey } = mergeConfirm;
    setMergeConfirm(null);
    try {
      const next = mergeThemesInState(stateRef.current, fromKey, intoKey, new Date().toISOString());
      commit(next);
      setMesclando('');
      setDestinoMescla('');
      if (detalheTema === fromKey) setDetalheTema('');
      setNotice(t('noticeMerged'));
    } catch (error) {
      setNotice(error instanceof Error && /diferente/.test(error.message)
        ? t('noticeMergeSame')
        : t('noticeMergeError'));
    }
  };

  return { saveThemeName, salvarMescla, confirmarMescla };
}
