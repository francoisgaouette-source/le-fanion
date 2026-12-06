-- Tests des règles d'accès de mes_donnees (bloc annulé : rien ne reste dans la base).
-- À lancer après la migration 20261206_mes_donnees.sql, dans Le Fanion et dans L'Échange.
begin;
-- Deux comptes réels pris dans liens (lus par le propriétaire de la base, avant de prendre le rôle « authenticated »)
select set_config('essai.a', coalesce((select uid::text from public.liens order by at limit 1), '00000000-0000-0000-0000-00000000000a'), true),
       set_config('essai.na', (select count(*)::text from public.liens where uid::text = (select uid::text from public.liens order by at limit 1)), true);
set local role authenticated;
do $$
declare d jsonb; a text := current_setting('essai.a'); ok boolean;
begin
  -- 1. Sans jeton : refusé
  perform set_config('request.jwt.claims', '{}', true);
  begin perform public.mes_donnees('fanion'); raise exception 'ECHEC : sans jeton, la fonction a répondu';
  exception when insufficient_privilege then null; end;
  -- 2. Un compte inconnu : rien
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ff","role":"authenticated"}', true);
  d := public.mes_donnees('fanion');
  select bool_and(jsonb_array_length(value) = 0) into ok from jsonb_each(d);
  if not ok then raise exception 'ECHEC : un compte inconnu reçoit des données'; end if;
  -- 3. Le compte A : seulement ses lignes
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  d := public.mes_donnees('fanion');
  if jsonb_array_length(d -> 'mes_liens') <> current_setting('essai.na')::int then raise exception 'ECHEC : liens de A incomplets'; end if;
  if exists (select 1 from jsonb_array_elements(d -> 'mes_liens') e where e ->> 'uid' <> a) then raise exception 'ECHEC : liens d''un autre compte'; end if;
  if exists (select 1 from jsonb_array_elements(d -> 'groupes_dont_je_suis_proprietaire') e where e ->> 'owner' <> a) then raise exception 'ECHEC : groupe d''un autre'; end if;
  if exists (select 1 from jsonb_array_elements(d -> 'parties_que_j_ai_creees') e where e ->> 'owner_uid' <> a) then raise exception 'ECHEC : partie d''un autre'; end if;
  if exists (select 1 from jsonb_array_elements(d -> 'mes_notifications') e where e ? 'sub') then raise exception 'ECHEC : clé de notification exportée'; end if;
  raise notice 'mes_donnees : 3 essais réussis';
end $$;
-- 4. anon ne peut pas l'appeler
set local role anon;
do $$ begin perform public.mes_donnees('fanion'); raise exception 'ECHEC : anon a pu appeler';
exception when insufficient_privilege then raise notice 'anon refusé : réussi'; end $$;
rollback;
