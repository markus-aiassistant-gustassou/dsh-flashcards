import { areaDaMateria, montarSimulado, segundosUsados, ticSimulado } from '../../shared/logic.ts';
import { normalizeCause } from '../../shared/causas.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import type { Flashcard, PanelState, SimuladoFase, SimuladoFiltros, SimuladoState } from '../types.ts';
import { answerState } from '../lib/state-ops.ts';
import type { SimuladoPanelState } from './useSimuladoState.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { RevisaoUiState } from './useRevisaoUiState.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';
import type { PanelRefs } from './usePanelRefs.ts';

export interface UseSimuladoEngineOptions {
  base: PainelBaseState;
  ui: RevisaoUiState;
  sim: SimuladoPanelState;
  questions: QuestionsPanelState;
  refs: PanelRefs;
  cards: readonly Flashcard[];
  today: string;
  commit: (next: PanelState) => void;
  fecharSimuladoCustom: () => void;
  t?: Translator;
}

export interface SimuladoActions {
  escolherMateriaSimulado: (materia: string) => void;
  escolherAreaSimulado: (area: string) => void;
  iniciarSimulado: () => void;
  revelarSimulado: () => void;
  marcarSimulado: (ok: boolean, causa?: string) => void;
  pularSimulado: () => void;
  proximaSimulado: () => void;
  fecharSimulado: () => void;
  treinarTema: (key: string, label: string) => void;
}

function faseValida(value: unknown, fallback: SimuladoFase): SimuladoFase {
  return value === 'pergunta' || value === 'revelado' || value === 'marcado' || value === 'resumo'
    ? value
    : fallback;
}

export function useSimuladoEngine(options: UseSimuladoEngineOptions): SimuladoActions {
  const { React } = getRuntime();
  const { base, ui, sim, questions, refs, cards, today, commit, fecharSimuladoCustom } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const { setNotice } = base;
  const { setResultado } = ui;
  const {
    simulado, setSimulado, minimizado, setMinimizado, caixaSimulado, setCaixaSimulado, simuladoQtd,
    simuladoSegundos, simuladoMateria, setSimuladoMateria, simuladoArea,
    setSimuladoArea, simuladoStatus, treinoLivre,
  } = sim;
  const { setLacunasVisiveis } = questions;
  const { stateRef, simuladoRef, raizRef } = refs;

  // Um segundo por vez enquanto a questao corre e o bloco não está minimizado.
  React.useEffect(() => {
    if (!simulado || simulado.fase !== 'pergunta' || minimizado) return undefined;
    const timer = setInterval(() => {
      setSimulado((atual) => {
        if (!atual) return atual;
        const avancado = ticSimulado(atual);
        if (!avancado) return atual;
        return {
          ...atual,
          restante: avancado.restante,
          fase: faseValida(avancado.fase, atual.fase),
          esgotado: avancado.esgotado === true,
        };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [simulado ? simulado.fase : '', simulado ? simulado.indice : -1, minimizado]);

  React.useEffect(() => {
    if (simulado && simulado.esgotado && simulado.fase === 'revelado') {
      setNotice(t('noticeTimeUp'));
    }
  }, [simulado ? simulado.esgotado : false, simulado ? simulado.fase : '']);

  // A caixa do simulado nasce perto do botao; rolar ate ela evita o "nao faz nada".
  React.useEffect(() => {
    if (!caixaSimulado || !simuladoRef.current) return;
    if (typeof simuladoRef.current.scrollIntoView !== 'function') return;
    simuladoRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [caixaSimulado]);

  const escolherMateriaSimulado = (materia: string): void => {
    setSimuladoMateria(materia);
    if (materia !== '') setSimuladoArea('');
  };

  const escolherAreaSimulado = (area: string): void => {
    setSimuladoArea(area);
    if (area !== '' && simuladoMateria !== '' && areaDaMateria(simuladoMateria) !== area) {
      setSimuladoMateria('');
    }
  };

  const abrirBateria = (
    lista: ReturnType<typeof montarSimulado>,
    filtros: SimuladoFiltros,
  ): void => {
    const duracao = Number(simuladoSegundos) || 150;
    setSimulado({
      itens: lista.itens.map((id) => String(id)),
      indice: 0,
      fase: 'pergunta',
      restante: duracao,
      duracao,
      esgotado: false,
      respostas: [],
      semente: lista.semente,
      filtros,
      livre: treinoLivre,
    });
    setMinimizado(false);
    setCaixaSimulado(false);
    setResultado(null);
    setLacunasVisiveis(false);
    if (raizRef.current && typeof raizRef.current.scrollTo === 'function') {
      raizRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const iniciarSimulado = (): void => {
    const lista = montarSimulado(cards, stateRef.current.progress, {
      quantidade: simuladoQtd,
      semente: Date.now(),
      materia: simuladoMateria,
      area: simuladoArea,
      status: simuladoStatus,
      themes: stateRef.current.themes,
    });
    if (lista.itens.length === 0) {
      setNotice(simuladoMateria === '' && simuladoArea === '' && simuladoStatus === 'todos'
        ? t('noticeSimNoErrors')
        : t('noticeSimNoFilter'));
      return;
    }
    abrirBateria(lista, {
      materia: String(lista.filtros.materia || ''),
      area: String(lista.filtros.area || ''),
      status: String(lista.filtros.status || 'todos'),
      tema: '',
    });
    setNotice(lista.itens.length < lista.pedido
      ? t('noticeSimStartedFewer', { count: lista.itens.length })
      : t('noticeSimStarted', { count: lista.itens.length }));
  };

  const treinarTema = (key: string, label: string): void => {
    const lista = montarSimulado(cards, stateRef.current.progress, {
      tema: key,
      quantidade: simuladoQtd,
      semente: Date.now(),
    });
    if (lista.itens.length === 0) {
      setNotice(t('themeEmpty'));
      return;
    }
    fecharSimuladoCustom();
    abrirBateria(lista, {
      materia: '',
      area: '',
      status: 'todos',
      tema: label,
    });
    setNotice(t('noticeSimStarted', { count: lista.itens.length }));
  };

  const revelarSimulado = (): void => {
    setSimulado((atual) => (atual && atual.fase === 'pergunta'
      ? { ...atual, fase: 'revelado' }
      : atual));
  };

  const marcarSimulado = (ok: boolean, causa?: string): void => {
    const atual = simulado;
    if (!atual || atual.fase !== 'revelado') return;
    const cardId = atual.itens[atual.indice];
    const card = cards.find((candidato) => candidato.id === cardId) || null;
    const segundos = segundosUsados(atual);
    const motivo = ok ? '' : normalizeCause(causa);
    // No treino livre nada e gravado: agenda, sequencia e nivel ficam intactos.
    if (card && !atual.livre) {
      commit(answerState(stateRef.current, card, ok, today, new Date().toISOString(), motivo));
    }
    setSimulado({
      ...atual,
      fase: 'marcado',
      respostas: atual.respostas.concat([{
        cardId,
        ok,
        causa: motivo,
        segundos,
        esgotado: !!atual.esgotado,
      }]),
    });
  };

  const pularSimulado = (): void => {
    const atual = simulado;
    if (!atual || atual.fase === 'marcado' || atual.fase === 'resumo') return;
    const cardId = atual.itens[atual.indice];
    setSimulado({
      ...atual,
      fase: 'marcado',
      respostas: atual.respostas.concat([{
        cardId,
        ok: null,
        causa: '',
        segundos: segundosUsados(atual),
        esgotado: !!atual.esgotado,
      }]),
    });
  };

  const proximaSimulado = (): void => {
    const atual = simulado;
    if (!atual) return;
    if (atual.indice + 1 >= atual.itens.length) {
      setSimulado({ ...atual, fase: 'resumo' });
      return;
    }
    setLacunasVisiveis(false);
    setSimulado({
      ...atual,
      indice: atual.indice + 1,
      fase: 'pergunta',
      restante: atual.duracao,
      esgotado: false,
    });
  };

  const fecharSimulado = (): void => {
    setSimulado(null);
    setNotice(t('noticeSimClosed'));
  };

  return {
    escolherMateriaSimulado, escolherAreaSimulado, iniciarSimulado,
    revelarSimulado, marcarSimulado, pularSimulado, proximaSimulado, fecharSimulado, treinarTema,
  };
}
