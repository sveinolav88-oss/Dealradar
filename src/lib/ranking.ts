/** At most this many deals from one shop in the default top list. */
export const MERCHANT_LISTING_CAP = 30

/**
 * Keeps score order, but stops one merchant filling the page.
 * The next deal is always the highest-ranked remaining offer, unless that
 * shop already has two cards in a row or has hit the cap.
 */
export function selectDiverseDeals<T extends { merchant: string }>(
  ranked: T[],
  limit = 100,
  cap = MERCHANT_LISTING_CAP,
  streak = 2,
) {
  const remaining = [...ranked]
  const counts = new Map<string, number>()
  const selected: T[] = []

  while (selected.length < limit && remaining.length > 0) {
    const recent = selected.slice(-streak).map((deal) => deal.merchant)
    const blocked = recent.length === streak && recent.every((merchant) => merchant === recent[0]) ? recent[0] : null
    let index = remaining.findIndex((deal) => (counts.get(deal.merchant) ?? 0) < cap && deal.merchant !== blocked)
    if (index === -1) index = remaining.findIndex((deal) => (counts.get(deal.merchant) ?? 0) < cap)
    if (index === -1) index = 0
    const [deal] = remaining.splice(index, 1)
    selected.push(deal)
    counts.set(deal.merchant, (counts.get(deal.merchant) ?? 0) + 1)
  }

  return selected
}
