import { describe, expect, it } from 'vitest';
import {
  ACTIVE_TERM_SUBJECTS,
  CURRICULUM_SUBJECTS,
  PRIOR_TERM_SUBJECTS,
} from './curriculum';

const sum = (values: number[]) => values.reduce((acc, n) => acc + n, 0);

describe('CIT-U BS CpE (2018–2019) curriculum seed data', () => {
  it('matches the official 193.0 total units (162.0 lec + 31.0 lab)', () => {
    expect(sum(CURRICULUM_SUBJECTS.map((s) => s.lecUnits))).toBe(162);
    expect(sum(CURRICULUM_SUBJECTS.map((s) => s.labUnits))).toBe(31);
    expect(sum(CURRICULUM_SUBJECTS.map((s) => s.totalUnits))).toBe(193);
  });

  it('splits cleanly into 176.0 prior units and 17.0 active-term units', () => {
    expect(sum(PRIOR_TERM_SUBJECTS.map((s) => s.totalUnits))).toBe(176);
    expect(sum(ACTIVE_TERM_SUBJECTS.map((s) => s.totalUnits))).toBe(17);
    expect(ACTIVE_TERM_SUBJECTS).toHaveLength(6);
  });

  it('excludes NSTP111 and NSTP112 from GWA calculations (187.0 GWA-counted units)', () => {
    const nonGwaSubjects = CURRICULUM_SUBJECTS.filter((s) => !s.isGwaCounted);
    expect(nonGwaSubjects.map((s) => s.code)).toEqual(['NSTP111', 'NSTP112']);
    expect(sum(nonGwaSubjects.map((s) => s.totalUnits))).toBe(6);

    const gwaCountedUnits = sum(
      CURRICULUM_SUBJECTS.filter((s) => s.isGwaCounted).map((s) => s.totalUnits)
    );
    expect(gwaCountedUnits).toBe(187);
  });

  it('has unique subject codes and consistent lec + lab = total units', () => {
    const codes = new Set(CURRICULUM_SUBJECTS.map((s) => s.code));
    expect(codes.size).toBe(CURRICULUM_SUBJECTS.length);

    for (const subject of CURRICULUM_SUBJECTS) {
      expect(subject.lecUnits + subject.labUnits).toBe(subject.totalUnits);
    }
  });
});
