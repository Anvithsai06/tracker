# AESTHETIC · 2A–2C review
10 December 2026 · Source implemented, platform build verification blocked

## Scope and results

| Area | Evidence |
|---|---|
| Preservation | All 11 root and all 11 reference files match the previously recorded hashes. Both generated pages reproduced byte for byte. The original Node tests passed. |
| Foundation | Configured pnpm, Turbo, TypeScript, ESLint, Vitest, CI, Next.js and Expo. The two shells display expandable routines. No live tracker UI migration in this tranche. |
| Exercise migration | 22/22 exercise records and 17/17 routine definitions compared to evaluated v1 code, including groups, order, prescriptions and weekly defaults. Every routine starts through the engine. |
| Engine | Deterministic commands, set/load/rep changes, navigation, timers, whole-session pause, totals, completion, discard, completed-only snapshots and record comparisons. See docs/architecture.md for caller obligations. |
| Tests | 20 shared cases passed via Node. Vitest points at exactly the same suite but could not start. No package installation, device test or production build passed. |

### Regression coverage

| Case | Result and limits |
|---|---|
| B1 | Invalid JSON and decoder failures return the original raw text for recovery. Browser startup and recovery UI await 2D. |
| B2 | Stale engine commands and proposed changes are rejected against newer supplied revisions. Atomic multi-tab writes await 2D. |
| B3 | Missing success, failed or mismatched acknowledgement cannot mark a proposal saved. Real quota errors and UI wiring await 2D. |
| B4 | Skipping or undoing an unrelated set preserves the timer. Removing its source cancels it. |
| B5 | Empty history and initial observation award no PR. A prior gain survives lower subsequent performance. |
| B6 | 17 and 13 reps after a baseline of 12 produce +5 in either order. |
| B7 | Finishing the second item early produces one history item without a stale cursor. |

## Run from the project root

Use Node 24 with Corepack, Python 3 and npm registry access. If pnpm is already installed at the configured version, skip the first command. Use a clean install and review the resulting lockfile before treating builds as reproducible.

```sh
corepack enable pnpm
pnpm install
pnpm check
pnpm web
```

Open [localhost:3000](http://localhost:3000). In a second terminal run the following from the same project root.

```sh
pnpm mobile
```

Use an Expo SDK 54 compatible client or simulator. Press i for an installed iOS simulator or a for an Android emulator. Use the local CLI instructions for a compatible device. The platform export scripts create JS bundles and assets, not an IPA or APK.

Individual verification commands follow.

```sh
node test.cjs
python3 scripts/reference.py
pnpm test:node
pnpm test
pnpm typecheck
pnpm lint
pnpm --filter @aesthetic/web build
pnpm --filter @aesthetic/mobile validate
pnpm --filter @aesthetic/mobile build
```

## Verification details and remaining risks

Corepack could not download pnpm. No lockfile could be generated. The CI workflow uses a frozen install when a lockfile exists. Review dependency resolution, then commit a verified lockfile before release. Full workspace checks, lint, Vitest, Expo version compatibility, actual Metro exports, Next build, browser and native runtime checks are unresolved. No workflow run was submitted.

An isolated copy used Node 24.14.0, TypeScript 5.9.3 from local cache and locally installed Zod 4.4.3. Temporary workspace links resolved shared imports. No dependencies are vendored. The shared package checks used their real tsconfig files. Web source type checking used cached React types 19.3.0 and Node types 26.6.6, without generated Next types. The standalone web render used cached React and React DOM 19.3.1. These versions differ from the proposed app dependencies. Mobile received a TypeScript syntax/transpile check only. These limited checks do not establish framework compatibility.

See docs/migration-changelog.md for preservation, translation and rollback. Keep the original application available. No 2D or later implementation was attempted.

## Actual command output

The following transcript combines node test.cjs, python3 scripts/reference.py, tsc -p for each shared package, node --test tests/node.mjs, web tsc, TSX transpilation and the React static render. Success labels for silent compiler commands were printed by the offline verification harness.

```text
PASS: screen templates, poses, paused rest, reload, auto-advance, early finish, records and history
PASS: screen templates, poses, paused rest, reload, auto-advance, early finish, records and history
PASS: 11 original and reference hashes, both generated pages
strict tsc types OK
strict tsc exercise-library OK
strict tsc workout-engine OK
✔ v1: all source fields, group order, templates, defaults and weekly slots (1.423291ms)
✔ v1: permanent IDs and start all templates (0.347209ms)
✔ Zod rejects identity, ordering, relationship and bounds errors (2.806ms)
✔ start snapshots the plan, repeated exercise IDs retain distinct item IDs (0.12ms)
✔ set edits, completion, skip, undo, target and exact totals (0.2855ms)
✔ add/remove, append, manual navigation and last-set protection (0.160792ms)
✔ running and paused extension, late expiry, auto advance, no duplicate tick (0.093125ms)
✔ workout pause freezes elapsed and preserves manual rest pause (0.132708ms)
✔ zero rest advances, final completion has no rest, history contains done only (0.066958ms)
✔ empty/early finish and discard require correct confirmation (0.131958ms)
✔ bad timestamps, wrong session, invalid loads and duplicate completion rejected (0.156917ms)
✔ timer on another exercise remains tied to its source (0.064583ms)
✔ completed-only snapshots remain independent of subsequent edits (0.044584ms)
✔ B1 malformed input kept intact without default overwrite (0.302541ms)
✔ B2 old revision rejected for domain action and proposed profile change (0.124667ms)
✔ B3 finish proposal retains unsaved data until correct success receipt (0.048625ms)
✔ B4 unrelated skip and undo retain rest, deleting source clears it (0.032375ms)
✔ B5 no unearned PR or lost badge, weight increase detected (0.16275ms)
✔ B6 strongest rep gain wins regardless of set order (0.065292ms)
✔ B7 early finish on second item drops cursor and empty items (0.052208ms)
ℹ tests 20
ℹ suites 0
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 87.304083
Web sources strict tsc OK (offline types)
apps/mobile/App.tsx TSX transpile OK
apps/web/app/page.tsx TSX transpile OK
apps/web/app/layout.tsx TSX transpile OK
React static render: 17 expandable routines and all 22 exercise names present

```

Corepack command attempts, with repeated stack frames omitted. All stopped before launching the underlying tools.

```text
$ corepack pnpm install
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm test
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm lint
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm typecheck
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm --filter @aesthetic/web build
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm --filter @aesthetic/mobile validate
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org
$ corepack pnpm --filter @aesthetic/mobile build
exit 1
Error: Error when performing the request to https://registry.npmjs.org/pnpm/-/pnpm-10.20.0.tgz; for troubleshooting help, see https://github.com/nodejs/corepack#troubleshooting
    [cause]: Error: getaddrinfo ENOTFOUND registry.npmjs.org

```

## Final directory tree and file inventory

All paths below were added except the original root files marked preserved. No tracked files were modified. Generated dependencies, Git metadata, local macOS metadata and the pre-existing ZIP are excluded from the deliverable.

**Project root**

- **./** — `.gitignore`, `eslint.config.mjs`, `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `turbo.json`
- **.github/workflows/** — `check.yml`
- **apps/mobile/** — `App.tsx`, `app.json`, `index.js`, `package.json`, `tsconfig.json`
- **apps/web/** — `next.config.mjs`, `package.json`, `tsconfig.json`
- **apps/web/app/** — `layout.tsx`, `page.tsx`, `theme.css`
- **docs/** — `architecture.md`, `migration-changelog.md`, `phase-2-review.md`
- **packages/exercise-library/** — `package.json`, `tsconfig.json`
- **packages/exercise-library/src/** — `data.ts`, `index.ts`, `legacy.ts`
- **packages/types/** — `package.json`, `tsconfig.json`
- **packages/types/src/** — `index.ts`
- **packages/workout-engine/** — `package.json`, `tsconfig.json`
- **packages/workout-engine/src/** — `boundary.ts`, `index.ts`, `model.ts`, `records.ts`
- **reference/v1/** — `SHA256SUMS`, `app.js`, `build.py`, `check.html`, `index.html`, `library.js`, `motion.js`, `qa.py`, `reports.js`, `session.js`, `test.cjs`, `theme.css`
- **scripts/** — `reference.py`
- **tests/** — `domain.test.mjs`, `fixtures.mjs`, `node.mjs`, `suite.mjs`

Preserved root files — `app.js`, `build.py`, `check.html`, `index.html`, `library.js`, `motion.js`, `qa.py`, `reports.js`, `session.js`, `test.cjs`, `theme.css`
