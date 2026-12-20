/**
 * Retrato da sessão do painel: simulado em andamento e quadro de anotações.
 *
 * Nada disto é progresso de revisão. É o rascunho de quem está no meio de um
 * simulado ou de uma conta, para sair do plugin e voltar ao mesmo ponto. O
 * documento tem três seções independentes, cada uma com seu carimbo, e a
 * fusão entre aparelhos copia a seção mais nova sem tocar nas outras.
 */
import { normalizeCause, type Causa } from './causas.ts';
import { isRecord } from './state-types.ts';

/** Teto defensivo para a lista de questões de um mini simulado salvo. */
const MAX_ITENS_MINI = 500;
const FASES_MINI: ReadonlySet<string> = new Set(['pergunta', 'revelado', 'marcado', 'resumo']);
const FASES_CUSTOM: ReadonlySet<string> = new Set(['respondendo', 'corrigida', 'resumo']);
const CORES_QUADRO: ReadonlySet<string> = new Set(['tinta', 'azul', 'vermelho', 'verde']);
const FERRAMENTAS_QUADRO: ReadonlySet<string> = new Set(['escrever', 'mover']);

/** Cortes que mantêm o retrato pequeno, vindos da configuração. */
export interface LimitesSessao {
  readonly maxTracos: number;
  readonly maxPontosPorTraco: number;
  readonly maxPontosTotal: number;
  readonly maxTextoReconhecido: number;
}

/** Fase do mini simulado em andamento. */
export type FaseMiniSalva = 'pergunta' | 'revelado' | 'marcado' | 'resumo';

/** Uma resposta já marcada no mini simulado. */
export interface RespostaMiniSalva {
  readonly cardId: string | undefined;
  readonly ok: boolean | null;
  readonly causa: Causa | '';
  readonly segundos: number;
  readonly esgotado: boolean;
}

/** Mini simulado completo, espelho do estado vivo do painel. */
export interface MiniSimuladoSalvo {
  readonly itens: readonly string[];
  readonly indice: number;
  readonly fase: FaseMiniSalva;
  readonly restante: number;
  readonly duracao: number;
  readonly esgotado: boolean;
  readonly respostas: readonly RespostaMiniSalva[];
  readonly semente: number;
  readonly filtros: { readonly materia: string; readonly area: string; readonly status: string; readonly tema: string };
  readonly livre: boolean;
}

/** Seção do mini simulado, com o instante da gravação. */
export interface SecaoMiniSessao {
  readonly salvoEm: string;
  readonly minimizado: boolean;
  readonly estado: MiniSimuladoSalvo | null;
}

/** Fase da tentativa do simulado personalizado. */
export type FaseCustomSalva = 'respondendo' | 'corrigida' | 'resumo';

/** Uma resposta já confirmada no simulado personalizado. */
export interface RespostaCustomSalva {
  readonly escolhida: number;
  readonly correta: boolean;
  readonly chute?: boolean;
}

/** Tentativa do simulado personalizado, espelho do estado vivo. */
export interface TentativaCustomSalva {
  readonly indice: number;
  readonly selecionada: number | null;
  readonly fase: FaseCustomSalva;
  readonly respostas: readonly RespostaCustomSalva[];
}

/** Seção do simulado personalizado, presa ao id do simulado carregado. */
export interface SecaoCustomSessao {
  readonly salvoEm: string;
  readonly simuladoId: string;
  readonly aberto: boolean;
  readonly minimizado: boolean;
  readonly tentativa: TentativaCustomSalva | null;
}

/** Cor de pincel oferecida pelo quadro. */
export type CorQuadroSalva = 'tinta' | 'azul' | 'vermelho' | 'verde';

/** Ferramenta ativa do quadro. */
export type FerramentaQuadroSalva = 'escrever' | 'mover';

/** Um ponto do traço, normalizado de 0 a 1 na folha. */
export interface PontoQuadroSalvo {
  readonly x: number;
  readonly y: number;
}

/** Um traço completo do quadro. */
export interface TracoSalvo {
  readonly cor: CorQuadroSalva;
  readonly pontos: readonly PontoQuadroSalvo[];
}

/** Seção do quadro, presa à questão em que foi escrito. */
export interface SecaoQuadroSessao {
  readonly salvoEm: string;
  readonly chaveQuestao: string;
  readonly aberto: boolean;
  readonly cor: CorQuadroSalva;
  readonly ferramenta: FerramentaQuadroSalva;
  readonly minimizado: boolean;
  readonly limparAoTrocar: boolean;
  readonly enunciadoFixo: boolean;
  readonly enunciadoAlturaMaxima: boolean;
  readonly textoReconhecido: string;
  readonly tracos: readonly TracoSalvo[];
}

/** Documento inteiro do retrato da sessão. */
export interface SessaoPainelDocumento {
  readonly versao: 1;
  readonly mini: SecaoMiniSessao | null;
  readonly custom: SecaoCustomSessao | null;
  readonly quadro: SecaoQuadroSessao | null;
}

/** Nome de uma seção do documento. */
export type NomeSecaoSessao = 'mini' | 'custom' | 'quadro';

/** Campos que quem grava o quadro pode atualizar numa seção existente. */
export interface CamposSessaoQuadro {
  readonly chaveQuestao?: string;
  readonly aberto?: boolean;
  readonly cor?: CorQuadroSalva;
  readonly ferramenta?: FerramentaQuadroSalva;
  readonly minimizado?: boolean;
  readonly limparAoTrocar?: boolean;
  readonly enunciadoFixo?: boolean;
  readonly enunciadoAlturaMaxima?: boolean;
  readonly textoReconhecido?: string;
  readonly tracos?: readonly TracoSalvo[];
}

/** Documento vazio, sem nenhuma seção. */
export function documentoVazioSessao(): SessaoPainelDocumento {
  return { versao: 1, mini: null, custom: null, quadro: null };
}

function carimboDe(bruto: Record<string, unknown>): string {
  return typeof bruto.salvoEm === 'string' ? bruto.salvoEm : '';
}

function numeroLimitado(value: unknown, minimo: number, teto: number, fallback: number): number {
  const numero = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(teto, Math.max(minimo, numero));
}

function textoDe(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizarRespostaMini(bruto: unknown): RespostaMiniSalva | null {
  if (!isRecord(bruto)) return null;
  return {
    cardId: typeof bruto.cardId === 'string' ? bruto.cardId : undefined,
    ok: bruto.ok === true || bruto.ok === false ? bruto.ok : null,
    causa: normalizeCause(bruto.causa),
    segundos: numeroLimitado(bruto.segundos, 0, Number.MAX_SAFE_INTEGER, 0),
    esgotado: bruto.esgotado === true,
  };
}

function normalizarMini(bruto: unknown): MiniSimuladoSalvo | null {
  if (!isRecord(bruto)) return null;
  const itens = (Array.isArray(bruto.itens) ? bruto.itens : [])
    .filter((item): item is string => typeof item === 'string' && item !== '')
    .slice(0, MAX_ITENS_MINI);
  if (itens.length === 0) return null;
  const filtros = isRecord(bruto.filtros) ? bruto.filtros : {};
  const respostas = (Array.isArray(bruto.respostas) ? bruto.respostas : [])
    .map((item) => normalizarRespostaMini(item))
    .filter((item): item is RespostaMiniSalva => item !== null);
  const restante = numeroLimitado(bruto.restante, 0, Number.MAX_SAFE_INTEGER, 0);
  const duracaoBruta = typeof bruto.duracao === 'number' && Number.isFinite(bruto.duracao) ? Math.floor(bruto.duracao) : 0;
  return {
    itens,
    indice: numeroLimitado(bruto.indice, 0, itens.length - 1, 0),
    fase: (typeof bruto.fase === 'string' && FASES_MINI.has(bruto.fase) ? bruto.fase : 'pergunta') as FaseMiniSalva,
    restante,
    duracao: duracaoBruta > 0 ? duracaoBruta : 150,
    esgotado: bruto.esgotado === true,
    respostas,
    semente: numeroLimitado(bruto.semente, Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 0),
    filtros: {
      materia: textoDe(filtros.materia),
      area: textoDe(filtros.area),
      status: textoDe(filtros.status) || 'todos',
      tema: textoDe(filtros.tema),
    },
    livre: bruto.livre === true,
  };
}

function normalizarSecaoMini(bruto: unknown): SecaoMiniSessao | null {
  if (!isRecord(bruto)) return null;
  return { salvoEm: carimboDe(bruto), minimizado: bruto.minimizado === true, estado: normalizarMini(bruto.estado) };
}

function normalizarTentativa(bruto: unknown): TentativaCustomSalva | null {
  if (!isRecord(bruto)) return null;
  const faseValida = typeof bruto.fase === 'string' && FASES_CUSTOM.has(bruto.fase);
  const indice = typeof bruto.indice === 'number' && Number.isFinite(bruto.indice) ? Math.floor(bruto.indice) : -1;
  if (!faseValida || indice < 0) return null;
  const selecionadaBruta = bruto.selecionada;
  const selecionada = selecionadaBruta === null
    ? null
    : (typeof selecionadaBruta === 'number' && Number.isFinite(selecionadaBruta) && Math.floor(selecionadaBruta) >= 0
      ? Math.floor(selecionadaBruta)
      : null);
  const respostas = (Array.isArray(bruto.respostas) ? bruto.respostas : [])
    .filter((item): item is Record<string, unknown> => isRecord(item))
    .map((item) => ({
      escolhida: typeof item.escolhida === 'number' && Number.isFinite(item.escolhida) ? Math.floor(item.escolhida) : -1,
      correta: item.correta === true,
      ...(item.chute === true ? { chute: true } : {}),
    }))
    .filter((item) => item.escolhida >= 0);
  return { indice, selecionada, fase: bruto.fase as FaseCustomSalva, respostas };
}

function normalizarSecaoCustom(bruto: unknown): SecaoCustomSessao | null {
  if (!isRecord(bruto)) return null;
  const simuladoId = textoDe(bruto.simuladoId).trim();
  if (simuladoId === '') return null;
  return {
    salvoEm: carimboDe(bruto),
    simuladoId,
    aberto: bruto.aberto === true,
    minimizado: bruto.minimizado === true,
    tentativa: normalizarTentativa(bruto.tentativa),
  };
}

function pontoNormalizado(bruto: unknown): PontoQuadroSalvo | null {
  if (!isRecord(bruto)) return null;
  if (typeof bruto.x !== 'number' || typeof bruto.y !== 'number') return null;
  if (!Number.isFinite(bruto.x) || !Number.isFinite(bruto.y)) return null;
  return {
    x: Math.min(1, Math.max(0, bruto.x)),
    y: Math.min(1, Math.max(0, bruto.y)),
  };
}

function normalizarTracos(bruto: unknown, limites: LimitesSessao): readonly TracoSalvo[] {
  if (!Array.isArray(bruto)) return [];
  const saida: TracoSalvo[] = [];
  let total = 0;
  for (const item of bruto) {
    if (saida.length >= limites.maxTracos || total >= limites.maxPontosTotal) break;
    if (!isRecord(item)) continue;
    const cor = (typeof item.cor === 'string' && CORES_QUADRO.has(item.cor) ? item.cor : 'tinta') as CorQuadroSalva;
    const pontos: PontoQuadroSalvo[] = [];
    const brutos = Array.isArray(item.pontos) ? item.pontos : [];
    for (const brutoPonto of brutos) {
      if (pontos.length >= limites.maxPontosPorTraco || total >= limites.maxPontosTotal) break;
      const ponto = pontoNormalizado(brutoPonto);
      if (!ponto) continue;
      pontos.push(ponto);
      total += 1;
    }
    if (pontos.length > 0) saida.push({ cor, pontos });
  }
  return saida;
}

function normalizarSecaoQuadro(bruto: unknown, limites: LimitesSessao): SecaoQuadroSessao | null {
  if (!isRecord(bruto)) return null;
  return {
    salvoEm: carimboDe(bruto),
    chaveQuestao: textoDe(bruto.chaveQuestao),
    aberto: bruto.aberto === true,
    cor: (typeof bruto.cor === 'string' && CORES_QUADRO.has(bruto.cor) ? bruto.cor : 'tinta') as CorQuadroSalva,
    ferramenta: (typeof bruto.ferramenta === 'string' && FERRAMENTAS_QUADRO.has(bruto.ferramenta) ? bruto.ferramenta : 'escrever') as FerramentaQuadroSalva,
    minimizado: bruto.minimizado === true,
    limparAoTrocar: bruto.limparAoTrocar === true,
    enunciadoFixo: bruto.enunciadoFixo !== false,
    enunciadoAlturaMaxima: bruto.enunciadoAlturaMaxima === true,
    textoReconhecido: textoDe(bruto.textoReconhecido).slice(0, limites.maxTextoReconhecido),
    tracos: normalizarTracos(bruto.tracos, limites),
  };
}

/**
 * Valida um retrato de sessão vindo de fora, seção por seção.
 *
 * @param raw documento bruto de disco ou de rede
 * @param limites cortes de tamanho da configuração
 * @returns documento válido, com seção inválida virando nula
 */
export function normalizeSessaoPainel(raw: unknown, limites: LimitesSessao): SessaoPainelDocumento {
  if (!isRecord(raw)) return documentoVazioSessao();
  return {
    versao: 1,
    mini: normalizarSecaoMini(raw.mini),
    custom: normalizarSecaoCustom(raw.custom),
    quadro: normalizarSecaoQuadro(raw.quadro, limites),
  };
}

function secaoMaisNova<T extends { readonly salvoEm: string }>(local: T | null, remoto: T | null): T | null {
  if (!remoto) return local;
  if (!local) return remoto;
  return remoto.salvoEm > local.salvoEm ? remoto : local;
}

/**
 * Funde dois retratos escolhendo a seção mais nova de cada uma.
 *
 * @param local documento deste aparelho
 * @param remoto documento vindo do servidor
 * @returns documento fundido
 */
export function fundirSessaoPainel(
  local: SessaoPainelDocumento | null,
  remoto: SessaoPainelDocumento | null,
): SessaoPainelDocumento {
  const base = local ?? documentoVazioSessao();
  const outro = remoto ?? documentoVazioSessao();
  return {
    versao: 1,
    mini: secaoMaisNova(base.mini, outro.mini),
    custom: secaoMaisNova(base.custom, outro.custom),
    quadro: secaoMaisNova(base.quadro, outro.quadro),
  };
}
