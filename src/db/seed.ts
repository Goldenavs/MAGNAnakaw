import type { SQLiteDatabase } from 'expo-sqlite';
import { CURRICULUM_SUBJECTS } from '@/data/curriculum';
import type { TermKind } from './types';

export const DEFAULT_GRADING_COMPONENTS: readonly {
  name: string;
  weightPercent: number;
}[] = [
  { name: 'Quizzes', weightPercent: 25 },
  { name: 'Lab/Projects', weightPercent: 25 },
  { name: 'Major Exam', weightPercent: 40 },
  { name: 'Attendance', weightPercent: 10 },
];

export const DEFAULT_APP_SETTINGS = {
  targetCumGwa: 4.6,
  gradeMode: 'projected' as const,
  reminderOffsetsJson: '[10080,4320,1440,120]',
  themeMode: 'dark' as const,
};

const TERMS: readonly TermKind[] = ['midterm', 'final'];

/**
 * Idempotently seeds the 69 CIT-U BS CpE curriculum subjects,
 * matching grade rows, default grading components for the 6 active-term
 * subjects, and default app settings.
 */
export function seedDatabase(db: SQLiteDatabase): void {
  const nowIso = new Date().toISOString();

  db.withTransactionSync(() => {
    const subjectCountRow = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM subjects'
    );
    const subjectCount = subjectCountRow?.count ?? 0;

    if (subjectCount === 0) {
      for (const subject of CURRICULUM_SUBJECTS) {
        const isGwaCounted =
          subject.code === 'NSTP111' || subject.code === 'NSTP112'
            ? 0
            : subject.isGwaCounted
              ? 1
              : 0;

        db.runSync(
          `INSERT INTO subjects (
            code,
            name,
            year_level,
            semester,
            lec_units,
            lab_units,
            total_units,
            is_active_term,
            is_gwa_counted,
            midterm_weight,
            final_weight,
            color_hex
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            subject.code,
            subject.name,
            subject.yearLevel,
            subject.semester,
            subject.lecUnits,
            subject.labUnits,
            subject.totalUnits,
            subject.isActiveTerm ? 1 : 0,
            isGwaCounted,
            subject.midtermWeight,
            subject.finalWeight,
            subject.colorHex,
          ]
        );
      }
    }

    // Ensure every subject has a matching grade row (idempotent via INSERT OR IGNORE)
    const allSubjectRows = db.getAllSync<{ id: number; is_active_term: number }>(
      'SELECT id, is_active_term FROM subjects'
    );

    for (const row of allSubjectRows) {
      db.runSync(
        `INSERT OR IGNORE INTO grades (
          subject_id,
          midterm_grade,
          final_term_grade,
          overall_grade,
          projected_grade,
          is_confirmed,
          updated_at
        ) VALUES (?, NULL, NULL, NULL, NULL, 0, ?)`,
        [row.id, nowIso]
      );
    }

    // Seed default grading components for active-term subjects if empty
    const componentCountRow = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM grading_components'
    );
    const componentCount = componentCountRow?.count ?? 0;

    if (componentCount === 0) {
      const activeSubjects = allSubjectRows.filter((r) => r.is_active_term === 1);
      for (const subject of activeSubjects) {
        for (const term of TERMS) {
          for (const comp of DEFAULT_GRADING_COMPONENTS) {
            db.runSync(
              `INSERT INTO grading_components (
                subject_id,
                term,
                name,
                weight_percent
              ) VALUES (?, ?, ?, ?)`,
              [subject.id, term, comp.name, comp.weightPercent]
            );
          }
        }
      }
    }

    // Seed singleton app_settings row if empty
    db.runSync(
      `INSERT OR IGNORE INTO app_settings (
        id,
        target_cum_gwa,
        grade_mode,
        reminder_offsets_json,
        theme_mode
      ) VALUES (1, ?, ?, ?, ?)`,
      [
        DEFAULT_APP_SETTINGS.targetCumGwa,
        DEFAULT_APP_SETTINGS.gradeMode,
        DEFAULT_APP_SETTINGS.reminderOffsetsJson,
        DEFAULT_APP_SETTINGS.themeMode,
      ]
    );
  });
}
