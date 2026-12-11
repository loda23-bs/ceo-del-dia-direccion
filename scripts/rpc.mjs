// Cliente RPC para los scripts de prueba:
//  - Con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY usa Supabase (como los celulares).
//  - Con DATABASE_URL llama a las funciones directo en Postgres.
import { readFileSync, existsSync } from 'node:fs'

if (existsSync('.env')) {
  for (const l of readFileSync('.env', 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
}

export async function crearRpc() {
  if (process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY && !process.env.DATABASE_URL) {
    const { createClient } = await import('@supabase/supabase-js')
    const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
    console.log('→ Probando contra Supabase:', process.env.VITE_SUPABASE_URL)
    return {
      modo: 'supabase',
      async rpc(fn, args = {}) {
        const { data, error } = await sb.rpc(fn, args)
        if (error) throw new Error(error.message)
        return data
      },
      async fin() {},
    }
  }
  if (!process.env.DATABASE_URL) throw new Error('Define VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (en .env) o DATABASE_URL')
  const pg = (await import('pg')).default
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 45 })
  console.log('→ Probando contra Postgres directo')
  return {
    modo: 'pg',
    pool,
    async rpc(fn, args = {}) {
      const keys = Object.keys(args)
      const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`
      const vals = keys.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]))
      const { rows } = await pool.query(sql, vals)
      return rows[0].r
    },
    async fin() { await pool.end() },
  }
}
