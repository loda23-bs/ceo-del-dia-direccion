import { Avatar } from './Avatar'
import { pts } from '../lib/formato'

export interface FilaTop { id: string; name: string; avatar?: string; color?: string; score: number; rank: number | null; prev_rank: number | null; extra?: string }

function Flecha({ rank, prev }: { rank: number | null; prev: number | null }) {
  if (!rank || !prev || rank === prev) return <span className="w-14 text-center text-white/40">•</span>
  const sube = rank < prev
  return <span className={`w-14 text-center font-black ${sube ? 'text-emerald-300' : 'text-rose-300'}`}>{sube ? '▲' : '▼'}{Math.abs(prev - rank)}</span>
}

/** Podio animado Top 5 con flechas de quién subió o bajó. */
export function TopCinco({ filas, titulo }: { filas: FilaTop[]; titulo: string }) {
  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-3xl md:text-5xl font-black text-center mb-6">{titulo}</h2>
      <ol className="space-y-3">
        {filas.slice(0, 5).map((f, i) => (
          <li key={f.id} className="tarjeta flex items-center gap-4 px-4 py-3 animate-entrar" style={{ animationDelay: `${(4 - i) * 0.25}s` }}>
            <span className="text-3xl font-black w-10 text-center">{f.rank ?? i + 1}</span>
            {f.avatar ? <Avatar id={f.avatar} size={52} /> : <span className="w-[52px] h-[52px] rounded-full" style={{ background: f.color }} />}
            <span className="flex-1 min-w-0">
              <span className="block text-xl md:text-2xl font-extrabold truncate">{f.name}</span>
              {f.extra && <span className="block text-sm text-violet-200">{f.extra}</span>}
            </span>
            <span className="text-xl md:text-3xl font-black tabular-nums">{pts(f.score)}</span>
            <Flecha rank={f.rank} prev={f.prev_rank} />
          </li>
        ))}
      </ol>
    </div>
  )
}
