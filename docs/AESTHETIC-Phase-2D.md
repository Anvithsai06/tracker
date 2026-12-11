# AESTHETIC · Phase 2D implementation and verification

10 December 2026 · Local persistence · Source and host checks passed. Live browser and native acceptance remain open.

This report supersedes the preview-only status in the earlier review. Work resumed in the 2A–2C workspace. The existing exercise catalog, workout engine, v1 application and reference files were preserved. No cloud services, accounts or Phase 3 work were introduced.

## What users can recover

Starting a plan, applying set edits, completing, skipping, undoing, adding and removing sets, navigating, changing rest, pausing, resuming, finishing and discarding all use the same command path. Start a routine from its expanded card. Wait for the device save indicator before closing. Draft input is committed on Apply or confirmation. The next launch reads the last committed state. An expired running rest advances once on reload or wake. Manually paused timers stay frozen. Finishing saves completed sets only, and early finish asks for confirmation. The history views compute load, repetitions and personal-record counts from stored sets.

A transaction that never committed cannot be recovered as a completed action. Retry uses the same operation ID while the app is open. A stale client must reload and review current data. A successful write followed by a read failure displays an unconfirmed result. Retrying cannot duplicate a finished workout. If no copy can be validated, the application blocks changes and keeps the original data. Do not clear browser data or uninstall the mobile app as a recovery step.

## Architecture

```mermaid
flowchart TD
 W["Next.js client"] --> T["Shared Tracker"]
 M["Expo client"] --> T
 T --> R["Repository and operation ID"]
 R --> I["IndexedDB transaction"]
 R --> S["SQLite transaction"]
 I --> V["Check receipt, revision and validated state"]
 S --> V
 V -->|Conflict or damage| F["Keep prior state and report error"]
 V -->|Accepted| E["Existing workout engine"]
 E --> C["Validate next snapshot"]
 C --> B["Commit head, mirror, history and receipt"]
 B -->|Abort| F
 B -->|Complete| L["Reload and confirm"]
 L -->|Read fails| U["Unconfirmed · retry same ID"]
```

The shared package owns command dispatch, validation, recovery policy and the transaction callback. The platform driver owns opening, upgrading and committing its database. The engine has no storage dependency. No synchronization or cross-device transfer is performed.

## Database schemas and migration

| Platform | Physical schema | Commit boundary |
|---|---|---|
| Web | IndexedDB aesthetic-workouts, version 2. Object stores records and copies with out-of-line string keys. | Both stores participate in a single strict-durability readwrite transaction. Return success only on transaction completion. |
| Native | Expo SQLite aesthetic-workouts.db, PRAGMA user_version = 2. Tables records and copies with text keys and values. | BEGIN IMMEDIATE for writes, BEGIN for reads, COMMIT or ROLLBACK. FULL synchronous mode and 1500 ms busy timeout. |

```sql
CREATE TABLE records (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE copies (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
```

| Key | Contents |
|---|---|
| head | Payload version 1, global revision, number of completed sessions and nullable active workout. Mirrored. |
| h:N | Append-only completed session at sequence N. Mirrored. Includes timestamps, paused duration, item targets and completed sets. |
| op:ID | Operation receipt containing the encoded request for duplicate detection. |
| used:ID | Reservation of a session ID, including after discard or finish. |
| quarantine:revision:table | Preserved source values when a damaged head has a usable mirror and a subsequent transition succeeds. |

The head and history use a checksum and JSON plus Zod validation. Session revision and database revision are separate. Duplicate request IDs with different payloads conflict. The schema rejects invalid cursor, timer linkage, duplicate item/set identities, impossible times, unknown exercise references and incomplete history sets. Corruption of one history copy is read through its twin without overwriting either. Two valid but divergent values trigger a block. Checksums detect accidental changes and provide no cryptographic protection. Both copies reside in the same database and cannot recover a deleted database.

1. New installations create the version 1 records store and empty head, then upgrade to version 2 in the same schema transaction.
2. The upgrade adds copies and duplicates only head and h:N rows. Receipts and used IDs stay in records. IndexedDB uses its version-change transaction. SQLite updates user_version inside the migration transaction. Newer unsupported versions are refused.
3. Both test fixtures populate an active workout and finished history before exercising the version 1 to 2 upgrade. Reopening verifies the data and duplicate rows.
4. This database version 1 is distinct from the original aesthetic-v1 localStorage JSON. The original key is never read, replaced or deleted. No automatic import of legacy workouts, measurements or preferences occurs. Use the original application's Settings export to retain a separate backup. The new UI displays only its own local database.
5. A code rollback to the original application leaves the new databases separate. Keep both versions and their data. There is no down-migration to the legacy JSON format.

## Actual results

| Check | Outcome |
|---|---|
| pnpm 10.20.0 install --offline --frozen-lockfile | All 7 workspace projects up to date. Lockfile SHA-256 unchanged. Installed expo-sqlite 16.0.10 and fake-indexeddb 6.2.9 confirmed. |
| node test.cjs and python3 scripts/reference.py | PASS. All 11 original/reference hashes and both regenerated pages matched. |
| pnpm test:node | 20 passed, 0 failed. Same domain cases as Vitest, counted only once. |
| pnpm test, Vitest 4.1.12 | 46/46 across three suites. 20 domain, 13 IndexedDB and 13 SQLite. |
| pnpm lint | ESLint exited 0. |
| pnpm typecheck | 6 successful, 6 total, 0 cached. |
| Next.js production | Compiled successfully. 3/3 static pages generated. |
| Expo SDK 54 validation | Exit 0 with local bundled dependency map. Online version endpoint unavailable. |
| Metro Android / iOS | Exported 671 / 673 modules respectively, both with Hermes bundles and metadata. |
| TURBO_FORCE=true corepack pnpm check | Exit 0. 8 successful, 8 total, 0 cached. |

**Critical defects.** B1 uses an isolated malformed legacy key, corrupt primary, corrupt pair and valid-but-divergent copies. B2 races two independent connections and attempts a stale discard. B3 aborts IndexedDB at receipt insertion and uses a SQLite trigger to interrupt the last write. Both verify rollback, no success announcement and one committed finish after retry. Further tests cover lost readback, duplicate request IDs, restart during rest, workout pause, completed and early-finished routines, history corruption and PR/volume preservation. The SQLite suite also stops a child process between writing and committing, then checks the reopened database.

## Remaining limits and release checks

- IndexedDB tests ran the application adapter against fake-indexeddb in memory. Closing and opening connections simulates interruption. An actual browser reload, tab race and quota failure remain unverified. This environment denied opening a loopback listener with EPERM.
- SQLite tests ran the actual adapter SQL through Node 24's experimental node:sqlite API against temporary files. Expo's native bridge was type-checked and bundled. No Android or iOS runtime was available (adb and simctl unavailable). Metro exports do not establish device persistence or create signed binaries.
- Offline writes support a loaded web app. A cold offline page launch is not guaranteed. Browser eviction, clearing storage or deleting the native app can remove local records. There is no external backup service.
- Native calls are synchronous. Each confirmed action currently rereads history. Profile large histories and receipt growth before production rollout.
- For final acceptance use disposable browser profiles and test devices. Exercise start, edit, close during rest, reopen before and after expiry, pause, force quit, resume and finish twice. Confirm only one history row for one finish. Repeat with two web tabs and a stale discard. Check conflict/reload, storage denial, failed-write indicators, early finishes and history after full device restart.

## Reproduce from the workspace root

Use Node 24 and the pinned pnpm version. A fresh machine requires registry access or a populated cache.

```sh
corepack pnpm install --frozen-lockfile
corepack enable --install-directory "$PWD/node_modules/.bin" pnpm
corepack pnpm exec vitest run tests/ --reporter=verbose
EXPO_NO_TELEMETRY=1 NEXT_TELEMETRY_DISABLED=1 TURBO_FORCE=true corepack pnpm check
```

## File inventory relative to the verified 2A–2C source

| Change | Files |
|---|---|
| Shared persistence added | packages/persistence/package.json, tsconfig.json, src/index.ts, src/schema.ts, src/controller.ts |
| Web adapter added | apps/web/app/indexed.ts |
| Web integration changed | apps/web/app/page.tsx, apps/web/app/theme.css, apps/web/next.config.mjs, apps/web/package.json |
| Native adapter added | apps/mobile/sqlite.ts |
| Native integration changed | apps/mobile/App.tsx, apps/mobile/package.json |
| Test suites added | tests/storage-cases.mjs, tests/indexed.test.mjs, tests/sqlite.test.mjs |
| Workspace changed | package.json, pnpm-lock.yaml |
| Documentation | docs/AESTHETIC-Phase-2D.md, docs/architecture.md, docs/migration-changelog.md |
| Generated locally | apps/web/next-env.d.ts and Next.js-generated apps/web/AGENTS.md. No manual changes to either. |

The source archive includes the test and build transcripts under verification/. Installed dependencies, local data, build products and Git metadata are excluded.
