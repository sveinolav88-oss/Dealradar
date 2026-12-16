'use client'

import Link from 'next/link'
import { useState } from 'react'

const LINKS = [
  { href: '/deals', label: 'Deals' },
  { href: '/kategorier', label: 'Kategorier' },
  { href: '/butikker', label: 'Butikker' },
  { href: '/ukens-beste', label: 'Ukens beste' },
  { href: '/slik-fungerer-det', label: 'Slik fungerer det' },
  { href: '/om-oss', label: 'Om oss' },
] as const

export function SiteHeader({
  overlay = false,
  campaign = null,
}: {
  overlay?: boolean
  campaign?: { href: string; label: string } | null
}) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <header className={`site-header${overlay ? ' is-overlay' : ''}${open ? ' is-open' : ''}`}>
      <Link href="/" className="brand" aria-label="DealRadar hjem" onClick={close}>
        <span className="brandmark">◉</span>
        <span>DealRadar</span>
      </Link>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="hovedmeny"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sr-only">{open ? 'Lukk meny' : 'Åpne meny'}</span>
        <span aria-hidden="true" className="nav-toggle-bars" />
      </button>
      <nav id="hovedmeny" className="site-links" aria-label="Hovedmeny">
        {campaign ? (
          <Link className="nav-season" href={campaign.href} onClick={close}>{campaign.label}</Link>
        ) : null}
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} onClick={close}>{link.label}</Link>
        ))}
      </nav>
      <Link className="nav-cta" href="/deals" onClick={close}><span>✦</span> Se dagens deals</Link>
    </header>
  )
}
