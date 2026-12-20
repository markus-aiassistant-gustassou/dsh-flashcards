import type { AgentToolDefinition } from './dsh-types.ts';
import type { Store } from './store.ts';
import type { createSettings } from './settings.ts';
import { submitDifficulty } from './submit.ts';
import { submitResult } from './results.ts';
import { CAUSA_LABELS } from '../shared/logic.ts';
import { asObject, isCausa } from '../shared/state-types.ts';
import { REGRA_TAG } from './prompt.ts';
import { outputText, plural } from './tool-helpers.ts';

function causaLabel(causa: string): string {
  return isCausa(causa) ? CAUSA_LABELS[causa] : '';
}

/**
 * As ferramentas fecham sobre a loja e as preferencias desta aplicacao, em vez
 * de ler variaveis de modulo. Duas aplicacoes do plugin nao compartilham estado.
 *
 * @param deps loja, preferencias e atualizacao do retrato de temas
 * @returns ferramentas de escrita de dificuldades e resultados
 */
export function makeTools(
  {
    store,
    settings,
    refresh,
  }: {
    store: Store;
    settings: ReturnType<typeof createSettings>;
    refresh: () => Promise<void>;
  },
): AgentToolDefinition[] {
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
          alternativas: {
            type: 'array',
            items: { type: 'string' },
            minItems: 2,
            maxItems: 5,
            description: 'De 2 a 5 alternativas, na ordem em que devem aparecer no cartão. Uma delas precisa ser a correta.',
          },
          correta: {
            type: 'integer',
            minimum: 0,
            maximum: 4,
            description: 'Índice da alternativa correta, começando em zero.',
          },
          dica: { type: 'string', description: 'Opcional: a pista curta que o painel mostra antes da resposta. Uma ou duas frases que apontam o caminho, sem entregar o gabarito. Ate 400 caracteres.' },
          dica2: { type: 'string', description: 'Opcional: a segunda pista, mais perto da resolucao. Uma formula, o conceito-chave ou o primeiro passo. Ate 400 caracteres.' },
          tipo: {
            type: 'string',
            enum: ['questao_errada', 'tema_dificil', 'duvida', 'outro'],
            description: 'questao_errada para uma questao que ele errou; tema_dificil para um assunto que ele disse nao dominar.',
          },
          causa: {
            type: 'string',
            enum: ['conceito', 'conta', 'leitura', 'chute'],
            description: 'Opcional: por que ele errou. conceito para lacuna teorica, conta para erro de conta ou distracao, leitura para enunciado entendido errado, chute para acerto no chute contado como erro. Sem isso, o cartao guarda so a resolucao.',
          },
          referencia: { type: 'string', description: 'Opcional: prova, ano e numero da questao, ou o trecho da conversa.' },
          variacaoDe: { type: 'string', description: 'Opcional: o id do cartao original, quando esta dificuldade e uma variacao isomorfa criada para validar o conceito. A materia, o tema e a tag vem do original.' },
        },
        required: ['materia', 'tema', 'pergunta', 'resposta', 'tag', 'alternativas', 'correta'],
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
        render(_args: unknown, value: unknown) {
          const mensagem = outputText(value, 'mensagem', 'Dificuldade registrada na fila de revisao.');
          return [{ type: 'text', text: mensagem }];
        },
      },
      async execute(args: unknown) {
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
            + (result.card.causaOriginal ? ' Motivo: ' + causaLabel(result.card.causaOriginal) + '.' : ''),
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
        render(_args: unknown, value: unknown) {
          const mensagem = outputText(value, 'mensagem', 'Resultado do tema registrado.');
          return [{ type: 'text', text: mensagem }];
        },
      },
      async execute(args: unknown) {
        settings.refreshSync();
        if (!settings.submitFromChats) throw new Error(desligado);
        const result = await submitResult({ store, input: args });
        await refresh();
        const theme = result.theme;
        const partes: string[] = [];
        if (theme.hits > 0 || theme.misses > 0) {
          const entrada = asObject(args) ?? {};
          const acertos = Number(entrada.acertos) > 0 ? Number(entrada.acertos) : 0;
          const erros = Number(entrada.erros) > 0 ? Number(entrada.erros) : 0;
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
