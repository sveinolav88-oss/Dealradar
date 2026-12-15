import Image from 'next/image'
import Link from 'next/link'
import { outboundHref } from '../../src/lib/outbound'
import { publicReasons, scoreLabelNb, showsNumericScore } from '../../src/lib/score-copy'
import { productPath } from '../../src/lib/urls'

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })

export type DealCardDeal = {
  id: string
  name: string
  merchant: string
  category: string
  imageUrl?: string
  currentPrice: number
  referencePrice?: number | null
  affiliateUrl?: string | null
  scoreSource?: 'history' | 'feed'
  historyDays?: number | null
  score: { score: number; label: string; reasons: string[] }
  variantCount?: number
  shopCount?: number
}

export function DealCard({ deal, priority = false }: { deal: DealCardDeal; priority?: boolean }) {
  const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
    ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
    : 0
  const scored = showsNumericScore(deal.scoreSource, deal.historyDays)
  const reasons = publicReasons(deal.score.reasons).slice(0, 2)
  const href = productPath(deal)
  const severalVariants = (deal.variantCount ?? 0) > 1
  const severalShops = (deal.shopCount ?? 0) > 1

  return (
    <article className="deal-card">
      <Link className="deal-card-main" href={href}>
        <div className={deal.imageUrl?.startsWith('https://') ? 'deal-art has-image' : 'deal-art'}>
          {deal.imageUrl?.startsWith('https://') ? <Image src={deal.imageUrl} alt="" fill unoptimized priority={priority} fetchPriority={priority ? 'high' : 'auto'} sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 280px" style={{ objectFit: 'contain' }} /> : <b>◉</b>}
          <span>{deal.category}</span>
        </div>
        <div className="deal-body">
          <div className="deal-meta">
            <span>{deal.merchant}</span>
            {scored ? <strong>{deal.score.score}/100</strong> : <strong className="score-new">Ny</strong>}
          </div>
          <h3>{deal.name}</h3>
          <div className="deal-price">
            <b>{money.format(deal.currentPrice)}</b>
            {deal.referencePrice ? <del>{money.format(deal.referencePrice)}</del> : null}
            {discount > 0 ? <mark>−{discount}%</mark> : null}
          </div>
          {!scored && discount > 0 ? <p className="deal-discount-note">Rabatt mot oppgitt førpris</p> : null}
          {reasons.length > 0 ? <div className="deal-reasons">{reasons.map((reason) => <span key={reason}>✓ {reason}</span>)}</div> : null}
          <div className="deal-footer">
            <span>
              {severalVariants ? 'flere størrelser/farger' : scored ? scoreLabelNb(deal.score.label) : 'Ny i utvalget'}
              {severalShops ? ` · laveste pris av ${deal.shopCount} butikker` : ''}
            </span>
            <span>Se deal →</span>
          </div>
        </div>
      </Link>
      {deal.affiliateUrl ? (
        <div className="deal-card-actions">
          <a
            className="deal-shop"
            href={outboundHref({ affiliateUrl: deal.affiliateUrl, merchant: deal.merchant, productId: deal.id })}
            target="_blank"
            rel="sponsored nofollow noopener"
          >
            <span>Til butikken</span>
            <small>Annonselenke</small>
          </a>
        </div>
      ) : null}
    </article>
  )
}
