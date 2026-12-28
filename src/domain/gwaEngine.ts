export type GradeMode = 'confirmed' | 'projected';

export type AcademicStatus = 'on-track' | 'buffer' | 'at-risk';

export interface GwaSubjectInput {
  code?: string;
  totalUnits: number;
  isActiveTerm: boolean;
  isGwaCounted: boolean;
  overallGrade: number | null;
  projectedGrade?: number | null;
  isConfirmed?: boolean;
}

export interface ComputeGwaSummaryInput {
  subjects: readonly GwaSubjectInput[];
  targetCumGwa: number;
  mode: GradeMode;
}

export interface GwaSummaryResult {
  priorGwa: number | null;
  priorUnits: number;
  priorTotalUnits: number;
  priorGradePoints: number;
  activeGwa: number | null;
  activeUnits: number;
  activeGradedUnits: number;
  activeGradePoints: number;
  cumulativeGwa: number | null;
  distanceToTarget: number | null;
  requiredSemGwa: number;
  deficitBudget: number;
  pointsUsed: number;
  pointsRemaining: number;
  status: AcademicStatus;
}

const DEFAULT_REQUIRED_SEM_GWA = 4.73;
const MAX_GRADE = 5.0;
const EPSILON = 1e-9;

function isValidGrade(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function resolveEffectiveGrade(subject: GwaSubjectInput, mode: GradeMode): number | null {
  if (mode === 'confirmed') {
    if (subject.isConfirmed === false) {
      return null;
    }
    return isValidGrade(subject.overallGrade) ? subject.overallGrade : null;
  }

  // Projected mode uses projectedGrade ?? overallGrade without mutating confirmed data.
  if (isValidGrade(subject.projectedGrade)) {
    return subject.projectedGrade;
  }
  return isValidGrade(subject.overallGrade) ? subject.overallGrade : null;
}

export function computeGwaSummary({
  subjects,
  targetCumGwa,
  mode,
}: ComputeGwaSummaryInput): GwaSummaryResult {
  // Strictly exclude non-GWA subjects (e.g., NSTP111, NSTP112).
  const gwaCountedSubjects = subjects.filter((s) => s.isGwaCounted === true);

  let priorTotalUnits = 0;
  let priorUnits = 0;
  let priorGradePoints = 0;

  let activeUnits = 0;
  let activeGradedUnits = 0;
  let activeGradePoints = 0;
  let pointsUsed = 0;

  for (const subject of gwaCountedSubjects) {
    const units =
      Number.isFinite(subject.totalUnits) && subject.totalUnits > 0
        ? subject.totalUnits
        : 0;
    const grade = resolveEffectiveGrade(subject, mode);

    if (subject.isActiveTerm) {
      activeUnits += units;
      if (grade !== null) {
        activeGradedUnits += units;
        activeGradePoints += units * grade;
        pointsUsed += units * Math.max(0, MAX_GRADE - grade);
      }
    } else {
      priorTotalUnits += units;
      if (grade !== null) {
        priorUnits += units;
        priorGradePoints += units * grade;
      }
    }
  }

  const priorGwa = priorUnits > 0 ? priorGradePoints / priorUnits : null;
  const activeGwa = activeGradedUnits > 0 ? activeGradePoints / activeGradedUnits : null;

  const totalGradedUnits = priorUnits + activeGradedUnits;
  const cumulativeGwa =
    totalGradedUnits > 0
      ? (priorGradePoints + activeGradePoints) / totalGradedUnits
      : null;

  const distanceToTarget = cumulativeGwa !== null ? cumulativeGwa - targetCumGwa : null;

  let requiredSemGwa: number;
  if (priorUnits > 0 && activeUnits > 0) {
    const totalProjectedUnits = priorUnits + activeUnits;
    requiredSemGwa =
      (targetCumGwa * totalProjectedUnits - priorGradePoints) / activeUnits;
  } else {
    requiredSemGwa = DEFAULT_REQUIRED_SEM_GWA;
  }

  const deficitBudget = activeUnits * (MAX_GRADE - requiredSemGwa);
  const pointsRemaining = deficitBudget - pointsUsed;

  let status: AcademicStatus;
  if (requiredSemGwa > MAX_GRADE + EPSILON) {
    status = 'at-risk';
  } else if (cumulativeGwa !== null) {
    if (cumulativeGwa >= targetCumGwa - EPSILON) {
      status = 'on-track';
    } else if (pointsRemaining >= -EPSILON) {
      status = 'buffer';
    } else {
      status = 'at-risk';
    }
  } else {
    status = 'buffer';
  }

  return {
    priorGwa,
    priorUnits,
    priorTotalUnits,
    priorGradePoints,
    activeGwa,
    activeUnits,
    activeGradedUnits,
    activeGradePoints,
    cumulativeGwa,
    distanceToTarget,
    requiredSemGwa,
    deficitBudget,
    pointsUsed,
    pointsRemaining,
    status,
  };
}
