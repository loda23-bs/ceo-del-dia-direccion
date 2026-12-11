# CEO del Día: Dirección

Juego en tiempo real tipo concurso para la clase de Administración (FCA UNAM), basado en **la Dirección** según Agustín Reyes Ponce.
El profesor proyecta el panel de control y cada alumno juega desde su celular.

- **Profesor:** `https://<tu-usuario>.github.io/ceo-del-dia-direccion/#/host`
- **Alumnos:** `https://<tu-usuario>.github.io/ceo-del-dia-direccion/#/play`
- **Ranking:** `https://<tu-usuario>.github.io/ceo-del-dia-direccion/#/ranking`
- **Reporte:** `https://<tu-usuario>.github.io/ceo-del-dia-direccion/#/reporte`

Tecnología: Vite + React + TypeScript + Tailwind CSS · Supabase (Postgres + Realtime + RLS) · GitHub Pages.

---

## Guía rápida para usarlo en clase

**Antes de la primera clase (una sola vez)**
1. Abre `/#/host`, escribe tu nombre y presiona **Crear mi panel**. Guarda tu **clave de profesor** (botón 🔑 *Mi clave*): con ella entras desde otra computadora.
2. Crea tu clase (ej. *Grupo 1158*). Cada clase tiene un **código de clase** fijo para ver el ranking.

**En cada clase**
1. En tu panel elige la clase → **🎮 Nueva partida** → *Individual* o *Equipos* → ajusta tiempo (30 s), retroalimentación mínima (5 s), modo *Automático/Manual*, mezclar opciones y *Ronda final en cadena* → **Crear partida**.
2. Proyecta la pantalla. Los alumnos escanean el **QR** o entran a `/#/play` y escriben el **PIN**.
   - La primera vez se registran con **nombre y primer apellido + número de lista** y eligen su avatar.
   - Las siguientes veces solo eligen su nombre y confirman su número de lista (su celular lo recuerda).
3. Cuando estén todos, presiona **▶️ Empezar**. Activa el sonido con 🔊 (la música sube de intensidad en los últimos 5 segundos).
4. Durante cada pregunta tienes **Pausar/Reanudar**, **+10 s**, **Cerrar ya**, **Saltar pregunta** y **Terminar partida**. En cualquier momento entre preguntas puedes cambiar la configuración con ⚙️.
5. Al final: podio con el **CEO del Día**, insignias, **CSV de resultados**, **📊 Reporte del grupo** (temas más fallados y qué repasar) y el **ranking de la semana**.
6. Si un alumno pierde señal o cierra la app, vuelve a entrar con el mismo PIN y recupera sus puntos.

**Modo equipos:** en la sala de espera los capitanes crean equipo (código de 4 letras) y/o tú presionas **🎲 Armar equipos al azar**. Puedes mover alumnos, fijar el máximo y **🔒 cerrar equipos**. Las partidas por equipos no suman al ranking semanal ni a la liga.

**Rankings:** `/#/ranking?c=CODIGO` tiene pestañas Hoy · Semana · Mes · Grupos · Liga · Salón de la fama. La semana va de lunes a domingo (hora de la Ciudad de México) y se cierra sola; el ganador queda en el Salón de la fama. En tu panel → **🏆 Rankings** puedes anunciar al CEO de la Semana, exportar CSV y reiniciar rankings al empezar el semestre. En **🏟️ Liga** creas temporadas y haces la ceremonia final.

---

## Cómo crear un juego nuevo con otras 10 preguntas

1. Abre `src/data/preguntas.ts`.
2. Cambia `id` del juego (ej. `'planeacion-reyes-ponce'`), `titulo` y `subtitulo`.
3. Reemplaza las 10 preguntas. Cada una necesita: `empresa`, `tema`, `caso`, `pregunta`, `opciones` (A, B, C, D), `correcta`, `siAcierta`, `siFalla` (texto para cada opción incorrecta), `datoReal`, `fuentes`, `imagen` y `repaso` (frase corta para el reporte, ej. *"la delegación"*).
4. Para una ronda en cadena, llena `casosEnCadena` (o déjalo como `[]` si no quieres ronda final).
5. Pon las imágenes en `public/img/` y anota los créditos en `public/img/CREDITOS.md`.
6. Corre `npm run seed`. Se genera `supabase/seed.sql`: pégalo en **Supabase → SQL Editor → Run** (o define `DATABASE_URL` y se sube solo).
7. Haz `git push`. GitHub Actions vuelve a publicar la página. Al crear partida aparecerá el nuevo juego en la lista *Juego de preguntas*.

> Si solo quieres corregir un texto, edítalo en `preguntas.ts`, corre `npm run seed` y pega el SQL de nuevo: las preguntas se actualizan sin borrar los rankings.

---

## Instalación técnica

```bash
npm install
cp .env.example .env      # pon VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
npm run dev
```

1. **Base de datos:** aplica en el SQL Editor de Supabase, en orden, `supabase/migrations/0001_esquema.sql`, `supabase/migrations/0002_endurecer.sql` y luego `supabase/seed.sql`.
2. **Secrets del repositorio** (Settings → Secrets and variables → Actions): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (la llave pública *anon*). **Nunca** subas la *service role key*.
3. **GitHub Pages:** Settings → Pages → Source: **GitHub Actions**. Cada `push` a `main` publica.

### Pruebas
- `npm run test:carga` — simula **40 jugadores** simultáneos contra Supabase (lee `.env`) y verifica contador, puntos (fórmula + racha), podio, seguridad, respuestas duplicadas y tardías, expulsión y recuperación de sesión. Limpia sus datos al final.
- `scripts/probar-ranking.sql` — simula 3 partidas en días distintos de una semana y 1 en la siguiente; verifica sumas, CEO del Día, CEO de la Semana, Salón de la fama y reinicio. Pégalo en el SQL Editor (o `DATABASE_URL=... npm run test:ranking`).

### Seguridad
- Todas las tablas tienen RLS sin acceso directo; la app solo usa funciones RPC `security definer`.
- La respuesta correcta y la retroalimentación **no llegan al celular** hasta que el anfitrión cierra la pregunta.
- Los puntos se calculan en el servidor con la hora del servidor; una respuesta por jugador por pregunta (restricción única) y ninguna después del tiempo.
- Solo quien tiene el token secreto de anfitrión (guardado en su navegador) controla la partida.

### Puntuación
`base = round(1000 × (1 − (t/T)/2))`, `multiplicador = 1 + min(0.10 × (racha − 1), 0.50)`, `puntos = round(base × multiplicador)`.
Incorrecta o sin responder: 0 y la racha vuelve a 0. Desempate: más aciertos, luego menor tiempo promedio.
Equipos: promedio de puntos de sus integrantes (quien no responde cuenta 0) y +20 % si todos los conectados aciertan.
