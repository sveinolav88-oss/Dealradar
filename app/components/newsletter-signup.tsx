'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { NEWSLETTER_CONSENT_TEXT, signupMessages } from '../../src/lib/newsletter-copy'

type Variant = 'band' | 'footer'

export function NewsletterSignup({ variant = 'band' }: { variant?: Variant }) {
  const emailId = variant === 'footer' ? 'newsletter-email-footer' : 'newsletter-email'
  const consentId = variant === 'footer' ? 'newsletter-consent-footer' : 'newsletter-consent'
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email') || '')
    const consent = data.get('consent') === 'ja'
    if (!consent) {
      setOk(false)
      setMessage(signupMessages.consent_required)
      return
    }
    setPending(true)
    setMessage('')
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, consent: true }),
      })
      const body = await response.json() as { message?: string }
      setOk(response.ok)
      setMessage(body.message || signupMessages.unavailable)
      if (response.ok) form.reset()
    } catch {
      setOk(false)
      setMessage(signupMessages.unavailable)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className={variant === 'footer' ? 'newsletter-footer' : 'newsletter-band'} aria-labelledby={`${emailId}-title`} id={variant === 'band' ? 'nyhetsbrev' : undefined}>
      <div className="newsletter-card">
        <p className="section-kicker">E-POST HVER TORSDAG</p>
        <h2 id={`${emailId}-title`}>Ukens beste deals</h2>
        <p className="newsletter-lead">Få de sterkeste tilbudene på e-post en gang i uken. Det er gratis, og du kan melde deg av når som helst.</p>
        <form action="/api/newsletter" method="post" onSubmit={onSubmit}>
          <label className="newsletter-email-label" htmlFor={emailId}>E-postadresse</label>
          <input id={emailId} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254} placeholder="navn@example.com" />
          <label className="newsletter-consent" htmlFor={consentId}>
            <input id={consentId} name="consent" type="checkbox" value="ja" required />
            <span>{NEWSLETTER_CONSENT_TEXT}</span>
          </label>
          <p className="newsletter-note">Vi sender en e-post du må bekrefte før du blir med. Les mer i <Link href="/personvern">personvernet</Link>.</p>
          {message ? <p className={ok ? 'newsletter-status-msg is-ok' : 'newsletter-status-msg is-bad'} role={ok ? 'status' : 'alert'}>{message}</p> : null}
          <button type="submit" disabled={pending}>{pending ? 'Sender …' : 'Meld meg på'}</button>
        </form>
      </div>
    </section>
  )
}
