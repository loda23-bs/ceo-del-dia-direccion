import { descargarCSV } from '../lib/csv'

export interface FilaReporte {
  q_idx: number; empresa: string; tema: string; pregunta: string; correcta: string; repaso: string
  opciones: Record<string, string>; pct: number; correct_n: number; players_n: number; answered_n: number
  counts: Record<string, number>
}

const corto = (t: string, n = 70) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)

export function analizar(filas: FilaReporte[]) {
  const preguntas = filas.map((f) => {
    const errores = Object.entries(f.counts ?? {}).filter(([l, n]) => l !== f.correcta && n > 0).sort((a, b) => b[1] - a[1])
    const [letraMal, nMal] = errores[0] ?? [null, 0]
    const pctMal = f.players_n ? Math.round((100 * nMal) / f.players_n) : 0
    const sugerencia = f.pct >= 80
      ? `Bien dominado (${f.pct} % de aciertos).`
      : letraMal
        ? `El ${pctMal} % eligió “${corto(f.opciones[letraMal])}” en el caso ${f.empresa}. Repasa ${f.repaso}.`
        : `Muchos no respondieron a tiempo en ${f.empresa}. Repasa ${f.repaso}.`
    return { ...f, letraMal, pctMal, sugerencia }
  })
  const temas = new Map<string, { tema: string; c: number; n: number }>()
  for (const f of filas) {
    const t = temas.get(f.tema) ?? { tema: f.tema, c: 0, n: 0 }
    t.c += f.correct_n; t.n += f.players_n
    temas.set(f.tema, t)
  }
  const porTema = [...temas.values()].map((t) => ({ tema: t.tema, pct: t.n ? Math.round((100 * t.c) / t.n) : 0 })).sort((a, b) => a.pct - b.pct)
  return { preguntas, porTema }
}

function Barra({ pct }: { pct: number }) {
  const color = pct < 50 ? 'bg-rose-500' : pct < 75 ? 'bg-amber-400' : 'bg-emerald-500'
  return (
    <div className="h-4 rounded-full bg-white/15 overflow-hidden print:bg-slate-200">
      <div className={`h-full ${color}`} style={{ width: `${Math.max(2, pct)}%` }} />
    </div>
  )
}

export function VistaReporte({ filas, nombreArchivo }: { filas: FilaReporte[]; nombreArchivo: string }) {
  if (!filas.length) return <p className="text-violet-200">Todavía no hay respuestas para este periodo.</p>
  const { preguntas, porTema } = analizar(filas)
  const peores = preguntas.filter((p) => p.pct < 80).slice(0, 3)
  return (
    <div className="space-y-6 print-oscuro">
      <section className="tarjeta p-4">
        <h3 className="text-xl font-black mb-2">📌 Qué repasar en la siguiente clase</h3>
        {peores.length ? (
          <ul className="list-disc pl-5 space-y-1">{peores.map((p) => <li key={p.q_idx}>{p.sugerencia}</li>)}</ul>
        ) : <p>¡El grupo domina todos los temas! 🎉</p>}
      </section>

      <section className="tarjeta p-4">
        <h3 className="text-xl font-black mb-3">% de aciertos por tema (de peor a mejor)</h3>
        <div className="space-y-2">
          {porTema.map((t) => (
            <div key={t.tema} className="grid grid-cols-[1fr_3fr_3rem] items-center gap-3 text-sm">
              <span className="font-semibold">{t.tema}</span><Barra pct={t.pct} /><span className="font-black text-right">{t.pct} %</span>
            </div>
          ))}
        </div>
      </section>

      <section className="tarjeta p-4">
        <h3 className="text-xl font-black mb-3">% de aciertos por pregunta (de peor a mejor)</h3>
        <div className="space-y-4">
          {preguntas.map((p) => (
            <div key={p.q_idx} className="text-sm">
              <div className="grid grid-cols-[1fr_3fr_3rem] items-center gap-3">
                <span className="font-bold">{p.empresa}</span><Barra pct={p.pct} /><span className="font-black text-right">{p.pct} %</span>
              </div>
              <div className="text-violet-200 print-oscuro mt-1">
                {p.tema} · {p.correct_n}/{p.players_n} acertaron
                {p.letraMal && <> · Error más común: “{corto(p.opciones[p.letraMal], 90)}” ({p.pctMal} %)</>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 no-print">
        <button className="btn-sec" onClick={() => descargarCSV(nombreArchivo, preguntas.map((p) => ({
          empresa: p.empresa, tema: p.tema, pregunta: p.pregunta, porcentaje_aciertos: p.pct, aciertos: p.correct_n, jugadores: p.players_n,
          respuesta_correcta: p.correcta, error_mas_comun: p.letraMal ?? '', porcentaje_error_comun: p.pctMal, sugerencia: p.sugerencia,
        })))}>⬇️ Descargar CSV</button>
        <button className="btn-sec" onClick={() => window.print()}>🖨️ Descargar PDF</button>
      </div>
    </div>
  )
}
