import { Pool } from 'pg'

let pool: Pool | null = null

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL)
}

/**
 * Session-mode Supabase pooler URLs exhaust the 15-client session cap on Vercel.
 * Transaction mode uses the same pooler host on port 6543.
 */
export function resolveDatabaseUrl(raw = process.env.DATABASE_URL) {
  if (!raw) return raw
  try {
    const url = new URL(raw)
    const pooler = url.hostname.endsWith('pooler.supabase.com')
    if (pooler && (url.port === '' || url.port === '5432')) url.port = '6543'
    return url.toString()
  } catch {
    return raw
  }
}

export function getPool() {
  const connectionString = resolveDatabaseUrl()
  if (!connectionString) return null
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 1,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 8000,
      allowExitOnIdle: true,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
    })
  }
  return pool
}

/** Test helper. The dev server keeps one pool for the life of the process. */
export async function closePool() {
  if (!pool) return
  const current = pool
  pool = null
  await current.end()
}
