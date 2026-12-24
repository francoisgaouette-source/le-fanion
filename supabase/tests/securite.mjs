// Essai de 20261223_securite.sql dans un Postgres en mémoire (PGlite), comptes et numéros inventés. Rien ne touche une vraie base.
// node supabase/tests/securite.mjs <dossier de @electric-sql/pglite>
import { readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join } from 'node:path'; import assert from 'node:assert/strict';
const { PGlite } = await import(pathToFileURL(join(process.argv[2], 'dist/index.js')).href);
const ici = import.meta.dirname, lire = f => readFileSync(join(ici, '..', f), 'utf8'), db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth, public to anon, authenticated, service_role; create publication supabase_realtime;`);
await db.exec(lire('schema.sql'));
const M = lire('migrations/20261223_securite.sql'); await db.exec(M); await db.exec(M);   // deux fois : sans effet
// Comme dans Supabase : les rôles ont les droits sur les tables, la sécurité vient des règles RLS
await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated, service_role;`);
// Un groupe : Paul le propriétaire, Olga l'organisatrice, Marc et Annie membres, Libre sans compte, Vieux (ancien compte Firebase)
await db.exec(`insert into groupes (id, owner, organizers) values ('g1', 'paul', '{olga}'), ('g2', 'zoe', '{}');
  insert into joueurs (id, group_id, acct) values ('paul','g1','u-paul'), ('olga','g1','u-olga'), ('marc','g1','u-marc'), ('annie','g1','u-annie'),
    ('libre','g1',''), ('vieux','g1','fb-vieux'), ('zoe','g2','u-zoe');
  insert into telephones values ('paul','g1','5145550101','+15145550101'), ('olga','g1','5145550102','+15145550102'), ('marc','g1','5145550103','+15145550103'),
    ('annie','g1','5145550104','+15145550104'), ('vieux','g1','5145550109','+15145550109'), ('zoe','g2','5145550120','+15145550120');
  insert into liens (uid, player_id, group_id) values ('u-paul','paul','g1'), ('u-olga','olga','g1'), ('u-marc','marc','g1'), ('u-annie','annie','g1'), ('u-zoe','zoe','g2');
  insert into admins values ('u-equipe'), ('fb-vieux');
  insert into anciens_comptes values ('fb-vieux', 'vieux');
  insert into terrains (id, data) values ('qc-versant', '{"name":"Le Versant"}');`);
let ok = 0;
const comme = (role, uid, tel, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [uid ? JSON.stringify({ sub: uid, phone: tel || '' }) : '']); await tx.exec('set local role ' + role);
  return (await tx.query(sql)).rows; });
const qui = (uid, tel) => sql => comme('authenticated', uid, tel, sql);
const paul = qui('u-paul', '15145550101'), olga = qui('u-olga', '15145550102'), marc = qui('u-marc', '15145550103'), equipe = qui('u-equipe', '');
const egal = (nom, a, b) => { assert.deepEqual(a, b, nom); ok++; }, refuse = async (nom, p) => { await assert.rejects(p, nom); ok++; };
const tel = async id => ((await db.query(`select phone from telephones where player_id = $1`, [id])).rows[0] || {}).phone || null;
const acct = async id => (await db.query(`select acct, auth_email from joueurs where id = $1`, [id])).rows[0];
// L'app écrit le numéro comme savePhone (src/commun/base.js) : un upsert dans telephones
const upsert = (id, g, num) => `insert into telephones (player_id, group_id, phone, e164) values ('${id}', '${g}', '${num}', '+1${num}')
  on conflict (player_id) do update set group_id = excluded.group_id, phone = excluded.phone, e164 = excluded.e164`;

// ---- 1a. Le numéro d'un autre joueur
await refuse('Marc ne met pas son numéro sur la fiche du propriétaire', marc(upsert('paul', 'g1', '5145550103')));
await refuse('ni sur celle d’Annie', marc(upsert('annie', 'g1', '5145550103')));
await refuse('ni sur une fiche sans numéro', marc(upsert('libre', 'g1', '5145550103')));
await marc(`update telephones set phone = '5145550103', e164 = '+15145550103' where player_id = 'paul'`);
await marc(`delete from telephones where player_id = 'annie'`);
egal('les numéros de Paul et d’Annie n’ont pas bougé', [await tel('paul'), await tel('annie')], ['5145550101', '5145550104']);
await marc(upsert('marc', 'g1', '5145550113')); egal('Marc change son propre numéro', await tel('marc'), '5145550113');
await olga(upsert('marc', 'g1', '5145550103')); egal('l’organisatrice change le numéro de Marc', await tel('marc'), '5145550103');
await olga(upsert('libre', 'g1', '5145550105')); egal('l’organisatrice ajoute un joueur avec son numéro', await tel('libre'), '5145550105');
await paul(upsert('annie', 'g1', '5145550114')); egal('le propriétaire change le numéro d’Annie', await tel('annie'), '5145550114');
await refuse('Zoé (autre groupe) ne touche pas au groupe de Paul', qui('u-zoe', '15145550120')(upsert('annie', 'g1', '5145550120')));

// ---- 1b. acct et auth_email
await refuse('Marc ne prend pas le compte d’Annie (acct)', marc(`update joueurs set acct = 'u-marc' where id = 'annie'`));
await refuse('ni son courriel (auth_email)', marc(`update joueurs set auth_email = 'marc@x.test' where id = 'annie'`));
await refuse('le propriétaire non plus', paul(`update joueurs set acct = '' where id = 'annie'`));
await refuse('un nouveau joueur ne naît pas relié à un compte', paul(`insert into joueurs (id, group_id, acct) values ('faux', 'g1', 'u-marc')`));
egal('la fiche d’Annie est intacte', await acct('annie'), { acct: 'u-annie', auth_email: '' });
await marc(`update joueurs set data = data || '{"name":"Marc T."}' where id = 'marc'`);
egal('le reste de la fiche se modifie toujours', (await db.query(`select data->>'name' n from joueurs where id = 'marc'`)).rows[0].n, 'Marc T.');
await paul(`insert into joueurs (id, group_id, data) values ('neuf', 'g1', '{"name":"Neuf"}')`);
egal('le propriétaire ajoute un joueur (sans compte)', (await acct('neuf')).acct, '');

// ---- 1c. relier_joueur
egal('cas normal : la personne invitée (son cellulaire) se relie à sa fiche', (await qui('u-lise', '15145550105')(`select relier_joueur('libre') g`))[0].g, 'g1');
egal('la fiche reçoit son compte', (await acct('libre')).acct, 'u-lise');
egal('Marc se relie de nouveau à sa propre fiche', (await marc(`select relier_joueur('marc') g`))[0].g, 'g1');
await olga(upsert('annie', 'g1', '5145550199'));   // même un organisateur qui y met un autre numéro…
await refuse('…ne fait pas prendre la fiche d’Annie, déjà reliée à un autre compte', qui('u-intrus', '15145550199')(`select relier_joueur('annie')`));
egal('Annie garde son compte', (await acct('annie')).acct, 'u-annie');
egal('aucun lien pour l’intrus', (await db.query(`select count(*)::int n from liens where uid = 'u-intrus'`)).rows[0].n, 0);
await refuse('sans le bon cellulaire : refusé comme avant', qui('u-x', '15145550177')(`select relier_joueur('paul')`));

// ---- 1d. Ancien compte (Firebase) : repris, sans le droit admins
egal('le nouveau compte du joueur reprend son ancien compte', (await qui('u-vieux', '15145550109')(`select relier_joueur('vieux') g`))[0].g, 'g1');
egal('la fiche passe au nouveau compte', (await acct('vieux')).acct, 'u-vieux');
egal('admins n’est pas transféré', (await db.query(`select uid from admins order by uid`)).rows.map(x => x.uid), ['fb-vieux', 'u-equipe']);
egal('l’ancien compte est réglé', (await db.query(`select count(*)::int n from anciens_comptes`)).rows[0].n, 0);

// ---- 2. Terrains
await marc(`update terrains set data = '{"name":"Piégé"}' where id = 'qc-versant'`);
egal('un compte ordinaire ne modifie pas un terrain', (await db.query(`select data->>'name' n from terrains where id = 'qc-versant'`)).rows[0].n, 'Le Versant');
await refuse('ni n’en crée un qc-…', marc(`insert into terrains (id, data) values ('qc-faux', '{}')`));
await refuse('ni pinegrove', marc(`insert into terrains (id, data) values ('pinegrove', '{}')`));
await equipe(`update terrains set data = '{"name":"Le Versant 2"}' where id = 'qc-versant'`);
egal('l’équipe modifie un terrain', (await db.query(`select data->>'name' n from terrains where id = 'qc-versant'`)).rows[0].n, 'Le Versant 2');
await equipe(`insert into terrains (id, data) values ('qc-neuf', '{}')`);
egal('l’équipe crée un terrain', (await db.query(`select count(*)::int n from terrains where id = 'qc-neuf'`)).rows[0].n, 1);
egal('tout le monde lit les terrains', (await marc(`select count(*)::int n from terrains`))[0].n, 2);

// ---- Chemins de la base qui écrivent acct (security definer) : toujours permis
await qui('u-neuve', '15145550150')(`select creer_groupe('g3', 'neuve', '{"name":"G3"}', '{"name":"Neuve"}')`);
egal('creer_groupe relie le fondateur et son numéro', [(await acct('neuve')).acct, await tel('neuve')], ['u-neuve', '5145550150']);
await comme('service_role', null, null, `update joueurs set acct = '' where id = 'neuf'`);
egal('le service (console) peut encore régler une fiche', (await acct('neuf')).acct, '');
console.log(`${ok} tests réussis.`); process.exit(0);
