import type { DealScore } from './deal-engine'

const HISTORY_WARNING = /begrenset prishistorikk/i

/** Prefer the day count stored on the snapshot. Older snapshots only have scoreSource. */
export function showsNumericScore(scoreSource?: 'history' | 'feed' | null, historyDays?: number | null) {
  if (typeof historyDays === 'number') return historyDays >= 3
  return scoreSource === 'history'
}

export function scoreLabelNb(label: DealScore['label'] | string) {
  switch (label) {
    case 'EXCEPTIONAL': return 'Eksepsjonell'
    case 'GREAT': return 'Svært god'
    case 'GOOD': return 'God'
    case 'WATCH': return 'Følg med'
    default: return label
  }
}

/** The short history caveat is explained once per page, not on every card. */
export function publicReasons(reasons: string[]) {
  return reasons.filter((reason) => !HISTORY_WARNING.test(reason))
}
