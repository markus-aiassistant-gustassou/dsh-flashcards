import type { Dispatch, SetStateAction } from 'react';
import { getRuntime } from '../runtime.ts';
import type {
  CardEditDraft, ResultadoRevisao, ThemeStatusFilter,
} from '../types.ts';

export interface RevisaoUiState {
  resultado: ResultadoRevisao | null;
  setResultado: Dispatch<SetStateAction<ResultadoRevisao | null>>;
  enviando: string;
  setEnviando: Dispatch<SetStateAction<string>>;
  busca: string;
  setBusca: Dispatch<SetStateAction<string>>;
  statusFiltro: ThemeStatusFilter;
  setStatusFiltro: Dispatch<SetStateAction<ThemeStatusFilter>>;
  materiaFiltro: string;
  setMateriaFiltro: Dispatch<SetStateAction<string>>;
  mesclando: string;
  setMesclando: Dispatch<SetStateAction<string>>;
  destinoMescla: string;
  setDestinoMescla: Dispatch<SetStateAction<string>>;
  detalheTema: string;
  setDetalheTema: Dispatch<SetStateAction<string>>;
  mostrarArquivados: boolean;
  setMostrarArquivados: Dispatch<SetStateAction<boolean>>;
  editandoCartao: string;
  setEditandoCartao: Dispatch<SetStateAction<string>>;
  editDraft: CardEditDraft | null;
  setEditDraft: Dispatch<SetStateAction<CardEditDraft | null>>;
}

export function useRevisaoUiState(): RevisaoUiState {
  const { React } = getRuntime();
  const [resultado, setResultado] = React.useState<ResultadoRevisao | null>(null);
  const [enviando, setEnviando] = React.useState('');
  const [busca, setBusca] = React.useState('');
  const [statusFiltro, setStatusFiltro] = React.useState<ThemeStatusFilter>('todos');
  const [materiaFiltro, setMateriaFiltro] = React.useState('');
  const [mesclando, setMesclando] = React.useState('');
  const [destinoMescla, setDestinoMescla] = React.useState('');
  const [detalheTema, setDetalheTema] = React.useState('');
  const [mostrarArquivados, setMostrarArquivados] = React.useState(false);
  const [editandoCartao, setEditandoCartao] = React.useState('');
  const [editDraft, setEditDraft] = React.useState<CardEditDraft | null>(null);
  return {
    resultado, setResultado, enviando, setEnviando, busca, setBusca,
    statusFiltro, setStatusFiltro, materiaFiltro, setMateriaFiltro,
    mesclando, setMesclando, destinoMescla, setDestinoMescla,
    detalheTema, setDetalheTema, mostrarArquivados, setMostrarArquivados,
    editandoCartao, setEditandoCartao, editDraft, setEditDraft,
  };
}
