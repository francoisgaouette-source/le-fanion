-- Sécurité (dossier 831d570a, approuvé par Francois) : trois failles fermées. Idempotente : on peut la relancer sans effet.
-- À appliquer d'abord dans la base d'essai (xeftjlqxiztslnpxgocz), puis dans la vraie base (iuoaiambosdpsvsymupz) au moment de « publie ».
-- Essais locaux : node supabase/tests/securite.mjs <dossier de @electric-sql/pglite>
--
-- 1. Prise de fiche par le numéro de téléphone
--    a) Le numéro d'un joueur s'écrit, se change ou s'efface seulement par le joueur lui-même (sa fiche reliée à son compte)
--       ou par le propriétaire ou un organisateur du groupe.
--    b) acct et auth_email d'une fiche ne changent jamais depuis l'app (seulement par les fonctions de la base et le service).
--    c) relier_joueur refuse une fiche déjà reliée à un autre compte.
--    d) reprendre_ancien_compte ne transfère plus le droit admins.
-- 2. Terrains : modifier et créer réservés à l'équipe (est_admin()).

-- ============ Qui est qui ============
-- Je suis le propriétaire ou un organisateur de ce groupe (la liste organizers du groupe)
create or replace function public.organise(g text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.proprio(g) or exists (
    select 1 from groupes gr join liens l on l.group_id = gr.id
    where gr.id = g and l.uid = public.moi() and l.player_id = any(gr.organizers))
$$;

-- Cette fiche de joueur est la mienne : reliée à mon compte (liens ou acct)
create or replace function public.ma_fiche(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.moi() is not null and (
    exists (select 1 from liens where uid = public.moi() and player_id = p)
    or exists (select 1 from joueurs where id = p and acct <> '' and acct = public.moi()))
$$;

revoke execute on function public.organise(text), public.ma_fiche(text) from public, anon;
grant execute on function public.organise(text), public.ma_fiche(text) to authenticated;

-- ============ 1a. Téléphones ============
drop policy if exists ecrire on public.telephones;
drop policy if exists modifier on public.telephones;
drop policy if exists effacer on public.telephones;
create policy ecrire on public.telephones for insert to authenticated
  with check (public.dans_groupe(group_id) and e164 = '+1' || phone
              and (public.organise(group_id) or public.ma_fiche(player_id))
              and exists (select 1 from public.joueurs j where j.id = player_id and j.group_id = telephones.group_id));
create policy modifier on public.telephones for update to authenticated
  using (public.dans_groupe(group_id) and (public.organise(group_id) or public.ma_fiche(player_id)))
  with check (public.dans_groupe(group_id) and e164 = '+1' || phone and (public.organise(group_id) or public.ma_fiche(player_id)));
create policy effacer on public.telephones for delete to authenticated
  using (public.dans_groupe(group_id) and (public.organise(group_id) or public.ma_fiche(player_id)));

-- ============ 1b. acct et auth_email d'une fiche ============
-- L'app n'écrit jamais ces deux colonnes : elles viennent de creer_groupe, relier_joueur, effacer_mes_donnees
-- et des fonctions du bêta (security definer), ou du service (console). Depuis l'app (authenticated, anon) : refusé.
create or replace function public.proteger_compte_joueur() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if coalesce(new.acct, '') <> '' or coalesce(new.auth_email, '') <> '' then
      raise exception 'Le compte d''un joueur se relie seulement par son invitation.' using errcode = '42501';
    end if;
  elsif new.acct is distinct from old.acct or new.auth_email is distinct from old.auth_email then
    raise exception 'Le compte d''un joueur se relie seulement par son invitation.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists proteger_compte_joueur on public.joueurs;
create trigger proteger_compte_joueur before insert or update on public.joueurs
  for each row execute function public.proteger_compte_joueur();
revoke execute on function public.proteger_compte_joueur() from public, anon, authenticated;

-- ============ 1c. relier_joueur ============
-- Une fiche déjà reliée à un autre compte est refusée. Exception : l'ancien compte (Firebase) de ce même joueur,
-- noté dans anciens_comptes, qui est repris par le nouveau compte.
create or replace function public.relier_joueur(p_joueur text) returns text
language plpgsql security definer set search_path = public as $$
declare u text := public.moi(); g text; deja text; courriel text := coalesce(auth.jwt()->>'email', '');
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  select group_id, coalesce(acct, '') into g, deja from joueurs where id = p_joueur;
  if g is null then raise exception 'Joueur introuvable.'; end if;
  if not (public.bon_numero(p_joueur)
          or (courriel <> '' and exists (select 1 from joueurs where id = p_joueur and lower(auth_email) = lower(courriel)))) then
    raise exception 'Ce joueur n''est pas relié à votre cellulaire.';
  end if;
  if deja <> '' and deja <> u
     and not exists (select 1 from anciens_comptes a where a.player_id = p_joueur and a.fb_uid = deja) then
    raise exception 'Ce joueur est déjà relié à un autre compte.' using errcode = '42501';
  end if;
  insert into liens (uid, player_id, group_id) values (u, p_joueur, g)
    on conflict (uid) do update set player_id = excluded.player_id, group_id = excluded.group_id, at = now();
  update joueurs set acct = u where id = p_joueur and acct is distinct from u;
  return g;
end $$;
revoke execute on function public.relier_joueur(text) from public, anon;
grant execute on function public.relier_joueur(text) to authenticated;

-- ============ 1d. reprendre_ancien_compte : jamais le droit admins ============
create or replace function public.reprendre_ancien_compte() returns trigger
language plpgsql security definer set search_path = public as $$
declare anciens text[];
begin
  select array_agg(fb_uid) into anciens from anciens_comptes where player_id = new.player_id;
  if anciens is null then return new; end if;
  update parties set owner_uid = new.uid where owner_uid = any(anciens);
  update avis set uid = new.uid where uid = any(anciens) and not exists (select 1 from avis a where a.uid = new.uid);
  -- Le droit admins (équipe du Fanion) ne passe jamais d'un compte à l'autre : il se donne dans la console.
  update terrains_proposes set propose_uid = new.uid where propose_uid = any(anciens);
  delete from anciens_comptes where fb_uid = any(anciens);
  return new;
end $$;
revoke execute on function public.reprendre_ancien_compte() from public, anon, authenticated;

-- ============ 2. Terrains : l'équipe seulement ============
-- L'app lit seulement (src/golf/donnees.js) ; la console écrit avec la clé de service (non touchée par ces règles).
drop policy if exists modifier on public.terrains;
drop policy if exists creer on public.terrains;
create policy modifier on public.terrains for update to authenticated using (public.est_admin()) with check (public.est_admin());
create policy creer on public.terrains for insert to authenticated with check (public.est_admin());
