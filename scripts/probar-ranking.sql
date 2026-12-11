-- Prueba del ranking semanal / CEO de la Semana.
-- Simula 3 partidas en días distintos de la misma semana (hace 2 semanas)
-- y 1 partida en la semana siguiente. Verifica sumas, CEO del Día,
-- CEO de la Semana y Salón de la fama. Borra sus datos al terminar.
-- Se puede pegar en el SQL Editor de Supabase o correr con: npm run test:ranking
create temp table if not exists resultado_prueba (n serial, ok boolean, detalle text);
truncate resultado_prueba;

do $$
declare
  t jsonb; v_tok uuid; v_class uuid; v_code text; s uuid[] := '{}'; g jsonb; v_gid uuid; v_host uuid;
  v_players uuid[]; v_ptok uuid[]; v_games uuid[] := '{}'; j jsonb; i int; k int; pos int; v_corr text; v_opt text;
  v_w1 date := private.week_start(private.today_mx()) - 14;
  v_dates date[];
  v_patron int[][];   -- patron[k][i] = 1 si el alumno i contesta todo bien en la partida k, 0 = la mitad, -1 = todo mal
  r jsonb; v_sum bigint; v_exp bigint; v_name text; v_hof jsonb;
begin
  v_dates := array[v_w1, v_w1 + 2, v_w1 + 6, v_w1 + 7];   -- lunes, miércoles, domingo | lunes siguiente
  v_patron := array[[0, 1, -1, -1],   -- partida 1 (lunes): gana alumno 2
                    [1, 0, -1, 0],    -- partida 2 (miércoles): gana alumno 1
                    [1, 0, 0, -1],    -- partida 3 (domingo): gana alumno 1
                    [-1, 0, 1, 0]];   -- partida 4 (lunes de la semana siguiente): gana alumno 3

  t := public.create_teacher('Prueba ranking'); v_tok := (t->>'token')::uuid;
  j := public.create_class(v_tok, 'Grupo de prueba ranking'); v_class := (j->>'id')::uuid; v_code := j->>'code';
  s := array[(public.register_student(v_class, 'Ana Prueba', '1', 'leon')->>'id')::uuid,
             (public.register_student(v_class, 'Beto Prueba', '2', 'buho')->>'id')::uuid,
             (public.register_student(v_class, 'Carla Prueba', '3', 'zorro')->>'id')::uuid,
             (public.register_student(v_class, 'Dani Prueba', '4', 'tiburon')->>'id')::uuid];

  for k in 1..4 loop
    g := public.create_game(v_tok, v_class, 'direccion-reyes-ponce', 'individual', '{"time":30,"feedback":3,"chain":false}');
    v_gid := (g->>'game_id')::uuid; v_host := (g->>'host_token')::uuid;
    v_players := '{}'; v_ptok := '{}';
    for i in 1..4 loop
      j := public.join_game(v_gid, s[i], i::text);
      v_players := v_players || (j->>'player_id')::uuid; v_ptok := v_ptok || (j->>'token')::uuid;
    end loop;
    perform public.host_start(v_gid, v_host);
    for pos in 0..9 loop
      select q.key->>'correcta' into v_corr from public.games gg join public.questions q on q.set_id = gg.set_id and q.idx = (gg.q_order->pos->>'idx')::int where gg.id = v_gid;
      for i in 1..4 loop
        v_opt := case when v_patron[k][i] = 1 or (v_patron[k][i] = 0 and pos % 2 = 0) then v_corr
                      else (case v_corr when 'A' then 'B' else 'A' end) end;
        perform public.submit_answer(v_players[i], v_ptok[i], pos, v_opt);
      end loop;
      perform public.host_close_question(v_gid, v_host);
      update public.games set revealed_at = now() - interval '1 minute' where id = v_gid;
      perform public.host_next(v_gid, v_host);
    end loop;
    v_games := v_games || v_gid;
  end loop;
  -- mover las partidas a sus fechas simuladas (hora de la Ciudad de México)
  for k in 1..4 loop
    update public.games set local_date = v_dates[k],
      created_at = (v_dates[k]::timestamp + interval '23 hours 59 minutes') at time zone 'America/Mexico_City'
    where id = v_games[k];
    insert into resultado_prueba (ok, detalle) values ((select status from public.games where id = v_games[k]) = 'final', format('Partida %s jugada el %s', k, v_dates[k]));
  end loop;

  -- La semana cierra el domingo 23:59 (hora de México): domingo cuenta en la semana 1, el lunes ya no
  insert into resultado_prueba (ok, detalle) values (private.week_start(v_w1 + 6) = v_w1 and private.week_start(v_w1 + 7) = v_w1 + 7,
    'Domingo 23:59 pertenece a la semana 1; el lunes siguiente abre la semana 2');

  -- Semana 1: sumas
  r := public.get_ranking(v_code, 'week', v_w1 + 3);
  for i in 1..4 loop
    select coalesce(sum(p.score), 0) into v_exp from public.players p join public.games gg on gg.id = p.game_id
      where p.student_id = s[i] and gg.local_date between v_w1 and v_w1 + 6;
    select coalesce(sum((e->>'points')::bigint), 0) into v_sum from jsonb_array_elements(r->'rows') e where (e->>'student_id')::uuid = s[i];
    insert into resultado_prueba (ok, detalle) values (v_sum = v_exp and v_sum > 0 or (v_exp = 0 and v_sum = 0), format('Semana 1, alumno %s: %s puntos (esperado %s, suma de 3 partidas)', i, v_sum, v_exp));
  end loop;
  v_name := r->'rows'->0->>'name';
  insert into resultado_prueba (ok, detalle) values (v_name = 'Ana Prueba', format('CEO de la Semana 1: %s (esperado Ana Prueba)', v_name));
  insert into resultado_prueba (ok, detalle) values ((select count(*) from public.players p join public.games gg on gg.id = p.game_id
      where gg.class_id = v_class and gg.local_date = v_w1 + 7) = 4 and jsonb_array_length(r->'rows') = 4,
    'La partida de la semana siguiente no se sumó a la semana 1');

  -- CEO del Día (lunes de la semana 1)
  r := public.get_ranking(v_code, 'day', v_w1);
  insert into resultado_prueba (ok, detalle) values (r->'rows'->0->>'name' = 'Beto Prueba', format('CEO del Día (lunes): %s (esperado Beto Prueba)', r->'rows'->0->>'name'));

  -- Semana 2
  r := public.get_ranking(v_code, 'week', v_w1 + 7);
  insert into resultado_prueba (ok, detalle) values (r->'rows'->0->>'name' = 'Carla Prueba', format('CEO de la Semana 2: %s (esperado Carla Prueba)', r->'rows'->0->>'name'));

  -- Salón de la fama (las dos semanas ya cerraron)
  v_hof := public.get_hall_of_fame(v_code);
  insert into resultado_prueba (ok, detalle) values (
    exists (select 1 from jsonb_array_elements(v_hof->'weeks') e where (e->>'period_start')::date = v_w1 and e->>'name' = 'Ana Prueba')
    and exists (select 1 from jsonb_array_elements(v_hof->'weeks') e where (e->>'period_start')::date = v_w1 + 7 and e->>'name' = 'Carla Prueba'),
    'Salón de la fama guardó a los dos CEO de la Semana');

  -- Anuncio: la primera partida de esta semana no aplica aquí (las semanas simuladas son pasadas), pero el ranking entre grupos sí
  r := public.get_group_ranking(v_code, 'week', v_w1);
  insert into resultado_prueba (ok, detalle) values ((r->'rows'->0->>'participants')::int = 4, format('Ranking entre grupos semana 1: promedio %s pts, %s %% aciertos', r->'rows'->0->>'avg_points', r->'rows'->0->>'pct'));

  -- Reinicio de semestre: el ranking queda en cero pero el Salón de la fama se conserva
  perform public.reset_rankings(v_tok, v_class);
  r := public.get_ranking(v_code, 'week', v_w1 + 3);
  v_hof := public.get_hall_of_fame(v_code);
  insert into resultado_prueba (ok, detalle) values (jsonb_array_length(r->'rows') = 0 and jsonb_array_length(v_hof->'weeks') = 2,
    'Reiniciar rankings deja el ranking en cero y conserva el Salón de la fama');

  perform public.delete_class(v_tok, v_class);
  delete from public.teachers where token = v_tok;
end $$;

select case when ok then '✔' else '✘' end as estado, detalle from resultado_prueba order by n;
