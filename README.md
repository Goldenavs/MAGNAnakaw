# MAGNAnakaw

> **Offline-first academic mission control for protecting a Magna Cum Laude finish.**

MAGNAnakaw is a personal iOS and Android mobile app built with **React Native + Expo (SDK 58)** for a final-semester **BS Computer Engineering** student at **CIT-U**. It tracks, simulates, and protects the **4.73+ final-semester GWA** across 17.0 units needed to reach a **4.60+ cumulative GWA** across 193.0 total units.

Everything runs **100% locally** via SQLite and on-device file storage — no account, no cloud server, and no internet connection required.

---

## Academic Target at a Glance

- **Curriculum**: BS Computer Engineering (2018–2019, Software Development Track), **193.0 total units** (176.0 completed + 17.0 final semester)
- **GWA-Counted Units**: **187.0 units** (170.0 prior + 17.0 final semester) — `NSTP111` and `NSTP112` (6.0 units) are tracked in the curriculum as non-academic subjects and excluded from semestral and cumulative GWA calculations
- **Grading Scale**: `1.0` (lowest) to `5.0` (highest)
- **Target**: **4.73+** final-semester GWA -> **4.60+** cumulative GWA
- **Deficit Budget**: `17.0 × (5.00 - 4.73) = 4.59` unit-points below straight 5.0

### Active Term Subjects (4th Year, 2nd Semester — 17.0 Units)

| Code        | Subject                        | Lec | Lab | Units | GWA Weight |
| ----------- | ------------------------------ | --: | --: | ----: | ---------: |
| `CPE462`    | CPE Practice and Design 2      | 2.0 | 2.0 |   4.0 |      23.5% |
| `CPE432`    | Emerging Technologies in CPE   | 3.0 | 0.0 |   3.0 |      17.6% |
| `ES034`     | Engineering Management         | 3.0 | 0.0 |   3.0 |      17.6% |
| `RIZAL031`  | The Life and Works of Rizal    | 3.0 | 0.0 |   3.0 |      17.6% |
| `SOCSCI031` | Readings in Philippine History | 3.0 | 0.0 |   3.0 |      17.6% |
| `CPE482`    | Seminars and Field Trips       | 0.0 | 1.0 |   1.0 |       5.9% |

---

## Core Modules

- **Mission Control Dashboard** — Hero card (projected cumulative GWA, final-semester GWA, distance to 4.60), "Points Left to Lose" budget bar, Next-Up Radar (top 3 upcoming exams/milestones with live countdowns and weight badges), and a thumb-zone floating Quick-Log button.
- **GWA Calculator** — Pre-seeded 193.0-unit curriculum with a 176-unit baseline editor, CSV import, final-semester sheet (Midterm Standing, Final Term, Official Final), and a global **Confirmed / Projected** switch so what-if simulations never overwrite confirmed records.
- **Path to 4.60 Solver** — Lock expected grades on one or more subjects to compute the minimum grade needed across unlocked subjects, calculate post-midterm final-term targets from subject weights, and flag impossible combinations (`> 5.0`).
- **Syllabus Point-Budget Tracker** — Custom per-subject percentage categories with live standing (`%` and `1.0–5.0`), best-case ceiling (100% remaining), worst-case floor (0% remaining), and risk color-coding.
- **Review Center** — Offline PDF Vault (`Midterms`, `Finals`, `High-Yield`, `Formula Sheet`), SM-2 spaced-repetition flashcards (`Again / Hard / Good / Easy`), custom MCQ/identification/problem-solving quizzes with attempt history, and exam Readiness `%`.
- **Mistake Log** — Rapid post-quiz/exam capture with error tags (`Careless`, `Forgot Concept`, `Misread Question`, `Time Pressure`) and one-tap subject filtering before exams.
- **Schedule & Exam Radar** — Weekly timetable, exam/milestone calendar with effort tags (`Light`, `Medium`, `Heavy`), heavy-load collision detection (`2+` heavy items), and configurable local reminders (`7d`, `3d`, `1d`, `2h`).
- **Local Backup & Restore** — One-tap JSON/CSV export and restore shared via `expo-sharing`.

---

## Tech Stack

| Layer             | Technology                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------- |
| Framework         | React Native `0.88`, Expo SDK `58`, TypeScript `6`, Expo Router                          |
| Styling           | NativeWind v4 (`tailwindcss 3.4`), OLED dark mode by default                             |
| Typography        | Space Grotesk (headings), Plus Jakarta Sans (body), JetBrains Mono (metrics)             |
| Database          | `expo-sqlite` (synchronous API, 100% offline)                                            |
| State Management  | Zustand (synced with SQLite)                                                             |
| PDF Vault         | `expo-file-system`, `expo-document-picker`, `react-native-pdf`, `react-native-blob-util` |
| Notifications     | `expo-notifications` (local scheduled reminders)                                         |
| Backup & Sharing  | JSON/CSV export & import via `expo-sharing`                                              |
| Testing & Quality | Vitest, TypeScript (`tsc --noEmit`), ESLint (`eslint-config-expo`), Prettier             |

---

## Visual Design Tokens (OLED Dark Mode)

| Role                    | Token                         | Hex                   |
| ----------------------- | ----------------------------- | --------------------- |
| Background              | `bg`                          | `#0B0D10`             |
| Surface / Cards         | `surface`                     | `#14181F`             |
| Elevated / Modals       | `elevated`                    | `#1C222B`             |
| Primary Accent          | `accent`                      | `#FF6B00`             |
| Secondary Accent        | `accent-secondary`            | `#FF9E44`             |
| Borders                 | `border`                      | `#262E3A`             |
| Text Primary / Muted    | `text-primary` / `text-muted` | `#F4F6F8` / `#8E9AAB` |
| On Track (4.80–5.00)    | `status-on-track`             | `#22C55E`             |
| Buffer Zone (4.50–4.79) | `status-buffer`               | `#F59E0B`             |
| At Risk (< 4.50)        | `status-at-risk`              | `#EF4444`             |

---

## Project Structure

```text
MAGNAnakaw/
├── app.json                 # Expo SDK 58 config, dark theme, native plugins
├── eas.json                 # EAS Build profiles (development, preview, production)
├── eslint.config.js         # Flat ESLint config (expo + prettier)
├── tailwind.config.js       # NativeWind theme tokens & font families
├── vitest.config.ts         # Vitest config with @/* path alias
├── assets/                  # App icons & splash assets
└── src/
    ├── app/                 # Expo Router screens & layouts
    ├── components/          # Reusable OLED UI components
    ├── db/                  # expo-sqlite schema, migrations, seed & repositories
    ├── domain/              # Pure TypeScript engines (GWA, solver, SRS, budget)
    ├── stores/              # Zustand state stores synced with SQLite
    ├── theme/               # Design tokens (colors & font constants)
    └── global.css           # Tailwind CSS directives
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (tested on Node 24) and **npm** 10+
- **Android Studio / Xcode** or **EAS CLI** for native development builds

> **Note on Native Builds**: Because the offline PDF Vault uses `react-native-pdf` (native module), full PDF rendering requires an **Expo Development Build** (`expo-dev-client` / `eas build --profile development`) rather than Expo Go.

### Installation

```bash
git clone https://github.com/Goldenavs/MAGNAnakaw.git
cd MAGNAnakaw
npm install
```

### Available Scripts

| Command                | Description                                          |
| ---------------------- | ---------------------------------------------------- |
| `npm start`            | Start the Expo Metro bundler                         |
| `npm run android`      | Start Expo targeting Android                         |
| `npm run ios`          | Start Expo targeting iOS                             |
| `npm run web`          | Start Expo targeting Web                             |
| `npm run typecheck`    | Run strict TypeScript check (`tsc --noEmit`)         |
| `npm run lint`         | Run ESLint across the repository                     |
| `npm run lint:fix`     | Auto-fix ESLint issues                               |
| `npm run format`       | Format all files with Prettier                       |
| `npm run format:check` | Verify Prettier formatting                           |
| `npm test`             | Run Vitest unit tests                                |
| `npm run check`        | Run `typecheck`, `lint`, and `format:check` together |

---

## Build Roadmap

1. **Phase 1 — Foundation (Pre-Semester)**: Expo SDK 58 + NativeWind setup, OLED theme & fonts, seeded SQLite database, Mission Control Dashboard, GWA Calculator, and Path to 4.60 Solver.
2. **Phase 2 — Curating (Before Day 1)**: Offline PDF Vault, SM-2 Flashcards, and Custom Quizzes.
3. **Phase 3 — Enrollment Week**: Weekly Timetable, Exam Radar, Collision Detection, and Local Reminders.
4. **Phase 4 — In Semester**: Syllabus Point-Budget Tracker, Mistake Log, Exam Readiness `%`, and JSON/CSV Backup & Restore.

---

## Branching Strategy

- `main` — Stable baseline and releases
- `develop` — Active integration branch (PR target)
- `chore/*`, `feat/*`, `fix/*` — Short-lived working branches merged into `develop` via Pull Request
