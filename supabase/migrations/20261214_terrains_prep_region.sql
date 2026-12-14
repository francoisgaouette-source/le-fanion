-- Terrains partout (demande de Francois, 14 décembre 2026) : la préparation des cartes reçoit aussi la région du club,
-- pour chercher au bon endroit hors Québec (« Ontario », « Floride, États-Unis »…). Seul changement : 'region' (la colonne terrains_repertoire.region) dans le retour.
-- Appliquée le 14 décembre 2026 avec l'accord de Francois (base « Le Fanion » iuoaiambosdpsvsymupz ; la base d'essai n'a pas le répertoire).
-- Le worker en ligne ignore ce champ tant que la nouvelle version (worker.js) n'est pas publiée.
-- Retour arrière : réappliquer la fonction de 20261210_terrains_parcours.sql.
create or replace function public.terrains_prep_suivant(p_cle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if (select pause from public.terrains_prep_reglage where id = 1) then return null; end if;
  select id, data, region into r from public.terrains_repertoire t
   where t.statut = 'a_verifier' and (
     (t.data->'prep' is null and t.data->>'etape' = 'creation')
     or (t.data->'prep'->>'etat' = 'en_cours' and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 600000)
     or (t.data->'prep'->>'etat' = 'erreur' and coalesce((t.data->'prep'->>'essais')::int, 0) < 3 and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 86400000))
   order by (t.data ? 'correction') desc, t.cree, t.id limit 1 for update skip locked;
  if r.id is null then return null; end if;
  update public.terrains_repertoire set data = data || jsonb_build_object('prep', jsonb_build_object('etat', 'en_cours', 'le', (extract(epoch from now()) * 1000)::bigint,
      'essais', coalesce((r.data->'prep'->>'essais')::int, 0) + 1)) where id = r.id;
  return jsonb_build_object('id', r.id, 'nom', r.data->>'nom', 'ville', r.data->>'ville', 'site', r.data->>'site', 'parcours', r.data->'parcours', 'region', r.region)
    || case when r.data ? 'correction' then jsonb_build_object('note', r.data->'correction'->>'note', 'carte', r.data->'carte', 'adresse', r.data->>'adresse', 'descriptif', r.data->>'descriptif') else '{}'::jsonb end;
end $$;
