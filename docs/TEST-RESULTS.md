# Test results

Phase 2D baseline previously passed 46 tests. See `AESTHETIC-Phase-2D.md`.

Phase 3 previously recorded: `pnpm test` 48/48 and `pnpm typecheck` 6/6. No claim of clinical motion validation.

## Verification checkpoint · 2026-12-11

| Check | Actual result |
| --- | --- |
| Frozen lockfile install | Passed: `corepack pnpm install --frozen-lockfile`, pnpm 10.20.0, 736 packages linked from cache, no dependency or lockfile change. |
| ESLint | Passed: `corepack pnpm lint`; zero findings. |
| Unit/integration tests | Passed: `corepack pnpm test`; 5 files, 51 tests passed. Node emitted only its expected experimental SQLite warning. |
| PostgreSQL cloud contract | Passed: `corepack pnpm test:cloud`; migrations, ownership, RLS, atomicity, receipts, conflicts, and deltas. |
| TypeScript | Passed: `corepack pnpm typecheck`; 6/6 workspace tasks successful. |
| Next production build | Passed: `corepack pnpm --filter @aesthetic/web build`; optimized static route compilation, type check, and prerender succeeded. |
| Expo validation and exports | Passed: `EXPO_NO_TELEMETRY=1 corepack pnpm --filter @aesthetic/mobile build`; local offline dependency map found dependencies up-to-date; Android and iOS Hermes bundles exported. |
| Production offline cold start/recovery | Passed: Browser plugin unavailable, so the in-app browser fallback loaded production `/`, started Pull day, stopped Next, reloaded the cached shell offline, then completed and reloaded a set offline. Active workout, completed set, and rest timer persisted; no browser console errors. |
| Live Supabase authentication/sync | Not run: no public Supabase configuration present. |
| Android native build | Not run: Android SDK tools absent. |
| iOS native build | Not run: only Apple Command Line Tools are installed; full Xcode is required. Dependencies are also not linked and no iOS project/prebuild has been produced. |
