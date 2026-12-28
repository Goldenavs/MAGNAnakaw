import { describe, expect, it } from 'vitest';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  parseAndValidateBackup,
  parseGradesCsv,
  REQUIRED_BACKUP_ARRAY_TABLES,
  serializeBackup,
  type BackupTables,
} from './backupEngine';

function createEmptyBackupTables(): BackupTables {
  const tables = {} as Record<string, unknown>;
  for (const name of REQUIRED_BACKUP_ARRAY_TABLES) {
    tables[name] = [];
  }
  tables.appSettings = {
    targetCumGwa: 4.6,
    gradeMode: 'projected',
    reminderOffsetsMinutes: [10080, 4320, 1440, 120],
  };
  return tables as BackupTables;
}

describe('backupEngine — serializeBackup & parseAndValidateBackup', () => {
  it('round-trips a valid backup payload cleanly', () => {
    const tables = createEmptyBackupTables();
    tables.subjects = [{ id: 1, code: 'CPE462', totalUnits: 4 }];

    const json = serializeBackup(tables, '2026-03-15T10:00:00.000Z');
    const parsed = parseAndValidateBackup(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.app).toBe(BACKUP_APP_ID);
      expect(parsed.payload.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
      expect(parsed.payload.exportedAt).toBe('2026-03-15T10:00:00.000Z');
      expect(parsed.payload.tables.subjects).toHaveLength(1);
      expect(parsed.payload.tables.appSettings.targetCumGwa).toBe(4.6);
    }
  });

  it('rejects malformed JSON, wrong app ID, unsupported schemaVersion, invalid appSettings, and missing/unknown tables', () => {
    expect(parseAndValidateBackup('{not json').ok).toBe(false);

    const badApp = parseAndValidateBackup(
      JSON.stringify({
        app: 'other-app',
        schemaVersion: 1,
        exportedAt: '2026-03-15T10:00:00.000Z',
        tables: createEmptyBackupTables(),
      })
    );
    expect(badApp.ok).toBe(false);

    const badVersion = parseAndValidateBackup(
      JSON.stringify({
        app: BACKUP_APP_ID,
        schemaVersion: 99,
        exportedAt: '2026-03-15T10:00:00.000Z',
        tables: createEmptyBackupTables(),
      })
    );
    expect(badVersion.ok).toBe(false);

    const missingTable = createEmptyBackupTables() as Record<string, unknown>;
    delete missingTable.grades;
    const badTables = parseAndValidateBackup(
      JSON.stringify({
        app: BACKUP_APP_ID,
        schemaVersion: 1,
        exportedAt: '2026-03-15T10:00:00.000Z',
        tables: missingTable,
      })
    );
    expect(badTables.ok).toBe(false);

    const badSettings = {
      ...createEmptyBackupTables(),
      appSettings: {
        targetCumGwa: 9.9,
        gradeMode: 'invalid',
        reminderOffsetsMinutes: [],
      },
    };
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          app: BACKUP_APP_ID,
          schemaVersion: 1,
          exportedAt: '2026-03-15T10:00:00.000Z',
          tables: badSettings,
        })
      ).ok
    ).toBe(false);

    const extraTable = {
      ...createEmptyBackupTables(),
      rogue_table: [],
    };
    const badExtra = parseAndValidateBackup(
      JSON.stringify({
        app: BACKUP_APP_ID,
        schemaVersion: 1,
        exportedAt: '2026-03-15T10:00:00.000Z',
        tables: extraTable,
      })
    );
    expect(badExtra.ok).toBe(false);
  });
});

describe('backupEngine — parseGradesCsv', () => {
  it('parses code,grade CSV with auto-detected header', () => {
    const csv = ['code,grade', 'math137,4.8', 'CHEM131,4.6', 'CPE161,4.9'].join('\n');

    const result = parseGradesCsv(csv);
    expect(result.hasHeader).toBe(true);
    expect(result.format).toBe('code-grade');
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toEqual([
      {
        code: 'MATH137',
        midtermGrade: null,
        finalTermGrade: null,
        overallGrade: 4.8,
        lineNumber: 2,
      },
      {
        code: 'CHEM131',
        midtermGrade: null,
        finalTermGrade: null,
        overallGrade: 4.6,
        lineNumber: 3,
      },
      {
        code: 'CPE161',
        midtermGrade: null,
        finalTermGrade: null,
        overallGrade: 4.9,
        lineNumber: 4,
      },
    ]);
  });

  it('parses code,grade CSV without header', () => {
    const csv = 'MATH137,4.7\r\nCPE162,4.5\r\n';
    const result = parseGradesCsv(csv);

    expect(result.hasHeader).toBe(false);
    expect(result.format).toBe('code-grade');
    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0].overallGrade).toBe(4.7);
  });

  it('parses code,midterm,final,official CSV with partial cells and reports invalid rows', () => {
    const csv = [
      '\uFEFFcode,midterm,final,official',
      'CPE462,4.8,4.9,4.9',
      'ES034,4.5,,',
      'SOCSCI031,,,4.6',
      'BADGRADE,6.0,4.5,4.5',
      'EMPTYROW,,,',
    ].join('\n');

    const result = parseGradesCsv(csv);
    expect(result.hasHeader).toBe(true);
    expect(result.format).toBe('code-midterm-final-official');
    expect(result.rows).toEqual([
      {
        code: 'CPE462',
        midtermGrade: 4.8,
        finalTermGrade: 4.9,
        overallGrade: 4.9,
        lineNumber: 2,
      },
      {
        code: 'ES034',
        midtermGrade: 4.5,
        finalTermGrade: null,
        overallGrade: null,
        lineNumber: 3,
      },
      {
        code: 'SOCSCI031',
        midtermGrade: null,
        finalTermGrade: null,
        overallGrade: 4.6,
        lineNumber: 4,
      },
    ]);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].lineNumber).toBe(5);
    expect(result.errors[1].lineNumber).toBe(6);
  });
});
