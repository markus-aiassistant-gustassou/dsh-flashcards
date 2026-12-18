import { isRecord } from '../../shared/state-types.ts';

/** Le um servico do contexto do plugin sem presumir que ele existe. */
export function serviceOf(ctx: unknown, name: string): unknown {
  if (!isRecord(ctx) || typeof ctx.get !== 'function') return null;
  return ctx.get.call(ctx, name);
}
