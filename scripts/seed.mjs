// Sube las preguntas de src/data/preguntas.ts a Supabase.
//  1) Genera supabase/seed.sql (puedes pegarlo en el SQL Editor de Supabase).
//  2) Si existe la variable DATABASE_URL (cadena de conexión de Postgres), lo ejecuta.
// Uso: npm run seed   ó   DATABASE_URL="postgresql://..." npm run seed
import { writeFileSync } from 'node:fs'
import { tsImport } from 'tsx/esm/api'

const { juego, aplanarJuego } = await tsImport('../src/data/preguntas.ts', import.meta.url)
const lit = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const filas = aplanarJuego(juego)

let sql = `-- Generado por scripts/seed.mjs — ${new Date().toISOString()}\nbegin;\n`
sql += `insert into public.question_sets (id, title, subtitle, updated_at) values (${lit(juego.id)}, ${lit(juego.titulo)}, ${lit(juego.subtitulo)}, now())\n`
sql += `  on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, updated_at = now();\n`
sql += `delete from public.questions where set_id = ${lit(juego.id)} and idx >= ${filas.length};\n`
for (const f of filas) {
  sql += `insert into public.questions (set_id, idx, is_chain, public, key) values (${lit(juego.id)}, ${f.publica.idx}, ${f.publica.cadena ? 'true' : 'false'}, ${lit(JSON.stringify(f.publica))}::jsonb, ${lit(JSON.stringify(f.clave))}::jsonb)\n`
  sql += `  on conflict (set_id, idx) do update set is_chain = excluded.is_chain, public = excluded.public, key = excluded.key;\n`
}
sql += 'commit;\n'
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql)
console.log(`✔ supabase/seed.sql generado (${filas.length} preguntas del juego "${juego.titulo}")`)

if (process.env.DATABASE_URL) {
  const pg = (await import('pg')).default
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  await client.query(sql)
  await client.end()
  console.log('✔ Preguntas subidas a la base de datos')
} else {
  console.log('ℹ Para subirlas: pega supabase/seed.sql en el SQL Editor de Supabase, o define DATABASE_URL y vuelve a correr.')
}
