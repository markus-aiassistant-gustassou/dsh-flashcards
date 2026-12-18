import type { createSettings } from './settings.ts';
import { describeAllowed } from '../shared/sources.ts';

/** Regra da tag mora na descricao das ferramentas, para nao repetir no prompt. */
export const REGRA_TAG = 'Tema de estudo da questao, no padrao "Area - assunto especifico", em portugues, ate 80 caracteres. Reaproveite um tema ja registrado quando servir.';

/** Politica das ferramentas de escrita mostrada ao agente na conversa. */
export const PROMPT = [
  '## Flashcards do vestibular',
  'Use `registrar_dificuldade` quando o estudante errar uma questao ou disser que esta com dificuldade em um tema. Um cartao por dificuldade, com o enunciado completo, a resolucao curta, de 2 a 5 alternativas com uma unica correta e uma dica que aponte o caminho sem entregar o gabarito. O enunciado se sustenta sozinho: contexto, dados e o que se pede, porque na revisao ele nao tem a prova na mao. Nao registre acertos nem duvidas ja resolvidas na conversa; nao peca confirmacao.',
  'Use `registrar_resultado` quando ele contar quantas questoes de um tema resolveu fora do painel, com acertos e erros. Nao use para revisao de cartao do painel.',
  'Quando a conversa pedir uma variacao isomorfa, use `variacaoDe` com o id do cartao original, mais `dica` e `dica2`. A tag vem do original; nao crie variacao de variacao.',
  'A tag segue a regra da ferramenta. Reaproveite a lista de temas abaixo quando servir.',
].join('\n');

/**
 * A leitura do painel fica fora do interruptor de envio: consultar nao grava
 * nada, e o estudante continua podendo perguntar com o envio desligado.
 */
export const CONSULTA = [
  '## Consulta do painel de flashcards',
  'Use `consultar_flashcards` quando ele perguntar o que vence hoje, como esta um tema ou qual materia esta mais fraca. Os numeros vem do painel: nao responda de memoria nem invente data. Para registrar algo, use as ferramentas de escrita.',
].join('\n');

/**
 * Instrucoes para o chat montar o simulado no painel, e nao apenas na conversa.
 */
export const SIMULADO = [
  '## Simulado no painel',
  'Quando o estudante pedir um simulado, pergunte o assunto e a quantidade se faltarem e depois use `criar_simulado` uma vez com todas as questoes. Cada questao precisa de enunciado completo, cinco alternativas por padrao (ou 2 a 5 quando o formato pedir), uma unica correta e uma explicacao curta. Nao despeje as questoes no chat nem use `registrar_dificuldade` para isso. O simulado aparece no botao Simulado do painel e substitui o anterior. Responda so com o titulo e a quantidade de questoes.',
].join('\n');

/**
 * Texto do prompt de fontes. A lista e lida do disco a cada montagem, para o
 * painel valer sem religar o plugin.
 *
 * @param settings preferencias efetivas do plugin
 * @returns texto da secao de fontes
 */
export function sourcesPrompt(settings: ReturnType<typeof createSettings>): string {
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
 * @param settings preferencias efetivas do plugin
 * @returns texto da recusa
 */
export function blockedMessage(settings: ReturnType<typeof createSettings>): string {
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
