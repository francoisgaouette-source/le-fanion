#!/usr/bin/env node
/* Messages ne s'ouvre pas tant que la liste des STOP n'est pas connue (src/commun/textos-push.js).
   Faux objets, aucun réseau, aucun texto : node outils/tests-stop-messages.js */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/commun/textos-push.js'), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
function monde({ connus, lecture, mode = 'cloud', stopTextos = true, serveur = false, panne = false }) {
  const m = { ouverts: [], avis: [], lectures: 0 }, loc = { set href(u) { m.ouverts.push(u); } }, win = { location: loc, addEventListener() { } }; win.top = win;
  const liste = l => ({ gid: 'g1', joueurs: new Set(), nums: new Set(l) });
  const Store = { mode, gid: 'g1', uid: 'u1', arrets: connus ? liste(connus) : null, token: async () => 'j', listPlayers: async () => { m.lectures++; if (lecture === 'erreur') throw new Error('réseau'); if (lecture) Store.arrets = liste(lecture); return []; } };
  const env = { window: win, location: { hostname: 'app.lefanion.ai' }, document: { addEventListener() { } }, navigator: { userAgent: 'Android' }, MARQUE: { api: '', duNom: '', site: '' }, SPORT: { stopTextos }, Store, S: { players: [], bank: [], view: '' },
    toast: t => m.avis.push(t), dix: n => String(n || '').replace(/\D/g, '').slice(-10), fmtPhone: x => x, esc: x => x, render() { }, APP: '', setTimeout: f => f(), lignePayant: () => '', joueursGratuits: () => [],
    fetch: async u => { if (String(u).endsWith('/status')) return { ok: true, json: async () => ({ ready: serveur }) }; if (panne) throw new Error('coupure'); return { ok: true, json: async () => ({ sent: 1 }) }; } };
  // Ce que le fichier déclare lui-même n'a pas à être fourni
  for (const k of Object.keys(env)) if (new RegExp('^  (?:const|let|function|async function) ' + k + '\\b', 'm').test(src)) delete env[k];
  const f = new Function(...Object.keys(env), src + '\nreturn { openSms, openSmsApp };')(...Object.values(env)); return { ...f, m, Store };
}
const A = '5145550101', B = '5145550102';
(async () => {
  let x = monde({ connus: [B] }); await x.openSmsApp([A, B], 'Salut');
  egal('liste connue : le refus est retiré, sans relire', [x.m.ouverts.length, x.m.ouverts[0].includes(A), x.m.ouverts[0].includes(B), x.m.lectures], [1, true, false, 0]);
  x = monde({ lecture: [B] }); await x.openSmsApp([A, B], 'Salut');
  egal('liste relue : le refus est retiré', [x.m.ouverts.length, x.m.ouverts[0].includes(A), x.m.ouverts[0].includes(B), x.m.lectures], [1, true, false, 1]);
  for (const lecture of ['erreur', null]) { x = monde({ lecture }); const r = await x.openSmsApp([A], 'Salut'); egal('liste muette (' + lecture + ') : rien ne s’ouvre', [r, x.m.ouverts.length, x.m.lectures, x.m.avis.length], [false, 0, 1, 1]); }
  x = monde({ lecture: 'erreur' }); egal('par openSms, sans serveur de textos', [await x.openSms([A], 'Salut'), x.m.ouverts.length], [false, 0]);
  x = monde({ lecture: 'erreur', serveur: true, panne: true }); egal('le serveur de textos coupe', [await x.openSms([A], 'Salut'), x.m.ouverts.length], [false, 0]);
  x = monde({ connus: [B], serveur: true, panne: true }); await x.openSms([A, B], 'Salut'); egal('le serveur coupe, liste connue : Messages sans le refus', [x.m.ouverts.length, x.m.ouverts[0].includes(B)], [1, false]);
  x = monde({ connus: [B] }); egal('seul le refus : rien', [await x.openSmsApp([B], 'Salut'), x.m.ouverts.length], [false, 0]);
  x = monde({ connus: [B], lecture: 'erreur' }); x.Store.gid = 'g2'; egal('la liste d’un autre groupe ne compte pas', [await x.openSmsApp([A], 'Salut'), x.m.ouverts.length], [false, 0]);
  x = monde({ lecture: 'erreur' }); await x.openSmsApp([], 'Salut'); egal('sans destinataire : Messages s’ouvre', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ mode: 'local' }); await x.openSmsApp([A], 'Salut'); egal('sans compte : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ stopTextos: false }); await x.openSmsApp([A], 'Salut'); egal('L’Échange : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
