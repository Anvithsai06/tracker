# pnpm minimum-release-age audit

Checked 2026-12-10 at 16:42 UTC (22:12 IST). The attempted frozen install reported an eligibility cutoff of `2026-12-09T15:26:04.763Z`, establishing a 24-hour minimum-release-age policy. The policy source is managed outside the repository; `pnpm config list` exposes no repository override.

## Rejected lockfile entries

| Package | Release timestamp (UTC) | Lockfile package / snapshot location | Direct lockfile parent(s) | Root path |
| --- | --- | --- | --- | --- |
| `electron-to-chromium@1.5.505` | 2026-12-09 19:03:59.796 | `pnpm-lock.yaml:2025`, `:5998` | `browserslist@4.29.6` (`:5779-5785`) | Expo Metro config and Babel helper compilation targets |
| `node-releases@2.0.68` | 2026-12-09 16:21:13.836 | `pnpm-lock.yaml:2930`, `:7101` | `browserslist@4.29.6` (`:5779-5785`) | Expo Metro config and Babel helper compilation targets |
| `lru-cache@11.6.0` | 2026-12-10 03:51:47.351 | `pnpm-lock.yaml:2667`, `:6626` | `path-scurry@2.0.2` (`:7213-7216`) | `apps/mobile → expo@54.0.38 → @expo/cli@54.0.28 (:4457) → glob@13.0.7 (:6302-6306)` |
| `ws@6.2.8` | 2026-12-09 20:47:07.490 | `pnpm-lock.yaml:3713-3722`, `:7862-7865` | `@react-native/dev-middleware@0.81.5` (`:5143-5160`); `react-native@0.81.5` (`:7302-7352`) | `apps/mobile → react-native@0.81.5`; Expo CLI also uses the middleware |
| `ws@7.5.15` | 2026-12-09 20:46:48.880 | `pnpm-lock.yaml:3724-3734`, `:7866` | `metro@0.83.3` (`:6910-6944`), `metro@0.83.8` (`:6951-6989`), and `react-devtools-core@6.1.5` (`:7294-7297`) | Expo Metro and React Native tooling |
| `ws@8.23.2` | 2026-12-09 20:45:29.909 | `pnpm-lock.yaml:3736-3746`, `:7868` | `@expo/cli@54.0.28` (`:4457-4527`); `@supabase/realtime-js@2.95.3` (`:5257-5262`) | `apps/mobile → expo@54.0.38`; app/persistence `@supabase/supabase-js@2.95.3` |

Release timestamps were read from the npm registry. Package and snapshot locations are immutable references to this checkout's `pnpm-lock.yaml`.

## Why the versions entered the lockfile

The repository has no Git history for `pnpm-lock.yaml`, so authorship cannot be established. Its filesystem modification time is 2026-12-10 18:14:02 UTC. The root manifest uses the accepted Expo, React Native, Next, and Supabase constraints, while their published transitive ranges permit these patch releases. A resolution performed after the 9 December package publishes selected the then-latest compatible transitive versions. No AESTHETIC source dependency directly names any of the six packages.

## Policy-compliant options

1. **Wait — selected.** The latest rejected release is `lru-cache@11.6.0`; it becomes eligible at **2026-12-11 03:51:47 UTC / 09:21:47 IST**, provided the managed policy remains a 24-hour window. Waiting preserves the current lockfile, constraints, and security policy. The other five entries become eligible earlier.
2. **Security-reviewed lockfile resolution.** If validation is required before that time, regenerate only the transitive resolution using already-aged releases, then review the full lockfile diff and run the complete verification suite. Candidate immediately preceding versions are `electron-to-chromium@1.5.504`, `node-releases@2.0.67`, `lru-cache@11.5.0`, `ws@6.2.7`, `ws@7.5.14`, and `ws@8.23.1`. This option changes the lockfile and may select a version lacking recent security fixes; it must not proceed without an explicit security-policy decision and advisory review.
3. **Upstream package update.** A compatible update to Expo, React Native, or Supabase could change the dependency graph, but it is broader than this blocker and risks application behavior. It is not appropriate while waiting resolves the issue.

No override, exclusion, policy relaxation, dependency change, or lockfile change was made.
