import type { AcademicStatus } from './gwaEngine';

export interface PointBudgetAssessment {
  scoreEarned: number;
  scoreMax: number;
}

export interface PointBudgetCategory {
  id?: string | number;
  name: string;
  weightPercent: number;
  assessments: readonly PointBudgetAssessment[];
}

export interface CategoryBudgetBreakdown {
  id?: string | number;
  name: string;
  weightPercent: number;
  currentPct: number | null;
  earnedWeight: number;
  isGraded: boolean;
}

export interface PointBudgetResult {
  currentPct: number;
  currentGrade: number;
  ceilingPct: number;
  ceilingGrade: number;
  floorPct: number;
  floorGrade: number;
  gradedWeight: number;
  remainingWeight: number;
  totalWeight: number;
  status: AcademicStatus;
  categories: CategoryBudgetBreakdown[];
}

const MIN_GRADE = 1.0;
const PASSING_GRADE = 3.0;
const MAX_GRADE = 5.0;
const PASSING_PCT = 60;
const EPSILON = 1e-9;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * CIT-U 1.0–5.0 percentage-to-grade transmutation:
 * - 0%   -> 1.0
 * - 60%  -> 3.0 (passing)
 * - 100% -> 5.0 (highest)
 * Linear interpolation below and above 60%, clamped to [1.0, 5.0] and rounded to 0.1.
 */
export function percentToGrade(pct: number): number {
  if (!Number.isFinite(pct)) {
    return MIN_GRADE;
  }

  const clampedPct = clamp(pct, 0, 100);
  let rawGrade: number;

  if (clampedPct >= PASSING_PCT) {
    rawGrade =
      PASSING_GRADE +
      ((clampedPct - PASSING_PCT) / (100 - PASSING_PCT)) * (MAX_GRADE - PASSING_GRADE);
  } else {
    rawGrade = MIN_GRADE + (clampedPct / PASSING_PCT) * (PASSING_GRADE - MIN_GRADE);
  }

  const rounded = Math.round(rawGrade * 10) / 10;
  return clamp(rounded, MIN_GRADE, MAX_GRADE);
}

export function computePointBudget(
  categories: readonly PointBudgetCategory[],
  targetGrade: number
): PointBudgetResult {
  let totalWeight = 0;
  let gradedWeight = 0;
  let remainingWeight = 0;
  let earnedWeighted = 0;

  const breakdowns: CategoryBudgetBreakdown[] = categories.map((category) => {
    const weight =
      Number.isFinite(category.weightPercent) && category.weightPercent > 0
        ? category.weightPercent
        : 0;
    totalWeight += weight;

    let earnedSum = 0;
    let maxSum = 0;
    for (const assessment of category.assessments) {
      if (
        Number.isFinite(assessment.scoreMax) &&
        assessment.scoreMax > 0 &&
        Number.isFinite(assessment.scoreEarned)
      ) {
        earnedSum += Math.max(0, assessment.scoreEarned);
        maxSum += assessment.scoreMax;
      }
    }

    if (maxSum > 0) {
      const categoryPct = clamp((earnedSum / maxSum) * 100, 0, 100);
      const earnedWeight = (categoryPct / 100) * weight;
      gradedWeight += weight;
      earnedWeighted += earnedWeight;
      return {
        id: category.id,
        name: category.name,
        weightPercent: weight,
        currentPct: categoryPct,
        earnedWeight,
        isGraded: true,
      };
    }

    remainingWeight += weight;
    return {
      id: category.id,
      name: category.name,
      weightPercent: weight,
      currentPct: null,
      earnedWeight: 0,
      isGraded: false,
    };
  });

  const currentPct =
    gradedWeight > 0 ? clamp((earnedWeighted / gradedWeight) * 100, 0, 100) : 0;
  const ceilingPct =
    totalWeight > 0
      ? clamp(((earnedWeighted + remainingWeight) / totalWeight) * 100, 0, 100)
      : 0;
  const floorPct =
    totalWeight > 0 ? clamp((earnedWeighted / totalWeight) * 100, 0, 100) : 0;

  const currentGrade = percentToGrade(currentPct);
  const ceilingGrade = percentToGrade(ceilingPct);
  const floorGrade = percentToGrade(floorPct);

  let status: AcademicStatus;
  if (ceilingGrade < targetGrade - EPSILON) {
    status = 'at-risk';
  } else if (gradedWeight === 0) {
    status = 'buffer';
  } else if (currentGrade >= targetGrade - EPSILON) {
    status = 'on-track';
  } else if (currentGrade >= targetGrade - 0.2 - EPSILON) {
    status = 'buffer';
  } else {
    status = 'at-risk';
  }

  return {
    currentPct,
    currentGrade,
    ceilingPct,
    ceilingGrade,
    floorPct,
    floorGrade,
    gradedWeight,
    remainingWeight,
    totalWeight,
    status,
    categories: breakdowns,
  };
}
