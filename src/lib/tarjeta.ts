// Tarjeta de resultado para compartir: PNG vertical 1080×1920 dibujado en canvas.
import { avatarUrl } from '../avatars/avatares'
import { INSIGNIAS } from './formato'

export interface DatosTarjeta {
  nombre: string
  avatar: string
  lugar: number | null
  jugadores: number
  puntos: number
  aciertos: number
  preguntas: number
  insignias: string[]
  equipo?: string | null
  titulo?: string | null // "CEO del Día", etc.
}

function cargarImagen(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image()
    im.onload = () => res(im)
    im.onerror = rej
    im.src = src
  })
}

const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/** Texto centrado que se encoge si no cabe en maxW. */
function texto(ctx: CanvasRenderingContext2D, t: string, y: number, size: number, bold = false, maxW = 960) {
  ctx.textAlign = 'center'
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FUENTE}`
  while (ctx.measureText(t).width > maxW && size > 20) {
    size -= 2
    ctx.font = `${bold ? 'bold ' : ''}${size}px ${FUENTE}`
  }
  ctx.fillText(t, 540, y)
}

export async function crearTarjeta(d: DatosTarjeta): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1920
  const ctx = c.getContext('2d')!
  const fuente = FUENTE

  // Fondo
  const g = ctx.createLinearGradient(0, 0, 1080, 1920)
  g.addColorStop(0, '#2e1065')
  g.addColorStop(0.55, '#1e1b4b')
  g.addColorStop(1, '#0c4a6e')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1080, 1920)
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.01})`
    ctx.beginPath()
    ctx.arc((i * 263) % 1080, (i * 457) % 1920, 6 + (i % 7) * 5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Título del juego
  ctx.fillStyle = '#fff'
  texto(ctx, 'CEO del Día', 210, 92, true)
  ctx.fillStyle = '#c4b5fd'
  texto(ctx, 'Dirección', 300, 70, true)
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  texto(ctx, 'Basado en Agustín Reyes Ponce', 360, 36)

  // Avatar
  const im = await cargarImagen(avatarUrl(d.avatar))
  ctx.save()
  ctx.beginPath()
  ctx.arc(540, 660, 230, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,.15)'
  ctx.fill()
  ctx.restore()
  ctx.drawImage(im, 330, 450, 420, 420)
  if (d.lugar === 1) {
    texto(ctx, '👑', 470, 150)
  }

  // Nombre
  ctx.fillStyle = '#fff'
  texto(ctx, d.nombre, 1000, 78, true)
  if (d.titulo) {
    ctx.fillStyle = '#facc15'
    texto(ctx, `🏆 ${d.titulo}`, 1085, 60, true)
  }
  if (d.equipo) {
    ctx.fillStyle = '#a5f3fc'
    texto(ctx, `Equipo: ${d.equipo}`, d.titulo ? 1150 : 1080, 44)
  }

  // Estadísticas
  const stats = [
    { v: d.lugar ? `${d.lugar}.º` : '—', l: `lugar de ${d.jugadores}` },
    { v: d.puntos.toLocaleString('es-MX'), l: 'puntos' },
    { v: `${d.aciertos}/${d.preguntas}`, l: 'aciertos' },
  ]
  stats.forEach((s, i) => {
    const x = 60 + i * 330
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    roundRect(ctx, x, 1220, 300, 240, 36)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = `bold 84px ${fuente}`
    ctx.textAlign = 'center'
    let size = 84
    while (ctx.measureText(s.v).width > 270 && size > 30) { size -= 4; ctx.font = `bold ${size}px ${fuente}` }
    ctx.fillText(s.v, x + 150, 1350)
    ctx.font = `38px ${fuente}`
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    ctx.fillText(s.l, x + 150, 1415)
  })

  // Insignias
  if (d.insignias.length) {
    ctx.fillStyle = '#fff'
    texto(ctx, 'Insignias', 1560, 46, true)
    const lineas = d.insignias.map((k) => `${INSIGNIAS[k]?.emoji ?? '⭐'} ${INSIGNIAS[k]?.nombre ?? k}`)
    lineas.slice(0, 4).forEach((t, i) => texto(ctx, t, 1630 + i * 58, 40))
  } else {
    ctx.fillStyle = 'rgba(255,255,255,.8)'
    texto(ctx, '¡Gracias por jugar!', 1620, 44)
  }

  ctx.fillStyle = 'rgba(255,255,255,.55)'
  texto(ctx, `Administración · ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}`, 1870, 32)

  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export async function compartirTarjeta(blob: Blob, nombre: string) {
  const archivo = new File([blob], `ceo-del-dia-${nombre.replace(/\s+/g, '-').toLowerCase()}.png`, { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean }
  if (nav.share && nav.canShare?.({ files: [archivo] })) {
    await nav.share({ files: [archivo], title: 'CEO del Día: Dirección', text: '¡Mira mi resultado en CEO del Día: Dirección!' })
    return true
  }
  return false
}

export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
