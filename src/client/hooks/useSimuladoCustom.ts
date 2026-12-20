import { HOST_SIMULADO } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { abrirChatDoSimuladoCustom } from '../lib/chat.ts';
import {
  avancarQuestao,
  confirmarResposta,
  criarTentativa,
  marcarRespostaComoChute,
  processarNovasRespostas,
  selecionarAlternativa,
  tentativaDaSecao,
  type SimuladoCustomTentativa,
} from '../lib/simulado-attempt.ts';
import { normalizarSimuladoCustom, type SimuladoCustom } from '../../shared/simulado-custom.ts';
import type { SecaoCustomSessao } from '../../shared/sessao-painel.ts';
import { isRecord } from '../../shared/state-types.ts';

/** Estado do simulado personalizado que veio do chat. */
export interface SimuladoCustomUiState {
  simulado: SimuladoCustom | null;
  aberto: boolean;
  minimizado: boolean;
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
  marcarChute: () => void;
  avancar: () => void;
  refazer: () => void;
  iniciarChat: () => void;
  pedirGeracaoNovo: () => void;
  cancelarGeracaoNovo: () => void;
  gerarNovoSimulado: () => void;
  recarregar: () => Promise<boolean>;
  aplicarSessaoSalva: (secao: SecaoCustomSessao) => void;
  alternarMinimizado: () => void;
}

export interface SimuladoCustomPanelState extends SimuladoCustomUiState, SimuladoCustomActions {}

export interface UseSimuladoCustomOptions {
  appCtx: unknown;
  workspaceRoot: string;
  setNotice: (message: string) => void;
  miniSimuladoAtivo: boolean;
  fecharCaixaMini: () => void;
  registrarQuestaoErrada: (simulado: SimuladoCustom, indice: number, causa?: string) => boolean;
  sessaoInicial?: SecaoCustomSessao | null;
  t?: Translator;
}


const INICIAL: SimuladoCustomUiState = {
  simulado: null,
  aberto: false,
  minimizado: false,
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

  const restaurarDaSecao = (
    secao: SecaoCustomSessao | null,
    simulado: SimuladoCustom,
    atual: SimuladoCustomUiState,
  ): SimuladoCustomUiState | null => {
    if (tocouRef.current || !secao || secao.simuladoId !== simulado.id) return null;
    const restaurada = tentativaDaSecao(secao, simulado, atual.tentativa);
    if (!restaurada && !secao.aberto) return null;
    tocouRef.current = true;
    if (restaurada) {
      processadasRef.current = restaurada.respostas.length;
      simuladoProcessadoRef.current = simulado.id;
    }
    return {
      ...atual,
      aberto: true,
      minimizado: secao.minimizado,
      tentativa: restaurada ?? atual.tentativa ?? criarTentativa(),
      avisoRevisao: false,
      confirmandoNovo: false,
    };
  };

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
              minimizado: false,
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
          const restaurado = restaurarDaSecao(sessaoInicial, simulado, atual);
          if (anterior === simulado.id && atual.simulado && atual.simulado.id === simulado.id) {
            return restaurado
              ? { ...restaurado, carregando: false }
              : (atual.carregando ? { ...atual, carregando: false } : atual);
          }
          if (restaurado) return { ...restaurado, simulado, carregando: false };
          return {
            ...atual,
            simulado,
            carregando: false,
            tentativa: atual.aberto ? criarTentativa() : null,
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
    const resultado = processarNovasRespostas(
      simulado, tentativa, processadasRef.current, simuladoProcessadoRef.current, registrarQuestaoErrada,
    );
    processadasRef.current = resultado.processadas;
    simuladoProcessadoRef.current = resultado.simuladoId;
    if (resultado.avisou) {
      setUi((atual) => (atual.avisoRevisao ? atual : { ...atual, avisoRevisao: true }));
    }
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
      minimizado: false,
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

  /**
   * Conta o acerto recém-confirmado como erro por chute: vira a resposta na
   * tentativa e entra na revisão na hora, com o motivo chute. O efeito de
   * respostas novas não repete o registro porque a quantidade não muda.
   */
  const marcarChute = (): void => {
    const simulado = ui.simulado;
    const tentativa = ui.tentativa;
    if (!simulado || !tentativa) return;
    const proxima = marcarRespostaComoChute(tentativa);
    if (proxima === tentativa) return;
    tocouRef.current = true;
    const registrou = registrarQuestaoErrada(simulado, tentativa.indice, 'chute');
    // A resposta do chute já entrou na revisão: o contador avança para ela
    // não ser registrada outra vez pelo efeito de respostas novas.
    if (simuladoProcessadoRef.current === simulado.id) {
      processadasRef.current = Math.max(processadasRef.current, tentativa.indice + 1);
    } else {
      simuladoProcessadoRef.current = simulado.id;
      processadasRef.current = tentativa.indice + 1;
    }
    setUi((atual) => (atual.tentativa === tentativa
      ? { ...atual, tentativa: proxima, avisoRevisao: registrou || atual.avisoRevisao }
      : atual));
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
      ? { ...atual, tentativa: criarTentativa(), minimizado: false, avisoRevisao: false, confirmandoNovo: false }
      : atual));
  };

  const iniciarChat = (): void => {
    abrirChatDoSimuladoCustom({
      appCtx,
      workspaceRoot,
      jaIniciando: ui.iniciandoChat,
      setNotice,
      aoMudarIniciando: (iniciando) => setUi((atual) => (
        atual.iniciandoChat === iniciando ? atual : { ...atual, iniciandoChat: iniciando }
      )),
      t,
    });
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
          minimizado: false,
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
      if (!atual.simulado) return atual;
      return restaurarDaSecao(secao, atual.simulado, atual) ?? atual;
    });
  };

  const alternarMinimizado = (): void => {
    setUi((atual) => (atual.aberto ? { ...atual, minimizado: !atual.minimizado } : atual));
  };

  return {
    ...ui,
    aplicarSessaoSalva,
    alternarMinimizado,
    alternar,
    fechar,
    selecionar,
    confirmar,
    marcarChute,
    avancar,
    refazer,
    iniciarChat,
    pedirGeracaoNovo,
    cancelarGeracaoNovo,
    gerarNovoSimulado,
    recarregar: carregar,
  };
}
