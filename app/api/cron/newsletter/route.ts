import { NextResponse } from 'next/server'
import { runWeeklyNewsletter } from '../../../../src/lib/newsletter'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Vercel cron is UTC. 07:00 UTC is 08:00 Europe/Oslo in winter and 09:00 in summer.
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return request.headers.get('authorization') === `Bearer ${secret}`
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const result = await runWeeklyNewsletter()
    return NextResponse.json(result, { status: result.status })
  } catch (error) {
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : 'Newsletter send failed',
    }, { status: 500 })
  }
}
