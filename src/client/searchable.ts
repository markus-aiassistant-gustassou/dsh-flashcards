import type { ChangeEvent, CSSProperties } from 'react';
import { getRuntime } from './runtime.ts';

export type OptionValue = string | number;

export interface SearchableOption {
  value: OptionValue;
  label: string;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  label: string;
  value: OptionValue;
  options: readonly SearchableOption[];
  onChange: (value: OptionValue) => void;
  placeholder: string;
  searchLabel: string;
  emptyMessage: string;
  clearLabel: string;
  disabled?: boolean;
  portal?: boolean;
}

export interface SearchableMultiSelectProps {
  label: string;
  values: readonly OptionValue[];
  options: readonly SearchableOption[];
  onChange: (values: OptionValue[]) => void;
  summary: (selected: readonly SearchableOption[]) => string;
  placeholder: string;
  searchLabel: string;
  emptyMessage: string;
  clearLabel: string;
  disabled?: boolean;
}

const searchableFieldStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4 };
const searchableLabelStyle: CSSProperties = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
const searchableTriggerStyle: CSSProperties = {
  minWidth: 160,
  width: '100%',
  minHeight: 32,
  padding: '6px 10px',
  textAlign: 'left',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-layer-1)',
  border: '1px solid var(--dsw-alias-border-l4)',
  borderRadius: 'var(--dsw-radius-md)',
  cursor: 'pointer',
};

const multiPanelStyle: CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  zIndex: 100,
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  width: 'min(360px, calc(100vw - 24px))',
  maxHeight: 320,
  overflow: 'auto',
  padding: 8,
  background: 'var(--dsw-alias-bg-layer-3)',
  border: '1px solid var(--dsw-alias-border-l2)',
  borderRadius: 'var(--dsw-radius-md)',
  boxShadow: 'var(--dsw-elevation-prominent)',
};
const multiOptionsStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, padding: '2px 0' };
const multiEmptyStyle: CSSProperties = { margin: 0, padding: '8px 2px', color: 'var(--dsw-alias-label-tertiary)', fontSize: 12.5 };
const multiFooterStyle: CSSProperties = { display: 'flex', justifyContent: 'flex-end', paddingTop: 2 };
const multiClearStyle: CSSProperties = {
  border: 0,
  background: 'transparent',
  color: 'var(--dsw-alias-state-business-primary)',
  cursor: 'pointer',
  fontSize: 12.5,
};

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

/** Filtra opcoes ignorando acento e caixa. */
export function filterOptions<T extends { label: string }>(options: readonly T[], query: string): T[] {
  const needle = normalizeSearchText(String(query ?? ''));
  if (needle === '') return [...options];
  return options.filter((option) => normalizeSearchText(String(option.label ?? '')).includes(needle));
}

// Selector unico pesquisavel, adaptado do asset da skill para o factory
// lazy-CJS. A busca ignora acento e caixa e o Menu nativo cuida do teclado.
export function SearchableSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  searchLabel,
  emptyMessage,
  clearLabel,
  disabled = false,
  portal = false,
}: SearchableSelectProps) {
  const { React, h, primitives } = getRuntime();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const selected = options.find((option) => option.value === value);
  const visible = filterOptions(options, query);
  const items = visible.map((option) => ({
    id: String(option.value),
    label: option.label,
    disabled: option.disabled === true,
  }));
  function close(): void {
    setOpen(false);
    setQuery('');
  }
  const anchor = h(
    'button',
    {
      type: 'button',
      'aria-label': label,
      'aria-haspopup': 'menu',
      'aria-expanded': open,
      disabled,
      onClick: () => {
        if (open) close();
        else {
          setQuery('');
          setOpen(true);
        }
      },
      style: searchableTriggerStyle,
    },
    selected === undefined ? placeholder : selected.label,
  );
  return h(
    'div',
    { style: searchableFieldStyle, 'data-searchable-select': true },
    h('span', { style: searchableLabelStyle }, label),
    h(primitives.Menu, {
      open,
      anchor,
      items,
      selectedId: selected === undefined ? undefined : String(selected.value),
      onSelect: (id: string) => {
        const next = options.find((option) => String(option.value) === id);
        if (next !== undefined) onChange(next.value);
        close();
      },
      onClose: close,
      search: {
        label: searchLabel,
        value: query,
        onChange: setQuery,
        clearLabel,
        emptyMessage,
      },
      maxVisibleRows: 10,
      portal,
      align: 'start',
      side: 'bottom',
    }),
  );
}

// Multi-select pesquisavel local (asset da skill), disponivel para campos
// com varios valores de uma lista; a selecao fica visivel por Checkbox.
export function SearchableMultiSelect({
  label,
  values,
  options,
  onChange,
  summary,
  placeholder,
  searchLabel,
  emptyMessage,
  clearLabel,
  disabled = false,
}: SearchableMultiSelectProps) {
  const { React, h, primitives } = getRuntime();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const selectedSet = new Set(values);
  const selectedOptions = options.filter((option) => selectedSet.has(option.value));
  const visible = filterOptions(options, query);
  function close(): void {
    setOpen(false);
    setQuery('');
  }
  React.useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event: PointerEvent): void {
      if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        close();
      }
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    inputRef.current?.focus();
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  function toggle(optionValue: OptionValue): void {
    const next = selectedSet.has(optionValue)
      ? values.filter((item) => item !== optionValue)
      : [...values, optionValue];
    onChange(next);
  }
  const trigger = h(
    'button',
    {
      type: 'button',
      'aria-label': label,
      'aria-haspopup': 'true',
      'aria-expanded': open,
      disabled,
      onClick: () => {
        if (open) close();
        else setOpen(true);
      },
      style: searchableTriggerStyle,
    },
    selectedOptions.length === 0 ? placeholder : summary(selectedOptions),
  );
  const panel = open
    ? h(
      'div',
      { role: 'group', 'aria-label': label, style: multiPanelStyle },
      h(primitives.Input, {
        ref: inputRef,
        value: query,
        onChange: (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
        placeholder: searchLabel,
        'aria-label': searchLabel,
      }),
      visible.length === 0
        ? h('p', { role: 'status', style: multiEmptyStyle }, emptyMessage)
        : h(
          'div',
          { style: multiOptionsStyle },
          visible.map((option) => h(primitives.Checkbox, {
            key: String(option.value),
            label: option.label,
            checked: selectedSet.has(option.value),
            disabled: option.disabled === true,
            onChange: () => toggle(option.value),
          })),
        ),
      h(
        'div',
        { style: multiFooterStyle },
        h(
          'button',
          {
            type: 'button',
            disabled: values.length === 0,
            onClick: () => onChange([]),
            style: multiClearStyle,
          },
          clearLabel,
        ),
      ),
    )
    : null;
  return h(
    'div',
    { ref: rootRef, style: { position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 }, 'data-searchable-multi-select': true },
    h('span', { style: searchableLabelStyle }, label),
    trigger,
    panel,
  );
}
