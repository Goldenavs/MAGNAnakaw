import { describe, expect, it } from 'vitest';
import { CURRICULUM_SUBJECTS } from '@/data/curriculum';
import { computeGwaSummary, type GwaSubjectInput } from './gwaEngine';

describe('gwaEngine — computeGwaSummary', () => {
  it('strictly excludes NSTP111 and NSTP112 (6.0u) from 193.0u curriculum -> 187.0u GWA-counted (170.0u prior + 17.0u active)', () => {
    const subjects: GwaSubjectInput[] = CURRICULUM_SUBJECTS.map((s) => ({
      code: s.code,
      totalUnits: s.totalUnits,
      isActiveTerm: s.isActiveTerm,
      isGwaCounted: s.isGwaCounted,
      // Give NSTP a terrible 1.0 grade to prove it has ZERO effect on GWA!
      overallGrade: s.isGwaCounted ? (s.isActiveTerm ? 4.8 : 4.587) : 1.0,
      isConfirmed: true,
    }));

    const result = computeGwaSummary({
      subjects,
      targetCumGwa: 4.6,
      mode: 'confirmed',
    });

    expect(result.priorUnits).toBe(170);
    expect(result.priorTotalUnits).toBe(170);
    expect(result.activeUnits).toBe(17);
    expect(result.activeGradedUnits).toBe(17);
    expect(result.priorGwa).toBeCloseTo(4.587, 4);
    expect(result.activeGwa).toBeCloseTo(4.8, 4);
    // (170 * 4.587 + 17 * 4.8) / 187 = 861.39 / 187 = 4.606363...
    expect(result.cumulativeGwa).toBeCloseTo((170 * 4.587 + 17 * 4.8) / 187, 6);
    expect(result.distanceToTarget).toBeCloseTo((170 * 4.587 + 17 * 4.8) / 187 - 4.6, 6);
    expect(result.requiredSemGwa).toBeCloseTo(4.73, 4);
    expect(result.deficitBudget).toBeCloseTo(17 * (5.0 - 4.73), 4);
    expect(result.pointsUsed).toBeCloseTo(17 * (5.0 - 4.8), 4);
    expect(result.pointsRemaining).toBeCloseTo(17 * (5.0 - 4.73) - 17 * (5.0 - 4.8), 4);
    expect(result.status).toBe('on-track');
  });

  it('falls back to requiredSemGwa = 4.73 when no prior grades are entered', () => {
    const subjects: GwaSubjectInput[] = CURRICULUM_SUBJECTS.map((s) => ({
      code: s.code,
      totalUnits: s.totalUnits,
      isActiveTerm: s.isActiveTerm,
      isGwaCounted: s.isGwaCounted,
      overallGrade: null,
      projectedGrade: null,
    }));

    const result = computeGwaSummary({
      subjects,
      targetCumGwa: 4.6,
      mode: 'projected',
    });

    expect(result.priorGwa).toBeNull();
    expect(result.priorUnits).toBe(0);
    expect(result.activeGwa).toBeNull();
    expect(result.activeUnits).toBe(17);
    expect(result.cumulativeGwa).toBeNull();
    expect(result.distanceToTarget).toBeNull();
    expect(result.requiredSemGwa).toBe(4.73);
    expect(result.deficitBudget).toBeCloseTo(17 * (5.0 - 4.73), 4);
    expect(result.pointsUsed).toBe(0);
    expect(result.pointsRemaining).toBeCloseTo(17 * (5.0 - 4.73), 4);
    expect(result.status).toBe('buffer');
  });

  it('isolates Confirmed mode from Projected mode without mutating input data', () => {
    const subjects: GwaSubjectInput[] = [
      {
        code: 'PRIOR1',
        totalUnits: 170,
        isActiveTerm: false,
        isGwaCounted: true,
        overallGrade: 4.587,
        projectedGrade: 4.587,
        isConfirmed: true,
      },
      {
        code: 'CPE462',
        totalUnits: 4,
        isActiveTerm: true,
        isGwaCounted: true,
        overallGrade: 4.5,
        projectedGrade: 4.9,
        isConfirmed: true,
      },
      {
        code: 'ES034',
        totalUnits: 3,
        isActiveTerm: true,
        isGwaCounted: true,
        overallGrade: 4.2,
        projectedGrade: 4.8,
        isConfirmed: false, // Unconfirmed -> ignored in confirmed mode
      },
    ];

    const snapshot = JSON.stringify(subjects);

    const confirmed = computeGwaSummary({
      subjects,
      targetCumGwa: 4.6,
      mode: 'confirmed',
    });
    const projected = computeGwaSummary({
      subjects,
      targetCumGwa: 4.6,
      mode: 'projected',
    });

    // Input must never be mutated
    expect(JSON.stringify(subjects)).toBe(snapshot);

    // Confirmed mode only counts CPE462 (4u @ 4.5), ignores unconfirmed ES034
    expect(confirmed.activeGradedUnits).toBe(4);
    expect(confirmed.activeGwa).toBeCloseTo(4.5, 4);

    // Projected mode uses projectedGrade for both (4u @ 4.9 + 3u @ 4.8)
    expect(projected.activeGradedUnits).toBe(7);
    expect(projected.activeGwa).toBeCloseTo((4 * 4.9 + 3 * 4.8) / 7, 4);
  });

  it('falls back to overallGrade in projected mode when projectedGrade is null', () => {
    const subjects: GwaSubjectInput[] = [
      {
        code: 'CPE462',
        totalUnits: 4,
        isActiveTerm: true,
        isGwaCounted: true,
        overallGrade: 4.8,
        projectedGrade: null,
      },
    ];

    const result = computeGwaSummary({
      subjects,
      targetCumGwa: 4.6,
      mode: 'projected',
    });

    expect(result.activeGwa).toBeCloseTo(4.8, 4);
  });

  it('flags status as at-risk when deficit budget is exceeded or target is mathematically impossible', () => {
    const overBudget = computeGwaSummary({
      subjects: [
        {
          totalUnits: 170,
          isActiveTerm: false,
          isGwaCounted: true,
          overallGrade: 4.587,
        },
        {
          totalUnits: 17,
          isActiveTerm: true,
          isGwaCounted: true,
          overallGrade: 4.4,
        },
      ],
      targetCumGwa: 4.6,
      mode: 'confirmed',
    });

    expect(overBudget.pointsRemaining).toBeLessThan(0);
    expect(overBudget.status).toBe('at-risk');

    const impossible = computeGwaSummary({
      subjects: [
        {
          totalUnits: 170,
          isActiveTerm: false,
          isGwaCounted: true,
          overallGrade: 4.2,
        },
        {
          totalUnits: 17,
          isActiveTerm: true,
          isGwaCounted: true,
          overallGrade: null,
        },
      ],
      targetCumGwa: 4.6,
      mode: 'projected',
    });

    expect(impossible.requiredSemGwa).toBeGreaterThan(5.0);
    expect(impossible.status).toBe('at-risk');
  });

  it('returns buffer status when below targetCumGwa but still within deficit budget', () => {
    const result = computeGwaSummary({
      subjects: [
        {
          totalUnits: 170,
          isActiveTerm: false,
          isGwaCounted: true,
          overallGrade: 4.587,
        },
        {
          totalUnits: 4,
          isActiveTerm: true,
          isGwaCounted: true,
          overallGrade: 4.7,
        },
        {
          totalUnits: 13,
          isActiveTerm: true,
          isGwaCounted: true,
          overallGrade: null,
        },
      ],
      targetCumGwa: 4.6,
      mode: 'projected',
    });

    expect(result.cumulativeGwa).toBeLessThan(4.6);
    expect(result.pointsRemaining).toBeGreaterThan(0);
    expect(result.status).toBe('buffer');
  });
});
