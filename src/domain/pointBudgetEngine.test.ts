import { describe, expect, it } from 'vitest';
import {
  computePointBudget,
  percentToGrade,
  type PointBudgetCategory,
} from './pointBudgetEngine';

describe('pointBudgetEngine — percentToGrade', () => {
  it('maps CIT-U anchor points accurately (0% -> 1.0, 60% -> 3.0, 100% -> 5.0)', () => {
    expect(percentToGrade(0)).toBe(1.0);
    expect(percentToGrade(30)).toBe(2.0);
    expect(percentToGrade(60)).toBe(3.0);
    expect(percentToGrade(80)).toBe(4.0);
    expect(percentToGrade(90)).toBe(4.5);
    expect(percentToGrade(100)).toBe(5.0);
  });

  it('clamps out-of-range percentages and rounds to 0.1', () => {
    expect(percentToGrade(-20)).toBe(1.0);
    expect(percentToGrade(120)).toBe(5.0);
    expect(percentToGrade(94.2)).toBe(4.7);
    expect(percentToGrade(98.0)).toBe(4.9);
    expect(percentToGrade(Number.NaN)).toBe(1.0);
  });
});

describe('pointBudgetEngine — computePointBudget', () => {
  it('computes current, ceiling (100% on remaining), and floor (0% on remaining) standings', () => {
    const categories: PointBudgetCategory[] = [
      {
        id: 'q',
        name: 'Quizzes',
        weightPercent: 25,
        assessments: [
          { scoreEarned: 18, scoreMax: 20 },
          { scoreEarned: 27, scoreMax: 30 },
        ], // 45/50 = 90% -> 22.5
      },
      {
        id: 'lab',
        name: 'Lab / Projects',
        weightPercent: 25,
        assessments: [{ scoreEarned: 47, scoreMax: 50 }], // 94% -> 23.5
      },
      {
        id: 'exam',
        name: 'Major Exam',
        weightPercent: 40,
        assessments: [], // Remaining (ungraded)
      },
      {
        id: 'att',
        name: 'Attendance',
        weightPercent: 10,
        assessments: [{ scoreEarned: 10, scoreMax: 10 }], // 100% -> 10.0
      },
    ];

    const result = computePointBudget(categories, 4.7);

    // earnedWeighted = 56.0, gradedWeight = 60, remainingWeight = 40
    expect(result.currentPct).toBeCloseTo((56 / 60) * 100, 4);
    expect(result.currentGrade).toBe(4.7);
    expect(result.ceilingPct).toBeCloseTo(96.0, 4);
    expect(result.ceilingGrade).toBe(4.8);
    expect(result.floorPct).toBeCloseTo(56.0, 4);
    expect(result.floorGrade).toBe(2.9);
    expect(result.status).toBe('on-track');
    expect(result.categories).toHaveLength(4);
    expect(result.categories[2].isGraded).toBe(false);
    expect(result.categories[2].currentPct).toBeNull();
  });

  it('converges current, ceiling, and floor when all categories are graded', () => {
    const categories: PointBudgetCategory[] = [
      {
        name: 'Coursework',
        weightPercent: 60,
        assessments: [{ scoreEarned: 90, scoreMax: 100 }],
      },
      {
        name: 'Final',
        weightPercent: 40,
        assessments: [{ scoreEarned: 90, scoreMax: 100 }],
      },
    ];

    const result = computePointBudget(categories, 4.5);

    expect(result.currentPct).toBeCloseTo(90, 4);
    expect(result.ceilingPct).toBeCloseTo(90, 4);
    expect(result.floorPct).toBeCloseTo(90, 4);
    expect(result.currentGrade).toBe(4.5);
    expect(result.ceilingGrade).toBe(4.5);
    expect(result.floorGrade).toBe(4.5);
    expect(result.status).toBe('on-track');
  });

  it('flags at-risk when ceiling grade falls below targetGrade', () => {
    const categories: PointBudgetCategory[] = [
      {
        name: 'Midterm',
        weightPercent: 50,
        assessments: [{ scoreEarned: 60, scoreMax: 100 }], // 30 pts earned, 20 pts lost
      },
      {
        name: 'Finals',
        weightPercent: 50,
        assessments: [], // Max possible total = 80% -> 4.0
      },
    ];

    const result = computePointBudget(categories, 4.7);

    expect(result.ceilingPct).toBeCloseTo(80, 4);
    expect(result.ceilingGrade).toBe(4.0);
    expect(result.status).toBe('at-risk');
  });

  it('returns buffer when no assessments are logged yet', () => {
    const categories: PointBudgetCategory[] = [
      { name: 'Quizzes', weightPercent: 50, assessments: [] },
      { name: 'Exam', weightPercent: 50, assessments: [] },
    ];

    const result = computePointBudget(categories, 4.7);

    expect(result.currentPct).toBe(0);
    expect(result.currentGrade).toBe(1.0);
    expect(result.ceilingPct).toBe(100);
    expect(result.ceilingGrade).toBe(5.0);
    expect(result.floorPct).toBe(0);
    expect(result.floorGrade).toBe(1.0);
    expect(result.status).toBe('buffer');
  });
});
