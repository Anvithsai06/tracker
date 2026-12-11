// Pure outcomes only. No storage, I/O, retry queue or legacy import.
export type ReadOutcome<T> =
  | { kind: 'empty' }
  | { kind: 'valid'; value: T }
  | { kind: 'recovery'; raw: string }

export function inspectJson<T>(raw: string | null, decode: (input: unknown) => T): ReadOutcome<T> {
  if (raw === null) return { kind: 'empty' }
  try {
    const value: unknown = JSON.parse(raw)
    return { kind: 'valid', value: decode(value) }
  } catch {
    return { kind: 'recovery', raw }
  }
}

export interface Proposal<T> {
  operation: string
  baseRevision: number
  candidate: T
}
export function checkRevision<T>(p: Proposal<T>, actual: number) {
  return Number.isSafeInteger(actual) && actual >= 0 && p.baseRevision === actual
    ? 'eligible'
    : 'conflict'
}
export type Receipt =
  | { kind: 'committed'; operation: string; revision: number }
  | { kind: 'failed' | 'conflict' }
export function resolveChange<T>(proposal: Proposal<T>, receipt: Receipt) {
  if (
    receipt.kind === 'committed' &&
    proposal.operation.trim() &&
    receipt.operation === proposal.operation &&
    receipt.revision === proposal.baseRevision + 1 &&
    Number.isSafeInteger(receipt.revision) &&
    receipt.revision > 0
  )
    return { kind: 'saved', value: proposal.candidate } as const
  return { kind: receipt.kind === 'failed' ? 'unsaved' : 'conflict', retry: proposal } as const
}
