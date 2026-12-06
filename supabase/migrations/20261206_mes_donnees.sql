-- Mes données (Loi 25, etabli-reglages, 6 décembre 2026) : tout ce que l'app garde de la personne connectée, en un jsonb.
-- Appelée par les Réglages de l'app (reglages.js) et par compte.letabli.ai, avec le jeton du compte commun.
-- Même fonction pour Le Fanion (projet iuoaiambosdpsvsymupz, p_app 'fanion') et L'Échange (vdhlidlgwutlgihrypgo, 'lechange') :
-- les tables propres au golf (souvenirs, terrains_proposes) n'existent que dans Le Fanion, d'où le SQL dynamique.
-- Seulement les lignes de la personne (auth.jwt()->>'sub') : jamais les joueurs, téléphones ou parties des autres.
-- Les clés de notification (abonnements_push.sub) ne sont pas exportées.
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
  return d;
end $$;
revoke all on function public.mes_donnees(text) from public, anon;
grant execute on function public.mes_donnees(text) to authenticated;
