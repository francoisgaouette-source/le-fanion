-- « Se désabonner » n'efface que ses propres données, jamais le groupe des autres (décision de Francois, 14 décembre 2026, n° 20).
-- Avant : le groupe du capitaine qui partait disparaissait, avec les joueurs, les parties et les invitations de toute la gang.
-- Maintenant, pour chaque groupe dont il est le propriétaire :
--   - un autre organisateur du groupe en devient le propriétaire, sinon un autre joueur qui a un compte (le plus ancien lien);
--   - personne d'autre n'a de compte dans le groupe : personne ne peut plus l'ouvrir, il est effacé (comme avant).
-- Ses propres traces partent comme avant : sa fiche n'a plus de compte, ses téléphones, avis, notes, chiffres, souvenirs, etc.
-- D'abord la base d'essai (bêta), puis la vraie base au moment de « publie ».
create or replace function public.effacer_mes_donnees(p_app text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v text := public.moi();
  mes text[];
  n_groupes int := 0;
  n_gardes int := 0;
  gr record;
  suivant text;
begin
  if v is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  mes := array(select player_id from liens where uid = v union select id from joueurs where acct = v);
  for gr in select id, owner, organizers from groupes where owner = any(mes) or owner = v loop
    -- Le successeur : un autre organisateur qui a un compte, sinon un autre joueur qui a un compte
    select j.id into suivant from joueurs j
      where j.group_id = gr.id and j.id <> all(mes) and coalesce(j.acct, '') <> '' and coalesce(j.acct, '') <> v
        and coalesce(j.acct, '') not like 'faux-%'
      order by (j.id = any(coalesce(gr.organizers, '{}'))) desc,
               (select min(l.at) from liens l where l.player_id = j.id) nulls last, j.id
      limit 1;
    if suivant is null then
      delete from groupes where id = gr.id; n_groupes := n_groupes + 1;
    else
      update groupes set owner = suivant,
        organizers = array(select distinct x from unnest(coalesce(organizers, '{}') || array[suivant]) x where x <> all(mes))
        where id = gr.id;
      n_gardes := n_gardes + 1;
    end if;
  end loop;
  -- Organisateur d'un groupe qu'il ne possède pas : il n'en est plus organisateur
  update groupes set organizers = array(select x from unnest(organizers) x where x <> all(mes)) where organizers && mes;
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
  if to_regclass('public.stats_ronde') is not null then execute 'delete from public.stats_ronde where uid = $1' using v; end if;
  return jsonb_build_object('ok', true, 'groupes_effaces', n_groupes, 'groupes_gardes', n_gardes);
end $$;
revoke all on function public.effacer_mes_donnees(text) from public, anon;
grant execute on function public.effacer_mes_donnees(text) to authenticated;
