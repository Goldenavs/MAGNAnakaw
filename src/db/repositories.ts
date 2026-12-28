import type { SQLiteDatabase } from 'expo-sqlite';
import { getDb } from './client';
import { CURRENT_SCHEMA_VERSION } from './migrations';
import type {
  AcademicEvent,
  AcademicEventType,
  AppSettings,
  Assessment,
  CreateAcademicEventInput,
  CreateAssessmentInput,
  CreateFlashcardInput,
  CreateGradingComponentInput,
  CreateMistakeLogInput,
  CreatePdfDocumentInput,
  CreateQuizInput,
  CreateQuizQuestionInput,
  CreateScheduleSlotInput,
  DatabaseBackupPayload,
  EffortLevel,
  Flashcard,
  GradeMode,
  GradeRecord,
  GradingComponent,
  MistakeLog,
  PdfDocument,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  ScheduleSlot,
  SemesterCode,
  Subject,
  TermKind,
  ThemeMode,
  UpdateAcademicEventPatch,
  UpdateAppSettingsPatch,
  UpdateAssessmentPatch,
  UpdateFlashcardPatch,
  UpdateGradingComponentPatch,
  UpdateMistakeLogPatch,
  UpdatePdfDocumentPatch,
  UpdateQuizPatch,
  UpdateScheduleSlotPatch,
  UpdateSubjectPatch,
  UpsertGradeInput,
} from './types';

// ============================================================================
// Internal Raw SQLite Row Types & Mappers
// ============================================================================

interface SubjectRow {
  id: number;
  code: string;
  name: string;
  year_level: 1 | 2 | 3 | 4;
  semester: SemesterCode;
  lec_units: number;
  lab_units: number;
  total_units: number;
  is_active_term: number;
  is_gwa_counted: number;
  midterm_weight: number;
  final_weight: number;
  color_hex: string;
}

interface GradeRow {
  id: number;
  subject_id: number;
  midterm_grade: number | null;
  final_term_grade: number | null;
  overall_grade: number | null;
  projected_grade: number | null;
  is_confirmed: number;
  updated_at: string;
}

interface GradingComponentRow {
  id: number;
  subject_id: number;
  term: TermKind;
  name: string;
  weight_percent: number;
}

interface AssessmentRow {
  id: number;
  component_id: number;
  title: string;
  score_earned: number;
  score_max: number;
  date_logged: string;
}

interface PdfDocumentRow {
  id: number;
  subject_id: number;
  title: string;
  local_uri: string;
  tag: string;
  term: TermKind | null;
  added_at: string;
}

interface FlashcardRow {
  id: number;
  subject_id: number;
  pdf_id: number | null;
  front: string;
  back: string;
  hint: string | null;
  ease_factor: number;
  interval_days: number;
  next_review_at: string;
}

interface QuizRow {
  id: number;
  subject_id: number;
  title: string;
  last_score: number | null;
  last_taken_at: string | null;
}

interface QuizQuestionRow {
  id: number;
  quiz_id: number;
  question: string;
  options_json: string;
  correct_answer: string;
  explanation: string | null;
}

interface QuizAttemptRow {
  id: number;
  quiz_id: number;
  score: number;
  taken_at: string;
}

interface MistakeLogRow {
  id: number;
  subject_id: number;
  title: string;
  source: string;
  error_tag: string;
  note: string;
  resolved: number;
  created_at: string;
}

interface ScheduleSlotRow {
  id: number;
  subject_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string;
  professor: string;
}

interface AcademicEventRow {
  id: number;
  subject_id: number;
  title: string;
  type: AcademicEventType;
  due_at: string;
  effort_level: EffortLevel;
  reminder_enabled: number;
}

interface AppSettingsRow {
  id: number;
  target_cum_gwa: number;
  grade_mode: GradeMode;
  reminder_offsets_json: string;
  theme_mode?: ThemeMode;
}

function mapSubject(row: SubjectRow): Subject {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    yearLevel: row.year_level,
    semester: row.semester,
    lecUnits: row.lec_units,
    labUnits: row.lab_units,
    totalUnits: row.total_units,
    isActiveTerm: row.is_active_term === 1,
    isGwaCounted: row.is_gwa_counted === 1,
    midtermWeight: row.midterm_weight,
    finalWeight: row.final_weight,
    colorHex: row.color_hex,
  };
}

function mapGrade(row: GradeRow): GradeRecord {
  return {
    id: row.id,
    subjectId: row.subject_id,
    midtermGrade: row.midterm_grade,
    finalTermGrade: row.final_term_grade,
    overallGrade: row.overall_grade,
    projectedGrade: row.projected_grade,
    isConfirmed: row.is_confirmed === 1,
    updatedAt: row.updated_at,
  };
}

function mapGradingComponent(row: GradingComponentRow): GradingComponent {
  return {
    id: row.id,
    subjectId: row.subject_id,
    term: row.term,
    name: row.name,
    weightPercent: row.weight_percent,
  };
}

function mapAssessment(row: AssessmentRow): Assessment {
  return {
    id: row.id,
    componentId: row.component_id,
    title: row.title,
    scoreEarned: row.score_earned,
    scoreMax: row.score_max,
    dateLogged: row.date_logged,
  };
}

function mapPdfDocument(row: PdfDocumentRow): PdfDocument {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    localUri: row.local_uri,
    tag: row.tag,
    term: row.term,
    addedAt: row.added_at,
  };
}

function mapFlashcard(row: FlashcardRow): Flashcard {
  return {
    id: row.id,
    subjectId: row.subject_id,
    pdfId: row.pdf_id,
    front: row.front,
    back: row.back,
    hint: row.hint,
    easeFactor: row.ease_factor,
    intervalDays: row.interval_days,
    nextReviewAt: row.next_review_at,
  };
}

function mapQuiz(row: QuizRow): Quiz {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    lastScore: row.last_score,
    lastTakenAt: row.last_taken_at,
  };
}

function mapQuizQuestion(row: QuizQuestionRow): QuizQuestion {
  return {
    id: row.id,
    quizId: row.quiz_id,
    question: row.question,
    optionsJson: row.options_json,
    correctAnswer: row.correct_answer,
    explanation: row.explanation,
  };
}

function mapQuizAttempt(row: QuizAttemptRow): QuizAttempt {
  return {
    id: row.id,
    quizId: row.quiz_id,
    score: row.score,
    takenAt: row.taken_at,
  };
}

function mapMistakeLog(row: MistakeLogRow): MistakeLog {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    source: row.source,
    errorTag: row.error_tag,
    note: row.note,
    resolved: row.resolved === 1,
    createdAt: row.created_at,
  };
}

function mapScheduleSlot(row: ScheduleSlotRow): ScheduleSlot {
  return {
    id: row.id,
    subjectId: row.subject_id,
    dayOfWeek: row.day_of_week,
    startTime: row.start_time,
    endTime: row.end_time,
    room: row.room,
    professor: row.professor,
  };
}

function mapAcademicEvent(row: AcademicEventRow): AcademicEvent {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    type: row.type,
    dueAt: row.due_at,
    effortLevel: row.effort_level,
    reminderEnabled: row.reminder_enabled === 1,
  };
}

function parseReminderOffsets(json: string): number[] {
  try {
    const parsed: unknown = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v)
      );
    }
  } catch {
    // Fall back to default offsets if malformed
  }
  return [10080, 4320, 1440, 120];
}

function mapAppSettings(row: AppSettingsRow): AppSettings {
  return {
    targetCumGwa: row.target_cum_gwa,
    gradeMode: row.grade_mode,
    reminderOffsetsMinutes: parseReminderOffsets(row.reminder_offsets_json),
    themeMode: row.theme_mode === 'light' ? 'light' : 'dark',
  };
}

// ============================================================================
// Subjects
// ============================================================================

export function getAllSubjects(db: SQLiteDatabase = getDb()): Subject[] {
  const rows = db.getAllSync<SubjectRow>(
    `SELECT * FROM subjects
     ORDER BY year_level ASC,
              CASE semester WHEN '1st' THEN 1 WHEN '2nd' THEN 2 ELSE 3 END ASC,
              code ASC`
  );
  return rows.map(mapSubject);
}

export function getActiveTermSubjects(db: SQLiteDatabase = getDb()): Subject[] {
  const rows = db.getAllSync<SubjectRow>(
    'SELECT * FROM subjects WHERE is_active_term = 1 ORDER BY id ASC'
  );
  return rows.map(mapSubject);
}

export function getSubjectById(id: number, db: SQLiteDatabase = getDb()): Subject | null {
  const row = db.getFirstSync<SubjectRow>('SELECT * FROM subjects WHERE id = ?', [id]);
  return row ? mapSubject(row) : null;
}

export function getSubjectByCode(
  code: string,
  db: SQLiteDatabase = getDb()
): Subject | null {
  const row = db.getFirstSync<SubjectRow>('SELECT * FROM subjects WHERE code = ?', [
    code,
  ]);
  return row ? mapSubject(row) : null;
}

export function updateSubject(
  id: number,
  patch: UpdateSubjectPatch,
  db: SQLiteDatabase = getDb()
): Subject | null {
  const existing = getSubjectById(id, db);
  if (!existing) return null;

  const nextName = patch.name ?? existing.name;
  const nextIsActiveTerm = patch.isActiveTerm ?? existing.isActiveTerm;
  const nextMidtermWeight = patch.midtermWeight ?? existing.midtermWeight;
  const nextFinalWeight = patch.finalWeight ?? existing.finalWeight;
  const nextColorHex = patch.colorHex ?? existing.colorHex;

  db.runSync(
    `UPDATE subjects
     SET name = ?, is_active_term = ?, midterm_weight = ?, final_weight = ?, color_hex = ?
     WHERE id = ?`,
    [
      nextName,
      nextIsActiveTerm ? 1 : 0,
      nextMidtermWeight,
      nextFinalWeight,
      nextColorHex,
      id,
    ]
  );

  return getSubjectById(id, db);
}

export function updateSubjectWeights(
  id: number,
  midtermWeight: number,
  finalWeight: number,
  db: SQLiteDatabase = getDb()
): Subject | null {
  return updateSubject(id, { midtermWeight, finalWeight }, db);
}

// ============================================================================
// Grades
// ============================================================================

export function getAllGrades(db: SQLiteDatabase = getDb()): GradeRecord[] {
  const rows = db.getAllSync<GradeRow>('SELECT * FROM grades ORDER BY subject_id ASC');
  return rows.map(mapGrade);
}

export function getGradeBySubjectId(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): GradeRecord | null {
  const row = db.getFirstSync<GradeRow>('SELECT * FROM grades WHERE subject_id = ?', [
    subjectId,
  ]);
  return row ? mapGrade(row) : null;
}

export function upsertGradeRecord(
  input: UpsertGradeInput,
  db: SQLiteDatabase = getDb()
): GradeRecord {
  const existing = getGradeBySubjectId(input.subjectId, db);
  const updatedAt = input.updatedAt ?? new Date().toISOString();

  const midtermGrade =
    input.midtermGrade !== undefined
      ? input.midtermGrade
      : (existing?.midtermGrade ?? null);
  const finalTermGrade =
    input.finalTermGrade !== undefined
      ? input.finalTermGrade
      : (existing?.finalTermGrade ?? null);
  const overallGrade =
    input.overallGrade !== undefined
      ? input.overallGrade
      : (existing?.overallGrade ?? null);
  const projectedGrade =
    input.projectedGrade !== undefined
      ? input.projectedGrade
      : (existing?.projectedGrade ?? null);
  const isConfirmed =
    input.isConfirmed !== undefined
      ? input.isConfirmed
      : (existing?.isConfirmed ?? false);

  db.runSync(
    `INSERT INTO grades (
      subject_id,
      midterm_grade,
      final_term_grade,
      overall_grade,
      projected_grade,
      is_confirmed,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(subject_id) DO UPDATE SET
      midterm_grade = excluded.midterm_grade,
      final_term_grade = excluded.final_term_grade,
      overall_grade = excluded.overall_grade,
      projected_grade = excluded.projected_grade,
      is_confirmed = excluded.is_confirmed,
      updated_at = excluded.updated_at`,
    [
      input.subjectId,
      midtermGrade,
      finalTermGrade,
      overallGrade,
      projectedGrade,
      isConfirmed ? 1 : 0,
      updatedAt,
    ]
  );

  const saved = getGradeBySubjectId(input.subjectId, db);
  if (!saved) {
    throw new Error(`Failed to upsert grade record for subjectId=${input.subjectId}`);
  }
  return saved;
}

// ============================================================================
// Grading Components
// ============================================================================

export function getAllGradingComponents(
  db: SQLiteDatabase = getDb()
): GradingComponent[] {
  const rows = db.getAllSync<GradingComponentRow>(
    'SELECT * FROM grading_components ORDER BY subject_id ASC, term ASC, id ASC'
  );
  return rows.map(mapGradingComponent);
}

export function getGradingComponentsBySubject(
  subjectId: number,
  term?: TermKind,
  db: SQLiteDatabase = getDb()
): GradingComponent[] {
  if (term) {
    const rows = db.getAllSync<GradingComponentRow>(
      'SELECT * FROM grading_components WHERE subject_id = ? AND term = ? ORDER BY id ASC',
      [subjectId, term]
    );
    return rows.map(mapGradingComponent);
  }
  const rows = db.getAllSync<GradingComponentRow>(
    'SELECT * FROM grading_components WHERE subject_id = ? ORDER BY term ASC, id ASC',
    [subjectId]
  );
  return rows.map(mapGradingComponent);
}

export function createGradingComponent(
  input: CreateGradingComponentInput,
  db: SQLiteDatabase = getDb()
): GradingComponent {
  const res = db.runSync(
    `INSERT INTO grading_components (subject_id, term, name, weight_percent)
     VALUES (?, ?, ?, ?)`,
    [input.subjectId, input.term, input.name, input.weightPercent]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    term: input.term,
    name: input.name,
    weightPercent: input.weightPercent,
  };
}

export function updateGradingComponent(
  id: number,
  patch: UpdateGradingComponentPatch,
  db: SQLiteDatabase = getDb()
): GradingComponent | null {
  const row = db.getFirstSync<GradingComponentRow>(
    'SELECT * FROM grading_components WHERE id = ?',
    [id]
  );
  if (!row) return null;

  const nextTerm = patch.term ?? row.term;
  const nextName = patch.name ?? row.name;
  const nextWeight = patch.weightPercent ?? row.weight_percent;

  db.runSync(
    'UPDATE grading_components SET term = ?, name = ?, weight_percent = ? WHERE id = ?',
    [nextTerm, nextName, nextWeight, id]
  );

  return {
    id,
    subjectId: row.subject_id,
    term: nextTerm,
    name: nextName,
    weightPercent: nextWeight,
  };
}

export function deleteGradingComponent(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM grading_components WHERE id = ?', [id]);
}

// ============================================================================
// Assessments
// ============================================================================

export function getAllAssessments(db: SQLiteDatabase = getDb()): Assessment[] {
  const rows = db.getAllSync<AssessmentRow>(
    'SELECT * FROM assessments ORDER BY date_logged DESC, id DESC'
  );
  return rows.map(mapAssessment);
}

export function getAssessmentsByComponent(
  componentId: number,
  db: SQLiteDatabase = getDb()
): Assessment[] {
  const rows = db.getAllSync<AssessmentRow>(
    'SELECT * FROM assessments WHERE component_id = ? ORDER BY date_logged DESC, id DESC',
    [componentId]
  );
  return rows.map(mapAssessment);
}

export function getAssessmentsBySubject(
  subjectId: number,
  term?: TermKind,
  db: SQLiteDatabase = getDb()
): Assessment[] {
  if (term) {
    const rows = db.getAllSync<AssessmentRow>(
      `SELECT a.* FROM assessments a
       INNER JOIN grading_components gc ON gc.id = a.component_id
       WHERE gc.subject_id = ? AND gc.term = ?
       ORDER BY a.date_logged DESC, a.id DESC`,
      [subjectId, term]
    );
    return rows.map(mapAssessment);
  }
  const rows = db.getAllSync<AssessmentRow>(
    `SELECT a.* FROM assessments a
     INNER JOIN grading_components gc ON gc.id = a.component_id
     WHERE gc.subject_id = ?
     ORDER BY a.date_logged DESC, a.id DESC`,
    [subjectId]
  );
  return rows.map(mapAssessment);
}

export function createAssessment(
  input: CreateAssessmentInput,
  db: SQLiteDatabase = getDb()
): Assessment {
  const dateLogged = input.dateLogged ?? new Date().toISOString();
  const res = db.runSync(
    `INSERT INTO assessments (component_id, title, score_earned, score_max, date_logged)
     VALUES (?, ?, ?, ?, ?)`,
    [input.componentId, input.title, input.scoreEarned, input.scoreMax, dateLogged]
  );
  return {
    id: res.lastInsertRowId,
    componentId: input.componentId,
    title: input.title,
    scoreEarned: input.scoreEarned,
    scoreMax: input.scoreMax,
    dateLogged,
  };
}

export function updateAssessment(
  id: number,
  patch: UpdateAssessmentPatch,
  db: SQLiteDatabase = getDb()
): Assessment | null {
  const row = db.getFirstSync<AssessmentRow>('SELECT * FROM assessments WHERE id = ?', [
    id,
  ]);
  if (!row) return null;

  const nextComponentId = patch.componentId ?? row.component_id;
  const nextTitle = patch.title ?? row.title;
  const nextEarned = patch.scoreEarned ?? row.score_earned;
  const nextMax = patch.scoreMax ?? row.score_max;
  const nextDate = patch.dateLogged ?? row.date_logged;

  db.runSync(
    `UPDATE assessments
     SET component_id = ?, title = ?, score_earned = ?, score_max = ?, date_logged = ?
     WHERE id = ?`,
    [nextComponentId, nextTitle, nextEarned, nextMax, nextDate, id]
  );

  return {
    id,
    componentId: nextComponentId,
    title: nextTitle,
    scoreEarned: nextEarned,
    scoreMax: nextMax,
    dateLogged: nextDate,
  };
}

export function deleteAssessment(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM assessments WHERE id = ?', [id]);
}

// ============================================================================
// PDF Documents
// ============================================================================

export function getAllPdfDocuments(db: SQLiteDatabase = getDb()): PdfDocument[] {
  const rows = db.getAllSync<PdfDocumentRow>(
    'SELECT * FROM pdf_documents ORDER BY added_at DESC, id DESC'
  );
  return rows.map(mapPdfDocument);
}

export function getPdfDocumentsBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): PdfDocument[] {
  const rows = db.getAllSync<PdfDocumentRow>(
    'SELECT * FROM pdf_documents WHERE subject_id = ? ORDER BY added_at DESC, id DESC',
    [subjectId]
  );
  return rows.map(mapPdfDocument);
}

export function getPdfDocumentById(
  id: number,
  db: SQLiteDatabase = getDb()
): PdfDocument | null {
  const row = db.getFirstSync<PdfDocumentRow>(
    'SELECT * FROM pdf_documents WHERE id = ?',
    [id]
  );
  return row ? mapPdfDocument(row) : null;
}

export function createPdfDocument(
  input: CreatePdfDocumentInput,
  db: SQLiteDatabase = getDb()
): PdfDocument {
  const addedAt = input.addedAt ?? new Date().toISOString();
  const term = input.term ?? null;
  const res = db.runSync(
    `INSERT INTO pdf_documents (subject_id, title, local_uri, tag, term, added_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [input.subjectId, input.title, input.localUri, input.tag, term, addedAt]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    title: input.title,
    localUri: input.localUri,
    tag: input.tag,
    term,
    addedAt,
  };
}

export function updatePdfDocument(
  id: number,
  patch: UpdatePdfDocumentPatch,
  db: SQLiteDatabase = getDb()
): PdfDocument | null {
  const existing = getPdfDocumentById(id, db);
  if (!existing) return null;

  const nextSubjectId = patch.subjectId ?? existing.subjectId;
  const nextTitle = patch.title ?? existing.title;
  const nextLocalUri = patch.localUri ?? existing.localUri;
  const nextTag = patch.tag ?? existing.tag;
  const nextTerm = patch.term !== undefined ? patch.term : existing.term;

  db.runSync(
    `UPDATE pdf_documents
     SET subject_id = ?, title = ?, local_uri = ?, tag = ?, term = ?
     WHERE id = ?`,
    [nextSubjectId, nextTitle, nextLocalUri, nextTag, nextTerm, id]
  );

  return {
    ...existing,
    subjectId: nextSubjectId,
    title: nextTitle,
    localUri: nextLocalUri,
    tag: nextTag,
    term: nextTerm,
  };
}

export function deletePdfDocument(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM pdf_documents WHERE id = ?', [id]);
}

// ============================================================================
// Flashcards
// ============================================================================

export function getAllFlashcards(db: SQLiteDatabase = getDb()): Flashcard[] {
  const rows = db.getAllSync<FlashcardRow>(
    'SELECT * FROM flashcards ORDER BY next_review_at ASC, id ASC'
  );
  return rows.map(mapFlashcard);
}

export function getFlashcardsBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): Flashcard[] {
  const rows = db.getAllSync<FlashcardRow>(
    'SELECT * FROM flashcards WHERE subject_id = ? ORDER BY next_review_at ASC, id ASC',
    [subjectId]
  );
  return rows.map(mapFlashcard);
}

export function getDueFlashcards(
  nowIso: string = new Date().toISOString(),
  subjectId?: number,
  db: SQLiteDatabase = getDb()
): Flashcard[] {
  if (subjectId !== undefined) {
    const rows = db.getAllSync<FlashcardRow>(
      `SELECT * FROM flashcards
       WHERE subject_id = ? AND next_review_at <= ?
       ORDER BY next_review_at ASC, id ASC`,
      [subjectId, nowIso]
    );
    return rows.map(mapFlashcard);
  }
  const rows = db.getAllSync<FlashcardRow>(
    `SELECT * FROM flashcards
     WHERE next_review_at <= ?
     ORDER BY next_review_at ASC, id ASC`,
    [nowIso]
  );
  return rows.map(mapFlashcard);
}

export function createFlashcard(
  input: CreateFlashcardInput,
  db: SQLiteDatabase = getDb()
): Flashcard {
  const pdfId = input.pdfId ?? null;
  const hint = input.hint ?? null;
  const easeFactor = input.easeFactor ?? 2.5;
  const intervalDays = input.intervalDays ?? 0;
  const nextReviewAt = input.nextReviewAt ?? new Date().toISOString();

  const res = db.runSync(
    `INSERT INTO flashcards (
      subject_id, pdf_id, front, back, hint, ease_factor, interval_days, next_review_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.subjectId,
      pdfId,
      input.front,
      input.back,
      hint,
      easeFactor,
      intervalDays,
      nextReviewAt,
    ]
  );

  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    pdfId,
    front: input.front,
    back: input.back,
    hint,
    easeFactor,
    intervalDays,
    nextReviewAt,
  };
}

export function updateFlashcard(
  id: number,
  patch: UpdateFlashcardPatch,
  db: SQLiteDatabase = getDb()
): Flashcard | null {
  const row = db.getFirstSync<FlashcardRow>('SELECT * FROM flashcards WHERE id = ?', [
    id,
  ]);
  if (!row) return null;

  const nextPdfId = patch.pdfId !== undefined ? patch.pdfId : row.pdf_id;
  const nextFront = patch.front ?? row.front;
  const nextBack = patch.back ?? row.back;
  const nextHint = patch.hint !== undefined ? patch.hint : row.hint;
  const nextEase = patch.easeFactor ?? row.ease_factor;
  const nextInterval = patch.intervalDays ?? row.interval_days;
  const nextReviewAt = patch.nextReviewAt ?? row.next_review_at;

  db.runSync(
    `UPDATE flashcards
     SET pdf_id = ?, front = ?, back = ?, hint = ?, ease_factor = ?, interval_days = ?, next_review_at = ?
     WHERE id = ?`,
    [nextPdfId, nextFront, nextBack, nextHint, nextEase, nextInterval, nextReviewAt, id]
  );

  return {
    id,
    subjectId: row.subject_id,
    pdfId: nextPdfId,
    front: nextFront,
    back: nextBack,
    hint: nextHint,
    easeFactor: nextEase,
    intervalDays: nextInterval,
    nextReviewAt,
  };
}

export function updateFlashcardReview(
  id: number,
  easeFactor: number,
  intervalDays: number,
  nextReviewAt: string,
  db: SQLiteDatabase = getDb()
): Flashcard | null {
  return updateFlashcard(id, { easeFactor, intervalDays, nextReviewAt }, db);
}

export function deleteFlashcard(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM flashcards WHERE id = ?', [id]);
}

// ============================================================================
// Quizzes, Questions & Attempts
// ============================================================================

export function getAllQuizzes(db: SQLiteDatabase = getDb()): Quiz[] {
  const rows = db.getAllSync<QuizRow>('SELECT * FROM quizzes ORDER BY id DESC');
  return rows.map(mapQuiz);
}

export function getQuizzesBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): Quiz[] {
  const rows = db.getAllSync<QuizRow>(
    'SELECT * FROM quizzes WHERE subject_id = ? ORDER BY id DESC',
    [subjectId]
  );
  return rows.map(mapQuiz);
}

export function getQuizById(id: number, db: SQLiteDatabase = getDb()): Quiz | null {
  const row = db.getFirstSync<QuizRow>('SELECT * FROM quizzes WHERE id = ?', [id]);
  return row ? mapQuiz(row) : null;
}

export function createQuiz(input: CreateQuizInput, db: SQLiteDatabase = getDb()): Quiz {
  const lastScore = input.lastScore ?? null;
  const lastTakenAt = input.lastTakenAt ?? null;
  const res = db.runSync(
    `INSERT INTO quizzes (subject_id, title, last_score, last_taken_at)
     VALUES (?, ?, ?, ?)`,
    [input.subjectId, input.title, lastScore, lastTakenAt]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    title: input.title,
    lastScore,
    lastTakenAt,
  };
}

export function updateQuiz(
  id: number,
  patch: UpdateQuizPatch,
  db: SQLiteDatabase = getDb()
): Quiz | null {
  const existing = getQuizById(id, db);
  if (!existing) return null;

  const nextTitle = patch.title ?? existing.title;
  const nextLastScore =
    patch.lastScore !== undefined ? patch.lastScore : existing.lastScore;
  const nextLastTakenAt =
    patch.lastTakenAt !== undefined ? patch.lastTakenAt : existing.lastTakenAt;

  db.runSync(
    'UPDATE quizzes SET title = ?, last_score = ?, last_taken_at = ? WHERE id = ?',
    [nextTitle, nextLastScore, nextLastTakenAt, id]
  );

  return {
    ...existing,
    title: nextTitle,
    lastScore: nextLastScore,
    lastTakenAt: nextLastTakenAt,
  };
}

export function deleteQuiz(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM quizzes WHERE id = ?', [id]);
}

export function getQuizQuestions(
  quizId: number,
  db: SQLiteDatabase = getDb()
): QuizQuestion[] {
  const rows = db.getAllSync<QuizQuestionRow>(
    'SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY id ASC',
    [quizId]
  );
  return rows.map(mapQuizQuestion);
}

export function createQuizQuestion(
  input: CreateQuizQuestionInput,
  db: SQLiteDatabase = getDb()
): QuizQuestion {
  const explanation = input.explanation ?? null;
  const res = db.runSync(
    `INSERT INTO quiz_questions (quiz_id, question, options_json, correct_answer, explanation)
     VALUES (?, ?, ?, ?, ?)`,
    [input.quizId, input.question, input.optionsJson, input.correctAnswer, explanation]
  );
  return {
    id: res.lastInsertRowId,
    quizId: input.quizId,
    question: input.question,
    optionsJson: input.optionsJson,
    correctAnswer: input.correctAnswer,
    explanation,
  };
}

export function deleteQuizQuestion(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM quiz_questions WHERE id = ?', [id]);
}

export function getQuizAttempts(
  quizId: number,
  db: SQLiteDatabase = getDb()
): QuizAttempt[] {
  const rows = db.getAllSync<QuizAttemptRow>(
    'SELECT * FROM quiz_attempts WHERE quiz_id = ? ORDER BY taken_at DESC, id DESC',
    [quizId]
  );
  return rows.map(mapQuizAttempt);
}

export function recordQuizAttempt(
  quizId: number,
  score: number,
  takenAt: string = new Date().toISOString(),
  db: SQLiteDatabase = getDb()
): QuizAttempt {
  let attemptId = 0;

  db.withTransactionSync(() => {
    const res = db.runSync(
      'INSERT INTO quiz_attempts (quiz_id, score, taken_at) VALUES (?, ?, ?)',
      [quizId, score, takenAt]
    );
    attemptId = res.lastInsertRowId;

    db.runSync('UPDATE quizzes SET last_score = ?, last_taken_at = ? WHERE id = ?', [
      score,
      takenAt,
      quizId,
    ]);
  });

  return {
    id: attemptId,
    quizId,
    score,
    takenAt,
  };
}

// ============================================================================
// Mistake Logs
// ============================================================================

export function getAllMistakeLogs(db: SQLiteDatabase = getDb()): MistakeLog[] {
  const rows = db.getAllSync<MistakeLogRow>(
    'SELECT * FROM mistake_logs ORDER BY created_at DESC, id DESC'
  );
  return rows.map(mapMistakeLog);
}

export function getMistakeLogsBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): MistakeLog[] {
  const rows = db.getAllSync<MistakeLogRow>(
    'SELECT * FROM mistake_logs WHERE subject_id = ? ORDER BY created_at DESC, id DESC',
    [subjectId]
  );
  return rows.map(mapMistakeLog);
}

export function createMistakeLog(
  input: CreateMistakeLogInput,
  db: SQLiteDatabase = getDb()
): MistakeLog {
  const resolved = input.resolved ?? false;
  const createdAt = input.createdAt ?? new Date().toISOString();
  const res = db.runSync(
    `INSERT INTO mistake_logs (subject_id, title, source, error_tag, note, resolved, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.subjectId,
      input.title,
      input.source,
      input.errorTag,
      input.note,
      resolved ? 1 : 0,
      createdAt,
    ]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    title: input.title,
    source: input.source,
    errorTag: input.errorTag,
    note: input.note,
    resolved,
    createdAt,
  };
}

export function updateMistakeLog(
  id: number,
  patch: UpdateMistakeLogPatch,
  db: SQLiteDatabase = getDb()
): MistakeLog | null {
  const row = db.getFirstSync<MistakeLogRow>('SELECT * FROM mistake_logs WHERE id = ?', [
    id,
  ]);
  if (!row) return null;

  const nextTitle = patch.title ?? row.title;
  const nextSource = patch.source ?? row.source;
  const nextErrorTag = patch.errorTag ?? row.error_tag;
  const nextNote = patch.note ?? row.note;
  const nextResolved = patch.resolved !== undefined ? patch.resolved : row.resolved === 1;

  db.runSync(
    `UPDATE mistake_logs
     SET title = ?, source = ?, error_tag = ?, note = ?, resolved = ?
     WHERE id = ?`,
    [nextTitle, nextSource, nextErrorTag, nextNote, nextResolved ? 1 : 0, id]
  );

  return {
    id,
    subjectId: row.subject_id,
    title: nextTitle,
    source: nextSource,
    errorTag: nextErrorTag,
    note: nextNote,
    resolved: nextResolved,
    createdAt: row.created_at,
  };
}

export function toggleMistakeResolved(
  id: number,
  resolved: boolean,
  db: SQLiteDatabase = getDb()
): MistakeLog | null {
  return updateMistakeLog(id, { resolved }, db);
}

export function deleteMistakeLog(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM mistake_logs WHERE id = ?', [id]);
}

// ============================================================================
// Schedule Slots
// ============================================================================

export function getAllScheduleSlots(db: SQLiteDatabase = getDb()): ScheduleSlot[] {
  const rows = db.getAllSync<ScheduleSlotRow>(
    'SELECT * FROM schedule_slots ORDER BY day_of_week ASC, start_time ASC, id ASC'
  );
  return rows.map(mapScheduleSlot);
}

export function getScheduleSlotsByDay(
  dayOfWeek: number,
  db: SQLiteDatabase = getDb()
): ScheduleSlot[] {
  const rows = db.getAllSync<ScheduleSlotRow>(
    'SELECT * FROM schedule_slots WHERE day_of_week = ? ORDER BY start_time ASC, id ASC',
    [dayOfWeek]
  );
  return rows.map(mapScheduleSlot);
}

export function getScheduleSlotsBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): ScheduleSlot[] {
  const rows = db.getAllSync<ScheduleSlotRow>(
    'SELECT * FROM schedule_slots WHERE subject_id = ? ORDER BY day_of_week ASC, start_time ASC',
    [subjectId]
  );
  return rows.map(mapScheduleSlot);
}

export function createScheduleSlot(
  input: CreateScheduleSlotInput,
  db: SQLiteDatabase = getDb()
): ScheduleSlot {
  const res = db.runSync(
    `INSERT INTO schedule_slots (subject_id, day_of_week, start_time, end_time, room, professor)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.subjectId,
      input.dayOfWeek,
      input.startTime,
      input.endTime,
      input.room,
      input.professor,
    ]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    room: input.room,
    professor: input.professor,
  };
}

export function updateScheduleSlot(
  id: number,
  patch: UpdateScheduleSlotPatch,
  db: SQLiteDatabase = getDb()
): ScheduleSlot | null {
  const row = db.getFirstSync<ScheduleSlotRow>(
    'SELECT * FROM schedule_slots WHERE id = ?',
    [id]
  );
  if (!row) return null;

  const nextSubjectId = patch.subjectId ?? row.subject_id;
  const nextDayOfWeek = patch.dayOfWeek ?? row.day_of_week;
  const nextStartTime = patch.startTime ?? row.start_time;
  const nextEndTime = patch.endTime ?? row.end_time;
  const nextRoom = patch.room ?? row.room;
  const nextProfessor = patch.professor ?? row.professor;

  db.runSync(
    `UPDATE schedule_slots
     SET subject_id = ?, day_of_week = ?, start_time = ?, end_time = ?, room = ?, professor = ?
     WHERE id = ?`,
    [
      nextSubjectId,
      nextDayOfWeek,
      nextStartTime,
      nextEndTime,
      nextRoom,
      nextProfessor,
      id,
    ]
  );

  return {
    id,
    subjectId: nextSubjectId,
    dayOfWeek: nextDayOfWeek,
    startTime: nextStartTime,
    endTime: nextEndTime,
    room: nextRoom,
    professor: nextProfessor,
  };
}

export function deleteScheduleSlot(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM schedule_slots WHERE id = ?', [id]);
}

// ============================================================================
// Academic Events
// ============================================================================

export function getAllAcademicEvents(db: SQLiteDatabase = getDb()): AcademicEvent[] {
  const rows = db.getAllSync<AcademicEventRow>(
    'SELECT * FROM academic_events ORDER BY due_at ASC, id ASC'
  );
  return rows.map(mapAcademicEvent);
}

export function getUpcomingAcademicEvents(
  fromIso: string = new Date().toISOString(),
  db: SQLiteDatabase = getDb()
): AcademicEvent[] {
  const rows = db.getAllSync<AcademicEventRow>(
    'SELECT * FROM academic_events WHERE due_at >= ? ORDER BY due_at ASC, id ASC',
    [fromIso]
  );
  return rows.map(mapAcademicEvent);
}

export function getAcademicEventsBySubject(
  subjectId: number,
  db: SQLiteDatabase = getDb()
): AcademicEvent[] {
  const rows = db.getAllSync<AcademicEventRow>(
    'SELECT * FROM academic_events WHERE subject_id = ? ORDER BY due_at ASC, id ASC',
    [subjectId]
  );
  return rows.map(mapAcademicEvent);
}

export function createAcademicEvent(
  input: CreateAcademicEventInput,
  db: SQLiteDatabase = getDb()
): AcademicEvent {
  const reminderEnabled = input.reminderEnabled ?? true;
  const res = db.runSync(
    `INSERT INTO academic_events (subject_id, title, type, due_at, effort_level, reminder_enabled)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.subjectId,
      input.title,
      input.type,
      input.dueAt,
      input.effortLevel,
      reminderEnabled ? 1 : 0,
    ]
  );
  return {
    id: res.lastInsertRowId,
    subjectId: input.subjectId,
    title: input.title,
    type: input.type,
    dueAt: input.dueAt,
    effortLevel: input.effortLevel,
    reminderEnabled,
  };
}

export function updateAcademicEvent(
  id: number,
  patch: UpdateAcademicEventPatch,
  db: SQLiteDatabase = getDb()
): AcademicEvent | null {
  const row = db.getFirstSync<AcademicEventRow>(
    'SELECT * FROM academic_events WHERE id = ?',
    [id]
  );
  if (!row) return null;

  const nextSubjectId = patch.subjectId ?? row.subject_id;
  const nextTitle = patch.title ?? row.title;
  const nextType = patch.type ?? row.type;
  const nextDueAt = patch.dueAt ?? row.due_at;
  const nextEffort = patch.effortLevel ?? row.effort_level;
  const nextReminder =
    patch.reminderEnabled !== undefined
      ? patch.reminderEnabled
      : row.reminder_enabled === 1;

  db.runSync(
    `UPDATE academic_events
     SET subject_id = ?, title = ?, type = ?, due_at = ?, effort_level = ?, reminder_enabled = ?
     WHERE id = ?`,
    [nextSubjectId, nextTitle, nextType, nextDueAt, nextEffort, nextReminder ? 1 : 0, id]
  );

  return {
    id,
    subjectId: nextSubjectId,
    title: nextTitle,
    type: nextType,
    dueAt: nextDueAt,
    effortLevel: nextEffort,
    reminderEnabled: nextReminder,
  };
}

export function deleteAcademicEvent(id: number, db: SQLiteDatabase = getDb()): void {
  db.runSync('DELETE FROM academic_events WHERE id = ?', [id]);
}

// ============================================================================
// App Settings
// ============================================================================

export function getAppSettings(db: SQLiteDatabase = getDb()): AppSettings {
  const row = db.getFirstSync<AppSettingsRow>('SELECT * FROM app_settings WHERE id = 1');
  if (!row) {
    return {
      targetCumGwa: 4.6,
      gradeMode: 'projected',
      reminderOffsetsMinutes: [10080, 4320, 1440, 120],
      themeMode: 'dark',
    };
  }
  return mapAppSettings(row);
}

export function updateAppSettings(
  patch: UpdateAppSettingsPatch,
  db: SQLiteDatabase = getDb()
): AppSettings {
  const current = getAppSettings(db);
  const nextTargetCumGwa = patch.targetCumGwa ?? current.targetCumGwa;
  const nextGradeMode = patch.gradeMode ?? current.gradeMode;
  const nextOffsets = patch.reminderOffsetsMinutes ?? current.reminderOffsetsMinutes;
  const nextThemeMode: ThemeMode = patch.themeMode ?? current.themeMode;

  db.runSync(
    `INSERT INTO app_settings (id, target_cum_gwa, grade_mode, reminder_offsets_json, theme_mode)
     VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       target_cum_gwa = excluded.target_cum_gwa,
       grade_mode = excluded.grade_mode,
       reminder_offsets_json = excluded.reminder_offsets_json,
       theme_mode = excluded.theme_mode`,
    [nextTargetCumGwa, nextGradeMode, JSON.stringify(nextOffsets), nextThemeMode]
  );

  return {
    targetCumGwa: nextTargetCumGwa,
    gradeMode: nextGradeMode,
    reminderOffsetsMinutes: nextOffsets,
    themeMode: nextThemeMode,
  };
}

// ============================================================================
// Full Database Backup & Transactional Restore
// ============================================================================

export function exportAllTables(db: SQLiteDatabase = getDb()): DatabaseBackupPayload {
  const subjects = db
    .getAllSync<SubjectRow>('SELECT * FROM subjects ORDER BY id ASC')
    .map(mapSubject);
  const grades = db
    .getAllSync<GradeRow>('SELECT * FROM grades ORDER BY id ASC')
    .map(mapGrade);
  const gradingComponents = db
    .getAllSync<GradingComponentRow>('SELECT * FROM grading_components ORDER BY id ASC')
    .map(mapGradingComponent);
  const assessments = db
    .getAllSync<AssessmentRow>('SELECT * FROM assessments ORDER BY id ASC')
    .map(mapAssessment);
  const pdfDocuments = db
    .getAllSync<PdfDocumentRow>('SELECT * FROM pdf_documents ORDER BY id ASC')
    .map(mapPdfDocument);
  const flashcards = db
    .getAllSync<FlashcardRow>('SELECT * FROM flashcards ORDER BY id ASC')
    .map(mapFlashcard);
  const quizzes = db
    .getAllSync<QuizRow>('SELECT * FROM quizzes ORDER BY id ASC')
    .map(mapQuiz);
  const quizQuestions = db
    .getAllSync<QuizQuestionRow>('SELECT * FROM quiz_questions ORDER BY id ASC')
    .map(mapQuizQuestion);
  const quizAttempts = db
    .getAllSync<QuizAttemptRow>('SELECT * FROM quiz_attempts ORDER BY id ASC')
    .map(mapQuizAttempt);
  const mistakeLogs = db
    .getAllSync<MistakeLogRow>('SELECT * FROM mistake_logs ORDER BY id ASC')
    .map(mapMistakeLog);
  const scheduleSlots = db
    .getAllSync<ScheduleSlotRow>('SELECT * FROM schedule_slots ORDER BY id ASC')
    .map(mapScheduleSlot);
  const academicEvents = db
    .getAllSync<AcademicEventRow>('SELECT * FROM academic_events ORDER BY id ASC')
    .map(mapAcademicEvent);
  const appSettings = getAppSettings(db);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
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
      appSettings,
    },
  };
}

/**
 * Transactionally restores all 13 tables from a validated backup payload.
 * Any error rolls back the entire transaction so existing data stays intact.
 */
export function importAllTables(
  db: SQLiteDatabase,
  payload: DatabaseBackupPayload
): void {
  if (!payload || typeof payload !== 'object' || !payload.tables) {
    throw new Error('Invalid backup payload: missing tables object.');
  }
  const { tables } = payload;
  if (!Array.isArray(tables.subjects) || tables.subjects.length === 0) {
    throw new Error('Invalid backup payload: subjects array must be non-empty.');
  }

  db.withTransactionSync(() => {
    // Delete child tables before parent tables to satisfy foreign keys
    db.execSync(`
      DELETE FROM quiz_attempts;
      DELETE FROM quiz_questions;
      DELETE FROM quizzes;
      DELETE FROM flashcards;
      DELETE FROM pdf_documents;
      DELETE FROM assessments;
      DELETE FROM grading_components;
      DELETE FROM mistake_logs;
      DELETE FROM schedule_slots;
      DELETE FROM academic_events;
      DELETE FROM grades;
      DELETE FROM subjects;
      DELETE FROM app_settings;
    `);

    for (const s of tables.subjects) {
      db.runSync(
        `INSERT INTO subjects (
          id, code, name, year_level, semester, lec_units, lab_units, total_units,
          is_active_term, is_gwa_counted, midterm_weight, final_weight, color_hex
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          s.code,
          s.name,
          s.yearLevel,
          s.semester,
          s.lecUnits,
          s.labUnits,
          s.totalUnits,
          s.isActiveTerm ? 1 : 0,
          s.isGwaCounted ? 1 : 0,
          s.midtermWeight,
          s.finalWeight,
          s.colorHex,
        ]
      );
    }

    for (const g of tables.grades ?? []) {
      db.runSync(
        `INSERT INTO grades (
          id, subject_id, midterm_grade, final_term_grade, overall_grade,
          projected_grade, is_confirmed, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          g.id,
          g.subjectId,
          g.midtermGrade,
          g.finalTermGrade,
          g.overallGrade,
          g.projectedGrade,
          g.isConfirmed ? 1 : 0,
          g.updatedAt,
        ]
      );
    }

    for (const gc of tables.gradingComponents ?? []) {
      db.runSync(
        `INSERT INTO grading_components (id, subject_id, term, name, weight_percent)
         VALUES (?, ?, ?, ?, ?)`,
        [gc.id, gc.subjectId, gc.term, gc.name, gc.weightPercent]
      );
    }

    for (const a of tables.assessments ?? []) {
      db.runSync(
        `INSERT INTO assessments (id, component_id, title, score_earned, score_max, date_logged)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [a.id, a.componentId, a.title, a.scoreEarned, a.scoreMax, a.dateLogged]
      );
    }

    for (const p of tables.pdfDocuments ?? []) {
      db.runSync(
        `INSERT INTO pdf_documents (id, subject_id, title, local_uri, tag, term, added_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.subjectId, p.title, p.localUri, p.tag, p.term, p.addedAt]
      );
    }

    for (const f of tables.flashcards ?? []) {
      db.runSync(
        `INSERT INTO flashcards (
          id, subject_id, pdf_id, front, back, hint, ease_factor, interval_days, next_review_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          f.id,
          f.subjectId,
          f.pdfId,
          f.front,
          f.back,
          f.hint,
          f.easeFactor,
          f.intervalDays,
          f.nextReviewAt,
        ]
      );
    }

    for (const q of tables.quizzes ?? []) {
      db.runSync(
        `INSERT INTO quizzes (id, subject_id, title, last_score, last_taken_at)
         VALUES (?, ?, ?, ?, ?)`,
        [q.id, q.subjectId, q.title, q.lastScore, q.lastTakenAt]
      );
    }

    for (const qq of tables.quizQuestions ?? []) {
      db.runSync(
        `INSERT INTO quiz_questions (id, quiz_id, question, options_json, correct_answer, explanation)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [qq.id, qq.quizId, qq.question, qq.optionsJson, qq.correctAnswer, qq.explanation]
      );
    }

    for (const qa of tables.quizAttempts ?? []) {
      db.runSync(
        `INSERT INTO quiz_attempts (id, quiz_id, score, taken_at)
         VALUES (?, ?, ?, ?)`,
        [qa.id, qa.quizId, qa.score, qa.takenAt]
      );
    }

    for (const m of tables.mistakeLogs ?? []) {
      db.runSync(
        `INSERT INTO mistake_logs (id, subject_id, title, source, error_tag, note, resolved, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          m.id,
          m.subjectId,
          m.title,
          m.source,
          m.errorTag,
          m.note,
          m.resolved ? 1 : 0,
          m.createdAt,
        ]
      );
    }

    for (const sl of tables.scheduleSlots ?? []) {
      db.runSync(
        `INSERT INTO schedule_slots (id, subject_id, day_of_week, start_time, end_time, room, professor)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          sl.id,
          sl.subjectId,
          sl.dayOfWeek,
          sl.startTime,
          sl.endTime,
          sl.room,
          sl.professor,
        ]
      );
    }

    for (const ev of tables.academicEvents ?? []) {
      db.runSync(
        `INSERT INTO academic_events (id, subject_id, title, type, due_at, effort_level, reminder_enabled)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          ev.id,
          ev.subjectId,
          ev.title,
          ev.type,
          ev.dueAt,
          ev.effortLevel,
          ev.reminderEnabled ? 1 : 0,
        ]
      );
    }

    const settings = tables.appSettings ?? {
      targetCumGwa: 4.6,
      gradeMode: 'projected' as const,
      reminderOffsetsMinutes: [10080, 4320, 1440, 120],
      themeMode: 'dark' as const,
    };
    const restoredThemeMode: ThemeMode =
      settings.themeMode === 'light' ? 'light' : 'dark';

    db.runSync(
      `INSERT INTO app_settings (id, target_cum_gwa, grade_mode, reminder_offsets_json, theme_mode)
       VALUES (1, ?, ?, ?, ?)`,
      [
        settings.targetCumGwa,
        settings.gradeMode,
        JSON.stringify(settings.reminderOffsetsMinutes),
        restoredThemeMode,
      ]
    );
  });
}
