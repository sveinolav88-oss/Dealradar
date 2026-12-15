import { Pool } from 'pg'

let pool: Pool | null = null

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL)
}

export function getPool() {
  if (!process.env.DATABASE_URL) return null
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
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
