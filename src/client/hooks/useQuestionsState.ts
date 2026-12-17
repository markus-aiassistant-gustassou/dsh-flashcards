import type { Dispatch, SetStateAction } from 'react';
import { getRuntime } from '../runtime.ts';
import type { MergeConfirm } from '../types.ts';

export interface QuestionsPanelState {
  lacunasVisiveis: boolean;
  setLacunasVisiveis: Dispatch<SetStateAction<boolean>>;
  examDate: string;
  setExamDate: Dispatch<SetStateAction<string>>;
  focoFuturo: string;
  setFocoFuturo: Dispatch<SetStateAction<string>>;
  mostrarTodasFuturas: boolean;
  setMostrarTodasFuturas: Dispatch<SetStateAction<boolean>>;
  confirmRemove: string;
  setConfirmRemove: Dispatch<SetStateAction<string>>;
  mergeConfirm: MergeConfirm | null;
  setMergeConfirm: Dispatch<SetStateAction<MergeConfirm | null>>;
}

export function useQuestionsState(): QuestionsPanelState {
  const { React } = getRuntime();
  const [lacunasVisiveis, setLacunasVisiveis] = React.useState(false);
  const [examDate, setExamDate] = React.useState('');
  const [focoFuturo, setFocoFuturo] = React.useState('');
  const [mostrarTodasFuturas, setMostrarTodasFuturas] = React.useState(false);
  const [confirmRemove, setConfirmRemove] = React.useState('');
  const [mergeConfirm, setMergeConfirm] = React.useState<MergeConfirm | null>(null);
  return {
    lacunasVisiveis, setLacunasVisiveis, examDate, setExamDate, focoFuturo, setFocoFuturo,
    mostrarTodasFuturas, setMostrarTodasFuturas, confirmRemove, setConfirmRemove,
    mergeConfirm, setMergeConfirm,
  };
}
