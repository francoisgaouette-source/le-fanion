-- Se désabonner du Fanion (Francois, 8 décembre 2026) : la personne efface elle-même tout ce que Le Fanion garde à son nom.
-- D'abord dans la base d'essai du bêta, puis dans la vraie base au moment de « publie ».
--  - les groupes dont elle est propriétaire disparaissent au complet (joueurs, parties, invitations, compétitions, paris);
--  - dans les groupes des autres, sa fiche reste dans la liste de l'organisateur (son nom), mais sans lien avec son compte,
--    sans téléphone ni notifications; les parties qu'elle a créées restent au groupe, sans son identifiant;
--  - ses avis, demandes, souvenirs, terrains proposés et accès gratuits sont effacés.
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
  return jsonb_build_object('ok', true, 'groupes_effaces', n_groupes);
end $$;
revoke all on function public.effacer_mes_donnees(text) from public, anon;
grant execute on function public.effacer_mes_donnees(text) to authenticated;
