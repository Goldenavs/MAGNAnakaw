export interface SolverSubjectInput {
  code: string;
  totalUnits: number;
  isGwaCounted?: boolean;
}

export interface SolvePathToTargetInput {
  activeSubjects: readonly SolverSubjectInput[];
  lockedGrades: Readonly<Record<string, number>>;
  priorGradePoints: number;
  priorGwaUnits: number;
  targetCumGwa: number;
}

export interface SolverSubjectTarget {
  code: string;
  totalUnits: number;
  grade: number;
  isLocked: boolean;
}

export interface SolvePathToTargetResult {
  requiredGrade: number | null;
  isImpossible: boolean;
  isAlreadyMet: boolean;
  unlockedUnits: number;
  lockedUnits: number;
  projectedCumGwa: number | null;
  perSubjectTargets: SolverSubjectTarget[];
}

export interface SolvePostMidtermFinalInput {
  midtermGrade: number;
  targetGrade: number;
  midtermWeight?: number;
  finalWeight?: number;
}

export interface SolvePostMidtermFinalResult {
  requiredFinalGrade: number;
  isImpossible: boolean;
  isAlreadyMet: boolean;
  maxAchievableGrade: number;
  minAchievableGrade: number;
}

const MAX_GRADE = 5.0;
const MIN_GRADE = 1.0;
const EPSILON = 1e-9;

export function solvePathToTarget({
  activeSubjects,
  lockedGrades,
  priorGradePoints,
  priorGwaUnits,
  targetCumGwa,
}: SolvePathToTargetInput): SolvePathToTargetResult {
  const countedSubjects = activeSubjects.filter((s) => s.isGwaCounted !== false);

  let lockedUnits = 0;
  let lockedGradePoints = 0;
  let unlockedUnits = 0;

  for (const subject of countedSubjects) {
    const units =
      Number.isFinite(subject.totalUnits) && subject.totalUnits > 0
        ? subject.totalUnits
        : 0;
    const locked = lockedGrades[subject.code];
    if (typeof locked === 'number' && Number.isFinite(locked)) {
      lockedUnits += units;
      lockedGradePoints += units * locked;
    } else {
      unlockedUnits += units;
    }
  }

  const totalGwaUnits = priorGwaUnits + lockedUnits + unlockedUnits;
  if (totalGwaUnits <= 0) {
    return {
      requiredGrade: null,
      isImpossible: false,
      isAlreadyMet: false,
      unlockedUnits: 0,
      lockedUnits: 0,
      projectedCumGwa: null,
      perSubjectTargets: [],
    };
  }

  const totalRequiredPoints = targetCumGwa * totalGwaUnits;
  const remainingPointsNeeded =
    totalRequiredPoints - priorGradePoints - lockedGradePoints;

  if (unlockedUnits <= 0) {
    const achievedCumGwa = (priorGradePoints + lockedGradePoints) / totalGwaUnits;
    const isAlreadyMet = achievedCumGwa >= targetCumGwa - EPSILON;
    return {
      requiredGrade: null,
      isImpossible: !isAlreadyMet,
      isAlreadyMet,
      unlockedUnits: 0,
      lockedUnits,
      projectedCumGwa: achievedCumGwa,
      perSubjectTargets: countedSubjects.map((s) => ({
        code: s.code,
        totalUnits: s.totalUnits,
        grade: lockedGrades[s.code],
        isLocked: true,
      })),
    };
  }

  const rawRequired = remainingPointsNeeded / unlockedUnits;
  const isImpossible = rawRequired > MAX_GRADE + EPSILON;
  const isAlreadyMet = rawRequired <= MIN_GRADE + EPSILON;
  const requiredGrade = rawRequired < MIN_GRADE ? MIN_GRADE : rawRequired;

  const effectiveUnlockedGrade = Math.min(MAX_GRADE, requiredGrade);
  const projectedCumGwa =
    (priorGradePoints + lockedGradePoints + unlockedUnits * effectiveUnlockedGrade) /
    totalGwaUnits;

  const perSubjectTargets: SolverSubjectTarget[] = countedSubjects.map((s) => {
    const locked = lockedGrades[s.code];
    const isLocked = typeof locked === 'number' && Number.isFinite(locked);
    return {
      code: s.code,
      totalUnits: s.totalUnits,
      grade: isLocked ? locked : requiredGrade,
      isLocked,
    };
  });

  return {
    requiredGrade,
    isImpossible,
    isAlreadyMet,
    unlockedUnits,
    lockedUnits,
    projectedCumGwa,
    perSubjectTargets,
  };
}

export function solvePostMidtermFinal({
  midtermGrade,
  targetGrade,
  midtermWeight = 0.4,
  finalWeight = 0.6,
}: SolvePostMidtermFinalInput): SolvePostMidtermFinalResult {
  if (!Number.isFinite(finalWeight) || finalWeight <= 0) {
    throw new Error('finalWeight must be a positive finite number');
  }

  const requiredFinalGrade = (targetGrade - midtermGrade * midtermWeight) / finalWeight;
  const isImpossible = requiredFinalGrade > MAX_GRADE + EPSILON;
  const isAlreadyMet = requiredFinalGrade <= MIN_GRADE + EPSILON;
  const maxAchievableGrade = midtermGrade * midtermWeight + MAX_GRADE * finalWeight;
  const minAchievableGrade = midtermGrade * midtermWeight + MIN_GRADE * finalWeight;

  return {
    requiredFinalGrade,
    isImpossible,
    isAlreadyMet,
    maxAchievableGrade,
    minAchievableGrade,
  };
}
