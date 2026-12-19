-- Banque des jeux du Fanion (Francois, 17 décembre 2026) : comme la banque de terrains.
-- Samuel cherche chaque jeu sur le web et écrit sa fiche au format des animations (le but, des étapes simples, un exemple, l'argent),
-- l'équipe vérifie dans la console (Contenu › Jeux), puis « Publier » : la fiche paraît dans l'app (page Jeu).
create table if not exists public.jeux_repertoire (
  id text primary key,
  statut text not null default 'a_verifier' check (statut in ('a_verifier', 'publie', 'ecarte')),
  data jsonb not null default '{}'::jsonb,
  cree timestamptz not null default now(),
  maj timestamptz not null default now()
);
alter table public.jeux_repertoire enable row level security;
-- Tout le monde lit les fiches publiées (l'app les lit par le serveur du Fanion); le reste passe par la clé de service (console)
drop policy if exists jeux_publies_lecture on public.jeux_repertoire;
create policy jeux_publies_lecture on public.jeux_repertoire for select to anon, authenticated using (statut = 'publie');
revoke insert, update, delete on public.jeux_repertoire from anon, authenticated;

-- Le jeu suivant à préparer (même clé interne que les terrains)
create or replace function public.jeux_prep_suivant(p_cle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; maintenant bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if (select pause from public.terrains_prep_reglage where id = 1) then return null; end if;
  select id, data into r from public.jeux_repertoire t
   where t.statut = 'a_verifier' and (
     (t.data->'prep' is null and t.data->>'etape' = 'creation')
     or (t.data->'prep'->>'etat' = 'en_cours' and (t.data->'prep'->>'le')::bigint < maintenant - 600000)
     or (t.data->'prep'->>'etat' = 'erreur' and coalesce((t.data->'prep'->>'essais')::int, 0) < 3 and (t.data->'prep'->>'le')::bigint < maintenant - 3600000))
   order by (t.data ? 'correction') desc, (t.data ? 'demande') desc, coalesce((t.data->>'ordre')::int, 99), t.cree limit 1 for update skip locked;
  if r.id is null then return null; end if;
  update public.jeux_repertoire set data = data || jsonb_build_object('prep', jsonb_build_object('etat', 'en_cours', 'le', maintenant,
      'essais', coalesce((r.data->'prep'->>'essais')::int, 0) + 1)), maj = now() where id = r.id;
  return jsonb_build_object('id', r.id, 'nom', r.data->>'nom', 'site', r.data->>'site', 'texte', r.data->>'texte', 'app', r.data->'app',
    'fiche', r.data->'fiche', 'correction', r.data->'correction');
end $$;

-- Samuel écrit la fiche (ou dit pourquoi il n'y arrive pas)
create or replace function public.jeux_prep_ecrire(p_cle text, p_id text, p_fiche jsonb, p_prep jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if p_prep is null or coalesce(p_prep->>'etat', '') not in ('complete', 'partielle', 'erreur') then raise exception 'etat'; end if;
  if p_fiche is not null and (jsonb_typeof(p_fiche) <> 'object' or length(p_fiche::text) > 20000) then raise exception 'fiche'; end if;
  update public.jeux_repertoire
     set data = (case when p_fiche is not null then data || jsonb_build_object('fiche', p_fiche) else data end) - 'correction'
              || jsonb_build_object('prep', p_prep), maj = now()
   where id = p_id and statut = 'a_verifier';
  return found;
end $$;

-- Un joueur demande un jeu (page Jeu › Demander) : il entre directement en création, Samuel s'en occupe
create or replace function public.jeux_demande_ajouter(p_nom text, p_site text default null, p_texte text default null, p_par text default null, p_groupe text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid text := coalesce(auth.jwt()->>'sub', ''); v_nom text := left(btrim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g')), 80);
  v_site text := left(btrim(coalesce(p_site, '')), 200); v_txt text := left(btrim(coalesce(p_texte, '')), 2000); v_cle text; r record; v_id text; n int;
begin
  if v_uid = '' then raise exception 'connexion'; end if;
  if length(v_nom) < 3 then raise exception 'nom'; end if;
  if v_site <> '' and v_site !~* '^(https?://)?[^\s/]+\.[^\s]{2,}' then raise exception 'site'; end if;
  if v_site <> '' and v_site !~* '^https?://' then v_site := 'https://' || v_site; end if;
  select count(*) into n from public.jeux_repertoire t where t.data->'demande'->>'uid' = v_uid and t.cree > now() - interval '1 day';
  if n >= 5 then raise exception 'trop'; end if;
  v_cle := btrim(regexp_replace(lower(v_nom), '[^a-z0-9àâäçéèêëîïôöùûüÿ]+', ' ', 'g'));
  select id, statut into r from public.jeux_repertoire t
   where btrim(regexp_replace(lower(t.data->>'nom'), '[^a-z0-9àâäçéèêëîïôöùûüÿ]+', ' ', 'g')) = v_cle limit 1;
  if r.id is not null then return jsonb_build_object('id', r.id, 'deja', true, 'statut', r.statut); end if;
  v_id := 'demande-' || left(btrim(regexp_replace(translate(v_cle, 'àâäçéèêëîïôöùûüÿ', 'aaaceeeeiioouuuy'), '[^a-z0-9]+', '-', 'g'), '-'), 50) || '-' || substr(md5(random()::text), 1, 4);
  insert into public.jeux_repertoire (id, data) values (v_id, jsonb_build_object('nom', v_nom, 'site', v_site, 'texte', v_txt, 'etape', 'creation',
    'sources', jsonb_build_array('demande'), 'demande', jsonb_build_object('uid', v_uid, 'par', left(coalesce(p_par, ''), 60), 'groupe', left(coalesce(p_groupe, ''), 80),
    'le', (extract(epoch from now()) * 1000)::bigint)));
  return jsonb_build_object('id', v_id, 'deja', false);
end $$;

revoke all on function public.jeux_prep_suivant(text), public.jeux_prep_ecrire(text, text, jsonb, jsonb) from public;
grant execute on function public.jeux_prep_suivant(text), public.jeux_prep_ecrire(text, text, jsonb, jsonb) to anon, authenticated;
revoke all on function public.jeux_demande_ajouter(text, text, text, text, text) from public;
grant execute on function public.jeux_demande_ajouter(text, text, text, text, text) to authenticated;

-- La tâche de chaque minute réveille le serveur du Fanion (une préparation à la fois)
create or replace function prive.jeux_prep_lancer() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select pause from public.terrains_prep_reglage where id = 1) then return; end if;
  if not exists (select 1 from public.jeux_repertoire t where t.statut = 'a_verifier' and (
      (t.data->'prep' is null and t.data->>'etape' = 'creation') or t.data->'prep'->>'etat' in ('en_cours', 'erreur'))) then return; end if;
  perform net.http_post(url := 'https://lefanion.ai/api/jeux/preparer', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cle', (select decrypted_secret from vault.decrypted_secrets where name = 'terrains_prep_cle')),
    timeout_milliseconds := 300000);
end $$;
select cron.unschedule('jeux-preparation') where exists (select 1 from cron.job where jobname = 'jeux-preparation');
-- Les 12 jeux de l'app : Samuel les revoit d'abord. Ce que l'app compte (data.app) reste la référence du calcul.
insert into public.jeux_repertoire (id, data) values
('pelland', '{"nom": "La game à Pelland", "f": "pelland", "etape": "creation", "ordre": 0, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs, en équipes de deux (Rouges et Bleus)", "regles": ["À chaque trou, le joueur au plus bas score net gagne 2 points pour son équipe.", "Le joueur au plus haut score net donne 2 points à l’équipe adverse.", "Égalité entre deux équipes : pas de points ; dans la même équipe : 2 points une seule fois.", "Skin : 1 point à l’équipe du joueur qui l’obtient. S’il ne fait pas la normale (au brut), le point va à l’autre équipe.", "Oiselet (au brut) : 1 point à l’équipe du joueur, pour chaque oiselet.", "Cabane : oiselet brut + skin + plus haut net chez l’adversaire = 12 points pour le trou.", "Press : l’équipe en déficit double les points du trou, skin et oiselets compris ; l’autre peut répondre par un reroll (×4)."], "argent": ["La game : montant de départ gagné par l’équipe qui mène à la fin.", "Chaque revirement (l’équipe qui mène perd son avance : retour à égalité ou l’autre passe devant) ajoute un montant.", "Normales 3 : la skin + la normale gagne le montant choisi (5 $ par défaut), sinon reporté à la normale 3 suivante.", "Chaque point net d’écart vaut le montant par point.", "Montants par joueur."], "handicap": "recommande"}}'::jsonb),
('neuf', '{"nom": "Le 9 points", "f": "neuf", "etape": "creation", "ordre": 1, "extra": false, "sources": ["app"], "app": {"joueurs": "3 joueurs, chacun pour soi", "regles": ["À chaque trou : 5 points au meilleur net, 3 au deuxième, 1 au troisième.", "Égalité : on partage (4-4-1, 5-2-2 ou 3-3-3)."], "argent": ["Chacun gagne ou paie la différence de points avec chaque autre joueur, × le montant par point."], "handicap": "recommande"}}'::jsonb),
('bestball', '{"nom": "Best Ball", "f": "bestball", "etape": "creation", "ordre": 2, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs, en équipes de deux", "regles": ["Le meilleur net de chaque équipe compte.", "L’équipe la plus basse gagne le trou ; égalité : trou partagé."], "argent": ["Écart de trous gagnés × le montant par trou, par joueur."], "handicap": "choix"}}'::jsonb),
('match', '{"nom": "Match play", "f": "match", "etape": "creation", "ordre": 3, "extra": false, "sources": ["app"], "app": {"joueurs": "2 joueurs, un contre un", "regles": ["Au net, avec les coups de handicap de chacun.", "Le plus bas score du trou le gagne ; égalité : trou partagé.", "On compte l’avance en trous (« 2 d’avance »). Dès que l’avance dépasse le nombre de trous qui restent, le match est fini : « gagne 3 et 2 » veut dire 3 trous d’avance avec 2 trous à jouer.", "Égalité après le dernier trou : match nul."], "argent": ["Un seul pari, pour la partie : le gagnant du match empoche le montant ; match nul, personne ne paie."], "handicap": "oblige"}}'::jsonb),
('vegas', '{"nom": "Vegas", "f": "vegas", "etape": "creation", "ordre": 4, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs, en équipes de deux", "regles": ["Sur chaque trou, les deux scores nets de l’équipe forment un nombre, le plus bas d’abord : 4 et 5 donnent 45.", "Un oiselet (au brut) renverse le nombre de l’autre équipe : son 45 devient 54. Oiselet des deux côtés : rien ne change.", "Maximum par joueur : double boguey net, pour garder des nombres à deux chiffres.", "L’écart entre les deux nombres donne les points du trou à l’équipe la plus basse."], "argent": ["Écart de points × le montant par point, par joueur. Les points montent vite : on joue souvent à 0,10 $ ou 0,25 $ le point."], "handicap": "choix"}}'::jsonb),
('nassau', '{"nom": "Nassau", "f": "nassau", "etape": "creation", "ordre": 5, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs, en équipes de deux", "regles": ["Trois paris en Best Ball : l’aller (trous 1 à 9), le retour (10 à 18) et le total des 18 trous.", "Le meilleur net de chaque équipe gagne le trou ; l’équipe qui gagne le plus de trous gagne le pari.", "Égalité dans un pari : personne ne gagne.", "Sur 9 trous : un seul pari."], "argent": ["Chaque pari gagné vaut la mise ; perdu, −la mise. Maximum : 3 fois la mise, par joueur."], "handicap": "recommande"}}'::jsonb),
('wolf', '{"nom": "Wolf", "f": "wolf", "etape": "creation", "ordre": 6, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs ; le loup tourne à chaque trou", "regles": ["Joueur 1 est le loup au trou 1, joueur 2 au trou 2, et ainsi de suite.", "Le loup choisit un partenaire : chaque gagnant fait +1, chaque perdant −1.", "Le loup joue seul : 2 points par adversaire, gagnés ou perdus.", "Seul à l’aveugle (avant les coups de départ) : 3 points par adversaire."], "argent": ["Points × le montant par point."], "handicap": "recommande"}}'::jsonb),
('sixes', '{"nom": "Sixes", "f": "sixes", "etape": "creation", "ordre": 7, "extra": false, "sources": ["app"], "app": {"joueurs": "4 joueurs ; les équipes changent", "regles": ["1+2 contre 3+4, puis 1+3 contre 2+4, puis 1+4 contre 2+3 (6 trous chacun sur 18, 3 sur 9).", "Dans chaque tranche : Best Ball, 1 point par trou gagné."], "argent": ["La tranche gagnée vaut la mise ; perdue, −la mise."], "handicap": "recommande"}}'::jsonb),
('skins', '{"nom": "Skins", "f": "skins", "etape": "creation", "ordre": 8, "extra": false, "sources": ["app"], "app": {"joueurs": "3 ou 4 joueurs, chacun pour soi", "regles": ["Le seul meilleur net du trou gagne le skin.", "Égalité : le skin est reporté et s’ajoute au trou suivant."], "argent": ["Chaque autre joueur paie le montant par skin au gagnant."], "handicap": "recommande"}}'::jsonb),
('snake', '{"nom": "Snake", "f": "snake", "etape": "creation", "ordre": 9, "extra": true, "sources": ["app"], "app": {"joueurs": "2 à 4 joueurs, avec n’importe quel jeu", "regles": ["Celui qui fait 3 roulés (ou plus) sur un vert prend le serpent.", "Il le garde jusqu’à ce qu’un autre joueur fasse 3 roulés.", "Sur un même trou, celui qui en a fait le plus le prend ; égalité : le premier sur la carte.", "Dans l’app : on entre les roulés de chacun sur le trou en cours."], "argent": ["Celui qui a le serpent à la fin paie le montant à chaque autre joueur."], "handicap": null}}'::jsonb),
('junk', '{"nom": "Junk (les extras)", "f": "junk", "etape": "creation", "ordre": 10, "extra": true, "sources": ["app"], "app": {"joueurs": "2 à 4 joueurs, avec n’importe quel jeu", "regles": ["Oiselet (ou mieux) au brut : compté tout seul par l’app.", "Sandy : la normale après être passé par une fosse de sable.", "Greenie : sur une normale 3, le plus près du drapeau sur le vert, et la normale.", "Chippy : la balle entre d’à côté du vert.", "Poley : un roulé réussi plus long que le drapeau.", "Barkie : la balle touche un arbre, et on fait quand même la normale.", "Dans l’app : on coche les exploits de chacun sur le trou en cours."], "argent": ["Chaque exploit vaut le montant, payé par chaque autre joueur."], "handicap": null}}'::jsonb),
('bbb', '{"nom": "Bingo Bango Bongo", "f": "bbb", "etape": "creation", "ordre": 11, "extra": true, "sources": ["app"], "app": {"joueurs": "2 à 4 joueurs, chacun pour soi, avec n’importe quel jeu", "regles": ["Trois points à gagner sur chaque trou, au brut.", "Bingo : le premier dont la balle est sur le vert.", "Bango : une fois toutes les balles sur le vert, la plus près du drapeau.", "Bongo : le premier à entrer sa balle.", "L’ordre de jeu est respecté : le plus loin du trou joue en premier.", "Dans l’app : sur le trou en cours, on donne chaque point à un joueur (ou à personne)."], "argent": ["À la fin, chaque point d’écart entre deux joueurs vaut le montant."], "handicap": null}}'::jsonb)
on conflict (id) do nothing;

-- jeux_prep_ecrire_produit : une fiche complète passe d'elle-même à « Produit » (à relire); partielle, elle reste en « Création »
create or replace function public.jeux_prep_ecrire(p_cle text, p_id text, p_fiche jsonb, p_prep jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.terrains_cle_ok(p_cle) then raise exception 'cle'; end if;
  if p_prep is null or coalesce(p_prep->>'etat', '') not in ('complete', 'partielle', 'erreur') then raise exception 'etat'; end if;
  if p_fiche is not null and (jsonb_typeof(p_fiche) <> 'object' or length(p_fiche::text) > 20000) then raise exception 'fiche'; end if;
  update public.jeux_repertoire
     set data = (case when p_fiche is not null then data || jsonb_build_object('fiche', p_fiche) else data end) - 'correction'
              || jsonb_build_object('prep', p_prep)
              || (case when p_prep->>'etat' = 'complete' then jsonb_build_object('etape', 'produit') else '{}'::jsonb end), maj = now()
   where id = p_id and statut = 'a_verifier';
  return found;
end $$;

-- jeux_fiche_apercu (19 décembre 2026) : l'animation d'une fiche, publiée ou pas encore (bouton « Revoir » de la console)
create or replace function public.jeux_fiche_apercu(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nom', t.data->>'nom', 'anim', t.data->'fiche'->'anim')
    from public.jeux_repertoire t where t.id = p_id and t.statut <> 'ecarte' and t.data->'fiche' ? 'anim';
$$;
revoke all on function public.jeux_fiche_apercu(text) from public;
grant execute on function public.jeux_fiche_apercu(text) to anon, authenticated;
