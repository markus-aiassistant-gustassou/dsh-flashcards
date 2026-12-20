import { HOST_SESSION } from '../constants.ts';
import { getRuntime } from '../runtime.ts';
import { isRecord } from '../../shared/state-types.ts';
import {
  documentoVazioSessao,
  fundirSessaoPainel,
  normalizeSessaoPainel,
  type CamposSessaoQuadro,
  type SecaoCustomSessao,
  type SecaoMiniSessao,
  type SecaoQuadroSessao,
  type SessaoPainelDocumento,
} from '../../shared/sessao-painel.ts';
import {
  gravarSecaoLocal,
  gravarSessaoLocal,
  lerSessaoLocal,
  limitesSessaoPainel,
} from '../lib/sessao-storage.ts';
import type { SimuladoPanelState } from './useSimuladoState.ts';
import type { SimuladoCustomPanelState } from './useSimuladoCustom.ts';
import type { QuadroPanelState } from './useQuadroState.ts';
import type { SimuladoState } from '../types.ts';

/** Quanto esperar para juntar várias gravações num envio só ao servidor. */
const ESPERA_ENVIO_MS = 500;
/** O tempo restante do mini simulado grava no máximo neste intervalo. */
const INTERVALO_RESTANTE_MS = 15000;

export interface UseSessaoPainelOptions {
  sim: SimuladoPanelState;
  custom: SimuladoCustomPanelState;
  quadro: QuadroPanelState;
  inicialLocal: SessaoPainelDocumento | null;
}

export interface SessaoPainelState {
  inicialLocal: SessaoPainelDocumento | null;
  quadroRemoto: SecaoQuadroSessao | null;
  salvarQuadro: (campos: CamposSessaoQuadro) => void;
}

/** Lê uma vez o retrato local, para os estados nascerem já restaurados. */
export function useSessaoInicial(): SessaoPainelDocumento | null {
  const { React } = getRuntime();
  const [doc] = React.useState<SessaoPainelDocumento | null>(() => lerSessaoLocal());
  return doc;
}

function agora(): string {
  return new Date().toISOString();
}

function enviarDocumento(doc: SessaoPainelDocumento, keepalive = false): void {
  if (typeof fetch !== 'function') return;
  void fetch(HOST_SESSION, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessao: doc }),
    keepalive,
  }).catch(() => {});
}

/**
 * Grava cada seção na cópia local assim que muda e sincroniza com o servidor.
 * Na abertura, funde a cópia do servidor seção por seção, só onde o usuário
 * ainda não mexeu nesta visita.
 */
export function useSessaoPainel(options: UseSessaoPainelOptions): SessaoPainelState {
  const { React } = getRuntime();
  const { sim, custom, quadro } = options;
  const [quadroRemoto, setQuadroRemoto] = React.useState<SecaoQuadroSessao | null>(null);
  const envioTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const miniAtualRef = React.useRef<SimuladoState | null>(sim.simulado);
  const miniMinimizadoRef = React.useRef(sim.minimizado);
  const customAtualRef = React.useRef({ id: '', aberto: false, minimizado: false, tentativa: custom.tentativa });
  const prefsAtualRef = React.useRef({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
  const ultimoMiniRef = React.useRef<string | null>(null);
  const ultimoCustomRef = React.useRef<string | null>(null);
  const ultimaPrefsRef = React.useRef<string | null>(null);
  const miniSujaRef = React.useRef(false);
  const customSujaRef = React.useRef(false);
  const prefsSujaRef = React.useRef(false);
  miniAtualRef.current = sim.simulado;
  miniMinimizadoRef.current = sim.minimizado;
  customAtualRef.current = {
    id: custom.simulado?.id ?? '',
    aberto: custom.aberto,
    minimizado: custom.minimizado,
    tentativa: custom.tentativa,
  };
  prefsAtualRef.current = { aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima };

  const agendarEnvio = (doc: SessaoPainelDocumento): void => {
    if (envioTimerRef.current !== null) clearTimeout(envioTimerRef.current);
    envioTimerRef.current = setTimeout(() => {
      envioTimerRef.current = null;
      enviarDocumento(lerSessaoLocal() ?? doc);
    }, ESPERA_ENVIO_MS);
  };

  const salvarMini = (estado: SimuladoState | null, minimizado: boolean): void => {
    const secao: SecaoMiniSessao = {
      salvoEm: agora(),
      minimizado,
      estado: estado as unknown as SecaoMiniSessao['estado'],
    };
    agendarEnvio(gravarSecaoLocal('mini', secao));
  };

  const salvarCustom = (secaoBase: Omit<SecaoCustomSessao, 'salvoEm'>): void => {
    if (secaoBase.simuladoId === '') {
      agendarEnvio(gravarSecaoLocal('custom', null));
      return;
    }
    const secao: SecaoCustomSessao = { ...secaoBase, salvoEm: agora() };
    agendarEnvio(gravarSecaoLocal('custom', secao));
  };

  const salvarQuadro = (campos: CamposSessaoQuadro): void => {
    const doc = lerSessaoLocal() ?? documentoVazioSessao();
    const base: SecaoQuadroSessao = doc.quadro ?? {
      salvoEm: '',
      chaveQuestao: '',
      aberto: prefsAtualRef.current.aberto,
      cor: prefsAtualRef.current.cor,
      ferramenta: prefsAtualRef.current.ferramenta,
      minimizado: prefsAtualRef.current.minimizado,
      limparAoTrocar: false,
      enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
      enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
      textoReconhecido: '',
      tracos: [],
    };
    agendarEnvio(gravarSecaoLocal('quadro', { ...base, ...campos, salvoEm: agora() }));
  };

  React.useEffect(() => {
    const atual = sim.simulado;
    const significado = atual === null
      ? 'nulo'
      : JSON.stringify({
          indice: atual.indice,
          fase: atual.fase,
          respostas: atual.respostas,
          itens: atual.itens,
          semente: atual.semente,
          esgotado: atual.esgotado,
          duracao: atual.duracao,
          livre: atual.livre,
          filtros: atual.filtros,
          minimizado: miniMinimizadoRef.current,
        });
    if (ultimoMiniRef.current === significado) return undefined;
    const primeiro = ultimoMiniRef.current === null;
    ultimoMiniRef.current = significado;
    if (primeiro) return undefined;
    miniSujaRef.current = true;
    salvarMini(atual, miniMinimizadoRef.current);
    return undefined;
  }, [sim.simulado, sim.minimizado]);

  React.useEffect(() => {
    if (!sim.simulado || sim.simulado.fase !== 'pergunta' || sim.minimizado) return undefined;
    const timer = setInterval(() => {
      const atual = miniAtualRef.current;
      if (atual) salvarMini(atual, miniMinimizadoRef.current);
    }, INTERVALO_RESTANTE_MS);
    return () => clearInterval(timer);
  }, [sim.simulado ? sim.simulado.fase : '', sim.simulado ? sim.simulado.indice : -1, sim.minimizado]);

  React.useEffect(() => {
    const id = custom.simulado?.id ?? '';
    const assinatura = JSON.stringify({ id, aberto: custom.aberto, minimizado: custom.minimizado, tentativa: custom.tentativa });
    if (ultimoCustomRef.current === assinatura) return undefined;
    const primeiro = ultimoCustomRef.current === null;
    ultimoCustomRef.current = assinatura;
    if (primeiro) return undefined;
    customSujaRef.current = true;
    salvarCustom({ simuladoId: id, aberto: custom.aberto, minimizado: custom.minimizado, tentativa: custom.tentativa });
    return undefined;
  }, [custom.tentativa, custom.aberto, custom.minimizado, custom.simulado ? custom.simulado.id : '']);

  React.useEffect(() => {
    const assinatura = JSON.stringify({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
    if (ultimaPrefsRef.current === assinatura) return undefined;
    const primeiro = ultimaPrefsRef.current === null;
    ultimaPrefsRef.current = assinatura;
    if (primeiro) return undefined;
    prefsSujaRef.current = true;
    salvarQuadro({ aberto: quadro.aberto, cor: quadro.cor, ferramenta: quadro.ferramenta, minimizado: quadro.minimizado, enunciadoFixo: quadro.enunciadoFixo, enunciadoAlturaMaxima: quadro.enunciadoAlturaMaxima });
    return undefined;
  }, [quadro.aberto, quadro.cor, quadro.ferramenta, quadro.minimizado, quadro.enunciadoFixo, quadro.enunciadoAlturaMaxima]);

  React.useEffect(() => {
    let cancelado = false;
    if (typeof fetch === 'function') {
      void fetch(HOST_SESSION, { headers: { accept: 'application/json' } })
        .then(async (resposta) => (resposta.ok ? resposta.json() as Promise<unknown> : null))
        .then((data: unknown) => {
          if (cancelado) return;
          const bruto = isRecord(data) ? data.sessao : null;
          if (!bruto) return;
          const remoto = normalizeSessaoPainel(bruto, limitesSessaoPainel());
          const localDoc = lerSessaoLocal() ?? documentoVazioSessao();
          const fundido = fundirSessaoPainel(localDoc, remoto);
          if (JSON.stringify(fundido) !== JSON.stringify(localDoc)) gravarSessaoLocal(fundido);
          const inicial = options.inicialLocal;
          const secMini = remoto.mini;
          if (secMini && secMini.salvoEm > (inicial?.mini?.salvoEm ?? '') && !miniSujaRef.current) {
            sim.setSimulado(secMini.estado as unknown as SimuladoState | null);
            sim.setMinimizado(secMini.minimizado);
          }
          const secCustom = remoto.custom;
          if (secCustom && secCustom.salvoEm > (inicial?.custom?.salvoEm ?? '') && !customSujaRef.current) {
            custom.aplicarSessaoSalva(secCustom);
          }
          const secQuadro = remoto.quadro;
          if (secQuadro) {
            if (secQuadro.salvoEm > (inicial?.quadro?.salvoEm ?? '') && !prefsSujaRef.current) {
              quadro.restaurar({ aberto: secQuadro.aberto, cor: secQuadro.cor, ferramenta: secQuadro.ferramenta, minimizado: secQuadro.minimizado, enunciadoFixo: secQuadro.enunciadoFixo, enunciadoAlturaMaxima: secQuadro.enunciadoAlturaMaxima });
            }
            setQuadroRemoto(secQuadro);
          }
        })
        .catch(() => {});
    }
    return () => {
      cancelado = true;
      const doc = lerSessaoLocal();
      if (doc) enviarDocumento(doc, true);
    };
  }, []);

  React.useEffect(() => {
    const aoSumir = (): void => {
      let doc = gravarSecaoLocal('mini', {
        salvoEm: agora(),
        minimizado: miniMinimizadoRef.current,
        estado: miniAtualRef.current as unknown as SecaoMiniSessao['estado'],
      });
      const atualCustom = customAtualRef.current;
      doc = atualCustom.id === ''
        ? gravarSecaoLocal('custom', null)
        : gravarSecaoLocal('custom', {
            salvoEm: agora(),
            simuladoId: atualCustom.id,
            aberto: atualCustom.aberto,
            minimizado: atualCustom.minimizado,
            tentativa: atualCustom.tentativa,
          });
      const baseQuadro: SecaoQuadroSessao = doc.quadro ?? {
        salvoEm: '',
        chaveQuestao: '',
        aberto: prefsAtualRef.current.aberto,
        cor: prefsAtualRef.current.cor,
        ferramenta: prefsAtualRef.current.ferramenta,
        minimizado: prefsAtualRef.current.minimizado,
        limparAoTrocar: false,
        enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
        enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
        textoReconhecido: '',
        tracos: [],
      };
      doc = gravarSecaoLocal('quadro', {
        ...baseQuadro,
        aberto: prefsAtualRef.current.aberto,
        cor: prefsAtualRef.current.cor,
        ferramenta: prefsAtualRef.current.ferramenta,
        minimizado: prefsAtualRef.current.minimizado,
        enunciadoFixo: prefsAtualRef.current.enunciadoFixo,
        enunciadoAlturaMaxima: prefsAtualRef.current.enunciadoAlturaMaxima,
        salvoEm: agora(),
      });
      enviarDocumento(doc, true);
    };
    const aoEsconder = (): void => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') aoSumir();
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', aoSumir);
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', aoEsconder);
    }
    return () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('pagehide', aoSumir);
      }
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', aoEsconder);
      }
    };
  }, []);

  return {
    inicialLocal: options.inicialLocal,
    quadroRemoto,
    salvarQuadro,
  };
}
