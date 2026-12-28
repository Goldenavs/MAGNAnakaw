import { describe, expect, it } from 'vitest';
import { computeReadiness } from './readinessEngine';

describe('readinessEngine — computeReadiness', () => {
  it('computes a 50/50 weighted blend when both metrics have data', () => {
    expect(computeReadiness({ flashcardMasteryPct: 80, recentQuizAvgPct: 90 })).toBe(85);
    expect(computeReadiness({ flashcardMasteryPct: 75, recentQuizAvgPct: 80 })).toBe(78);
  });

  it('falls back to 100% of whichever metric has data', () => {
    expect(computeReadiness({ flashcardMasteryPct: 68, recentQuizAvgPct: null })).toBe(
      68
    );
    expect(computeReadiness({ flashcardMasteryPct: null, recentQuizAvgPct: 92 })).toBe(
      92
    );
    expect(
      computeReadiness({ flashcardMasteryPct: undefined, recentQuizAvgPct: 55 })
    ).toBe(55);
  });

  it('returns 0 when both metrics are null or undefined', () => {
    expect(computeReadiness({ flashcardMasteryPct: null, recentQuizAvgPct: null })).toBe(
      0
    );
    expect(
      computeReadiness({
        flashcardMasteryPct: undefined,
        recentQuizAvgPct: undefined,
      })
    ).toBe(0);
  });

  it('clamps out-of-range percentages to [0, 100]', () => {
    expect(computeReadiness({ flashcardMasteryPct: 140, recentQuizAvgPct: 120 })).toBe(
      100
    );
    expect(computeReadiness({ flashcardMasteryPct: -15, recentQuizAvgPct: null })).toBe(
      0
    );
  });
});
