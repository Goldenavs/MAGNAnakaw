import { create } from 'zustand';
import {
  createAcademicEvent,
  createAssessment,
  createFlashcard,
  createGradingComponent,
  createMistakeLog,
  createPdfDocument,
  createQuiz,
  createQuizQuestion,
  createScheduleSlot,
  deleteAcademicEvent,
  deleteAssessment,
  deleteFlashcard,
  deleteGradingComponent,
  deleteMistakeLog,
  deletePdfDocument,
  deleteQuiz,
  deleteScheduleSlot,
  exportAllTables,
  getAllAcademicEvents,
  getAllAssessments,
  getAllFlashcards,
  getAllGrades,
  getAllGradingComponents,
  getAllMistakeLogs,
  getAllPdfDocuments,
  getAllQuizzes,
  getAllScheduleSlots,
  getAllSubjects,
  getAppSettings,
  getDb,
  getQuizAttempts,
  getQuizQuestions,
  importAllTables,
  initDatabase,
  recordQuizAttempt as recordQuizAttemptRepo,
  toggleMistakeResolved as toggleMistakeResolvedRepo,
  updateAcademicEvent,
  updateAppSettings,
  updateFlashcardReview,
  updatePdfDocument,
  upsertGradeRecord,
  type AcademicEvent,
  type AppSettings,
  type Assessment,
  type CreateAcademicEventInput,
  type CreateAssessmentInput,
  type CreateFlashcardInput,
  type CreateGradingComponentInput,
  type CreateMistakeLogInput,
  type CreateQuizInput,
  type CreateQuizQuestionInput,
  type CreateScheduleSlotInput,
  type DatabaseBackupPayload,
  type Flashcard,
  type GradeMode,
  type GradeRecord,
  type GradingComponent,
  type MistakeLog,
  type PdfDocument,
  type Quiz,
  type QuizAttempt,
  type QuizQuestion,
  type ScheduleSlot,
  type Subject,
  type TermKind,
  type ThemeMode,
  type UpsertGradeInput,
} from '@/db';
import {
  computeGwaSummary,
  computePointBudget,
  computeReadiness,
  detectCollisions,
  parseAndValidateBackup,
  parseGradesCsv,
  reviewFlashcard,
  serializeBackup,
  solvePathToTarget,
  solvePostMidtermFinal,
  type BackupTables,
  type CollisionGroup,
  type GwaSubjectInput,
  type GwaSummaryResult,
  type PointBudgetCategory,
  type PointBudgetResult,
  type SolvePathToTargetResult,
  type SolvePostMidtermFinalResult,
  type SrsRating,
} from '@/domain';
import {
  cancelEventReminders,
  deleteStoredPdf,
  exportJsonBackupFile,
  pickAndStorePdf,
  pickTextFile,
  requestNotificationPermission,
  scheduleEventReminders,
} from '@/services';

export interface CsvImportSummary {
  imported: number;
  skipped: number;
  errors: string[];
}

export interface RestoreBackupResult {
  ok: boolean;
  error?: string;
}

export interface AcademicState {
  hydrated: boolean;
  subjects: Subject[];
  grades: GradeRecord[];
  gradingComponents: GradingComponent[];
  assessments: Assessment[];
  pdfDocuments: PdfDocument[];
  flashcards: Flashcard[];
  quizzes: Quiz[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  mistakeLogs: MistakeLog[];
  scheduleSlots: ScheduleSlot[];
  academicEvents: AcademicEvent[];
  settings: AppSettings;

  // Lifecycle
  hydrate: () => void;

  // Grades
  setGradeMode: (mode: GradeMode) => void;
  updateSubjectGrade: (
    subjectId: number,
    patch: Omit<UpsertGradeInput, 'subjectId'>
  ) => GradeRecord;
  importBaselineCsv: () => Promise<CsvImportSummary | null>;

  // Point-Budget
  addGradingComponent: (input: CreateGradingComponentInput) => GradingComponent;
  deleteGradingComponent: (id: number) => void;
  addAssessment: (input: CreateAssessmentInput) => Assessment;
  deleteAssessment: (id: number) => void;

  // Review
  importPdf: (
    subjectId: number,
    tag: string,
    term?: TermKind | null
  ) => Promise<PdfDocument | null>;
  updatePdfTag: (id: number, tag: string) => PdfDocument | null;
  deletePdf: (id: number) => Promise<void>;
  addFlashcard: (input: CreateFlashcardInput) => Flashcard;
  rateFlashcard: (id: number, rating: SrsRating) => Flashcard | null;
  deleteFlashcard: (id: number) => void;
  addQuiz: (
    input: CreateQuizInput,
    questions?: Omit<CreateQuizQuestionInput, 'quizId'>[]
  ) => Quiz;
  recordQuizAttempt: (quizId: number, score: number) => QuizAttempt;
  deleteQuiz: (id: number) => void;

  // Radar & Mistakes
  addEvent: (input: CreateAcademicEventInput) => Promise<AcademicEvent>;
  toggleEventReminder: (id: number) => Promise<void>;
  deleteEvent: (id: number) => Promise<void>;
  addScheduleSlot: (input: CreateScheduleSlotInput) => ScheduleSlot;
  deleteScheduleSlot: (id: number) => void;
  addMistake: (input: CreateMistakeLogInput) => MistakeLog;
  toggleMistakeResolved: (id: number) => MistakeLog | null;
  deleteMistake: (id: number) => void;

  // Settings & Backup
  setThemeMode: (mode: ThemeMode) => void;
  updateTargetGwa: (target: number) => void;
  toggleReminderOffset: (minutes: number) => Promise<void>;
  exportBackup: () => Promise<string>;
  restoreBackup: () => Promise<RestoreBackupResult | null>;
}

const DEFAULT_SETTINGS: AppSettings = {
  targetCumGwa: 4.6,
  gradeMode: 'projected',
  reminderOffsetsMinutes: [10080, 4320, 1440, 120],
  themeMode: 'dark',
};

function readAllStateFromDb() {
  const subjects = getAllSubjects();
  const grades = getAllGrades();
  const gradingComponents = getAllGradingComponents();
  const assessments = getAllAssessments();
  const pdfDocuments = getAllPdfDocuments();
  const flashcards = getAllFlashcards();
  const quizzes = getAllQuizzes();
  const quizQuestions = quizzes.flatMap((q) => getQuizQuestions(q.id));
  const quizAttempts = quizzes.flatMap((q) => getQuizAttempts(q.id));
  const mistakeLogs = getAllMistakeLogs();
  const scheduleSlots = getAllScheduleSlots();
  const academicEvents = getAllAcademicEvents();
  const settings = getAppSettings();

  return {
    hydrated: true,
    subjects,
    grades,
    gradingComponents,
    assessments,
    pdfDocuments,
    flashcards,
    quizzes,
    quizQuestions,
    quizAttempts,
    mistakeLogs,
    scheduleSlots,
    academicEvents,
    settings,
  };
}

export const useAcademicStore = create<AcademicState>((set, get) => ({
  hydrated: false,
  subjects: [],
  grades: [],
  gradingComponents: [],
  assessments: [],
  pdfDocuments: [],
  flashcards: [],
  quizzes: [],
  quizQuestions: [],
  quizAttempts: [],
  mistakeLogs: [],
  scheduleSlots: [],
  academicEvents: [],
  settings: DEFAULT_SETTINGS,

  hydrate: () => {
    initDatabase();
    set(readAllStateFromDb());
  },

  // ==========================================================================
  // Grades
  // ==========================================================================

  setGradeMode: (mode) => {
    const nextSettings = updateAppSettings({ gradeMode: mode });
    set({ settings: nextSettings });
  },

  updateSubjectGrade: (subjectId, patch) => {
    const saved = upsertGradeRecord({ subjectId, ...patch });
    set({ grades: getAllGrades() });
    return saved;
  },

  importBaselineCsv: async () => {
    const picked = await pickTextFile([
      'text/csv',
      'text/comma-separated-values',
      'text/plain',
      'application/csv',
    ]);
    if (!picked) {
      return null;
    }

    const parsed = parseGradesCsv(picked.content);
    const subjectByCode = new Map(
      get().subjects.map((s) => [s.code.toUpperCase(), s] as const)
    );

    let imported = 0;
    let skipped = 0;
    const errors = parsed.errors.map((e) => `Line ${e.lineNumber}: ${e.reason}`);

    const db = getDb();
    db.withTransactionSync(() => {
      for (const row of parsed.rows) {
        const subject = subjectByCode.get(row.code.toUpperCase());
        if (!subject) {
          skipped += 1;
          continue;
        }
        const overall =
          row.overallGrade ??
          (row.midtermGrade !== null && row.finalTermGrade !== null
            ? Math.round(
                (row.midtermGrade * subject.midtermWeight +
                  row.finalTermGrade * subject.finalWeight) *
                  10
              ) / 10
            : null);

        upsertGradeRecord(
          {
            subjectId: subject.id,
            midtermGrade: row.midtermGrade ?? undefined,
            finalTermGrade: row.finalTermGrade ?? undefined,
            overallGrade: overall ?? undefined,
            projectedGrade: overall ?? undefined,
            isConfirmed: overall !== null,
          },
          db
        );
        imported += 1;
      }
    });

    set({ grades: getAllGrades() });
    return { imported, skipped, errors };
  },

  // ==========================================================================
  // Point-Budget
  // ==========================================================================

  addGradingComponent: (input) => {
    const created = createGradingComponent(input);
    set({ gradingComponents: getAllGradingComponents() });
    return created;
  },

  deleteGradingComponent: (id) => {
    deleteGradingComponent(id);
    set({
      gradingComponents: getAllGradingComponents(),
      assessments: getAllAssessments(),
    });
  },

  addAssessment: (input) => {
    const created = createAssessment(input);
    set({ assessments: getAllAssessments() });
    return created;
  },

  deleteAssessment: (id) => {
    deleteAssessment(id);
    set({ assessments: getAllAssessments() });
  },

  // ==========================================================================
  // Review (PDFs, Flashcards, Quizzes)
  // ==========================================================================

  importPdf: async (subjectId, tag, term = null) => {
    const stored = await pickAndStorePdf();
    if (!stored) {
      return null;
    }
    const created = createPdfDocument({
      subjectId,
      title: stored.title,
      localUri: stored.localUri,
      tag,
      term,
    });
    set({ pdfDocuments: getAllPdfDocuments() });
    return created;
  },

  updatePdfTag: (id, tag) => {
    const updated = updatePdfDocument(id, { tag });
    set({ pdfDocuments: getAllPdfDocuments() });
    return updated;
  },

  deletePdf: async (id) => {
    const existing = get().pdfDocuments.find((doc) => doc.id === id);
    deletePdfDocument(id);
    set({ pdfDocuments: getAllPdfDocuments() });
    if (existing?.localUri) {
      await deleteStoredPdf(existing.localUri);
    }
  },

  addFlashcard: (input) => {
    const created = createFlashcard(input);
    set({ flashcards: getAllFlashcards() });
    return created;
  },

  rateFlashcard: (id, rating) => {
    const card = get().flashcards.find((c) => c.id === id);
    if (!card) {
      return null;
    }
    const next = reviewFlashcard({
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
      rating,
    });
    const updated = updateFlashcardReview(
      id,
      next.easeFactor,
      next.intervalDays,
      next.nextReviewAt
    );
    set({ flashcards: getAllFlashcards() });
    return updated;
  },

  deleteFlashcard: (id) => {
    deleteFlashcard(id);
    set({ flashcards: getAllFlashcards() });
  },

  addQuiz: (input, questions = []) => {
    const created = createQuiz(input);
    for (const q of questions) {
      createQuizQuestion({ ...q, quizId: created.id });
    }
    const quizzes = getAllQuizzes();
    set({
      quizzes,
      quizQuestions: quizzes.flatMap((q) => getQuizQuestions(q.id)),
    });
    return created;
  },

  recordQuizAttempt: (quizId, score) => {
    const attempt = recordQuizAttemptRepo(quizId, score);
    const quizzes = getAllQuizzes();
    set({
      quizzes,
      quizAttempts: quizzes.flatMap((q) => getQuizAttempts(q.id)),
    });
    return attempt;
  },

  deleteQuiz: (id) => {
    deleteQuiz(id);
    const quizzes = getAllQuizzes();
    set({
      quizzes,
      quizQuestions: quizzes.flatMap((q) => getQuizQuestions(q.id)),
      quizAttempts: quizzes.flatMap((q) => getQuizAttempts(q.id)),
    });
  },

  // ==========================================================================
  // Radar & Mistakes
  // ==========================================================================

  addEvent: async (input) => {
    const created = createAcademicEvent(input);
    set({ academicEvents: getAllAcademicEvents() });

    if (created.reminderEnabled) {
      try {
        const granted = await requestNotificationPermission();
        if (granted) {
          const subject = get().subjects.find((s) => s.id === created.subjectId);
          await scheduleEventReminders(
            {
              id: created.id,
              title: created.title,
              subjectCode: subject?.code ?? 'COURSE',
              dueAt: created.dueAt,
            },
            get().settings.reminderOffsetsMinutes
          );
        }
      } catch {
        // Non-fatal in Expo Go / simulator without notification permission
      }
    }

    return created;
  },

  toggleEventReminder: async (id) => {
    const existing = get().academicEvents.find((e) => e.id === id);
    if (!existing) return;

    const nextEnabled = !existing.reminderEnabled;
    const updated = updateAcademicEvent(id, { reminderEnabled: nextEnabled });
    set({ academicEvents: getAllAcademicEvents() });

    if (!updated) return;

    try {
      if (nextEnabled) {
        const granted = await requestNotificationPermission();
        if (granted) {
          const subject = get().subjects.find((s) => s.id === updated.subjectId);
          await scheduleEventReminders(
            {
              id: updated.id,
              title: updated.title,
              subjectCode: subject?.code ?? 'COURSE',
              dueAt: updated.dueAt,
            },
            get().settings.reminderOffsetsMinutes
          );
        }
      } else {
        await cancelEventReminders(updated.id);
      }
    } catch {
      // Non-fatal if OS notification scheduling fails
    }
  },

  deleteEvent: async (id) => {
    deleteAcademicEvent(id);
    set({ academicEvents: getAllAcademicEvents() });
    try {
      await cancelEventReminders(id);
    } catch {
      // Ignore notification cancel failure
    }
  },

  addScheduleSlot: (input) => {
    const created = createScheduleSlot(input);
    set({ scheduleSlots: getAllScheduleSlots() });
    return created;
  },

  deleteScheduleSlot: (id) => {
    deleteScheduleSlot(id);
    set({ scheduleSlots: getAllScheduleSlots() });
  },

  addMistake: (input) => {
    const created = createMistakeLog(input);
    set({ mistakeLogs: getAllMistakeLogs() });
    return created;
  },

  toggleMistakeResolved: (id) => {
    const existing = get().mistakeLogs.find((m) => m.id === id);
    if (!existing) return null;
    const updated = toggleMistakeResolvedRepo(id, !existing.resolved);
    set({ mistakeLogs: getAllMistakeLogs() });
    return updated;
  },

  deleteMistake: (id) => {
    deleteMistakeLog(id);
    set({ mistakeLogs: getAllMistakeLogs() });
  },

  // ==========================================================================
  // Settings & Backup
  // ==========================================================================

  setThemeMode: (mode) => {
    const nextSettings = updateAppSettings({ themeMode: mode });
    set({ settings: nextSettings });
  },

  updateTargetGwa: (target) => {
    const clamped = Math.round(Math.min(5.0, Math.max(1.0, target)) * 100) / 100;
    const nextSettings = updateAppSettings({ targetCumGwa: clamped });
    set({ settings: nextSettings });
  },

  toggleReminderOffset: async (minutes) => {
    const current = get().settings.reminderOffsetsMinutes;
    const exists = current.includes(minutes);
    const nextOffsets = exists
      ? current.filter((m) => m !== minutes)
      : [...current, minutes].sort((a, b) => b - a);

    const nextSettings = updateAppSettings({ reminderOffsetsMinutes: nextOffsets });
    set({ settings: nextSettings });

    // Reschedule enabled reminders with updated offsets
    const { academicEvents, subjects } = get();
    const subjectMap = new Map(subjects.map((s) => [s.id, s.code] as const));
    for (const ev of academicEvents) {
      if (!ev.reminderEnabled) continue;
      try {
        await scheduleEventReminders(
          {
            id: ev.id,
            title: ev.title,
            subjectCode: subjectMap.get(ev.subjectId) ?? 'COURSE',
            dueAt: ev.dueAt,
          },
          nextOffsets
        );
      } catch {
        // Ignore individual scheduling errors
      }
    }
  },

  exportBackup: async () => {
    const snapshot = exportAllTables();
    const json = serializeBackup(
      snapshot.tables as unknown as BackupTables,
      snapshot.exportedAt
    );
    return exportJsonBackupFile(json);
  },

  restoreBackup: async () => {
    const picked = await pickTextFile(['application/json', 'text/plain']);
    if (!picked) {
      return null;
    }

    const validated = parseAndValidateBackup(picked.content);
    if (!validated.ok) {
      return {
        ok: false,
        error: validated.errors[0] ?? 'Invalid backup JSON format',
      };
    }

    try {
      importAllTables(getDb(), validated.payload as unknown as DatabaseBackupPayload);
      set(readAllStateFromDb());
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to restore backup',
      };
    }
  },
}));

// ============================================================================
// Pure Derived Selector Helpers (Always excluding NSTP111/NSTP112 from GWA)
// ============================================================================

export function selectGwaSummary(
  state: Pick<AcademicState, 'subjects' | 'grades' | 'settings'>,
  modeOverride?: GradeMode
): GwaSummaryResult {
  const gradeBySubjectId = new Map(state.grades.map((g) => [g.subjectId, g] as const));
  const subjects: GwaSubjectInput[] = state.subjects.map((s) => {
    const grade = gradeBySubjectId.get(s.id);
    return {
      code: s.code,
      totalUnits: s.totalUnits,
      isActiveTerm: s.isActiveTerm,
      isGwaCounted: s.isGwaCounted,
      overallGrade: grade?.overallGrade ?? null,
      projectedGrade: grade?.projectedGrade ?? null,
      isConfirmed: grade?.isConfirmed ?? false,
    };
  });

  return computeGwaSummary({
    subjects,
    targetCumGwa: state.settings.targetCumGwa,
    mode: modeOverride ?? state.settings.gradeMode,
  });
}

export function selectSubjectPointBudget(
  state: Pick<AcademicState, 'gradingComponents' | 'assessments'>,
  subjectId: number,
  term: TermKind = 'midterm',
  targetGrade = 4.7
): PointBudgetResult {
  const components = state.gradingComponents.filter(
    (c) => c.subjectId === subjectId && c.term === term
  );
  const categories: PointBudgetCategory[] = components.map((c) => ({
    id: c.id,
    name: c.name,
    weightPercent: c.weightPercent,
    assessments: state.assessments
      .filter((a) => a.componentId === c.id)
      .map((a) => ({
        scoreEarned: a.scoreEarned,
        scoreMax: a.scoreMax,
      })),
  }));

  return computePointBudget(categories, targetGrade);
}

export function selectSubjectReadiness(
  state: Pick<AcademicState, 'flashcards' | 'quizzes'>,
  subjectId: number,
  nowIso: string = new Date().toISOString()
): number {
  const subjectCards = state.flashcards.filter((c) => c.subjectId === subjectId);
  let flashcardMasteryPct: number | null = null;
  if (subjectCards.length > 0) {
    const mastered = subjectCards.filter(
      (c) => c.intervalDays >= 4 || c.nextReviewAt > nowIso
    ).length;
    flashcardMasteryPct = (mastered / subjectCards.length) * 100;
  }

  const scoredQuizzes = state.quizzes.filter(
    (q) => q.subjectId === subjectId && q.lastScore !== null
  );
  let recentQuizAvgPct: number | null = null;
  if (scoredQuizzes.length > 0) {
    const sum = scoredQuizzes.reduce((acc, q) => acc + (q.lastScore ?? 0), 0);
    recentQuizAvgPct = sum / scoredQuizzes.length;
  }

  return computeReadiness({ flashcardMasteryPct, recentQuizAvgPct });
}

export function selectEventCollisions(
  state: Pick<AcademicState, 'academicEvents'>
): CollisionGroup[] {
  return detectCollisions(state.academicEvents);
}

export function selectPathToTarget(
  state: Pick<AcademicState, 'subjects' | 'grades' | 'settings'>,
  lockedGrades: Readonly<Record<string, number>>
): SolvePathToTargetResult {
  const gwa = selectGwaSummary(state);
  const activeSubjects = state.subjects.filter((s) => s.isActiveTerm);

  // If no prior grades are entered yet, fall back to 170u @ (187*target - 17*4.73)/170
  // so the solver still models the real 170u prior + 17u active curriculum.
  const hasPrior = gwa.priorUnits > 0;
  const priorGwaUnits = hasPrior ? gwa.priorUnits : gwa.priorTotalUnits;
  const activeUnits = gwa.activeUnits;
  const priorGradePoints = hasPrior
    ? gwa.priorGradePoints
    : state.settings.targetCumGwa * (priorGwaUnits + activeUnits) -
      gwa.requiredSemGwa * activeUnits;

  return solvePathToTarget({
    activeSubjects,
    lockedGrades,
    priorGradePoints,
    priorGwaUnits,
    targetCumGwa: state.settings.targetCumGwa,
  });
}

export function selectPostMidtermFinal(
  midtermGrade: number,
  targetGrade: number,
  midtermWeight = 0.4,
  finalWeight = 0.6
): SolvePostMidtermFinalResult {
  return solvePostMidtermFinal({
    midtermGrade,
    targetGrade,
    midtermWeight,
    finalWeight,
  });
}
