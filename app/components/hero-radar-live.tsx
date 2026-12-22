'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { HeroRadarView } from '../../src/lib/hero-radar'

const CYCLE_MS = 12000

export function HeroRadarLive({
  deals,
  scopeStyle,
  children,
}: {
  deals: HeroRadarView[]
  scopeStyle: CSSProperties
  children: ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const hovering = useRef(false)
  const focused = useRef(false)
  const deal = deals[index] ?? deals[0]

  useEffect(() => {
    if (deals.length < 2) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer = 0
    const stop = () => {
      if (timer) window.clearInterval(timer)
      timer = 0
    }
    const start = () => {
      stop()
      if (media.matches || paused) return
      timer = window.setInterval(() => {
        setIndex((current) => (current + 1) % deals.length)
      }, CYCLE_MS)
    }
    const onMotion = () => {
      if (media.matches) setIndex(0)
      start()
    }
    start()
    media.addEventListener('change', onMotion)
    return () => {
      stop()
      media.removeEventListener('change', onMotion)
    }
  }, [deals.length, paused])

  if (!deal) return <div className="hero-radar-scope" style={scopeStyle} aria-hidden="true">{children}</div>

  const hold = (kind: 'hover' | 'focus', on: boolean) => {
    if (kind === 'hover') hovering.current = on
    else focused.current = on
    setPaused(hovering.current || focused.current)
  }

  return (
    <>
      <div className="hero-radar-scope" style={scopeStyle} aria-hidden="true">
        {children}
        {deals.map((blip, blipIndex) => (
          <span
            key={blip.key}
            className={blipIndex === index ? 'radar-blip is-active' : 'radar-blip'}
            style={{ left: `${blip.x}%`, top: `${blip.y}%`, '--turn': String(blip.turn) } as CSSProperties}
          >
            <span className="radar-blip-face">
              <DealThumb src={blip.imageUrl} size={28} />
            </span>
          </span>
        ))}
      </div>
      <article
        className="radar-feature"
        onMouseEnter={() => hold('hover', true)}
        onMouseLeave={() => hold('hover', false)}
        onFocus={() => hold('focus', true)}
        onBlur={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && event.currentTarget.contains(next)) return
          hold('focus', false)
        }}
      >
        <Link className="radar-feature-main" href={deal.productHref} aria-label={deal.label}>
          <span className="radar-feature-art">
            <DealThumb src={deal.imageUrl} size={64} />
          </span>
          <span className="radar-feature-copy">
            <span className="radar-feature-kicker">Beste deal · {deal.merchant}</span>
            <strong className="radar-feature-name">{deal.name}</strong>
            <span className="radar-feature-price">
              <b>{deal.price}</b>
              {deal.beforePrice ? <del>{deal.beforePrice}</del> : null}
              {deal.discount > 0 ? <mark>−{deal.discount}%</mark> : null}
            </span>
            <span className="radar-feature-score">{deal.scoreText}</span>
          </span>
        </Link>
        {deal.shopHref ? (
          <a className="radar-feature-shop" href={deal.shopHref} target="_blank" rel="sponsored nofollow noopener">
            <span>Til butikken</span>
            <small>Annonselenke</small>
          </a>
        ) : (
          <span className="radar-feature-shop is-reserved" aria-hidden="true" />
        )}
      </article>
    </>
  )
}

function DealThumb({ src, size }: { src?: string; size: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) return <span className="radar-fallback">◉</span>
  return (
    <Image
      key={src}
      src={src}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}
