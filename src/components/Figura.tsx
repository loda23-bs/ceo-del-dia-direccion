import { FIGURAS } from '../lib/formato'

/** Figura tipo concurso (▲ rojo, ◆ azul, ● amarillo, ■ verde) dibujada en SVG. */
export function Figura({ i, size = 28 }: { i: number; size?: number }) {
  const s = size
  const formas = [
    <polygon key="t" points="50,8 94,88 6,88" fill="#fff" />,
    <polygon key="r" points="50,4 96,50 50,96 4,50" fill="#fff" />,
    <circle key="c" cx="50" cy="50" r="44" fill="#fff" />,
    <rect key="s" x="10" y="10" width="80" height="80" fill="#fff" />,
  ]
  return (
    <svg viewBox="0 0 100 100" width={s} height={s} aria-label={FIGURAS[i].nombre} className="shrink-0 drop-shadow">
      {formas[i]}
    </svg>
  )
}
