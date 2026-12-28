import type { SemesterCode } from '@/data/curriculum';

export type { SemesterCode };

export type TermKind = 'midterm' | 'final';
export type GradeMode = 'confirmed' | 'projected';
export type ThemeMode = 'dark' | 'light';
export type AcademicEventType = 'exam' | 'quiz' | 'milestone' | 'submission';
export type EffortLevel = 'light' | 'medium' | 'heavy';

export interface Subject {
  id: number;
  code: string;
  name: string;
  yearLevel: 1 | 2 | 3 | 4;
  semester: SemesterCode;
  lecUnits: number;
  labUnits: number;
  totalUnits: number;
  isActiveTerm: boolean;
  isGwaCounted: boolean;
  midtermWeight: number;
  finalWeight: number;
  colorHex: string;
}

export interface GradeRecord {
  id: number;
  subjectId: number;
  midtermGrade: number | null;
  finalTermGrade: number | null;
  overallGrade: number | null;
  projectedGrade: number | null;
  isConfirmed: boolean;
  updatedAt: string;
}

export interface GradingComponent {
  id: number;
  subjectId: number;
  term: TermKind;
  name: string;
  weightPercent: number;
}

export interface Assessment {
  id: number;
  componentId: number;
  title: string;
  scoreEarned: number;
  scoreMax: number;
  dateLogged: string;
}

export interface PdfDocument {
  id: number;
  subjectId: number;
  title: string;
  localUri: string;
  tag: string;
  term: TermKind | null;
  addedAt: string;
}

export interface Flashcard {
  id: number;
  subjectId: number;
  pdfId: number | null;
  front: string;
  back: string;
  hint: string | null;
  easeFactor: number;
  intervalDays: number;
  nextReviewAt: string;
}

export interface Quiz {
  id: number;
  subjectId: number;
  title: string;
  lastScore: number | null;
  lastTakenAt: string | null;
}

export interface QuizQuestion {
  id: number;
  quizId: number;
  question: string;
  optionsJson: string;
  correctAnswer: string;
  explanation: string | null;
}

export interface QuizAttempt {
  id: number;
  quizId: number;
  score: number;
  takenAt: string;
}

export interface MistakeLog {
  id: number;
  subjectId: number;
  title: string;
  source: string;
  errorTag: string;
  note: string;
  resolved: boolean;
  createdAt: string;
}

export interface ScheduleSlot {
  id: number;
  subjectId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  professor: string;
}

export interface AcademicEvent {
  id: number;
  subjectId: number;
  title: string;
  type: AcademicEventType;
  dueAt: string;
  effortLevel: EffortLevel;
  reminderEnabled: boolean;
}

export interface AppSettings {
  targetCumGwa: number;
  gradeMode: GradeMode;
  reminderOffsetsMinutes: number[];
  themeMode: ThemeMode;
}

// ============================================================================
// Input / Patch Types for Repositories
// ============================================================================

export type UpdateSubjectPatch = Partial<
  Pick<Subject, 'name' | 'isActiveTerm' | 'midtermWeight' | 'finalWeight' | 'colorHex'>
>;

export interface UpsertGradeInput {
  subjectId: number;
  midtermGrade?: number | null;
  finalTermGrade?: number | null;
  overallGrade?: number | null;
  projectedGrade?: number | null;
  isConfirmed?: boolean;
  updatedAt?: string;
}

export interface CreateGradingComponentInput {
  subjectId: number;
  term: TermKind;
  name: string;
  weightPercent: number;
}

export type UpdateGradingComponentPatch = Partial<
  Pick<GradingComponent, 'term' | 'name' | 'weightPercent'>
>;

export interface CreateAssessmentInput {
  componentId: number;
  title: string;
  scoreEarned: number;
  scoreMax: number;
  dateLogged?: string;
}

export type UpdateAssessmentPatch = Partial<
  Pick<Assessment, 'componentId' | 'title' | 'scoreEarned' | 'scoreMax' | 'dateLogged'>
>;

export interface CreatePdfDocumentInput {
  subjectId: number;
  title: string;
  localUri: string;
  tag: string;
  term?: TermKind | null;
  addedAt?: string;
}

export type UpdatePdfDocumentPatch = Partial<
  Pick<PdfDocument, 'subjectId' | 'title' | 'localUri' | 'tag' | 'term'>
>;

export interface CreateFlashcardInput {
  subjectId: number;
  pdfId?: number | null;
  front: string;
  back: string;
  hint?: string | null;
  easeFactor?: number;
  intervalDays?: number;
  nextReviewAt?: string;
}

export type UpdateFlashcardPatch = Partial<
  Pick<
    Flashcard,
    'pdfId' | 'front' | 'back' | 'hint' | 'easeFactor' | 'intervalDays' | 'nextReviewAt'
  >
>;

export interface CreateQuizInput {
  subjectId: number;
  title: string;
  lastScore?: number | null;
  lastTakenAt?: string | null;
}

export type UpdateQuizPatch = Partial<Pick<Quiz, 'title' | 'lastScore' | 'lastTakenAt'>>;

export interface CreateQuizQuestionInput {
  quizId: number;
  question: string;
  optionsJson: string;
  correctAnswer: string;
  explanation?: string | null;
}

export interface CreateMistakeLogInput {
  subjectId: number;
  title: string;
  source: string;
  errorTag: string;
  note: string;
  resolved?: boolean;
  createdAt?: string;
}

export type UpdateMistakeLogPatch = Partial<
  Pick<MistakeLog, 'title' | 'source' | 'errorTag' | 'note' | 'resolved'>
>;

export interface CreateScheduleSlotInput {
  subjectId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  professor: string;
}

export type UpdateScheduleSlotPatch = Partial<
  Pick<
    ScheduleSlot,
    'subjectId' | 'dayOfWeek' | 'startTime' | 'endTime' | 'room' | 'professor'
  >
>;

export interface CreateAcademicEventInput {
  subjectId: number;
  title: string;
  type: AcademicEventType;
  dueAt: string;
  effortLevel: EffortLevel;
  reminderEnabled?: boolean;
}

export type UpdateAcademicEventPatch = Partial<
  Pick<
    AcademicEvent,
    'subjectId' | 'title' | 'type' | 'dueAt' | 'effortLevel' | 'reminderEnabled'
  >
>;

export type UpdateAppSettingsPatch = Partial<AppSettings>;

export interface DatabaseBackupTables {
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
  appSettings: AppSettings;
}

export interface DatabaseBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  tables: DatabaseBackupTables;
}
