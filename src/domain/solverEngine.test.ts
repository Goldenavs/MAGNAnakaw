import { describe, expect, it } from 'vitest';
import { ACTIVE_TERM_SUBJECTS } from '@/data/curriculum';
import { solvePathToTarget, solvePostMidtermFinal } from './solverEngine';

describe('solverEngine — solvePathToTarget', () => {
  const activeSubjects = ACTIVE_TERM_SUBJECTS.map((s) => ({
    code: s.code,
    totalUnits: s.totalUnits,
    isGwaCounted: s.isGwaCounted,
  }));

  it('computes uniform required grade across all unlocked active subjects (4.73 baseline)', () => {
    const result = solvePathToTarget({
      activeSubjects,
      lockedGrades: {},
      priorGradePoints: 170 * 4.587,
      priorGwaUnits: 170,
      targetCumGwa: 4.6,
    });

    expect(result.isImpossible).toBe(false);
    expect(result.isAlreadyMet).toBe(false);
    expect(result.unlockedUnits).toBe(17);
    expect(result.lockedUnits).toBe(0);
    expect(result.requiredGrade).toBeCloseTo(4.73, 4);
    expect(result.projectedCumGwa).toBeCloseTo(4.6, 6);
    expect(result.perSubjectTargets).toHaveLength(6);
  });

  it('recomputes required grade for remaining unlocked subjects when some subjects are locked', () => {
    // Lock CPE462 (4u) at 5.0 and CPE482 (1u) at 5.0 -> 5u locked at 5.0 = 25.0 pts
    // Total needed: 187 * 4.60 = 860.20; prior: 170 * 4.587 = 779.79
    // Remaining for 12 unlocked units: 860.20 - 779.79 - 25.0 = 55.41 -> 55.41 / 12 = 4.6175
    const result = solvePathToTarget({
      activeSubjects,
      lockedGrades: { CPE462: 5.0, CPE482: 5.0 },
      priorGradePoints: 170 * 4.587,
      priorGwaUnits: 170,
      targetCumGwa: 4.6,
    });

    expect(result.isImpossible).toBe(false);
    expect(result.lockedUnits).toBe(5);
    expect(result.unlockedUnits).toBe(12);
    expect(result.requiredGrade).toBeCloseTo(55.41 / 12, 4);
    expect(result.perSubjectTargets.find((s) => s.code === 'CPE462')).toMatchObject({
      grade: 5.0,
      isLocked: true,
    });
    expect(result.perSubjectTargets.find((s) => s.code === 'ES034')).toMatchObject({
      isLocked: false,
    });
  });

  it('flags isImpossible: true when required grade exceeds 5.0', () => {
    // Locking 4u CPE462 at 3.0 forces unlocked 13u to need > 5.0
    const result = solvePathToTarget({
      activeSubjects,
      lockedGrades: { CPE462: 3.0 },
      priorGradePoints: 170 * 4.587,
      priorGwaUnits: 170,
      targetCumGwa: 4.6,
    });

    expect(result.requiredGrade).toBeGreaterThan(5.0);
    expect(result.isImpossible).toBe(true);
    expect(result.projectedCumGwa).toBeLessThan(4.6);
  });

  it('handles all subjects locked (both achievable and impossible cases)', () => {
    const allHigh = Object.fromEntries(activeSubjects.map((s) => [s.code, 4.9]));
    const met = solvePathToTarget({
      activeSubjects,
      lockedGrades: allHigh,
      priorGradePoints: 170 * 4.587,
      priorGwaUnits: 170,
      targetCumGwa: 4.6,
    });

    expect(met.requiredGrade).toBeNull();
    expect(met.isImpossible).toBe(false);
    expect(met.isAlreadyMet).toBe(true);
    expect(met.projectedCumGwa).toBeGreaterThanOrEqual(4.6);

    const allLow = Object.fromEntries(activeSubjects.map((s) => [s.code, 4.0]));
    const missed = solvePathToTarget({
      activeSubjects,
      lockedGrades: allLow,
      priorGradePoints: 170 * 4.587,
      priorGwaUnits: 170,
      targetCumGwa: 4.6,
    });

    expect(missed.requiredGrade).toBeNull();
    expect(missed.isImpossible).toBe(true);
    expect(missed.isAlreadyMet).toBe(false);
  });

  it('excludes non-GWA subjects from solver calculations', () => {
    const result = solvePathToTarget({
      activeSubjects: [
        { code: 'CPE462', totalUnits: 4, isGwaCounted: true },
        { code: 'NSTP111', totalUnits: 3, isGwaCounted: false },
      ],
      lockedGrades: {},
      priorGradePoints: 100 * 4.5,
      priorGwaUnits: 100,
      targetCumGwa: 4.52,
    });

    expect(result.unlockedUnits).toBe(4);
    expect(result.perSubjectTargets).toHaveLength(1);
    expect(result.perSubjectTargets[0].code).toBe('CPE462');
  });
});

describe('solverEngine — solvePostMidtermFinal', () => {
  it('computes required final-term grade for default 40/60 weighting', () => {
    // 4.4 * 0.4 + final * 0.6 = 4.7 => final = (4.7 - 1.76) / 0.6 = 4.9
    const result = solvePostMidtermFinal({
      midtermGrade: 4.4,
      targetGrade: 4.7,
      midtermWeight: 0.4,
      finalWeight: 0.6,
    });

    expect(result.requiredFinalGrade).toBeCloseTo(4.9, 6);
    expect(result.isImpossible).toBe(false);
    expect(result.isAlreadyMet).toBe(false);
    expect(result.maxAchievableGrade).toBeCloseTo(4.4 * 0.4 + 5.0 * 0.6, 6);
  });

  it('flags isImpossible: true when required final grade exceeds 5.0', () => {
    // 4.0 * 0.4 + final * 0.6 = 4.7 => final = (4.7 - 1.6) / 0.6 = 5.1667
    const result = solvePostMidtermFinal({
      midtermGrade: 4.0,
      targetGrade: 4.7,
      midtermWeight: 0.4,
      finalWeight: 0.6,
    });

    expect(result.requiredFinalGrade).toBeCloseTo(3.1 / 0.6, 6);
    expect(result.isImpossible).toBe(true);
    expect(result.maxAchievableGrade).toBeCloseTo(4.6, 6);
  });

  it('supports custom 50/50 weights and throws on non-positive finalWeight', () => {
    const result = solvePostMidtermFinal({
      midtermGrade: 4.6,
      targetGrade: 4.8,
      midtermWeight: 0.5,
      finalWeight: 0.5,
    });

    expect(result.requiredFinalGrade).toBeCloseTo(5.0, 6);
    expect(result.isImpossible).toBe(false);

    expect(() =>
      solvePostMidtermFinal({
        midtermGrade: 4.5,
        targetGrade: 4.7,
        midtermWeight: 1.0,
        finalWeight: 0,
      })
    ).toThrow();
  });
});
