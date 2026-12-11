**Current architecture:** See [Phase 2D storage and recovery](AESTHETIC-Phase-2D.md). The preview-only design below records the earlier 2C baseline.

# AESTHETIC · architecture through 2C

The original root app remains the working v1 application. The new clients are read-only routine browsers for code review. Neither shell reads account data, starts a user session or attempts local persistence. Both calculate preview totals from the engine with an explicit synthetic ID and time zero. No preview becomes history.

```mermaid
flowchart TD
  W["Next.js App Router"] --> L["Validated v1 catalog"]
  M["Expo Android and iOS"] --> L
  W --> E["Pure workout engine"]
  M --> E
  L --> T["Shared prescription types"]
  E --> T
  E --> A["Active state"]
  A --> C["Timestamped command"]
  C --> E
  E --> H["Completed sets only"]
  H --> R["Record events"]
```

## Source and dependency choices

- Node 24, pnpm 10.20.0, Turbo, strict TypeScript 5.9.3. Packages expose TypeScript source directly to Next, Metro, Vitest and modern Node. The engine has an ES-only compiler library and a type-only dependency. It uses neither runtime globals for time nor platform APIs.
- Next and Expo keep separate React dependencies and render native controls for their platform. CSS is local to the web preview. No full design-system migration in this tranche. Expo builds here mean Metro production exports to dist/android and dist/ios. They are not signed native artifacts.
- Catalog validation lives alongside the catalog. Zod is its only non-workspace runtime dependency. Data is a checked-in literal snapshot of the evaluated original. IDs v1-00 through v1-21 and plan-v1-00 through plan-v1-16 are persisted literals. Legacy index and permanent ID are separate. Never regenerate keys after a sort. Keep this version intact and introduce future additions separately.
- A primary group and the original free-text secondary label stay exactly as supplied. No inferred links, corrected anatomy, new demonstrations or claims of content verification. The original movement code stays in v1.
- The v1 checksum manifest is pinned by digest in scripts/reference.py. File permissions on this checkout make the reference read-only. Git does not preserve read-only bits across clones, so run the hash guard in CI. Both legacy generators run in a temporary copy.

## Command contract

Call start with a unique caller-provided session ID, epoch milliseconds and a template. The caller must never reuse the session ID. Initial item and set IDs include their occurrence position within this immutable starting snapshot. Subsequent additions use the accepted revision, so removals do not reuse IDs. Repeated exercises remain separate. The template is copied before user edits.

```ts
import { catalog } from '@aesthetic/exercise-library'
import { start, apply, current, totals } from '@aesthetic/workout-engine'

const a = start({ id: 'example-1', at: 1000, plan: catalog.templates[0] })
const first = current(a).sets[0]
if (!first) throw new Error('Missing set')
const next = apply(a, {
  type: 'complete', session: a.id, revision: a.revision, at: 1500, set: first.id
})
if (next.kind === 'active') totals(next.active.items)
```

The caller owns the active state. Replace it only after a successful transition. Treat returned objects as immutable. Unchanged parts can share references. Invalid commands throw without changing the input. Supplied timestamps must be safe integer milliseconds and cannot precede the last accepted mutation. A tick before expiry is a no-op. Use remaining(timer, at) and elapsed(active, at) for display. Drive ticks on wake and expiry. Device clock rollback policy remains a client concern.

- Select an item by ID before addressing one of its sets. Append selects its new exercise. Add uses the current target by default. Target changes affect pending loads and future rest duration. Edit allows correcting completed work during a session. Undo restores pending state. Remove must leave one set. UI confirmation for removal is a caller responsibility.
- Complete addresses an explicit pending set. A running or paused rest blocks completion. Auto-advance follows the first pending exercise when the current exercise is done and rest has expired or is zero. Explicit skips remain separate from completions. Only undoing/removing the source cancels its rest implicitly.
- Workout pause freezes the elapsed clock and running rest. Manually paused rest stays paused across workout resume. Resume before finishing. Discard requires confirmation. Finish requires at least one completed set and explicit early confirmation if any pending sets remain. Discard and finish are terminal outcomes. Retire the active session and consume the returned history once. The engine does not append to any store.
- Completed history excludes skipped/pending sets, empty items, timer and cursor. It retains target metadata and actual values. Compute active duration as end minus start minus pausedMs. Reps and kg travel in the original units. Volume uses hundredths of kg during accumulation. Records expect newest-first history and compare per-session maximum reps per load with earlier bests. No PR on first observation.

## Boundaries

The B1–B3 helpers accept values supplied by the caller. inspectJson distinguishes absence from malformed data and preserves rejected text. Its decoder must validate shape and throw on failure. checkRevision compares an aggregate base with a supplied current revision. resolveChange requires a matching operation ID and next revision before reporting saved. These helpers cannot read from storage, guarantee transactional revision checks or recover a browser profile. They do not implement a v1 user-data importer. A future adapter must perform atomic comparisons at commit time, issue receipts only after success and retain the previous state on failure. No such adapter is included.
