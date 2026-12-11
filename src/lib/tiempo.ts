// Reloj sincronizado con el servidor: el tiempo de cada pregunta se mide
// con la hora del servidor, no con el reloj del celular.
let desfase = 0 // ms: horaServidor - horaLocal

export function sincronizar(serverNowIso: string, t0: number, t1: number) {
  const server = Date.parse(serverNowIso)
  if (!Number.isFinite(server)) return
  const nuevo = server - (t0 + t1) / 2
  desfase = desfase === 0 ? nuevo : desfase * 0.7 + nuevo * 0.3
}
export const ahoraServidor = () => Date.now() + desfase

export interface Reloj {
  q_started_at: string | null
  q_duration: number | string | null
  paused_at: string | null
  paused_total: number | string
}

/** Segundos restantes de la pregunta actual. */
export function restante(g: Reloj): number {
  if (!g.q_started_at || g.q_duration == null) return 0
  const ahora = ahoraServidor()
  const inicio = Date.parse(g.q_started_at)
  const pausa = g.paused_at ? (ahora - Date.parse(g.paused_at)) / 1000 : 0
  return Number(g.q_duration) - ((ahora - inicio) / 1000 - Number(g.paused_total) - pausa)
}
