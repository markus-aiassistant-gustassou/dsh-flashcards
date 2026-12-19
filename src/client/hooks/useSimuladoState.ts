import type { Dispatch, SetStateAction } from 'react';
import { CONSTANCIA_DIAS } from '../../shared/logic.ts';
import { getRuntime } from '../runtime.ts';
import type { SimuladoFiltroStatus, SimuladoState } from '../types.ts';

export interface SimuladoPanelState {
  simulado: SimuladoState | null;
  setSimulado: Dispatch<SetStateAction<SimuladoState | null>>;
  minimizado: boolean;
  setMinimizado: Dispatch<SetStateAction<boolean>>;
  alternarMinimizado: () => void;
  caixaSimulado: boolean;
  setCaixaSimulado: Dispatch<SetStateAction<boolean>>;
  simuladoQtd: number;
  setSimuladoQtd: Dispatch<SetStateAction<number>>;
  simuladoSegundos: number;
  setSimuladoSegundos: Dispatch<SetStateAction<number>>;
  simuladoMateria: string;
  setSimuladoMateria: Dispatch<SetStateAction<string>>;
  simuladoArea: string;
  setSimuladoArea: Dispatch<SetStateAction<string>>;
  simuladoStatus: SimuladoFiltroStatus;
  setSimuladoStatus: Dispatch<SetStateAction<SimuladoFiltroStatus>>;
  treinoLivre: boolean;
  setTreinoLivre: Dispatch<SetStateAction<boolean>>;
  faixaDias: number;
  setFaixaDias: Dispatch<SetStateAction<number>>;
}

export function useSimuladoState(inicial: SimuladoState | null = null, minimizadoInicial = false): SimuladoPanelState {
  const { React } = getRuntime();
  const [simulado, setSimulado] = React.useState<SimuladoState | null>(inicial);
  const [minimizado, setMinimizado] = React.useState(minimizadoInicial);
  const [caixaSimulado, setCaixaSimulado] = React.useState(false);
  const [simuladoQtd, setSimuladoQtd] = React.useState(10);
  const [simuladoSegundos, setSimuladoSegundos] = React.useState(150);
  const [simuladoMateria, setSimuladoMateria] = React.useState('');
  const [simuladoArea, setSimuladoArea] = React.useState('');
  const [simuladoStatus, setSimuladoStatus] = React.useState<SimuladoFiltroStatus>('todos');
  const [treinoLivre, setTreinoLivre] = React.useState(false);
  const [faixaDias, setFaixaDias] = React.useState(CONSTANCIA_DIAS);
  return {
    simulado, setSimulado, minimizado, setMinimizado,
    alternarMinimizado: () => setMinimizado((atual) => !atual),
    caixaSimulado, setCaixaSimulado, simuladoQtd, setSimuladoQtd,
    simuladoSegundos, setSimuladoSegundos, simuladoMateria, setSimuladoMateria,
    simuladoArea, setSimuladoArea, simuladoStatus, setSimuladoStatus,
    treinoLivre, setTreinoLivre, faixaDias, setFaixaDias,
  };
}
