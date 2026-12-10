-- Terrains : même parcours que les animations (10 décembre 2026, demande de Francois). Reçus, Banque, Création, Produits, Publiés.
-- Samuel prépare un club seulement une fois « envoyé à la création » (data.etape = 'creation'); une correction demandée par
-- l'équipe (data.correction.note) lui est remise avec la carte actuelle. Les clubs déjà préparés gardent leur carte.
create or replace function public.terrains_prep_suivant(p_cle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if (select pause from public.terrains_prep_reglage where id = 1) then return null; end if;
  select id, data into r from public.terrains_repertoire t
   where t.statut = 'a_verifier' and (
     (t.data->'prep' is null and t.data->>'etape' = 'creation')
     or (t.data->'prep'->>'etat' = 'en_cours' and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 600000)
     or (t.data->'prep'->>'etat' = 'erreur' and coalesce((t.data->'prep'->>'essais')::int, 0) < 3 and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 86400000))
   order by (t.data ? 'correction') desc, t.cree, t.id limit 1 for update skip locked;
  if r.id is null then return null; end if;
  update public.terrains_repertoire set data = data || jsonb_build_object('prep', jsonb_build_object('etat', 'en_cours', 'le', (extract(epoch from now()) * 1000)::bigint,
      'essais', coalesce((r.data->'prep'->>'essais')::int, 0) + 1)) where id = r.id;
  return jsonb_build_object('id', r.id, 'nom', r.data->>'nom', 'ville', r.data->>'ville', 'site', r.data->>'site', 'parcours', r.data->'parcours')
    || case when r.data ? 'correction' then jsonb_build_object('note', r.data->'correction'->>'note', 'carte', r.data->'carte', 'adresse', r.data->>'adresse', 'descriptif', r.data->>'descriptif') else '{}'::jsonb end;
end $$;

create or replace function public.terrains_prep_ecrire(p_cle text, p_id text, p_carte jsonb, p_prep jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if p_prep is null or jsonb_typeof(p_prep) <> 'object' or coalesce(p_prep->>'etat', '') not in ('complete', 'partielle', 'introuvable', 'erreur') then raise exception 'etat'; end if;
  if p_carte is not null and (jsonb_typeof(p_carte) <> 'object' or length(p_carte::text) > 60000) then raise exception 'carte'; end if;
  -- Une correction ratée ne fait jamais perdre la carte déjà trouvée; une correction peut aussi toucher le nom, la ville, le site…
  update public.terrains_repertoire
     set data = (case when p_carte is not null then data || jsonb_build_object('carte', p_carte) when data ? 'correction' then data else data - 'carte' end)
              || (case when data ? 'correction' and jsonb_typeof(p_prep->'fiche') = 'object' then
                   coalesce((select jsonb_object_agg(e.key, left(e.value, 400)) from jsonb_each_text(p_prep->'fiche') e
                              where e.key in ('nom', 'ville', 'site', 'adresse', 'descriptif') and length(coalesce(e.value, '')) > 1), '{}'::jsonb) else '{}'::jsonb end)
              || jsonb_build_object('prep', (p_prep - 'fiche') || jsonb_build_object('essais', coalesce((data->'prep'->>'essais')::int, 1))),
         maj = now()
   where id = p_id and statut = 'a_verifier';
  return found;
end $$;

-- Trois clubs au plus par minute, seulement s'il y en a à préparer; une recherche web peut prendre quelques minutes
create or replace function prive.terrains_prep_lancer() returns void
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if (select pause from public.terrains_prep_reglage where id = 1) then return; end if;
  select count(*) into n from public.terrains_repertoire t where t.statut = 'a_verifier' and (
      (t.data->'prep' is null and t.data->>'etape' = 'creation') or t.data->'prep'->>'etat' in ('en_cours', 'erreur'));
  for i in 1 .. least(n, 3) loop
    perform net.http_post(url := 'https://lefanion.ai/api/terrains/preparer', body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cle', (select decrypted_secret from vault.decrypted_secrets where name = 'terrains_prep_cle')),
      timeout_milliseconds := 300000);
  end loop;
end $$;
revoke all on function prive.terrains_prep_lancer() from public, anon, authenticated;
revoke all on function public.terrains_prep_suivant(text) from public, authenticated;
revoke all on function public.terrains_prep_ecrire(text, text, jsonb, jsonb) from public, authenticated;
grant execute on function public.terrains_prep_suivant(text) to anon;
grant execute on function public.terrains_prep_ecrire(text, text, jsonb, jsonb) to anon;
