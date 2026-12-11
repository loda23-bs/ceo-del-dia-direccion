import { useCallback, useEffect, useRef, useState } from 'react'
import { escucharPartida } from './supabase'
import { sincronizar } from './tiempo'

/**
 * Sondea una función RPC cada `ms` y además escucha Realtime de la partida
 * para refrescar al instante cuando cambia de fase.
 */
export function useEstadoPartida<T extends { server_now?: string }>(
  gameId: string | null, cargar: () => Promise<T>, ms: number,
) {
  const [estado, setEstado] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const enVuelo = useRef(false)
  const cargarRef = useRef(cargar)
  cargarRef.current = cargar

  const refrescar = useCallback(async () => {
    if (enVuelo.current) return
    enVuelo.current = true
    const t0 = Date.now()
    try {
      const r = await cargarRef.current()
      if (r?.server_now) sincronizar(r.server_now, t0, Date.now())
      setEstado(r)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      enVuelo.current = false
    }
  }, [])

  useEffect(() => {
    if (!gameId) return
    refrescar()
    const id = window.setInterval(refrescar, ms)
    const quitar = escucharPartida(gameId, refrescar)
    const vis = () => { if (document.visibilityState === 'visible') refrescar() }
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('online', refrescar)
    return () => {
      clearInterval(id); quitar()
      document.removeEventListener('visibilitychange', vis)
      window.removeEventListener('online', refrescar)
    }
  }, [gameId, ms, refrescar])

  return { estado, error, refrescar }
}

/** Re-renderiza cada `ms` (para cuentas regresivas). */
export function useTick(ms = 200) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => set((x) => x + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}
