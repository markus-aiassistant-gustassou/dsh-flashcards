import type * as ReactTypes from 'react';
import type { ComponentType } from 'react';

export type PrimitiveProps = Record<string, unknown>;

/** Componentes nativos do DSH usados pelo painel. */
export interface DshPrimitives {
  readonly Button: ComponentType<PrimitiveProps>;
  readonly Tooltip: ComponentType<PrimitiveProps>;
  readonly Switch: ComponentType<PrimitiveProps>;
  readonly Checkbox: ComponentType<PrimitiveProps>;
  readonly Input: ComponentType<PrimitiveProps>;
  readonly Menu: ComponentType<PrimitiveProps>;
  readonly SegmentedTabs: ComponentType<PrimitiveProps>;
  readonly Modal: ComponentType<PrimitiveProps>;
  readonly Pill: ComponentType<PrimitiveProps>;
  readonly Tag: ComponentType<PrimitiveProps>;
  readonly SettingsValueField: ComponentType<PrimitiveProps>;
  readonly IconSettingsOutlineRegular: ComponentType<PrimitiveProps>;
}

export interface ClientRuntime {
  readonly React: typeof ReactTypes;
  readonly h: typeof ReactTypes.createElement;
  readonly primitives: DshPrimitives;
}

let currentRuntime: ClientRuntime | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Guarda o runtime recebido pelo carregador do DSH antes de qualquer renderizacao. */
export function initializeRuntime(requireModule: (specifier: string) => unknown): ClientRuntime {
  const reactValue = requireModule('react');
  const reactRecord = isRecord(reactValue) ? reactValue as Record<string, unknown> : {};
  const primitiveValue = requireModule('@deepseek-ai/dsh-client-ui-primitives/client') ?? {};
  const primitiveRecord = isRecord(primitiveValue) ? primitiveValue as Record<string, unknown> : {};
  currentRuntime = {
    React: reactRecord as unknown as typeof ReactTypes,
    h: reactRecord.createElement as unknown as typeof ReactTypes.createElement,
    primitives: primitiveRecord as unknown as DshPrimitives,
  };
  return currentRuntime;
}

/** Devolve o runtime ja inicializado; chamadas antes da fabrica sao erro de programacao. */
export function getRuntime(): ClientRuntime {
  if (!currentRuntime) {
    throw new Error('dsh-flashcards: runtime do cliente ainda nao inicializado');
  }
  if (typeof currentRuntime.h !== 'function') {
    throw new Error('dsh-flashcards: o modulo react do DSH nao oferece createElement');
  }
  if (!isRecord(currentRuntime.primitives)) {
    throw new Error('dsh-flashcards: os componentes nativos do DSH nao estao disponiveis');
  }
  return currentRuntime;
}
