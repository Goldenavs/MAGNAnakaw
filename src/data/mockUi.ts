import { ACTIVE_TERM_SUBJECTS } from './curriculum';

export interface ActiveSubjectUi {
  code: string;
  name: string;
  units: number;
  weightPct: number;
  colorHex: string;
  midterm: number;
  finalTerm: number;
  official: number;
  projected: number;
  standingPct: number;
  ceiling: number;
  floor: number;
  status: 'on-track' | 'buffer' | 'at-risk';
  readinessPct: number;
  midtermWeight: number;
  finalWeight: number;
}

export const MOCK_ACTIVE_SUBJECTS: ActiveSubjectUi[] = [
  {
    code: ACTIVE_TERM_SUBJECTS[0].code,
    name: ACTIVE_TERM_SUBJECTS[0].name,
    units: 4.0,
    weightPct: 23.5,
    colorHex: ACTIVE_TERM_SUBJECTS[0].colorHex,
    midterm: 4.8,
    finalTerm: 4.9,
    official: 4.9,
    projected: 4.9,
    standingPct: 94.2,
    ceiling: 5.0,
    floor: 3.9,
    status: 'on-track',
    readinessPct: 86,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
  {
    code: ACTIVE_TERM_SUBJECTS[1].code,
    name: ACTIVE_TERM_SUBJECTS[1].name,
    units: 3.0,
    weightPct: 17.6,
    colorHex: ACTIVE_TERM_SUBJECTS[1].colorHex,
    midterm: 4.7,
    finalTerm: 4.8,
    official: 4.8,
    projected: 4.8,
    standingPct: 91.5,
    ceiling: 4.9,
    floor: 3.7,
    status: 'on-track',
    readinessPct: 78,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
  {
    code: ACTIVE_TERM_SUBJECTS[2].code,
    name: ACTIVE_TERM_SUBJECTS[2].name,
    units: 3.0,
    weightPct: 17.6,
    colorHex: ACTIVE_TERM_SUBJECTS[2].colorHex,
    midterm: 4.5,
    finalTerm: 4.7,
    official: 4.6,
    projected: 4.7,
    standingPct: 88.0,
    ceiling: 4.9,
    floor: 3.4,
    status: 'buffer',
    readinessPct: 64,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
  {
    code: ACTIVE_TERM_SUBJECTS[3].code,
    name: ACTIVE_TERM_SUBJECTS[3].name,
    units: 3.0,
    weightPct: 17.6,
    colorHex: ACTIVE_TERM_SUBJECTS[3].colorHex,
    midterm: 4.9,
    finalTerm: 4.9,
    official: 4.9,
    projected: 4.9,
    standingPct: 95.8,
    ceiling: 5.0,
    floor: 4.1,
    status: 'on-track',
    readinessPct: 92,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
  {
    code: ACTIVE_TERM_SUBJECTS[4].code,
    name: ACTIVE_TERM_SUBJECTS[4].name,
    units: 3.0,
    weightPct: 17.6,
    colorHex: ACTIVE_TERM_SUBJECTS[4].colorHex,
    midterm: 4.4,
    finalTerm: 4.6,
    official: 4.5,
    projected: 4.6,
    standingPct: 85.4,
    ceiling: 4.8,
    floor: 3.2,
    status: 'at-risk',
    readinessPct: 52,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
  {
    code: ACTIVE_TERM_SUBJECTS[5].code,
    name: ACTIVE_TERM_SUBJECTS[5].name,
    units: 1.0,
    weightPct: 5.9,
    colorHex: ACTIVE_TERM_SUBJECTS[5].colorHex,
    midterm: 5.0,
    finalTerm: 5.0,
    official: 5.0,
    projected: 5.0,
    standingPct: 98.0,
    ceiling: 5.0,
    floor: 4.5,
    status: 'on-track',
    readinessPct: 95,
    midtermWeight: 0.4,
    finalWeight: 0.6,
  },
];

export interface SyllabusCategoryUi {
  id: string;
  name: string;
  weightPct: number;
  currentPct: number;
  items: { id: string; title: string; earned: number; max: number; date: string }[];
}

export const MOCK_SYLLABUS_BY_SUBJECT: Record<string, SyllabusCategoryUi[]> = {
  CPE462: [
    {
      id: 'c1',
      name: 'System Milestones',
      weightPct: 35,
      currentPct: 96.0,
      items: [
        { id: 'a1', title: 'Architecture Defense', earned: 48, max: 50, date: 'Feb 14' },
        { id: 'a2', title: 'PCB Rev 2 Validation', earned: 48, max: 50, date: 'Mar 02' },
      ],
    },
    {
      id: 'c2',
      name: 'Final Defense & Demo',
      weightPct: 40,
      currentPct: 92.5,
      items: [
        { id: 'a3', title: 'Pre-Oral Dry Run', earned: 37, max: 40, date: 'Mar 12' },
      ],
    },
    {
      id: 'c3',
      name: 'Documentation',
      weightPct: 15,
      currentPct: 94.0,
      items: [
        { id: 'a4', title: 'Chapter 4–5 Draft', earned: 47, max: 50, date: 'Mar 08' },
      ],
    },
    {
      id: 'c4',
      name: 'Adviser Consultations',
      weightPct: 10,
      currentPct: 100.0,
      items: [
        { id: 'a5', title: 'Weeks 1–8 Logbook', earned: 20, max: 20, date: 'Mar 10' },
      ],
    },
  ],
  DEFAULT: [
    {
      id: 'd1',
      name: 'Quizzes',
      weightPct: 25,
      currentPct: 90.0,
      items: [
        { id: 'da1', title: 'Quiz 1', earned: 18, max: 20, date: 'Feb 06' },
        { id: 'da2', title: 'Quiz 2', earned: 27, max: 30, date: 'Feb 21' },
      ],
    },
    {
      id: 'd2',
      name: 'Lab / Projects',
      weightPct: 25,
      currentPct: 94.0,
      items: [{ id: 'da3', title: 'Case Study 1', earned: 47, max: 50, date: 'Mar 01' }],
    },
    {
      id: 'd3',
      name: 'Major Exam',
      weightPct: 40,
      currentPct: 89.0,
      items: [{ id: 'da4', title: 'Midterm Exam', earned: 89, max: 100, date: 'Mar 10' }],
    },
    {
      id: 'd4',
      name: 'Attendance',
      weightPct: 10,
      currentPct: 100.0,
      items: [
        { id: 'da5', title: 'Midterm Period', earned: 10, max: 10, date: 'Mar 11' },
      ],
    },
  ],
};

export interface RadarEventUi {
  id: string;
  subjectCode: string;
  colorHex: string;
  title: string;
  type: 'exam' | 'quiz' | 'milestone' | 'submission';
  dueLabel: string;
  countdown: string;
  effort: 'Light' | 'Medium' | 'Heavy';
  weightPct: number;
  readinessPct: number;
  reminderEnabled: boolean;
  collisionGroup?: string;
}

export const MOCK_RADAR_EVENTS: RadarEventUi[] = [
  {
    id: 'ev1',
    subjectCode: 'CPE462',
    colorHex: '#FF6B00',
    title: 'Hardware Integration Demo',
    type: 'milestone',
    dueLabel: 'Mar 19 · 13:30',
    countdown: '3d 14h',
    effort: 'Heavy',
    weightPct: 23.5,
    readinessPct: 86,
    reminderEnabled: true,
    collisionGroup: 'Week 10 Collision · 3 Heavy',
  },
  {
    id: 'ev2',
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    title: 'Midterm Exam — CPM & PERT',
    type: 'exam',
    dueLabel: 'Mar 20 · 10:00',
    countdown: '4d 10h',
    effort: 'Heavy',
    weightPct: 17.6,
    readinessPct: 64,
    reminderEnabled: true,
    collisionGroup: 'Week 10 Collision · 3 Heavy',
  },
  {
    id: 'ev3',
    subjectCode: 'SOCSCI031',
    colorHex: '#F59E0B',
    title: 'Primary Sources Critique Exam',
    type: 'exam',
    dueLabel: 'Mar 21 · 15:00',
    countdown: '5d 15h',
    effort: 'Heavy',
    weightPct: 17.6,
    readinessPct: 52,
    reminderEnabled: true,
    collisionGroup: 'Week 10 Collision · 3 Heavy',
  },
  {
    id: 'ev4',
    subjectCode: 'CPE432',
    colorHex: '#38BDF8',
    title: 'Edge AI Inference Quiz 3',
    type: 'quiz',
    dueLabel: 'Mar 24 · 09:00',
    countdown: '8d 09h',
    effort: 'Medium',
    weightPct: 17.6,
    readinessPct: 78,
    reminderEnabled: true,
  },
  {
    id: 'ev5',
    subjectCode: 'CPE482',
    colorHex: '#EC4899',
    title: 'Plant Visit Reflection #2',
    type: 'submission',
    dueLabel: 'Mar 27 · 23:59',
    countdown: '11d 23h',
    effort: 'Light',
    weightPct: 5.9,
    readinessPct: 95,
    reminderEnabled: false,
  },
];

export interface PdfDocUi {
  id: string;
  subjectCode: string;
  colorHex: string;
  title: string;
  tag: 'Midterms' | 'Finals' | 'High-Yield' | 'Formula Sheet';
  pages: number;
  sizeMb: string;
  addedAt: string;
}

export const MOCK_PDFS: PdfDocUi[] = [
  {
    id: 'pdf1',
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    title: 'CPM_PERT_Formula_Sheet.pdf',
    tag: 'Formula Sheet',
    pages: 6,
    sizeMb: '1.2 MB',
    addedAt: 'Mar 04',
  },
  {
    id: 'pdf2',
    subjectCode: 'CPE432',
    colorHex: '#38BDF8',
    title: 'TinyML_Quantization_Notes.pdf',
    tag: 'High-Yield',
    pages: 24,
    sizeMb: '4.8 MB',
    addedAt: 'Mar 07',
  },
  {
    id: 'pdf3',
    subjectCode: 'SOCSCI031',
    colorHex: '#F59E0B',
    title: 'Cavite_Mutiny_Primary_Texts.pdf',
    tag: 'Midterms',
    pages: 18,
    sizeMb: '2.6 MB',
    addedAt: 'Mar 09',
  },
  {
    id: 'pdf4',
    subjectCode: 'RIZAL031',
    colorHex: '#22C55E',
    title: 'Noli_Fili_Key_Chapters.pdf',
    tag: 'Finals',
    pages: 32,
    sizeMb: '3.1 MB',
    addedAt: 'Mar 11',
  },
  {
    id: 'pdf5',
    subjectCode: 'CPE462',
    colorHex: '#FF6B00',
    title: 'Capstone_Rubric_and_Checklist.pdf',
    tag: 'High-Yield',
    pages: 8,
    sizeMb: '0.9 MB',
    addedAt: 'Feb 20',
  },
];

export interface FlashcardDeckUi {
  subjectCode: string;
  colorHex: string;
  subjectName: string;
  dueCount: number;
  totalCount: number;
  masteryPct: number;
}

export const MOCK_FLASHCARD_DECKS: FlashcardDeckUi[] = [
  {
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    subjectName: 'Engineering Management',
    dueCount: 14,
    totalCount: 42,
    masteryPct: 68,
  },
  {
    subjectCode: 'SOCSCI031',
    colorHex: '#F59E0B',
    subjectName: 'Readings in Philippine History',
    dueCount: 19,
    totalCount: 50,
    masteryPct: 54,
  },
  {
    subjectCode: 'CPE432',
    colorHex: '#38BDF8',
    subjectName: 'Emerging Technologies in CPE',
    dueCount: 7,
    totalCount: 36,
    masteryPct: 81,
  },
  {
    subjectCode: 'RIZAL031',
    colorHex: '#22C55E',
    subjectName: 'The Life and Works of Rizal',
    dueCount: 3,
    totalCount: 48,
    masteryPct: 92,
  },
];

export interface QuizItemUi {
  id: string;
  subjectCode: string;
  colorHex: string;
  title: string;
  questionCount: number;
  lastScorePct: number | null;
  attempts: number;
  lastTaken: string;
}

export const MOCK_QUIZZES: QuizItemUi[] = [
  {
    id: 'q1',
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    title: 'Decision Trees & Expected Value',
    questionCount: 15,
    lastScorePct: 80,
    attempts: 3,
    lastTaken: 'Yesterday',
  },
  {
    id: 'q2',
    subjectCode: 'CPE432',
    colorHex: '#38BDF8',
    title: 'Transformer Attention & Edge Deployment',
    questionCount: 20,
    lastScorePct: 90,
    attempts: 2,
    lastTaken: '2d ago',
  },
  {
    id: 'q3',
    subjectCode: 'SOCSCI031',
    colorHex: '#F59E0B',
    title: 'Primary vs Secondary Sources Drill',
    questionCount: 12,
    lastScorePct: 58,
    attempts: 1,
    lastTaken: '4d ago',
  },
  {
    id: 'q4',
    subjectCode: 'RIZAL031',
    colorHex: '#22C55E',
    title: 'RA 1425 & 19th Century Context',
    questionCount: 15,
    lastScorePct: 93,
    attempts: 2,
    lastTaken: '5d ago',
  },
];

export interface MistakeItemUi {
  id: string;
  subjectCode: string;
  colorHex: string;
  source: 'Quiz' | 'Exam' | 'Practice';
  errorTag: 'Careless' | 'Forgot Concept' | 'Misread Question' | 'Time Pressure';
  summary: string;
  date: string;
  resolved: boolean;
}

export const MOCK_MISTAKES: MistakeItemUi[] = [
  {
    id: 'm1',
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    source: 'Quiz',
    errorTag: 'Careless',
    summary: 'Used ES instead of LS when computing total slack on non-critical path.',
    date: 'Mar 12',
    resolved: false,
  },
  {
    id: 'm2',
    subjectCode: 'SOCSCI031',
    colorHex: '#F59E0B',
    source: 'Exam',
    errorTag: 'Forgot Concept',
    summary:
      'Mixed up Montero y Vidal account with Izquierdo report on 1872 Cavite Mutiny.',
    date: 'Mar 10',
    resolved: false,
  },
  {
    id: 'm3',
    subjectCode: 'CPE432',
    colorHex: '#38BDF8',
    source: 'Practice',
    errorTag: 'Misread Question',
    summary: 'Calculated INT8 latency speedup instead of memory footprint reduction.',
    date: 'Mar 08',
    resolved: true,
  },
  {
    id: 'm4',
    subjectCode: 'ES034',
    colorHex: '#A855F7',
    source: 'Practice',
    errorTag: 'Time Pressure',
    summary:
      'Left last 2 crashing-cost sub-items blank after spending 18 min on network diagram.',
    date: 'Mar 05',
    resolved: false,
  },
];

export interface TimetableSlotUi {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  start: string;
  end: string;
  subjectCode: string;
  subjectName: string;
  room: string;
  professor: string;
  colorHex: string;
}

export const MOCK_TIMETABLE: TimetableSlotUi[] = [
  {
    id: 't1',
    day: 'Mon',
    start: '08:30',
    end: '10:00',
    subjectCode: 'CPE432',
    subjectName: 'Emerging Technologies in CPE',
    room: 'GLE 402',
    professor: 'Engr. R. Villanueva',
    colorHex: '#38BDF8',
  },
  {
    id: 't2',
    day: 'Mon',
    start: '13:30',
    end: '15:00',
    subjectCode: 'ES034',
    subjectName: 'Engineering Management',
    room: 'NGE 204',
    professor: 'Engr. M. Dizon',
    colorHex: '#A855F7',
  },
  {
    id: 't3',
    day: 'Tue',
    start: '10:00',
    end: '11:30',
    subjectCode: 'RIZAL031',
    subjectName: 'The Life and Works of Rizal',
    room: 'ACAD 308',
    professor: 'Prof. L. Santos',
    colorHex: '#22C55E',
  },
  {
    id: 't4',
    day: 'Tue',
    start: '13:00',
    end: '17:00',
    subjectCode: 'CPE462',
    subjectName: 'CPE Practice and Design 2',
    room: 'CPE Lab 2',
    professor: 'Engr. C. Navarro',
    colorHex: '#FF6B00',
  },
  {
    id: 't5',
    day: 'Wed',
    start: '08:30',
    end: '10:00',
    subjectCode: 'CPE432',
    subjectName: 'Emerging Technologies in CPE',
    room: 'GLE 402',
    professor: 'Engr. R. Villanueva',
    colorHex: '#38BDF8',
  },
  {
    id: 't6',
    day: 'Wed',
    start: '15:00',
    end: '16:30',
    subjectCode: 'SOCSCI031',
    subjectName: 'Readings in Philippine History',
    room: 'ACAD 214',
    professor: 'Prof. E. Bautista',
    colorHex: '#F59E0B',
  },
  {
    id: 't7',
    day: 'Thu',
    start: '13:00',
    end: '17:00',
    subjectCode: 'CPE462',
    subjectName: 'CPE Practice and Design 2',
    room: 'CPE Lab 2',
    professor: 'Engr. C. Navarro',
    colorHex: '#FF6B00',
  },
  {
    id: 't8',
    day: 'Fri',
    start: '13:30',
    end: '15:00',
    subjectCode: 'ES034',
    subjectName: 'Engineering Management',
    room: 'NGE 204',
    professor: 'Engr. M. Dizon',
    colorHex: '#A855F7',
  },
  {
    id: 't9',
    day: 'Sat',
    start: '09:00',
    end: '12:00',
    subjectCode: 'CPE482',
    subjectName: 'Seminars and Field Trips',
    room: 'AUDITORIUM',
    professor: 'Engr. J. Reyes',
    colorHex: '#EC4899',
  },
];
