-- Le cellulaire des autres joueurs, et leur choix d'arrêter les textos, seulement pour qui organise le groupe ; chacun voit toujours les siens (Francois, dossier 5184cccc approuvé le 24 décembre 2026). Idempotente.
-- D'abord la base d'essai du bêta (xeftjlqxiztslnpxgocz) ; la vraie base demandera une décision à part, au moment de « publie ».
-- « proprio » et non « organise » : dans Le Fanion, seul le propriétaire du groupe organise (Francois, 3 décembre 2026 ;
-- isOrganizer, src/commun/etat.js). Une vieille liste d'organisateurs ne donne donc aucun numéro : l'écran ne les montrerait pas.
-- Demande 20261223_securite.sql (ma_fiche).

drop policy if exists lire on public.telephones;
create policy lire on public.telephones for select to authenticated
  using ((public.dans_groupe(group_id) and (public.proprio(group_id) or public.ma_fiche(player_id)))
         or (public.mon_numero() <> '' and e164 = public.mon_numero()));

-- Les joueurs qui ne veulent plus de textos : la liste complète pour le propriétaire ; pour un membre ordinaire, seulement sa propre fiche
create or replace function public.textos_arretes(p_group text)
returns table (player_id text, phone text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.dans_groupe(p_group), false) then raise exception 'pas_permis' using errcode = '42501'; end if;
  return query select t.player_id, t.phone from public.telephones t join private.inv_arrets a on a.e164 = '+1' || t.phone
    where t.group_id = p_group and (public.proprio(p_group) or public.ma_fiche(t.player_id));
end $$;
