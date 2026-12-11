## 2D · 10 December 2026

The 2D approval supersedes the previous hold. Local IndexedDB and SQLite schema 2 now store committed actions, active sessions and completed history. The original application and legacy browser key remain independent. See [migration steps, verification and outstanding device checks](AESTHETIC-Phase-2D.md). Phase 3 remains on hold.

# Migration changelog · 10 December 2026

## Baseline

Git HEAD 7f223f04f6b3a43a3c85ece464a18d2964117dbb on main. No tracked or staged changes before work. Existing untracked Aesthetic.zip and macOS metadata were left in place. Archive SHA-256 4383eea15c9c9474636066349575bb994e83175b913a1c0e1018ad868641fcee. Reference taken from HEAD, compared to the Phase 1 manifest. No user data was copied or converted.

## 2A

Added workspace configuration, strict compiler settings, package tasks, ESLint, Vitest and Node runners, CI, legacy reference check and routine preview shells. No original file edits. The original Python generators still work from the original project root. Use python3 scripts/reference.py for non-writing verification. Open installation and build checks are listed in the report.

## 2B

Extracted groups, exercises and initial plans from the v1 library. Retained source name, secondary, start, move, error, group, gear, level, reps and rest, plus legacy identity. Translated each routine prescription ID to a stable exercise key and preserved order, count, kg, reps and rest. The weekly default maps six assignments to stable templates and Sunday to null. Only built-in plans are mapped. A user-edited plan index must never be assumed to identify a starter.

## 2C

Added engine, synthetic tests, history snapshots and record calculations. The new commands support explicit set IDs and whole-session pause. V1 completed-only history is preserved. Pure input and acknowledgement policies cover the engine side of B1–B3. B4–B7 are corrected in the new package. The original app still exhibits its original defects by design. To compare or roll back, run the unchanged v1 distribution. The new shells have no user records to convert.

## Review hold

Do not treat a preview as a substitute for the working app. No storage adapter, user import, backend, media system or 3D work has started. Phase 2D awaits explicit authorization.
