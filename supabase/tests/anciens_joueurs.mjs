// Essai de 20261224_cellulaires_organisateurs.sql et 20261225_anciens_joueurs.sql dans un Postgres en mémoire (PGlite), gens et numéros inventés.
// node supabase/tests/anciens_joueurs.mjs <dossier de @electric-sql/pglite>
import { readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join } from 'node:path'; import assert from 'node:assert/strict';
const { PGlite } = await import(pathToFileURL(join(process.argv[2], 'dist/index.js')).href);
const ici = import.meta.dirname, lire = f => readFileSync(join(ici, '..', f), 'utf8'), db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth, public to anon, authenticated, service_role; create publication supabase_realtime;`);
for (const f of ['schema.sql', 'migrations/20261206_mes_donnees.sql', 'migrations/20261221_textos_arretes.sql', 'migrations/20261223_securite.sql', 'migrations/20261224_cellulaires_organisateurs.sql']) await db.exec(lire(f));
// Comme dans Supabase : les rôles ont les droits sur les tables, la sécurité vient des règles RLS ; donnees_maj, telle qu'en ligne (absente de schema.sql)
await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
  create or replace function public.donnees_maj(p_group text, p_patch jsonb) returns void language sql set search_path to 'public' as $f$
    insert into donnees_groupe (group_id, data, updated_at) values (p_group, coalesce(p_patch, '{}'::jsonb), now())
    on conflict (group_id) do update set data = donnees_groupe.data || excluded.data, updated_at = now() $f$`);
const A = { name: 'Alain', phone: '5145550111', retireLe: 1000 }, B = { name: 'Béa', phone: '1 514 555-0112', retireLe: 2000 }, C = { name: 'Carl', phone: '', retireLe: 3000 }, D = { name: 'Marc encore', phone: '5145550102', retireLe: 4000 };
await db.exec(`insert into groupes (id, owner) values ('g1', 'annie'), ('g2', 'luc'), ('g3', '');
  insert into joueurs (id, group_id) values ('annie','g1'), ('marc','g1'), ('luc','g2');
  insert into telephones values ('annie','g1','5145550101','+15145550101'), ('marc','g1','5145550102','+15145550102'), ('luc','g2','5145550103','+15145550103');
  insert into liens (uid, player_id, group_id) values ('u-annie','annie','g1'), ('u-marc','marc','g1'), ('u-luc','luc','g2');`);
await db.query(`insert into donnees_groupe (group_id, data) values ('g1', $1), ('g2', '{"etiquettes":[1]}'), ('g3', '{"joueursRetires":"abîmé","reste":1}')`, [JSON.stringify({ joueursRetires: [A, B, C, D, 'bris'], ligue: { nom: 'Mardi' } })]);
const M = lire('migrations/20261225_anciens_joueurs.sql'); await db.exec(M); await db.exec(M);   // deux fois : sans effet
let ok = 0;
const comme = (role, uid, sql, p) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [uid ? JSON.stringify({ sub: uid }) : '']); await tx.exec('set local role ' + role); return (await tx.query(sql, p)).rows; });
const annie = (q, p) => comme('authenticated', 'u-annie', q, p), marc = (q, p) => comme('authenticated', 'u-marc', q, p), luc = (q, p) => comme('authenticated', 'u-luc', q, p);
const egal = (nom, a, b) => { assert.deepEqual(a, b, nom); ok++; }, refuse = async (nom, p) => { await assert.rejects(p, nom); ok++; };
const anciens = async qui => (await qui(`select name, phone from anciens_joueurs order by retire_le`)).map(x => [x.name, x.phone]), idDe = async nom => (await db.query(`select id from anciens_joueurs where name = $1`, [nom])).rows[0]?.id;
const partage = async g => (await db.query(`select data from donnees_groupe where group_id = $1`, [g])).rows[0].data, nb = async (t, w = 'true') => (await db.query(`select count(*)::int n from ${t} where ${w}`)).rows[0].n;
const TOUS = [['Alain', '5145550111'], ['Béa', '5145550112'], ['Carl', ''], ['Marc encore', '5145550102']];
egal('le transfert garde chaque nom et chaque numéro, sans doublon', await anciens(annie), TOUS);
egal('la liste partagée est vide, le reste ne bouge pas', [await partage('g1'), await partage('g2'), await partage('g3')], [{ ligue: { nom: 'Mardi' } }, { etiquettes: [1] }, { reste: 1 }]);
egal('un membre ne voit aucun ancien joueur', await anciens(marc), []); egal('ni quelqu’un d’un autre groupe', await anciens(luc), []);
await refuse('un visiteur non plus', comme('anon', null, `select * from anciens_joueurs`)); await refuse('personne n’en ajoute directement', annie(`insert into anciens_joueurs (id, group_id) values ('x', 'g1')`));
// A et B : une vieille page renvoie la liste restante (B), ou un membre l'écrit lui-même
const vieille = q => q(`select donnees_maj('g1', $1)`, [JSON.stringify({ joueursRetires: [B], updatedAt: 9 })]);
await vieille(annie); egal('vieille page : la liste n’entre plus, le reste de l’écriture passe', await partage('g1'), { ligue: { nom: 'Mardi' }, updatedAt: 9 });
await vieille(marc); await marc(`update donnees_groupe set data = data || '{"joueursRetires":[1]}' where group_id = 'g1'`); egal('un membre non plus', 'joueursRetires' in await partage('g1'), false);
egal('A et B restent chez la propriétaire', await anciens(annie), TOUS);
// Enlever
const a = await idDe('Alain'), b = await idDe('Béa'), c = await idDe('Carl'), d = await idDe('Marc encore');
egal('un membre n’enlève rien', (await marc(`delete from anciens_joueurs where id = $1 returning id`, [a])).length, 0);
await annie(`delete from anciens_joueurs where id = $1`, [a]); egal('A enlevé, B reste', await anciens(annie), TOUS.slice(1));
await vieille(annie); await db.exec(M); egal('ni la vieille page ni la migration relancée ne ramènent A', await anciens(annie), TOUS.slice(1));
// Remettre
const remettre = async (qui, id) => (await qui(`select remettre_ancien($1) r`, [id]))[0].r;
await refuse('un membre ne remet personne', remettre(marc, b)); await refuse('ni un autre groupe', remettre(luc, b)); await refuse('un id inventé', remettre(annie, 'rien')); await refuse('sans compte', comme('anon', null, `select remettre_ancien('${b}')`));
egal('B revient', await remettre(annie, b), { id: 'ancien-' + b, deja: false });
egal('B : un joueur, son numéro, plus dans les anciens', [await nb('joueurs', `group_id = 'g1'`), (await db.query(`select phone, e164 from telephones where player_id = $1`, ['ancien-' + b])).rows, await anciens(annie)], [3, [{ phone: '5145550112', e164: '+15145550112' }], TOUS.slice(2)]);
egal('sa fiche ne montre que les deux derniers chiffres', (await db.query(`select data - 'createdAt' - 'updatedAt' d from joueurs where id = $1`, ['ancien-' + b])).rows[0].d, { id: 'ancien-' + b, name: 'Béa', groupId: 'g1', membre: false, phoneHint: '12' });
egal('deuxième essai (réponse perdue) : le même joueur, rien de créé', [await remettre(annie, b), await nb('joueurs', `group_id = 'g1'`)], [{ id: 'ancien-' + b, deja: true }, 3]);
await refuse('un membre n’apprend rien par un deuxième essai', remettre(marc, b));
egal('le cellulaire est déjà dans le groupe : rien de créé, l’ancien reste', [await remettre(annie, d), await nb('joueurs', `group_id = 'g1'`), (await anciens(annie)).length], [{ id: 'marc', deja: true }, 3, 2]);
// Un membre reçoit le même refus, que l'ancien existe, que son numéro soit déjà pris ou libre, ou que rien n'existe : ni nom ni numéro (ChatGPT, dossier 7afb153f)
const refus = id => remettre(marc, id).then(() => 'accepté', e => [e.code, e.message, e.detail || '', e.hint || '']);
const r0 = await refus('rien'); egal('le refus ne dit rien', r0, ['42501', 'Seul l’organisateur remet un joueur.', '', '']);
egal('même refus : numéro pris, ancien sans numéro, déjà remis', [await refus(d), await refus(c), await refus(b)], [r0, r0, r0]);
egal('sans cellulaire : un joueur, aucun numéro', [await remettre(annie, c), await nb('telephones', `player_id = 'ancien-${c}'`)], [{ id: 'ancien-' + c, deja: false }, 0]);
egal('un membre ne reçoit que son numéro', (await marc(`select phone from telephones`)).map(x => x.phone), ['5145550102']);
egal('la propriétaire les reçoit tous', (await annie(`select phone from telephones order by 1`)).map(x => x.phone), ['5145550101', '5145550102', '5145550112']);
// Tout ou rien : le groupe est plein
await db.exec(`insert into anciens_joueurs values ('plein', 'g1', 'Zoé', '5145550119', 5); update groupes set n_players = 500 where id = 'g1'`);
await refuse('groupe plein', remettre(annie, 'plein')); egal('rien n’a changé', [await nb('joueurs', `id = 'ancien-plein'`), await nb('telephones', `phone = '5145550119'`), await nb('anciens_joueurs', `id = 'plein'`)], [0, 0, 1]);
// Le groupe passe à Marc
await db.exec(`update groupes set owner = 'marc' where id = 'g1'`);
egal('le nouveau propriétaire voit les anciens joueurs', (await anciens(marc)).map(x => x[0]), ['Zoé', 'Marc encore']); egal('l’ancienne propriétaire ne les voit plus', await anciens(annie), []); await refuse('et n’en remet plus', remettre(annie, 'plein'));
console.log(`${ok} tests réussis.`); process.exit(0);
