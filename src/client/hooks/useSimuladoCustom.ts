import { HOST_SIMULADO } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { abrirConversa } from '../lib/chat.ts';
import {
  avancarQuestao,
  confirmarResposta,
  criarTentativa,
  selecionarAlternativa,
  type SimuladoCustomTentativa,
} from '../lib/simulado-attempt.ts';
import { normalizarSimuladoCustom, type SimuladoCustom } from '../../shared/simulado-custom.ts';
import { isRecord } from '../../shared/state-types.ts';

/** Estado do simulado personalizado que veio do chat. */
export interface SimuladoCustomUiState {
  simulado: SimuladoCustom | null;
  aberto: boolean;
  carregando: boolean;
  tentativa: SimuladoCustomTentativa | null;
  iniciandoChat: boolean;
  avisoRevisao: boolean;
}

/** Ações do simulado personalizado. */
export interface SimuladoCustomActions {
  alternar: () => void;
  fechar: () => void;
  selecionar: (indice: number) => void;
  confirmar: () => void;
  avancar: () => void;
  refazer: () => void;
  iniciarChat: () => void;
  recarregar: () => void;
}

export interface SimuladoCustomPanelState extends SimuladoCustomUiState, SimuladoCustomActions {}

export interface UseSimuladoCustomOptions {
  appCtx: unknown;
  workspaceRoot: string;
  setNotice: (message: string) => void;
  miniSimuladoAtivo: boolean;
  fecharCaixaMini: () => void;
  registrarQuestaoErrada: (simulado: SimuladoCustom, indice: number) => boolean;
  t?: Translator;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return isRecord(error) && typeof error.message === 'string' ? error.message : '';
}

const INICIAL: SimuladoCustomUiState = {
  simulado: null,
  aberto: false,
  carregando: false,
  tentativa: null,
  iniciandoChat: false,
  avisoRevisao: false,
};

/**
 * Carrega o simulado criado pelo chat, acompanha mudanças no arquivo do
 * servidor e controla a tentativa em memória. A resposta errada confirmada é
 * encaminhada ao estado de revisão pelo callback; acerto não grava.
 */
export function useSimuladoCustom(options: UseSimuladoCustomOptions): SimuladoCustomPanelState {
  const { React } = getRuntime();
  const {
    appCtx, workspaceRoot, setNotice, miniSimuladoAtivo, fecharCaixaMini,
    registrarQuestaoErrada,
  } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const [ui, setUi] = React.useState<SimuladoCustomUiState>(INICIAL);
  const idAtualRef = React.useRef('');
  const jaCarregouRef = React.useRef(false);
  const falhaAvisadaRef = React.useRef(false);

  const carregar = (): void => {
    if (typeof fetch !== 'function') return;
    fetch(HOST_SIMULADO, { headers: { accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!isRecord(data) || !Object.prototype.hasOwnProperty.call(data, 'simulado')) {
          throw new Error('resposta sem simulado');
        }
        falhaAvisadaRef.current = false;
        if (data.simulado === null) {
          idAtualRef.current = '';
          jaCarregouRef.current = true;
          setUi((atual) => (atual.simulado === null && atual.tentativa === null && !atual.carregando
            ? atual
            : { ...atual, simulado: null, tentativa: null, carregando: false, avisoRevisao: false }));
          return;
        }
        const simulado = normalizarSimuladoCustom(data.simulado);
        if (!simulado) throw new Error('simulado invalido');
        const anterior = idAtualRef.current;
        idAtualRef.current = simulado.id;
        setUi((atual) => {
          if (anterior === simulado.id && atual.simulado && atual.simulado.id === simulado.id) {
            return atual.carregando ? { ...atual, carregando: false } : atual;
          }
          return {
            ...atual,
            simulado,
            carregando: false,
            tentativa: atual.aberto ? criarTentativa() : null,
            avisoRevisao: false,
          };
        });
        if (jaCarregouRef.current && anterior !== simulado.id) {
          setNotice(t('noticeCustomSimNew', {
            title: simulado.titulo,
            count: simulado.questoes.length,
          }));
        }
        jaCarregouRef.current = true;
      })
      .catch(() => {
        setUi((atual) => (atual.carregando ? { ...atual, carregando: false } : atual));
        if (!falhaAvisadaRef.current) {
          falhaAvisadaRef.current = true;
          setNotice(t('noticeCustomSimLoadError'));
        }
      });
  };

  React.useEffect(() => {
    carregar();
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const aoVoltar = (): void => {
      if (document.visibilityState !== 'hidden') carregar();
    };
    const timer = setInterval(aoVoltar, 10000);
    window.addEventListener('focus', aoVoltar);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', aoVoltar);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);

  // Cada resposta confirmada é tratada uma vez só. O contador local cobre
  // também o "Tentar de novo", que zera as respostas da tentativa.
  const processadasRef = React.useRef(0);
  const simuladoProcessadoRef = React.useRef('');
  React.useEffect(() => {
    const simulado = ui.simulado;
    const tentativa = ui.tentativa;
    if (!simulado || !tentativa) {
      processadasRef.current = 0;
      simuladoProcessadoRef.current = '';
      return;
    }
    if (simuladoProcessadoRef.current !== simulado.id) {
      simuladoProcessadoRef.current = simulado.id;
      processadasRef.current = 0;
    }
    let processadas = processadasRef.current;
    if (tentativa.respostas.length < processadas) processadas = 0;
    if (tentativa.respostas.length > processadas) {
      let avisou = false;
      for (let indice = processadas; indice < tentativa.respostas.length; indice += 1) {
        const resposta = tentativa.respostas[indice];
        if (resposta && !resposta.correta && registrarQuestaoErrada(simulado, indice)) {
          avisou = true;
        }
      }
      processadas = tentativa.respostas.length;
      if (avisou) {
        setUi((atual) => (atual.avisoRevisao ? atual : { ...atual, avisoRevisao: true }));
      }
    }
    processadasRef.current = processadas;
  }, [ui.simulado, ui.tentativa]);

  const alternar = (): void => {
    if (ui.aberto) {
      setUi((atual) => ({ ...atual, aberto: false }));
      return;
    }
    if (miniSimuladoAtivo) {
      setNotice(t('noticeCustomSimBlocked'));
      return;
    }
    fecharCaixaMini();
    setUi((atual) => ({
      ...atual,
      aberto: true,
      carregando: atual.simulado === null,
      tentativa: atual.simulado ? (atual.tentativa ?? criarTentativa()) : atual.tentativa,
    }));
    carregar();
  };

  const fechar = (): void => {
    setUi((atual) => (atual.aberto ? { ...atual, aberto: false } : atual));
  };

  const selecionar = (indice: number): void => {
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const questao = atual.simulado.questoes[atual.tentativa.indice];
      if (!questao) return atual;
      const tentativa = selecionarAlternativa(atual.tentativa, indice, questao.alternativas.length);
      return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
    });
  };

  const confirmar = (): void => {
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const tentativa = confirmarResposta(atual.tentativa, atual.simulado);
      return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
    });
  };

  const avancar = (): void => {
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const tentativa = avancarQuestao(atual.tentativa, atual.simulado.questoes.length);
      return tentativa === atual.tentativa ? atual : { ...atual, tentativa, avisoRevisao: false };
    });
  };

  const refazer = (): void => {
    setUi((atual) => (atual.simulado
      ? { ...atual, tentativa: criarTentativa(), avisoRevisao: false }
      : atual));
  };

  const serviceOf = (name: string): unknown => {
    if (!isRecord(appCtx) || typeof appCtx.get !== 'function') return null;
    return appCtx.get.call(appCtx, name);
  };

  const iniciarChat = (): void => {
    if (ui.iniciandoChat) return;
    if (workspaceRoot === '') {
      setNotice(t('noticeCustomSimNoWorkspace'));
      return;
    }
    const sessions = serviceOf('sessions');
    const uiWorkspace = serviceOf('uiWorkspace');
    const workspaces = serviceOf('workspaces');
    setUi((atual) => ({ ...atual, iniciandoChat: true }));
    setNotice(t('noticeCustomSimChatOpening'));
    abrirConversa({
      sessions,
      uiWorkspace,
      workspaces,
      cwd: workspaceRoot,
      texto: t('promptCreateSimulado'),
      t,
    })
      .then(() => setNotice(t('noticeCustomSimChatOpened')))
      .catch((error: unknown) => setNotice(t('noticeCustomSimChatError', {
        message: errorMessage(error) || t('noticeUnknownError'),
      })))
      .finally(() => setUi((atual) => ({ ...atual, iniciandoChat: false })));
  };

  return {
    ...ui,
    alternar,
    fechar,
    selecionar,
    confirmar,
    avancar,
    refazer,
    iniciarChat,
    recarregar: carregar,
  };
}
