export interface ComputeReadinessInput {
  flashcardMasteryPct: number | null | undefined;
  recentQuizAvgPct: number | null | undefined;
}

function normalizePct(value: number | null | undefined): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(100, Math.max(0, value));
}

/**
 * Computes subject/exam readiness (0–100):
 * - 50/50 weighted blend when both flashcard mastery and quiz average are present.
 * - Falls back to 100% of whichever metric has data.
 * - Returns 0 when neither metric has data.
 */
export function computeReadiness({
  flashcardMasteryPct,
  recentQuizAvgPct,
}: ComputeReadinessInput): number {
  const mastery = normalizePct(flashcardMasteryPct);
  const quiz = normalizePct(recentQuizAvgPct);

  if (mastery !== null && quiz !== null) {
    return Math.round(mastery * 0.5 + quiz * 0.5);
  }
  if (mastery !== null) {
    return Math.round(mastery);
  }
  if (quiz !== null) {
    return Math.round(quiz);
  }
  return 0;
}
