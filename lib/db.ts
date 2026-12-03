import pg from 'pg'

// One pool per server process (kept on globalThis so dev hot reload does not leak pools).
const g = globalThis as unknown as { __pool?: pg.Pool }
export const pool = g.__pool ?? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
g.__pool = pool

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(text, params)
  return r.rows as T[]
}
