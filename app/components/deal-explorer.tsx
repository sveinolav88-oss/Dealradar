'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { DealCard } from '../deals/deal-card'
import { CATALOG_CATEGORIES } from '../../src/lib/categories'
import type { ListingCard, ListingFacets, ListingResult } from '../../src/lib/deal-filters'
import {
  DEFAULT_LISTING_QUERY,
  DISCOUNT_STEPS,
  SORT_OPTIONS,
  isDefaultListing,
  isDiscountStep,
  listingControlCount,
  parseListingQuery,
  parseMoney,
  scopeListingQuery,
  serializeListingQuery,
  type ListingQuery,
  type ListingSort,
} from '../../src/lib/listing-query'

type DealExplorerProps = {
  initialDeals: ListingCard[]
  initialMatched: number
  initialCapped: boolean
  initialFacets: ListingFacets
  fixedCategory?: string | null
}

type Draft = { search: string; q?: string; min?: string; max?: string }

export function DealExplorer({
  initialDeals,
  initialMatched,
  initialCapped,
  initialFacets,
  fixedCategory = null,
}: DealExplorerProps) {
  const pathname = usePathname()
  const search = useSyncExternalStore(subscribeListingUrl, getListingSearch, getServerListingSearch)
  const query = useMemo(
    () => scopeListingQuery(parseListingQuery(readParams(search)), fixedCategory),
    [search, fixedCategory],
  )
  const queryKey = `${fixedCategory ?? ''}|${serializeListingQuery(query)}`
  const [remote, setRemote] = useState<{ key: string; result: ListingResult } | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const [extra, setExtra] = useState<{ key: string; deals: ListingCard[]; page: number; hasMore: boolean } | null>(null)
  const [paging, setPaging] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const draftIsCurrent = draft != null && draft.search === search
  if (draft && !draftIsCurrent) setDraft(null)

  const active = remote?.key === queryKey ? remote.result : null
  const failed = failure === queryKey
  const pending = !isDefaultListing(query) && !active && !failed
  const extraDeals = extra?.key === queryKey ? extra.deals : []
  const deals = isDefaultListing(query)
    ? initialDeals
    : active
      ? [...active.deals, ...extraDeals]
      : (remote?.result.deals ?? [])
  const matched = isDefaultListing(query) ? initialMatched : (active?.matched ?? remote?.result.matched ?? 0)
  const capped = isDefaultListing(query) ? initialCapped : Boolean(active?.capped)
  const facets = isDefaultListing(query) ? initialFacets : (active?.facets ?? remote?.result.facets ?? initialFacets)
  const priceInvalid = isDefaultListing(query) ? false : (active?.priceInvalid ?? false)
  const page = extra?.key === queryKey ? extra.page : 1
  const hasMore = extra?.key === queryKey ? extra.hasMore : (active?.hasMore ?? false)
  const searchText = draftIsCurrent && draft?.q != null ? draft.q : query.q
  const minText = draftIsCurrent && draft?.min != null ? draft.min : (query.minPrice == null ? '' : String(query.minPrice))
  const maxText = draftIsCurrent && draft?.max != null ? draft.max : (query.maxPrice == null ? '' : String(query.maxPrice))

  const queryRef = useRef(query)
  const commitRef = useRef<(next: ListingQuery) => void>(() => {})
  const closeRef = useRef<HTMLButtonElement>(null)
  const robotsOriginal = useRef<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const priceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    queryRef.current = query
    commitRef.current = (next) => {
      const normalized = scopeListingQuery(next, fixedCategory)
      queryRef.current = normalized
      writeListingUrl(pathname, normalized)
    }
  }, [query, fixedCategory, pathname])

  useEffect(() => {
    const meta = document.querySelector('meta[name="robots"]')
    if (!meta) return
    if (robotsOriginal.current == null) robotsOriginal.current = meta.getAttribute('content') ?? 'index, follow'
    meta.setAttribute('content', isDefaultListing(query) ? robotsOriginal.current : 'noindex, follow')
  }, [query])

  useEffect(() => () => {
    const meta = document.querySelector('meta[name="robots"]')
    if (meta && robotsOriginal.current != null) meta.setAttribute('content', robotsOriginal.current)
    if (searchTimer.current) clearTimeout(searchTimer.current)
    if (priceTimer.current) clearTimeout(priceTimer.current)
  }, [])

  useEffect(() => {
    const raw = parseListingQuery(readParams(search))
    const scoped = scopeListingQuery(raw, fixedCategory)
    if (serializeListingQuery(raw) !== serializeListingQuery(scoped)) writeListingUrl(pathname, scoped)
  }, [search, fixedCategory, pathname])

  useEffect(() => {
    if (isDefaultListing(query)) return
    const controller = new AbortController()
    const key = queryKey
    let cancelled = false
    async function load() {
      try {
        const response = await fetch(catalogUrl(query, 1, fixedCategory), { signal: controller.signal })
        const body = await response.json() as ListingResult
        if (cancelled) return
        if (!response.ok || !Array.isArray(body.deals)) throw new Error('bad')
        setRemote({ key, result: body })
        setFailure(null)
        setExtra(null)
        setPaging(false)
      } catch (error) {
        if (cancelled || (error instanceof DOMException && error.name === 'AbortError')) return
        setFailure(key)
      }
    }
    void load()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [query, queryKey, fixedCategory, retry])

  useEffect(() => {
    if (!sheetOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [sheetOpen])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 801px)')
    const onChange = () => {
      if (media.matches) setSheetOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  function rememberDraft(patch: Partial<Pick<Draft, 'q' | 'min' | 'max'>>) {
    setDraft((current) => ({
      search,
      q: current?.search === search ? current.q : undefined,
      min: current?.search === search ? current.min : undefined,
      max: current?.search === search ? current.max : undefined,
      ...patch,
    }))
  }

  function reset() {
    if (searchTimer.current) clearTimeout(searchTimer.current)
    if (priceTimer.current) clearTimeout(priceTimer.current)
    setDraft(null)
    setSheetOpen(false)
    commitRef.current(DEFAULT_LISTING_QUERY)
  }

  const activeCount = listingControlCount(query)
  const countText = pending
    ? 'Henter tilbud…'
    : priceInvalid
      ? 'Ingen treff'
      : capped || (deals.length > 0 && deals.length < matched)
        ? `Viser ${deals.length} av ${matched} deals`
        : `${matched} ${matched === 1 ? 'deal' : 'deals'}`
  const showSubcategories = facets.subcategories.length >= 2 || Boolean(query.subcategory)
  const merchantLabel = query.merchants.length === 0
    ? 'Alle butikker'
    : query.merchants.length === 1
      ? query.merchants[0]
      : `${query.merchants.length} butikker`

  return (
    <div className="explorer">
      <form
        className="explorer-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (searchTimer.current) clearTimeout(searchTimer.current)
          if (priceTimer.current) clearTimeout(priceTimer.current)
          const minPrice = minText.trim() === '' ? null : parseMoney(minText)
          const maxPrice = maxText.trim() === '' ? null : parseMoney(maxText)
          commitRef.current({
            ...queryRef.current,
            q: searchText.trim().slice(0, 80),
            minPrice: minText.trim() !== '' && minPrice == null ? queryRef.current.minPrice : minPrice,
            maxPrice: maxText.trim() !== '' && maxPrice == null ? queryRef.current.maxPrice : maxPrice,
          })
        }}
      >
        <span aria-hidden="true">⌕</span>
        <input
          value={searchText}
          onChange={(event) => {
            const value = event.target.value
            rememberDraft({ q: value })
            if (searchTimer.current) clearTimeout(searchTimer.current)
            searchTimer.current = setTimeout(() => {
              commitRef.current({ ...queryRef.current, q: value.trim().slice(0, 80) })
            }, 300)
          }}
          placeholder="Søk etter produktnavn"
          aria-label="Søk etter produktnavn"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={80}
        />
      </form>

      <button type="button" className="explorer-toggle" aria-expanded={sheetOpen} aria-controls="explorer-panel" onClick={() => setSheetOpen(true)}>
        Filtre og sortering
        {activeCount > 0 ? <span className="explorer-badge">{activeCount}</span> : null}
      </button>

      {sheetOpen ? <button type="button" className="explorer-backdrop is-open" aria-label="Lukk filtre" onClick={() => setSheetOpen(false)} /> : null}

      <div
        id="explorer-panel"
        className={sheetOpen ? 'explorer-panel is-open' : 'explorer-panel'}
        role={sheetOpen ? 'dialog' : undefined}
        aria-modal={sheetOpen ? true : undefined}
        aria-labelledby="explorer-sheet-title"
      >
        <div className="explorer-sheet-head">
          <p id="explorer-sheet-title">Filtre og sortering</p>
          <button type="button" ref={closeRef} onClick={() => setSheetOpen(false)}>Lukk</button>
        </div>
        <div className="explorer-controls">
          {fixedCategory == null && (facets.categories.length > 0 || query.category) ? (
            <label className="explorer-field">
              <span>Kategori</span>
              <select
                value={query.category ?? ''}
                aria-label="Kategori"
                onChange={(event) => {
                  const value = event.target.value
                  const category = (CATALOG_CATEGORIES as readonly string[]).includes(value) ? value as ListingQuery['category'] : null
                  commitRef.current({ ...query, category, subcategory: null })
                }}
              >
                <option value="">Alle kategorier</option>
                {facets.categories.map((option) => <option key={option.value} value={option.value}>{option.value} ({option.count})</option>)}
              </select>
            </label>
          ) : null}

          {showSubcategories ? (
            <div className="explorer-subs" role="group" aria-label="Underkategori">
              <span className="explorer-label">Underkategori</span>
              <div className="explorer-chips">
                <button type="button" className={query.subcategory ? 'explorer-chip' : 'explorer-chip is-on'} aria-pressed={!query.subcategory} onClick={() => commitRef.current({ ...query, subcategory: null })}>Alle</button>
                {facets.subcategories.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    className={query.subcategory === option.value ? 'explorer-chip is-on' : 'explorer-chip'}
                    aria-pressed={query.subcategory === option.value}
                    onClick={() => commitRef.current({ ...query, subcategory: query.subcategory === option.value ? null : option.value })}
                  >
                    {option.value} <small>{option.count}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {facets.merchants.length > 0 ? (
            <details className="explorer-merchants">
              <summary>{merchantLabel}</summary>
              <div className="explorer-merchant-list">
                {facets.merchants.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      checked={query.merchants.includes(option.value)}
                      onChange={() => {
                        const merchants = query.merchants.includes(option.value)
                          ? query.merchants.filter((merchant) => merchant !== option.value)
                          : [...query.merchants, option.value]
                        commitRef.current({ ...query, merchants })
                      }}
                    />
                    <span>{option.value}</span>
                    <small>{option.count}</small>
                  </label>
                ))}
              </div>
            </details>
          ) : null}

          <label className="explorer-field explorer-price-field">
            <span>Pris (kr)</span>
            <span className="explorer-price">
              <input
                inputMode="numeric"
                placeholder="Fra"
                aria-label="Laveste pris i kroner"
                value={minText}
                onChange={(event) => {
                  const value = event.target.value
                  rememberDraft({ min: value })
                  if (priceTimer.current) clearTimeout(priceTimer.current)
                  priceTimer.current = setTimeout(() => {
                    if (value.trim() !== '' && parseMoney(value) == null) return
                    commitRef.current({ ...queryRef.current, minPrice: value.trim() === '' ? null : parseMoney(value) })
                  }, 400)
                }}
              />
              <input
                inputMode="numeric"
                placeholder="Til"
                aria-label="Høyeste pris i kroner"
                value={maxText}
                onChange={(event) => {
                  const value = event.target.value
                  rememberDraft({ max: value })
                  if (priceTimer.current) clearTimeout(priceTimer.current)
                  priceTimer.current = setTimeout(() => {
                    if (value.trim() !== '' && parseMoney(value) == null) return
                    commitRef.current({ ...queryRef.current, maxPrice: value.trim() === '' ? null : parseMoney(value) })
                  }, 400)
                }}
              />
            </span>
          </label>

          <label className="explorer-field">
            <span>Minst rabatt</span>
            <select
              value={query.minDiscount ?? ''}
              aria-label="Minst rabatt"
              onChange={(event) => {
                const value = Number(event.target.value)
                commitRef.current({ ...query, minDiscount: isDiscountStep(value) ? value : null })
              }}
            >
              <option value="">Alle rabatter</option>
              {DISCOUNT_STEPS.map((step) => <option key={step} value={step}>{step} % eller mer</option>)}
            </select>
          </label>

          <label className="explorer-field explorer-sort">
            <span>Sortering</span>
            <select
              value={query.sort}
              aria-label="Sortering"
              onChange={(event) => commitRef.current({ ...query, sort: event.target.value as ListingSort })}
            >
              {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>

          <button type="button" className="explorer-apply" onClick={() => setSheetOpen(false)}>
            {pending || paging ? 'Henter treff…' : `Vis ${matched} treff`}
          </button>
        </div>
      </div>

      <div className="explorer-meta" aria-live="polite">
        <div>
          <p>{countText}</p>
          {capped ? <p className="explorer-note">Butikkene er spredt i denne listen. Filtrer eller bytt sortering for å se flere.</p> : null}
        </div>
        {activeCount > 0 ? <button type="button" className="explorer-reset" onClick={reset}>Nullstill filtre</button> : null}
      </div>
      {failed ? (
        <p className="explorer-error" role="alert">
          Kunne ikke oppdatere listen. <button type="button" className="explorer-reset" onClick={() => setRetry((value) => value + 1)}>Prøv igjen</button>
        </p>
      ) : null}

      {pending && deals.length === 0 ? <p className="explorer-wait">Henter tilbud…</p> : null}
      {!pending && deals.length === 0 ? (
        <div className="data-note explorer-empty">
          <div className="data-note-icon">✦</div>
          <div>
            <h2>{priceInvalid ? 'Prisintervallet er tomt.' : 'Ingen produkter passer filtrene.'}</h2>
            <p>{priceInvalid ? 'Laveste pris er høyere enn høyeste. Bytt om tallene, eller nullstill filtrene.' : 'Prøv et kortere søk, en annen butikk eller lavere rabattkrav.'}</p>
            {activeCount > 0 ? <button type="button" onClick={reset}>Nullstill filtre</button> : null}
          </div>
        </div>
      ) : null}
      {deals.length > 0 ? (
        <div className={pending || paging ? 'deal-grid is-loading' : 'deal-grid'} aria-busy={pending || paging}>
          {deals.map((deal, index) => <DealCard deal={deal} priority={index < 4 && !pending} key={`${deal.merchant}-${deal.id}`} />)}
        </div>
      ) : null}
      {hasMore ? (
        <button
          type="button"
          className="explorer-more"
          disabled={paging}
          onClick={() => {
            const nextPage = page + 1
            setPaging(true)
            void fetch(catalogUrl(query, nextPage, fixedCategory))
              .then(async (response) => {
                const body = await response.json() as ListingResult
                if (!response.ok || !Array.isArray(body.deals)) throw new Error('bad')
                setExtra((current) => ({
                  key: queryKey,
                  deals: [...(current?.key === queryKey ? current.deals : []), ...body.deals],
                  page: nextPage,
                  hasMore: body.hasMore,
                }))
              })
              .catch(() => setFailure(queryKey))
              .finally(() => setPaging(false))
          }}
        >
          {paging ? 'Laster…' : 'Vis flere'}
        </button>
      ) : null}
    </div>
  )
}

function catalogUrl(query: ListingQuery, page: number, fixedCategory: string | null) {
  const params = new URLSearchParams(serializeListingQuery(scopeListingQuery(query, fixedCategory)))
  if (fixedCategory) params.set('fast', fixedCategory)
  params.set('side', String(page))
  return `/api/catalog?${params.toString()}`
}

const listingListeners = new Set<() => void>()

function subscribeListingUrl(callback: () => void) {
  listingListeners.add(callback)
  const onPop = () => callback()
  window.addEventListener('popstate', onPop)
  return () => {
    listingListeners.delete(callback)
    window.removeEventListener('popstate', onPop)
  }
}

function getListingSearch() {
  return window.location.search
}

function getServerListingSearch() {
  return ''
}

function readParams(search: string) {
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
}

function writeListingUrl(pathname: string, query: ListingQuery) {
  const search = serializeListingQuery(query)
  const url = search ? `${pathname}?${search}` : pathname
  if (`${window.location.pathname}${window.location.search}` !== url) window.history.replaceState(null, '', url)
  listingListeners.forEach((listener) => listener())
}
