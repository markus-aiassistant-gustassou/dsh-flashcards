import type { Dispatch, ReactElement, Ref, SetStateAction } from 'react';
import { EXPLICACAO_MAX } from '../../shared/anotacoes.ts';
import { CAUSAS, normalizeCause } from '../../shared/causas.ts';
import { config } from '../../shared/config.ts';
import { LEECH_AT, normalizeRecord, todayISO } from '../../shared/logic.ts';
import { defaultTag } from '../../shared/themes.ts';
import { causaTexto, contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos, VERDE, VERMELHO } from '../styles.ts';
import type { Explicacoes, Flashcard, ProgressRecord } from '../types.ts';
import { cardDica, cardDica2, cardPai, normalizeCustomCards, variacoesDoCartao } from '../lib/card-utils.ts';
import type { UpcomingEntry } from '../lib/card-utils.ts';
import { fmtDate } from '../lib/format.ts';
import { normalizeExplicacao } from '../../shared/anotacoes.ts';
import { normalizarAlternativas } from '../../shared/card-alternativas.ts';
import { quantasLacunas, renderizarTexto, trechosDoEnunciado, type KatexEngine } from '../lib/math.ts';
import { letraAlternativa } from '../lib/simulado-attempt.ts';
import { AlternativasDaQuestao } from './AlternativasDaQuestao.ts';
import { ImagemDoCartao } from './ImagemDoCartao.ts';
import { botao, botaoClaro } from './ui.ts';

export interface FilaDoDiaProps {
  current: Flashcard | null;
  pendentes: number;
  feitasHoje: number;
  limiteHoje: number;
  upcoming: readonly UpcomingEntry<Flashcard>[];
  today: string;
  extraToday: number;
  setExtraToday: Dispatch<SetStateAction<number>>;
  setNotice: (value: string) => void;
  adiantarUma: () => unknown;
  setCaixaSimulado: (value: boolean) => void;
  progress: Record<string, ProgressRecord>;
  cards: readonly Flashcard[];
  katex: KatexEngine | null;
  hint: number;
  setHint: (value: number) => void;
  revealed: boolean;
  setRevealed: (value: boolean) => void;
  alternativaSelecionada: number | null;
  selecionarAlternativa: (indice: number) => void;
  answer: (ok: boolean, causa?: string) => void;
  snooze: () => void;
  startSmallCard: (card: Flashcard) => void;
  explicacoes: Explicacoes;
  explicacaoRef: Ref<HTMLTextAreaElement>;
  cartaoRef: Ref<HTMLDivElement>;
  zone: string;
  lacunasVisiveis: boolean;
  setLacunasVisiveis: (value: boolean) => void;
  enviando: string;
  aoPedirAjuda: () => void;
  quadroAberto: boolean;
  alternarQuadro: () => void;
  ocultarEnunciado?: boolean;
  t?: Translator;
}

export function FilaDoDia(props: FilaDoDiaProps): ReactElement {
  const { h, primitives, React } = getRuntime();
  const {
    current, pendentes, feitasHoje, limiteHoje, upcoming, today,
    extraToday, setExtraToday, setNotice, adiantarUma, setCaixaSimulado,
    progress, cards, katex, hint, setHint, revealed, setRevealed,
    alternativaSelecionada, selecionarAlternativa,
    answer, snooze, startSmallCard, explicacoes, explicacaoRef, cartaoRef, zone,
    lacunasVisiveis, setLacunasVisiveis, enviando, aoPedirAjuda,
    quadroAberto, alternarQuadro, ocultarEnunciado,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const EXTRA_STEP = config.daily.extraStep;
  const botaoQuadro = botaoClaro(
    quadroAberto ? t('btnCloseBoard') : t('btnOpenBoard'),
    alternarQuadro,
  );
  const alternativas = current ? normalizarAlternativas(current.alternativas, current.correta) : null;
  const selecionada = alternativas !== null
    && alternativaSelecionada !== null
    && alternativaSelecionada >= 0
    && alternativaSelecionada < alternativas.alternativas.length
    ? alternativaSelecionada
    : null;
  const confirmada = alternativas !== null && revealed && selecionada !== null;
  const acertou = confirmada && alternativas !== null && selecionada === alternativas.correta;
  const mostrarAcertei = !confirmada || acertou;
  const mostrarChute = !confirmada || acertou;
  const mostrarMotivos = !confirmada || !acertou;
  const acoesRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!confirmada || !acoesRef.current || typeof acoesRef.current.querySelector !== 'function') return;
    const alvo = acoesRef.current.querySelector('[data-acao-principal="true"]') as HTMLElement | null;
    if (alvo && typeof alvo.focus === 'function') alvo.focus();
  }, [confirmada, revealed, current ? current.id : '']);

  let corpo;
  if (!current) {
    if (pendentes > 0) {
      corpo = h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo }, t('dailyCapTitle')),
        h('div', { style: estilos.meta },
          t(pendentes === 1 ? 'dailyCapBodyOne' : 'dailyCapBodyMany', {
            done: feitasHoje,
            limit: limiteHoje,
            pending: pendentes,
          })),
        h('div', { style: estilos.muted },
          t('dailyCapNote')),
        h('div', { style: { ...estilos.linha, marginTop: '10px' } },
          botaoClaro(t('btnReleaseMore', { step: EXTRA_STEP }), () => {
            setExtraToday((atual) => atual + EXTRA_STEP);
            setNotice(t('noticeMoreReviews', { step: EXTRA_STEP }));
          })));
    } else {
      const proxima = upcoming[0];
      corpo = h('div', { style: estilos.caixa },
        h('div', { style: estilos.subtitulo }, t('allDoneTitle')),
        h('div', { style: estilos.meta },
          proxima ? t('nextReviewLine', {
            date: fmtDate(proxima.nextDue, today),
            materia: proxima.card.materia,
            tema: proxima.card.tema,
          }) : t('noReviewScheduled')),
        h('div', { style: estilos.muted },
          t('allDoneHint')),
        h('div', { style: { ...estilos.linha, marginTop: '10px' } },
          botaoClaro(t('btnAdvanceOne'), () => { void adiantarUma(); }),
          botaoClaro(t('btnOpenMiniTest'), () => setCaixaSimulado(true))));
    }
  } else {
    const dica = cardDica(current);
    const dica2 = cardDica2(current);
    const lacunasNaPergunta = quantasLacunas(current.pergunta);
    const dicaVisivel = dica !== '' && (hint >= 1 || revealed);
    const dica2Visivel = dica2 !== '' && (hint >= 1 || revealed);
    const blocoDica = dicaVisivel
      ? h('div', { style: estilos.dica },
          h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
            dica2 !== '' ? t('hintLabel1') : t('hintLabelSingle')),
          h('div', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(dica, katex)))
      : null;
    const blocoDica2 = dica2Visivel
      ? h('div', { style: { ...estilos.dica, borderLeftColor: VERMELHO } },
          h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
            dica !== '' ? t('hintLabel2') : t('hintLabel2Single')),
          h('div', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(dica2, katex)))
      : null;

    const registro = normalizeRecord(progress[current.id]);
    const cartaoEmpacado = registro.streak >= LEECH_AT;
    const motivoOriginal = normalizeCause(current.causaOriginal);
    const pai = cardPai(cards, current);
    const variantes = variacoesDoCartao(cards, progress, current.id);
    const avisoEmpacado = cartaoEmpacado
      ? h('div', { style: estilos.avisoCartao },
          h('div', { style: { fontWeight: 600, marginBottom: '4px' } },
            t('leechWarnTitle', { count: registro.streak })),
          h('div', {},
            t('leechWarnBody')),
          h('div', { style: { marginTop: '8px' } },
            botaoClaro(t('btnCreateSmallCard'), () => startSmallCard(current))))
      : null;

    const ultimaExplicacao = normalizeExplicacao(explicacoes ? explicacoes[current.id] : null);
    const quando = ultimaExplicacao && typeof ultimaExplicacao.at === 'string' ? Date.parse(ultimaExplicacao.at) : NaN;
    const diaDaExplicacao = Number.isFinite(quando) ? todayISO(zone, new Date(quando)) : '';
    const explicacaoAnterior = ultimaExplicacao && diaDaExplicacao !== today ? ultimaExplicacao : null;

    const acoes = revealed
      ? h('div', { ref: acoesRef },
          confirmada && alternativas
            ? h('div', {
                'aria-live': 'polite',
                style: { marginTop: '12px', fontWeight: 600, color: acertou ? VERDE : VERMELHO },
              }, acertou
                ? t('customSimCorrect')
                : t('customSimWrong', { letter: letraAlternativa(alternativas.correta) }))
            : null,
          h('div', { style: estilos.resposta }, ...renderizarTexto(current.resposta, katex)),
          explicacaoAnterior
            ? h('div', { style: estilos.dica },
                h('div', { style: { fontWeight: 600, marginBottom: '4px' } }, t('lastTimeWrote')),
                h('div', { style: { whiteSpace: 'pre-wrap' } }, explicacaoAnterior.texto))
            : null,
          h('label', { style: { display: 'block', margin: '10px 0 0' } },
            h('div', { style: { ...estilos.muted, marginBottom: '4px' } },
              t('explanationLabel')),
            h('textarea', {
              ref: explicacaoRef,
              'aria-label': t('explanationLabel'),
              rows: 2,
              maxLength: EXPLICACAO_MAX,
              placeholder: t('explanationPlaceholder'),
              style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
            })),
          h('div', { style: estilos.linha },
            mostrarAcertei
              ? (confirmada
                  ? h(primitives.Button, {
                      variant: 'primary',
                      'data-acao-principal': 'true',
                      onClick: () => answer(true),
                    }, t('btnCorrect'))
                  : botao(t('btnCorrect'), VERDE, () => answer(true)))
              : null,
            mostrarChute ? botaoClaro(t('btnGuessed'), () => answer(false, 'chute')) : null,
            botaoClaro(enviando === 'ajuda' ? t('btnOpeningConversation') : t('btnAskHelp'), aoPedirAjuda),
            botaoClaro(t('btnSnooze'), snooze),
            botaoQuadro),
          mostrarMotivos
            ? h('div', { style: estilos.motivo },
                h('span', { style: estilos.muted }, t('wrongFor')),
                CAUSAS.filter((causa) => causa !== 'chute').map((causa, indice) => h(primitives.Button, {
                  key: causa,
                  variant: 'outline',
                  size: 'sm',
                  title: causaTexto(t, causa, 'title'),
                  ...(confirmada && !acertou && indice === 0 ? { 'data-acao-principal': 'true' } : {}),
                  onClick: () => answer(false, causa),
                }, causaTexto(t, causa, 'label'))))
            : null)
      : h('div', { style: estilos.linha },
          alternativas
            ? h(primitives.Button, {
                variant: 'primary',
                disabled: selecionada === null,
                onClick: () => setRevealed(true),
              }, t('btnConfirmAnswer'))
            : botao(t('btnShowAnswer'), AZUL, () => setRevealed(true)),
          hint < 1 && (dica !== '' || dica2 !== '')
            ? botaoClaro(dica !== '' && dica2 !== '' ? t('btnShowHintsPlural') : t('btnShowHintsSingle'), () => setHint(1))
            : null,
          lacunasNaPergunta > 0 && !lacunasVisiveis
            ? botaoClaro(lacunasNaPergunta === 1 ? t('btnShowGapOne') : t('btnShowGapMany'), () => setLacunasVisiveis(true))
            : null,
          botaoClaro(enviando === 'ajuda' ? t('btnOpeningConversation') : t('btnAskHelp'), aoPedirAjuda),
          botaoClaro(t('btnSnooze'), snooze),
          botaoQuadro);

    const marca = current.origem === 'chat' ? t('chatBadge') : '';
    const marcaMotivo = motivoOriginal ? t('originalCauseSuffix', { cause: causaTexto(t, motivoOriginal, 'short') }) : '';
    const marcaVariacao = pai ? t('variationOf', { number: pai.numero }) : '';
    corpo = h('div', { ref: cartaoRef, style: estilos.caixa },
      h('div', { style: estilos.meta }, current.materia + ' · ' + current.numero + marca + marcaMotivo + marcaVariacao),
      h('div', { style: estilos.tag }, current.tag || defaultTag(current.materia, current.tema)),
      ocultarEnunciado ? null : h(ImagemDoCartao, { imagem: current.imagem, t }),
      variantes.length > 0
        ? h('div', { style: { ...estilos.muted, marginBottom: '8px' } },
            t('variationsListPrefix') + variantes
              .map((item) => item.card.numero + (item.rec.answeredOn === null
                ? t('variationPendingSuffix')
                : t('variationAnsweredSuffix')))
              .join(', '))
        : null,
      avisoEmpacado,
      ocultarEnunciado ? null : h('div', { style: estilos.pergunta }, t('writeOnPaper'),
        ...trechosDoEnunciado(current.pergunta, katex, lacunasVisiveis || revealed, 'dia')),
      alternativas
        ? h(AlternativasDaQuestao, {
            alternativas: alternativas.alternativas,
            correta: alternativas.correta,
            selecionada,
            revelada: revealed,
            nome: 'dia-' + current.id,
            aoSelecionar: (indice: number) => {
              if (!revealed) selecionarAlternativa(indice);
            },
            katex,
            t,
          })
        : null,
      blocoDica,
      blocoDica2,
      acoes);
  }

  return corpo;
}
