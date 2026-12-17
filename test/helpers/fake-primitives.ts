/** Componentes nativos falsos do DSH usados nos testes de renderização. */
import type { FakeReactApi } from './fake-react.ts';

type Children = unknown;

function kids(children: Children): unknown[] {
  if (children === undefined) return [];
  return Array.isArray(children) ? children : [children];
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function createFakePrimitives(React: FakeReactApi): Record<string, unknown> {
  const h = React.createElement as (
    type: unknown,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ) => unknown;

  const Button = (props: Record<string, unknown>): unknown => {
    const { variant = 'ghost', size = 'md', icon, className: _className, children, ...rest } = props;
    return h('button', {
      ...rest,
      type: rest.type || 'button',
      'data-variant': variant,
      'data-size': size,
    }, ...(icon ? [h('span', { 'data-icon': true }, icon)] : []), ...kids(children));
  };
  const Tooltip = (props: Record<string, unknown>): unknown => h('span', { 'data-tooltip': props.label }, ...kids(props.children));
  const Switch = (props: Record<string, unknown>): unknown => h('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': Boolean(props.checked),
    'aria-label': props.label,
    disabled: props.disabled,
    title: props.title,
    onClick: () => { if (!props.disabled && typeof props.onChange === 'function') (props.onChange as (v: boolean) => void)(!props.checked); },
  });
  const Checkbox = (props: Record<string, unknown>): unknown => h('label', {},
    h('input', {
      type: 'checkbox',
      checked: Boolean(props.checked),
      disabled: props.disabled,
      onChange: (event: { target: { checked: boolean } }) => {
        if (typeof props.onChange === 'function') (props.onChange as (v: boolean) => void)(event.target.checked);
      },
    }),
    props.label);
  const Input = (props: Record<string, unknown>): unknown => h('input', { type: 'text', ...props });
  const Menu = (props: Record<string, unknown>): unknown => {
    const ativo = props.open === true;
    const busca = ativo && props.search ? asRecord(props.search) : null;
    const lista = ativo ? asArray(props.items) : [];
    return h('div', { 'data-menu': ativo ? 'open' : 'closed' },
      props.anchor,
      busca
        ? h('input', {
          'aria-label': busca.label,
          value: busca.value,
          placeholder: busca.label,
          onChange: (event: { target: { value: string } }) => {
            if (typeof busca.onChange === 'function') (busca.onChange as (v: string) => void)(event.target.value);
          },
        })
        : null,
      ativo && busca && lista.length === 0 && busca.emptyMessage
        ? h('p', { role: 'status' }, busca.emptyMessage)
        : null,
      ativo
        ? h('div', { role: 'menu' }, ...lista.map((raw) => {
          const item = asRecord(raw);
          return h('button', {
            key: item.id,
            role: 'menuitem',
            disabled: item.disabled,
            onClick: () => {
              if (typeof props.onSelect === 'function') (props.onSelect as (id: unknown) => void)(item.id);
            },
          }, item.label);
        }))
        : null);
  };
  const SegmentedTabs = (props: Record<string, unknown>): unknown => h('div', {
    role: 'tablist',
    'aria-label': props.label,
  }, ...asArray(props.items).map((raw) => {
    const item = asRecord(raw);
    return h('button', {
      key: item.value,
      role: 'tab',
      id: item.id,
      'aria-selected': item.value === props.value,
      'aria-controls': item.panelId,
      onClick: () => {
        if (typeof props.onChange === 'function') (props.onChange as (v: unknown) => void)(item.value);
      },
    }, item.label);
  }));
  const Modal = (props: Record<string, unknown>): unknown => {
    if (!props.open) return null;
    return h('div', { role: 'dialog', 'aria-label': props.title },
      h('div', { 'data-modal-body': true }, ...kids(props.children)),
      props.footer ? h('div', { 'data-modal-footer': true }, ...kids(props.footer)) : null);
  };
  const Pill = (props: Record<string, unknown>): unknown => {
    const { active, className: _className, children, onClick, ...rest } = props;
    if (!onClick) return h('span', rest, kids(children));
    return h('button', {
      type: 'button',
      ...rest,
      'aria-pressed': rest['aria-pressed'] === undefined ? Boolean(active) : rest['aria-pressed'],
      onClick,
    }, ...kids(children));
  };
  const Tag = (props: Record<string, unknown>): unknown => {
    const { tone, children, ...rest } = props;
    return h('span', { 'data-tag-tone': tone || 'outline', ...rest }, ...kids(children));
  };
  const SettingsValueField = (props: Record<string, unknown>): unknown => h('div', { 'data-settings-value-field': true },
    h('label', { htmlFor: props.id }, props.label),
    h('input', {
      id: props.id,
      type: 'text',
      value: props.text,
      placeholder: props.placeholder || '',
      disabled: props.disabled,
      'aria-label': props.label,
      onChange: (event: { target: { value: string } }) => {
        if (typeof props.onEdit === 'function') (props.onEdit as (v: string) => void)(event.target.value);
      },
    }),
    props.invalid
      ? h('p', {}, props.invalidLabel)
      : (props.hint ? h('p', {}, props.hint) : null));
  const IconSettingsOutlineRegular = (): unknown => h('svg', { 'aria-hidden': true, 'data-icon': 'settings-outline' });
  const IconSettingsOutlineMedium = (): unknown => h('svg', { 'aria-hidden': true, 'data-icon': 'settings-outline' });
  return {
    Button,
    Tooltip,
    Switch,
    Checkbox,
    Input,
    Menu,
    SegmentedTabs,
    Modal,
    Pill,
    Tag,
    SettingsValueField,
    IconSettingsOutlineRegular,
    IconSettingsOutlineMedium,
  };
}
