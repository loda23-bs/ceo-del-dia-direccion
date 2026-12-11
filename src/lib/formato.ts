export const lugar = (n: number | null | undefined) => (n ? `${n}.º` : '—')
export const pts = (n: number | null | undefined) => (n ?? 0).toLocaleString('es-MX')
export const fecha = (d: string) =>
  new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
export const rango = (a: string, b: string) => (a === b ? fecha(a) : `${fecha(a)} – ${fecha(b)}`)

export const INSIGNIAS: Record<string, { emoji: string; nombre: string; desc: string }> = {
  fuego: { emoji: '🔥', nombre: 'Racha de fuego', desc: 'La racha de aciertos más larga (mínimo 5)' },
  rapido: { emoji: '⚡', nombre: 'El más rápido', desc: 'Menor tiempo promedio en respuestas correctas (mínimo 5)' },
  remontada: { emoji: '🚀', nombre: 'Gran remontada', desc: 'Subió más lugares desde la pregunta 5 hasta el final' },
  perfecto: { emoji: '🎯', nombre: 'Perfecto', desc: 'Todas las respuestas correctas' },
  estratega: { emoji: '🧠', nombre: 'Estratega', desc: 'Acertó las 3 preguntas que el grupo falló más' },
}

/** Los 4 colores y figuras tipo concurso. El índice es la posición en pantalla. */
export const FIGURAS = [
  { figura: '▲', nombre: 'triángulo', clase: 'bg-[#e21b3c]', color: '#e21b3c' },
  { figura: '◆', nombre: 'rombo', clase: 'bg-[#1368ce]', color: '#1368ce' },
  { figura: '●', nombre: 'círculo', clase: 'bg-[#d89e00]', color: '#d89e00' },
  { figura: '■', nombre: 'cuadrado', clase: 'bg-[#26890c]', color: '#26890c' },
]

export const COLORES_EQUIPO = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#8b5cf6', '#f97316', '#ec4899', '#14b8a6']
