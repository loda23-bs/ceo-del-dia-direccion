// Corre scripts/probar-ranking.sql contra la base (requiere DATABASE_URL).
// Sin DATABASE_URL: pega scripts/probar-ranking.sql en el SQL Editor de Supabase.
import { readFileSync } from 'node:fs'
import pg from 'pg'
if (!process.env.DATABASE_URL) { console.log('Define DATABASE_URL o pega scripts/probar-ranking.sql en el SQL Editor de Supabase.'); process.exit(1) }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL })
await c.connect()
const res = await c.query(readFileSync(new URL('./probar-ranking.sql', import.meta.url), 'utf8'))
const filas = (Array.isArray(res) ? res.at(-1) : res).rows
for (const f of filas) console.log(` ${f.estado} ${f.detalle}`)
await c.end()
const fallas = filas.filter((f) => f.estado !== '✔').length
console.log(fallas ? `\n✘ ${fallas} verificaciones fallaron` : '\n✔ Ranking semanal correcto')
process.exit(fallas ? 1 : 0)
