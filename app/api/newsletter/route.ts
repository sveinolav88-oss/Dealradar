import { NextResponse } from 'next/server'
import { signupMessages } from '../../../src/lib/newsletter-copy'
import { subscribeRedirectStatus, subscribeToNewsletter } from '../../../src/lib/newsletter'
import { absoluteUrl } from '../../../src/lib/site'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!originAllowed(request)) {
    return NextResponse.json({ ok: false, message: signupMessages.unavailable }, { status: 403 })
  }

  const contentType = request.headers.get('content-type') || ''
  const wantsJson = contentType.includes('application/json')
  const { email, consent } = wantsJson ? await readJson(request) : await readForm(request)
  const result = await subscribeToNewsletter(email, consent)

  if (!wantsJson) {
    const status = subscribeRedirectStatus(result)
    return NextResponse.redirect(absoluteUrl(`/nyhetsbrev/takk?status=${status}`), 303)
  }

  if (!result.ok && result.error === 'invalid_email') {
    return NextResponse.json({ ok: false, message: result.message }, { status: 400 })
  }
  if (!result.ok && result.error === 'consent_required') {
    return NextResponse.json({ ok: false, message: result.message }, { status: 400 })
  }
  if (!result.ok) {
    return NextResponse.json({ ok: false, message: result.message }, { status: 503 })
  }
  return NextResponse.json({ ok: true, message: result.message })
}

async function readJson(request: Request) {
  try {
    const body = await request.json() as { email?: unknown; consent?: unknown }
    return {
      email: typeof body.email === 'string' ? body.email : '',
      consent: body.consent === true,
    }
  } catch {
    return { email: '', consent: false }
  }
}

async function readForm(request: Request) {
  const form = await request.formData()
  const email = form.get('email')
  const consent = form.get('consent')
  return {
    email: typeof email === 'string' ? email : '',
    consent: consent === 'ja' || consent === 'true' || consent === 'on',
  }
}

function originAllowed(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const host = new URL(origin).host
    const requestHost = new URL(request.url).host
    return host === requestHost || host === 'www.dealradar.no' || host === 'dealradar.no'
  } catch {
    return false
  }
}
