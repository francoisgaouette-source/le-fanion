-- Le départ dans une app vide (décision de Francois, 13 décembre 2026) : après les missions, le testeur repart comme un nouvel
-- utilisateur. On efface SON monde d'essai (groupe essai-*, ses 12 faux golfeurs, ses rondes, ses parties) et on lui laisse un groupe
-- à lui, vide, dont il est le seul joueur. La gang du bêta n'est pas touchée. « Recommencer » (beta_recommencer) refait le monde d'essai.
-- Base d'essai seulement (appliquée le 13 décembre 2026).
create or replace function public.beta_vider()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare u text := public.moi(); tel text := public.mon_numero(); prenom text; s text; g text; moi_id text;
  t bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if u is null then raise exception 'Connexion requise.'; end if;
  select data->>'name' into prenom from joueurs where acct = u order by (group_id like 'essai-%') desc limit 1;
  prenom := coalesce(nullif(btrim(prenom), ''), 'Testeur');
  delete from groupes gr where gr.id like 'essai-%' and exists (select 1 from joueurs j where j.id = gr.owner and j.group_id = gr.id and j.acct = u);
  delete from liens where uid = u;
  delete from gratuits where uid = u;
  s := substr(md5(u || clock_timestamp()::text), 1, 5); g := 'essai-' || s; moi_id := 'moi-' || s;
  if tel = '' then tel := '+15145550199'; end if;
  insert into groupes (id, owner, organizers, plan, paid_until, max_joueurs, data)
  values (g, moi_id, array[moi_id], 'organisateur', 4102444800000, 0,
          jsonb_build_object('name', 'Les joueurs de ' || split_part(prenom, ' ', 1), 'createdAt', t, 'essai', true, 'vierge', true));
  insert into joueurs (id, group_id, acct, data)
  values (moi_id, g, u, jsonb_build_object('id', moi_id, 'name', prenom, 'phoneHint', right(tel, 2), 'updatedAt', t));
  insert into liens (uid, player_id, group_id) values (u, moi_id, g);
  insert into telephones (player_id, group_id, phone, e164) values (moi_id, g, right(tel, 10), tel);
  insert into donnees_groupe (group_id, data) values (g, jsonb_build_object('groupId', g, 'updatedAt', t));
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.beta_vider() from public, anon;
grant execute on function public.beta_vider() to authenticated;
