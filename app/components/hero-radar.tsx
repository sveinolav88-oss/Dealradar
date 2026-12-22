import type { CSSProperties } from 'react'
import type { ListingCard } from '../../src/lib/deal-filters'
import { RADAR_SWEEP_SECONDS, toHeroRadarViews } from '../../src/lib/hero-radar'
import { HeroRadarLive } from './hero-radar-live'

const scopeStyle = { '--radar-sweep': `${RADAR_SWEEP_SECONDS}s` } as CSSProperties

export function HeroRadar({ deals, stats }: { deals: readonly ListingCard[]; stats: string | null }) {
  const views = toHeroRadarViews(deals)

  return (
    <div className="hero-radar">
      <div className="hero-radar-frame">
        {views.length > 0 ? (
          <HeroRadarLive deals={views} scopeStyle={scopeStyle}>
            <RadarMark />
          </HeroRadarLive>
        ) : (
          <div className="hero-radar-scope" style={scopeStyle} aria-hidden="true">
            <RadarMark />
          </div>
        )}
      </div>
      {stats ? <p className="hero-radar-stats">{stats}</p> : null}
    </div>
  )
}

function RadarMark() {
  return (
    <>
      <div className="radar-glow" />
      <svg className="radar-rings" viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="96" fill="none" stroke="rgba(22,224,174,0.5)" strokeWidth="1.6" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="rgba(22,224,174,0.24)" strokeWidth="1" />
        <circle cx="100" cy="100" r="48" fill="none" stroke="rgba(22,224,174,0.16)" strokeWidth="1" />
        <path d="M100 6 V194 M6 100 H194" fill="none" stroke="rgba(22,224,174,0.14)" strokeWidth="1" />
      </svg>
      <div className="radar-sweep" />
      <span className="radar-core">
        <span className="brandmark">◉</span>
      </span>
    </>
  )
}
