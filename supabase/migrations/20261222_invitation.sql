-- Le Fanion : l'engin commun Invitation (letabli-enveloppe, branche engin-invitation, commit dd9c5a6), étape 1 de 3.
-- Oui de Francois le 21 décembre 2026. Base d'essai du bêta seulement. PAS ENCORE à la vraie base : au moment de « publie ».
-- Rien n'est branché dans l'app et aucun texto ne part. La liste STOP (private.inv_arrets) est celle de 20261221_textos_arretes.sql.
-- Propre au Fanion : tout en bas, les tables verrouillées (RLS) et qui peut inviter dans un groupe (private.inv_peut_gerer).

-- Engin commun « invitation de groupe + page d'invité sans compte » (L'Établi, 20 décembre 2026).
-- À installer dans la base de chaque app qui l'adopte (migration, avec le oui de Francois). Rien de propre à une app ici.
-- Tiré du meilleur des versions existantes :
--   Le Débours : jeton rendu une seule fois, seule l'empreinte sha-256 gardée, lien nommé par personne qui remplace le précédent, expiration;
--   Le Fanion : relance aux 7 jours, 3 fois au plus; numéros connus seulement; mode simulé;
--   L'Escale : verrou de la ligne pendant la réponse; limite par lien; Le Seuil : « a bien vu » (vu_le).
-- Nouveau partout : relances suivies en base, liste STOP respectée, limite par lien et par jour, réponses validées contre les questions posées.
--
-- Chaque app garde ses propres groupes et membres : l'engin ne connaît qu'un nom de groupe et un nom de membre (texte), choisis par l'app.
-- Qui peut gérer les invitations d'un groupe : la fonction de l'app private.inv_peut_gerer(app, groupe, uid) si elle existe;
-- sinon, la première personne qui invite dans ce groupe en devient la gérante (private.inv_gerants), et elle peut en ajouter d'autres.

create schema if not exists private;

create table if not exists private.inv_invites (
  id uuid primary key default gen_random_uuid(),
  app text not null check (app ~ '^[a-z0-9-]{2,40}$'),
  groupe text not null check (char_length(groupe) between 1 and 80),
  membre text not null check (char_length(membre) between 1 and 80),
  prenom text not null default '' check (char_length(prenom) <= 40),
  e164 text check (e164 is null or e164 ~ '^\+[1-9][0-9]{7,14}$'),
  quoi text not null default '' check (char_length(quoi) <= 120),
  questions jsonb not null default '{}'::jsonb,
  invite_par uuid,
  invite_par_prenom text not null default '' check (char_length(invite_par_prenom) <= 40),
  envoyee_le timestamptz,
  canal text check (canal is null or canal in ('texto', 'sms', 'partage', 'copie')),
  relances int not null default 0 check (relances between 0 and 3),
  derniere_relance_le timestamptz,
  vu_le timestamptz,
  repondu_le timestamptz,
  reponse jsonb,
  uid uuid,
  cree_le timestamptz not null default now(),
  unique (app, groupe, membre)
);
create index if not exists inv_invites_groupe on private.inv_invites (app, groupe);
create index if not exists inv_invites_uid on private.inv_invites (uid) where uid is not null;

create table if not exists private.inv_jetons (
  empreinte text primary key check (empreinte ~ '^[0-9a-f]{64}$'),
  invite uuid not null references private.inv_invites (id) on delete cascade,
  expire_le timestamptz not null,
  revoque_le timestamptz,
  cree_le timestamptz not null default now()
);
create index if not exists inv_jetons_invite on private.inv_jetons (invite);
create table if not exists private.inv_gerants (app text not null, groupe text not null, uid uuid not null, primary key (app, groupe, uid));
-- La liste STOP de la base : un numéro qui a dit STOP ne reçoit plus aucun texto de cette app (Loi canadienne anti-pourriel)
create table if not exists private.inv_arrets (e164 text primary key, le timestamptz not null default now(), source text not null default 'lien');
-- Petite limite par lien et par jour (l'invité n'a pas de compte : c'est la seule chose qui freine un abus)
create table if not exists private.inv_compteur (empreinte text not null, jour date not null, sorte text not null, n int not null default 0, primary key (empreinte, jour, sorte));

revoke all on private.inv_invites, private.inv_jetons, private.inv_gerants, private.inv_arrets, private.inv_compteur from public, anon, authenticated;

-- ---------- Outils internes ----------
create or replace function private.inv_empreinte(p_jeton text) returns text
language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex') $$;

-- 64 caractères hexadécimaux, environ 244 bits aléatoires (comme Le Débours). Rendu une seule fois, jamais gardé.
create or replace function private.inv_nouveau_jeton() returns text
language sql volatile set search_path = '' as $$ select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

create or replace function private.inv_gere(p_app text, p_groupe text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); ok boolean;
begin
  if moi is null then return false; end if;
  if to_regprocedure('private.inv_peut_gerer(text,text,uuid)') is not null then
    execute 'select private.inv_peut_gerer($1, $2, $3)' into ok using p_app, p_groupe, moi;
    return coalesce(ok, false);
  end if;
  if exists (select 1 from private.inv_gerants g where g.app = p_app and g.groupe = p_groupe and g.uid = moi) then return true; end if;
  -- Groupe encore sans gérant : la première personne qui invite le prend
  if not exists (select 1 from private.inv_gerants g where g.app = p_app and g.groupe = p_groupe) then
    insert into private.inv_gerants (app, groupe, uid) values (p_app, p_groupe, moi) on conflict do nothing;
    return true;
  end if;
  return false;
end $$;

-- Le jeton reçu de l'invité → l'invitation (verrouillée), ou rien si le lien est mauvais, expiré ou retiré.
-- Compte aussi l'usage du lien : au plus p_max par jour et par sorte (voir, repondre).
create or replace function private.inv_par_jeton(p_jeton text, p_sorte text, p_max int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare e text; v uuid; n int;
begin
  if p_jeton is null or p_jeton !~ '^[0-9a-f]{64}$' then return null; end if;
  e := private.inv_empreinte(p_jeton);
  select j.invite into v from private.inv_jetons j where j.empreinte = e and j.revoque_le is null and j.expire_le > now();
  if v is null then return null; end if;
  insert into private.inv_compteur as c (empreinte, jour, sorte, n) values (e, current_date, p_sorte, 1)
    on conflict (empreinte, jour, sorte) do update set n = c.n + 1 returning c.n into n;
  if n > p_max then raise exception 'trop_souvent'; end if;
  perform 1 from private.inv_invites i where i.id = v for update;
  return v;
end $$;

-- Un nouveau lien pour une invitation : les liens précédents sont retirés
create or replace function private.inv_lien(p_invite uuid, p_jours int) returns text
language plpgsql security definer set search_path = '' as $$
declare j text := private.inv_nouveau_jeton();
begin
  update private.inv_jetons set revoque_le = now() where invite = p_invite and revoque_le is null;
  insert into private.inv_jetons (empreinte, invite, expire_le) values (private.inv_empreinte(j), p_invite, now() + make_interval(days => greatest(1, least(coalesce(p_jours, 30), 120))));
  return j;
end $$;

-- Les questions qu'une app peut poser à l'invité : { reponse: true, dates: ["AAAA-MM-JJ"…], taches: [{ id, titre }], paye: cents, note: true }
create or replace function private.inv_questions_valides(q jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(q) = 'object'
    and (select coalesce(bool_and(k in ('reponse', 'dates', 'taches', 'paye', 'note')), true) from jsonb_object_keys(q) k)
    and (not q ? 'reponse' or jsonb_typeof(q -> 'reponse') = 'boolean')
    and (not q ? 'note' or jsonb_typeof(q -> 'note') = 'boolean')
    and (not q ? 'paye' or (jsonb_typeof(q -> 'paye') = 'number' and (q ->> 'paye')::numeric between 0 and 10000000 and (q ->> 'paye')::numeric = trunc((q ->> 'paye')::numeric)))
    and (not q ? 'dates' or (jsonb_typeof(q -> 'dates') = 'array' and jsonb_array_length(q -> 'dates') between 1 and 60
         and (select bool_and(jsonb_typeof(d) = 'string' and d #>> '{}' ~ '^\d{4}-\d{2}-\d{2}$') from jsonb_array_elements(q -> 'dates') d)))
    and (not q ? 'taches' or (jsonb_typeof(q -> 'taches') = 'array' and jsonb_array_length(q -> 'taches') between 1 and 40
         and (select bool_and(t ->> 'id' ~ '^[a-z0-9-]{1,40}$' and char_length(coalesce(t ->> 'titre', '')) between 1 and 80) from jsonb_array_elements(q -> 'taches') t)))
$$;

-- ---------- Pour l'app (personne connectée qui gère le groupe) ----------
-- Invite (ou réinvite) un membre. Rend le lien une seule fois : { invite, jeton, e164, arret }.
-- arret = true : ce numéro a dit STOP; l'app ne doit pas lui écrire (le lien existe quand même, à partager autrement).
create or replace function public.inv_inviter(p_app text, p_groupe text, p_membre text, p_prenom text default '', p_tel text default null,
  p_quoi text default '', p_questions jsonb default '{"reponse": true}'::jsonb, p_invitant text default '', p_jours int default 30)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); v uuid; tel text := nullif(btrim(coalesce(p_tel, '')), '');
begin
  if moi is null then raise exception 'non_connecte'; end if;
  if p_app !~ '^[a-z0-9-]{2,40}$' then raise exception 'app_invalide'; end if;
  if tel is not null and tel !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'cellulaire_invalide'; end if;
  if not private.inv_questions_valides(coalesce(p_questions, '{}'::jsonb)) then raise exception 'questions_invalides'; end if;
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  insert into private.inv_invites as i (app, groupe, membre, prenom, e164, quoi, questions, invite_par, invite_par_prenom)
  values (p_app, p_groupe, p_membre, left(btrim(coalesce(p_prenom, '')), 40), tel, left(btrim(coalesce(p_quoi, '')), 120), coalesce(p_questions, '{}'::jsonb), moi, left(btrim(coalesce(p_invitant, '')), 40))
  on conflict (app, groupe, membre) do update set
    prenom = excluded.prenom, e164 = coalesce(excluded.e164, i.e164), quoi = excluded.quoi, questions = excluded.questions,
    invite_par = excluded.invite_par, invite_par_prenom = excluded.invite_par_prenom
  returning i.id into v;
  return jsonb_build_object('invite', v, 'jeton', private.inv_lien(v, p_jours),
    'e164', (select e164 from private.inv_invites where id = v),
    'arret', exists (select 1 from private.inv_arrets a join private.inv_invites i on i.e164 = a.e164 where i.id = v));
end $$;

-- L'app note qu'elle a envoyé (ou partagé) l'invitation. Une relance n'est permise qu'après 7 jours, et 3 fois au plus.
-- Rend { ok, raison?, jeton? } : pour une relance, un nouveau lien (l'ancien est retiré).
create or replace function public.inv_noter_envoi(p_app text, p_groupe text, p_membre text, p_canal text, p_relance boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare i private.inv_invites;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if p_canal not in ('texto', 'sms', 'partage', 'copie') then raise exception 'canal_invalide'; end if;
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  select * into i from private.inv_invites where app = p_app and groupe = p_groupe and membre = p_membre for update;
  if i.id is null then raise exception 'introuvable'; end if;
  if p_canal in ('texto', 'sms') and exists (select 1 from private.inv_arrets a where a.e164 = i.e164) then return jsonb_build_object('ok', false, 'raison', 'arret'); end if;
  if not p_relance then
    update private.inv_invites set envoyee_le = coalesce(envoyee_le, now()), canal = p_canal where id = i.id;
    return jsonb_build_object('ok', true);
  end if;
  if i.envoyee_le is null then return jsonb_build_object('ok', false, 'raison', 'jamais_envoyee'); end if;
  if i.reponse is not null or i.uid is not null then return jsonb_build_object('ok', false, 'raison', 'deja_repondu'); end if;
  if i.relances >= 3 then return jsonb_build_object('ok', false, 'raison', 'maximum'); end if;
  if coalesce(i.derniere_relance_le, i.envoyee_le) > now() - interval '7 days' then return jsonb_build_object('ok', false, 'raison', 'trop_tot'); end if;
  update private.inv_invites set relances = relances + 1, derniere_relance_le = now(), canal = p_canal where id = i.id;
  return jsonb_build_object('ok', true, 'jeton', private.inv_lien(i.id, 30));
end $$;

-- Qui a confirmé : une ligne par membre invité du groupe. La réponse passe avant le STOP (textos_arretes le dit à part). Le cellulaire n'est montré que par ses 4 derniers chiffres.
drop function if exists public.inv_etat(text, text);
create or replace function public.inv_etat(p_app text, p_groupe text)
returns table (membre text, prenom text, tel_fin text, statut text, reponse jsonb, envoyee_le timestamptz, vu_le timestamptz, repondu_le timestamptz,
  relances int, prochaine_relance timestamptz, dans_app boolean, textos_arretes boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  return query
  select i.membre, i.prenom, right(i.e164, 4),
    case when i.reponse is not null then 'repondu' when i.uid is not null then 'dans_app' when a.e164 is not null then 'arret'
         when i.vu_le is not null then 'vu' when i.envoyee_le is not null then 'envoye' else 'a_envoyer' end,
    i.reponse, i.envoyee_le, i.vu_le, i.repondu_le, i.relances,
    case when a.e164 is null and i.reponse is null and i.uid is null and i.envoyee_le is not null and i.relances < 3
         then coalesce(i.derniere_relance_le, i.envoyee_le) + interval '7 days' end,
    i.uid is not null, a.e164 is not null
  from private.inv_invites i left join private.inv_arrets a on a.e164 = i.e164
  where i.app = p_app and i.groupe = p_groupe
  order by i.cree_le, i.membre;
end $$;

-- Retire le lien d'un membre (il ne marche plus) et, au choix, l'invitation elle-même
create or replace function public.inv_retirer(p_app text, p_groupe text, p_membre text, p_effacer boolean default false)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  select id into v from private.inv_invites where app = p_app and groupe = p_groupe and membre = p_membre;
  if v is null then return false; end if;
  if p_effacer then delete from private.inv_invites where id = v;
  else update private.inv_jetons set revoque_le = now() where invite = v and revoque_le is null; end if;
  return true;
end $$;

-- Un gérant ajoute une autre personne gérante du groupe (seulement sans fonction maison inv_peut_gerer)
create or replace function public.inv_ajouter_gerant(p_app text, p_groupe text, p_uid uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if to_regprocedure('private.inv_peut_gerer(text,text,uuid)') is not null then raise exception 'gere_par_app'; end if;
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  insert into private.inv_gerants (app, groupe, uid) values (p_app, p_groupe, p_uid) on conflict do nothing;
  return true;
end $$;

-- ---------- Pour l'invité, sans compte (anon) ----------
-- Ce que voit l'invité. Jamais le cellulaire, ni les autres membres, ni rien d'autre du groupe.
create or replace function public.inv_voir(p_jeton text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := private.inv_par_jeton(p_jeton, 'voir', 60); i private.inv_invites;
begin
  if v is null then return jsonb_build_object('ok', false, 'raison', 'lien_invalide'); end if;
  update private.inv_invites set vu_le = coalesce(vu_le, now()) where id = v returning * into i;
  return jsonb_build_object('ok', true, 'app', i.app, 'prenom', i.prenom, 'invite_par', i.invite_par_prenom, 'quoi', i.quoi,
    'questions', i.questions, 'reponse', i.reponse, 'repondu_le', i.repondu_le,
    'expire_le', (select max(expire_le) from private.inv_jetons where invite = v and revoque_le is null),
    'arret', exists (select 1 from private.inv_arrets a where a.e164 = i.e164));
end $$;

-- L'invité répond : seulement aux questions posées. Il peut changer d'idée (la dernière réponse compte).
-- p_reponse : { reponse?: "oui"|"non"|"peut-etre", dates?: [...], tache?: id, paye?: cents, note?: texte }
create or replace function public.inv_repondre(p_jeton text, p_reponse jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid := private.inv_par_jeton(p_jeton, 'repondre', 20); i private.inv_invites; q jsonb; r jsonb := '{}'::jsonb; d jsonb;
begin
  if v is null then return jsonb_build_object('ok', false, 'raison', 'lien_invalide'); end if;
  if p_reponse is null or jsonb_typeof(p_reponse) <> 'object' then return jsonb_build_object('ok', false, 'raison', 'reponse_invalide'); end if;
  select * into i from private.inv_invites where id = v;
  q := i.questions;
  if exists (select 1 from jsonb_object_keys(p_reponse) k where k not in ('reponse', 'dates', 'tache', 'paye', 'note')) then return jsonb_build_object('ok', false, 'raison', 'reponse_invalide'); end if;
  if p_reponse ? 'reponse' then
    if not coalesce((q ->> 'reponse')::boolean, false) or p_reponse ->> 'reponse' not in ('oui', 'non', 'peut-etre') then return jsonb_build_object('ok', false, 'raison', 'reponse_invalide'); end if;
    r := r || jsonb_build_object('reponse', p_reponse ->> 'reponse');
  end if;
  if p_reponse ? 'dates' then
    if not q ? 'dates' or jsonb_typeof(p_reponse -> 'dates') <> 'array' then return jsonb_build_object('ok', false, 'raison', 'reponse_invalide'); end if;
    for d in select * from jsonb_array_elements(p_reponse -> 'dates') loop
      if not (q -> 'dates') @> jsonb_build_array(d) then return jsonb_build_object('ok', false, 'raison', 'date_invalide'); end if;
    end loop;
    r := r || jsonb_build_object('dates', (select coalesce(jsonb_agg(distinct x order by x), '[]'::jsonb) from jsonb_array_elements_text(p_reponse -> 'dates') x));
  end if;
  if p_reponse ? 'tache' then
    if not q ? 'taches' or not exists (select 1 from jsonb_array_elements(q -> 'taches') t where t ->> 'id' = p_reponse ->> 'tache') then return jsonb_build_object('ok', false, 'raison', 'tache_invalide'); end if;
    r := r || jsonb_build_object('tache', p_reponse ->> 'tache');
  end if;
  if p_reponse ? 'paye' then
    if not q ? 'paye' or jsonb_typeof(p_reponse -> 'paye') <> 'number' or (p_reponse ->> 'paye')::numeric not between 0 and 10000000
       or (p_reponse ->> 'paye')::numeric <> trunc((p_reponse ->> 'paye')::numeric) then return jsonb_build_object('ok', false, 'raison', 'montant_invalide'); end if;
    r := r || jsonb_build_object('paye', (p_reponse ->> 'paye')::bigint);
  end if;
  if p_reponse ? 'note' then
    if not coalesce((q ->> 'note')::boolean, false) or char_length(p_reponse ->> 'note') > 280 then return jsonb_build_object('ok', false, 'raison', 'note_invalide'); end if;
    if btrim(p_reponse ->> 'note') <> '' then r := r || jsonb_build_object('note', btrim(p_reponse ->> 'note')); end if;
  end if;
  if r = '{}'::jsonb then return jsonb_build_object('ok', false, 'raison', 'reponse_vide'); end if;
  update private.inv_invites set reponse = coalesce(reponse, '{}'::jsonb) || r, repondu_le = now(), vu_le = coalesce(vu_le, now()) where id = v returning * into i;
  return jsonb_build_object('ok', true, 'reponse', i.reponse);
end $$;

-- L'invité ne veut plus de textos de cette app : son numéro entre dans la liste STOP (le lien continue de marcher)
create or replace function public.inv_arreter_textos(p_jeton text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v uuid := private.inv_par_jeton(p_jeton, 'repondre', 20); t text;
begin
  if v is null then return false; end if;
  select e164 into t from private.inv_invites where id = v;
  if t is null then return true; end if;
  insert into private.inv_arrets (e164, source) values (t, 'lien') on conflict (e164) do nothing;
  return true;
end $$;

-- ---------- Pour l'invité qui se crée un compte ----------
-- Relie son compte à l'invitation; l'app ajoute alors la personne à son groupe (rend { app, groupe, membre }).
create or replace function public.inv_relier(p_jeton text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); v uuid; i private.inv_invites;
begin
  if moi is null then raise exception 'non_connecte'; end if;
  v := private.inv_par_jeton(p_jeton, 'repondre', 20);
  if v is null then return jsonb_build_object('ok', false, 'raison', 'lien_invalide'); end if;
  select * into i from private.inv_invites where id = v;
  if i.uid is not null and i.uid <> moi then return jsonb_build_object('ok', false, 'raison', 'deja_pris'); end if;
  update private.inv_invites set uid = moi, vu_le = coalesce(vu_le, now()) where id = v;
  return jsonb_build_object('ok', true, 'app', i.app, 'groupe', i.groupe, 'membre', i.membre);
end $$;

-- Pour un texto envoyé par le serveur de l'app (route commune, avec la clé Twilio du serveur) : appelée AVEC le jeton de la personne connectée.
-- Le numéro vient toujours de la base, jamais du navigateur : la route ne peut écrire qu'aux personnes invitées par cette gérante.
-- Applique les mêmes règles (STOP, 7 jours, 3 relances) et au plus 30 textos par heure par personne. Rend un nouveau lien chaque fois.
create or replace function public.inv_texto_a_envoyer(p_app text, p_groupe text, p_membre text, p_relance boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); i private.inv_invites; n int;
begin
  if moi is null then raise exception 'non_connecte'; end if;
  if not private.inv_gere(p_app, p_groupe) then raise exception 'pas_permis'; end if;
  select * into i from private.inv_invites where app = p_app and groupe = p_groupe and membre = p_membre for update;
  if i.id is null then raise exception 'introuvable'; end if;
  if i.e164 is null then return jsonb_build_object('ok', false, 'raison', 'sans_cellulaire'); end if;
  if exists (select 1 from private.inv_arrets a where a.e164 = i.e164) then return jsonb_build_object('ok', false, 'raison', 'arret'); end if;
  if p_relance then
    if i.envoyee_le is null then return jsonb_build_object('ok', false, 'raison', 'jamais_envoyee'); end if;
    if i.reponse is not null or i.uid is not null then return jsonb_build_object('ok', false, 'raison', 'deja_repondu'); end if;
    if i.relances >= 3 then return jsonb_build_object('ok', false, 'raison', 'maximum'); end if;
    if coalesce(i.derniere_relance_le, i.envoyee_le) > now() - interval '7 days' then return jsonb_build_object('ok', false, 'raison', 'trop_tot'); end if;
  elsif i.envoyee_le is not null and i.envoyee_le > now() - interval '1 day' then
    return jsonb_build_object('ok', false, 'raison', 'deja_envoyee');   -- pas deux invitations le même jour : c'est une relance qu'il faut
  end if;
  insert into private.inv_compteur as c (empreinte, jour, sorte, n)
    values ('texto:' || moi::text, current_date, 'h' || to_char(now(), 'HH24'), 1)
    on conflict (empreinte, jour, sorte) do update set n = c.n + 1 returning c.n into n;
  if n > 30 then return jsonb_build_object('ok', false, 'raison', 'trop_souvent'); end if;
  if p_relance then update private.inv_invites set relances = relances + 1, derniere_relance_le = now(), canal = 'texto' where id = i.id;
  else update private.inv_invites set envoyee_le = now(), canal = 'texto' where id = i.id; end if;
  return jsonb_build_object('ok', true, 'e164', i.e164, 'prenom', i.prenom, 'quoi', i.quoi, 'invite_par', i.invite_par_prenom,
    'relance', case when p_relance then i.relances + 1 else 0 end, 'jeton', private.inv_lien(i.id, 30));
end $$;

-- ---------- Pour le serveur seulement (clé service_role) : relances automatiques et STOP reçu par texto ----------
-- Les invitations à relancer maintenant (7 jours, 3 fois au plus, sans réponse, sans STOP, pas encore dans l'app).
-- Chaque ligne rendue est déjà comptée comme relancée et porte un nouveau lien : le serveur n'a plus qu'à envoyer le texto.
create or replace function public.inv_relances_dues(p_app text, p_max int default 50)
returns table (app text, groupe text, membre text, prenom text, e164 text, quoi text, invite_par text, relance int, jeton text)
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select i.* from private.inv_invites i
            where i.app = p_app and i.e164 is not null and i.envoyee_le is not null and i.canal = 'texto'
              and i.reponse is null and i.uid is null and i.relances < 3
              and coalesce(i.derniere_relance_le, i.envoyee_le) <= now() - interval '7 days'
              and not exists (select 1 from private.inv_arrets a where a.e164 = i.e164)
            order by coalesce(i.derniere_relance_le, i.envoyee_le)
            limit greatest(1, least(p_max, 200))
            for update skip locked loop
    update private.inv_invites set relances = relances + 1, derniere_relance_le = now() where id = r.id;
    app := r.app; groupe := r.groupe; membre := r.membre; prenom := r.prenom; e164 := r.e164; quoi := r.quoi;
    invite_par := r.invite_par_prenom; relance := r.relances + 1; jeton := private.inv_lien(r.id, 30);
    return next;
  end loop;
end $$;

-- Un texto « STOP » reçu (entrée Twilio) : le numéro ne reçoit plus rien de cette app
create or replace function public.inv_arret_recu(p_e164 text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_e164 !~ '^\+[1-9][0-9]{7,14}$' then return false; end if;
  insert into private.inv_arrets (e164, source) values (p_e164, 'texto') on conflict (e164) do update set source = 'texto', le = now();
  return true;
end $$;

-- ---------- Droits ----------
revoke all on function private.inv_empreinte(text), private.inv_nouveau_jeton(), private.inv_gere(text, text), private.inv_par_jeton(text, text, int),
  private.inv_lien(uuid, int), private.inv_questions_valides(jsonb) from public, anon, authenticated;
revoke all on function public.inv_inviter(text, text, text, text, text, text, jsonb, text, int), public.inv_noter_envoi(text, text, text, text, boolean), public.inv_texto_a_envoyer(text, text, text, boolean),
  public.inv_etat(text, text), public.inv_retirer(text, text, text, boolean), public.inv_ajouter_gerant(text, text, uuid),
  public.inv_voir(text), public.inv_repondre(text, jsonb), public.inv_arreter_textos(text), public.inv_relier(text),
  public.inv_relances_dues(text, int), public.inv_arret_recu(text) from public, anon, authenticated;
grant execute on function public.inv_inviter(text, text, text, text, text, text, jsonb, text, int), public.inv_noter_envoi(text, text, text, text, boolean),
  public.inv_texto_a_envoyer(text, text, text, boolean), public.inv_etat(text, text), public.inv_retirer(text, text, text, boolean), public.inv_ajouter_gerant(text, text, uuid), public.inv_relier(text) to authenticated;
grant execute on function public.inv_voir(text), public.inv_repondre(text, jsonb), public.inv_arreter_textos(text) to anon, authenticated;
grant execute on function public.inv_relances_dues(text, int), public.inv_arret_recu(text) to service_role;

-- Avec le moteur d'effacement commun (effacement.sql) : la personne qui annule perd ses invitations reçues reliées à son compte
-- et la gérance de ses groupes. L'app ajoute, si elle a le moteur :
--   insert into private.effacement_regles (app, ordre, nom_table, colonne, note) values
--     ('<app>', 95, 'private.inv_invites', 'uid', 'Invitations reçues reliées au compte'),
--     ('<app>', 96, 'private.inv_gerants', 'uid', 'Gérance des invitations de ses groupes')
--   on conflict (nom_table, colonne) do update set app = excluded.app, ordre = excluded.ordre, note = excluded.note;

-- ---------- Propre au Fanion ----------
alter table private.inv_invites enable row level security;
alter table private.inv_jetons enable row level security;
alter table private.inv_gerants enable row level security;
alter table private.inv_arrets enable row level security;
alter table private.inv_compteur enable row level security;

-- Seuls le capitaine et les organisateurs du groupe invitent (sinon, la première personne connectée pourrait prendre un groupe)
create or replace function private.inv_peut_gerer(p_app text, p_groupe text, p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_app = 'fanion' and exists (select 1 from public.groupes g join public.liens l on l.group_id = g.id
    where g.id = p_groupe and l.uid = p_uid::text and l.player_id <> '' and (l.player_id = g.owner or l.player_id = any(coalesce(g.organizers, '{}'))))
$$;
revoke all on function private.inv_peut_gerer(text, text, uuid) from public, anon, authenticated;
