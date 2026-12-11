import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { rpc } from '../lib/supabase'
import { borrar, guardar, K, leer } from '../lib/storage'
import { Encabezado } from '../components/Encabezado'
import { Avatar } from '../components/Avatar'
import { Figura } from '../components/Figura'
import { ImagenPregunta } from '../components/ImagenPregunta'
import { BarraTiempo } from '../components/BarraTiempo'
import { Podio } from '../components/Podio'
import { TopCinco } from '../components/TopCinco'
import { Modal } from '../components/Modal'
import { ControlAudio } from '../components/ControlAudio'
import { Anuncio } from '../components/Anuncio'
import { VistaReporte, type FilaReporte } from '../components/Reporte'
import { useEstadoPartida, useTick } from '../lib/usePoll'
import { restante, ahoraServidor } from '../lib/tiempo'
import { audio } from '../lib/audio'
import { confeti } from '../lib/confeti'
import { descargarCSV } from '../lib/csv'
import { FIGURAS, INSIGNIAS, lugar, pts, rango } from '../lib/formato'
import { AVATARES } from '../avatars/avatares'
import type { PreguntaVista } from '../lib/tipos'

type Profesor = { id: string; token: string; name: string }
type PartidaHost = { game_id: string; host_token: string; pin: string; announce_week?: any }

const enlaceJuego = (pin: string) => `${location.origin}${import.meta.env.BASE_URL}#/play?pin=${pin}`

export default function Host() {
  const [prof, setProf] = useState<Profesor | null>(() => leer(K.profesor, null))
  const [partida, setPartida] = useState<PartidaHost | null>(() => leer(K.partidaHost, null))
  if (!prof) return <AltaProfesor onListo={(p) => { guardar(K.profesor, p); setProf(p) }} />
  if (partida) return <ControlPartida partida={partida} onSalir={() => { borrar(K.partidaHost); setPartida(null); audio.musica('apagado') }} />
  return <Panel prof={prof} onPartida={(p) => { guardar(K.partidaHost, p); setPartida(p) }}
    onSalir={() => { borrar(K.profesor); setProf(null) }} />
}

// ---------------------------------------------------------------------
function AltaProfesor({ onListo }: { onListo: (p: Profesor) => void }) {
  const [nombre, setNombre] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const crear = async () => {
    setCargando(true); setError('')
    try { onListo(await rpc('create_teacher', { p_name: nombre || 'Profesor' })) } catch (e) { setError((e as Error).message) }
    setCargando(false)
  }
  const recuperar = async () => {
    setCargando(true); setError('')
    try {
      const info = await rpc('teacher_info', { p_token: clave.trim() })
      onListo({ id: info.teacher.id, name: info.teacher.name, token: clave.trim() })
    } catch (e) { setError((e as Error).message) }
    setCargando(false)
  }
  return (
    <main className="min-h-screen p-6 flex flex-col items-center justify-center gap-8">
      <Encabezado />
      <div className="grid md:grid-cols-2 gap-6 w-full max-w-3xl">
        <div className="tarjeta p-6 space-y-3">
          <h2 className="text-2xl font-black">Primera vez</h2>
          <label className="etiqueta">Tu nombre (como profesor)</label>
          <input className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Mtra. López" />
          <button className="btn-primario w-full" disabled={cargando} onClick={crear}>Crear mi panel</button>
        </div>
        <div className="tarjeta p-6 space-y-3">
          <h2 className="text-2xl font-black">Ya tengo panel</h2>
          <label className="etiqueta">Clave de profesor (la ves en tu panel, en “Mi clave”)</label>
          <input className="campo font-mono text-sm" value={clave} onChange={(e) => setClave(e.target.value)} placeholder="xxxxxxxx-xxxx-…" />
          <button className="btn-sec w-full" disabled={cargando || clave.length < 30} onClick={recuperar}>Entrar con mi clave</button>
        </div>
      </div>
      {error && <p className="text-rose-300 font-bold">{error}</p>}
    </main>
  )
}

// ---------------------------------------------------------------------
//  Panel: clases, alumnos, rankings, liga y nueva partida
// ---------------------------------------------------------------------
function Panel({ prof, onPartida, onSalir }: { prof: Profesor; onPartida: (p: PartidaHost) => void; onSalir: () => void }) {
  const [info, setInfo] = useState<any>(null)
  const [error, setError] = useState('')
  const [claseSel, setClaseSel] = useState<string | null>(null)
  const [nuevaClase, setNuevaClase] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [tab, setTab] = useState<'partida' | 'alumnos' | 'rankings' | 'liga'>('partida')

  const cargar = async () => {
    try {
      const r = await rpc('teacher_info', { p_token: prof.token })
      setInfo(r)
      if (!claseSel && r.classes.length) setClaseSel(r.classes[0].id)
    } catch (e) { setError((e as Error).message) }
  }
  useEffect(() => { cargar() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const crearClase = async () => {
    try {
      const c = await rpc('create_class', { p_token: prof.token, p_name: nuevaClase })
      setNuevaClase(''); setClaseSel(c.id); await cargar()
    } catch (e) { setError((e as Error).message) }
  }
  const clase = info?.classes.find((c: any) => c.id === claseSel)

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center gap-4 justify-between">
        <Encabezado chico />
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold">👋 {prof.name}</span>
          <button className="btn-chico" onClick={() => setVerClave(!verClave)}>🔑 Mi clave</button>
          <Link className="btn-chico" to="/reporte">📊 Reportes</Link>
          <button className="btn-chico" onClick={() => { if (confirm('¿Cerrar sesión en este navegador? Guarda tu clave para volver a entrar.')) onSalir() }}>Salir</button>
        </div>
      </header>
      {verClave && (
        <div className="tarjeta p-4 text-sm">
          Guarda esta clave para entrar desde otro dispositivo. <b>No la compartas con tus alumnos.</b>
          <div className="font-mono bg-black/30 rounded-xl p-2 mt-2 select-all break-all">{prof.token}</div>
        </div>
      )}
      {error && <p className="text-rose-300 font-bold">{error}</p>}

      <section className="tarjeta p-4 md:p-6">
        <h2 className="text-xl font-black mb-3">Mis clases</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {info?.classes.map((c: any) => (
            <button key={c.id} onClick={() => setClaseSel(c.id)}
              className={`btn-chico min-h-12 px-4 ${c.id === claseSel ? 'bg-fuchsia-600 hover:bg-fuchsia-500' : ''}`}>
              {c.name} <span className="opacity-70">· {c.students} alumnos</span>
            </button>
          ))}
          {info && !info.classes.length && <p className="text-violet-200">Crea tu primera clase para empezar.</p>}
        </div>
        <div className="flex gap-2 max-w-lg">
          <input className="campo" placeholder='Nueva clase, ej. "Grupo 1158"' value={nuevaClase} onChange={(e) => setNuevaClase(e.target.value)} />
          <button className="btn-sec shrink-0" disabled={nuevaClase.trim().length < 2} onClick={crearClase}>＋ Crear</button>
        </div>
      </section>

      {clase && (
        <section className="tarjeta p-4 md:p-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <h2 className="text-2xl font-black">{clase.name}</h2>
            <span className="rounded-full bg-white/15 px-3 py-1 font-mono font-bold">Código de clase: {clase.code}</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-5">
            {([['partida', '🎮 Nueva partida'], ['alumnos', '👥 Alumnos'], ['rankings', '🏆 Rankings'], ['liga', '🏟️ Liga']] as const).map(([k, t]) => (
              <button key={k} className={`btn-chico min-h-12 px-4 ${tab === k ? 'bg-violet-600 hover:bg-violet-500' : ''}`} onClick={() => setTab(k)}>{t}</button>
            ))}
          </div>
          {tab === 'partida' && <NuevaPartida prof={prof} clase={clase} sets={info.sets} onPartida={onPartida} />}
          {tab === 'alumnos' && <Alumnos prof={prof} clase={clase} onCambio={cargar} />}
          {tab === 'rankings' && <RankingsProfesor prof={prof} clase={clase} />}
          {tab === 'liga' && <Liga prof={prof} temporadas={info.seasons} onCambio={cargar} codigo={clase.code} />}
        </section>
      )}
    </main>
  )
}

const AJUSTES_DEF = { time: 30, feedback: 5, auto: true, shuffle: true, chain: true, instant_feedback: false, team_formation: 'ambos', team_max: 5 }

function CamposAjustes({ v, set, equipos, enJuego = false }: { v: any; set: (k: string, x: unknown) => void; equipos: boolean; enJuego?: boolean }) {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div>
        <label className="etiqueta">Tiempo por pregunta: <b className="text-white">{v.time} s</b></label>
        <input type="range" min={10} max={120} step={5} value={v.time} onChange={(e) => set('time', Number(e.target.value))} className="w-full accent-fuchsia-400" />
      </div>
      <div>
        <label className="etiqueta">Tiempo mínimo de retroalimentación: <b className="text-white">{v.feedback} s</b></label>
        <input type="range" min={3} max={20} value={v.feedback} onChange={(e) => set('feedback', Number(e.target.value))} className="w-full accent-fuchsia-400" />
      </div>
      <div>
        <label className="etiqueta">Modo de avance</label>
        <div className="flex gap-2">
          <button className={`btn-chico flex-1 min-h-12 ${v.auto ? 'bg-violet-600' : ''}`} onClick={() => set('auto', true)}>Automático</button>
          <button className={`btn-chico flex-1 min-h-12 ${!v.auto ? 'bg-violet-600' : ''}`} onClick={() => set('auto', false)}>Manual</button>
        </div>
        <p className="text-xs text-white/60 mt-1">{v.auto ? 'Pasa sola cuando todos contestan o se acaba el tiempo.' : 'Tú presionas “Siguiente”.'}</p>
      </div>
      <div className="space-y-2">
        <Interruptor on={v.shuffle} set={(x) => set('shuffle', x)} texto="Mezclar el orden de las opciones" />
        <Interruptor on={v.chain} set={(x) => set('chain', x)} texto="Ronda final en cadena (J&J 1982)" />
        <Interruptor on={v.instant_feedback} set={(x) => set('instant_feedback', x)} texto="Retroalimentación al instante (da pistas)" />
      </div>
      {equipos && !enJuego && (
        <>
          <div>
            <label className="etiqueta">¿Cómo se forman los equipos?</label>
            <select className="campo" value={v.team_formation} onChange={(e) => set('team_formation', e.target.value)}>
              <option value="ambos">Capitanes crean equipos + azar para los que falten</option>
              <option value="capitan">Solo capitanes (código de 4 letras)</option>
              <option value="azar">Solo el profesor al azar</option>
            </select>
          </div>
          <div>
            <label className="etiqueta">Máximo de integrantes: <b className="text-white">{v.team_max}</b></label>
            <input type="range" min={2} max={10} value={v.team_max} onChange={(e) => set('team_max', Number(e.target.value))} className="w-full accent-fuchsia-400" />
          </div>
        </>
      )}
    </div>
  )
}

function Interruptor({ on, set, texto }: { on: boolean; set: (v: boolean) => void; texto: string }) {
  return (
    <button className="flex items-center gap-3 text-left w-full" onClick={() => set(!on)} role="switch" aria-checked={on}>
      <span className={`w-12 h-7 rounded-full p-1 transition ${on ? 'bg-emerald-500' : 'bg-white/25'}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition ${on ? 'translate-x-5' : ''}`} />
      </span>
      <span className="font-semibold">{texto}</span>
    </button>
  )
}

function NuevaPartida({ prof, clase, sets, onPartida }: { prof: Profesor; clase: any; sets: any[]; onPartida: (p: PartidaHost) => void }) {
  const [modo, setModo] = useState<'individual' | 'equipos'>('individual')
  const [ajustes, setAjustes] = useState<any>(AJUSTES_DEF)
  const [setId, setSetId] = useState<string>(sets[0]?.id ?? 'direccion-reyes-ponce')
  const [error, setError] = useState('')
  const crear = async () => {
    setError('')
    try {
      audio.activar()
      const r = await rpc('create_game', { p_token: prof.token, p_class: clase.id, p_set: setId, p_mode: modo, p_settings: ajustes })
      onPartida(r)
    } catch (e) { setError((e as Error).message) }
  }
  return (
    <div className="space-y-5">
      <div className="flex gap-2 max-w-md">
        <button className={`btn flex-1 ${modo === 'individual' ? 'bg-fuchsia-600' : 'bg-white/10'}`} onClick={() => setModo('individual')}>🙋 Individual</button>
        <button className={`btn flex-1 ${modo === 'equipos' ? 'bg-fuchsia-600' : 'bg-white/10'}`} onClick={() => setModo('equipos')}>👥 Equipos</button>
      </div>
      {modo === 'equipos' && <p className="text-sm text-amber-200">Las partidas por equipos solo cuentan para esa partida (no suman al CEO de la Semana, del Mes, ni a la liga), pero sí entran al reporte de temas.</p>}
      {sets.length > 1 && (
        <div className="max-w-md">
          <label className="etiqueta">Juego de preguntas</label>
          <select className="campo" value={setId} onChange={(e) => setSetId(e.target.value)}>
            {sets.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.n} preguntas)</option>)}
          </select>
        </div>
      )}
      {!sets.length && <p className="text-rose-300 font-bold">No hay preguntas cargadas. Corre el seed (ver README).</p>}
      <CamposAjustes v={ajustes} set={(k, x) => setAjustes({ ...ajustes, [k]: x })} equipos={modo === 'equipos'} />
      <button className="btn-primario text-2xl min-h-16 px-10" disabled={!sets.length} onClick={crear}>🚀 Crear partida</button>
      {error && <p className="text-rose-300 font-bold">{error}</p>}
    </div>
  )
}

function Alumnos({ prof, clase, onCambio }: { prof: Profesor; clase: any; onCambio: () => void }) {
  const [lista, setLista] = useState<any[]>([])
  const [edit, setEdit] = useState<any>(null)
  const [unir, setUnir] = useState<string[]>([])
  const [error, setError] = useState('')
  const cargar = async () => { try { setLista(await rpc('class_students', { p_token: prof.token, p_class: clase.id })) } catch (e) { setError((e as Error).message) } }
  useEffect(() => { cargar() }, [clase.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const hacer = async (f: () => Promise<unknown>) => { setError(''); try { await f(); await cargar(); onCambio() } catch (e) { setError((e as Error).message) } }
  const marcados = lista.filter((a) => unir.includes(a.id))
  return (
    <div className="space-y-3">
      <p className="text-sm text-violet-200">Los alumnos se registran solos desde su celular con nombre real y número de lista. Aquí puedes corregir, unir duplicados o borrar.</p>
      {unir.length === 2 && (
        <div className="tarjeta p-3 flex flex-wrap items-center gap-2">
          <span>Unir duplicados: se queda</span>
          {marcados.map((a, i) => (
            <button key={a.id} className="btn-chico" onClick={() => {
              if (confirm(`Se quedará "${a.full_name}" (#${a.list_number}) y se le sumarán los puntos de "${marcados[1 - i].full_name}", que se borrará. ¿Continuar?`))
                hacer(() => rpc('merge_students', { p_token: prof.token, p_keep: a.id, p_remove: marcados[1 - i].id })).then(() => setUnir([]))
            }}>{a.full_name} #{a.list_number}</button>
          ))}
          <button className="btn-chico" onClick={() => setUnir([])}>Cancelar</button>
        </div>
      )}
      {error && <p className="text-rose-300 font-bold">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-violet-200 text-sm"><tr><th className="p-2">Unir</th><th className="p-2">Alumno</th><th className="p-2">Núm.</th><th className="p-2">Partidas</th><th className="p-2"></th></tr></thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.id} className="border-t border-white/10">
                <td className="p-2"><input type="checkbox" className="w-5 h-5 accent-fuchsia-500" checked={unir.includes(a.id)}
                  onChange={(e) => setUnir(e.target.checked ? [...unir, a.id].slice(-2) : unir.filter((x) => x !== a.id))} /></td>
                <td className="p-2"><span className="flex items-center gap-2"><Avatar id={a.avatar} size={36} />{a.full_name}</span></td>
                <td className="p-2 font-mono">{a.list_number}</td>
                <td className="p-2">{a.games}</td>
                <td className="p-2 whitespace-nowrap text-right">
                  <button className="btn-chico" onClick={() => setEdit({ ...a })}>✏️ Editar</button>{' '}
                  <button className="btn-chico" onClick={() => { if (confirm(`¿Borrar a ${a.full_name}? Se pierden sus puntos acumulados.`)) hacer(() => rpc('delete_student', { p_token: prof.token, p_student: a.id })) }}>🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!lista.length && <p className="text-white/60 p-2">Aún no hay alumnos registrados.</p>}
      </div>
      <Modal abierto={!!edit} onCerrar={() => setEdit(null)} titulo="Editar alumno" ancho="max-w-lg">
        {edit && (
          <div className="space-y-3">
            <label className="etiqueta">Nombre y primer apellido</label>
            <input className="campo" value={edit.full_name} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} />
            <label className="etiqueta">Número de lista o de cuenta</label>
            <input className="campo" value={edit.list_number} onChange={(e) => setEdit({ ...edit, list_number: e.target.value })} />
            <div className="grid grid-cols-8 gap-1">
              {AVATARES.map((av) => (
                <button key={av.id} onClick={() => setEdit({ ...edit, avatar: av.id })} className={`rounded-full p-0.5 ${edit.avatar === av.id ? 'ring-4 ring-fuchsia-400' : ''}`}><Avatar id={av.id} size={40} /></button>
              ))}
            </div>
            <button className="btn-primario w-full" onClick={() => hacer(() => rpc('update_student', { p_token: prof.token, p_student: edit.id, p_name: edit.full_name, p_list: edit.list_number, p_avatar: edit.avatar })).then(() => setEdit(null))}>Guardar</button>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function exportarRanking(r: any, periodo: string) {
  descargarCSV(`ranking-${periodo}-${r.class.code}-${r.d1}`, r.rows.map((x: any) => ({
    lugar: x.pos, nombre: x.name, numero_lista: x.list_number, puntos: x.points, aciertos: x.correct,
    preguntas: x.questions, tiempo_promedio_s: x.avg_time ?? '', partidas: x.games,
  })))
}

function RankingsProfesor({ prof, clase }: { prof: Profesor; clase: any }) {
  const [anuncio, setAnuncio] = useState<any>(null)
  const [msg, setMsg] = useState('')
  const exportar = async (periodo: 'week' | 'month') => {
    const r = await rpc('get_ranking', { p_code: clase.code, p_period: periodo })
    if (!r.rows.length) return setMsg('Todavía no hay partidas en ese periodo.')
    exportarRanking(r, periodo === 'week' ? 'semana' : 'mes')
  }
  const anunciar = async () => {
    audio.activar()
    setAnuncio(await anuncioSemana(clase.code))
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Link className="btn-sec" to={`/ranking?c=${clase.code}`}>🏆 Abrir ranking para proyectar</Link>
        <button className="btn-sec" onClick={anunciar}>👑 Anunciar CEO de la Semana</button>
        <button className="btn-sec" onClick={() => exportar('week')}>⬇️ CSV ranking semanal</button>
        <button className="btn-sec" onClick={() => exportar('month')}>⬇️ CSV ranking mensual</button>
        <Link className="btn-sec" to={`/reporte?clase=${clase.id}`}>📊 Reporte de temas más fallados</Link>
      </div>
      <div className="tarjeta p-4">
        <h3 className="font-black text-lg">Nuevo semestre</h3>
        <p className="text-sm text-violet-200 mb-3">Reinicia los rankings de esta clase. Los CEO ya ganados se quedan en el Salón de la fama.</p>
        <button className="btn-peligro" onClick={async () => {
          if (!confirm(`¿Reiniciar los rankings de ${clase.name}? Esta acción no se puede deshacer.`)) return
          await rpc('reset_rankings', { p_token: prof.token, p_class: clase.id }); setMsg('Rankings reiniciados.')
        }}>♻️ Reiniciar rankings</button>
      </div>
      {msg && <p className="font-bold text-amber-200">{msg}</p>}
      {anuncio && <Anuncio {...anuncio} onCerrar={() => setAnuncio(null)} />}
      {anuncio === false && null}
    </div>
  )
}

/** Datos para la animación del CEO de la Semana (en curso, o la semana pasada si aún no hay partidas). */
export async function anuncioSemana(code: string) {
  const r = await rpc('get_ranking', { p_code: code, p_period: 'week' })
  if (r.rows.length) {
    const x = r.rows[0]
    return { titulo: 'CEO de la Semana (hasta hoy)', nombre: x.name, avatar: x.avatar, detalle: `${pts(x.points)} puntos · ${rango(r.d1, r.d2)}` }
  }
  const h = await rpc('get_hall_of_fame', { p_code: code })
  const w = h.weeks[0]
  if (w) return { titulo: 'CEO de la Semana', nombre: w.name, avatar: w.avatar, detalle: `${pts(w.points)} puntos · ${rango(w.period_start, w.period_end)}` }
  return { titulo: 'CEO de la Semana', nombre: 'Aún no hay ganador', detalle: 'Jueguen una partida individual para empezar la semana' }
}

function Liga({ prof, temporadas, onCambio, codigo }: { prof: Profesor; temporadas: any[]; onCambio: () => void; codigo: string }) {
  const [nombre, setNombre] = useState('')
  const [ini, setIni] = useState('')
  const [fin, setFin] = useState('')
  const [ceremonia, setCeremonia] = useState<any>(null)
  const [error, setError] = useState('')
  const crear = async () => {
    setError('')
    try { await rpc('create_season', { p_token: prof.token, p_name: nombre, p_starts: ini, p_ends: fin }); setNombre(''); onCambio() } catch (e) { setError((e as Error).message) }
  }
  const cerrar = async (s: any) => {
    if (!confirm(`¿Cerrar la temporada "${s.name}" y mostrar la ceremonia final?`)) return
    audio.activar()
    const r = await rpc('close_season', { p_token: prof.token, p_season: s.id })
    setCeremonia({ ...r, nombre: s.name }); onCambio()
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-violet-200">Una temporada suma los puntos de las partidas individuales de todas tus clases entre dos fechas. <Link className="underline" to={`/ranking?c=${codigo}&tab=liga`}>Ver tabla de la liga</Link></p>
      <div className="grid md:grid-cols-4 gap-2 items-end">
        <div className="md:col-span-2"><label className="etiqueta">Nombre</label><input className="campo" placeholder="Liga 2027-2" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
        <div><label className="etiqueta">Inicio</label><input type="date" className="campo" value={ini} onChange={(e) => setIni(e.target.value)} /></div>
        <div><label className="etiqueta">Fin</label><input type="date" className="campo" value={fin} onChange={(e) => setFin(e.target.value)} /></div>
      </div>
      <button className="btn-sec" disabled={!nombre || !ini || !fin} onClick={crear}>＋ Crear temporada</button>
      {error && <p className="text-rose-300 font-bold">{error}</p>}
      <ul className="space-y-2">
        {temporadas.map((s) => (
          <li key={s.id} className="tarjeta p-3 flex flex-wrap items-center gap-3">
            <b>{s.name}</b><span className="text-violet-200">{rango(s.starts_on, s.ends_on)}</span>
            {s.closed_at ? <span className="ml-auto">🏁 Cerrada · Campeón: {s.result?.champion?.name ?? '—'}</span>
              : <button className="btn-chico ml-auto" onClick={() => cerrar(s)}>🏁 Cerrar temporada y ceremonia</button>}
          </li>
        ))}
      </ul>
      {ceremonia && <Ceremonia datos={ceremonia} onCerrar={() => setCeremonia(null)} />}
    </div>
  )
}

function Ceremonia({ datos, onCerrar }: { datos: any; onCerrar: () => void }) {
  const [paso, setPaso] = useState(0)
  if (paso === 0 && datos.champion) {
    return <Anuncio titulo={`Campeón de la ${datos.nombre}`} nombre={datos.champion.name} avatar={datos.champion.avatar}
      detalle={`${pts(datos.champion.points)} puntos · ${datos.champion.class}`} onCerrar={() => setPaso(1)} />
  }
  return (
    <Modal abierto onCerrar={onCerrar} titulo={`Ceremonia final · ${datos.nombre}`}>
      <div className="space-y-4 text-lg">
        {datos.group && <p>🏫 Grupo campeón: <b>{datos.group.name}</b> ({pts(datos.group.avg_points)} pts promedio por alumno)</p>}
        {datos.top && <ol className="list-decimal pl-6">{datos.top.map((t: any) => <li key={t.student_id}>{t.name} — {pts(t.points)} pts ({t.class})</li>)}</ol>}
        {datos.badges?.length > 0 && <p>Insignias más ganadas: {datos.badges.map((b: any) => `${INSIGNIAS[b.kind]?.emoji} ${INSIGNIAS[b.kind]?.nombre} (${b.n})`).join(' · ')}</p>}
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------------
//  Control de la partida en vivo
// ---------------------------------------------------------------------
function ControlPartida({ partida, onSalir }: { partida: PartidaHost; onSalir: () => void }) {
  const G = partida.game_id, H = partida.host_token
  const { estado: s, error, refrescar } = useEstadoPartida<any>(G, () => rpc('host_state', { p_game: G, p_host: H }), 1000)
  const [anuncio, setAnuncio] = useState<any>(null)
  const [verAjustes, setVerAjustes] = useState(false)
  const [errAccion, setErrAccion] = useState('')
  useTick(200)

  const accion = async (fn: string, args: Record<string, unknown> = {}) => {
    setErrAccion('')
    try { await rpc(fn, { p_game: G, p_host: H, ...args }); await refrescar() } catch (e) { setErrAccion((e as Error).message) }
  }

  // Anuncio automático del CEO de la Semana anterior en la primera partida de la semana
  useEffect(() => {
    const a = partida.announce_week
    if (a) setAnuncio({ titulo: 'CEO de la Semana pasada', nombre: a.name, avatar: a.avatar, detalle: `${pts(a.points)} puntos · ${rango(a.period_start, a.period_end)}` })
  }, [partida.announce_week])

  const g = s?.game
  const status: string | undefined = g?.status
  const rem = g && status === 'question' ? restante(g) : 0

  // Cierre automático: se acaba el tiempo o todos contestaron
  const cerrando = useRef(-1)
  useEffect(() => {
    if (!g || status !== 'question' || g.paused_at) return
    if ((rem <= 0 || (s.active > 0 && s.answered >= s.active)) && cerrando.current !== g.q_pos) {
      cerrando.current = g.q_pos
      if (rem <= 0) audio.tiempoFuera()
      accion('host_close_question')
    }
  })

  // Avance automático (modo "Automático")
  const entroPodio = useRef<number>(0)
  const avanzando = useRef('')
  useEffect(() => {
    if (status === 'leaderboard') entroPodio.current = Date.now()
  }, [status, g?.q_pos])
  useEffect(() => {
    if (!g || !g.settings?.auto) return
    const clave = `${status}-${g.q_pos}`
    if (avanzando.current === clave) return
    if (status === 'reveal' && g.revealed_at) {
      const seg = (ahoraServidor() - Date.parse(g.revealed_at)) / 1000
      if (seg >= Math.max(Number(g.settings.feedback), 10)) { avanzando.current = clave; accion('host_show_leaderboard') }
    } else if (status === 'leaderboard' && entroPodio.current && Date.now() - entroPodio.current > 7000) {
      avanzando.current = clave; accion('host_next')
    }
  })

  // Música y efectos
  const ultimoSeg = useRef(99)
  useEffect(() => {
    if (!status) return
    if (status === 'lobby') audio.musica('sala')
    else if (status === 'question') audio.musica('pregunta')
    else if (status === 'reveal') { audio.musica('apagado'); audio.revelar() }
    else if (status === 'leaderboard') { audio.musica('sala'); audio.podio() }
    else if (status === 'final') { audio.musica('apagado'); audio.ceo(); setTimeout(() => confeti(true), 2600) }
  }, [status, g?.q_pos])
  useEffect(() => {
    if (status !== 'question' || g?.paused_at) { audio.urgencia(false); return }
    const seg = Math.ceil(rem)
    audio.urgencia(rem <= 5 && rem > 0)
    if (seg !== ultimoSeg.current) {
      ultimoSeg.current = seg
      if (seg <= 5 && seg > 0) audio.tic()
    }
  })

  if (!s) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-xl">{error ? `⚠️ ${error}` : 'Cargando partida…'}</p>
        {error && <button className="btn-sec" onClick={onSalir}>Volver al panel</button>}
      </main>
    )
  }

  const q: PreguntaVista | null = s.question
  const esEquipos = g.mode === 'equipos'
  const enCadena = q?.cadena

  return (
    <main className="min-h-screen p-3 md:p-6 flex flex-col gap-4" onClick={() => audio.activar()}>
      <header className="flex flex-wrap items-center gap-3 justify-between no-print">
        <Encabezado chico />
        <div className="flex flex-wrap items-center gap-2">
          {status !== 'lobby' && status !== 'final' && <span className="rounded-full bg-white/15 px-3 py-1 font-bold">PIN {g.pin}</span>}
          <ControlAudio />
          {status !== 'final' && <button className="btn-chico" onClick={() => setVerAjustes(true)}>⚙️ Configuración</button>}
          <button className="btn-chico" onClick={() => { if (status === 'final' || confirm('¿Salir del control? La partida sigue guardada; podrás volver desde este navegador.')) onSalir() }}>
            {status === 'final' ? '🏠 Panel' : 'Salir'}
          </button>
        </div>
      </header>
      {(errAccion || error) && <p className="text-amber-200 font-bold text-center">{errAccion || error}</p>}

      {status === 'lobby' && <SalaEspera s={s} partida={partida} accion={accion} onAnunciar={async () => setAnuncio(await anuncioSemana(g.class.code))} />}

      {(status === 'question' || status === 'reveal') && q && (
        <section className="flex-1 grid gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-violet-700 px-4 py-1 font-black text-lg">Pregunta {g.q_pos + 1} de {g.total}</span>
            <span className="rounded-full bg-white/15 px-4 py-1 font-bold">{q.tema}</span>
            {enCadena && <LineaTiempo s={s} />}
          </div>
          {enCadena?.paso === 1 && status === 'question' && enCadena.aviso && <p className="text-amber-200 font-semibold">🕯️ {enCadena.aviso}</p>}
          <div className="grid lg:grid-cols-[2fr_3fr] gap-5 items-start">
            <ImagenPregunta imagen={q.imagen} />
            <div className="space-y-3">
              <h2 className="text-lg md:text-2xl font-black text-fuchsia-200">{enCadena ? enCadena.decision : q.empresa}</h2>
              <p className="text-lg md:text-2xl leading-snug">{q.caso}</p>
              <p className="text-2xl md:text-4xl font-black leading-tight">{q.pregunta}</p>
            </div>
          </div>

          {status === 'question' && (
            <>
              <div className="grid md:grid-cols-2 gap-3">
                {q.order.map((l, i) => (
                  <div key={l} className={`${FIGURAS[i].clase} rounded-2xl p-4 flex items-center gap-4 text-lg md:text-2xl font-bold shadow-lg animate-entrar`} style={{ animationDelay: `${i * 0.12}s` }}>
                    <Figura i={i} size={40} /><span>{q.opciones[l]}</span>
                  </div>
                ))}
              </div>
              <div className="grid md:grid-cols-[1fr_auto] gap-4 items-center">
                <BarraTiempo restante={rem} total={Number(g.q_duration)} grande />
                <div className="text-center text-3xl md:text-4xl font-black tabular-nums">Respondieron {s.answered}/{s.active}</div>
              </div>
              {g.paused_at && <div className="text-center text-4xl font-black animate-latir">⏸️ En pausa</div>}
              <div className="flex flex-wrap gap-2 justify-center no-print">
                {g.paused_at ? <button className="btn-sec" onClick={() => accion('host_resume')}>▶️ Reanudar</button>
                  : <button className="btn-sec" onClick={() => accion('host_pause')}>⏸️ Pausar</button>}
                <button className="btn-sec" onClick={() => accion('host_add_time', { p_seconds: 10 })}>⏱️ +10 s</button>
                <button className="btn-sec" onClick={() => accion('host_close_question')}>⏭️ Cerrar ya y revelar</button>
                <button className="btn-sec" onClick={() => { if (confirm('¿Saltar esta pregunta? No contará para nadie.')) accion('host_skip') }}>🚫 Saltar pregunta</button>
                <button className="btn-peligro" onClick={() => { if (confirm('¿Terminar la partida ahora?')) accion('host_end') }}>🏁 Terminar partida</button>
              </div>
            </>
          )}

          {status === 'reveal' && s.reveal && <Revelacion s={s} q={q} accion={accion} />}
        </section>
      )}

      {status === 'leaderboard' && (
        <section className="flex-1 flex flex-col gap-6 justify-center">
          {esEquipos
            ? <TopCinco titulo="🏆 Top 5 de equipos" filas={s.teams.map((t: any) => ({ ...t, extra: t.perfect ? '¡Equipo perfecto! +20 %' : undefined }))} />
            : <TopCinco titulo="🏆 Top 5" filas={s.players.map((p: any) => ({ ...p, extra: p.streak >= 2 ? `🔥 racha de ${p.streak}` : undefined }))} />}
          <div className="flex justify-center gap-3 no-print">
            <button className="btn-primario text-2xl px-10" onClick={() => accion('host_next')}>
              {g.q_pos + 1 >= g.total ? '🏁 Ver resultados finales' : 'Siguiente pregunta ➜'}
            </button>
            <button className="btn-peligro" onClick={() => { if (confirm('¿Terminar la partida ahora?')) accion('host_end') }}>Terminar</button>
          </div>
          {g.settings?.auto && <p className="text-center text-white/60">Modo automático: la siguiente pregunta empieza sola.</p>}
        </section>
      )}

      {status === 'final' && <Final s={s} partida={partida} onAnunciar={async () => setAnuncio(await anuncioSemana(g.class.code))} onNueva={onSalir} />}

      <Modal abierto={verAjustes} onCerrar={() => setVerAjustes(false)} titulo="Configuración (aplica a las siguientes preguntas)">
        <AjustesEnVivo s={s} accion={accion} />
      </Modal>
      {anuncio && <Anuncio {...anuncio} onCerrar={() => setAnuncio(null)} />}
    </main>
  )
}

function AjustesEnVivo({ s, accion }: { s: any; accion: (fn: string, a?: Record<string, unknown>) => Promise<void> }) {
  const [v, setV] = useState<any>({ ...AJUSTES_DEF, ...s.game.settings })
  const t = useRef<number | undefined>(undefined)
  const set = (k: string, x: unknown) => {
    const nuevo = { ...v, [k]: x }
    setV(nuevo)
    clearTimeout(t.current)
    t.current = window.setTimeout(() => accion('host_update_settings', { p_settings: { [k]: x } }), 300)
  }
  return <CamposAjustes v={v} set={set} equipos={s.game.mode === 'equipos'} enJuego={s.game.status !== 'lobby'} />
}

function LineaTiempo({ s }: { s: any }) {
  const pos: number[] = s.game.chain_positions
  return (
    <div className="flex items-center gap-2 ml-auto">
      <span className="font-black text-amber-300">Ronda final · J&J 1982</span>
      {pos.map((p, i) => {
        const hecho = p < s.game.q_pos || (p === s.game.q_pos && s.game.status !== 'question')
        const actual = p === s.game.q_pos
        return (
          <span key={p} className="flex items-center gap-2">
            {i > 0 && <span className={`w-8 h-1 rounded ${hecho || actual ? 'bg-amber-300' : 'bg-white/20'}`} />}
            <span className={`rounded-full px-3 py-1 text-sm font-black ${actual ? 'bg-amber-400 text-amber-950 animate-latir' : hecho ? 'bg-amber-300/70 text-amber-950' : 'bg-white/15'}`}>
              {hecho ? '✓ ' : ''}Decisión {i + 1}
            </span>
          </span>
        )
      })}
    </div>
  )
}

function SalaEspera({ s, partida, accion, onAnunciar }: { s: any; partida: PartidaHost; accion: (fn: string, a?: Record<string, unknown>) => Promise<void>; onAnunciar: () => void }) {
  const [qr, setQr] = useState('')
  const enlace = enlaceJuego(partida.pin)
  useEffect(() => { QRCode.toDataURL(enlace, { width: 480, margin: 1 }).then(setQr) }, [enlace])
  const n = s.players.length
  const prev = useRef(n)
  useEffect(() => { if (n > prev.current) audio.entra(); prev.current = n }, [n])
  const esEquipos = s.game.mode === 'equipos'
  const [tam, setTam] = useState(4)
  const sinEquipo = s.players.filter((p: any) => !p.team_id)

  return (
    <section className="grid lg:grid-cols-[minmax(0,420px)_1fr] gap-6">
      <div className="tarjeta p-6 text-center space-y-3">
        <p className="text-lg font-bold text-violet-200">Entra a <span className="text-white">{enlace.replace(/^https?:\/\//, '').split('#')[0]}</span> → “Soy alumno”</p>
        <p className="text-sm font-bold text-violet-200">PIN del juego</p>
        <p className="text-7xl md:text-8xl font-black tracking-widest tabular-nums">{partida.pin}</p>
        {qr && <img src={qr} alt="Código QR para entrar" className="mx-auto rounded-2xl bg-white p-2 w-64 h-64 md:w-72 md:h-72" />}
        <button className="btn-chico" onClick={() => navigator.clipboard?.writeText(enlace)}>📋 Copiar link</button>
        <p className="text-sm text-violet-200">Clase: <b className="text-white">{s.game.class.name}</b> · {esEquipos ? '👥 Equipos' : '🙋 Individual'}</p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-3xl font-black">👥 {n} {n === 1 ? 'jugador' : 'jugadores'}</h2>
          <div className="ml-auto flex flex-wrap gap-2">
            <button className="btn-sec" onClick={onAnunciar}>👑 Anunciar CEO de la Semana</button>
            <button className="btn-primario text-2xl px-10" disabled={!n} onClick={() => { audio.activar(); accion('host_start') }}>▶️ Empezar</button>
          </div>
        </div>

        {esEquipos && (
          <div className="tarjeta p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <b>Equipos ({s.teams.length})</b>
              <span className="text-sm text-violet-200">· {s.game.settings.team_formation === 'azar' ? 'Los arma el profesor' : s.game.settings.team_formation === 'capitan' ? 'Los crean capitanes' : 'Capitanes + azar'} · máx. {s.game.settings.team_max}</span>
              <span className="ml-auto flex items-center gap-2">
                {s.game.settings.team_formation !== 'capitan' && <>
                  <label className="text-sm">Tamaño</label>
                  <input type="number" min={2} max={10} value={tam} onChange={(e) => setTam(Number(e.target.value))} className="w-16 rounded-xl text-slate-900 px-2 min-h-10 font-bold" />
                  <button className="btn-chico" onClick={() => accion('host_random_teams', { p_size: tam })}>🎲 Armar equipos al azar {s.game.settings.team_formation === 'ambos' ? `(${sinEquipo.length} sin equipo)` : ''}</button>
                </>}
                <button className="btn-chico" onClick={() => accion('host_lock_teams', { p_locked: !s.game.teams_locked })}>{s.game.teams_locked ? '🔓 Abrir equipos' : '🔒 Cerrar equipos'}</button>
              </span>
            </div>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
              {s.teams.map((t: any) => {
                const miembros = s.players.filter((p: any) => p.team_id === t.id)
                return (
                  <div key={t.id} className="rounded-2xl p-3 border-2" style={{ borderColor: t.color, background: `${t.color}22` }}>
                    <div className="font-black flex items-center gap-2"><span className="w-4 h-4 rounded-full" style={{ background: t.color }} />{t.name} <span className="ml-auto font-mono text-sm">{t.code}</span></div>
                    <ul className="text-sm mt-1 space-y-1">
                      {miembros.map((p: any) => (
                        <li key={p.id} className="flex items-center gap-2"><Avatar id={p.avatar} size={24} />{p.name}
                          <MoverJugador s={s} p={p} accion={accion} /></li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
            {sinEquipo.length > 0 && (
              <div className="text-sm"><b>Sin equipo:</b> {sinEquipo.map((p: any) => (
                <span key={p.id} className="inline-flex items-center gap-1 mr-3">{p.name}<MoverJugador s={s} p={p} accion={accion} /></span>
              ))}</div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {s.players.map((p: any) => (
            <div key={p.id} className="tarjeta p-2 pr-3 flex items-center gap-2 animate-entrar">
              <Avatar id={p.avatar} size={44} />
              <span className="font-bold leading-tight flex-1 min-w-0 truncate" title={p.name}>{p.name}</span>
              <button className="text-white/50 hover:text-rose-300 text-xl px-1" title="Expulsar"
                onClick={() => { if (confirm(`¿Expulsar a ${p.name}?`)) accion('host_kick', { p_player: p.id }) }}>✕</button>
            </div>
          ))}
        </div>
        {!n && <p className="text-center text-xl text-violet-200 animate-latir">Esperando a los alumnos…</p>}
      </div>
    </section>
  )
}

function MoverJugador({ s, p, accion }: { s: any; p: any; accion: (fn: string, a?: Record<string, unknown>) => Promise<void> }) {
  return (
    <select className="ml-auto rounded-lg text-slate-900 text-xs px-1 py-1" value={p.team_id ?? ''} aria-label={`Mover a ${p.name}`}
      onChange={(e) => accion('host_move_player', { p_player: p.id, p_team: e.target.value || null })}>
      <option value="">— sin equipo —</option>
      {s.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  )
}

function Revelacion({ s, q, accion }: { s: any; q: PreguntaVista; accion: (fn: string, a?: Record<string, unknown>) => Promise<void> }) {
  const r = s.reveal
  const g = s.game
  const max = Math.max(1, ...q.order.map((l) => r.counts?.[l] ?? 0))
  const listoEn = Math.max(0, Number(g.settings.feedback) - (ahoraServidor() - Date.parse(g.revealed_at)) / 1000)
  const perfectos = g.mode === 'equipos' ? s.teams.filter((t: any) => t.perfect) : []
  useEffect(() => { if (perfectos.length) confeti() }, [perfectos.length])
  return (
    <div className="grid xl:grid-cols-[1fr_1.2fr] gap-5">
      <div className="tarjeta p-4">
        <div className="flex items-end justify-around gap-3 h-56">
          {q.order.map((l, i) => {
            const n = r.counts?.[l] ?? 0
            const ok = l === r.correcta
            return (
              <div key={l} className="flex-1 flex flex-col items-center justify-end h-full">
                <span className="font-black text-2xl">{n}</span>
                <div className={`w-full rounded-t-xl ${FIGURAS[i].clase} origin-bottom animate-subir ${ok ? '' : 'opacity-40'}`} style={{ height: `${(n / max) * 75 + 4}%` }} />
                <div className={`mt-2 flex items-center gap-1 ${ok ? 'text-emerald-300 font-black' : ''}`}><Figura i={i} size={22} />{ok && '✓'}</div>
              </div>
            )
          })}
        </div>
        <p className="text-center mt-3 text-lg"><b>{r.correct_n}</b> de {r.players_n} acertaron ({r.players_n ? Math.round((100 * r.correct_n) / r.players_n) : 0} %)</p>
        {perfectos.length > 0 && (
          <div className="mt-3 text-center text-2xl font-black text-emerald-300 animate-latir">🤝 ¡Equipo perfecto! {perfectos.map((t: any) => t.name).join(', ')}</div>
        )}
      </div>
      <div className="space-y-3 text-base md:text-lg">
        {q.order.map((l, i) => l === r.correcta && (
          <div key={l} className={`${FIGURAS[i].clase} rounded-2xl p-4 flex gap-3 items-start ring-4 ring-white`}>
            <Figura i={i} size={32} />
            <div><div className="font-black text-xl">✅ {q.opciones[l]}</div><div className="mt-1">{r.siAcierta}</div></div>
          </div>
        ))}
        <div className="tarjeta p-4 space-y-2">
          {q.order.map((l, i) => l !== r.correcta && (
            <p key={l} className="flex gap-2 items-start"><span className={`${FIGURAS[i].clase} rounded-lg p-1`}><Figura i={i} size={16} /></span>
              <span><b>Si eligió “{q.opciones[l]}”:</b> {r.siFalla?.[l]}</span></p>
          ))}
        </div>
        <div className="tarjeta p-4 border-amber-300/50">
          <b className="text-amber-200">🏢 Lo que le pasó a la empresa:</b> {r.datoReal}
          <p className="text-sm text-white/60 mt-2">Fuentes: {r.fuentes?.join(' · ')}</p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button className="btn-primario" disabled={listoEn > 0} onClick={() => accion('host_show_leaderboard')}>
            {listoEn > 0 ? `Ver podio en ${Math.ceil(listoEn)} s` : '🏆 Ver podio'}
          </button>
          <button className="btn-sec" disabled={listoEn > 0} onClick={() => accion('host_next')}>Siguiente ➜</button>
          <button className="btn-peligro" onClick={() => { if (confirm('¿Terminar la partida ahora?')) accion('host_end') }}>Terminar</button>
        </div>
      </div>
    </div>
  )
}

function Final({ s, partida, onAnunciar, onNueva }: { s: any; partida: PartidaHost; onAnunciar: () => void; onNueva: () => void }) {
  const [reporte, setReporte] = useState<FilaReporte[] | null>(null)
  const [semana, setSemana] = useState<any>(null)
  const g = s.game
  const esEquipos = g.mode === 'equipos'
  useEffect(() => {
    if (!esEquipos) rpc('get_ranking', { p_code: g.class.code, p_period: 'week' }).then(setSemana).catch(() => {})
  }, [esEquipos, g.class.code])
  const mvps = useMemo(() => s.teams.map((t: any) => ({ t, mvp: s.players.filter((p: any) => p.team_id === t.id).sort((a: any, b: any) => b.score - a.score)[0] })), [s])
  const csv = () => descargarCSV(`resultados-${g.class.code}-${partida.pin}`, s.players.map((p: any) => ({
    lugar: p.rank, nombre: p.name, puntos: p.score, aciertos: p.correct, preguntas: g.closed_count, racha_maxima: p.max_streak,
    tiempo_promedio_s: p.avg_time ?? '', equipo: s.teams.find((t: any) => t.id === p.team_id)?.name ?? '',
    insignias: p.badges.map((b: string) => INSIGNIAS[b]?.nombre).join(' / '),
  })))
  const conInsignias = s.players.filter((p: any) => p.badges.length)
  return (
    <section className="space-y-8 pb-10">
      {esEquipos ? (
        <>
          <Podio tituloPrimero="Consejo Directivo del Día" filas={s.teams.slice(0, 3).map((t: any) => ({ id: t.id, name: t.name, color: t.color, score: t.score, extra: `${s.players.filter((p: any) => p.team_id === t.id).length} integrantes` }))} />
          <div className="tarjeta p-4 max-w-3xl mx-auto">
            <h3 className="text-xl font-black mb-2">⭐ MVP de cada equipo</h3>
            <ul className="grid sm:grid-cols-2 gap-2">
              {mvps.map(({ t, mvp }: any) => mvp && (
                <li key={t.id} className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: t.color }} /><b>{t.name}:</b>
                  <Avatar id={mvp.avatar} size={28} />{mvp.name} ({pts(mvp.score)})</li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <Podio tituloPrimero="CEO del Día" filas={s.players.slice(0, 3).map((p: any) => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, extra: `${p.correct}/${g.closed_count} aciertos` }))} />
      )}

      {conInsignias.length > 0 && (
        <div className="tarjeta p-4 max-w-3xl mx-auto">
          <h3 className="text-xl font-black mb-2">Insignias de hoy</h3>
          <ul className="space-y-1">
            {Object.keys(INSIGNIAS).map((k) => {
              const quienes = conInsignias.filter((p: any) => p.badges.includes(k))
              return quienes.length ? <li key={k}>{INSIGNIAS[k].emoji} <b>{INSIGNIAS[k].nombre}:</b> {quienes.map((p: any) => p.name).join(', ')}</li> : null
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3 no-print">
        <button className="btn-sec" onClick={csv}>⬇️ Resultados en CSV</button>
        <button className="btn-sec" onClick={async () => setReporte((await rpc('game_report', { p_game: partida.game_id, p_host: partida.host_token })).questions)}>📊 Reporte del grupo</button>
        <button className="btn-sec" onClick={onAnunciar}>👑 Anunciar CEO de la Semana</button>
        <Link className="btn-sec" to={`/ranking?c=${g.class.code}`}>🏆 Ranking completo</Link>
        <button className="btn-primario" onClick={onNueva}>＋ Nueva partida</button>
      </div>

      {!esEquipos && semana && semana.rows.length > 0 && (
        <div className="tarjeta p-5 max-w-3xl mx-auto">
          <h3 className="text-2xl font-black">📅 Ranking de la semana <span className="text-base font-semibold text-violet-200">({rango(semana.d1, semana.d2)})</span></h3>
          <p className="mt-1 mb-3">👑 CEO de la Semana hasta ahora: <b>{semana.rows[0].name}</b> con {pts(semana.rows[0].points)} puntos</p>
          <ol className="space-y-2">
            {semana.rows.slice(0, 5).map((r: any) => (
              <li key={r.student_id} className="flex items-center gap-3"><b className="w-8">{lugar(r.pos)}</b><Avatar id={r.avatar} size={36} /><span className="flex-1">{r.name}</span><b className="tabular-nums">{pts(r.points)}</b></li>
            ))}
          </ol>
        </div>
      )}
      {esEquipos && <p className="text-center text-white/60">Las partidas por equipos no suman al ranking de la semana.</p>}

      <Modal abierto={!!reporte} onCerrar={() => setReporte(null)} titulo="📊 Reporte del grupo" ancho="max-w-4xl">
        {reporte && <VistaReporte filas={reporte} nombreArchivo={`reporte-${g.class.code}-${partida.pin}`} />}
      </Modal>
    </section>
  )
}
