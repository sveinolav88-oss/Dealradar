import { unsubscribeSubscriber } from '../../../src/lib/newsletter-store'
import { isNewsletterToken } from '../../../src/lib/newsletter-mail'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') || ''
  const result = token ? await unsubscribeSubscriber(token) : 'invalid'
  return html(pageCopy(result), result === 'unavailable' ? 503 : 200)
}

/** RFC 8058 one-click: mail clients POST List-Unsubscribe=One-Click. */
export async function POST(request: Request) {
  const urlToken = new URL(request.url).searchParams.get('token') || ''
  const bodyToken = await tokenFromBody(request)
  const token = urlToken || bodyToken
  if (!isNewsletterToken(token)) {
    return html(pageCopy('invalid'), 400)
  }
  const result = await unsubscribeSubscriber(token)
  const status = result === 'unsubscribed' ? 200 : result === 'unavailable' ? 503 : 404
  return html(pageCopy(result), status)
}

async function tokenFromBody(request: Request) {
  const contentType = request.headers.get('content-type') || ''
  if (!contentType.includes('application/x-www-form-urlencoded') && !contentType.includes('multipart/form-data')) {
    return ''
  }
  try {
    const form = await request.formData()
    const value = form.get('token')
    return typeof value === 'string' ? value : ''
  } catch {
    return ''
  }
}

function pageCopy(result: 'unsubscribed' | 'invalid' | 'unavailable') {
  if (result === 'unsubscribed') {
    return {
      title: 'Du er avmeldt',
      message: 'Vi sender ikke Ukens beste deals til denne adressen lenger. Du kan melde deg på igjen når du vil.',
    }
  }
  if (result === 'unavailable') {
    return {
      title: 'Prøv igjen',
      message: 'Avmeldingen ble ikke lagret akkurat nå. Vent litt og trykk på lenken på nytt.',
    }
  }
  return {
    title: 'Vi fant ikke abonnementet',
    message: 'Lenken er ugyldig, eller adressen er allerede avmeldt. Du kan lukke siden.',
  }
}

function html(copy: { title: string; message: string }, status: number) {
  const body = `<!DOCTYPE html>
<html lang="nb">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${copy.title} | DealRadar</title>
</head>
<body style="margin:0;background:#f7f9fc;color:#102019;font-family:Arial,Helvetica,sans-serif;">
  <main style="max-width:640px;margin:0 auto;padding:64px 24px;">
    <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.06em;color:#0a7d62;">UKENS BESTE DEALS</p>
    <h1 style="margin:0 0 12px;font-size:40px;line-height:1.15;">${copy.title}</h1>
    <p style="margin:0 0 24px;font-size:18px;line-height:1.5;color:#24312c;">${copy.message}</p>
    <p style="margin:0;"><a href="https://www.dealradar.no/" style="display:inline-block;background:#04382c;color:#fff;text-decoration:none;font-weight:700;font-size:18px;padding:14px 18px;border-radius:12px;">Til forsiden</a></p>
  </main>
</body>
</html>`
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
