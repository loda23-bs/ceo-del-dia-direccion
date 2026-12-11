import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { rpc } from '../lib/supabase'
import { K, leer } from '../lib/storage'
import { Encabezado } from '../components/Encabezado'
import { VistaReporte } from '../components/Reporte'
import { rango } from '../lib/formato'

const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())

export default function ReportePagina() {
  const [params] = useSearchParams()
  const prof = leer<any>(K.profesor, null)
  const [clases, setClases] = useState<any[]>([])
  const [clase, setClase] = useState<string>(params.get('clase') ?? '')
  const [periodo, setPeriodo] = useState<'week' | 'month'>('week')
  const [ref, setRef] = useState(hoyMx())
  const [datos, setDatos] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!prof) return
    rpc('teacher_info', { p_token: prof.token }).then((r) => {
      setClases(r.classes)
      if (!clase && r.classes.length) setClase(r.classes[0].id)
    }).catch((e) => setError(e.message))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!prof || !clase) return
    setDatos(null)
    rpc('period_report', { p_token: prof.token, p_class: clase, p_period: periodo, p_ref: ref }).then(setDatos).catch((e) => setError(e.message))
  }, [clase, periodo, ref]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!prof) return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-xl">El reporte es solo para el profesor.</p>
      <Link className="btn-sec" to="/host">Ir al panel del profesor</Link>
    </main>
  )
  const nombre = clases.find((c) => c.id === clase)?.name ?? ''
  const mover = (dir: number) => {
    const d = new Date(ref + 'T12:00:00')
    if (periodo === 'week') d.setDate(d.getDate() + 7 * dir); else d.setMonth(d.getMonth() + dir)
    setRef(d.toISOString().slice(0, 10))
  }
  return (
    <main className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Encabezado chico />
        <Link className="btn-chico" to="/host">← Panel</Link>
      </header>
      <h1 className="text-3xl font-black print-oscuro">📊 Reporte: temas más fallados {nombre && `· ${nombre}`}</h1>
      <div className="flex flex-wrap items-center gap-2 no-print">
        <select className="rounded-xl text-slate-900 font-bold px-2 min-h-12" value={clase} onChange={(e) => setClase(e.target.value)}>
          {clases.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className={`btn-chico min-h-12 ${periodo === 'week' ? 'bg-violet-600' : ''}`} onClick={() => setPeriodo('week')}>Semana</button>
        <button className={`btn-chico min-h-12 ${periodo === 'month' ? 'bg-violet-600' : ''}`} onClick={() => setPeriodo('month')}>Mes</button>
        <button className="btn-chico min-h-12" onClick={() => mover(-1)}>◀</button>
        <button className="btn-chico min-h-12" onClick={() => mover(1)}>▶</button>
      </div>
      {datos && <p className="font-bold print-oscuro">{rango(datos.d1, datos.d2)} · {datos.games} {datos.games === 1 ? 'partida' : 'partidas'} (individuales y por equipos)</p>}
      {error && <p className="text-rose-300 font-bold">{error}</p>}
      {datos && <VistaReporte filas={datos.questions} nombreArchivo={`reporte-${nombre}-${datos.d1}`} />}
    </main>
  )
}
