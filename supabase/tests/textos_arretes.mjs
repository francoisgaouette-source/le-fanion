// Essai de 20261221_textos_arretes.sql dans un Postgres en mémoire (PGlite), numéros inventés. Rien ne touche une vraie base.
// node supabase/tests/textos_arretes.mjs <dossier de @electric-sql/pglite>
import { readFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { join } from 'node:path'; import assert from 'node:assert/strict';
const { PGlite } = await import(pathToFileURL(join(process.argv[2], 'dist/index.js')).href);
const ici = import.meta.dirname, lire = f => readFileSync(join(ici, '..', f), 'utf8'), db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth, public to anon, authenticated, service_role; create publication supabase_realtime;`);
await db.exec(lire('schema.sql')); await db.exec(lire('migrations/20261206_mes_donnees.sql'));
const M = lire('migrations/20261221_textos_arretes.sql'); await db.exec(M); await db.exec(M);   // deux fois : sans effet
await db.exec(`insert into groupes (id) values ('g1'), ('g2');
  insert into joueurs (id, group_id) values ('annie','g1'), ('marc','g1'), ('marc2','g2'), ('luc','g2');
  insert into telephones values ('annie','g1','5145550101','+15145550101'), ('marc','g1','5145550102','+15145550102'), ('marc2','g2','5145550102','+15145550102'), ('luc','g2','5145550103','+15145550103');
  insert into liens (uid, player_id, group_id) values ('u-annie','annie','g1'), ('u-marc','marc','g1'), ('u-luc','luc','g2');`);
let ok = 0;
const comme = (role, uid, tel, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [uid ? JSON.stringify({ sub: uid, phone: tel }) : '']); await tx.exec('set local role ' + role);
  return (await tx.query(sql)).rows; });
const annie = q => comme('authenticated', 'u-annie', '15145550101', q), marc = q => comme('authenticated', 'u-marc', '15145550102', q), luc = q => comme('authenticated', 'u-luc', '15145550103', q), serveur = q => comme('service_role', null, null, q);
const egal = (nom, a, b) => { assert.deepEqual(a, b, nom); ok++; }, refuse = async (nom, p) => { await assert.rejects(p, nom); ok++; };
const liste = async qui => (await qui(`select player_id from textos_arretes('g1') order by 1`)).map(x => x.player_id), moi = async (qui, v = 'null') => (await qui(`select mes_textos(${v}) r`))[0].r;
egal('personne au départ', await liste(annie), []);
egal('Marc reçoit', await moi(marc), { numero: true, arrete: false, source: null });
egal('Marc arrête dans l’app', await moi(marc, 'false'), { numero: true, arrete: true, source: 'app' });
egal('Annie le voit', await liste(annie), ['marc']);
egal('son autre groupe aussi', (await luc(`select player_id from textos_arretes('g2')`)).map(x => x.player_id), ['marc2']);
await refuse('Luc ne lit pas le groupe d’Annie', luc(`select * from textos_arretes('g1')`));
egal('Annie ne change pas le choix de Marc', (await moi(annie, 'true')).arrete, false); egal('Marc toujours arrêté', await liste(annie), ['marc']);
egal('Marc reprend', (await moi(marc, 'true')).arrete, false); egal('liste vide', await liste(annie), []);
await serveur(`select textos_recu('+15145550102', true)`);
egal('STOP par texto', await moi(marc), { numero: true, arrete: true, source: 'texto' });
egal('l’app ne défait pas un STOP par texto', (await moi(marc, 'true')).arrete, true);
egal('dans mes données', (await marc(`select mes_donnees() d`))[0].d.mes_textos_arretes.source, 'texto');
egal('Annie : rien dans ses données', (await annie(`select mes_donnees() d`))[0].d.mes_textos_arretes, null);
await serveur(`select textos_recu('+15145550102', false)`); egal('START', await liste(annie), []);
egal('numéro invalide', (await serveur(`select textos_recu('5145550102', true) r`))[0].r, false);
egal('sans cellulaire', (await comme('authenticated', 'u-x', '', `select mes_textos(false) r`))[0].r, { numero: false, arrete: false });
await refuse('un membre ne note pas un STOP', annie(`select textos_recu('+15145550103', true)`));
await refuse('un visiteur ne lit rien', comme('anon', null, null, `select mes_textos()`));
await refuse('table fermée', annie(`select * from private.inv_arrets`));
console.log(`${ok} tests réussis.`); process.exit(0);
