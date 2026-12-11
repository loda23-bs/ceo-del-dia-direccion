import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { rpc } from '../lib/supabase'
import { guardar, K, leer } from '../lib/storage'
import { Encabezado } from '../components/Encabezado'
import { Avatar } from '../components/Avatar'
import { Modal } from '../components/Modal'
import { INSIGNIAS, fecha, lugar, pts, rango } from '../lib/formato'
import { exportarRanking } from './Host'

type Tab = 'day' | 'week' | 'month' | 'grupos' | 'liga' | 'fama'
const TABS: Array<[Tab, string]> = [['day', 'Hoy'], ['week', 'Semana'], ['month', 'Mes'], ['grupos', 'Grupos'], ['liga', 'Liga'], ['fama', 'Salón de la fama']]

const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
function mover(ref: string, periodo: Tab, dir: number) {
  const d = new Date(ref + 'T12:00:00')
  if (periodo === 'day') d.setDate(d.getDate() + dir)
  else if (periodo === 'week' || periodo === 'grupos') d.setDate(d.getDate() + 7 * dir)
  else d.setMonth(d.getMonth() + dir)
  return d.toISOString().slice(0, 10)
}

export default function Ranking() {
  const [params, setParams] = useSearchParams()
  const codigo = (params.get('c') ?? leer(K.ultimaClase, '') ?? '').toUpperCase()
  const tab = (params.get('tab') as Tab) || 'week'
  const yo = params.get('yo')
  const [entrada, setEntrada] = useState('')
  const [ref, setRef] = useState(hoyMx())
  const [periodoGrupos, setPeriodoGrupos] = useState<'week' | 'month'>('week')
  const [datos, setDatos] = useState<any>(null)
  const [error, setError] = useState('')
  const [perfil, setPerfil] = useState<any>(null)
  const [claseId, setClaseId] = useState<string | null>(null)
  const esProfesor = !!leer(K.profesor, null)

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }) }

  useEffect(() => {
    if (!codigo) return
    setError(''); setDatos(null)
    const pedir = async () => {
      if (tab === 'day' || tab === 'week' || tab === 'month') {
        const r = await rpc('get_ranking', { p_code: codigo, p_period: tab, p_ref: ref })
        setClaseId(r.class.id); guardar(K.ultimaClase, codigo)
        return r
      }
      if (tab === 'grupos') return rpc('get_group_ranking', { p_code: codigo, p_period: periodoGrupos, p_ref: ref })
      if (tab === 'liga') return rpc('get_league', { p_code: codigo })
      return rpc('get_hall_of_fame', { p_code: codigo })
    }
    pedir().then(setDatos).catch((e) => setError(e.message))
  }, [codigo, tab, ref, periodoGrupos])

  const miId = yo ?? (claseId ? leer<any>(K.alumno(claseId), null)?.id : null)
  const verPerfil = async (id: string) => setPerfil(await rpc('get_student_profile', { p_code: codigo, p_student: id }))

  if (!codigo) {
    return (
      <main className="min-h-screen p-6 flex flex-col items-center justify-center gap-6 max-w-md mx-auto">
        <Encabezado chico />
        <div className="tarjeta p-6 w-full space-y-3">
          <label className="etiqueta text-lg">Código de clase</label>
          <input className="campo text-center text-3xl font-black tracking-widest uppercase" maxLength={6} value={entrada} onChange={(e) => setEntrada(e.target.value.toUpperCase())} />
          <button className="btn-primario w-full" disabled={entrada.length < 6} onClick={() => set('c', entrada)}>Ver ranking</button>
          <p className="text-sm text-violet-200">Tu profesor te da el código de la clase.</p>
        </div>
      </main>
    )
  }

  const conFechas = tab === 'day' || tab === 'week' || tab === 'month' || tab === 'grupos'
  return (
    <main className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Encabezado chico />
        <div className="flex items-center gap-2">
          {datos?.classes?.length > 1 && (
            <select className="rounded-xl text-slate-900 font-bold px-2 min-h-10" value={codigo} onChange={(e) => set('c', e.target.value)}>
              {datos.classes.map((c: any) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1 font-mono font-bold">{datos?.class?.name ?? codigo}</span>
        </div>
      </header>

      <nav className="flex flex-wrap gap-2">
        {TABS.map(([k, t]) => (
          <button key={k} onClick={() => set('tab', k)} className={`btn-chico min-h-12 px-4 text-base ${tab === k ? 'bg-fuchsia-600 hover:bg-fuchsia-500' : ''}`}>{t}</button>
        ))}
      </nav>

      {conFechas && (
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-chico" onClick={() => setRef(mover(ref, tab === 'grupos' ? (periodoGrupos === 'week' ? 'week' : 'month') : tab, -1))}>◀</button>
          <span className="font-bold">{datos?.d1 ? rango(datos.d1, datos.d2) : '…'}</span>
          <button className="btn-chico" onClick={() => setRef(mover(ref, tab === 'grupos' ? (periodoGrupos === 'week' ? 'week' : 'month') : tab, 1))}>▶</button>
          {ref !== hoyMx() && <button className="btn-chico" onClick={() => setRef(hoyMx())}>Hoy</button>}
          {tab === 'grupos' && (
            <span className="ml-2 flex gap-1">
              <button className={`btn-chico ${periodoGrupos === 'week' ? 'bg-violet-600' : ''}`} onClick={() => setPeriodoGrupos('week')}>Semana</button>
              <button className={`btn-chico ${periodoGrupos === 'month' ? 'bg-violet-600' : ''}`} onClick={() => setPeriodoGrupos('month')}>Mes</button>
            </span>
          )}
          {esProfesor && (tab === 'week' || tab === 'month') && datos?.rows?.length > 0 && (
            <button className="btn-chico ml-auto" onClick={() => exportarRanking(datos, tab === 'week' ? 'semana' : 'mes')}>⬇️ CSV</button>
          )}
        </div>
      )}

      {error && <p className="text-rose-300 font-bold">{error}</p>}
      {!datos && !error && <p className="text-violet-200">Cargando…</p>}

      {datos && (tab === 'day' || tab === 'week' || tab === 'month') && (
        <TablaAlumnos filas={datos.rows} miId={miId} onClick={verPerfil}
          titulo={tab === 'day' ? 'CEO del Día' : tab === 'week' ? 'CEO de la Semana' : 'CEO del Mes'} />
      )}
      {datos && tab === 'grupos' && <TablaGrupos filas={datos.rows} />}
      {datos && tab === 'liga' && <VistaLiga d={datos} miId={miId} onClick={verPerfil} />}
      {datos && tab === 'fama' && <SalonFama d={datos} />}

      <Modal abierto={!!perfil} onCerrar={() => setPerfil(null)} titulo="Perfil" ancho="max-w-lg">
        {perfil && (
          <div className="space-y-4 text-center">
            <Avatar id={perfil.avatar} size={120} className="mx-auto" />
            <div className="text-2xl font-black">{perfil.full_name}</div>
            <div className="text-violet-200">{perfil.games} partidas · {pts(perfil.points)} puntos individuales</div>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(INSIGNIAS).map(([k, b]) => (
                <div key={k} className={`tarjeta p-2 ${perfil.badges[k] ? '' : 'opacity-30'}`} title={b.desc}>
                  <div className="text-3xl">{b.emoji}</div><div className="text-xs leading-tight">{b.nombre}</div><div className="font-black">×{perfil.badges[k] ?? 0}</div>
                </div>
              ))}
            </div>
            {perfil.titles.length > 0 && (
              <ul className="text-left space-y-1">{perfil.titles.map((t: any) => <li key={t.kind + t.period_start}>👑 CEO {t.kind === 'week' ? 'de la Semana' : 'del Mes'} · {rango(t.period_start, t.period_end)}</li>)}</ul>
            )}
          </div>
        )}
      </Modal>
    </main>
  )
}

function TablaAlumnos({ filas, miId, onClick, titulo }: { filas: any[]; miId: string | null; onClick: (id: string) => void; titulo: string }) {
  if (!filas.length) return <p className="tarjeta p-6 text-center text-lg">Todavía no hay partidas individuales en este periodo.</p>
  const yo = filas.find((f) => f.student_id === miId)
  const anterior = yo && filas.find((f) => f.pos === yo.pos - 1)
  return (
    <div className="space-y-3">
      <div className="tarjeta p-5 flex items-center gap-4 border-yellow-300/50">
        <span className="text-5xl">👑</span>
        <Avatar id={filas[0].avatar} size={72} className="ring-4 ring-yellow-300" />
        <div><div className="text-sm font-bold text-yellow-200">{titulo}</div><div className="text-3xl font-black">{filas[0].name}</div><div>{pts(filas[0].points)} puntos</div></div>
      </div>
      {yo && (
        <p className="tarjeta p-3 text-center font-bold">
          {yo.pos === 1 ? '¡Vas en 1.er lugar!' : `Vas en ${lugar(yo.pos)} lugar, a ${pts(anterior.points - yo.points)} puntos del ${lugar(yo.pos - 1)}.`}
        </p>
      )}
      <ol className="space-y-2">
        {filas.map((f) => (
          <li key={f.student_id}>
            <button onClick={() => onClick(f.student_id)} className={`w-full tarjeta flex items-center gap-3 px-3 py-2 text-left ${f.student_id === miId ? 'ring-4 ring-fuchsia-400' : ''}`}>
              <b className="w-10 text-center text-xl">{f.pos === 1 ? '👑' : lugar(f.pos)}</b>
              <Avatar id={f.avatar} size={44} />
              <span className="flex-1 min-w-0"><span className="block font-extrabold truncate">{f.name}</span>
                <span className="text-xs text-violet-200">{f.correct} aciertos · {f.games} {f.games === 1 ? 'partida' : 'partidas'}{f.avg_time ? ` · ${f.avg_time} s prom.` : ''}</span></span>
              <b className="text-xl tabular-nums">{pts(f.points)}</b>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

function TablaGrupos({ filas }: { filas: any[] }) {
  const max = Math.max(1, ...filas.map((f) => f.avg_points))
  return (
    <div className="space-y-3">
      <p className="text-sm text-violet-200">Ordenado por promedio de puntos por alumno participante (justo aunque los grupos sean de distinto tamaño).</p>
      {filas.map((f, i) => (
        <div key={f.class_id} className="tarjeta p-4">
          <div className="flex items-center gap-3">
            <b className="text-2xl w-10">{i === 0 && f.participants ? '🏆' : lugar(i + 1)}</b>
            <span className="text-xl font-black flex-1">{f.name}</span>
            <span className="text-right"><b className="text-2xl tabular-nums">{pts(f.avg_points)}</b><span className="block text-xs">pts por alumno</span></span>
          </div>
          <div className="h-3 rounded-full bg-white/10 mt-2 overflow-hidden"><div className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400" style={{ width: `${(100 * f.avg_points) / max}%` }} /></div>
          <div className="text-sm text-violet-200 mt-1">{f.participants} participantes · {f.pct} % de aciertos promedio</div>
        </div>
      ))}
    </div>
  )
}

function VistaLiga({ d, miId, onClick }: { d: any; miId: string | null; onClick: (id: string) => void }) {
  if (!d.season) return <p className="tarjeta p-6 text-center">No hay una temporada activa. El profesor puede crear una (ej. “Liga 2027-2”).</p>
  const filas = d.tables.individual.map((x: any, i: number) => ({ ...x, pos: i + 1 }))
  return (
    <div className="space-y-5">
      <div className="tarjeta p-4"><div className="text-2xl font-black">🏟️ {d.season.name}</div><div className="text-violet-200">{rango(d.season.starts_on, d.season.ends_on)}</div></div>
      <h3 className="text-xl font-black">Tabla individual</h3>
      <ol className="space-y-2">
        {filas.slice(0, 30).map((f: any) => (
          <li key={f.student_id}>
            <button onClick={() => onClick(f.student_id)} className={`w-full tarjeta flex items-center gap-3 px-3 py-2 text-left ${f.student_id === miId ? 'ring-4 ring-fuchsia-400' : ''}`}>
              <b className="w-10 text-center">{lugar(f.pos)}</b><Avatar id={f.avatar} size={40} />
              <span className="flex-1"><b>{f.name}</b> <span className="text-xs text-violet-200">· {f.class}</span></span><b className="tabular-nums">{pts(f.points)}</b>
            </button>
          </li>
        ))}
      </ol>
      <h3 className="text-xl font-black">Tabla por grupos</h3>
      <TablaGrupos filas={d.tables.groups} />
    </div>
  )
}

function SalonFama({ d }: { d: any }) {
  const Lista = ({ titulo, filas }: { titulo: string; filas: any[] }) => (
    <section className="space-y-2">
      <h3 className="text-xl font-black">{titulo}</h3>
      {!filas.length && <p className="text-violet-200">Aún no hay ganadores.</p>}
      <ul className="grid sm:grid-cols-2 gap-2">
        {filas.map((h) => (
          <li key={h.id} className="tarjeta p-3 flex items-center gap-3">
            <Avatar id={h.avatar} size={48} />
            <div><div className="font-black">👑 {h.name}</div><div className="text-sm text-violet-200">{rango(h.period_start, h.period_end)} · {pts(h.points)} pts</div></div>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <div className="space-y-6">
      <Lista titulo="CEO de la Semana" filas={d.weeks} />
      <Lista titulo="CEO del Mes" filas={d.months} />
      <section className="space-y-2">
        <h3 className="text-xl font-black">Temporadas de la liga</h3>
        {!d.seasons.length && <p className="text-violet-200">Aún no hay temporadas cerradas.</p>}
        {d.seasons.map((s: any) => (
          <div key={s.id} className="tarjeta p-3">
            <b>🏟️ {s.name}</b> <span className="text-sm text-violet-200">({fecha(s.starts_on)} – {fecha(s.ends_on)})</span>
            <div>🏆 Campeón: <b>{s.result?.champion?.name ?? '—'}</b> · Grupo campeón: <b>{s.result?.group?.name ?? '—'}</b></div>
          </div>
        ))}
      </section>
    </div>
  )
}
