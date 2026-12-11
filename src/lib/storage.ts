// localStorage con try/catch (modo incógnito, Safari privado, etc.)
export function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = window.localStorage.getItem(clave)
    return v ? (JSON.parse(v) as T) : porDefecto
  } catch {
    return porDefecto
  }
}
export function guardar(clave: string, valor: unknown) {
  try { window.localStorage.setItem(clave, JSON.stringify(valor)) } catch { /* sin almacenamiento */ }
}
export function borrar(clave: string) {
  try { window.localStorage.removeItem(clave) } catch { /* nada */ }
}

export const K = {
  profesor: 'ceo.profesor',            // { id, token, name }
  partidaHost: 'ceo.partidaHost',      // { game_id, host_token, pin }
  alumno: (claseId: string) => `ceo.alumno.${claseId}`, // { id, list_number, full_name, avatar }
  jugador: (gameId: string) => `ceo.jugador.${gameId}`, // { player_id, token }
  ultimaClase: 'ceo.ultimaClase',      // código de clase para /ranking
  audio: 'ceo.audio',                  // { mute, volumen }
}
