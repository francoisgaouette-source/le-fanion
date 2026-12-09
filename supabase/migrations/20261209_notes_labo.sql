-- Laboratoire : mes notes, avec des étiquettes (demande de Francois, 9 décembre 2026).
-- Privées : chacun ne voit, n'écrit et n'efface que les siennes (uid = moi(), le compte commun). L'organisateur ne les voit pas.
-- D'abord dans la base d'essai du bêta, puis dans la vraie base au moment de « publie ».
-- « Mes données » les exporte et « Se désabonner » les efface (les deux fonctions sont refaites plus bas, avec les notes).
create table if not exists public.notes_labo (
  id uuid primary key default gen_random_uuid(),
  uid text not null default public.moi(),
  texte text not null default '' check (char_length(texte) <= 5000),
  etiquettes text[] not null default '{}' check (cardinality(etiquettes) <= 12),
  -- Le carnet de terrain : une note peut viser un terrain, et un trou de ce terrain ; elle s'affiche pendant la partie
  terrain text not null default '' check (char_length(terrain) <= 120),
  trou smallint check (trou between 1 and 27),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists notes_labo_uid on public.notes_labo (uid, modifie_le desc);
alter table public.notes_labo enable row level security;
drop policy if exists "mes notes" on public.notes_labo;
create policy "mes notes" on public.notes_labo for all to authenticated
  using (uid = public.moi()) with check (uid = public.moi());
revoke all on public.notes_labo from anon;
grant select, insert, update, delete on public.notes_labo to authenticated;

create or replace function public.mes_donnees(p_app text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v text := nullif(auth.jwt() ->> 'sub', '');
  d jsonb;
  t jsonb;
begin
  if v is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  d := jsonb_build_object(
    'mes_liens', coalesce((select jsonb_agg(to_jsonb(l)) from public.liens l where l.uid::text = v), '[]'),
    'mes_fiches_joueur', coalesce((select jsonb_agg(to_jsonb(j)) from public.joueurs j
        where j.id in (select l.player_id from public.liens l where l.uid::text = v)), '[]'),
    'mes_telephones', coalesce((select jsonb_agg(to_jsonb(x)) from public.telephones x
        where x.player_id in (select l.player_id from public.liens l where l.uid::text = v)), '[]'),
    'groupes_dont_je_suis_proprietaire', coalesce((select jsonb_agg(to_jsonb(g)) from public.groupes g where g.owner::text = v), '[]'),
    'parties_que_j_ai_creees', coalesce((select jsonb_agg(to_jsonb(p)) from public.parties p where p.owner_uid::text = v), '[]'),
    'mes_avis', coalesce((select jsonb_agg(to_jsonb(a)) from public.avis a where a.uid::text = v), '[]'),
    'mes_demandes', coalesce((select jsonb_agg(to_jsonb(q)) from public.demandes q where q.uid::text = v), '[]'),
    'mes_gratuites', coalesce((select jsonb_agg(to_jsonb(x)) from public.gratuits x where x.uid::text = v), '[]'),
    'mes_notifications', coalesce((select jsonb_agg(to_jsonb(n) - 'sub') from public.abonnements_push n where n.uid::text = v), '[]'));
  if to_regclass('public.souvenirs') is not null then
    execute 'select coalesce(jsonb_agg(to_jsonb(s)), ''[]'') from public.souvenirs s where s.auteur_uid::text = $1' into t using v;
    d := d || jsonb_build_object('mes_souvenirs', t);
  end if;
  if to_regclass('public.terrains_proposes') is not null then
    execute 'select coalesce(jsonb_agg(to_jsonb(s)), ''[]'') from public.terrains_proposes s where s.propose_uid::text = $1' into t using v;
    d := d || jsonb_build_object('mes_terrains_proposes', t);
  end if;
  if to_regclass('public.notes_labo') is not null then
    execute 'select coalesce(jsonb_agg(to_jsonb(s)), ''[]'') from public.notes_labo s where s.uid = $1' into t using v;
    d := d || jsonb_build_object('mes_notes_du_laboratoire', t);
  end if;
  return d;
end $$;
revoke all on function public.mes_donnees(text) from public, anon;
grant execute on function public.mes_donnees(text) to authenticated;

create or replace function public.effacer_mes_donnees(p_app text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v text := public.moi();
  mes text[];
  n_groupes int := 0;
begin
  if v is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  mes := array(select player_id from liens where uid = v union select id from joueurs where acct = v);
  with g as (delete from groupes where owner = any(mes) or owner = v returning 1) select count(*) into n_groupes from g;
  delete from abonnements_push where uid = v or player_id = any(mes);
  delete from telephones where player_id = any(mes);
  delete from liens where uid = v;
  delete from anciens_comptes where player_id = any(mes);
  update joueurs set acct = '', auth_email = '', data = data - 'phoneHint' - 'authEmail' where id = any(mes);
  update parties set owner_uid = '', data = jsonb_set(data, '{ownerUid}', '""') where owner_uid = v;
  delete from avis where uid = v;
  delete from demandes where uid = v;
  delete from gratuits where uid = v;
  delete from souvenirs where auteur_uid = v;
  delete from terrains_proposes where propose_uid = v;
  delete from notes_labo where uid = v;
  return jsonb_build_object('ok', true, 'groupes_effaces', n_groupes);
end $$;
revoke all on function public.effacer_mes_donnees(text) from public, anon;
grant execute on function public.effacer_mes_donnees(text) to authenticated;
