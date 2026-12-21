#!/usr/bin/env node
/* Essai de la liste des STOP dans worker.js : faux Twilio, fausse base, numéros inventés. node outils/tests-stop.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { webcrypto: C, createHmac } = require('crypto');
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
(async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'stop-')), f = path.join(d, 'worker.mjs'); fs.copyFileSync(path.join(__dirname, '../worker.js'), f);
  const W = (await import('file://' + f.replace(/\\/g, '/'))).default; fs.rmSync(d, { recursive: true });
  const k = await C.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), jwk = { ...await C.subtle.exportKey('jwk', k.publicKey), kid: 'k1' };
  const b = x => Buffer.from(x).toString('base64url'), h = b(JSON.stringify({ alg: 'ES256', kid: 'k1' })), p = b(JSON.stringify({ iss: 'https://wwakxuzuhmdmweluafiz.supabase.co/auth/v1', sub: 'u1', exp: Date.now() / 1000 + 600 }));
  const jeton = `${h}.${p}.${b(Buffer.from(await C.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, Buffer.from(h + '.' + p))))}`;
  let partis = [], notes = [], stop = ['5145550102'], listeOk = true, twilio = null;
  const rep = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
  globalThis.fetch = async (u, o = {}) => { u = String(u);
    if (u.includes('jwks')) return rep({ keys: [jwk] });
    if (u.includes('/liens?')) return rep([{ group_id: 'g1' }]);
    if (u.includes('/telephones?')) return rep(['5145550101', '5145550102', '5145550103'].map(phone => ({ phone })));
    if (u.includes('rpc/textos_arretes')) return listeOk ? rep(stop.map(phone => ({ phone }))) : rep({}, 404);
    if (u.includes('rpc/textos_recu')) { notes.push([JSON.parse(o.body), o.headers.apikey]); return rep(true); }
    if (u.includes('api.twilio.com')) { const c = Object.fromEntries(o.body); if (twilio) return rep(twilio, 400); partis.push(c); return rep({ sid: 'SM1' }); }
    if (u.includes('journal-envois')) return rep({}, 500);
    throw new Error('appel imprévu : ' + u); };
  const env = { TWILIO_ACCOUNT_SID: 'AC-essai', TWILIO_AUTH_TOKEN: 'jeton-essai', TWILIO_FROM: '+14385550000', SUPABASE_SERVICE_ROLE_KEY: 'service-essai' };
  const texter = async (to, text = 'On joue samedi', origine = 'https://app.lefanion.ai') => { partis = []; const r = await W.fetch(new Request('https://lefanion.ai/api/sms', { method: 'POST', headers: { Origin: origine, Authorization: 'Bearer ' + jeton }, body: JSON.stringify({ to, text }) }), env); return { s: r.status, ...await r.json() }; };
  let r = await texter(['5145550101', '5145550102']);
  egal('un seul part', [r.s, r.sent, partis.map(x => x.To)], [200, 1, ['+15145550101']]); egal('la raison', r.failed, [{ to: '5145550102', stop: true, error: 'ne veut plus de textos' }]);
  egal('le texto dit comment arrêter', partis[0].Body, 'On joue samedi\nSTOP pour ne plus recevoir de textos.');
  await texter(['5145550101'], 'Réponds STOP pour arrêter'); egal('pas deux fois', partis[0].Body, 'Réponds STOP pour arrêter');
  listeOk = false; r = await texter(['5145550101']); egal('liste muette : rien ne part', [r.s, partis.length], [503, 0]);
  r = await texter(['5145550101'], 'Match', 'https://app.lechange.ai'); egal('L’Échange comme avant', [r.sent, partis[0].Body], [1, 'Match']); listeOk = true;
  twilio = { code: 21610, message: 'unsubscribed' }; r = await texter(['5145550103']); twilio = null;
  egal('STOP connu de Twilio seulement', [r.sent, r.failed[0].error, notes], [0, 'ne veut plus de textos', [[{ p_e164: '+15145550103', p_arret: true }, 'service-essai']]]);
  const recu = async (Body, e = env, sig) => { notes = []; const u = 'https://lefanion.ai/api/sms/recu', c = { From: '+15145550101', To: '+14385550000', Body };
    sig = sig || createHmac('sha1', 'jeton-essai').update(u + Object.keys(c).sort().map(x => x + c[x]).join('')).digest('base64');
    return (await W.fetch(new Request(u, { method: 'POST', headers: { 'X-Twilio-Signature': sig }, body: new URLSearchParams(c) }), e)).status; };
  for (const x of ['STOP', ' stop. ', 'Arrêt', 'ARRÊTER', 'désabonner']) { egal(x, [await recu(x), notes[0] && notes[0][0]], [200, { p_e164: '+15145550101', p_arret: true }]); }
  egal('START', [await recu('Start'), notes[0][0].p_arret], [200, false]);
  for (const x of ['Oui', 'stop la pluie!', '']) egal('ignoré : ' + x, [await recu(x), notes.length], [200, 0]);
  egal('mauvaise signature', [await recu('STOP', env, 'AAAA'), notes.length], [403, 0]); egal('pas de la base64', await recu('STOP', env, '***'), 403);
  egal('sans clé de service : Twilio voit l’erreur', await recu('STOP', { ...env, SUPABASE_SERVICE_ROLE_KEY: '' }), 503);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})();
