export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewFlashcardInput {
  easeFactor: number;
  intervalDays: number;
  rating: SrsRating;
  now?: Date | string | number;
}

export interface ReviewFlashcardResult {
  easeFactor: number;
  intervalDays: number;
  nextReviewAt: string;
}

const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const MS_PER_DAY = 86_400_000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolveNowMs(now: Date | string | number | undefined): number {
  if (now === undefined) {
    return Date.now();
  }
  const date = now instanceof Date ? now : new Date(now);
  const ms = date.getTime();
  if (!Number.isFinite(ms)) {
    throw new Error('Invalid `now` timestamp provided to reviewFlashcard');
  }
  return ms;
}

export function reviewFlashcard({
  easeFactor,
  intervalDays,
  rating,
  now,
}: ReviewFlashcardInput): ReviewFlashcardResult {
  const currentEase =
    Number.isFinite(easeFactor) && easeFactor >= MIN_EASE_FACTOR
      ? easeFactor
      : DEFAULT_EASE_FACTOR;
  const currentInterval =
    Number.isFinite(intervalDays) && intervalDays > 0 ? Math.floor(intervalDays) : 0;

  let nextEase = currentEase;
  let nextInterval: number;

  switch (rating) {
    case 'again': {
      nextInterval = 1;
      nextEase = Math.max(MIN_EASE_FACTOR, currentEase - 0.2);
      break;
    }
    case 'hard': {
      nextInterval =
        currentInterval <= 0 ? 1 : Math.max(1, Math.round(currentInterval * 1.2));
      nextEase = Math.max(MIN_EASE_FACTOR, currentEase - 0.15);
      break;
    }
    case 'good': {
      if (currentInterval <= 0) {
        nextInterval = 1;
      } else if (currentInterval === 1) {
        nextInterval = 6;
      } else {
        nextInterval = Math.max(1, Math.round(currentInterval * currentEase));
      }
      nextEase = currentEase;
      break;
    }
    case 'easy': {
      if (currentInterval <= 0) {
        nextInterval = 4;
      } else if (currentInterval === 1) {
        nextInterval = 8;
      } else {
        const goodInterval = Math.round(currentInterval * currentEase);
        nextInterval = Math.max(
          goodInterval + 1,
          Math.round(currentInterval * currentEase * 1.3)
        );
      }
      nextEase = Math.max(MIN_EASE_FACTOR, currentEase + 0.15);
      break;
    }
  }

  const nowMs = resolveNowMs(now);
  const nextReviewAt = new Date(nowMs + nextInterval * MS_PER_DAY).toISOString();

  return {
    easeFactor: round2(nextEase),
    intervalDays: nextInterval,
    nextReviewAt,
  };
}
