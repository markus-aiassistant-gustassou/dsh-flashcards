import type { ReactElement } from 'react';
import { getRuntime } from '../runtime.ts';

export function RevisaoIcon({ size }: { size?: number }): ReactElement {
  const { h } = getRuntime();
  return h('svg', {
    viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
    style: { display: 'block' },
  },
    h('rect', { x: 3, y: 4, width: 13, height: 16, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M7 4.5 18 4.5 21 7.5 21 20 8 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }),
    h('path', { d: 'M7 9h5M7 12.5h5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })
  );
}
