# Implementation status

Baseline · Phase 2D web accepted by owner. Device runtime verification remains outstanding.

### 3 · Movement and anatomy

Added `exercise-library/visual.ts` and exports, `Explore.tsx` in both apps, routine and active links in `page.tsx` and `App.tsx`, single-exercise starts in persistence, `tests/visual.test.mjs`, and platform manifests/lockfile. Distinct endpoint shapes and projected groups were previously tested. Unreviewed schematic content remains labelled.

### Verification checkpoint · 2026-12-11

- Confirmed Node `v24.14.0`, pnpm `11.25.0`, the seven-workspace layout, pinned lockfile, and the existing package versions before attempting any install.
- `corepack pnpm install --frozen-lockfile` completed with pnpm 10.20.0: all 736 lockfile packages linked from cache; no dependency or lockfile change.
- `corepack pnpm lint` passed with zero findings. The previously reported seven findings are not reproducible with the restored pinned toolchain, so no lint workaround or source change was needed.
- `corepack pnpm test` passed 51/51 tests in five files. `corepack pnpm test:cloud` passed PostgreSQL migrations, ownership, RLS, atomicity, receipts, conflicts, and delta checks.
- `corepack pnpm typecheck` passed all six TypeScript workspaces.
- The Next.js 16.5.1 production build passed. Expo validation passed (offline local dependency map) and Android/iOS JavaScript exports passed.
- Production browser acceptance passed in the in-app browser: online production `/` rendered and started a guest Pull day; after Next was stopped, the service-worker-cached app reloaded without browser errors, retained the active workout, and persisted a completed set/rest timer across a second offline reload.
- No public Supabase variables were found, so live registration, login, logout, restoration, guest migration, and cloud synchronization cannot be exercised against a real project.
- `xcodebuild` resolves only to Apple Command Line Tools; full Xcode is not installed, so it cannot compile iOS. Android SDK tools (`adb`, `emulator`, and Gradle) are unavailable. No local Next/Expo server was running.
- The existing production service worker caches the root shell and Next static assets after a successful production visit; that implementation still needs browser acceptance with the server stopped.

Next exact task · obtain configured staging Supabase credentials and native build environments to perform live account/sync and native compilation/device acceptance. No application implementation defect remains from this verification sequence.

Supply-chain audit · `docs/SUPPLY-CHAIN-POLICY-ANALYSIS.md` records the original six transitive age rejections. The 2026-12-11 frozen install completed without changing the lockfile or policy.
