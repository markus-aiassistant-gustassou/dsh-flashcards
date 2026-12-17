import type { AgentToolDefinition } from './dsh-types.ts';
import type { Store } from './store.ts';
import type { createSettings } from './settings.ts';
import type { Causa } from '../shared/causas.ts';
import type { DiagnosticoRow } from '../shared/logic.ts';
import { CAUSAS, CAUSA_LABELS, allCards, summarize, todayISO } from '../shared/logic.ts';
import { themeKey } from '../shared/themes.ts';
import { asObject } from '../shared/state-types.ts';
import { outputText, plural } from './tool-helpers.ts';

/** Compara nomes de tema sem acento e sem caixa. */
function semAcento(texto: unknown): string {
  return String(texto === undefined || texto === null ? '' : texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Ferramenta de leitura do painel. O agente ja escrevia; sem esta, ele nao
 * tinha como responder "o que vence hoje?" sem conhecer o comando de linha.
 * E so leitura: o interruptor do envio nao desliga a consulta.
 *
 * @param deps loja e preferencias do plugin
 * @returns definicao da ferramenta consultar_flashcards
 */
export function makeReadTool(
  {
    store,
    settings,
  }: {
    store: Store;
    settings: ReturnType<typeof createSettings>;
  },
): AgentToolDefinition {
  const tipos = ['resumo', 'hoje', 'tema', 'diagnostico'];

  function motivoTexto(causas: Partial<Record<Causa, number>> | null | undefined): string {
    const partes: string[] = [];
    for (const key of CAUSAS) {
      const n = Number(causas?.[key]) || 0;
      if (n > 0) partes.push(n + ' ' + (n === 1 ? CAUSA_LABELS[key] : CAUSA_LABELS[key] + 's'));
    }
    return partes.join(', ');
  }

  function linhaDeMateria(row: DiagnosticoRow): string {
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
      render(_args: unknown, value: unknown) {
        const texto = outputText(value, 'texto', 'Painel de flashcards consultado.');
        return [{ type: 'text', text: texto }];
      },
    },
    async execute(args: unknown) {
      settings.refreshSync();
      const entrada = asObject(args) ?? {};
      const tipo = typeof entrada.tipo === 'string' && tipos.includes(entrada.tipo) ? entrada.tipo : 'resumo';
      const pedido = Number(entrada.limite);
      const limite = Number.isInteger(pedido) && pedido >= 1 && pedido <= 20 ? pedido : 5;
      const hoje = todayISO(settings.timeZone);
      const state = await store.read();
      const resumo = summarize(state, hoje, { limit: settings.dailyLimit });
      const linhas: string[] = [];
      let encontrado = true;

      if (tipo === 'hoje') {
        linhas.push('Hoje (' + hoje + '): ' + resumo.dueCount + ' vencidos, '
          + resumo.queueToday.length + ' na fila, teto de ' + resumo.limit + ', '
          + resumo.reviewsToday + ' já revisados.');
        if (resumo.dueToday.length === 0) {
          const proximo = resumo.upcoming[0];
          linhas.push('Nenhum cartão vencido. A próxima revisão é '
            + (proximo ? proximo.nextDue + ' (' + proximo.numero + ')' : 'não agendada') + '.');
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
          if (parecidos.length === 1) {
            const unico = parecidos[0];
            if (unico) row = unico;
          } else if (parecidos.length > 1) {
            encontrado = false;
            linhas.push('Mais de um tema parece com "' + procurado + '":');
            for (const item of parecidos) linhas.push('- ' + item.label + ' (nível ' + item.level + ' de 5)');
            linhas.push('Peça o nome exato e consulte de novo.');
          }
        }
        if (row) {
          const tema = row;
          linhas.push('Tema ' + tema.label + ': nível ' + tema.level + ' de 5, '
            + tema.hits + ' acertos, ' + tema.misses + ' erros, '
            + plural(tema.cards, 'cartão', 'cartões') + ', ' + tema.due + ' vencendo hoje.');
          const motivos = motivoTexto(tema.causas);
          if (motivos !== '') linhas.push('Motivos dos erros: ' + motivos + '.');
          const vencendoIds = new Set(resumo.dueToday.map((card) => card.id));
          const doTema = allCards(state)
            .filter((card) => themeKey(card.tag || '') === tema.key && vencendoIds.has(card.id))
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
          const erros = resumo.leeches.filter((item) => item.tag && themeKey(item.tag) === tema.key).slice(0, 3);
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
