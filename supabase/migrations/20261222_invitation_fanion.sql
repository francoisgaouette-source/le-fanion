-- Le Fanion : brancher l'engin Invitation sur les parties (étape 2 de 3 ; oui de Francois dans la console, 21 décembre 2026).
-- Base d'essai du bêta seulement. PAS ENCORE à la vraie base : au moment de « publie », après 20261222_invitation.sql.
-- Un lien propre à chaque joueur : ?offre=<id>#i=<jeton>. Le groupe de l'engin = le groupe du Fanion ; le membre = « <offre>:<joueur> ».
-- Les anciens liens ?offre=<id> (choisir son nom) marchent comme avant, sauf pour un joueur à qui un lien personnel a été envoyé.

-- L'invitation d'un jeton : la partie et le joueur visés. Rien si le lien est mauvais, ou si la partie ou le joueur n'existe plus.
create or replace function private.fanion_invite(p_jeton text, p_sorte text, p_max int, out invite uuid, out offre text, out nom text)
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.inv_par_jeton(p_jeton, p_sorte, p_max);
begin
  if v is null then return; end if;
  select i.id, o.id, j.data ->> 'name' into invite, offre, nom from private.inv_invites i
    join public.offres o on o.id = split_part(i.membre, ':', 1) and o.group_id = i.groupe
    join public.joueurs j on j.id = substr(i.membre, position(':' in i.membre) + 1) and j.group_id = i.groupe
    where i.id = v and i.app = 'fanion';
end $$;

-- Ce que voit le joueur : la même invitation que par l'ancien lien (jamais de cellulaire), et son nom
create or replace function public.invitation_voir(p_jeton text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x record; i private.inv_invites;
begin
  select * into x from private.fanion_invite(p_jeton, 'voir', 200);
  if x.invite is null then return jsonb_build_object('ok', false, 'raison', 'lien_invalide'); end if;
  update private.inv_invites set vu_le = coalesce(vu_le, now()) where id = x.invite returning * into i;
  return jsonb_build_object('ok', true, 'nom', x.nom, 'offre', public.offre_publique(x.offre),
    'textos', i.e164 is not null, 'arret', exists (select 1 from private.inv_arrets a where a.e164 = i.e164));
end $$;

-- L'écriture d'une réponse sans compte : le corps d'offre_repondre, tel quel, appelé par les deux chemins ci-dessous
create or replace function private.offre_ecrire_reponse(p_id text, p_nom text, p_cle text, p_rep jsonb) returns void
language plpgsql security definer set search_path = 'public' as $$
declare o offres; avant jsonb; propre jsonb; d jsonb; attendue text;
begin
  select * into o from offres where id = p_id for update;
  if not found then raise exception 'Invitation introuvable.'; end if;
  if not exists (select 1 from jsonb_array_elements_text(offre_invites(o.data, o.group_id)) n where lower(trim(n)) = lower(trim(p_nom))) then
    raise exception 'Ce nom n''est pas sur l''invitation.'; end if;
  attendue := 'rep_' || regexp_replace(translate(lower(p_nom), 'àâäáãåéèêëíìîïóòôöõúùûüçñÿ', 'aaaaaaeeeeiiiiooooouuuucny'), '[^a-z0-9]+', '-', 'g');
  if p_cle <> attendue and not exists (select 1 from jsonb_each(o.data) e where e.key = p_cle and e.key like 'rep\_%' and lower(trim(coalesce(e.value->>'name', ''))) = lower(trim(p_nom))) then
    raise exception 'Réponse invalide.'; end if;
  avant := o.data->p_cle;
  if avant is not null and lower(trim(coalesce(avant->>'name', ''))) <> lower(trim(p_nom)) then raise exception 'Réponse invalide.'; end if;
  for d in select x from jsonb_array_elements(coalesce(p_rep->'dates', '[]') || coalesce(p_rep->'non', '[]')) x loop
    if not (coalesce(o.data->'dates', '[]') @> jsonb_build_array(d)) then raise exception 'Date invalide.'; end if;
  end loop;
  propre := jsonb_strip_nulls(jsonb_build_object('name', p_nom, 'dates', coalesce(p_rep->'dates', '[]'), 'non', coalesce(p_rep->'non', '[]'),
    'at', p_rep->'at', 'maj', p_rep->'maj', 'tertre', p_rep->'tertre', 'tard', p_rep->'tard', 'sansCompte', true));
  update offres set data = jsonb_set(data, array[p_cle], propre) where id = p_id;
end $$;

-- L'ancien lien (le même pour tous, on choisit son nom). Un joueur à qui son lien personnel a été envoyé ne répond plus par ici :
-- personne ne peut répondre à sa place.
create or replace function public.offre_repondre(p_id text, p_nom text, p_cle text, p_rep jsonb) returns void
language plpgsql security definer set search_path = 'public' as $$
begin
  if exists (select 1 from offres o join joueurs j on j.group_id = o.group_id and lower(trim(j.data->>'name')) = lower(trim(p_nom))
             join private.inv_invites i on i.app = 'fanion' and i.groupe = o.group_id and i.membre = o.id || ':' || j.id
             where o.id = p_id and i.envoyee_le is not null) then
    raise exception 'lien_personnel'; end if;
  perform private.offre_ecrire_reponse(p_id, p_nom, p_cle, p_rep);
end $$;

-- Le lien personnel : la base sait qui répond, le nom ne vient jamais du téléphone
create or replace function public.invitation_repondre(p_jeton text, p_rep jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare x record; o jsonb; cle text; avant jsonb; d text;
begin
  select * into x from private.fanion_invite(p_jeton, 'repondre', 60);
  if x.invite is null then return jsonb_build_object('ok', false, 'raison', 'lien_invalide'); end if;
  if jsonb_typeof(p_rep) is distinct from 'object' or jsonb_typeof(coalesce(p_rep -> 'dates', '[]')) <> 'array' or jsonb_typeof(coalesce(p_rep -> 'non', '[]')) <> 'array'
     or char_length(p_rep::text) > 4000 then return jsonb_build_object('ok', false, 'raison', 'reponse_invalide'); end if;
  select data into o from public.offres where id = x.offre for update;
  select e.key into cle from jsonb_each(o) e where e.key like 'rep\_%' and lower(trim(coalesce(e.value ->> 'name', ''))) = lower(trim(x.nom)) limit 1;
  cle := coalesce(cle, 'rep_' || regexp_replace(translate(lower(x.nom), 'àâäáãåéèêëíìîïóòôöõúùûüçñÿ', 'aaaaaaeeeeiiiiooooouuuucny'), '[^a-z0-9]+', '-', 'g'));
  avant := coalesce(o -> cle -> 'dates', '[]');
  -- Les foursomes de cette date sont formés : le changement passe par le compte (comme à l'écran)
  for d in select y from (select jsonb_array_elements_text(avant) y union select jsonb_array_elements_text(coalesce(p_rep -> 'dates', '[]'))) t
           where (avant @> jsonb_build_array(y::numeric)) is distinct from (coalesce(p_rep -> 'dates', '[]') @> jsonb_build_array(y::numeric)) loop
    if coalesce(o -> 'foursomes', '{}') ? d then return jsonb_build_object('ok', false, 'raison', 'foursomes'); end if;
  end loop;
  perform private.offre_ecrire_reponse(x.offre, x.nom, cle, p_rep);
  update private.inv_invites set reponse = jsonb_build_object('reponse', case when jsonb_array_length(coalesce(p_rep -> 'dates', '[]')) > 0 then 'oui' else 'non' end),
    repondu_le = now(), vu_le = coalesce(vu_le, now()) where id = x.invite;
  return jsonb_build_object('ok', true, 'cle', cle);
end $$;

revoke all on function private.fanion_invite(text, text, int), private.offre_ecrire_reponse(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.invitation_voir(text), public.invitation_repondre(text, jsonb), public.offre_repondre(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.invitation_voir(text), public.invitation_repondre(text, jsonb), public.offre_repondre(text, text, text, jsonb) to anon, authenticated;

-- Une partie ou un joueur effacé (aussi avec tout son groupe) : ses invitations, et les cellulaires qu'elles gardent, partent avec
create or replace function private.fanion_invites_menage() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'offres' then
    delete from private.inv_invites i where i.app = 'fanion' and i.groupe = old.group_id and split_part(i.membre, ':', 1) = old.id;
  else
    delete from private.inv_invites i where i.app = 'fanion' and i.groupe = old.group_id and substr(i.membre, position(':' in i.membre) + 1) = old.id;
  end if;
  return null;
end $$;
revoke all on function private.fanion_invites_menage() from public, anon, authenticated;
drop trigger if exists invites_menage on public.offres;
create trigger invites_menage after delete on public.offres for each row execute function private.fanion_invites_menage();
drop trigger if exists invites_menage on public.joueurs;
create trigger invites_menage after delete on public.joueurs for each row execute function private.fanion_invites_menage();

-- Loi 25 : « Télécharger mes données » et « Effacer mes données » comprennent ces invitations.
-- Le cellulaire des autres n'est jamais dans mon fichier. Le STOP reste, exprès (20261221_textos_arretes.sql).
do $m$ declare d text; begin
  d := replace(pg_get_functiondef('public.mes_donnees(text)'::regprocedure), chr(13), '');
  if position('inv_invites' in d) = 0 then
    d := replace(d, '  return d;' || chr(10) || 'end', '  d := d || jsonb_build_object(
    ''mes_invitations_recues'', coalesce((select jsonb_agg(to_jsonb(i) - ''invite_par'' - ''id'') from private.inv_invites i where i.uid::text = v
        or substr(i.membre, position('':'' in i.membre) + 1) in (select l.player_id from public.liens l where l.uid::text = v)), ''[]''),
    ''mes_invitations_envoyees'', coalesce((select jsonb_agg(jsonb_build_object(''prenom'', i.prenom, ''quoi'', i.quoi, ''envoyee_le'', i.envoyee_le)) from private.inv_invites i where i.invite_par::text = v), ''[]''));
  return d;
end');
    if position('inv_invites' in d) = 0 then raise exception 'mes_donnees a changé : ajouter les invitations à la main'; end if;
    execute d;
  end if;
  d := replace(pg_get_functiondef('public.effacer_mes_donnees(text)'::regprocedure), chr(13), '');
  if position('inv_invites' in d) = 0 then
    d := replace(d, '  return jsonb_build_object(''ok'', true, ''groupes_effaces''', '  delete from private.inv_invites i where i.uid::text = v or substr(i.membre, position('':'' in i.membre) + 1) = any(mes);
  update private.inv_invites i set invite_par = null, invite_par_prenom = '''' where i.invite_par::text = v;
  delete from private.inv_gerants g where g.uid::text = v;
  delete from private.inv_compteur c where c.empreinte = ''texto:'' || v;
  return jsonb_build_object(''ok'', true, ''groupes_effaces''');
    if position('inv_invites' in d) = 0 then raise exception 'effacer_mes_donnees a changé : ajouter les invitations à la main'; end if;
    execute d;
  end if;
end $m$;
