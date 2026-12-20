-- Base d'essai SEULEMENT (xeftjlqxiztslnpxgocz) : le monde d'essai reçoit une sortie déjà jouée il y a 2 jours,
-- envoyée par le testeur (3 Oui), pour que « On remet ça? » se voie pendant le bêta de janvier, quand personne ne joue
-- (Banc d'essai, 20 décembre 2026). Les deux invitations à venir sont « créées » avant cette sortie, sinon la carte se cache
-- (une ronde créée depuis la sortie : c'est déjà remis). Modifie beta_monde_essai en place, par remplacement de texte.
do $migration$
declare d text := pg_get_functiondef('public.beta_monde_essai'::regproc);
  procede text[][] := array[
    array[$a$d1 bigint;$a$, $a$d0 bigint; o0 jsonb; d1 bigint;$a$],
    array[$a$'createdAt', t - 86400000, 'departs', 2$a$, $a$'createdAt', t - 4 * 86400000, 'departs', 2$a$],
    array[$a$'createdAt', t - 3600000, 'departs', 3$a$, $a$'createdAt', t - 3 * 86400000, 'departs', 3$a$],
    array[$a$  d3 := $a$, $a$  -- La sortie d'il y a 2 jours, envoyée par le testeur : « On remet ça? » (rush du bêta, 20 décembre 2026)
  d0 := (extract(epoch from (((now() at time zone 'America/Toronto')::date - 2) + time '08:00') at time zone 'America/Toronto') * 1000)::bigint;
  o0 := jsonb_build_object('id', 'o0-' || s, 'course', 'Centre de golf Le Versant – Versant 2', 'place', '', 'dates', jsonb_build_array(d0),
    'deadline', d0 - 2 * 86400000, 'by', prenom, 'groupId', g, 'createdAt', d0 - 5 * 86400000, 'departs', 2, 'trous', '18',
    'invites', jsonb_build_array(prenom, noms[1], noms[3], noms[5], noms[7], noms[9]),
    'rep_' || cles[1], jsonb_build_object('name', noms[1], 'dates', jsonb_build_array(d0), 'non', '[]'::jsonb, 'at', d0 - 4 * 86400000),
    'rep_' || cles[3], jsonb_build_object('name', noms[3], 'dates', jsonb_build_array(d0), 'non', '[]'::jsonb, 'at', d0 - 4 * 86400000),
    'rep_' || cles[5], jsonb_build_object('name', noms[5], 'dates', jsonb_build_array(d0), 'non', '[]'::jsonb, 'at', d0 - 3 * 86400000),
    'rep_' || cles[7], jsonb_build_object('name', noms[7], 'dates', '[]'::jsonb, 'non', jsonb_build_array(d0), 'at', d0 - 3 * 86400000));
  insert into offres (id, group_id, data) values ('o0-' || s, g, o0);

  d3 := $a$]];
  i int;
begin
  if position('o0-' in d) > 0 then raise notice 'déjà fait'; return; end if;
  for i in 1 .. array_length(procede, 1) loop
    if position(procede[i][1] in d) = 0 then raise exception 'texte introuvable : %', procede[i][1]; end if;
    d := replace(d, procede[i][1], procede[i][2]);
  end loop;
  execute d;
end $migration$;
