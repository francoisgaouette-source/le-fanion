-- Un lien personnel se fait et se suit seulement par le propriétaire du groupe, comme les cellulaires (20261224_cellulaires_organisateurs.sql).
-- Remplace la règle de 20261222_invitation.sql, qui laissait aussi les organisateurs. Base d'essai seulement ; la vraie base au moment de « publie ».
create or replace function private.inv_peut_gerer(p_app text, p_groupe text, p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_app = 'fanion' and exists (select 1 from public.groupes g join public.liens l on l.group_id = g.id
    where g.id = p_groupe and l.uid = p_uid::text and l.player_id <> '' and l.player_id = g.owner)
$$;
revoke all on function private.inv_peut_gerer(text, text, uuid) from public, anon, authenticated;
