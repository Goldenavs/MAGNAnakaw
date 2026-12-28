export const BACKUP_APP_ID = 'magnanakaw';
export const BACKUP_SCHEMA_VERSION = 1;

export const REQUIRED_BACKUP_ARRAY_TABLES = [
  'subjects',
  'grades',
  'gradingComponents',
  'assessments',
  'pdfDocuments',
  'flashcards',
  'quizzes',
  'quizQuestions',
  'quizAttempts',
  'mistakeLogs',
  'scheduleSlots',
  'academicEvents',
] as const;

export const REQUIRED_BACKUP_TABLES = [
  ...REQUIRED_BACKUP_ARRAY_TABLES,
  'appSettings',
] as const;

export type BackupArrayTableName = (typeof REQUIRED_BACKUP_ARRAY_TABLES)[number];
export type BackupTableName = (typeof REQUIRED_BACKUP_TABLES)[number];

export interface BackupAppSettings {
  targetCumGwa: number;
  gradeMode: 'confirmed' | 'projected';
  reminderOffsetsMinutes: number[];
}

export type BackupTables = {
  [K in BackupArrayTableName]: Record<string, unknown>[];
} & {
  appSettings: BackupAppSettings;
};

export interface BackupPayload {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  tables: BackupTables;
}

export type BackupValidationResult =
  { ok: true; payload: BackupPayload } | { ok: false; errors: string[] };

export interface ParsedGradeCsvRow {
  code: string;
  midtermGrade: number | null;
  finalTermGrade: number | null;
  overallGrade: number | null;
  lineNumber: number;
}

export interface CsvParseError {
  lineNumber: number;
  rawLine: string;
  reason: string;
}

export type GradesCsvFormat = 'code-grade' | 'code-midterm-final-official';

export interface ParseGradesCsvResult {
  rows: ParsedGradeCsvRow[];
  errors: CsvParseError[];
  hasHeader: boolean;
  format: GradesCsvFormat;
}

const MIN_GRADE = 1.0;
const MAX_GRADE = 5.0;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateAppSettings(value: unknown): string | null {
  if (!isPlainObject(value)) {
    return 'Missing or invalid "appSettings" object';
  }
  if (
    typeof value.targetCumGwa !== 'number' ||
    !Number.isFinite(value.targetCumGwa) ||
    value.targetCumGwa < MIN_GRADE ||
    value.targetCumGwa > MAX_GRADE
  ) {
    return 'Invalid appSettings.targetCumGwa (must be number in [1.0, 5.0])';
  }
  if (value.gradeMode !== 'confirmed' && value.gradeMode !== 'projected') {
    return 'Invalid appSettings.gradeMode (expected "confirmed" or "projected")';
  }
  if (
    !Array.isArray(value.reminderOffsetsMinutes) ||
    !value.reminderOffsetsMinutes.every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
    )
  ) {
    return 'Invalid appSettings.reminderOffsetsMinutes (expected array of non-negative numbers)';
  }
  return null;
}

export function serializeBackup(
  tables: BackupTables,
  exportedAt: string = new Date().toISOString()
): string {
  if (!isPlainObject(tables)) {
    throw new Error('Backup tables must be a plain object');
  }

  const normalizedTables = {} as Record<string, unknown>;
  for (const tableName of REQUIRED_BACKUP_ARRAY_TABLES) {
    const rows = tables[tableName];
    if (!Array.isArray(rows)) {
      throw new Error(`Missing or invalid backup table array: "${tableName}"`);
    }
    for (let i = 0; i < rows.length; i++) {
      if (!isPlainObject(rows[i])) {
        throw new Error(`Table "${tableName}" row ${i} must be a plain object`);
      }
    }
    normalizedTables[tableName] = rows;
  }

  const settingsError = validateAppSettings(tables.appSettings);
  if (settingsError) {
    throw new Error(settingsError);
  }
  normalizedTables.appSettings = tables.appSettings;

  const payload: BackupPayload = {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    tables: normalizedTables as BackupTables,
  };

  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(jsonString: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON';
    return { ok: false, errors: [`Invalid JSON: ${message}`] };
  }

  const errors: string[] = [];

  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['Backup root must be a JSON object'] };
  }

  if (parsed.app !== BACKUP_APP_ID) {
    errors.push(`Invalid app identifier: expected "${BACKUP_APP_ID}"`);
  }

  if (
    typeof parsed.schemaVersion !== 'number' ||
    !Number.isInteger(parsed.schemaVersion) ||
    parsed.schemaVersion !== BACKUP_SCHEMA_VERSION
  ) {
    errors.push(`Unsupported schemaVersion: expected integer ${BACKUP_SCHEMA_VERSION}`);
  }

  if (
    typeof parsed.exportedAt !== 'string' ||
    !Number.isFinite(Date.parse(parsed.exportedAt))
  ) {
    errors.push('Invalid or missing exportedAt ISO timestamp');
  }

  if (!isPlainObject(parsed.tables)) {
    errors.push('Missing or invalid "tables" object');
    return { ok: false, errors };
  }

  const allowedTables = new Set<string>(REQUIRED_BACKUP_TABLES);
  for (const key of Object.keys(parsed.tables)) {
    if (!allowedTables.has(key)) {
      errors.push(`Unexpected table key in backup: "${key}"`);
    }
  }

  for (const tableName of REQUIRED_BACKUP_ARRAY_TABLES) {
    const rows = parsed.tables[tableName];
    if (!Array.isArray(rows)) {
      errors.push(`Missing or non-array table: "${tableName}"`);
      continue;
    }

    for (let i = 0; i < rows.length; i++) {
      if (!isPlainObject(rows[i])) {
        errors.push(`Table "${tableName}" row ${i} must be an object`);
        break;
      }
    }
  }

  const settingsError = validateAppSettings(parsed.tables.appSettings);
  if (settingsError) {
    errors.push(settingsError);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    payload: {
      app: BACKUP_APP_ID,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: parsed.exportedAt as string,
      tables: parsed.tables as BackupTables,
    },
  };
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseOptionalGrade(
  raw: string | undefined,
  label: string
): { value: number | null; error?: string } {
  const trimmed = (raw ?? '').trim();
  if (trimmed === '') {
    return { value: null };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { value: null, error: `Invalid ${label} grade "${trimmed}"` };
  }
  if (num < MIN_GRADE || num > MAX_GRADE) {
    return {
      value: null,
      error: `${label} grade ${num} out of range [${MIN_GRADE}, ${MAX_GRADE}]`,
    };
  }
  return { value: num };
}

const KNOWN_HEADER_TOKENS = new Set([
  'code',
  'subject',
  'subject_code',
  'subjectcode',
  'course',
  'grade',
  'overall',
  'overall_grade',
  'official',
  'official_grade',
  'midterm',
  'midterm_grade',
  'final',
  'final_grade',
  'final_term',
  'finalterm',
]);

function looksLikeHeader(cells: string[]): boolean {
  const normalized = cells.map((c) => c.toLowerCase().replace(/\s+/g, '_'));
  if (normalized.some((c) => KNOWN_HEADER_TOKENS.has(c))) {
    return true;
  }
  // If second cell is non-empty and non-numeric, treat as header.
  if (cells.length >= 2 && cells[1] !== '' && !Number.isFinite(Number(cells[1]))) {
    return true;
  }
  return false;
}

export function parseGradesCsv(csvText: string): ParseGradesCsvResult {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const rawLines = cleaned.split(/\r?\n/);

  const nonEmptyLines: { lineNumber: number; text: string }[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (trimmed.length > 0) {
      nonEmptyLines.push({ lineNumber: i + 1, text: trimmed });
    }
  }

  if (nonEmptyLines.length === 0) {
    return {
      rows: [],
      errors: [],
      hasHeader: false,
      format: 'code-grade',
    };
  }

  const firstCells = splitCsvLine(nonEmptyLines[0].text);
  const hasHeader = looksLikeHeader(firstCells);

  let format: GradesCsvFormat = 'code-grade';
  let codeIdx = 0;
  let gradeIdx = 1;
  let midtermIdx = 1;
  let finalIdx = 2;
  let officialIdx = 3;

  if (hasHeader) {
    const headers = firstCells.map((c) => c.toLowerCase().replace(/\s+/g, '_'));
    const findIdx = (candidates: string[]) =>
      headers.findIndex((h) => candidates.includes(h));

    const detectedCode = findIdx([
      'code',
      'subject',
      'subject_code',
      'subjectcode',
      'course',
    ]);
    if (detectedCode >= 0) codeIdx = detectedCode;

    const detectedMidterm = findIdx(['midterm', 'midterm_grade']);
    const detectedFinal = findIdx(['final', 'final_grade', 'final_term', 'finalterm']);
    const detectedOfficial = findIdx([
      'official',
      'official_grade',
      'overall',
      'overall_grade',
    ]);
    const detectedGrade = findIdx(['grade']);

    if (detectedMidterm >= 0 || detectedFinal >= 0 || headers.length >= 4) {
      format = 'code-midterm-final-official';
      midtermIdx = detectedMidterm >= 0 ? detectedMidterm : 1;
      finalIdx = detectedFinal >= 0 ? detectedFinal : 2;
      officialIdx =
        detectedOfficial >= 0 ? detectedOfficial : detectedGrade >= 0 ? detectedGrade : 3;
    } else {
      format = 'code-grade';
      gradeIdx =
        detectedGrade >= 0 ? detectedGrade : detectedOfficial >= 0 ? detectedOfficial : 1;
    }
  } else {
    format = firstCells.length >= 4 ? 'code-midterm-final-official' : 'code-grade';
  }

  const dataLines = hasHeader ? nonEmptyLines.slice(1) : nonEmptyLines;
  const rows: ParsedGradeCsvRow[] = [];
  const errors: CsvParseError[] = [];

  for (const { lineNumber, text } of dataLines) {
    const cells = splitCsvLine(text);
    const code = (cells[codeIdx] ?? '').trim().toUpperCase();

    if (!code) {
      errors.push({ lineNumber, rawLine: text, reason: 'Missing subject code' });
      continue;
    }

    if (format === 'code-grade') {
      if (cells.length < 2) {
        errors.push({
          lineNumber,
          rawLine: text,
          reason: 'Expected at least 2 columns (code,grade)',
        });
        continue;
      }

      const parsedGrade = parseOptionalGrade(cells[gradeIdx], 'overall');
      if (parsedGrade.error) {
        errors.push({ lineNumber, rawLine: text, reason: parsedGrade.error });
        continue;
      }
      if (parsedGrade.value === null) {
        errors.push({ lineNumber, rawLine: text, reason: 'Missing grade value' });
        continue;
      }

      rows.push({
        code,
        midtermGrade: null,
        finalTermGrade: null,
        overallGrade: parsedGrade.value,
        lineNumber,
      });
    } else {
      const midterm = parseOptionalGrade(cells[midtermIdx], 'midterm');
      const finalTerm = parseOptionalGrade(cells[finalIdx], 'final');
      const official = parseOptionalGrade(cells[officialIdx], 'official');

      const rowError = midterm.error ?? finalTerm.error ?? official.error;
      if (rowError) {
        errors.push({ lineNumber, rawLine: text, reason: rowError });
        continue;
      }

      if (midterm.value === null && finalTerm.value === null && official.value === null) {
        errors.push({
          lineNumber,
          rawLine: text,
          reason: 'At least one grade column (midterm, final, or official) is required',
        });
        continue;
      }

      rows.push({
        code,
        midtermGrade: midterm.value,
        finalTermGrade: finalTerm.value,
        overallGrade: official.value,
        lineNumber,
      });
    }
  }

  return {
    rows,
    errors,
    hasHeader,
    format,
  };
}
