// Prueba de carga: 40 jugadores simultáneos.
// Verifica contador "Respondieron X/Y", puntos (fórmula + racha), podio,
// seguridad (la respuesta no llega antes de cerrar), respuestas duplicadas,
// respuestas fuera de tiempo, expulsión, recuperación de sesión y control del anfitrión.
//
// Uso: npm run test:carga   (lee VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY de .env)
import { tsImport } from 'tsx/esm/api'
import { crearRpc } from './rpc.mjs'

const N = Number(process.env.JUGADORES || 40)
const T = 12 // segundos por pregunta en la prueba
const FEEDBACK = 3
const { aplanarJuego } = await tsImport('../src/data/preguntas.ts', import.meta.url)
const claves = aplanarJuego().map((f) => f.clave)

const { rpc, fin, modo } = await crearRpc()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let fallas = 0
const ok = (cond, msg) => { if (cond) console.log('  ✔', msg); else { fallas++; console.log('  ✘', msg) } }
async function debeFallar(p, texto, msg) {
  try { await p; ok(false, `${msg} (no falló)`) } catch (e) { ok(String(e.message).includes(texto), `${msg} → "${e.message}"`) }
}

// Fórmula exacta con enteros (igual a numeric de Postgres)
function puntosEsperados(elapsed, dur, racha) {
  const k = Math.round(elapsed * 1000)
  const num = 2000 * dur - k, den = 2 * dur // base = 1000 * (1 - (t/T)/2)
  const base = Math.floor((2 * num + den) / (2 * den))
  const m = 10 + Math.min(racha - 1, 5)
  return Math.floor((2 * base * m + 10) / 20)
}

const nombres = ['Ana', 'Luis', 'María', 'José', 'Sofía', 'Diego', 'Valeria', 'Carlos', 'Fernanda', 'Jorge']
const apellidos = ['García', 'López', 'Martínez', 'Hernández']

console.log(`\n=== Prueba de ${N} jugadores (${modo}) ===`)
const prof = await rpc('create_teacher', { p_name: 'Prueba de carga' })
const clase = await rpc('create_class', { p_token: prof.token, p_name: 'Grupo de prueba de carga' })
try {
  // 1) Registro de alumnos
  const alumnos = await Promise.all(Array.from({ length: N + 1 }, (_, i) =>
    rpc('register_student', { p_class: clase.id, p_name: `${nombres[i % 10]} ${apellidos[Math.floor(i / 10) % 4]}${'x'.repeat(Math.floor(i / 40))}`, p_list: String(i + 1), p_avatar: 'buho' })))
  ok(alumnos.length === N + 1, `${N + 1} alumnos registrados`)
  await debeFallar(rpc('register_student', { p_class: clase.id, p_name: 'Otro Alumno', p_list: '1', p_avatar: 'leon' }), 'ya está registrado', 'Número de lista duplicado rechazado')
  await debeFallar(rpc('register_student', { p_class: clase.id, p_name: 'Pepe', p_list: '99', p_avatar: 'leon' }), 'nombre y primer apellido', 'Apodo sin apellido rechazado')

  // 2) Partida
  const juego = await rpc('create_game', { p_token: prof.token, p_class: clase.id, p_set: 'direccion-reyes-ponce', p_mode: 'individual',
    p_settings: { time: T, feedback: FEEDBACK, shuffle: true, chain: true } })
  const G = juego.game_id, H = juego.host_token
  ok(/^\d{6}$/.test(juego.pin), `PIN de 6 dígitos: ${juego.pin}`)
  const fg = await rpc('find_game', { p_pin: juego.pin })
  ok(fg.game_id === G, 'El PIN encuentra la partida')

  // 3) Entran todos al mismo tiempo
  const jugadores = await Promise.all(alumnos.map((a) => rpc('join_game', { p_game: G, p_student: a.id, p_list: a.list_number })))
  const re = await rpc('join_game', { p_game: G, p_student: alumnos[0].id, p_list: alumnos[0].list_number })
  ok(re.player_id === jugadores[0].player_id && re.recovered, 'Recuperar sesión devuelve el mismo jugador')
  // expulsar al jugador N+1
  const expulsado = jugadores[N]
  await rpc('host_kick', { p_game: G, p_host: H, p_player: expulsado.player_id })
  let hs = await rpc('host_state', { p_game: G, p_host: H })
  ok(hs.players.length === N, `Sala de espera muestra ${hs.players.length}/${N} jugadores (uno expulsado)`)
  await debeFallar(rpc('host_start', { p_game: G, p_host: '00000000-0000-0000-0000-000000000000' }), 'No autorizado', 'Un token falso no controla la partida')
  await debeFallar(rpc('join_game', { p_game: G, p_student: alumnos[N].id, p_list: alumnos[N].list_number }), 'sacó', 'El expulsado no puede volver a entrar')

  const activos = jugadores.slice(0, N)
  const habilidad = activos.map((_, i) => (i === 0 ? 1 : 0.35 + 0.6 * ((i * 37) % 40) / 40)) // jugador 0 contesta todo bien
  const esperado = activos.map(() => ({ score: 0, racha: 0, correctas: 0, contestadas: 0, tiempo: 0 }))

  await rpc('host_start', { p_game: G, p_host: H })
  hs = await rpc('host_state', { p_game: G, p_host: H })
  const total = hs.game.total
  ok(total === 13, `La partida tiene ${total} preguntas (10 + 3 de la ronda en cadena)`)

  for (let pos = 0; pos < total; pos++) {
    hs = await rpc('host_state', { p_game: G, p_host: H })
    const idx = hs.question.idx
    const correcta = claves[idx].correcta
    const dur = Number(hs.game.q_duration)
    console.log(`\n— Pregunta ${pos + 1}/${total}: ${hs.question.empresa} (correcta ${correcta})`)

    // Seguridad: nada de la respuesta en el celular antes de cerrar
    const ps = await rpc('player_state', { p_player: activos[1].player_id, p_token: activos[1].token })
    const txt = JSON.stringify(ps)
    ok(ps.reveal === null && !txt.includes(claves[idx].siAcierta.slice(0, 40)) && !txt.includes('"correcta"'), 'El celular no recibe la respuesta correcta antes de cerrar')
    ok(ps.question && ps.question.pregunta && Object.keys(ps.question.opciones).length === 4, 'El celular recibe caso, pregunta y 4 opciones')

    // Cada jugador decide
    const decisiones = activos.map((_, i) => {
      if (i !== 0 && (i * 7 + pos) % 20 === 0) return null // no contesta (5 %)
      const bien = i === 0 || ((i * 13 + pos * 29) % 100) / 100 < habilidad[i]
      const opts = ['A', 'B', 'C', 'D'].filter((l) => l !== correcta)
      return bien ? correcta : opts[(i + pos) % 3]
    })
    const nContestan = decisiones.filter(Boolean).length
    const resultados = await Promise.all(activos.map(async (j, i) => {
      if (!decisiones[i]) return null
      await sleep(100 + ((i * 53 + pos * 17) % 3500))
      return rpc('submit_answer', { p_player: j.player_id, p_token: j.token, p_pos: pos, p_option: decisiones[i] })
    }))
    if (pos === 0) await debeFallar(rpc('submit_answer', { p_player: activos[0].player_id, p_token: activos[0].token, p_pos: 0, p_option: 'A' }), 'Ya respondiste', 'Segunda respuesta del mismo jugador rechazada')
    if (pos === 0) await debeFallar(rpc('submit_answer', { p_player: expulsado.player_id, p_token: expulsado.token, p_pos: 0, p_option: 'A' }), 'sacó', 'El expulsado no puede responder')

    hs = await rpc('host_state', { p_game: G, p_host: H })
    ok(hs.answered === nContestan && hs.active === N, `Contador: "Respondieron ${hs.answered}/${hs.active}" (esperado ${nContestan}/${N})`)

    if (pos === 1) {
      // Dejar que se acabe el tiempo: una respuesta tardía debe rechazarse
      const sinContestar = activos.findIndex((_, i) => !decisiones[i])
      const restante = dur - (Date.parse(hs.server_now) - Date.parse(hs.game.q_started_at)) / 1000
      await sleep(Math.max(0, restante * 1000) + 400)
      await debeFallar(rpc('submit_answer', { p_player: activos[sinContestar].player_id, p_token: activos[sinContestar].token, p_pos: pos, p_option: correcta }), 'Se acabó el tiempo', 'Respuesta después del tiempo rechazada')
    }

    await rpc('host_close_question', { p_game: G, p_host: H })
    hs = await rpc('host_state', { p_game: G, p_host: H })

    // Puntos esperados
    activos.forEach((_, i) => {
      const e = esperado[i]
      if (decisiones[i] && resultados[i]) {
        e.contestadas++; e.tiempo += Number(resultados[i].elapsed)
        if (decisiones[i] === correcta) { e.racha++; e.correctas++; e.score += puntosEsperados(Number(resultados[i].elapsed), dur, e.racha) }
        else e.racha = 0
      } else e.racha = 0
    })
    const porId = Object.fromEntries(hs.players.map((p) => [p.id, p]))
    const malos = activos.filter((j, i) => porId[j.player_id].score !== esperado[i].score || porId[j.player_id].streak !== esperado[i].racha)
    ok(malos.length === 0, `Puntos y rachas de los ${N} jugadores coinciden con la fórmula${malos.length ? ` (${malos.length} distintos)` : ''}`)
    const conteo = decisiones.filter((d) => d === correcta).length
    ok(hs.reveal && hs.reveal.correcta === correcta && hs.reveal.correct_n === conteo, `Gráfica: ${conteo} eligieron la correcta`)

    // Retroalimentación en el celular
    const muestra = [0, 5, 17]
    for (const i of muestra) {
      const s = await rpc('player_state', { p_player: activos[i].player_id, p_token: activos[i].token })
      const acerto = decisiones[i] === correcta
      ok(s.reveal && s.reveal.acerto === acerto && s.reveal.explicacion && s.reveal.dato_real, `Jugador ${i + 1} ve su retroalimentación (${acerto ? 'correcto' : 'incorrecto'})`)
    }
    if (pos === 0) await debeFallar(rpc('host_next', { p_game: G, p_host: H }), 'mínimo de retroalimentación', 'No se avanza antes del tiempo mínimo de retroalimentación')
    await sleep(FEEDBACK * 1000 + 150)
    await rpc('host_show_leaderboard', { p_game: G, p_host: H })
    await rpc('host_next', { p_game: G, p_host: H })
  }

  // Podio final
  hs = await rpc('host_state', { p_game: G, p_host: H })
  ok(hs.game.status === 'final', 'La partida terminó')
  const orden = activos.map((j, i) => ({ id: j.player_id, ...esperado[i], prom: esperado[i].contestadas ? esperado[i].tiempo / esperado[i].contestadas : 1e9 }))
    .sort((a, b) => b.score - a.score || b.correctas - a.correctas || a.prom - b.prom)
  const podio = hs.players.slice(0, 3).map((p) => p.id)
  ok(podio.every((id, k) => id === orden[k].id), `Podio correcto: ${hs.players.slice(0, 3).map((p) => `${p.rank}.º ${p.name} (${p.score})`).join(' · ')}`)
  const perfecto = hs.players.find((p) => p.id === activos[0].player_id)
  ok(perfecto.badges.includes('perfecto'), 'El jugador con 13/13 recibe la insignia 🎯 Perfecto')
  const rep = await rpc('game_report', { p_game: G, p_host: H })
  ok(rep.questions.length === 13, 'El reporte del grupo incluye las 13 preguntas')
} finally {
  await rpc('delete_class', { p_token: prof.token, p_class: clase.id }).catch((e) => console.log('No se pudo limpiar:', e.message))
  await fin()
}
console.log(fallas ? `\n✘ ${fallas} verificaciones fallaron` : '\n✔ Todas las verificaciones pasaron')
process.exit(fallas ? 1 : 0)
