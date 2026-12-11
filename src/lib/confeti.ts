import confetti from 'canvas-confetti'

export function confeti(fuerte = false) {
  const fin = Date.now() + (fuerte ? 3500 : 1500)
  const colores = ['#a855f7', '#6366f1', '#facc15', '#22c55e', '#ef4444', '#ffffff']
  ;(function cuadro() {
    confetti({ particleCount: fuerte ? 7 : 4, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: colores })
    confetti({ particleCount: fuerte ? 7 : 4, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: colores })
    if (Date.now() < fin) requestAnimationFrame(cuadro)
  })()
}
