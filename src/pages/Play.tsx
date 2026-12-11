import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { rpc } from '../lib/supabase'
import { borrar, guardar, K, leer } from '../lib/storage'
import { Encabezado } from '../components/Encabezado'
import { Avatar } from '../components/Avatar'
import { Figura } from '../components/Figura'
import { ImagenPregunta } from '../components/ImagenPregunta'
import { BarraTiempo } from '../components/BarraTiempo'
import { useEstadoPartida, useTick } from '../lib/usePoll'
import { restante } from '../lib/tiempo'
import { confeti } from '../lib/confeti'
import { COLORES_EQUIPO, FIGURAS, INSIGNIAS, lugar, pts } from '../lib/formato'
import { AVATARES } from '../avatars/avatares'
import { crearTarjeta, compartirTarjeta, descargarBlob } from '../lib/tarjeta'
import type { PreguntaVista } from '../lib/tipos'

type Sesion = { player_id: string; token: string; game_id: string }
type Alumno = { id: string; list_number: string; full_name: string; avatar: string }

export default function Play() {
  const [params] = useSearchParams()
  const [pin, setPin] = useState(params.get('pin') ?? '')
  const [juego, setJuego] = useState<any>(null)
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const entrar = async (j: any, alumno: Alumno) => {
    const r = await rpc('join_game', { p_game: j.game_id, p_student: alumno.id, p_list: alumno.list_number })
    const s = { player_id: r.player_id, token: r.token, game_id: j.game_id }
    guardar(K.jugador(j.game_id), s)
    setSesion(s)
  }

  const buscar = async (p = pin) => {
    setError(''); setCargando(true)
    try {
      const j = await rpc('find_game', { p_pin: p.trim() })
      setJuego(j)
      guardar(K.ultimaClase, j.class.code)
      const guardada = leer<Sesion | null>(K.jugador(j.game_id), null)
      if (guardada) { setSesion(guardada); return }
      const alumno = leer<Alumno | null>(K.alumno(j.class.id), null)
      if (alumno) {
        try { await entrar(j, alumno) } catch (e) {
          const m = (e as Error).message
          if (/sacó|terminó/.test(m)) setError(m)
          else borrar(K.alumno(j.class.id)) // el registro ya no existe: que se vuelva a registrar
        }
      }
    } catch (e) { setError((e as Error).message) }
    finally { setCargando(false) }
  }

  useEffect(() => { if (/^\d{6}$/.test(pin)) buscar(pin) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (sesion && juego) {
    return <EnJuego sesion={sesion} juego={juego} onSalir={(msg) => { borrar(K.jugador(sesion.game_id)); setSesion(null); setJuego(null); setError(msg ?? '') }} />
  }

  return (
    <main className="min-h-screen p-5 flex flex-col items-center gap-6 max-w-lg mx-auto">
      <Encabezado chico />
      {!juego ? (
        <div className="tarjeta p-6 w-full space-y-4 mt-6">
          <label className="etiqueta text-lg" htmlFor="pin">PIN del juego</label>
          <input id="pin" className="campo text-center text-4xl tracking-[0.3em] font-black min-h-20" inputMode="numeric" maxLength={6}
            value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="000000" autoFocus />
          <button className="btn-primario w-full text-2xl min-h-16" disabled={pin.length !== 6 || cargando} onClick={() => buscar()}>
            {cargando ? 'Buscando…' : 'Entrar'}
          </button>
          {error && <p className="text-rose-300 font-bold text-center">{error}</p>}
        </div>
      ) : (
        <Identidad juego={juego} error={error} onListo={async (al) => {
          guardar(K.alumno(juego.class.id), al)
          try { await entrar(juego, al) } catch (e) { setError((e as Error).message) }
        }} />
      )}
    </main>
  )
}

// ---------------------------------------------------------------------
function GaleriaAvatares({ valor, onCambio }: { valor: string; onCambio: (id: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {AVATARES.map((a) => (
        <button key={a.id} type="button" onClick={() => onCambio(a.id)} title={a.nombre} aria-label={a.nombre}
          className={`rounded-full p-1 transition ${valor === a.id ? 'ring-4 ring-fuchsia-400 bg-white/20 scale-105' : 'opacity-80'}`}>
          <Avatar id={a.id} size={64} className="mx-auto" />
        </button>
      ))}
    </div>
  )
}

function Identidad({ juego, onListo, error }: { juego: any; onListo: (a: Alumno) => Promise<void>; error: string }) {
  const [modo, setModo] = useState<'nuevo' | 'ya'>(juego.students.length ? 'ya' : 'nuevo')
  const [nombre, setNombre] = useState('')
  const [lista, setLista] = useState('')
  const [avatar, setAvatar] = useState(AVATARES[Math.floor(Math.random() * AVATARES.length)].id)
  const [elegido, setElegido] = useState<string>('')
  const [err, setErr] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const hacer = async (f: () => Promise<Alumno>) => {
    setErr(''); setOcupado(true)
    try { await onListo(await f()) } catch (e) { setErr((e as Error).message) }
    setOcupado(false)
  }
  return (
    <div className="w-full space-y-4">
      <p className="text-center text-lg">Clase: <b>{juego.class.name}</b></p>
      <div className="flex gap-2">
        <button className={`btn flex-1 ${modo === 'ya' ? 'bg-fuchsia-600' : 'bg-white/10'}`} onClick={() => setModo('ya')}>Ya me registré</button>
        <button className={`btn flex-1 ${modo === 'nuevo' ? 'bg-fuchsia-600' : 'bg-white/10'}`} onClick={() => setModo('nuevo')}>Primera vez</button>
      </div>

      {modo === 'nuevo' ? (
        <div className="tarjeta p-5 space-y-3">
          <label className="etiqueta">Nombre real (nombre y primer apellido)</label>
          <input className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Ana García" autoComplete="name" />
          <label className="etiqueta">Número de lista (o número de cuenta)</label>
          <input className="campo" value={lista} onChange={(e) => setLista(e.target.value)} placeholder="Ej. 12" inputMode="numeric" />
          <p className="text-xs text-white/60">No se permiten apodos: tu nombre real aparece en el podio y en el ranking.</p>
          <label className="etiqueta">Elige tu avatar de CEO</label>
          <GaleriaAvatares valor={avatar} onCambio={setAvatar} />
          <button className="btn-primario w-full text-xl" disabled={ocupado || nombre.trim().split(/\s+/).length < 2 || !lista.trim()}
            onClick={() => hacer(() => rpc('register_student', { p_class: juego.class.id, p_name: nombre, p_list: lista, p_avatar: avatar }))}>
            ¡Listo, entrar!
          </button>
        </div>
      ) : (
        <div className="tarjeta p-5 space-y-3">
          <label className="etiqueta">Busca tu nombre</label>
          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {juego.students.map((s: any) => (
              <button key={s.id} onClick={() => setElegido(s.id)}
                className={`w-full flex items-center gap-3 rounded-2xl p-2 min-h-14 text-left font-bold ${elegido === s.id ? 'bg-fuchsia-600' : 'bg-white/10'}`}>
                <Avatar id={s.avatar} size={40} />{s.full_name}
              </button>
            ))}
            {!juego.students.length && <p className="text-white/60">Nadie se ha registrado aún. Usa “Primera vez”.</p>}
          </div>
          <label className="etiqueta">{elegido ? 'Confirma con tu número de lista' : 'O escribe solo tu número de lista'}</label>
          <input className="campo" value={lista} onChange={(e) => setLista(e.target.value)} placeholder="Número de lista o de cuenta" inputMode="numeric" />
          <button className="btn-primario w-full text-xl" disabled={ocupado || !lista.trim()}
            onClick={() => hacer(() => rpc('login_student', { p_class: juego.class.id, p_list: lista, p_student: elegido || null }))}>
            Entrar
          </button>
        </div>
      )}
      {(err || error) && <p className="text-rose-300 font-bold text-center">{err || error}</p>}
    </div>
  )
}

// ---------------------------------------------------------------------
function EnJuego({ sesion, juego, onSalir }: { sesion: Sesion; juego: any; onSalir: (msg?: string) => void }) {
  const { estado: s, error, refrescar } = useEstadoPartida<any>(sesion.game_id,
    () => rpc('player_state', { p_player: sesion.player_id, p_token: sesion.token }), 1500)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [errEnvio, setErrEnvio] = useState('')
  useTick(250)

  useEffect(() => {
    if (error && /no válida/.test(error)) onSalir('Tu sesión ya no es válida. Vuelve a entrar con el PIN.')
  }, [error]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setEnviando(null); setErrEnvio('') }, [s?.game?.q_pos])

  if (!s) return <main className="min-h-screen flex items-center justify-center p-6 text-xl">{error ? `⚠️ ${error}` : 'Conectando…'}</main>
  if (s.me.kicked) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 gap-4 text-center">
        <p className="text-2xl font-black">El profesor te sacó de esta partida.</p>
        <button className="btn-sec" onClick={() => onSalir()}>Volver</button>
      </main>
    )
  }

  const g = s.game
  const q: PreguntaVista | null = s.question
  const rem = g.status === 'question' ? restante(g) : 0

  const responder = async (letra: string) => {
    if (s.answered || enviando) return
    setEnviando(letra); setErrEnvio('')
    try {
      await rpc('submit_answer', { p_player: sesion.player_id, p_token: sesion.token, p_pos: g.q_pos, p_option: letra })
      navigator.vibrate?.(60)
      await refrescar()
    } catch (e) { setErrEnvio((e as Error).message); setEnviando(null); refrescar() }
  }

  return (
    <main className="min-h-screen max-w-lg mx-auto p-4 flex flex-col gap-4 text-[17px]">
      <header className="flex items-center gap-3">
        <Avatar id={s.me.avatar} size={44} />
        <div className="flex-1 min-w-0">
          <div className="font-black truncate">{s.me.name}</div>
          {s.team && <div className="text-sm font-bold flex items-center gap-1"><span className="w-3 h-3 rounded-full" style={{ background: s.team.color }} />{s.team.name}</div>}
        </div>
        <div className="text-right">
          <div className="text-xl font-black tabular-nums">{pts(s.me.score)}</div>
          <div className="text-xs text-violet-200">puntos</div>
        </div>
      </header>
      {s.team && <div className="h-2 rounded-full" style={{ background: s.team.color }} />}

      {g.status === 'lobby' && <SalaAlumno s={s} sesion={sesion} juego={juego} refrescar={refrescar} />}

      {g.status === 'question' && q && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm font-bold text-violet-200">
            <span>Pregunta {g.q_pos + 1} de {g.total}</span>
            <span>{q.cadena ? q.cadena.decision : q.empresa}</span>
          </div>
          <BarraTiempo restante={rem} total={Number(g.q_duration)} />
          {q.cadena?.paso === 1 && q.cadena.aviso && <p className="text-amber-200 text-sm">🕯️ {q.cadena.aviso}</p>}
          <ImagenPregunta imagen={q.imagen} compacta />
          <p className="leading-snug">{q.caso}</p>
          <p className="text-xl font-black leading-tight">{q.pregunta}</p>

          {g.paused_at && <div className="tarjeta p-4 text-center text-xl font-black animate-latir">⏸️ El profesor pausó el juego</div>}

          {s.answered ? (
            <RespuestaEnviada q={q} letra={s.answer} reveal={s.reveal} />
          ) : rem <= 0 ? (
            <div className="tarjeta p-5 text-center text-xl font-black">⌛ Se acabó el tiempo</div>
          ) : (
            <div className="grid gap-3">
              {q.order.map((l, i) => (
                <button key={l} disabled={!!enviando || !!g.paused_at} onClick={() => responder(l)}
                  className={`${FIGURAS[i].clase} rounded-2xl min-h-16 p-4 flex items-center gap-3 text-left font-bold text-[17px] leading-snug shadow-lg active:scale-[.98] transition ${enviando === l ? 'ring-4 ring-white' : ''}`}>
                  <Figura i={i} size={30} /><span>{q.opciones[l]}</span>
                </button>
              ))}
            </div>
          )}
          {errEnvio && <p className="text-rose-300 font-bold text-center">{errEnvio}</p>}
        </section>
      )}

      {(g.status === 'reveal' || g.status === 'leaderboard') && (
        <section className="flex flex-col gap-4">
          {s.reveal ? <Retro r={s.reveal} q={q} /> : <div className="tarjeta p-5 text-center text-lg font-bold">El profesor saltó esta pregunta.</div>}
          <Posicion s={s} />
          <p className="text-center text-white/60 text-sm animate-latir">Espera la siguiente pregunta…</p>
        </section>
      )}

      {g.status === 'final' && <FinalAlumno s={s} juego={juego} />}
    </main>
  )
}

function RespuestaEnviada({ q, letra, reveal }: { q: PreguntaVista; letra: string; reveal: any }) {
  const i = q.order.indexOf(letra as any)
  if (reveal) return <Retro r={reveal} q={q} />
  return (
    <div className="tarjeta p-5 text-center space-y-3 animate-entrar">
      <div className="text-2xl font-black">✅ Respuesta enviada</div>
      {i >= 0 && <div className={`${FIGURAS[i].clase} rounded-2xl p-3 flex items-center gap-3 text-left font-bold`}><Figura i={i} size={24} />{q.opciones[letra as 'A']}</div>}
      <p className="text-violet-200">Espera a que cierre la pregunta para ver si acertaste.</p>
    </div>
  )
}

function Retro({ r, q }: { r: any; q: PreguntaVista | null }) {
  useEffect(() => { if (r.acerto && r.final) confeti() }, [r.acerto, r.final])
  return (
    <div className={`rounded-3xl p-5 space-y-3 animate-entrar ${r.acerto ? 'bg-emerald-600' : 'bg-rose-700'}`}>
      <div className="text-3xl font-black">{r.acerto ? '✅ ¡Correcto!' : r.mi_opcion ? '❌ Incorrecto' : '⌛ Sin respuesta'}</div>
      {r.final && r.acerto && (
        <div className="flex gap-3 text-lg font-black">
          <span className="rounded-full bg-black/20 px-3 py-1">+{pts(r.puntos)} puntos</span>
          {r.racha >= 1 && <span className="rounded-full bg-black/20 px-3 py-1">🔥 Racha {r.racha}</span>}
        </div>
      )}
      {!r.acerto && r.mi_opcion_texto && <p className="text-base"><b>Elegiste:</b> {r.mi_opcion_texto}</p>}
      <p className="text-[17px] leading-snug">{r.acerto ? r.explicacion : <><b>{r.mi_opcion ? 'Qué habría pasado: ' : ''}</b>{r.explicacion}</>}</p>
      {!r.acerto && <p className="rounded-2xl bg-black/20 p-3"><b>Respuesta correcta:</b> {r.correcta_texto}</p>}
      <p className="rounded-2xl bg-black/20 p-3"><b>🏢 {q?.cadena ? 'Lo que pasó en la vida real' : 'Lo que le pasó a la empresa'}:</b> {r.dato_real}</p>
    </div>
  )
}

function Posicion({ s }: { s: any }) {
  const me = s.me
  return (
    <div className="tarjeta p-4 text-center space-y-1">
      {s.team ? (
        <>
          {s.team.perfect && <div className="text-2xl font-black text-emerald-300 animate-latir">🤝 ¡Equipo perfecto! +20 %</div>}
          <div className="text-xl font-black">Tu equipo va en {lugar(s.team.rank)} lugar de {s.team.teams}</div>
          <div className="text-violet-200">Aportaste {pts(s.team.mi_aporte)} pts · tu equipo ganó {pts(s.team.q_points)} en esta pregunta</div>
        </>
      ) : me.rank === 1 ? (
        <div className="text-2xl font-black">👑 ¡Vas en 1.er lugar!</div>
      ) : me.rank ? (
        <div className="text-xl font-black">Vas en {lugar(me.rank)} lugar, a {pts(me.gap)} puntos del {lugar(me.rank - 1)}</div>
      ) : null}
    </div>
  )
}

function SalaAlumno({ s, sesion, juego, refrescar }: { s: any; sesion: Sesion; juego: any; refrescar: () => Promise<void> }) {
  const [cambiar, setCambiar] = useState(false)
  const alumno = leer<Alumno | null>(K.alumno(juego.class.id), null)
  const [av, setAv] = useState(s.me.avatar)
  const [err, setErr] = useState('')
  const guardarAvatar = async () => {
    if (!alumno) return
    try {
      await rpc('student_set_avatar', { p_student: alumno.id, p_list: alumno.list_number, p_avatar: av })
      guardar(K.alumno(juego.class.id), { ...alumno, avatar: av })
      setCambiar(false); refrescar()
    } catch (e) { setErr((e as Error).message) }
  }
  return (
    <section className="flex flex-col items-center gap-4 text-center mt-4">
      <Avatar id={s.me.avatar} size={140} className="animate-flotar ring-8 ring-white/20" />
      <h2 className="text-3xl font-black">¡Ya estás dentro!</h2>
      <p className="text-lg text-violet-200">Espera a que el profesor empiece.</p>
      {alumno && (cambiar ? (
        <div className="tarjeta p-4 w-full space-y-3">
          <GaleriaAvatares valor={av} onCambio={setAv} />
          <button className="btn-primario w-full" onClick={guardarAvatar}>Guardar avatar</button>
          {err && <p className="text-rose-300">{err}</p>}
        </div>
      ) : <button className="btn-chico" onClick={() => setCambiar(true)}>🎭 Cambiar avatar</button>)}
      {s.game.mode === 'equipos' && <EquipoAlumno s={s} sesion={sesion} refrescar={refrescar} />}
    </section>
  )
}

function EquipoAlumno({ s, sesion, refrescar }: { s: any; sesion: Sesion; refrescar: () => Promise<void> }) {
  const [nombre, setNombre] = useState('')
  const [color, setColor] = useState(COLORES_EQUIPO[0])
  const [codigo, setCodigo] = useState('')
  const [err, setErr] = useState('')
  const g = s.game
  const cerrado = g.teams_locked
  const hacer = async (fn: string, args: Record<string, unknown>) => {
    setErr('')
    try { await rpc(fn, { p_player: sesion.player_id, p_token: sesion.token, ...args }); await refrescar() } catch (e) { setErr((e as Error).message) }
  }
  if (s.team) {
    return (
      <div className="w-full rounded-3xl p-5 space-y-2 border-4" style={{ borderColor: s.team.color, background: `${s.team.color}33` }}>
        <div className="text-sm font-bold">Tu equipo</div>
        <div className="text-3xl font-black">{s.team.name}</div>
        {!cerrado && <div>Comparte este código con tu equipo: <span className="font-mono text-3xl font-black tracking-widest block">{s.team.code}</span></div>}
        <div className="flex flex-wrap justify-center gap-2">{s.team.members?.map((m: any) => <span key={m.name} className="flex items-center gap-1 text-sm"><Avatar id={m.avatar} size={24} />{m.name}</span>)}</div>
        {!cerrado && <button className="btn-chico" onClick={() => hacer('leave_team', {})}>Salir del equipo</button>}
        {err && <p className="text-rose-300 font-bold">{err}</p>}
      </div>
    )
  }
  if (cerrado) return <p className="tarjeta p-4 w-full">Los equipos están cerrados. El profesor te asignará uno.</p>
  if (g.team_formation === 'azar') return <p className="tarjeta p-4 w-full">El profesor armará los equipos al azar. ¡Espera!</p>
  return (
    <div className="w-full space-y-3 text-left">
      <div className="tarjeta p-4 space-y-2">
        <h3 className="font-black text-lg">Unirme a un equipo</h3>
        <input className="campo text-center font-mono text-2xl tracking-widest uppercase" maxLength={4} value={codigo} placeholder="ABCD"
          onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
        <button className="btn-sec w-full" disabled={codigo.length !== 4} onClick={() => hacer('join_team', { p_code: codigo })}>Unirme</button>
      </div>
      <div className="tarjeta p-4 space-y-2">
        <h3 className="font-black text-lg">Crear equipo (capitán)</h3>
        <input className="campo" maxLength={24} value={nombre} placeholder="Nombre del equipo" onChange={(e) => setNombre(e.target.value)} />
        <div className="flex gap-2 flex-wrap">
          {COLORES_EQUIPO.map((c) => <button key={c} aria-label={`Color ${c}`} onClick={() => setColor(c)} className={`w-11 h-11 rounded-full ${color === c ? 'ring-4 ring-white' : ''}`} style={{ background: c }} />)}
        </div>
        <button className="btn-sec w-full" disabled={nombre.trim().length < 2} onClick={() => hacer('create_team', { p_name: nombre, p_color: color })}>Crear equipo</button>
      </div>
      {s.teams?.length > 0 && <p className="text-sm text-violet-200">Equipos: {s.teams.map((t: any) => `${t.name} (${t.n})`).join(' · ')}</p>}
      {err && <p className="text-rose-300 font-bold">{err}</p>}
    </div>
  )
}

function FinalAlumno({ s, juego }: { s: any; juego: any }) {
  const [img, setImg] = useState<{ url: string; blob: Blob } | null>(null)
  const [msg, setMsg] = useState('')
  const me = s.me
  const f = s.final
  const esCeo = !s.team && me.rank === 1
  const consejo = s.team && s.team.rank === 1
  const lanzado = useRef(false)
  useEffect(() => { if ((esCeo || consejo) && !lanzado.current) { lanzado.current = true; confeti(true) } }, [esCeo, consejo])

  const generar = async () => {
    const blob = await crearTarjeta({
      nombre: me.name, avatar: me.avatar, lugar: s.team ? s.team.rank : me.rank, jugadores: s.team ? s.team.teams : me.players,
      puntos: me.score, aciertos: me.correct, preguntas: f.questions, insignias: f.badges, equipo: s.team?.name,
      titulo: esCeo ? 'CEO del Día' : consejo ? 'Consejo Directivo del Día' : null,
    })
    setImg({ url: URL.createObjectURL(blob), blob })
  }
  const nombreArchivo = `ceo-del-dia-${me.name.replace(/\s+/g, '-').toLowerCase()}.png`
  return (
    <section className="flex flex-col gap-4 text-center">
      {esCeo && <div className="text-6xl animate-flotar">👑</div>}
      <h2 className="text-3xl font-black">{esCeo ? '¡Eres el CEO del Día!' : consejo ? '¡Tu equipo es el Consejo Directivo del Día!' : '¡Partida terminada!'}</h2>
      <div className="grid grid-cols-3 gap-2">
        <div className="tarjeta p-3"><div className="text-2xl font-black">{lugar(s.team ? s.team.rank : me.rank)}</div><div className="text-xs">{s.team ? 'lugar del equipo' : `de ${me.players}`}</div></div>
        <div className="tarjeta p-3"><div className="text-2xl font-black">{pts(me.score)}</div><div className="text-xs">puntos</div></div>
        <div className="tarjeta p-3"><div className="text-2xl font-black">{me.correct}/{f.questions}</div><div className="text-xs">aciertos</div></div>
      </div>
      {f.badges.length > 0 && (
        <div className="tarjeta p-4">
          <h3 className="font-black mb-2">Tus insignias</h3>
          {f.badges.map((b: string) => <div key={b} className="text-lg">{INSIGNIAS[b]?.emoji} <b>{INSIGNIAS[b]?.nombre}</b> <span className="text-sm text-violet-200">— {INSIGNIAS[b]?.desc}</span></div>)}
        </div>
      )}
      {s.week && (
        <div className="tarjeta p-4 font-bold">
          📅 {s.week.pos === 1 ? `¡Vas en 1.er lugar de la semana con ${pts(s.week.points)} puntos!` : `Vas en ${lugar(s.week.pos)} lugar de la semana, a ${pts(s.week.gap)} puntos del ${lugar(s.week.pos - 1)}.`}
        </div>
      )}
      {s.team && <p className="text-violet-200">Las partidas por equipos no suman al ranking de la semana.</p>}

      {!img ? <button className="btn-primario text-xl" onClick={generar}>🖼️ Crear mi tarjeta de resultado</button> : (
        <div className="space-y-3">
          <img src={img.url} alt="Tarjeta de resultado" className="w-2/3 mx-auto rounded-2xl shadow-2xl" />
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-primario" onClick={async () => {
              try { if (!(await compartirTarjeta(img.blob, me.name))) { descargarBlob(img.blob, nombreArchivo); setMsg('Tu celular no permite compartir directo: la descargamos.') } }
              catch { /* el usuario canceló */ }
            }}>📤 Compartir</button>
            <button className="btn-sec" onClick={() => descargarBlob(img.blob, nombreArchivo)}>⬇️ Descargar</button>
          </div>
          {msg && <p className="text-sm text-violet-200">{msg}</p>}
        </div>
      )}
      <Link className="btn-sec" to={`/ranking?c=${juego.class.code}${me.student_id ? `&yo=${me.student_id}` : ''}`}>🏆 Ver ranking y mi perfil</Link>
    </section>
  )
}
