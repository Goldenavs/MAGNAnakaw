import { describe, expect, it } from 'vitest';
import { reviewFlashcard } from './srsEngine';

describe('srsEngine — reviewFlashcard (SM-2)', () => {
  const fixedNow = '2026-03-15T12:00:00.000Z';

  it('handles first review (intervalDays = 0) across all four ratings', () => {
    const again = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 0,
      rating: 'again',
      now: fixedNow,
    });
    const hard = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 0,
      rating: 'hard',
      now: fixedNow,
    });
    const good = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 0,
      rating: 'good',
      now: fixedNow,
    });
    const easy = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 0,
      rating: 'easy',
      now: fixedNow,
    });

    expect(again).toEqual({
      easeFactor: 2.3,
      intervalDays: 1,
      nextReviewAt: '2026-03-16T12:00:00.000Z',
    });
    expect(hard).toEqual({
      easeFactor: 2.35,
      intervalDays: 1,
      nextReviewAt: '2026-03-16T12:00:00.000Z',
    });
    expect(good).toEqual({
      easeFactor: 2.5,
      intervalDays: 1,
      nextReviewAt: '2026-03-16T12:00:00.000Z',
    });
    expect(easy).toEqual({
      easeFactor: 2.65,
      intervalDays: 4,
      nextReviewAt: '2026-03-19T12:00:00.000Z',
    });
  });

  it('progresses intervals correctly on subsequent reviews (SM-2: 1 -> 6 -> 6 * EF)', () => {
    const step2 = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 1,
      rating: 'good',
      now: fixedNow,
    });
    expect(step2.intervalDays).toBe(6);
    expect(step2.easeFactor).toBe(2.5);
    expect(step2.nextReviewAt).toBe('2026-03-21T12:00:00.000Z');

    const step3 = reviewFlashcard({
      easeFactor: step2.easeFactor,
      intervalDays: step2.intervalDays,
      rating: 'good',
      now: fixedNow,
    });
    expect(step3.intervalDays).toBe(15); // round(6 * 2.5)
    expect(step3.nextReviewAt).toBe('2026-03-30T12:00:00.000Z');
  });

  it('maintains strict monotonicity across ratings for mature cards', () => {
    const again = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 10,
      rating: 'again',
      now: fixedNow,
    });
    const hard = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 10,
      rating: 'hard',
      now: fixedNow,
    });
    const good = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 10,
      rating: 'good',
      now: fixedNow,
    });
    const easy = reviewFlashcard({
      easeFactor: 2.5,
      intervalDays: 10,
      rating: 'easy',
      now: fixedNow,
    });

    expect(again.intervalDays).toBe(1);
    expect(hard.intervalDays).toBe(12);
    expect(good.intervalDays).toBe(25);
    expect(easy.intervalDays).toBeGreaterThan(good.intervalDays);

    expect(again.easeFactor).toBeLessThan(hard.easeFactor);
    expect(hard.easeFactor).toBeLessThan(good.easeFactor);
    expect(good.easeFactor).toBeLessThan(easy.easeFactor);
  });

  it('never drops easeFactor below the SM-2 floor of 1.3', () => {
    const result = reviewFlashcard({
      easeFactor: 1.35,
      intervalDays: 5,
      rating: 'again',
      now: fixedNow,
    });

    expect(result.easeFactor).toBe(1.3);
    expect(result.intervalDays).toBe(1);
  });
});
