/**
 * Metade de host do dsh-flashcards.
 *
 * O painel vive no navegador; esta metade guarda o progresso no disco, serve a
 * rota do painel e, quando o modo esta ligado, oferece ao agente as ferramentas
 * que registram uma dificuldade nova e as questões resolvidas fora do painel. As
 * ferramentas so aparecem nas conversas que rodam dentro das pastas
 * configuradas, hoje a pasta de estudos escolhida no painel.
 */
import path from 'node:path';
import { createStore } from './lib/store.js';
import { createHandler, PREFIX } from './lib/route.js';
import { dataDir, legacyStateFile } from './lib/paths.js';
import { createSettings } from './lib/settings.js';
import { normalizeRoots, matchesWorkspace } from './lib/workspace.js';
import { submitDifficulty } from './lib/submit.js';
import { submitResult } from './lib/results.js';
import { normalizeThemes, themeKey } from './lib/themes.js';
import { DEFAULT_TIME_ZONE, CAUSA_LABELS, allCards, isValidTimeZone, summarize, todayISO } from './lib/logic.js';
import { describeAllowed, isAllowedUrl, normalizeDomain } from './lib/sources.js';
import { recordBlocked } from './lib/sources-log.js';

export const name = 'dsh-flashcards';
export const inject = ['webServer', 'connection', 'systemPrompt', 'tools', 'agents'];

// A regra da tag mora na descricao das ferramentas. O prompt fica so com a
// politica que uma descricao isolada nao consegue dizer, para nao repetir texto.
const REGRA_TAG = 'Tema de estudo da questao, no padrao "Area - assunto especifico", em portugues, ate 80 caracteres. Reaproveite um tema ja registrado quando servir.';

const PROMPT = [
  '## Flashcards do vestibular',
  'Use `registrar_dificuldade` quando o estudante errar uma questao ou disser que esta com dificuldade em um tema. Um cartao por dificuldade, com o enunciado completo, a resolucao curta e uma dica que aponte o caminho sem entregar o gabarito. O enunciado se sustenta sozinho: contexto, dados e o que se pede, porque na revisao ele nao tem a prova na mao. Nao registre acertos nem duvidas ja resolvidas na conversa; nao peca confirmacao.',
  'Use `registrar_resultado` quando ele contar quantas questoes de um tema resolveu fora do painel, com acertos e erros. Nao use para revisao de cartao do painel.',
  'Quando a conversa pedir uma variacao isomorfa, use `variacaoDe` com o id do cartao original, mais `dica` e `dica2`. A tag vem do original; nao crie variacao de variacao.',
  'A tag segue a regra da ferramenta. Reaproveite a lista de temas abaixo quando servir.',
].join('\n');

// A leitura do painel fica fora do interruptor de envio: consultar nao grava
// nada, e o estudante continua podendo perguntar com o envio desligado.
const CONSULTA = [
  '## Consulta do painel de flashcards',
  'Use `consultar_flashcards` quando ele perguntar o que vence hoje, como esta um tema ou qual materia esta mais fraca. Os numeros vem do painel: nao responda de memoria nem invente data. Para registrar algo, use as ferramentas de escrita.',
].join('\n');

/**
 * Ferramentas cuja leitura passa pela lista de fontes. A escolha e explicita:
 * uma ferramenta nova que baixe pagina precisa ser acrescentada aqui.
 */
const GUARDED_TOOLS = new Set(['web_fetch', 'modlens_read_image']);

/**
 * A URL que a chamada tentaria abrir, ou vazio quando a ferramenta nao e de
 * leitura (ou e leitura de arquivo local, no caso da imagem).
 *
 * @param {{ name?: string, arguments?: unknown }} exec
 * @returns {string}
 */
function guardedUrlOf(exec) {
  if (!exec || typeof exec !== 'object' || !GUARDED_TOOLS.has(exec.name)) return '';
  const args = exec.arguments;
  if (!args || typeof args !== 'object') return '';
  if (exec.name === 'web_fetch') return typeof args.url === 'string' ? args.url : '';
  const value = typeof args.path === 'string' ? args.path : '';
  return /^https?:\/\//i.test(value) ? value : '';
}

/**
 * Texto do prompt. A lista e lida do disco a cada montagem, para o painel
 * valer sem religar o plugin.
 *
 * @param {ReturnType<typeof createSettings>} settings
 * @returns {string}
 */
function sourcesPrompt(settings) {
  const domains = settings.allowedDomains;
  const lista = describeAllowed(domains, 20);
  if (!settings.sourcesEnabled) {
    return [
      '## Fontes de consulta da pasta',
      lista === ''
        ? 'Nenhuma fonte de consulta está liberada no painel do dsh-flashcards.'
        : 'Prefira estas fontes de estudo: ' + lista + '. A trava está desligada, mas a recomendação continua.',
    ].join('\n');
  }
  const linhas = ['## Fontes de consulta da pasta'];
  if (lista === '') {
    linhas.push('A lista de fontes está vazia. Nada pode ser aberto nesta conversa até o estudante adicionar domínios no painel do dsh-flashcards, em Fontes de consulta.');
  } else {
    linhas.push('Ao pesquisar ou abrir páginas nesta conversa, use apenas estas fontes: ' + lista + '.');
    linhas.push('Resultado de busca é pista, não fonte: só cite o que você abriu em uma página da lista.');
    linhas.push('Se uma leitura for bloqueada, não tente contornar por outro caminho.');
    if (settings.allowSourceRequests) {
      linhas.push('Quando a fonte parecer legítima e faltar na lista, chame `liberar_fonte` com o domínio e o motivo; o estudante autoriza. Se a autorização for recusada ou indisponível, não insista: diga que o site pode ser liberado no painel do dsh-flashcards, em Fontes de consulta.');
    } else {
      linhas.push('Para uma fonte nova, peça ao estudante para adicioná-la no painel do dsh-flashcards, em Fontes de consulta.');
    }
  }
  linhas.push('Se a busca não trouxer nada nessas fontes, diga que não encontrou material nas fontes liberadas, em vez de completar com suposição.');
  return linhas.join('\n');
}

/**
 * Mensagem devolvida ao modelo quando a leitura e barrada. Ela lista o que
 * pode ser aberto e o caminho para liberar o resto, para o agente nao ficar
 * tentando URLs aleatorias em loop.
 *
 * @param {ReturnType<typeof createSettings>} settings
 * @returns {string}
 */
function blockedMessage(settings) {
  const domains = settings.allowedDomains;
  if (!Array.isArray(domains) || domains.length === 0) {
    return 'A lista de fontes está vazia. Nada pode ser aberto até o estudante adicionar domínios no painel do dsh-flashcards, em Fontes de consulta.';
  }
  const pedido = settings.allowSourceRequests
    ? 'Para liberar um site, chame a ferramenta liberar_fonte com o domínio e o motivo; o estudante autoriza. Se a aprovação não estiver disponível nesta sessão, peça para adicionar o domínio no painel do dsh-flashcards, em Fontes de consulta.'
    : 'Para liberar um site, peça ao estudante para adicionar o domínio no painel do dsh-flashcards, em Fontes de consulta.';
  return 'Fonte bloqueada pela lista de fontes da pasta de estudos. Só é permitido abrir: '
    + describeAllowed(domains) + '. ' + pedido;
}

/**
 * A trava em si. Roda antes de qualquer ferramenta e so age nas ferramentas de
 * leitura. Desligada no painel, deixa passar.
 *
 * @param {{
 *   settings: ReturnType<typeof createSettings>,
 *   dir: string,
 * }} deps
 */
function makeSourcesGuard({ settings, dir }) {
  return function guard(exec) {
    const url = guardedUrlOf(exec);
    if (url === '') return undefined;
    settings.refreshSync();
    if (!settings.sourcesEnabled) return undefined;
    if (isAllowedUrl(url, settings.allowedDomains)) return undefined;
    let host = '';
    try {
      host = new URL(url).hostname;
    } catch (error) {
      // URL sem host: a recusa ja acontece pela regra, o log so nao ganha linha
    }
    if (host !== '') recordBlocked(dir, { host, url }).catch(() => {});
    return blockedMessage(settings);
  };
}

/**
 * O pedido de liberacao passa por aprovacao do estudante. Um dominio invalido
 * e recusado antes, e um dominio que ja esta na lista segue direto.
 *
 * @param {{ settings: ReturnType<typeof createSettings> }} deps
 */
function makeSourceRequestGate({ settings }) {
  return async function ask(exec, next) {
    if (!exec || typeof exec !== 'object' || exec.name !== 'liberar_fonte') return next();
    settings.refreshSync();
    const args = exec.arguments && typeof exec.arguments === 'object' ? exec.arguments : {};
    const parsed = normalizeDomain(args.dominio);
    if (!parsed.ok) return { kind: 'deny', reason: 'Domínio inválido: ' + parsed.motivo + '.' };
    if (settings.allowedDomains.includes(parsed.domain)) return next();
    const motivo = typeof args.motivo === 'string' ? args.motivo.trim() : '';
    const motivoTexto = motivo === '' ? 'sem motivo informado' : motivo;
    return {
      kind: 'ask',
      reason: 'liberar ' + parsed.domain + ' nas fontes de consulta: ' + motivoTexto,
      displayReason: {
        en: 'Allow "' + parsed.domain + '" in the study sources? ' + motivoTexto,
        pt: 'Liberar "' + parsed.domain + '" nas fontes de consulta? ' + motivoTexto,
      },
    };
  };
}

function plural(quantidade, singular, pluralForm) {
  return quantidade + ' ' + (quantidade === 1 ? singular : pluralForm);
}

/** Compara nomes de tema sem acento e sem caixa. */
function semAcento(texto) {
  return String(texto === undefined || texto === null ? '' : texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * As ferramentas fecham sobre a loja e as preferencias desta aplicacao, em vez
 * de ler variaveis de modulo. Duas aplicacoes do plugin nao compartilham estado.
 *
 * @param {{
 *   store: ReturnType<typeof createStore>,
 *   settings: ReturnType<typeof createSettings>,
 *   refresh: () => Promise<void>,
 * }} deps
 */
function makeTools({ store, settings, refresh }) {
  const desligado = 'o envio pelo chat esta desligado no painel do dsh-flashcards';

  return [
    {
      name: 'registrar_dificuldade',
      description: 'Registra na fila de revisao uma dificuldade do estudante do vestibular, seja uma questao que ele errou, seja um tema que ele disse estar dificil. Use uma vez por dificuldade, com a tag do tema, o enunciado completo, a resolucao curta e uma dica que ajude a lembrar o caminho sem entregar o gabarito. O enunciado e o texto que ele vai reler meses depois: carregue o contexto, os dados e a pergunta, sem resumir para "o que a questao pede". Nao use para acertos nem para duvidas ja resolvidas.',
      parameters: {
        type: 'object',
        properties: {
          materia: { type: 'string', description: 'Materia do vestibular, por exemplo Matematica, Historia ou Fisica.' },
          tema: { type: 'string', description: 'Assunto especifico, por exemplo Porcentagem, Atenas ou Espelho plano.' },
          tag: {
            type: 'string',
            description: REGRA_TAG + ' Exemplo: Quimica organica - ligacoes covalentes.',
          },
          pergunta: { type: 'string', description: 'Enunciado completo e autossuficiente da questao, do jeito que ele vai reler na revisao: a situacao ou o texto-base em uma ou duas frases, os dados numericos, os nomes e a pergunta no fim. Quem abre o cartao nao tem a prova na mao, entao nao resuma nem escreva so o assunto. Ate 2000 caracteres.' },
          resposta: { type: 'string', description: 'A resolucao curta e o gabarito que ele pode conferir no papel.' },
          dica: { type: 'string', description: 'Opcional: a pista curta que o painel mostra antes da resposta. Uma ou duas frases que apontam o caminho, sem entregar o gabarito. Ate 400 caracteres.' },
          dica2: { type: 'string', description: 'Opcional: a segunda pista, mais perto da resolucao. Uma formula, o conceito-chave ou o primeiro passo. Ate 400 caracteres.' },
          tipo: {
            type: 'string',
            enum: ['questao_errada', 'tema_dificil', 'duvida', 'outro'],
            description: 'questao_errada para uma questao que ele errou; tema_dificil para um assunto que ele disse nao dominar.',
          },
          causa: {
            type: 'string',
            enum: ['conceito', 'conta', 'leitura'],
            description: 'Opcional: por que ele errou. conceito para lacuna teorica, conta para erro de conta ou distracao, leitura para enunciado entendido errado. Sem isso, o cartao guarda so a resolucao.',
          },
          referencia: { type: 'string', description: 'Opcional: prova, ano e numero da questao, ou o trecho da conversa.' },
          variacaoDe: { type: 'string', description: 'Opcional: o id do cartao original, quando esta dificuldade e uma variacao isomorfa criada para validar o conceito. A materia, o tema e a tag vem do original.' },
        },
        required: ['materia', 'tema', 'pergunta', 'resposta', 'tag'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            cardId: { type: 'string' },
            total: { type: 'number' },
            mensagem: { type: 'string' },
          },
          required: ['ok', 'cardId', 'total', 'mensagem'],
          additionalProperties: false,
        },
        render(args, value) {
          const mensagem = value && typeof value.mensagem === 'string'
            ? value.mensagem
            : 'Dificuldade registrada na fila de revisao.';
          return [{ type: 'text', text: mensagem }];
        },
      },
      async execute(args) {
        settings.refreshSync();
        if (!settings.submitFromChats) throw new Error(desligado);
        const result = await submitDifficulty({ store, input: args });
        await refresh();
        return {
          ok: true,
          cardId: result.card.id,
          total: result.total,
          mensagem: (result.card.variacaoDe
            ? 'Variacao registrada para o cartao ' + (result.parentNumero || result.card.variacaoDe) + '. '
              + 'Ela entra na fila como revisao normal e move o nivel do tema.'
            : 'Dificuldade registrada na fila: ' + result.card.materia + ' - ' + result.card.tema
              + '. Tema: ' + result.card.tag + '. A fila tem ' + result.total + ' cartoes extras.')
            + (result.card.causaOriginal ? ' Motivo: ' + CAUSA_LABELS[result.card.causaOriginal] + '.' : ''),
        };
      },
    },
    {
      name: 'registrar_resultado',
      description: 'Registra no placar de um tema as questoes que o estudante resolveu fora dos flashcards. Use quando ele contar quantas acertou ou errou de um assunto, informando a tag do tema. Cada acerto sobe um nivel e cada erro desce um, de 0 a 5. Nao use para a revisao de um cartao do painel, que se registra sozinha.',
      parameters: {
        type: 'object',
        properties: {
          tag: {
            type: 'string',
            description: REGRA_TAG,
          },
          acertos: {
            type: 'integer',
            minimum: 0,
            maximum: 20,
            description: 'Quantas questoes desse tema ele acertou nesta rodada. Inteiro de 0 a 20.',
          },
          erros: {
            type: 'integer',
            minimum: 0,
            maximum: 20,
            description: 'Quantas questoes desse tema ele errou nesta rodada. Inteiro de 0 a 20.',
          },
          referencia: {
            type: 'string',
            description: 'Opcional: prova, lista, ano e numero das questoes, ou o trecho da conversa.',
          },
        },
        required: ['tag'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            tema: { type: 'string' },
            nivel: { type: 'number' },
            acertos: { type: 'number' },
            erros: { type: 'number' },
            mensagem: { type: 'string' },
          },
          required: ['ok', 'tema', 'nivel', 'acertos', 'erros', 'mensagem'],
          additionalProperties: false,
        },
        render(args, value) {
          const mensagem = value && typeof value.mensagem === 'string'
            ? value.mensagem
            : 'Resultado do tema registrado.';
          return [{ type: 'text', text: mensagem }];
        },
      },
      async execute(args) {
        settings.refreshSync();
        if (!settings.submitFromChats) throw new Error(desligado);
        const result = await submitResult({ store, input: args });
        await refresh();
        const theme = result.theme;
        const partes = [];
        if (theme.hits > 0 || theme.misses > 0) {
          const acertos = Number(args && args.acertos) > 0 ? Number(args.acertos) : 0;
          const erros = Number(args && args.erros) > 0 ? Number(args.erros) : 0;
          if (acertos > 0) partes.push(plural(acertos, 'acerto', 'acertos'));
          if (erros > 0) partes.push(plural(erros, 'erro', 'erros'));
        }
        const detalhe = partes.length > 0 ? ' (' + partes.join(' e ') + ' nesta rodada)' : '';
        return {
          ok: true,
          tema: theme.label,
          nivel: theme.level,
          acertos: theme.hits,
          erros: theme.misses,
          mensagem: 'Tema ' + theme.label + ': nível ' + theme.level + ' de 5' + detalhe + '.',
        };
      },
    },
  ];
}

/**
 * Ferramenta de leitura do painel. O agente ja escrevia; sem esta, ele nao
 * tinha como responder "o que vence hoje?" sem conhecer o comando de linha.
 * E so leitura: o interruptor do envio nao desliga a consulta.
 */
function makeReadTool({ store, settings }) {
  const tipos = ['resumo', 'hoje', 'tema', 'diagnostico'];

  function motivoTexto(causas) {
    const partes = [];
    for (const key of ['conceito', 'conta', 'leitura']) {
      const n = Number(causas && causas[key]) || 0;
      if (n > 0) partes.push(n + ' ' + (n === 1 ? CAUSA_LABELS[key] : CAUSA_LABELS[key] + 's'));
    }
    return partes.join(', ');
  }

  function linhaDeMateria(row) {
    const taxa = row.taxa === null ? 'sem dados' : Math.round(row.taxa * 100) + '%';
    return '- ' + row.materia + ': ' + taxa + ' (' + row.acertos + ' acertos, ' + row.erros + ' erros), '
      + plural(row.cartoes, 'cartão', 'cartões') + ', ' + row.pendentes + ' para hoje';
  }

  return {
    name: 'consultar_flashcards',
    description: 'Lê o painel de flashcards do estudante: o que vence hoje, o placar de acertos e erros, os motivos, o nível de cada tema e o acerto por matéria. Use quando ele perguntar o que revisar hoje, como está um assunto ou qual matéria está mais fraca. É só leitura; para registrar, use registrar_dificuldade ou registrar_resultado. Não invente número quando a ferramenta não foi chamada.',
    parameters: {
      type: 'object',
      properties: {
        tipo: {
          type: 'string',
          enum: tipos,
          description: 'resumo para o panorama do painel, hoje para a fila do dia, tema para um assunto específico e diagnostico para a taxa de acerto por matéria. Padrão: resumo.',
        },
        tag: {
          type: 'string',
          description: 'Nome do tema, exato ou aproximado. Só é usado com tipo "tema".',
        },
        limite: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          description: 'Quantas linhas listar em cada bloco. Padrão 5.',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          tipo: { type: 'string' },
          encontrado: { type: 'boolean' },
          texto: { type: 'string' },
        },
        required: ['ok', 'tipo', 'encontrado', 'texto'],
        additionalProperties: false,
      },
      render(args, value) {
        const texto = value && typeof value.texto === 'string' ? value.texto : 'Painel de flashcards consultado.';
        return [{ type: 'text', text: texto }];
      },
    },
    async execute(args) {
      settings.refreshSync();
      const entrada = args && typeof args === 'object' ? args : {};
      const tipo = tipos.includes(entrada.tipo) ? entrada.tipo : 'resumo';
      const pedido = Number(entrada.limite);
      const limite = Number.isInteger(pedido) && pedido >= 1 && pedido <= 20 ? pedido : 5;
      const hoje = todayISO(settings.timeZone);
      const state = await store.read();
      const resumo = summarize(state, hoje, { limit: settings.dailyLimit });
      const linhas = [];
      let encontrado = true;

      if (tipo === 'hoje') {
        linhas.push('Hoje (' + hoje + '): ' + resumo.dueCount + ' vencidos, '
          + resumo.queueToday.length + ' na fila, teto de ' + resumo.limit + ', '
          + resumo.reviewsToday + ' já revisados.');
        if (resumo.dueToday.length === 0) {
          linhas.push('Nenhum cartão vencido. A próxima revisão é '
            + (resumo.upcoming[0] ? resumo.upcoming[0].nextDue + ' (' + resumo.upcoming[0].numero + ')' : 'não agendada') + '.');
        } else {
          linhas.push('Fila de hoje:');
          for (const card of resumo.dueToday.slice(0, limite)) {
            linhas.push('- ' + card.numero + ' · ' + card.materia + ' · ' + card.tema);
          }
        }
        if (resumo.backlog > 0) linhas.push(resumo.backlog + ' ficam para os próximos dias, porque o teto do dia já foi atingido.');
        if (resumo.variacoesPendentes.length > 0) {
          linhas.push('Variações prontas: '
            + resumo.variacoesPendentes.slice(0, limite).map((item) => item.numero + ' (de ' + item.paiNumero + ')').join(', ') + '.');
        }
      } else if (tipo === 'tema') {
        const procurado = String(entrada.tag || '').trim();
        const chave = themeKey(procurado);
        let row = resumo.themes.find((item) => item.key === chave) || null;
        if (!row && procurado !== '') {
          const alvo = semAcento(procurado);
          const parecidos = resumo.themes
            .filter((item) => semAcento(item.label).includes(alvo) || alvo.includes(semAcento(item.label)))
            .slice(0, limite);
          if (parecidos.length === 1) row = parecidos[0];
          else if (parecidos.length > 1) {
            encontrado = false;
            linhas.push('Mais de um tema parece com "' + procurado + '":');
            for (const item of parecidos) linhas.push('- ' + item.label + ' (nível ' + item.level + ' de 5)');
            linhas.push('Peça o nome exato e consulte de novo.');
          }
        }
        if (row) {
          linhas.push('Tema ' + row.label + ': nível ' + row.level + ' de 5, '
            + row.hits + ' acertos, ' + row.misses + ' erros, '
            + plural(row.cards, 'cartão', 'cartões') + ', ' + row.due + ' vencendo hoje.');
          const motivos = motivoTexto(row.causas);
          if (motivos !== '') linhas.push('Motivos dos erros: ' + motivos + '.');
          const vencendoIds = new Set(resumo.dueToday.map((card) => card.id));
          const doTema = allCards(state)
            .filter((card) => themeKey(card.tag || '') === row.key && vencendoIds.has(card.id))
            .slice(0, limite);
          if (doTema.length > 0) {
            linhas.push('Vencendo hoje neste tema:');
            for (const card of doTema) {
              // O host so conhece o rotulo dos 11 cartoes de base; o enunciado
              // completo vive no painel.
              const resumoDoCartao = typeof card.pergunta === 'string' && card.pergunta !== ''
                ? card.pergunta.slice(0, 140)
                : card.tema || card.numero;
              linhas.push('- ' + card.numero + ': ' + resumoDoCartao);
            }
          }
          const erros = resumo.leeches.filter((item) => item.tag && themeKey(item.tag) === row.key).slice(0, 3);
          if (erros.length > 0) {
            linhas.push('Cartões empacados neste tema: ' + erros.map((item) => item.numero).join(', ') + '.');
          }
        } else if (encontrado) {
          encontrado = false;
          linhas.push('Não encontrei esse tema no painel.');
          const parecidos = resumo.themes.slice(0, limite).map((item) => item.label);
          if (parecidos.length > 0) linhas.push('Temas registrados: ' + parecidos.join(' · ') + '.');
        }
      } else if (tipo === 'diagnostico') {
        linhas.push('Acerto por matéria em ' + hoje + ' (inclui revisão, simulado e resultado relatado):');
        if (resumo.porMateria.length === 0) linhas.push('Nenhum cartão cadastrado.');
        for (const row of resumo.porMateria.slice(0, limite)) linhas.push(linhaDeMateria(row));
      } else {
        linhas.push('Painel de flashcards em ' + hoje + '.');
        linhas.push('Cartões: ' + resumo.total + ' · vencendo hoje: ' + resumo.dueCount
          + ' · na fila: ' + resumo.queueToday.length + ' de teto ' + resumo.limit
          + (resumo.backlog > 0 ? ' · ' + resumo.backlog + ' para os próximos dias' : '') + '.');
        linhas.push('Placar: ' + resumo.hits + ' acertos e ' + resumo.misses + ' erros'
          + (resumo.arquivados > 0 ? ' · ' + plural(resumo.arquivados, 'arquivado', 'arquivados') : '') + '.');
        const motivos = motivoTexto(resumo.causas);
        if (motivos !== '') linhas.push('Motivos: ' + motivos + '.');
        if (resumo.themes.length > 0) {
          linhas.push('Temas mais fracos:');
          for (const row of resumo.themes.slice(0, limite)) {
            linhas.push('- ' + row.label + ': nível ' + row.level + ' de 5, ' + row.hits + ' acertos, '
              + row.misses + ' erros, ' + row.due + ' vencendo hoje');
          }
        }
        const piores = resumo.porMateria.filter((row) => row.taxa !== null).slice(0, 3);
        if (piores.length > 0) {
          linhas.push('Matérias mais fracas:');
          for (const row of piores) linhas.push(linhaDeMateria(row));
        }
      }

      return { ok: true, tipo, encontrado, texto: linhas.join('\n') };
    },
  };
}

/**
 * Ferramenta que pede ao estudante para liberar um dominio novo. O pedido de
 * aprovacao em si mora em makeSourceRequestGate; aqui so a gravacao acontece,
 * depois do "permitir".
 *
 * @param {{ settings: ReturnType<typeof createSettings> }} deps
 */
function makeSourceTool({ settings }) {
  return {
    name: 'liberar_fonte',
    description: 'Pede autorização ao estudante e, se ele permitir, acrescenta um domínio à lista de fontes de consulta da pasta de estudos. Use quando uma leitura legítima for bloqueada pela lista, com o domínio e o motivo. Não use para domínio que já está liberado nem para abrir a lista inteira.',
    parameters: {
      type: 'object',
      properties: {
        dominio: {
          type: 'string',
          description: 'Domínio ou URL a liberar, por exemplo brasilescola.uol.com.br. Não use caminho, asterisco nem sufixo genérico.',
        },
        motivo: {
          type: 'string',
          description: 'Por que esta fonte é necessária, em uma frase curta. Aparece no pedido de autorização.',
        },
      },
      required: ['dominio', 'motivo'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          domain: { type: 'string' },
          total: { type: 'number' },
          mensagem: { type: 'string' },
        },
        required: ['ok', 'domain', 'total', 'mensagem'],
        additionalProperties: false,
      },
      render(args, value) {
        const mensagem = value && typeof value.mensagem === 'string'
          ? value.mensagem
          : 'Fonte de consulta liberada.';
        return [{ type: 'text', text: mensagem }];
      },
    },
    async execute(args) {
      settings.refreshSync();
      if (!settings.sourcesEnabled) {
        throw new Error('a trava de fontes está desligada no painel do dsh-flashcards');
      }
      if (!settings.allowSourceRequests) {
        throw new Error('o pedido de liberação pelo chat está desligado no painel do dsh-flashcards');
      }
      const parsed = normalizeDomain(args && args.dominio);
      if (!parsed.ok) throw new Error('Domínio inválido: ' + parsed.motivo + '.');
      if (settings.allowedDomains.includes(parsed.domain)) {
        return {
          ok: true,
          domain: parsed.domain,
          total: settings.allowedDomains.length,
          mensagem: 'O domínio ' + parsed.domain + ' já está liberado.',
        };
      }
      const saved = await settings.setAllowedDomains([...settings.allowedDomains, parsed.domain]);
      return {
        ok: true,
        domain: parsed.domain,
        total: saved.allowedDomains.length,
        mensagem: 'Domínio ' + parsed.domain + ' liberado. A lista tem '
          + saved.allowedDomains.length + ' fontes de consulta.',
      };
    },
  };
}

/**
 * @param {unknown} config
 */
function pickTimeZone(config) {
  const fromConfig = config && typeof config.timeZone === 'string' ? config.timeZone : '';
  const fromEnv = process.env.DSH_FLASHCARDS_TZ || '';
  if (isValidTimeZone(fromConfig)) return fromConfig;
  if (isValidTimeZone(fromEnv)) return fromEnv;
  return DEFAULT_TIME_ZONE;
}

export function apply(ctx, config = {}) {
  const dir = dataDir();
  const imagesDir = path.join(dir, 'images');
  const vendorDir = path.join(import.meta.dirname, 'vendor', 'katex');
  const settings = createSettings(dir);

  // A semente entra antes de qualquer persistencia assincrona do apply, para
  // a gravacao do fuso nao apagar a pasta na memoria.
  const rawRoots = config && config.workspaceRoots;
  const configRoots = normalizeRoots(Array.isArray(rawRoots) ? rawRoots : rawRoots ? [rawRoots] : []);
  // A pasta do patch e so a semente da primeira execucao. Depois disso quem
  // manda e a escolha guardada em settings.json.
  settings.seedWorkspaceRoots(configRoots);
  if (settings.workspaceRoots.length === 0) {
    console.warn('[dsh-flashcards] workspaceRoots vazio: a ferramenta nao sera oferecida em nenhuma conversa');
  }

  const timeZone = pickTimeZone(config);
  // A loja recebe o fuso antes de existir porque o backup diario usa o dia
  // local de estudo, nao o fuso do processo.
  const stateStore = createStore(dir, { legacyFile: legacyStateFile(), timeZone });
  if (settings.timeZone !== timeZone) {
    settings.setTimeZone(timeZone).catch(() => {});
  }

  // A lista de temas do prompt e um retrato em memoria: o texto do prompt e
  // sincrono e o disco e assincrono. Atualiza ao prender a conversa e depois de
  // cada gravacao, incluindo a que vem do painel.
  let themeLines = '';
  async function refreshThemeCache() {
    try {
      const state = await stateStore.read();
      const themes = normalizeThemes(state ? state.themes : null);
      const rows = Object.keys(themes)
        .map((key) => themes[key])
        .sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? 1 : -1))
        .slice(0, 20)
        .map((rec) => '- ' + rec.label + ' (nivel ' + rec.level + ' de 5)');
      themeLines = rows.length === 0
        ? ''
        : '\n\nTemas ja registrados. Reaproveite o nome exato quando servir:\n' + rows.join('\n');
    } catch (error) {
      themeLines = '';
    }
  }

  // A rota usa a mesma checagem de Host, Origin e cookie assinado que o resto
  // da interface. Sem o servico de conexao, cai na checagem de origem local.
  const connection = ctx.connection;
  const guard = connection && typeof connection.requestRejection === 'function'
    ? (req) => connection.requestRejection({ headers: req.headers })
    : null;

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    handler: createHandler({
      store: stateStore,
      settings,
      guard,
      onStateSaved: () => refreshThemeCache(),
      imagesDir,
      vendorDir,
      dataDir: dir,
    }),
  }));

  const tools = makeTools({ store: stateStore, settings, refresh: refreshThemeCache });
  const readTool = makeReadTool({ store: stateStore, settings });
  const sourceTool = makeSourceTool({ settings });
  const sourcesGuard = makeSourcesGuard({ settings, dir });
  const sourceRequestGate = makeSourceRequestGate({ settings });
  const attached = new Set();

  function attach(agent) {
    if (!agent || typeof agent.id !== 'string' || attached.has(agent.id)) return;
    const cwd = agent.session && agent.session.header ? agent.session.header.cwd : undefined;
    if (!matchesWorkspace(cwd, settings.workspaceRoots)) return;
    attached.add(agent.id);

    const detach = agent.ctx.effect(() => {
      const offPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:dificuldades',
        order: 4000,
        text: () => {
          settings.refreshSync();
          return settings.submitFromChats ? PROMPT + themeLines : '';
        },
      });
      // A politica de fontes nao depende do envio de cartoes: sao coisas
      // diferentes, e desligar uma nao pode afrouxar a outra.
      const offSourcesPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:fontes',
        order: 4001,
        text: () => {
          settings.refreshSync();
          return sourcesPrompt(settings);
        },
      });
      const offTools = tools.map((tool) => agent.ctx.tools.register(tool, {
        when: () => {
          settings.refreshSync();
          return settings.submitFromChats;
        },
      }));
      const offConsultaPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:consulta',
        order: 4002,
        text: () => CONSULTA,
      });
      const offReadTool = agent.ctx.tools.register(readTool, { when: () => true });
      const offSourceTool = agent.ctx.tools.register(sourceTool, {
        when: () => {
          settings.refreshSync();
          return settings.sourcesEnabled && settings.allowSourceRequests;
        },
      });
      const offGuard = agent.ctx.tools.guard(sourcesGuard);
      const offAsk = agent.ctx.on('tools/pre-execute', sourceRequestGate);
      return () => {
        offAsk();
        offGuard();
        offSourceTool();
        offReadTool();
        offConsultaPrompt();
        for (const off of offTools) off();
        offSourcesPrompt();
        offPrompt();
      };
    });

    refreshThemeCache();

    // Quando o plugin e desligado, as inscricoes feitas no contexto do agente
    // tambem precisam sair, mesmo que a conversa continue aberta.
    ctx.effect(() => () => detach());
  }

  ctx.on('agent/created', ({ agent }) => {
    attach(agent);
  });
  ctx.on('agent/disposed', ({ agent }) => {
    attached.delete(agent.id);
  });
  for (const agent of ctx.agents.list()) attach(agent);
}
