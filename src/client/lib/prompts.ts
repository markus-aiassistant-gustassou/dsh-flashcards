import { normalizeExplicacao } from '../../shared/anotacoes.ts';
import { defaultTag } from '../../shared/themes.ts';
import { causaTexto, defaultT, type Translator } from '../i18n.ts';
import type { Flashcard, ProgressRecord } from '../types.ts';

export interface PromptTheme {
  label: string;
  level: number;
  hits: number;
  misses: number;
}

export interface PromptError {
  card: Flashcard;
  rec: ProgressRecord;
}

export function montarPromptVariacao({
  card,
  tema,
  t = defaultT,
}: {
  card: Flashcard;
  tema?: PromptTheme | null;
  t?: Translator;
}): string {
  const tag = card.tag || defaultTag(card.materia, card.tema);
  const linhas = [
    t('promptVariationIntro'),
    '',
    t('promptVariationOriginal', { numero: card.numero, tag }),
    t('promptStatement', { texto: card.pergunta }),
    t('promptVariationAnswer', { texto: card.resposta }),
    '',
    t('promptVariationInstructions'),
    '',
    t('promptVariationRegister', { id: card.id }),
  ];
  if (tema) {
    linhas.push('', t('promptTopicContext', {
      level: tema.level,
      hits: tema.hits,
      misses: tema.misses,
    }));
  }
  return linhas.join('\n');
}

export function montarPromptDestravar({
  card,
  tema,
  motivo,
  erros,
  explicacao,
  t = defaultT,
}: {
  card: Flashcard;
  tema?: PromptTheme | null;
  motivo?: unknown;
  erros?: readonly PromptError[] | null;
  explicacao?: unknown;
  t?: Translator;
}): string {
  const linhas = [
    t('promptUnlockIntro'),
    '',
    t('promptQuestion', { texto: card.pergunta }),
    t('promptExpectedAnswer', { texto: card.resposta }),
    t('promptReasonMarked', {
      motivo: (typeof motivo === 'string' && causaTexto(t, motivo, 'title')) || t('promptReasonNone'),
    }),
  ];
  const escrito = normalizeExplicacao(explicacao);
  if (escrito) {
    linhas.push(t('promptMyAttempt', { texto: escrito.texto }));
  }
  if (tema) {
    linhas.push(t('promptTopicLine', {
      label: tema.label,
      level: tema.level,
      hits: tema.hits,
      misses: tema.misses,
    }));
  }
  if (Array.isArray(erros) && erros.length > 0) {
    linhas.push(t('promptLastErrors'));
    for (const item of erros) {
      const causa = item.rec.ultimaCausa
        ? t('promptErrorCause', { causa: causaTexto(t, item.rec.ultimaCausa, 'short') })
        : '';
      linhas.push(t('promptErrorLine', {
        numero: item.card.numero,
        pergunta: item.card.pergunta,
        motivo: causa,
      }));
    }
  }
  linhas.push(
    '',
    escrito ? t('promptUnlockWithWriting') : t('promptUnlockWithoutWriting'),
  );
  return linhas.join('\n');
}

export function montarPromptAjuda({
  card,
  tema,
  erros,
  explicacao,
  t = defaultT,
}: {
  card: Flashcard;
  tema?: PromptTheme | null;
  erros?: readonly PromptError[] | null;
  explicacao?: unknown;
  t?: Translator;
}): string {
  const tag = card.tag || defaultTag(card.materia, card.tema);
  const linhas = [
    t('promptHelpIntro'),
    '',
    t('promptQuestion', { texto: card.pergunta }),
    t('promptHelpExpected', { texto: card.resposta }),
  ];
  if (tema) {
    linhas.push(t('promptTopicLine', {
      label: tema.label,
      level: tema.level,
      hits: tema.hits,
      misses: tema.misses,
    }));
  } else {
    linhas.push(t('promptTopicSimple', { tag }));
  }
  if (Array.isArray(erros) && erros.length > 0) {
    linhas.push(t('promptLastErrors'));
    for (const item of erros) {
      const causa = item.rec.ultimaCausa
        ? t('promptErrorCause', { causa: causaTexto(t, item.rec.ultimaCausa, 'short') })
        : '';
      linhas.push(t('promptErrorLine', {
        numero: item.card.numero,
        pergunta: item.card.pergunta,
        motivo: causa,
      }));
    }
  }
  const escrito = normalizeExplicacao(explicacao);
  if (escrito) {
    linhas.push(t('promptHelpLastAttempt', { texto: escrito.texto }));
  }
  linhas.push('', t('promptHelpInstructions'));
  return linhas.join('\n');
}
