-- Liste des « STOP » aux textos (idée 7 de la feuille de route, retenue par Francois le 14 décembre 2026).
-- PAS ENCORE APPLIQUÉE : d'abord la base d'essai du bêta, puis la vraie base, chaque fois avec son oui. À appliquer AVANT le serveur (worker.js).
-- Un numéro qui dit STOP ne reçoit plus aucun texto du Fanion, dans tous ses groupes (loi canadienne anti-pourriel).
-- La table est la même que celle de l'engin Invitation (letabli-enveloppe, branche engin-invitation) : une seule liste pour les deux.
create schema if not exists private;
create table if not exists private.inv_arrets (
  e164 text primary key,
  le timestamptz not null default now(),
  source text not null default 'lien'   -- 'texto' (a répondu STOP), 'app' (bouton « Arrêter » de Réglage), 'lien' (page d'invité)
);
alter table private.inv_arrets enable row level security;
revoke all on private.inv_arrets from public, anon, authenticated;

-- Les joueurs d'un groupe qui ne veulent plus de textos : pour les membres du groupe, qui voient déjà ces numéros
create or replace function public.textos_arretes(p_group text)
returns table (player_id text, phone text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(public.dans_groupe(p_group), false) then raise exception 'pas_permis' using errcode = '42501'; end if;
  return query select t.player_id, t.phone from public.telephones t join private.inv_arrets a on a.e164 = '+1' || t.phone
    where t.group_id = p_group;
end $$;

-- Mon choix, pour le cellulaire confirmé de mon compte. p_recevoir : null = lire, false = arrêter, true = reprendre.
-- Un STOP envoyé par texto ne se défait que par un texto START : la compagnie de textos bloque aussi le numéro de son côté.
create or replace function public.mes_textos(p_recevoir boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := public.mon_numero(); s text;
begin
  if public.moi() is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  if coalesce(n, '') = '' then return jsonb_build_object('numero', false, 'arrete', false); end if;
  if p_recevoir is false then insert into private.inv_arrets (e164, source) values (n, 'app') on conflict (e164) do nothing;
  elsif p_recevoir then delete from private.inv_arrets where e164 = n and source <> 'texto'; end if;
  select a.source into s from private.inv_arrets a where a.e164 = n;
  return jsonb_build_object('numero', true, 'arrete', s is not null, 'source', s);
end $$;

-- Un texto reçu (STOP ou START), noté par le serveur seulement
create or replace function public.textos_recu(p_e164 text, p_arret boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_arret is null or coalesce(p_e164, '') !~ '^\+[1-9][0-9]{7,14}$' then return false; end if;
  if p_arret then insert into private.inv_arrets (e164, source) values (p_e164, 'texto') on conflict (e164) do update set source = 'texto', le = now();
  else delete from private.inv_arrets where e164 = p_e164; end if;
  return true;
end $$;

revoke all on function public.textos_arretes(text), public.mes_textos(boolean), public.textos_recu(text, boolean) from public, anon, authenticated;
grant execute on function public.textos_arretes(text), public.mes_textos(boolean) to authenticated;
grant execute on function public.textos_recu(text, boolean) to service_role;

-- Loi 25 : « Télécharger mes données » dit si j'ai arrêté les textos. « Effacer mes données » garde le STOP, exprès :
-- l'effacer permettrait à un organisateur de retexter la personne.
do $m$ declare d text; begin
  d := replace(pg_get_functiondef('public.mes_donnees(text)'::regprocedure), chr(13), '');
  if position('inv_arrets' in d) = 0 then
    d := replace(d, '  return d;' || chr(10) || 'end', '  d := d || jsonb_build_object(''mes_textos_arretes'', (select jsonb_build_object(''depuis'', a.le, ''source'', a.source)
    from private.inv_arrets a where a.e164 = nullif(public.mon_numero(), '''')));
  return d;
end');
    if position('inv_arrets' in d) = 0 then raise exception 'mes_donnees a changé : ajouter mes_textos_arretes à la main'; end if;
    execute d;
  end if;
end $m$;
