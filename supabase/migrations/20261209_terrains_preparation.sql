-- Préparation des cartes de pointage du répertoire, en arrière-plan (9 décembre 2026, demande de Francois).
-- Chaque minute, la base demande au Worker du Fanion (lefanion.ai/api/terrains/preparer) de préparer un club :
-- carte de Chronogolf, puis carte trouvée sur le site du club (lue par Samuel). Le Worker lit le club suivant et
-- écrit le résultat par deux fonctions protégées par une clé interne, créée ici dans le coffre de la base
-- (personne ne la voit ni ne la tape). Dans la base d'essai, le répertoire est vide : la tâche ne fait rien.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create schema if not exists prive;
revoke all on schema prive from public, anon, authenticated;

-- Réglage unique : la préparation en pause ou non (bouton de la console)
create table if not exists public.terrains_prep_reglage (
  id int primary key default 1 check (id = 1),
  pause boolean not null default false,
  maj timestamptz not null default now()
);
-- Commence en pause : on la lève après les essais
insert into public.terrains_prep_reglage (id, pause) values (1, true) on conflict do nothing;
alter table public.terrains_prep_reglage enable row level security;
revoke all on public.terrains_prep_reglage from anon, authenticated;

-- Clé interne du coffre
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'terrains_prep_cle') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'terrains_prep_cle', 'Clé interne : préparation des cartes de pointage (Worker du Fanion)');
  end if;
end $$;

create or replace function prive.terrains_cle_ok(p_cle text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(length(p_cle) >= 40 and p_cle = (select decrypted_secret from vault.decrypted_secrets where name = 'terrains_prep_cle'), false);
$$;
revoke all on function prive.terrains_cle_ok(text) from public, anon, authenticated;

-- Le club suivant à préparer, réservé pour 10 minutes (deux passages ne prennent jamais le même club).
-- À préparer : à vérifier et jamais préparé, ou réservé depuis plus de 10 minutes, ou en erreur depuis plus d'un jour (3 essais au plus).
create or replace function public.terrains_prep_suivant(p_cle text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if (select pause from public.terrains_prep_reglage where id = 1) then return null; end if;
  select id, data into r from public.terrains_repertoire t
   where t.statut = 'a_verifier' and (
     t.data->'prep' is null
     or (t.data->'prep'->>'etat' = 'en_cours' and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 600000)
     or (t.data->'prep'->>'etat' = 'erreur' and coalesce((t.data->'prep'->>'essais')::int, 0) < 3 and (t.data->'prep'->>'le')::bigint < (extract(epoch from now()) * 1000)::bigint - 86400000))
   order by t.cree, t.id limit 1 for update skip locked;
  if r.id is null then return null; end if;
  update public.terrains_repertoire set data = data || jsonb_build_object('prep', jsonb_build_object('etat', 'en_cours', 'le', (extract(epoch from now()) * 1000)::bigint,
      'essais', coalesce((r.data->'prep'->>'essais')::int, 0) + 1)) where id = r.id;
  return jsonb_build_object('id', r.id, 'nom', r.data->>'nom', 'ville', r.data->>'ville', 'site', r.data->>'site', 'parcours', r.data->'parcours');
end $$;

-- Le résultat : la carte (ou rien) et l'état de la préparation. Seulement pour un club encore à vérifier.
create or replace function public.terrains_prep_ecrire(p_cle text, p_id text, p_carte jsonb, p_prep jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if p_prep is null or jsonb_typeof(p_prep) <> 'object' or coalesce(p_prep->>'etat', '') not in ('complete', 'partielle', 'introuvable', 'erreur') then raise exception 'etat'; end if;
  if p_carte is not null and (jsonb_typeof(p_carte) <> 'object' or length(p_carte::text) > 60000) then raise exception 'carte'; end if;
  update public.terrains_repertoire
     set data = (case when p_carte is null then data - 'carte' else data || jsonb_build_object('carte', p_carte) end)
              || jsonb_build_object('prep', p_prep || jsonb_build_object('essais', coalesce((data->'prep'->>'essais')::int, 1))),
         maj = now()
   where id = p_id and statut = 'a_verifier';
  return found;
end $$;

-- Appelées seulement par le Worker, avec la clé (clé publique de la base) : pas par les comptes connectés
revoke all on function public.terrains_prep_suivant(text) from public, authenticated;
revoke all on function public.terrains_prep_ecrire(text, text, jsonb, jsonb) from public, authenticated;
grant execute on function public.terrains_prep_suivant(text) to anon;
grant execute on function public.terrains_prep_ecrire(text, text, jsonb, jsonb) to anon;

-- Chaque minute : s'il reste un club à préparer et que ce n'est pas en pause, on réveille le Worker
create or replace function prive.terrains_prep_lancer() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select pause from public.terrains_prep_reglage where id = 1) then return; end if;
  if not exists (select 1 from public.terrains_repertoire t where t.statut = 'a_verifier' and (t.data->'prep' is null
      or t.data->'prep'->>'etat' in ('en_cours', 'erreur'))) then return; end if;
  perform net.http_post(url := 'https://lefanion.ai/api/terrains/preparer', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cle', (select decrypted_secret from vault.decrypted_secrets where name = 'terrains_prep_cle')),
    timeout_milliseconds := 120000);
end $$;
revoke all on function prive.terrains_prep_lancer() from public, anon, authenticated;

select cron.schedule('terrains-preparation', '* * * * *', 'select prive.terrains_prep_lancer()')
 where not exists (select 1 from cron.job where jobname = 'terrains-preparation');
