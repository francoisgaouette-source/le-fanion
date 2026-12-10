-- La page publique d'une ligue de club (10 décembre 2026) : ce que l'organisateur a publié, et rien d'autre
-- (la clé « public » de sa ligue : prénoms et initiales, départs, classement). Il faut le jeton du lien.
-- Base d'essai : 10 décembre 2026. Vraie base : au moment de « publie ».
create or replace function public.ligue_publique(p_jeton text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select data->'ligue'->'public' from donnees_groupe
  where p_jeton ~ '^[0-9a-f]{24}$' and data->'ligue'->>'jeton' = p_jeton limit 1
$$;
revoke all on function public.ligue_publique(text) from public;
grant execute on function public.ligue_publique(text) to anon, authenticated;
