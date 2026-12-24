# MAGNAnakaw

An offline-first iOS and Android academic tracker built with **React Native + Expo** to track, simulate, and protect a **4.73+ final-semester GWA** across 17.0 units toward a **4.60+ cumulative GWA** (Magna Cum Laude) for BS Computer Engineering at CIT-U.

## Overview

MAGNAnakaw runs 100% locally with no account, server, or internet connection required.

### Core Modules

- **Mission Control Dashboard** — Projected cumulative GWA, final-semester GWA, distance to 4.60, "Points Left to Lose" budget bar, Next-Up Radar, and thumb-zone Quick-Log button.
- **GWA Calculator** — Pre-seeded 193.0-unit BS Computer Engineering (2018–2019) curriculum, baseline editor, CSV import, and global Confirmed/Projected mode.
- **Path to 4.60 Solver** — Lock expected grades to compute minimum required grades across unlocked subjects and post-midterm final-term targets, with impossible-combination detection.
- **Syllabus Point-Budget Tracker** — Per-subject weighted categories with live standing (% and 1.0–5.0), best-case ceiling, and worst-case floor.
- **Review Center** — Offline PDF Vault, spaced-repetition flashcards, custom quizzes with attempt history, and exam Readiness %.
- **Mistake Log** — Fast post-quiz/exam mistake capture with error tags and one-tap subject filtering.
- **Schedule & Exam Radar** — Weekly timetable, exam/milestone calendar, heavy-load collision detection, and configurable local reminders.
- **Local Backup** — One-tap JSON/CSV export and restore.

## Tech Stack

| Layer         | Technology                                                     |
| ------------- | -------------------------------------------------------------- |
| Framework     | React Native + Expo (SDK 52+), TypeScript, Expo Router         |
| Styling       | NativeWind (Tailwind CSS) — OLED dark mode by default          |
| Database      | `expo-sqlite` (synchronous API)                                |
| State         | Zustand (synced with SQLite)                                   |
| PDF Vault     | `expo-file-system`, `expo-document-picker`, `react-native-pdf` |
| Notifications | `expo-notifications`                                           |
| Backup        | JSON/CSV export & import via `expo-sharing`                    |

## Branching Strategy

- `main` — Stable baseline and releases
- `develop` — Active integration branch
- `chore/*` / `feat/*` / `fix/*` — Short-lived working branches cut from `develop`
