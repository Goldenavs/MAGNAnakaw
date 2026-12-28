import type { SQLiteDatabase } from 'expo-sqlite';

export const CURRENT_SCHEMA_VERSION = 2;

const MIGRATION_V1_SQL = `
  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    year_level INTEGER NOT NULL CHECK (year_level IN (1, 2, 3, 4)),
    semester TEXT NOT NULL CHECK (semester IN ('1st', '2nd', 'summer')),
    lec_units REAL NOT NULL,
    lab_units REAL NOT NULL,
    total_units REAL NOT NULL,
    is_active_term INTEGER NOT NULL DEFAULT 0 CHECK (is_active_term IN (0, 1)),
    is_gwa_counted INTEGER NOT NULL DEFAULT 1 CHECK (is_gwa_counted IN (0, 1)),
    midterm_weight REAL NOT NULL DEFAULT 0.4,
    final_weight REAL NOT NULL DEFAULT 0.6,
    color_hex TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL UNIQUE REFERENCES subjects(id) ON DELETE CASCADE,
    midterm_grade REAL,
    final_term_grade REAL,
    overall_grade REAL,
    projected_grade REAL,
    is_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (is_confirmed IN (0, 1)),
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS grading_components (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    term TEXT NOT NULL CHECK (term IN ('midterm', 'final')),
    name TEXT NOT NULL,
    weight_percent REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    component_id INTEGER NOT NULL REFERENCES grading_components(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    score_earned REAL NOT NULL,
    score_max REAL NOT NULL,
    date_logged TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pdf_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    local_uri TEXT NOT NULL,
    tag TEXT NOT NULL,
    term TEXT CHECK (term IS NULL OR term IN ('midterm', 'final')),
    added_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS flashcards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    pdf_id INTEGER REFERENCES pdf_documents(id) ON DELETE SET NULL,
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    hint TEXT,
    ease_factor REAL NOT NULL DEFAULT 2.5,
    interval_days INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    last_score REAL,
    last_taken_at TEXT
  );

  CREATE TABLE IF NOT EXISTS quiz_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT
  );

  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    score REAL NOT NULL,
    taken_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS mistake_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    source TEXT NOT NULL,
    error_tag TEXT NOT NULL,
    note TEXT NOT NULL,
    resolved INTEGER NOT NULL DEFAULT 0 CHECK (resolved IN (0, 1)),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS schedule_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT NOT NULL,
    professor TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS academic_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('exam', 'quiz', 'milestone', 'submission')),
    due_at TEXT NOT NULL,
    effort_level TEXT NOT NULL CHECK (effort_level IN ('light', 'medium', 'heavy')),
    reminder_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminder_enabled IN (0, 1))
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    target_cum_gwa REAL NOT NULL DEFAULT 4.60,
    grade_mode TEXT NOT NULL DEFAULT 'projected' CHECK (grade_mode IN ('confirmed', 'projected')),
    reminder_offsets_json TEXT NOT NULL DEFAULT '[10080,4320,1440,120]',
    theme_mode TEXT NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('dark', 'light'))
  );

  CREATE INDEX IF NOT EXISTS idx_grades_subject_id ON grades(subject_id);
  CREATE INDEX IF NOT EXISTS idx_grading_components_subject_id ON grading_components(subject_id);
  CREATE INDEX IF NOT EXISTS idx_assessments_component_id ON assessments(component_id);
  CREATE INDEX IF NOT EXISTS idx_pdf_documents_subject_id ON pdf_documents(subject_id);
  CREATE INDEX IF NOT EXISTS idx_flashcards_subject_id ON flashcards(subject_id);
  CREATE INDEX IF NOT EXISTS idx_flashcards_next_review_at ON flashcards(next_review_at);
  CREATE INDEX IF NOT EXISTS idx_quizzes_subject_id ON quizzes(subject_id);
  CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);
  CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);
  CREATE INDEX IF NOT EXISTS idx_mistake_logs_subject_id ON mistake_logs(subject_id);
  CREATE INDEX IF NOT EXISTS idx_schedule_slots_subject_id ON schedule_slots(subject_id);
  CREATE INDEX IF NOT EXISTS idx_academic_events_subject_id ON academic_events(subject_id);
  CREATE INDEX IF NOT EXISTS idx_academic_events_due_at ON academic_events(due_at);
`;

/**
 * Applies pending schema migrations tracked via SQLite PRAGMA user_version.
 */
export function runMigrations(db: SQLiteDatabase): void {
  const versionRow = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion >= CURRENT_SCHEMA_VERSION) {
    return;
  }

  db.withTransactionSync(() => {
    if (currentVersion < 1) {
      db.execSync(MIGRATION_V1_SQL);
      db.execSync('PRAGMA user_version = 2;');
      return;
    }

    if (currentVersion < 2) {
      const columns = db.getAllSync<{ name: string }>('PRAGMA table_info(app_settings)');
      const hasThemeMode = columns.some((c) => c.name === 'theme_mode');
      if (!hasThemeMode) {
        db.execSync(
          "ALTER TABLE app_settings ADD COLUMN theme_mode TEXT NOT NULL DEFAULT 'dark';"
        );
      }
      db.execSync('PRAGMA user_version = 2;');
    }
  });
}
