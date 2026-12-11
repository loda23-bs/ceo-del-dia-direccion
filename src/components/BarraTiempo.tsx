export function BarraTiempo({ restante, total, grande = false }: { restante: number; total: number; grande?: boolean }) {
  const pct = Math.max(0, Math.min(100, (restante / Math.max(1, total)) * 100))
  const urgente = restante <= 5
  return (
    <div className="flex items-center gap-3">
      <div className={`flex-1 rounded-full bg-white/15 overflow-hidden ${grande ? 'h-4' : 'h-3'}`}>
        <div className={`h-full rounded-full transition-[width] duration-200 ease-linear ${urgente ? 'bg-rose-500' : 'bg-gradient-to-r from-cyan-400 to-violet-500'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className={`font-black tabular-nums text-center rounded-full ${urgente ? 'bg-rose-600 animate-latir' : 'bg-violet-700'} ${grande ? 'text-4xl w-24 h-24 leading-[6rem]' : 'text-2xl w-14 h-14 leading-[3.5rem]'}`}>
        {Math.max(0, Math.ceil(restante))}
      </div>
    </div>
  )
}
