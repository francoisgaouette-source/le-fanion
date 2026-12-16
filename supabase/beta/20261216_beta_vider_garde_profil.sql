-- « Commencer » (départ dans une app vide) ne doit effacer que le monde d'essai (Francois, 16 décembre 2026, « Yes, before Saturday »).
-- Avant : le profil de golfeur (index, tertre, terrain, photo, n° Golf Canada) partait avec la fiche du groupe d'essai.
-- Maintenant : le profil est recopié sur la nouvelle fiche. (Un compte n'a qu'un lien à la fois : sa fiche dans « La gang du bêta »
-- reste, et la pastille « Jouer dans » y ramène, comme avant.)
-- BASE D'ESSAI SEULEMENT (xeftjlqxiztslnpxgocz) : beta_vider n'existe pas dans la vraie base.
create or replace function public.beta_vider()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u text := public.moi(); tel text := public.mon_numero(); prenom text; profil jsonb; s text; g text; moi_id text;
  t bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  -- Le prénom et le profil de golfeur : la fiche la plus récente de la personne, d'essai d'abord
  select data->>'name', jsonb_strip_nulls(jsonb_build_object('index', data->'index', 'tertreDefaut', data->'tertreDefaut',
           'terrainPrincipal', data->'terrainPrincipal', 'photo', data->'photo', 'golfCanada', data->'golfCanada'))
    into prenom, profil
    from joueurs where acct = u
    order by (coalesce(data->>'index', '') <> '') desc, (group_id like 'essai-%') desc, coalesce((data->>'updatedAt')::bigint, 0) desc limit 1;
  prenom := coalesce(nullif(btrim(prenom), ''), 'Testeur');
  profil := coalesce(profil, '{}'::jsonb);
  delete from groupes gr where gr.id like 'essai-%' and exists (select 1 from joueurs j where j.id = gr.owner and j.group_id = gr.id and j.acct = u);
  delete from liens where uid = u;
  delete from gratuits where uid = u;
  s := substr(md5(u || clock_timestamp()::text), 1, 5); g := 'essai-' || s; moi_id := 'moi-' || s;
  if tel = '' then tel := '+15145550199'; end if;
  insert into groupes (id, owner, organizers, plan, paid_until, max_joueurs, data)
  values (g, moi_id, array[moi_id], 'organisateur', 4102444800000, 0,
          jsonb_build_object('name', 'Les joueurs de ' || split_part(prenom, ' ', 1), 'createdAt', t, 'essai', true, 'vierge', true));
  insert into joueurs (id, group_id, acct, data)
  values (moi_id, g, u, profil || jsonb_build_object('id', moi_id, 'name', prenom, 'phoneHint', right(tel, 2), 'updatedAt', t));
  insert into liens (uid, player_id, group_id) values (u, moi_id, g);
  insert into telephones (player_id, group_id, phone, e164) values (moi_id, g, right(tel, 10), tel);
  insert into donnees_groupe (group_id, data) values (g, jsonb_build_object('groupId', g, 'updatedAt', t));
  return jsonb_build_object('ok', true);
end $$;
