import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

function createDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL environment variable is not set')
  // Small pool: each serverless instance holds its own.
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 10_000 })
  // An idle connection the server drops emits "error" on the pool; with no
  // listener Node treats it as an uncaught exception and kills the process.
  pool.on('error', (error) => {
    console.error('[db] idle connection error', error.message)
  })
  return drizzle(pool, { schema })
}

// One client per process; kept on globalThis so dev hot reload reuses it.
const globalForDb = globalThis as unknown as { invoicecommandDb?: ReturnType<typeof createDb> }

export const db = new Proxy({} as ReturnType<typeof createDb>, {
  get(_, prop) {
    if (!globalForDb.invoicecommandDb) globalForDb.invoicecommandDb = createDb()
    return Reflect.get(globalForDb.invoicecommandDb, prop)
  },
})
