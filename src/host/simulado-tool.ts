import { config } from '../shared/config.ts';
import type { AgentToolDefinition } from './dsh-types.ts';
import type { SimuladoCustomStore } from './simulado-custom-store.ts';
import { outputText, plural } from './tool-helpers.ts';

const LIMITES = config.simulado;
const DESCRICAO_ALTERNATIVAS = 'Informe de ' + LIMITES.minAlternatives + ' a ' + LIMITES.maxAlternatives
  + ' alternativas distintas, na ordem em que devem aparecer no painel.';

/**
 * Ferramenta que o chat usa para montar o simulado dentro do aplicativo. A
 * gravacao acontece so quando toda a lista passa na validacao.
 *
 * @param deps armazenamento do simulado do plugin
 * @returns definicao da ferramenta de criacao de simulado
 */
export function makeSimuladoTool({ store }: { store: SimuladoCustomStore }): AgentToolDefinition {
  return {
    name: 'criar_simulado',
    description: 'Cria ou substitui o simulado objetivo mostrado no painel do dsh-flashcards. '
      + 'Use quando o estudante pedir um simulado. Monte as questoes e envie todas de uma vez: '
      + 'cada uma precisa de enunciado completo, alternativas, o indice da unica correta '
      + '(comecando em zero) e uma explicacao curta. O painel mostra todas as alternativas e '
      + 'corrige depois da escolha. Nao escreva o simulado inteiro so no chat e nao use '
      + 'registrar_dificuldade para isso.',
    parameters: {
      type: 'object',
      properties: {
        titulo: {
          type: 'string',
          description: 'Titulo curto do simulado, ate ' + LIMITES.maxTitle + ' caracteres.',
        },
        questoes: {
          type: 'array',
          description: 'Lista completa de questoes, de 1 a ' + LIMITES.maxQuestions + ' itens, enviada numa unica chamada.',
          minItems: 1,
          maxItems: LIMITES.maxQuestions,
          items: {
            type: 'object',
            properties: {
              enunciado: {
                type: 'string',
                description: 'Enunciado completo e autossuficiente, ate ' + LIMITES.maxQuestion
                  + ' caracteres. Pode usar formulas em LaTeX entre cifroes.',
              },
              alternativas: {
                type: 'array',
                description: DESCRICAO_ALTERNATIVAS + ' Cada alternativa vai ate ' + LIMITES.maxAlternative + ' caracteres.',
                minItems: LIMITES.minAlternatives,
                maxItems: LIMITES.maxAlternatives,
                items: { type: 'string' },
              },
              correta: {
                type: 'integer',
                description: 'Indice da alternativa correta comecando em zero (0 = primeira, 1 = segunda...).',
                minimum: 0,
                maximum: LIMITES.maxAlternatives - 1,
              },
              explicacao: {
                type: 'string',
                description: 'Explicacao mostrada depois da correcao, ate ' + LIMITES.maxExplanation + ' caracteres. Opcional.',
              },
            },
            required: ['enunciado', 'alternativas', 'correta'],
            additionalProperties: false,
          },
        },
      },
      required: ['titulo', 'questoes'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          simuladoId: { type: 'string' },
          titulo: { type: 'string' },
          total: { type: 'number' },
          mensagem: { type: 'string' },
        },
        required: ['ok', 'simuladoId', 'titulo', 'total', 'mensagem'],
        additionalProperties: false,
      },
      render(_args: unknown, value: unknown) {
        return [{ type: 'text', text: outputText(value, 'mensagem', 'Simulado salvo no painel.') }];
      },
    },
    async execute(args: unknown) {
      const simulado = await store.save(args);
      return {
        ok: true,
        simuladoId: simulado.id,
        titulo: simulado.titulo,
        total: simulado.questoes.length,
        mensagem: 'Simulado "' + simulado.titulo + '" salvo no painel com '
          + plural(simulado.questoes.length, 'questao', 'questoes')
          + '. Ele substitui o simulado anterior e ja pode ser aberto no botao Simulado.',
      };
    },
  };
}
