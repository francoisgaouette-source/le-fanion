#!/usr/bin/env node
/* La liste des STOP est relue à chaque ouverture de Messages ; lecture ratée = rien ne s'ouvre (src/commun/textos-push.js).
   Faux objets, aucun réseau, aucun texto : node outils/tests-stop-messages.js */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/commun/textos-push.js'), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
function monde({ connus, lecture = [], mode = 'cloud', stopTextos = true, serveur = false, panne = false }) {
  const m = { ouverts: [], avis: [], lectures: 0, lecture }, loc = { set href(u) { m.ouverts.push(u); } }, win = { location: loc, addEventListener() { } }; win.top = win;
  const liste = l => ({ gid: 'g1', joueurs: new Set(), nums: new Set(l) });
  // lecture : liste des refus, 'coupure', 'refus' (la base répond une erreur), 'vide' (réponse sans liste), 'lente' (jamais de réponse), 'change' (le groupe change pendant la lecture)
  const Store = { mode, gid: 'g1', uid: 'u1', arrets: connus ? liste(connus) : null, token: async () => 'j', sb: { rpc: async (nom, p) => {
    m.lectures++; m.demande = [nom, p.p_group]; const l = m.lecture;
    if (l === 'coupure') throw new Error('réseau'); if (l === 'refus') return { data: null, error: { code: '42501' } }; if (l === 'vide') return { data: null, error: null };
    if (l === 'lente') return new Promise(() => { }); if (l === 'change') { Store.gid = 'g2'; return { data: [], error: null }; }
    return { data: l.map(n => ({ player_id: 'p-' + n, phone: n })), error: null }; } } };
  const env = { window: win, location: { hostname: 'app.lefanion.ai' }, document: { addEventListener() { } }, navigator: { userAgent: 'Android' }, MARQUE: { api: '', duNom: '', site: '' }, SPORT: { stopTextos }, Store, S: { players: [], bank: [], view: '' },
    toast: t => m.avis.push(t), dix: n => String(n || '').replace(/\D/g, '').slice(-10), fmtPhone: x => x, esc: x => x, render() { }, APP: '', setTimeout: f => setTimeout(f, 0), lignePayant: () => '', joueursGratuits: () => [],
    fetch: async u => { if (String(u).endsWith('/status')) return { ok: true, json: async () => ({ ready: serveur }) }; if (panne) throw new Error('coupure'); return { ok: true, json: async () => ({ sent: 1 }) }; } };
  // Ce que le fichier déclare lui-même n'a pas à être fourni
  for (const k of Object.keys(env)) if (new RegExp('^  (?:const|let|function|async function) ' + k + '\\b', 'm').test(src)) delete env[k];
  const f = new Function(...Object.keys(env), src + '\nreturn { openSms, openSmsApp };')(...Object.values(env)); return { ...f, m, Store };
}
const A = '5145550101', B = '5145550102', a = x => x.m.ouverts.map(u => [u.includes(A), u.includes(B)]);
(async () => {
  let x = monde({ connus: [B], lecture: [B] }); await x.openSmsApp([A, B], 'Salut');
  egal('le refus est retiré, l’autre reste', [a(x), x.m.demande], [[[true, false]], ['textos_arretes', 'g1']]);
  x = monde({ connus: [], lecture: [] }); await x.openSmsApp([A, B], 'Salut'); egal('lecture réussie mais vide : tout le monde', [a(x), x.m.avis], [[[true, true]], []]);
  x = monde({ lecture: [] }); await x.openSmsApp([A], 'Salut'); egal('jamais lue avant, puis vide : s’ouvre', a(x), [[true, false]]);
  // Groupes A et B : la liste du groupe ouvert est vide, puis le joueur dit STOP dans un autre groupe (même numéro)
  x = monde({ connus: [], lecture: 'coupure' }); egal('ancienne liste vide, relecture ratée : fermé', [await x.openSmsApp([A, B], 'Salut'), a(x), x.m.avis.length], [false, [], 1]);
  x.m.lecture = [B]; await x.openSmsApp([A, B], 'Salut'); egal('lecture suivante réussie : le refus est exclu, l’autre reste', a(x), [[true, false]]);
  await x.openSmsApp([A, B], 'Salut'); egal('relue à chaque ouverture', x.m.lectures, 3);
  x = monde({ connus: [], lecture: [B] }); egal('seul un refus tout neuf : rien', [await x.openSmsApp([B], 'Salut'), a(x)], [false, []]);
  x = monde({ connus: [B], lecture: [] }); await x.openSmsApp([B], 'Salut'); egal('il a repris les textos (START) : s’ouvre', a(x), [[false, true]]);
  for (const lecture of ['coupure', 'refus', 'vide', 'lente', 'change']) for (const connus of [undefined, [B]]) {
    x = monde({ connus, lecture }); egal(`lecture « ${lecture} », ${connus ? 'ancienne liste' : 'aucune liste'} : fermé`, [await x.openSmsApp([A], 'Salut'), a(x), x.m.avis.length], [false, [], 1]); }
  // L'autre chemin : openSms, quand le service de textos n'est pas branché ou coupe
  for (const o of [{}, { serveur: true, panne: true }]) { const nom = o.serveur ? 'le service coupe' : 'service non branché';
    x = monde({ connus: [], lecture: 'coupure', ...o }); egal(nom + ', lecture ratée : fermé', [await x.openSms([A], 'Salut'), a(x)], [false, []]);
    x = monde({ connus: [], lecture: [B], ...o }); await x.openSms([A, B], 'Salut'); egal(nom + ', refus tout neuf : exclu', a(x), [[true, false]]);
    x = monde({ connus: [], lecture: [], ...o }); await x.openSms([A, B], 'Salut'); egal(nom + ', liste vide : tout le monde', a(x), [[true, true]]); }
  x = monde({ connus: [], lecture: 'coupure', serveur: true }); await x.openSms([A], 'Salut'); egal('le service envoie : Messages ne sert pas, aucune relecture ici', [a(x), x.m.lectures], [[], 0]);
  x = monde({ lecture: 'coupure' }); await x.openSmsApp([], 'Salut'); egal('sans destinataire : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ mode: 'local' }); await x.openSmsApp([A], 'Salut'); egal('sans compte : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ stopTextos: false }); await x.openSmsApp([A], 'Salut'); egal('L’Échange : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
