# Open issues

## Remaining verification constraints · 2026-12-11

- The prior minimum-release-age block is resolved: the 2026-12-11 `corepack pnpm install --frozen-lockfile` succeeded without changing security settings, dependencies, or lockfile. `SUPPLY-CHAIN-POLICY-ANALYSIS.md` remains as audit history.
- No `NEXT_PUBLIC_SUPABASE_*` or `EXPO_PUBLIC_SUPABASE_*` configuration was found. Live account, authentication, synchronization, migration, and recovery acceptance cannot proceed without a staging Supabase project and publishable credentials.
- Android SDK tools are not installed. Native Android compilation and emulator/device validation remain outstanding.
- Only Apple Command Line Tools are installed; full Xcode is required for iOS compilation. A completed dependency link and generated native project are also required. Simulator and physical-device acceptance remain outstanding.
- The offline cold-start test requires a completed production web build, a first online visit to install the service worker, then a browser reload after stopping the server. It remains outstanding.
- Human review of instructional content and stylized anatomy is required before distribution.
