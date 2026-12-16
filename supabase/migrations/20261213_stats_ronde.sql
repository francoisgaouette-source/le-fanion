-- Les quatre questions du Laboratoire après la ronde (décision de Francois, 13 décembre 2026, d'abord sur le bêta) :
-- roulés, coups d'approche (chips), fois dans le sable, balles perdues, pour la ronde entière. Privé : chacun ne voit que les siennes.
create table if not exists public.stats_ronde (
  uid text not null default public.moi(),
  game_id text not null check (char_length(game_id) <= 80),
  roules smallint check (roules between 0 and 99),
  chips smallint check (chips between 0 and 99),
  sable smallint check (sable between 0 and 99),
  perdues smallint check (perdues between 0 and 99),
  cree_le timestamptz not null default now(),
  primary key (uid, game_id)
);
alter table public.stats_ronde enable row level security;
drop policy if exists "mes chiffres" on public.stats_ronde;
create policy "mes chiffres" on public.stats_ronde for all to authenticated
  using (uid = public.moi()) with check (uid = public.moi());
revoke all on public.stats_ronde from anon;
grant select, insert, update, delete on public.stats_ronde to authenticated;

-- Loi 25 : « Télécharger mes données » et « Effacer mes données » les comprennent
do $m$ declare d text; begin
  d := pg_get_functiondef('public.mes_donnees(text)'::regprocedure);
  if position('stats_ronde' in d) = 0 then
    d := replace(d, '  return d;
end', '  if to_regclass(''public.stats_ronde'') is not null then
    execute ''select coalesce(jsonb_agg(to_jsonb(s)), ''''[]'''') from public.stats_ronde s where s.uid = $1'' into t using v;
    d := d || jsonb_build_object(''mes_chiffres_de_ronde'', t);
  end if;
  return d;
end');
    execute d;
  end if;
  d := pg_get_functiondef('public.effacer_mes_donnees(text)'::regprocedure);
  if position('stats_ronde' in d) = 0 then
    d := replace(d, '  delete from notes_labo where uid = v;', '  delete from notes_labo where uid = v;
  delete from stats_ronde where uid = v;');
    execute d;
  end if;
end $m$;
