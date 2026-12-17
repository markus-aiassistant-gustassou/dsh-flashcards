import { addDays, intervalFor, isValidTimeZone, normalizeRecord, toISODate, todayISO, DEFAULT_TIME_ZONE } from './logic-agenda.ts';
import { asObject, type ProgressRecord, type RespreadState } from './state-types.ts';

// ---------------- reescrita dos vencimentos antigos ----------------
//
// Versao 0.7.0 mudou a escada. Os registros gravados antes disso nao sabem o
// dia exato da ultima resposta nem o motivo, mas sabem o carimbo e a etapa.
// A reescrita recalcula a data pela regra nova e nunca antecipa uma revisao:
// vale sempre a data mais tarde entre a gravada e a calculada.

/** Dia local de um carimbo ISO. */
function localDayOf(iso: unknown, zone: string, fallback: string): string {
  if (typeof iso !== 'string' || iso === '') return fallback;
  const instant = new Date(iso);
  if (!Number.isFinite(instant.getTime())) return fallback;
  return todayISO(zone, instant);
}

function answerDay(iso: string): string | null {
  return toISODate(iso);
}

export interface RespreadChange {
  id: string;
  before: string | null;
  after: string | null;
}

/**
 * Recalcula `nextDue`, `streak`, `causas` e `answeredOn` dos registros
 * anteriores a 0.7.0. A marca de registro antigo e `answeredOn` vazio, entao
 * rodar de novo nao muda nada.
 *
 * @param {object} state
 * @param {{ zone?: string, today?: string }} [options]
 */
export function respread(
  state: unknown,
  options: { zone?: unknown; today?: unknown } = {},
): { state: RespreadState; changes: RespreadChange[] } {
  const zone = isValidTimeZone(options.zone) ? options.zone : DEFAULT_TIME_ZONE;
  const today = toISODate(options.today) || todayISO(zone);
  const source = asObject(state) ?? {};
  const progress = asObject(source.progress) ?? {};
  const out: Record<string, ProgressRecord> = {};
  const changes: RespreadChange[] = [];

  for (const id of Object.keys(progress)) {
    const rec = normalizeRecord(progress[id]);
    const answered = rec.answeredOn !== null
      || rec.nextDue !== null
      || rec.stage > 0
      || rec.hits > 0
      || rec.misses > 0
      || rec.at !== '';
    if (rec.answeredOn !== null || !answered) {
      out[id] = rec;
      continue;
    }
    const anchor = localDayOf(rec.at, zone, today);
    const computed = rec.stage === 0
      ? addDays(anchor, 1)
      : addDays(anchor, intervalFor(rec.stage - 1, id, anchor));
    const nextDue = rec.nextDue && rec.nextDue > computed ? rec.nextDue : computed;
    const next: ProgressRecord = {
      stage: rec.stage,
      hits: rec.hits,
      misses: rec.misses,
      nextDue,
      at: rec.at,
      streak: rec.streak,
      causas: rec.causas,
      ultimaCausa: rec.ultimaCausa,
      answeredOn: answerDay(anchor),
    };
    out[id] = next;
    if (next.nextDue !== rec.nextDue) changes.push({ id, before: rec.nextDue, after: next.nextDue });
  }

  return {
    state: { ...source, progress: out },
    changes,
  };
}
