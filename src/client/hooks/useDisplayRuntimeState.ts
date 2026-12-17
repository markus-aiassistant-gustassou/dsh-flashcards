import type { Dispatch, SetStateAction } from 'react';
import { DEFAULT_TIME_ZONE, todayISO } from '../../shared/logic.ts';
import { getRuntime } from '../runtime.ts';
import type { KatexEngine } from '../lib/math.ts';

export interface DisplayRuntimeState {
  today: string;
  setToday: Dispatch<SetStateAction<string>>;
  katex: KatexEngine | null;
  setKatex: Dispatch<SetStateAction<KatexEngine | null>>;
  enviandoImagem: string;
  setEnviandoImagem: Dispatch<SetStateAction<string>>;
  alvoImagem: string;
  setAlvoImagem: Dispatch<SetStateAction<string>>;
}

export function useDisplayRuntimeState(): DisplayRuntimeState {
  const { React } = getRuntime();
  const [today, setToday] = React.useState(() => todayISO(DEFAULT_TIME_ZONE));
  const [katex, setKatex] = React.useState<KatexEngine | null>(null);
  const [enviandoImagem, setEnviandoImagem] = React.useState('');
  const [alvoImagem, setAlvoImagem] = React.useState('');
  return { today, setToday, katex, setKatex, enviandoImagem, setEnviandoImagem, alvoImagem, setAlvoImagem };
}
