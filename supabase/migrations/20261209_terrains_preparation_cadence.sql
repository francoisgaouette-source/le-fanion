-- Préparation des cartes : trois clubs à la fois chaque minute (9 décembre 2026, pour finir le répertoire en 1 h 30 environ
-- plutôt qu'en 4 h 30). Le Worker réserve chaque club (« for update skip locked ») : jamais deux fois le même.
create or replace function prive.terrains_prep_lancer() returns void
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if (select pause from public.terrains_prep_reglage where id = 1) then return; end if;
  select count(*) into n from public.terrains_repertoire t where t.statut = 'a_verifier' and (t.data->'prep' is null
      or t.data->'prep'->>'etat' in ('en_cours', 'erreur'));
  for i in 1 .. least(n, 3) loop
    perform net.http_post(url := 'https://lefanion.ai/api/terrains/preparer', body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cle', (select decrypted_secret from vault.decrypted_secrets where name = 'terrains_prep_cle')),
      timeout_milliseconds := 120000);
  end loop;
end $$;
revoke all on function prive.terrains_prep_lancer() from public, anon, authenticated;
