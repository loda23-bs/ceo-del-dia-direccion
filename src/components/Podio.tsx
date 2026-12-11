import { Avatar } from './Avatar'
import { pts } from '../lib/formato'

export interface FilaPodio { id: string; name: string; avatar?: string; score: number; color?: string; extra?: string }

/** Podio final 1.º, 2.º, 3.º con animación. */
export function Podio({ filas, tituloPrimero }: { filas: FilaPodio[]; tituloPrimero: string }) {
  const orden = [filas[1], filas[0], filas[2]]
  const alturas = ['h-40 md:h-52', 'h-56 md:h-72', 'h-28 md:h-40']
  const colores = ['from-slate-300 to-slate-500', 'from-yellow-300 to-amber-500', 'from-orange-400 to-amber-700']
  const lugares = [2, 1, 3]
  const retrasos = [1.2, 2.4, 0]
  return (
    <div className="flex items-end justify-center gap-3 md:gap-6 pt-10">
      {orden.map((f, i) => f ? (
        <div key={f.id} className="flex flex-col items-center w-28 md:w-48 animate-entrar" style={{ animationDelay: `${retrasos[i]}s` }}>
          {lugares[i] === 1 && <div className="text-5xl md:text-6xl animate-flotar">👑</div>}
          {f.avatar ? <Avatar id={f.avatar} size={lugares[i] === 1 ? 96 : 72} className="ring-4 ring-white/30" />
            : <div className="rounded-full ring-4 ring-white/30" style={{ background: f.color, width: lugares[i] === 1 ? 96 : 72, height: lugares[i] === 1 ? 96 : 72 }} />}
          <div className="mt-2 font-black text-center leading-tight text-base md:text-xl">{f.name}</div>
          {f.extra && <div className="text-xs md:text-sm text-violet-200 text-center">{f.extra}</div>}
          <div className="font-bold text-violet-100 tabular-nums">{pts(f.score)} pts</div>
          {lugares[i] === 1 && <div className="mt-1 rounded-full bg-yellow-400 text-yellow-950 font-black px-3 py-1 text-sm md:text-base text-center">{tituloPrimero}</div>}
          <div className={`mt-2 w-full rounded-t-2xl bg-gradient-to-b ${colores[i]} ${alturas[i]} origin-bottom animate-subir flex items-start justify-center pt-3 text-4xl md:text-6xl font-black text-white/90 shadow-2xl`}
            style={{ animationDelay: `${retrasos[i]}s` }}>
            {lugares[i]}
          </div>
        </div>
      ) : <div key={i} className="w-28 md:w-48" />)}
    </div>
  )
}
