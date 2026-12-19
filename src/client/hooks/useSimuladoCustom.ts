import { HOST_SIMULADO } from '../constants.ts';
import { errorMessage } from '../lib/errors.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { abrirConversa } from '../lib/chat.ts';
import {
  avancarQuestao,
  confirmarResposta,
  criarTentativa,
  selecionarAlternativa,
  tentativaDaSecao,
  type SimuladoCustomTentativa,
} from '../lib/simulado-attempt.ts';
import { normalizarSimuladoCustom, type SimuladoCustom } from '../../shared/simulado-custom.ts';
import type { SecaoCustomSessao } from '../../shared/sessao-painel.ts';
import { isRecord } from '../../shared/state-types.ts';
import { serviceOf } from '../lib/services.ts';

/** Estado do simulado personalizado que veio do chat. */
export interface SimuladoCustomUiState {
  simulado: SimuladoCustom | null;
  aberto: boolean;
  carregando: boolean;
  tentativa: SimuladoCustomTentativa | null;
  iniciandoChat: boolean;
  avisoRevisao: boolean;
  confirmandoNovo: boolean;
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
  pedirGeracaoNovo: () => void;
  cancelarGeracaoNovo: () => void;
  gerarNovoSimulado: () => void;
  recarregar: () => Promise<boolean>;
  aplicarSessaoSalva: (secao: SecaoCustomSessao) => void;
}

export interface SimuladoCustomPanelState extends SimuladoCustomUiState, SimuladoCustomActions {}

export interface UseSimuladoCustomOptions {
  appCtx: unknown;
  workspaceRoot: string;
  setNotice: (message: string) => void;
  miniSimuladoAtivo: boolean;
  fecharCaixaMini: () => void;
  registrarQuestaoErrada: (simulado: SimuladoCustom, indice: number) => boolean;
  sessaoInicial?: SecaoCustomSessao | null;
  t?: Translator;
}


const INICIAL: SimuladoCustomUiState = {
  simulado: null,
  aberto: false,
  carregando: false,
  tentativa: null,
  iniciandoChat: false,
  avisoRevisao: false,
  confirmandoNovo: false,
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
  const sessaoInicial = options.sessaoInicial ?? null;
  const tocouRef = React.useRef(false);
  const aliveRef = React.useRef({ alive: true });
  const idAtualRef = React.useRef('');
  const jaCarregouRef = React.useRef(false);
  const falhaAvisadaRef = React.useRef(false);
  const gerandoRef = React.useRef(false);

  const carregar = (): Promise<boolean> => {
    if (typeof fetch !== 'function' || !aliveRef.current.alive) return Promise.resolve(false);
    return fetch(HOST_SIMULADO, { headers: { accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!aliveRef.current.alive) return false;
        if (!isRecord(data) || !Object.prototype.hasOwnProperty.call(data, 'simulado')) {
          throw new Error('resposta sem simulado');
        }
        falhaAvisadaRef.current = false;
        if (data.simulado === null) {
          idAtualRef.current = '';
          jaCarregouRef.current = true;
          setUi((atual) => (atual.simulado === null && atual.tentativa === null && !atual.carregando
            ? atual
            : {
              ...atual,
              simulado: null,
              tentativa: null,
              carregando: false,
              avisoRevisao: false,
              confirmandoNovo: false,
            }));
          return true;
        }
        const simulado = normalizarSimuladoCustom(data.simulado);
        if (!simulado) throw new Error('simulado invalido');
        const anterior = idAtualRef.current;
        idAtualRef.current = simulado.id;
        setUi((atual) => {
          if (anterior === simulado.id && atual.simulado && atual.simulado.id === simulado.id) {
            const restaurada = tocouRef.current ? null : tentativaDaSecao(sessaoInicial, simulado, atual.tentativa);
            if (!restaurada) return atual.carregando ? { ...atual, carregando: false } : atual;
            tocouRef.current = true;
            processadasRef.current = restaurada.respostas.length;
            simuladoProcessadoRef.current = simulado.id;
            return {
              ...atual,
              carregando: false,
              aberto: atual.aberto || (sessaoInicial?.aberto ?? false),
              tentativa: restaurada,
              avisoRevisao: false,
              confirmandoNovo: false,
            };
          }
          const restaurada = tocouRef.current ? null : tentativaDaSecao(sessaoInicial, simulado, atual.tentativa);
          if (restaurada) {
            tocouRef.current = true;
            processadasRef.current = restaurada.respostas.length;
            simuladoProcessadoRef.current = simulado.id;
          }
          return {
            ...atual,
            simulado,
            carregando: false,
            aberto: restaurada ? (atual.aberto || (sessaoInicial?.aberto ?? false)) : atual.aberto,
            tentativa: restaurada ?? (atual.aberto ? criarTentativa() : null),
            avisoRevisao: false,
            confirmandoNovo: false,
          };
        });
        if (jaCarregouRef.current && anterior !== simulado.id) {
          setNotice(t('noticeCustomSimNew', {
            title: simulado.titulo,
            count: simulado.questoes.length,
          }));
        }
        jaCarregouRef.current = true;
        return true;
      })
      .catch(() => {
        if (!aliveRef.current.alive) return false;
        setUi((atual) => (atual.carregando ? { ...atual, carregando: false } : atual));
        if (!falhaAvisadaRef.current) {
          falhaAvisadaRef.current = true;
          setNotice(t('noticeCustomSimLoadError'));
        }
        return false;
      });
  };

  React.useEffect(() => {
    aliveRef.current.alive = true;
    void carregar();
    return () => { aliveRef.current.alive = false; };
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
    if (ui.simulado && ui.tentativa) tocouRef.current = true;
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const questao = atual.simulado.questoes[atual.tentativa.indice];
      if (!questao) return atual;
      const tentativa = selecionarAlternativa(atual.tentativa, indice, questao.alternativas.length);
      return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
    });
  };

  const confirmar = (): void => {
    if (ui.tentativa) tocouRef.current = true;
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const tentativa = confirmarResposta(atual.tentativa, atual.simulado);
      return tentativa === atual.tentativa ? atual : { ...atual, tentativa };
    });
  };

  const avancar = (): void => {
    if (ui.tentativa) tocouRef.current = true;
    setUi((atual) => {
      if (!atual.simulado || !atual.tentativa) return atual;
      const tentativa = avancarQuestao(atual.tentativa, atual.simulado.questoes.length);
      return tentativa === atual.tentativa
        ? atual
        : { ...atual, tentativa, avisoRevisao: false, confirmandoNovo: false };
    });
  };

  const refazer = (): void => {
    if (ui.simulado) tocouRef.current = true;
    setUi((atual) => (atual.simulado
      ? { ...atual, tentativa: criarTentativa(), avisoRevisao: false, confirmandoNovo: false }
      : atual));
  };

  const iniciarChat = (): void => {
    if (ui.iniciandoChat) return;
    if (workspaceRoot === '') {
      setNotice(t('noticeCustomSimNoWorkspace'));
      return;
    }
    const sessions = serviceOf(appCtx, 'sessions');
    const uiWorkspace = serviceOf(appCtx, 'uiWorkspace');
    const workspaces = serviceOf(appCtx, 'workspaces');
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

  const pedirGeracaoNovo = (): void => {
    setUi((atual) => (atual.simulado && !atual.confirmandoNovo
      ? { ...atual, confirmandoNovo: true }
      : atual));
  };

  const cancelarGeracaoNovo = (): void => {
    setUi((atual) => (atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual));
  };

  /**
   * Descarta o simulado atual no servidor e abre o chat para montar outro.
   * Sem pasta de estudos nada é apagado, e falha ao apagar mantém o simulado
   * e a tentativa como estavam.
   */
  const gerarNovoSimulado = (): void => {
    if (gerandoRef.current) return;
    if (workspaceRoot === '') {
      setUi((atual) => (atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual));
      setNotice(t('noticeCustomSimNoWorkspace'));
      return;
    }
    if (typeof fetch !== 'function') {
      setUi((atual) => (atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual));
      setNotice(t('noticeCustomSimClearError'));
      return;
    }
    gerandoRef.current = true;
    fetch(HOST_SIMULADO + '/clear', { method: 'POST', headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
      })
      .then(() => {
        if (!aliveRef.current.alive) return;
        idAtualRef.current = '';
        setUi((atual) => ({
          ...atual,
          simulado: null,
          tentativa: null,
          carregando: false,
          avisoRevisao: false,
          confirmandoNovo: false,
        }));
        iniciarChat();
      })
      .catch(() => {
        if (!aliveRef.current.alive) return;
        setUi((atual) => (atual.confirmandoNovo ? { ...atual, confirmandoNovo: false } : atual));
        setNotice(t('noticeCustomSimClearError'));
      })
      .finally(() => { gerandoRef.current = false; });
  };

  const aplicarSessaoSalva = (secao: SecaoCustomSessao): void => {
    setUi((atual) => {
      if (!atual.simulado || tocouRef.current) return atual;
      const restaurada = tentativaDaSecao(secao, atual.simulado, atual.tentativa);
      if (!restaurada) return atual;
      tocouRef.current = true;
      processadasRef.current = restaurada.respostas.length;
      simuladoProcessadoRef.current = atual.simulado.id;
      return {
        ...atual,
        aberto: atual.aberto || secao.aberto,
        tentativa: restaurada,
        avisoRevisao: false,
        confirmandoNovo: false,
      };
    });
  };

  return {
    ...ui,
    aplicarSessaoSalva,
    alternar,
    fechar,
    selecionar,
    confirmar,
    avancar,
    refazer,
    iniciarChat,
    pedirGeracaoNovo,
    cancelarGeracaoNovo,
    gerarNovoSimulado,
    recarregar: carregar,
  };
}
