-- Base d'essai du bêta seulement (« Le Fanion bêta », xeftjlqxiztslnpxgocz). Ne pas appliquer à la vraie base.
-- Un groupe commun pour les testeurs (Francois, 11 décembre 2026) : on y entre avec la clé du lien personnel
-- (?gang=…), jamais sans elle. Aucun numéro de téléphone n'y est copié. Chacun garde aussi son monde d'essai.
-- La clé n'est pas dans ce fichier : insert into beta_reglages (id, valeur) values ('cle_gang', encode(sha256('<clé>'), 'hex')).

create table public.beta_reglages (id text primary key, valeur text not null);
alter table public.beta_reglages enable row level security;   -- aucune politique : personne n'y accède par l'API
revoke all on public.beta_reglages from anon, authenticated;

insert into groupes (id, owner, organizers, plan, paid_until, max_joueurs, data)
select 'gang-beta', 'gang-proprio', array['gang-proprio'], 'organisateur', 4102444800000, 0,
  jsonb_build_object('name', 'La gang du bêta', 'createdAt', (extract(epoch from now()) * 1000)::bigint);
insert into joueurs (id, group_id, acct, data)
select 'gang-proprio', 'gang-beta', j.acct, jsonb_build_object('id', 'gang-proprio', 'name', j.data->>'name', 'updatedAt', (extract(epoch from now()) * 1000)::bigint)
from joueurs j where j.id = 'moi-959ed';
insert into donnees_groupe (group_id, data) values ('gang-beta', jsonb_build_object('groupId', 'gang-beta'));

-- L'ancienne création du monde d'essai devient une fonction interne
alter function public.beta_accueillir(text) rename to beta_monde_essai;
revoke all on function public.beta_monde_essai(text) from public, anon, authenticated;

create function public.beta_accueillir(p_prenom text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  return public.beta_monde_essai(p_prenom);   -- ne fait rien si la personne est déjà reliée à un groupe
end $$;

-- Changer d'endroit : le groupe commun (si on en est membre) ou son monde d'essai (créé au besoin)
create function public.beta_aller(p_ou text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u text := public.moi(); j text; g text; nom text;
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  if p_ou = 'gang' then
    select id, group_id into j, g from joueurs where acct = u and group_id = 'gang-beta';
    if j is null then return jsonb_build_object('ok', false); end if;
  elsif p_ou = 'essai' then
    select x.id, x.group_id into j, g from joueurs x join groupes gr on gr.id = x.group_id and gr.owner = x.id
      where x.acct = u and x.group_id like 'essai-%' limit 1;
    if j is null then
      select data->>'name' into nom from joueurs where acct = u and group_id = 'gang-beta';
      delete from liens where uid = u;
      perform public.beta_monde_essai(nom);
      return jsonb_build_object('ok', true);
    end if;
  else raise exception 'Endroit inconnu.';
  end if;
  insert into liens (uid, player_id, group_id) values (u, j, g)
    on conflict (uid) do update set player_id = excluded.player_id, group_id = excluded.group_id, at = now();
  return jsonb_build_object('ok', true);
end $$;

-- Entrer dans le groupe commun avec la clé du lien personnel
create function public.beta_rejoindre(p_cle text, p_prenom text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u text := public.moi(); j text; nom text := left(coalesce(nullif(btrim(p_prenom), ''), 'Testeur'), 60); base text; n int := 1; ici text;
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  if not exists (select 1 from beta_reglages where id = 'cle_gang' and valeur = encode(sha256(convert_to(coalesce(p_cle, ''), 'UTF8')), 'hex')) then
    return jsonb_build_object('ok', false);
  end if;
  perform pg_advisory_xact_lock(hashtext('gang-beta'));
  select id into j from joueurs where acct = u and group_id = 'gang-beta';
  if j is null then
    if (select count(*) from joueurs where group_id = 'gang-beta') >= 40 then return jsonb_build_object('ok', false, 'plein', true); end if;
    base := nom;   -- l'app reconnaît chacun par son nom : deux noms pareils reçoivent un chiffre
    while exists (select 1 from joueurs where group_id = 'gang-beta' and lower(data->>'name') = lower(nom)) loop n := n + 1; nom := base || ' ' || n; end loop;
    j := 'gang-' || substr(md5(u || clock_timestamp()::text), 1, 10);
    insert into joueurs (id, group_id, acct, data) values (j, 'gang-beta', u,
      jsonb_build_object('id', j, 'name', nom, 'createdAt', (extract(epoch from now()) * 1000)::bigint, 'updatedAt', (extract(epoch from now()) * 1000)::bigint));
  end if;
  select group_id into ici from liens where uid = u;
  insert into liens (uid, player_id, group_id) values (u, j, 'gang-beta')
    on conflict (uid) do update set player_id = excluded.player_id, group_id = excluded.group_id, at = now();
  return jsonb_build_object('ok', true, 'change', ici is distinct from 'gang-beta');
end $$;

create function public.beta_ou() returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('gang', exists (select 1 from joueurs where acct = public.moi() and group_id = 'gang-beta'),
    'ici', case when (select group_id from liens where uid = public.moi()) = 'gang-beta' then 'gang' else 'essai' end)
$$;

-- « Recommencer » n'efface que son propre monde d'essai, jamais le groupe commun
create or replace function public.beta_recommencer() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare u text := public.moi(); nom text;
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  select data->>'name' into nom from joueurs where acct = u order by (group_id like 'essai-%') desc limit 1;
  delete from groupes gr where gr.id like 'essai-%' and exists (select 1 from joueurs j where j.id = gr.owner and j.group_id = gr.id and j.acct = u);
  delete from liens where uid = u;
  delete from gratuits where uid = u;
  perform public.beta_monde_essai(nom);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.beta_accueillir(text), public.beta_aller(text), public.beta_rejoindre(text, text), public.beta_ou(), public.beta_recommencer() from public, anon;
grant execute on function public.beta_accueillir(text), public.beta_aller(text), public.beta_rejoindre(text, text), public.beta_ou(), public.beta_recommencer() to authenticated;
