import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configurado = Boolean(url && key)
export const supabase: SupabaseClient | null = configurado
  ? createClient(url!, key!, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 10 } } })
  : null

/** Llama una función RPC y lanza un Error con mensaje en español si falla. */
export async function rpc<T = any>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error('La app no está conectada a Supabase (faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).')
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(limpiarError(error.message))
  return data as T
}

function limpiarError(m: string) {
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión. Revisa tu internet e intenta de nuevo.'
  return m
}

/** Escucha cambios de la partida en tiempo real (además del sondeo periódico). */
export function escucharPartida(gameId: string, onCambio: () => void) {
  if (!supabase) return () => {}
  const canal = supabase
    .channel(`partida-${gameId}-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${gameId}` }, () => onCambio())
    .subscribe()
  return () => { supabase.removeChannel(canal) }
}
