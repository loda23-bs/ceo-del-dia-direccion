-- =====================================================================
--  CEO del Día: Dirección — esquema, RLS y funciones
--  Todo el acceso de la app pasa por funciones RPC (security definer).
--  Las tablas no se pueden leer directamente, salvo `games` (sin secretos),
--  que se publica en Realtime para avisar cambios de fase.
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
--  Tablas
-- ---------------------------------------------------------------------
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  token uuid not null default gen_random_uuid() unique,
  name text not null default 'Profesor',
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  name text not null,
  code text not null unique,
  ranking_reset_at timestamptz not null default '2000-01-01',
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  full_name text not null,
  list_number text not null,
  avatar text not null default 'tiburon',
  created_at timestamptz not null default now(),
  unique (class_id, list_number)
);

create table if not exists public.question_sets (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  set_id text not null references public.question_sets(id) on delete cascade,
  idx int not null,
  is_chain boolean not null default false,
  public jsonb not null,
  key jsonb not null,
  primary key (set_id, idx)
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  pin text not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  set_id text not null references public.question_sets(id),
  mode text not null default 'individual' check (mode in ('individual', 'equipos')),
  settings jsonb not null,
  status text not null default 'lobby' check (status in ('lobby', 'question', 'reveal', 'leaderboard', 'final')),
  q_order jsonb not null default '[]',
  q_pos int not null default -1,
  q_started_at timestamptz,
  q_duration numeric,
  paused_at timestamptz,
  paused_total numeric not null default 0,
  revealed_at timestamptz,
  closed_count int not null default 0,
  teams_locked boolean not null default false,
  local_date date not null default (now() at time zone 'America/Mexico_City')::date,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  version int not null default 0
);
create index if not exists games_pin_idx on public.games (pin, created_at desc);
create index if not exists games_class_idx on public.games (class_id, local_date);

create table if not exists public.game_secrets (
  game_id uuid primary key references public.games(id) on delete cascade,
  host_token uuid not null default gen_random_uuid()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null,
  color text not null,
  code text not null,
  score int not null default 0,
  perfect_count int not null default 0,
  rank int,
  prev_rank int,
  created_at timestamptz not null default now(),
  unique (game_id, code)
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  name text not null,
  avatar text not null,
  token uuid not null default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete set null,
  score int not null default 0,
  correct_count int not null default 0,
  answered_count int not null default 0,
  streak int not null default 0,
  max_streak int not null default 0,
  total_time numeric not null default 0,
  total_time_correct numeric not null default 0,
  rank int,
  prev_rank int,
  mid_rank int,
  kicked boolean not null default false,
  last_seen timestamptz not null default now(),
  joined_at timestamptz not null default clock_timestamp(),
  unique (game_id, student_id)
);
create index if not exists players_game_idx on public.players (game_id);

create table if not exists public.answers (
  id bigserial primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  q_pos int not null,
  q_idx int not null,
  option text not null check (option in ('A', 'B', 'C', 'D')),
  received_at timestamptz not null default clock_timestamp(),
  elapsed numeric not null,
  correct boolean,
  points int,
  streak_after int,
  unique (player_id, q_pos)            -- una sola respuesta por jugador por pregunta
);
create index if not exists answers_game_pos_idx on public.answers (game_id, q_pos);

create table if not exists public.question_results (
  game_id uuid not null references public.games(id) on delete cascade,
  q_pos int not null,
  q_idx int not null,
  skipped boolean not null default false,
  counts jsonb not null default '{}',
  correct_letter text,
  correct_n int not null default 0,
  answered_n int not null default 0,
  players_n int not null default 0,
  closed_at timestamptz not null default now(),
  primary key (game_id, q_pos)
);

create table if not exists public.team_results (
  team_id uuid not null references public.teams(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  q_pos int not null,
  points int not null,
  perfect boolean not null,
  primary key (team_id, q_pos)
);

create table if not exists public.badges (
  id bigserial primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  class_id uuid not null references public.classes(id) on delete cascade,
  kind text not null check (kind in ('fuego', 'rapido', 'remontada', 'perfecto', 'estratega')),
  awarded_at timestamptz not null default now()
);

create table if not exists public.hall_of_fame (
  id bigserial primary key,
  class_id uuid not null references public.classes(id) on delete cascade,
  kind text not null check (kind in ('week', 'month')),
  period_start date not null,
  period_end date not null,
  student_id uuid references public.students(id) on delete set null,
  name text not null,
  avatar text not null,
  points int not null,
  correct int not null,
  created_at timestamptz not null default now(),
  unique (class_id, kind, period_start)
);

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  name text not null,
  starts_on date not null,
  ends_on date not null,
  closed_at timestamptz,
  result jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  RLS: todo cerrado; solo `games` se puede leer (para Realtime).
-- ---------------------------------------------------------------------
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.question_sets enable row level security;
alter table public.questions enable row level security;
alter table public.games enable row level security;
alter table public.game_secrets enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.answers enable row level security;
alter table public.question_results enable row level security;
alter table public.team_results enable row level security;
alter table public.badges enable row level security;
alter table public.hall_of_fame enable row level security;
alter table public.seasons enable row level security;

drop policy if exists games_read on public.games;
create policy games_read on public.games for select to anon, authenticated using (true);

-- La tabla `games` no guarda secretos ni respuestas, pero aun así
-- solo dejamos leer las columnas necesarias para el aviso en tiempo real.
revoke all on public.games from anon, authenticated;
grant select (id, status, q_pos, version, paused_at, q_started_at, q_duration, paused_total) on public.games to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.games;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------------
--  Utilidades privadas
-- ---------------------------------------------------------------------
create or replace function private.today_mx() returns date
language sql stable as $$ select (now() at time zone 'America/Mexico_City')::date $$;

create or replace function private.week_start(d date) returns date
language sql immutable as $$ select d - (extract(isodow from d)::int - 1) $$;

create or replace function private.period_bounds(p_period text, p_ref date, out d1 date, out d2 date)
language plpgsql immutable as $$
begin
  if p_period = 'day' then d1 := p_ref; d2 := p_ref;
  elsif p_period = 'week' then d1 := private.week_start(p_ref); d2 := d1 + 6;
  elsif p_period = 'month' then d1 := date_trunc('month', p_ref)::date; d2 := (date_trunc('month', p_ref) + interval '1 month - 1 day')::date;
  else raise exception 'Periodo inválido';
  end if;
end $$;

create or replace function private.rand_code(n int, alphabet text) returns text
language plpgsql volatile as $$
declare s text := ''; i int;
begin
  for i in 1..n loop
    s := s || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return s;
end $$;

create or replace function private.normalize(t text) returns text
language sql immutable as $$
  select lower(translate(coalesce(t, ''), 'ÁÉÍÓÚÜÑáéíóúüñ0134@$', 'AEIOUUNaeiouunoiaeas'))
$$;

-- Filtro sencillo de groserías (nombres de equipo y de alumno)
create or replace function private.has_bad_words(t text) returns boolean
language sql immutable as $$
  select private.normalize(t) ~ ('(^|[^a-z])(' ||
    'puto|puta|putos|putas|pendej|verga|vergas|chinga|chingad|culer|culo|mierda|cabron|cabrona|joto|jotos|' ||
    'marica|maricon|panocha|pucha|mamad|mamon|ojete|culiao|zorra|perra|naco|nacos|idiota|imbecil|estupid|' ||
    'pito|pitos|coger|cogid|nalgas|teta|tetas|chichi|sexo|porno|nazi|hitler|fuck|shit|bitch|dick|pussy|ass' ||
    ')')
$$;

create or replace function private.assert_host(p_game uuid, p_host uuid) returns public.games
language plpgsql as $$
declare g public.games;
begin
  if not exists (select 1 from public.game_secrets s where s.game_id = p_game and s.host_token = p_host) then
    raise exception 'No autorizado: solo el anfitrión puede controlar esta partida';
  end if;
  select * into g from public.games where id = p_game for update;
  return g;
end $$;

create or replace function private.teacher_id(p_token uuid) returns uuid
language plpgsql stable as $$
declare v uuid;
begin
  select id into v from public.teachers where token = p_token;
  if v is null then raise exception 'Clave de profesor no válida'; end if;
  return v;
end $$;

create or replace function private.assert_class(p_token uuid, p_class uuid) returns public.classes
language plpgsql stable as $$
declare c public.classes;
begin
  select * into c from public.classes where id = p_class and teacher_id = private.teacher_id(p_token);
  if c.id is null then raise exception 'Esa clase no es tuya'; end if;
  return c;
end $$;

create or replace function private.player_auth(p_player uuid, p_token uuid) returns public.players
language plpgsql as $$
declare p public.players;
begin
  select * into p from public.players where id = p_player and token = p_token;
  if p.id is null then raise exception 'Sesión de jugador no válida'; end if;
  return p;
end $$;

create or replace function private.order_letters(p_shuffle boolean) returns jsonb
language sql volatile as $$
  select case when p_shuffle
    then (select jsonb_agg(l order by random()) from unnest(array['A','B','C','D']) l)
    else '["A","B","C","D"]'::jsonb end
$$;

-- Orden de preguntas de la partida (conserva las ya jugadas)
create or replace function private.build_order(g public.games) returns jsonb
language plpgsql volatile as $$
declare
  v_played jsonb := '[]';
  v_new jsonb;
begin
  if g.q_pos >= 0 then
    select coalesce(jsonb_agg(e order by o), '[]') into v_played
    from jsonb_array_elements(g.q_order) with ordinality t(e, o) where o <= g.q_pos + 1;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('idx', q.idx, 'order', private.order_letters(coalesce((g.settings->>'shuffle')::boolean, true))) order by q.idx), '[]')
    into v_new
  from public.questions q
  where q.set_id = g.set_id
    and (not q.is_chain or coalesce((g.settings->>'chain')::boolean, true))
    and not exists (select 1 from jsonb_array_elements(v_played) e where (e->>'idx')::int = q.idx);
  return v_played || v_new;
end $$;

create or replace function private.remaining(g public.games) returns numeric
language sql stable as $$
  select case when g.q_started_at is null then 0 else
    g.q_duration - (extract(epoch from (now() - g.q_started_at)) - g.paused_total
      - case when g.paused_at is not null then extract(epoch from (now() - g.paused_at)) else 0 end)
  end
$$;

create or replace function private.rank_players(p_game uuid) returns void
language sql as $$
  with r as (
    select id, row_number() over (
      order by score desc, correct_count desc,
        case when answered_count > 0 then total_time / answered_count else 1e9 end, joined_at) rn
    from public.players where game_id = p_game and not kicked)
  update public.players p set prev_rank = p.rank, rank = r.rn from r where p.id = r.id;
$$;

create or replace function private.rank_teams(p_game uuid) returns void
language sql as $$
  with r as (
    select id, row_number() over (order by score desc, perfect_count desc, created_at) rn
    from public.teams where game_id = p_game)
  update public.teams t set prev_rank = t.rank, rank = r.rn from r where t.id = r.id;
$$;

create or replace function private.open_question(p_game uuid, p_pos int) returns void
language sql as $$
  update public.games set
    status = 'question', q_pos = p_pos, q_started_at = now(),
    q_duration = coalesce((settings->>'time')::numeric, 30),
    paused_at = null, paused_total = 0, revealed_at = null, version = version + 1
  where id = p_game;
$$;

-- ---------------------------------------------------------------------
--  Rankings acumulados (solo partidas individuales terminadas)
-- ---------------------------------------------------------------------
create or replace function private.ranking_rows(p_class uuid, d1 date, d2 date)
returns table (student_id uuid, name text, avatar text, list_number text, points bigint, correct bigint,
               answered bigint, questions bigint, avg_time numeric, games bigint, pos bigint)
language sql stable as $$
  with base as (
    select p.student_id,
           sum(p.score)::bigint points,
           sum(p.correct_count)::bigint correct,
           sum(p.answered_count)::bigint answered,
           sum(g.closed_count)::bigint questions,
           sum(p.total_time) tt,
           count(distinct g.id)::bigint games
    from public.players p
    join public.games g on g.id = p.game_id
    join public.classes c on c.id = g.class_id
    where g.class_id = p_class and g.mode = 'individual' and g.status = 'final'
      and p.student_id is not null and not p.kicked
      and g.created_at >= c.ranking_reset_at
      and g.local_date between d1 and d2
    group by p.student_id)
  select b.student_id, s.full_name, s.avatar, s.list_number, b.points, b.correct, b.answered, b.questions,
         round(case when b.answered > 0 then b.tt / b.answered else null end, 2),
         b.games,
         row_number() over (order by b.points desc, b.correct desc, case when b.answered > 0 then b.tt / b.answered else 1e9 end, s.full_name)
  from base b join public.students s on s.id = b.student_id
$$;

-- Guarda en el Salón de la fama a los ganadores de semanas y meses ya cerrados
create or replace function private.close_periods(p_class uuid) returns void
language plpgsql as $$
declare
  v_today date := private.today_mx();
  v_reset timestamptz;
  r record;
  w record;
begin
  select ranking_reset_at into v_reset from public.classes where id = p_class;
  for r in
    select distinct private.week_start(local_date) ws from public.games
    where class_id = p_class and mode = 'individual' and status = 'final' and created_at >= v_reset
  loop
    if r.ws + 6 < v_today and not exists (select 1 from public.hall_of_fame where class_id = p_class and kind = 'week' and period_start = r.ws) then
      select * into w from private.ranking_rows(p_class, r.ws, r.ws + 6) where pos = 1;
      if w.student_id is not null then
        insert into public.hall_of_fame (class_id, kind, period_start, period_end, student_id, name, avatar, points, correct)
        values (p_class, 'week', r.ws, r.ws + 6, w.student_id, w.name, w.avatar, w.points, w.correct)
        on conflict do nothing;
      end if;
    end if;
  end loop;
  for r in
    select distinct date_trunc('month', local_date)::date ms from public.games
    where class_id = p_class and mode = 'individual' and status = 'final' and created_at >= v_reset
  loop
    if (r.ms + interval '1 month')::date <= v_today and not exists (select 1 from public.hall_of_fame where class_id = p_class and kind = 'month' and period_start = r.ms) then
      select * into w from private.ranking_rows(p_class, r.ms, (r.ms + interval '1 month - 1 day')::date) where pos = 1;
      if w.student_id is not null then
        insert into public.hall_of_fame (class_id, kind, period_start, period_end, student_id, name, avatar, points, correct)
        values (p_class, 'month', r.ms, (r.ms + interval '1 month - 1 day')::date, w.student_id, w.name, w.avatar, w.points, w.correct)
        on conflict do nothing;
      end if;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
--  Insignias al terminar la partida
-- ---------------------------------------------------------------------
create or replace function private.award_badges(p_game uuid) returns void
language plpgsql as $$
declare
  g public.games;
  v_max int; v_best numeric; v_imp int;
  v_hard int[];
begin
  select * into g from public.games where id = p_game;
  if exists (select 1 from public.badges where game_id = p_game) then return; end if;

  -- 🔥 Racha de fuego (mínimo 5)
  select max(max_streak) into v_max from public.players where game_id = p_game and not kicked;
  if v_max >= 5 then
    insert into public.badges (game_id, player_id, student_id, class_id, kind)
    select p_game, id, student_id, g.class_id, 'fuego' from public.players
    where game_id = p_game and not kicked and max_streak = v_max;
  end if;

  -- ⚡ El más rápido (mínimo 5 aciertos)
  select min(total_time_correct / correct_count) into v_best from public.players
  where game_id = p_game and not kicked and correct_count >= 5;
  if v_best is not null then
    insert into public.badges (game_id, player_id, student_id, class_id, kind)
    select p_game, id, student_id, g.class_id, 'rapido' from public.players
    where game_id = p_game and not kicked and correct_count >= 5 and total_time_correct / correct_count = v_best;
  end if;

  -- 🚀 Gran remontada (lugar en la pregunta 5 vs. final)
  select max(mid_rank - rank) into v_imp from public.players where game_id = p_game and not kicked and mid_rank is not null;
  if v_imp > 0 then
    insert into public.badges (game_id, player_id, student_id, class_id, kind)
    select p_game, id, student_id, g.class_id, 'remontada' from public.players
    where game_id = p_game and not kicked and mid_rank - rank = v_imp;
  end if;

  -- 🎯 Perfecto (todas correctas, mínimo 10)
  if g.closed_count >= 10 then
    insert into public.badges (game_id, player_id, student_id, class_id, kind)
    select p_game, id, student_id, g.class_id, 'perfecto' from public.players
    where game_id = p_game and not kicked and correct_count = g.closed_count;
  end if;

  -- 🧠 Estratega: acertó las 3 preguntas que el grupo falló más
  if g.closed_count >= 3 then
    select array_agg(q_pos) into v_hard from (
      select q_pos from public.question_results
      where game_id = p_game and not skipped and players_n > 0
      order by correct_n::numeric / players_n, q_pos limit 3) t;
    insert into public.badges (game_id, player_id, student_id, class_id, kind)
    select p_game, p.id, p.student_id, g.class_id, 'estratega' from public.players p
    where p.game_id = p_game and not p.kicked
      and (select count(*) from public.answers a where a.player_id = p.id and a.correct and a.q_pos = any (v_hard)) = 3;
  end if;
end $$;

create or replace function private.finish_game(p_game uuid) returns void
language plpgsql as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game;
  if g.status = 'final' then return; end if;
  update public.games set status = 'final', ended_at = now(), paused_at = null, version = version + 1 where id = p_game;
  perform private.award_badges(p_game);
  perform private.close_periods(g.class_id);
end $$;

-- =====================================================================
--  RPC públicas
-- =====================================================================

create or replace function public.server_now() returns timestamptz
language sql stable as $$ select now() $$;

-- ---------------------------- Profesor --------------------------------
create or replace function public.create_teacher(p_name text default 'Profesor')
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare t public.teachers;
begin
  insert into public.teachers (name) values (coalesce(nullif(trim(p_name), ''), 'Profesor')) returning * into t;
  return jsonb_build_object('id', t.id, 'token', t.token, 'name', t.name);
end $$;

create or replace function public.teacher_info(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_id uuid := private.teacher_id(p_token);
begin
  return jsonb_build_object(
    'teacher', (select jsonb_build_object('id', id, 'name', name) from public.teachers where id = v_id),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code,
        'students', (select count(*) from public.students s where s.class_id = c.id),
        'games', (select count(*) from public.games g where g.class_id = c.id and g.status = 'final')) order by c.created_at)
      from public.classes c where c.teacher_id = v_id), '[]'),
    'seasons', coalesce((select jsonb_agg(to_jsonb(s) - 'teacher_id' order by s.starts_on desc) from public.seasons s where s.teacher_id = v_id), '[]'),
    'sets', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'n', (select count(*) from public.questions q where q.set_id = qs.id))) from public.question_sets qs), '[]')
  );
end $$;

create or replace function public.create_class(p_token uuid, p_name text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_id uuid := private.teacher_id(p_token); v_code text; c public.classes;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Escribe el nombre de la clase'; end if;
  loop
    v_code := private.rand_code(6, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
    exit when not exists (select 1 from public.classes where code = v_code);
  end loop;
  insert into public.classes (teacher_id, name, code) values (v_id, trim(p_name), v_code) returning * into c;
  return to_jsonb(c) - 'teacher_id';
end $$;

create or replace function public.rename_class(p_token uuid, p_class uuid, p_name text)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_class(p_token, p_class);
  update public.classes set name = trim(p_name) where id = p_class;
end $$;

create or replace function public.delete_class(p_token uuid, p_class uuid)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_class(p_token, p_class);
  delete from public.classes where id = p_class;
end $$;

create or replace function public.class_students(p_token uuid, p_class uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_class(p_token, p_class);
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'full_name', s.full_name, 'list_number', s.list_number,
      'avatar', s.avatar, 'games', (select count(*) from public.players p where p.student_id = s.id)) order by s.full_name)
    from public.students s where s.class_id = p_class), '[]');
end $$;

create or replace function public.update_student(p_token uuid, p_student uuid, p_name text, p_list text, p_avatar text)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_class uuid;
begin
  select class_id into v_class from public.students where id = p_student;
  perform private.assert_class(p_token, v_class);
  update public.students set full_name = trim(p_name), list_number = trim(p_list), avatar = coalesce(p_avatar, avatar) where id = p_student;
  update public.players set name = trim(p_name), avatar = coalesce(p_avatar, avatar) where student_id = p_student;
end $$;

create or replace function public.delete_student(p_token uuid, p_student uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_class uuid;
begin
  select class_id into v_class from public.students where id = p_student;
  perform private.assert_class(p_token, v_class);
  delete from public.students where id = p_student;
end $$;

-- Une dos registros duplicados: los puntos del que se borra pasan al que se queda
create or replace function public.merge_students(p_token uuid, p_keep uuid, p_remove uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_c1 uuid; v_c2 uuid; r record; v_keep_player uuid;
begin
  select class_id into v_c1 from public.students where id = p_keep;
  select class_id into v_c2 from public.students where id = p_remove;
  if v_c1 is null or v_c1 <> v_c2 or p_keep = p_remove then raise exception 'Elige dos alumnos distintos de la misma clase'; end if;
  perform private.assert_class(p_token, v_c1);
  for r in select * from public.players where student_id = p_remove loop
    select id into v_keep_player from public.players where game_id = r.game_id and student_id = p_keep;
    if v_keep_player is null then
      update public.players set student_id = p_keep where id = r.id;
    else
      -- jugó dos veces la misma partida: se queda el de más puntos
      if r.score > (select score from public.players where id = v_keep_player) then
        update public.players set student_id = null where id = v_keep_player;
        update public.players set student_id = p_keep where id = r.id;
      else
        update public.players set student_id = null where id = r.id;
      end if;
    end if;
  end loop;
  update public.badges set student_id = p_keep where student_id = p_remove;
  update public.hall_of_fame set student_id = p_keep where student_id = p_remove;
  delete from public.students where id = p_remove;
end $$;

create or replace function public.reset_rankings(p_token uuid, p_class uuid)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_class(p_token, p_class);
  perform private.close_periods(p_class);   -- lo ya cerrado queda en el Salón de la fama
  update public.classes set ranking_reset_at = now() where id = p_class;
end $$;

-- ------------------------------ Alumnos -------------------------------
create or replace function public.find_game(p_pin text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare g public.games; c public.classes;
begin
  select * into g from public.games where pin = trim(p_pin) and status <> 'final' and created_at > now() - interval '18 hours'
  order by created_at desc limit 1;
  if g.id is null then raise exception 'No encontramos una partida activa con ese PIN'; end if;
  select * into c from public.classes where id = g.class_id;
  return jsonb_build_object('game_id', g.id, 'pin', g.pin, 'mode', g.mode, 'status', g.status,
    'class', jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code),
    'students', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'full_name', s.full_name, 'avatar', s.avatar) order by s.full_name)
      from public.students s where s.class_id = c.id), '[]'));
end $$;

create or replace function public.register_student(p_class uuid, p_name text, p_list text, p_avatar text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); s public.students;
begin
  if v_name !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ.''-]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ][A-Za-zÁÉÍÓÚÜÑáéíóúüñ.''-]*)+$' then
    raise exception 'Escribe tu nombre real: nombre y primer apellido';
  end if;
  if private.has_bad_words(v_name) then raise exception 'Ese nombre no está permitido'; end if;
  if trim(coalesce(p_list, '')) !~ '^[0-9A-Za-z-]{1,12}$' then raise exception 'Escribe tu número de lista o número de cuenta'; end if;
  if exists (select 1 from public.students where class_id = p_class and list_number = trim(p_list)) then
    raise exception 'Ese número ya está registrado. Usa "Ya me registré" o pide ayuda a tu profesor';
  end if;
  insert into public.students (class_id, full_name, list_number, avatar)
  values (p_class, initcap(v_name), trim(p_list), coalesce(p_avatar, 'tiburon')) returning * into s;
  return to_jsonb(s);
end $$;

create or replace function public.login_student(p_class uuid, p_list text, p_student uuid default null)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare s public.students;
begin
  select * into s from public.students where class_id = p_class and list_number = trim(p_list)
    and (p_student is null or id = p_student);
  if s.id is null then raise exception 'Ese número no coincide con ningún alumno registrado'; end if;
  return to_jsonb(s);
end $$;

create or replace function public.student_set_avatar(p_student uuid, p_list text, p_avatar text)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  update public.students set avatar = p_avatar where id = p_student and list_number = trim(p_list);
  if not found then raise exception 'No autorizado'; end if;
  update public.players set avatar = p_avatar where student_id = p_student;
end $$;

create or replace function public.join_game(p_game uuid, p_student uuid, p_list text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare g public.games; s public.students; p public.players;
begin
  select * into g from public.games where id = p_game;
  if g.id is null or g.status = 'final' then raise exception 'La partida ya terminó'; end if;
  select * into s from public.students where id = p_student and list_number = trim(p_list) and class_id = g.class_id;
  if s.id is null then raise exception 'No estás registrado en esta clase'; end if;
  select * into p from public.players where game_id = p_game and student_id = p_student;
  if p.id is not null then
    if p.kicked then raise exception 'El profesor te sacó de esta partida'; end if;
    update public.players set last_seen = now(), avatar = s.avatar, name = s.full_name where id = p.id;
    return jsonb_build_object('player_id', p.id, 'token', p.token, 'recovered', true);
  end if;
  insert into public.players (game_id, student_id, name, avatar) values (p_game, s.id, s.full_name, s.avatar) returning * into p;
  return jsonb_build_object('player_id', p.id, 'token', p.token, 'recovered', false);
end $$;

create or replace function public.submit_answer(p_player uuid, p_token uuid, p_pos int, p_option text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare p public.players; g public.games; v_elapsed numeric; v_rem numeric;
begin
  p := private.player_auth(p_player, p_token);
  if p.kicked then raise exception 'El profesor te sacó de esta partida'; end if;
  select * into g from public.games where id = p.game_id;
  if g.status <> 'question' or g.q_pos <> p_pos then raise exception 'La pregunta ya cerró'; end if;
  if g.paused_at is not null then raise exception 'El juego está en pausa'; end if;
  if p_option not in ('A', 'B', 'C', 'D') then raise exception 'Opción inválida'; end if;
  v_rem := private.remaining(g);
  if v_rem <= 0 then raise exception 'Se acabó el tiempo'; end if;
  v_elapsed := greatest(0, least(g.q_duration, g.q_duration - v_rem));
  insert into public.answers (game_id, player_id, q_pos, q_idx, option, elapsed)
  values (g.id, p.id, p_pos, (g.q_order->p_pos->>'idx')::int, p_option, round(v_elapsed, 3))
  on conflict (player_id, q_pos) do nothing;
  if not found then raise exception 'Ya respondiste esta pregunta'; end if;
  update public.players set last_seen = now() where id = p.id;
  return jsonb_build_object('ok', true, 'elapsed', round(v_elapsed, 3));
end $$;

-- ------------------------------- Equipos ------------------------------
create or replace function public.create_team(p_player uuid, p_token uuid, p_name text, p_color text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare p public.players; g public.games; t public.teams; v_code text; v_name text := trim(coalesce(p_name, ''));
begin
  p := private.player_auth(p_player, p_token);
  select * into g from public.games where id = p.game_id for update;
  if g.mode <> 'equipos' then raise exception 'Esta partida es individual'; end if;
  if g.teams_locked or g.status <> 'lobby' then raise exception 'Los equipos ya están cerrados'; end if;
  if coalesce(g.settings->>'team_formation', 'ambos') = 'azar' then raise exception 'El profesor armará los equipos'; end if;
  if length(v_name) < 2 or length(v_name) > 24 then raise exception 'El nombre debe tener entre 2 y 24 letras'; end if;
  if private.has_bad_words(v_name) then raise exception 'Ese nombre de equipo no está permitido'; end if;
  if exists (select 1 from public.teams where game_id = g.id and lower(name) = lower(v_name)) then raise exception 'Ya existe un equipo con ese nombre'; end if;
  loop
    v_code := private.rand_code(4, 'ABCDEFGHJKLMNPQRSTUVWXYZ');
    exit when not exists (select 1 from public.teams where game_id = g.id and code = v_code);
  end loop;
  insert into public.teams (game_id, name, color, code) values (g.id, v_name, coalesce(p_color, '#8b5cf6'), v_code) returning * into t;
  update public.players set team_id = t.id where id = p.id;
  return jsonb_build_object('team_id', t.id, 'code', t.code);
end $$;

create or replace function public.join_team(p_player uuid, p_token uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare p public.players; g public.games; t public.teams; v_n int;
begin
  p := private.player_auth(p_player, p_token);
  select * into g from public.games where id = p.game_id for update;
  if g.teams_locked or g.status <> 'lobby' then raise exception 'Los equipos ya están cerrados'; end if;
  select * into t from public.teams where game_id = g.id and code = upper(trim(p_code));
  if t.id is null then raise exception 'No existe un equipo con ese código'; end if;
  select count(*) into v_n from public.players where team_id = t.id and not kicked;
  if v_n >= coalesce((g.settings->>'team_max')::int, 99) then raise exception 'Ese equipo ya está lleno'; end if;
  update public.players set team_id = t.id where id = p.id;
  delete from public.teams x where x.game_id = g.id and not exists (select 1 from public.players y where y.team_id = x.id);
  return jsonb_build_object('team_id', t.id);
end $$;

create or replace function public.leave_team(p_player uuid, p_token uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare p public.players; g public.games;
begin
  p := private.player_auth(p_player, p_token);
  select * into g from public.games where id = p.game_id;
  if g.teams_locked or g.status <> 'lobby' then raise exception 'Los equipos ya están cerrados'; end if;
  update public.players set team_id = null where id = p.id;
  delete from public.teams x where x.game_id = g.id and not exists (select 1 from public.players y where y.team_id = x.id);
end $$;

-- ------------------------- Estado del jugador -------------------------
create or replace function public.player_state(p_player uuid, p_token uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare
  p public.players; g public.games; q public.questions; a public.answers; qr public.question_results;
  t public.teams; tr public.team_results;
  v_item jsonb; v_order jsonb; v_q jsonb := null; v_reveal jsonb := null; v_total int; v_active int;
  v_gap int; v_team jsonb := null; v_final jsonb := null; v_week jsonb := null; w record; w2 record;
  v_teams jsonb := null; v_show boolean;
begin
  p := private.player_auth(p_player, p_token);
  update public.players set last_seen = now() where id = p.id;
  select * into g from public.games where id = p.game_id;
  v_total := jsonb_array_length(g.q_order);
  select count(*) into v_active from public.players where game_id = g.id and not kicked;

  if g.status <> 'lobby' and g.q_pos >= 0 and g.status <> 'final' then
    v_item := g.q_order->g.q_pos;
    v_order := v_item->'order';
    select * into q from public.questions where set_id = g.set_id and idx = (v_item->>'idx')::int;
    v_q := (q.public - 'opciones') || jsonb_build_object('pos', g.q_pos, 'order', v_order, 'opciones', q.public->'opciones');
    select * into a from public.answers where player_id = p.id and q_pos = g.q_pos;
    select * into qr from public.question_results where game_id = g.id and q_pos = g.q_pos;
    v_show := (qr.game_id is not null and not qr.skipped)
              or (g.status = 'question' and a.id is not null and coalesce((g.settings->>'instant_feedback')::boolean, false));
    if v_show then
      v_reveal := jsonb_build_object(
        'final', qr.game_id is not null,
        'correcta', q.key->>'correcta',
        'correcta_texto', q.public->'opciones'->>(q.key->>'correcta'),
        'mi_opcion', a.option,
        'mi_opcion_texto', case when a.id is not null then q.public->'opciones'->>a.option end,
        'acerto', coalesce(a.option = q.key->>'correcta', false),
        'puntos', coalesce(a.points, 0),
        'racha', p.streak,
        'explicacion', case when a.option = q.key->>'correcta' then q.key->>'siAcierta'
                            when a.id is null then 'No respondiste a tiempo. ¡En la siguiente sí!'
                            else q.key->'siFalla'->>a.option end,
        'dato_real', q.key->>'datoReal');
    end if;
  end if;

  if p.rank is not null and p.rank > 1 then
    select p.score - x.score into v_gap from public.players x where x.game_id = g.id and x.rank = p.rank - 1 and not x.kicked limit 1;
    v_gap := -v_gap;
  end if;

  if g.mode = 'equipos' then
    if p.team_id is not null then
      select * into t from public.teams where id = p.team_id;
      select * into tr from public.team_results where team_id = t.id and q_pos = g.q_pos;
      v_team := jsonb_build_object('id', t.id, 'name', t.name, 'color', t.color, 'code', t.code, 'score', t.score, 'rank', t.rank,
        'teams', (select count(*) from public.teams where game_id = g.id),
        'q_points', tr.points, 'perfect', tr.perfect,
        'mi_aporte', coalesce((select points from public.answers where player_id = p.id and q_pos = g.q_pos), 0),
        'members', (select jsonb_agg(jsonb_build_object('name', name, 'avatar', avatar, 'score', score) order by score desc) from public.players where team_id = t.id and not kicked));
    end if;
    if g.status = 'lobby' then
      v_teams := coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'color', x.color,
        'n', (select count(*) from public.players y where y.team_id = x.id and not y.kicked)) order by x.created_at)
        from public.teams x where x.game_id = g.id), '[]');
    end if;
  end if;

  if g.status = 'final' then
    v_final := jsonb_build_object(
      'badges', coalesce((select jsonb_agg(kind) from public.badges where player_id = p.id), '[]'),
      'questions', g.closed_count,
      'players', v_active);
    if g.mode = 'individual' and p.student_id is not null then
      select * into w from private.ranking_rows(g.class_id, private.week_start(g.local_date), private.week_start(g.local_date) + 6) where student_id = p.student_id;
      if w.student_id is not null then
        select * into w2 from private.ranking_rows(g.class_id, private.week_start(g.local_date), private.week_start(g.local_date) + 6) where pos = w.pos - 1;
        v_week := jsonb_build_object('pos', w.pos, 'points', w.points, 'gap', case when w2.student_id is not null then w2.points - w.points end);
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'server_now', now(),
    'game', jsonb_build_object('id', g.id, 'status', g.status, 'mode', g.mode, 'q_pos', g.q_pos, 'total', v_total,
      'q_started_at', g.q_started_at, 'q_duration', g.q_duration, 'paused_at', g.paused_at, 'paused_total', g.paused_total,
      'revealed_at', g.revealed_at, 'feedback', coalesce((g.settings->>'feedback')::int, 5), 'version', g.version,
      'teams_locked', g.teams_locked, 'team_formation', coalesce(g.settings->>'team_formation', 'ambos'),
      'class_code', (select code from public.classes where id = g.class_id)),
    'me', jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'score', p.score, 'rank', p.rank, 'prev_rank', p.prev_rank,
      'streak', p.streak, 'correct', p.correct_count, 'kicked', p.kicked, 'gap', v_gap, 'players', v_active, 'student_id', p.student_id),
    'question', v_q,
    'answered', a.id is not null,
    'answer', a.option,
    'reveal', v_reveal,
    'team', v_team,
    'teams', v_teams,
    'final', v_final,
    'week', v_week);
end $$;

-- ------------------------------ Anfitrión ------------------------------
create or replace function public.create_game(p_token uuid, p_class uuid, p_set text, p_mode text, p_settings jsonb)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes; v_pin text; g public.games; s public.game_secrets; v_announce jsonb := null; v_prev_ws date;
begin
  c := private.assert_class(p_token, p_class);
  if not exists (select 1 from public.question_sets where id = p_set) then raise exception 'No existe ese juego de preguntas (corre el seed)'; end if;
  loop
    v_pin := lpad(floor(random() * 1000000)::text, 6, '0');
    exit when v_pin !~ '^0' and not exists (select 1 from public.games where pin = v_pin and status <> 'final' and created_at > now() - interval '18 hours');
  end loop;
  perform private.close_periods(c.id);
  -- ¿Primera partida de la semana? Anunciar al CEO de la Semana anterior
  if not exists (select 1 from public.games where class_id = c.id and mode = 'individual'
                 and local_date >= private.week_start(private.today_mx())) then
    v_prev_ws := private.week_start(private.today_mx()) - 7;
    select jsonb_build_object('name', name, 'avatar', avatar, 'points', points, 'period_start', period_start, 'period_end', period_end)
      into v_announce from public.hall_of_fame where class_id = c.id and kind = 'week' and period_start = v_prev_ws;
  end if;
  insert into public.games (pin, class_id, set_id, mode, settings)
  values (v_pin, c.id, p_set, case when p_mode = 'equipos' then 'equipos' else 'individual' end,
    jsonb_build_object('time', 30, 'feedback', 5, 'auto', true, 'shuffle', true, 'chain', true,
      'instant_feedback', false, 'team_formation', 'ambos', 'team_max', 5) || coalesce(p_settings, '{}'))
  returning * into g;
  insert into public.game_secrets (game_id) values (g.id) returning * into s;
  return jsonb_build_object('game_id', g.id, 'pin', g.pin, 'host_token', s.host_token, 'announce_week', v_announce);
end $$;

create or replace function public.host_state(p_game uuid, p_host uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare g public.games; q public.questions; qr public.question_results; v_item jsonb; v_q jsonb := null; v_reveal jsonb := null;
  v_answered int := 0; v_active int;
begin
  if not exists (select 1 from public.game_secrets where game_id = p_game and host_token = p_host) then
    raise exception 'No autorizado: solo el anfitrión puede controlar esta partida';
  end if;
  select * into g from public.games where id = p_game;
  select count(*) into v_active from public.players where game_id = g.id and not kicked;
  if g.q_pos >= 0 and g.status <> 'lobby' and g.q_pos < jsonb_array_length(g.q_order) then
    v_item := g.q_order->g.q_pos;
    select * into q from public.questions where set_id = g.set_id and idx = (v_item->>'idx')::int;
    v_q := (q.public - 'opciones') || jsonb_build_object('pos', g.q_pos, 'order', v_item->'order', 'opciones', q.public->'opciones');
    select count(*) into v_answered from public.answers a join public.players p on p.id = a.player_id
      where a.game_id = g.id and a.q_pos = g.q_pos and not p.kicked;
    select * into qr from public.question_results where game_id = g.id and q_pos = g.q_pos;
    if qr.game_id is not null then
      v_reveal := q.key || jsonb_build_object('counts', qr.counts, 'correct_n', qr.correct_n, 'answered_n', qr.answered_n,
        'players_n', qr.players_n, 'skipped', qr.skipped);
    end if;
  end if;
  return jsonb_build_object(
    'server_now', now(),
    'game', (to_jsonb(g) - 'q_order') || jsonb_build_object('total', jsonb_array_length(g.q_order),
      'class', (select jsonb_build_object('id', id, 'name', name, 'code', code) from public.classes where id = g.class_id),
      'chain_positions', (select coalesce(jsonb_agg(o - 1), '[]') from jsonb_array_elements(g.q_order) with ordinality t(e, o)
          join public.questions qq on qq.set_id = g.set_id and qq.idx = (e->>'idx')::int where qq.is_chain)),
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar, 'score', p.score,
        'rank', p.rank, 'prev_rank', p.prev_rank, 'correct', p.correct_count, 'streak', p.streak, 'max_streak', p.max_streak,
        'answered_count', p.answered_count, 'avg_time', case when p.answered_count > 0 then round(p.total_time / p.answered_count, 2) end,
        'team_id', p.team_id, 'online', p.last_seen > now() - interval '20 seconds',
        'answered', exists (select 1 from public.answers a where a.player_id = p.id and a.q_pos = g.q_pos),
        'last_points', (select points from public.answers a where a.player_id = p.id and a.q_pos = g.q_pos),
        'badges', (select coalesce(jsonb_agg(kind), '[]') from public.badges b where b.player_id = p.id))
        order by coalesce(p.rank, 9999), p.joined_at)
      from public.players p where p.game_id = g.id and not p.kicked), '[]'),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'color', t.color, 'code', t.code,
        'score', t.score, 'rank', t.rank, 'prev_rank', t.prev_rank, 'perfect_count', t.perfect_count,
        'q_points', (select points from public.team_results r where r.team_id = t.id and r.q_pos = g.q_pos),
        'perfect', (select perfect from public.team_results r where r.team_id = t.id and r.q_pos = g.q_pos)) order by coalesce(t.rank, 999), t.created_at)
      from public.teams t where t.game_id = g.id), '[]'),
    'question', v_q,
    'answered', v_answered,
    'active', v_active,
    'reveal', v_reveal);
end $$;

create or replace function public.host_update_settings(p_game uuid, p_host uuid, p_settings jsonb)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games; v_new jsonb;
begin
  g := private.assert_host(p_game, p_host);
  v_new := g.settings || coalesce(p_settings, '{}');
  v_new := jsonb_set(v_new, '{time}', to_jsonb(least(120, greatest(10, coalesce((v_new->>'time')::int, 30)))));
  v_new := jsonb_set(v_new, '{feedback}', to_jsonb(least(20, greatest(3, coalesce((v_new->>'feedback')::int, 5)))));
  v_new := jsonb_set(v_new, '{team_max}', to_jsonb(least(20, greatest(2, coalesce((v_new->>'team_max')::int, 5)))));
  update public.games set settings = v_new, version = version + 1 where id = p_game returning * into g;
  if g.status <> 'lobby' and (p_settings ? 'chain' or p_settings ? 'shuffle') then
    update public.games set q_order = private.build_order(g) where id = p_game;
  end if;
end $$;

create or replace function public.host_kick(p_game uuid, p_host uuid, p_player uuid)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_host(p_game, p_host);
  update public.players set kicked = true, team_id = null where id = p_player and game_id = p_game;
  delete from public.teams x where x.game_id = p_game and not exists (select 1 from public.players y where y.team_id = x.id);
  update public.games set version = version + 1 where id = p_game;
end $$;

create or replace function public.host_start(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status <> 'lobby' then return; end if;
  update public.games set q_order = private.build_order(g), teams_locked = true where id = p_game;
  perform private.open_question(p_game, 0);
end $$;

create or replace function public.host_pause(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status = 'question' and g.paused_at is null then
    update public.games set paused_at = now(), version = version + 1 where id = p_game;
  end if;
end $$;

create or replace function public.host_resume(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.paused_at is not null then
    update public.games set paused_total = paused_total + extract(epoch from (now() - paused_at)), paused_at = null, version = version + 1 where id = p_game;
  end if;
end $$;

create or replace function public.host_add_time(p_game uuid, p_host uuid, p_seconds int default 10)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status = 'question' then
    update public.games set q_duration = q_duration + least(greatest(p_seconds, 1), 60), version = version + 1 where id = p_game;
  end if;
end $$;

-- Cierra la pregunta y calcula los puntos (fórmula de la sección 4)
create or replace function public.host_close_question(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  g public.games; v_idx int; v_correct text; v_T numeric; p record; a public.answers;
  v_streak int; v_base numeric; v_mult numeric; v_pts int; t record; v_members int; v_connected int; v_ok int;
  v_sum numeric; v_perfect boolean; v_tpts int; v_counts jsonb; v_cn int; v_an int; v_pn int;
begin
  g := private.assert_host(p_game, p_host);
  if g.status <> 'question' then return; end if;
  if g.paused_at is not null then
    g.paused_total := g.paused_total + extract(epoch from (now() - g.paused_at));
    update public.games set paused_total = g.paused_total, paused_at = null where id = p_game;
  end if;
  v_idx := (g.q_order->g.q_pos->>'idx')::int;
  select key->>'correcta' into v_correct from public.questions where set_id = g.set_id and idx = v_idx;
  v_T := g.q_duration;

  for p in select * from public.players where game_id = p_game and not kicked order by joined_at for update loop
    select * into a from public.answers where player_id = p.id and q_pos = g.q_pos;
    if a.id is not null and a.option = v_correct then
      v_streak := p.streak + 1;
      v_base := round(1000 * (1 - (least(greatest(a.elapsed, 0), v_T) / v_T) / 2));
      v_mult := 1 + least(0.10 * (v_streak - 1), 0.50);
      v_pts := round(v_base * v_mult)::int;
      update public.answers set correct = true, points = v_pts, streak_after = v_streak where id = a.id;
      update public.players set score = score + v_pts, correct_count = correct_count + 1, streak = v_streak,
        max_streak = greatest(max_streak, v_streak), total_time = total_time + a.elapsed,
        total_time_correct = total_time_correct + a.elapsed, answered_count = answered_count + 1
      where id = p.id;
    elsif a.id is not null then
      update public.answers set correct = false, points = 0, streak_after = 0 where id = a.id;
      update public.players set streak = 0, total_time = total_time + a.elapsed, answered_count = answered_count + 1 where id = p.id;
    else
      update public.players set streak = 0 where id = p.id;
    end if;
  end loop;

  perform private.rank_players(p_game);
  update public.games set closed_count = closed_count + 1 where id = p_game returning closed_count into g.closed_count;
  if g.closed_count = 5 then
    update public.players set mid_rank = rank where game_id = p_game and not kicked;
  end if;

  select coalesce(jsonb_object_agg(option, n), '{}'), coalesce(sum(n) filter (where option = v_correct), 0), coalesce(sum(n), 0)
    into v_counts, v_cn, v_an
  from (select a2.option, count(*) n from public.answers a2 join public.players pp on pp.id = a2.player_id
        where a2.game_id = p_game and a2.q_pos = g.q_pos and not pp.kicked group by a2.option) x;
  select count(*) into v_pn from public.players where game_id = p_game and not kicked;
  insert into public.question_results (game_id, q_pos, q_idx, counts, correct_letter, correct_n, answered_n, players_n)
  values (p_game, g.q_pos, v_idx, v_counts, v_correct, v_cn, v_an, v_pn)
  on conflict (game_id, q_pos) do nothing;

  -- Equipos: promedio de puntos de los integrantes (+20 % si todos los conectados aciertan)
  if g.mode = 'equipos' then
    for t in select * from public.teams where game_id = p_game loop
      select count(*),
             count(*) filter (where pp.last_seen > now() - interval '45 seconds'),
             count(*) filter (where pp.last_seen > now() - interval '45 seconds' and aa.correct),
             coalesce(sum(coalesce(aa.points, 0)), 0)
        into v_members, v_connected, v_ok, v_sum
      from public.players pp left join public.answers aa on aa.player_id = pp.id and aa.q_pos = g.q_pos
      where pp.team_id = t.id and not pp.kicked;
      if v_members = 0 then continue; end if;
      v_perfect := v_connected > 0 and v_ok = v_connected;
      v_tpts := round((v_sum / v_members) * case when v_perfect then 1.2 else 1 end)::int;
      insert into public.team_results (team_id, game_id, q_pos, points, perfect) values (t.id, p_game, g.q_pos, v_tpts, v_perfect)
      on conflict do nothing;
      update public.teams set score = score + v_tpts, perfect_count = perfect_count + case when v_perfect then 1 else 0 end where id = t.id;
    end loop;
    perform private.rank_teams(p_game);
  end if;

  update public.games set status = 'reveal', revealed_at = now(), version = version + 1 where id = p_game;
end $$;

create or replace function public.host_show_leaderboard(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status <> 'reveal' then return; end if;
  if now() < g.revealed_at + make_interval(secs => coalesce((g.settings->>'feedback')::int, 5)) then
    raise exception 'Espera el tiempo mínimo de retroalimentación';
  end if;
  update public.games set status = 'leaderboard', version = version + 1 where id = p_game;
end $$;

create or replace function public.host_next(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status not in ('reveal', 'leaderboard') then return; end if;
  if g.status = 'reveal' and now() < g.revealed_at + make_interval(secs => coalesce((g.settings->>'feedback')::int, 5)) then
    raise exception 'Espera el tiempo mínimo de retroalimentación';
  end if;
  if g.q_pos + 1 >= jsonb_array_length(g.q_order) then
    perform private.finish_game(p_game);
  else
    perform private.open_question(p_game, g.q_pos + 1);
  end if;
end $$;

create or replace function public.host_skip(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status = 'question' then
    delete from public.answers where game_id = p_game and q_pos = g.q_pos;
    insert into public.question_results (game_id, q_pos, q_idx, skipped)
    values (p_game, g.q_pos, (g.q_order->g.q_pos->>'idx')::int, true) on conflict do nothing;
  elsif g.status not in ('reveal', 'leaderboard') then
    return;
  end if;
  if g.q_pos + 1 >= jsonb_array_length(g.q_order) then
    perform private.finish_game(p_game);
  else
    perform private.open_question(p_game, g.q_pos + 1);
  end if;
end $$;

create or replace function public.host_end(p_game uuid, p_host uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare g public.games;
begin
  g := private.assert_host(p_game, p_host);
  if g.status = 'question' then
    delete from public.answers where game_id = p_game and q_pos = g.q_pos;
  end if;
  perform private.finish_game(p_game);
end $$;

create or replace function public.host_random_teams(p_game uuid, p_host uuid, p_size int)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  g public.games; v_ids uuid[]; v_n int; v_teams int; i int; v_team uuid; v_code text;
  v_names text[] := array['Rojo','Azul','Amarillo','Verde','Morado','Naranja','Rosa','Turquesa','Café','Gris','Lima','Índigo'];
  v_colors text[] := array['#e21b3c','#1368ce','#d89e00','#26890c','#8b5cf6','#f97316','#ec4899','#14b8a6','#92400e','#64748b','#84cc16','#4f46e5'];
  v_new uuid[] := '{}';
  v_used int;
begin
  g := private.assert_host(p_game, p_host);
  if g.status <> 'lobby' then raise exception 'Solo se pueden armar equipos antes de empezar'; end if;
  p_size := greatest(2, least(coalesce(p_size, 4), 20));
  if coalesce(g.settings->>'team_formation', 'ambos') = 'azar' then
    update public.players set team_id = null where game_id = p_game;
    delete from public.teams where game_id = p_game;
  end if;
  select array_agg(id order by random()) into v_ids from public.players where game_id = p_game and not kicked and team_id is null;
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n = 0 then return; end if;
  v_teams := ceil(v_n::numeric / p_size);
  select count(*) into v_used from public.teams where game_id = p_game;
  for i in 1..v_teams loop
    loop
      v_code := private.rand_code(4, 'ABCDEFGHJKLMNPQRSTUVWXYZ');
      exit when not exists (select 1 from public.teams where game_id = p_game and code = v_code);
    end loop;
    insert into public.teams (game_id, name, color, code)
    values (p_game, 'Equipo ' || v_names[1 + ((v_used + i - 1) % 12)] || case when v_used + i > 12 then ' ' || ((v_used + i - 1) / 12 + 1) else '' end,
            v_colors[1 + ((v_used + i - 1) % 12)], v_code)
    returning id into v_team;
    v_new := v_new || v_team;
  end loop;
  -- reparto balanceado (diferencia máxima de 1 integrante)
  for i in 1..v_n loop
    update public.players set team_id = v_new[1 + ((i - 1) % v_teams)] where id = v_ids[i];
  end loop;
  update public.games set version = version + 1 where id = p_game;
end $$;

create or replace function public.host_move_player(p_game uuid, p_host uuid, p_player uuid, p_team uuid)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_host(p_game, p_host);
  if p_team is not null and not exists (select 1 from public.teams where id = p_team and game_id = p_game) then
    raise exception 'Equipo inválido';
  end if;
  update public.players set team_id = p_team where id = p_player and game_id = p_game;
  delete from public.teams x where x.game_id = p_game and not exists (select 1 from public.players y where y.team_id = x.id);
  update public.games set version = version + 1 where id = p_game;
end $$;

create or replace function public.host_lock_teams(p_game uuid, p_host uuid, p_locked boolean)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  perform private.assert_host(p_game, p_host);
  update public.games set teams_locked = p_locked, version = version + 1 where id = p_game;
end $$;

-- ----------------------------- Reportes -------------------------------
create or replace function private.report_rows(p_games uuid[])
returns jsonb language sql stable as $$
  with qr as (
    select r.*, g.set_id, q.public, q.key
    from public.question_results r
    join public.games g on g.id = r.game_id
    join public.questions q on q.set_id = g.set_id and q.idx = r.q_idx
    where r.game_id = any (p_games) and not r.skipped and r.players_n > 0),
  per_q as (
    select set_id, q_idx, min(public->>'empresa') empresa, min(public->>'tema') tema, min(public->>'pregunta') pregunta,
      min(key->>'correcta') correcta, min(key->>'repaso') repaso, (array_agg(public->'opciones'))[1] opciones,
      sum(correct_n) correct_n, sum(players_n) players_n, sum(answered_n) answered_n,
      jsonb_build_object(
        'A', sum(coalesce((counts->>'A')::int, 0)), 'B', sum(coalesce((counts->>'B')::int, 0)),
        'C', sum(coalesce((counts->>'C')::int, 0)), 'D', sum(coalesce((counts->>'D')::int, 0))) counts
    from qr group by set_id, q_idx)
  select coalesce(jsonb_agg(jsonb_build_object(
      'q_idx', q_idx, 'empresa', empresa, 'tema', tema, 'pregunta', pregunta, 'correcta', correcta, 'repaso', repaso,
      'opciones', opciones, 'pct', round(100.0 * correct_n / players_n), 'correct_n', correct_n, 'players_n', players_n,
      'answered_n', answered_n, 'counts', counts) order by 100.0 * correct_n / players_n, q_idx), '[]')
  from per_q
$$;

create or replace function public.game_report(p_game uuid, p_host uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
begin
  if not exists (select 1 from public.game_secrets where game_id = p_game and host_token = p_host) then
    raise exception 'No autorizado';
  end if;
  return jsonb_build_object('questions', private.report_rows(array[p_game]));
end $$;

create or replace function public.period_report(p_token uuid, p_class uuid, p_period text, p_ref date default null)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare b record; v_games uuid[];
begin
  perform private.assert_class(p_token, p_class);
  select * into b from private.period_bounds(p_period, coalesce(p_ref, private.today_mx()));
  select array_agg(id) into v_games from public.games where class_id = p_class and status = 'final' and local_date between b.d1 and b.d2;
  return jsonb_build_object('d1', b.d1, 'd2', b.d2, 'games', coalesce(array_length(v_games, 1), 0),
    'questions', private.report_rows(coalesce(v_games, '{}')));
end $$;

-- ----------------------------- Rankings -------------------------------
create or replace function private.class_by_code(p_code text) returns public.classes
language plpgsql stable as $$
declare c public.classes;
begin
  select * into c from public.classes where code = upper(trim(p_code));
  if c.id is null then raise exception 'No existe una clase con ese código'; end if;
  return c;
end $$;

create or replace function public.get_ranking(p_code text, p_period text, p_ref date default null)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes; b record;
begin
  c := private.class_by_code(p_code);
  perform private.close_periods(c.id);
  select * into b from private.period_bounds(p_period, coalesce(p_ref, private.today_mx()));
  return jsonb_build_object('class', jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code),
    'period', p_period, 'd1', b.d1, 'd2', b.d2, 'today', private.today_mx(),
    'rows', coalesce((select jsonb_agg(to_jsonb(r) order by r.pos) from private.ranking_rows(c.id, b.d1, b.d2) r), '[]'),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'code', x.code) order by x.name)
      from public.classes x where x.teacher_id = c.teacher_id), '[]'));
end $$;

create or replace function private.group_rows(p_teacher uuid, d1 date, d2 date)
returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(x order by (x->>'avg_points')::numeric desc), '[]') from (
    select jsonb_build_object('class_id', c.id, 'name', c.name, 'code', c.code,
      'participants', count(distinct p.student_id),
      'avg_points', round(coalesce(sum(p.score)::numeric / nullif(count(distinct p.student_id), 0), 0)),
      'pct', round(coalesce(100.0 * sum(p.correct_count) / nullif(sum(g.closed_count), 0), 0))) x
    from public.classes c
    left join public.games g on g.class_id = c.id and g.mode = 'individual' and g.status = 'final'
      and g.local_date between d1 and d2 and g.created_at >= c.ranking_reset_at
    left join public.players p on p.game_id = g.id and p.student_id is not null and not p.kicked
    where c.teacher_id = p_teacher
    group by c.id) t
$$;

create or replace function public.get_group_ranking(p_code text, p_period text, p_ref date default null)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes; b record;
begin
  c := private.class_by_code(p_code);
  select * into b from private.period_bounds(p_period, coalesce(p_ref, private.today_mx()));
  return jsonb_build_object('d1', b.d1, 'd2', b.d2, 'rows', private.group_rows(c.teacher_id, b.d1, b.d2));
end $$;

create or replace function public.get_hall_of_fame(p_code text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes;
begin
  c := private.class_by_code(p_code);
  perform private.close_periods(c.id);
  return jsonb_build_object(
    'weeks', coalesce((select jsonb_agg(to_jsonb(h) order by period_start desc) from public.hall_of_fame h where class_id = c.id and kind = 'week'), '[]'),
    'months', coalesce((select jsonb_agg(to_jsonb(h) order by period_start desc) from public.hall_of_fame h where class_id = c.id and kind = 'month'), '[]'),
    'seasons', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'starts_on', s.starts_on, 'ends_on', s.ends_on, 'result', s.result) order by s.ends_on desc)
      from public.seasons s where s.teacher_id = c.teacher_id and s.closed_at is not null), '[]'));
end $$;

create or replace function public.get_student_profile(p_code text, p_student uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes; s public.students;
begin
  c := private.class_by_code(p_code);
  select * into s from public.students where id = p_student and class_id = c.id;
  if s.id is null then raise exception 'Alumno no encontrado'; end if;
  return jsonb_build_object('id', s.id, 'full_name', s.full_name, 'avatar', s.avatar,
    'games', (select count(*) from public.players p join public.games g on g.id = p.game_id where p.student_id = s.id and g.status = 'final'),
    'points', (select coalesce(sum(p.score), 0) from public.players p join public.games g on g.id = p.game_id where p.student_id = s.id and g.status = 'final' and g.mode = 'individual'),
    'badges', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.badges where student_id = s.id group by kind) t), '{}'),
    'titles', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'period_start', period_start, 'period_end', period_end) order by period_start desc)
      from public.hall_of_fame where student_id = s.id), '[]'));
end $$;

-- ------------------------------- Liga ---------------------------------
create or replace function private.league_tables(p_teacher uuid, d1 date, d2 date)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'individual', coalesce((select jsonb_agg(x order by (x->>'points')::bigint desc, (x->>'correct')::bigint desc) from (
      select jsonb_build_object('student_id', s.id, 'name', s.full_name, 'avatar', s.avatar, 'class', c.name,
        'points', sum(p.score), 'correct', sum(p.correct_count), 'games', count(*)) x
      from public.players p join public.games g on g.id = p.game_id
      join public.classes c on c.id = g.class_id join public.students s on s.id = p.student_id
      where c.teacher_id = p_teacher and g.mode = 'individual' and g.status = 'final' and not p.kicked
        and g.local_date between d1 and d2
      group by s.id, c.name) t), '[]'),
    'groups', private.group_rows(p_teacher, d1, d2))
$$;

create or replace function public.get_league(p_code text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare c public.classes; s public.seasons;
begin
  c := private.class_by_code(p_code);
  select * into s from public.seasons where teacher_id = c.teacher_id and closed_at is null order by starts_on desc limit 1;
  if s.id is null then return jsonb_build_object('season', null); end if;
  return jsonb_build_object('season', to_jsonb(s) - 'teacher_id', 'tables', private.league_tables(c.teacher_id, s.starts_on, s.ends_on));
end $$;

create or replace function public.create_season(p_token uuid, p_name text, p_starts date, p_ends date)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_id uuid := private.teacher_id(p_token); s public.seasons;
begin
  if p_ends < p_starts then raise exception 'La fecha de fin debe ser después del inicio'; end if;
  insert into public.seasons (teacher_id, name, starts_on, ends_on) values (v_id, trim(p_name), p_starts, p_ends) returning * into s;
  return to_jsonb(s) - 'teacher_id';
end $$;

create or replace function public.close_season(p_token uuid, p_season uuid)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_id uuid := private.teacher_id(p_token); s public.seasons; v_tables jsonb; v_result jsonb;
begin
  select * into s from public.seasons where id = p_season and teacher_id = v_id;
  if s.id is null then raise exception 'Temporada no encontrada'; end if;
  if s.closed_at is not null then return s.result; end if;
  v_tables := private.league_tables(v_id, s.starts_on, s.ends_on);
  v_result := jsonb_build_object(
    'champion', v_tables->'individual'->0,
    'group', v_tables->'groups'->0,
    'top', (select jsonb_agg(e) from (select e from jsonb_array_elements(v_tables->'individual') e limit 10) t),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n) order by n desc) from (
       select b.kind, count(*) n from public.badges b join public.games g on g.id = b.game_id
       join public.classes c on c.id = g.class_id
       where c.teacher_id = v_id and g.local_date between s.starts_on and s.ends_on group by b.kind) t), '[]'));
  update public.seasons set closed_at = now(), result = v_result where id = s.id;
  return v_result;
end $$;

-- ---------------------------------------------------------------------
--  Permisos de ejecución
-- ---------------------------------------------------------------------
revoke all on schema private from public;
revoke execute on all functions in schema private from public;
grant usage on schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
