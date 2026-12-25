export interface CollisionEventInput {
  id: string | number;
  title?: string;
  dueAt: string;
  effortLevel: string;
}

export type CollisionType = 'same-day' | 'rolling-7d';

export interface CollisionGroup {
  id: string;
  type: CollisionType;
  startDate: string;
  endDate: string;
  count: number;
  eventIds: (string | number)[];
}

interface ParsedHeavyEvent {
  id: string | number;
  dayIndex: number;
  dateStr: string;
  timestampMs: number;
}

const MS_PER_DAY = 86_400_000;
const ROLLING_WINDOW_MAX_DAY_DIFF = 6; // Inclusive 7-day calendar window (day 0..6)

function toUtcDayInfo(dueAt: string): {
  dayIndex: number;
  dateStr: string;
  timestampMs: number;
} | null {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueAt.trim());
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcMs = Date.UTC(year, month - 1, day);
    if (!Number.isFinite(utcMs)) return null;
    return {
      dayIndex: Math.floor(utcMs / MS_PER_DAY),
      dateStr: `${dateOnlyMatch[1]}-${dateOnlyMatch[2]}-${dateOnlyMatch[3]}`,
      timestampMs: utcMs,
    };
  }

  const parsed = new Date(dueAt);
  const ms = parsed.getTime();
  if (!Number.isFinite(ms)) return null;

  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const dayStartMs = Date.UTC(year, parsed.getUTCMonth(), parsed.getUTCDate());

  return {
    dayIndex: Math.floor(dayStartMs / MS_PER_DAY),
    dateStr: `${year}-${month}-${day}`,
    timestampMs: ms,
  };
}

/**
 * Detects any calendar day or rolling 7-day window containing 2+ `Heavy` events.
 * Returns deduplicated maximal collision groups sorted chronologically.
 */
export function detectCollisions(
  events: readonly CollisionEventInput[]
): CollisionGroup[] {
  const heavyEvents: ParsedHeavyEvent[] = [];

  for (const event of events) {
    if (event.effortLevel.trim().toLowerCase() !== 'heavy') {
      continue;
    }
    const dayInfo = toUtcDayInfo(event.dueAt);
    if (!dayInfo) {
      continue;
    }
    heavyEvents.push({
      id: event.id,
      dayIndex: dayInfo.dayIndex,
      dateStr: dayInfo.dateStr,
      timestampMs: dayInfo.timestampMs,
    });
  }

  if (heavyEvents.length < 2) {
    return [];
  }

  heavyEvents.sort((a, b) => a.timestampMs - b.timestampMs);

  // Collect maximal 7-day windows [i..j] with at least 2 heavy events.
  const maximalWindows: { startIdx: number; endIdx: number }[] = [];
  let right = 0;

  for (let left = 0; left < heavyEvents.length; left++) {
    while (
      right + 1 < heavyEvents.length &&
      heavyEvents[right + 1].dayIndex - heavyEvents[left].dayIndex <=
        ROLLING_WINDOW_MAX_DAY_DIFF
    ) {
      right++;
    }

    const count = right - left + 1;
    if (count >= 2) {
      const prev = maximalWindows[maximalWindows.length - 1];
      // Skip if this window is strictly contained inside the previous maximal window.
      if (!prev || right > prev.endIdx) {
        maximalWindows.push({ startIdx: left, endIdx: right });
      }
    }
  }

  return maximalWindows.map(({ startIdx, endIdx }) => {
    const slice = heavyEvents.slice(startIdx, endIdx + 1);
    const startDate = slice[0].dateStr;
    const endDate = slice[slice.length - 1].dateStr;
    const type: CollisionType = startDate === endDate ? 'same-day' : 'rolling-7d';

    return {
      id: `${type}:${startDate}:${endDate}`,
      type,
      startDate,
      endDate,
      count: slice.length,
      eventIds: slice.map((e) => e.id),
    };
  });
}
