-- =====================================================================
--  0002: atiende los avisos del asesor de Supabase
--  * search_path fijo en todas las funciones auxiliares (privadas) y en server_now
--  * índices para las llaves foráneas que no tenían uno
-- =====================================================================
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'private' or (n.nspname = 'public' and p.proname = 'server_now'))
      and p.prokind = 'f'
  loop
    execute format('alter function %s set search_path = public, private', f.sig);
  end loop;
end $$;

create index if not exists badges_class_id_idx        on public.badges (class_id);
create index if not exists badges_game_id_idx         on public.badges (game_id);
create index if not exists badges_player_id_idx       on public.badges (player_id);
create index if not exists badges_student_id_idx      on public.badges (student_id);
create index if not exists classes_teacher_id_idx     on public.classes (teacher_id);
create index if not exists games_set_id_idx           on public.games (set_id);
create index if not exists hall_of_fame_student_idx   on public.hall_of_fame (student_id);
create index if not exists players_student_id_idx     on public.players (student_id);
create index if not exists players_team_id_idx        on public.players (team_id);
create index if not exists seasons_teacher_id_idx     on public.seasons (teacher_id);
create index if not exists team_results_game_id_idx   on public.team_results (game_id);
