#!/usr/bin/env node
/* Tests de l'ancienne file des scores (rangerFile et envoyerPartie, src/golf/donnees.js), sur un faux appareil et une fausse base :
   node outils/tests-file.js */
'use strict';
const fs = require('fs'), path = require('path'), lire = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'golf', f), 'utf8').replace(/\r/g, '');
const d = lire('donnees.js'), c = lire('corrections.js');
const methode = nom => { const l = d.split('\n'), i = l.findIndex(x => new RegExp('^    (async )?' + nom + '\\(').test(x)); if (/\},$/.test(l[i])) return l[i]; let j = i; while (l[j] !== '    },') j++; return l.slice(i, j + 1).join('\n'); };
const calculs = c.slice(0, c.indexOf('  // Quand les deux ont touché au même score'));
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const copie = x => JSON.parse(JSON.stringify(x)), T = 1000;
// Une carte de B ; o : les scores du premier joueur, par trou
const carte = (o, maj, qui = 'u-b', app = 'MOI') => { const scores = {}; for (let h = 1; h <= 18; h++) scores[h] = [o[h] == null ? null : o[h], null]; return { id: 'p1', groupId: 'g', ownerUid: qui, appareil: app, updatedAt: maj, players: [{ name: 'Annie' }, { name: 'Benoît' }], scores }; };
function appareil(stock, enLigne, uid = 'u-b', ses = { uid }) {
  const m = copie(stock), base = enLigne ? copie(enLigne) : null, srv = { carte: base, envois: 0 }; m['fanion.appareil'] = 'MOI';
  const ls = { get: (k, x) => k in m ? copie(m[k]) : x, set: (k, v) => { m[k] = copie(v); } };
  const srvEssais = () => (srv.essais || []).length;
  // La fausse base : lecture, création (refusée si la carte existe), écriture conditionnelle (version et responsable). srv.entre : ce qui arrive juste avant l'écriture
  if (base) base.resp = base.ownerUid;
  const poste = async () => { srv.essais = (srv.essais || []).concat(ses.uid); if (ses.pendant) { const f = ses.pendant; ses.pendant = null; f(m); } if (ses.entre) { const f = ses.entre; ses.entre = null; f(srv); }
    return ses.refus || !ses.uid ? { error: { message: ses.refus || 'permission denied', code: ses.code || (ses.uid ? undefined : '42501') } } : null; };
  // Comme proteger_partie : seul le responsable écrit, ou celui qui le devient
  const garde = (resp) => srv.carte.resp && srv.carte.resp !== ses.uid && resp !== ses.uid ? { error: { message: 'Cette partie appartient à un autre responsable.', code: 'P0001' } } : null;
  const sb = { from: table => { const q = { si: [] }, f = {
    update: x => { q.u = x; return f; }, eq: (k, v) => { q.si.push([k, v]); return f; }, is: (k, v) => { q.si.push([k, v]); return f; },
    select: () => q.u ? (async () => { const non = await poste(); if (non) return non; const c = srv.carte, va = k => k === 'id' ? 'p1' : k === 'owner_uid' ? c.resp : c.updatedAt == null ? null : String(c.updatedAt);
      if (!c || !q.si.every(([k, v]) => va(k) === v)) return { data: [] }; const r = garde(q.u.owner_uid); if (r) return r;
      srv.envois++; srv.carte = { ...copie(q.u.data), resp: q.u.owner_uid || c.resp }; return ses.perdue ? (ses.perdue = false, { error: { message: 'Failed to fetch' } }) : { data: [{ id: 'p1' }] }; })() : f,
    insert: async x => { const non = await poste(); if (non) return non; if (srv.carte) return { error: { message: 'duplicate key value', code: '23505' } }; srv.envois++; srv.carte = { ...copie(x.data), resp: x.owner_uid }; return ses.perdue ? (ses.perdue = false, { error: { message: 'Failed to fetch' } }) : { data: null }; },
    maybeSingle: async () => table === 'groupes' ? (ses.groupeMuet ? { error: { message: 'Failed to fetch' } } : { data: ses.dehors ? null : { id: 'g' } }) : ses.muette ? { error: { message: 'Failed to fetch' } } : { data: srv.carte && !ses.dehors ? { data: copie(srv.carte), owner_uid: srv.carte.resp } : null } }; return f; } };
  const S = new Function('window', 'HoldingAI', 'ls', 'sb', 'L', 'toast', 'S', 'toDb', 'fromDb', 'navigator', 'monNomDans', 'document', 'esc', 'prenomDe', 'setTimeout', 'render', 'go', calculs + '\nreturn {' + ['cleFile', 'pending', 'rangerFile', 'flush', 'envoyerPartie', 'reunirPartie', 'noterRefus', 'carteEffacee', 'choisirEffacee'].concat(/async compteOuvert/.test(d) ? 'compteOuvert' : []).map(methode).join('\n') + '\nmode: "cloud", uid: "' + uid + '", sb, _serveur: {}, vueServeur() {}, cacheGame() {}, _emit() {} };')({ HoldingAI: 1 }, { session: async () => { if (ses.verif && srvEssais()) { const f = ses.verif; ses.verif = null; f(m); } return ses.uid ? { uid: ses.uid } : null; } }, ls, sb, { norm: x => String(x).toLowerCase() }, () => {}, {}, x => x, x => x, { onLine: true }, () => '', {}, x => x, x => x, () => {}, () => {}, () => {});
  const f = k => { const q = m[k] || {}; return q.p1 ? [q.p1.scores[7][0], q.p1.scores[8][0]] : null; };
  return { ouvrir: () => S.rangerFile(), un: async () => { await S.flush(); for (let i = 0; i < 50; i++) await Promise.resolve(); }, envoyer: async () => { for (let i = 0; i < 4; i++) await S.flush(); }, vu: () => ({ ancienne: f('fanion.file'), deB: f('fanion.file.' + uid) }), srv: () => [srv.carte.scores[7][0], srv.carte.scores[8][0]], envois: () => srv.envois, essais: () => srv.essais || [], refus: () => m['fanion.refus.' + uid] || {}, carte: () => srv.carte, derniere: () => m['pelland.lastGameInfo'], poserDerniere: () => { m['pelland.lastGame'] = 'p1'; m['pelland.lastGameInfo'] = { course: 'Club A' }; }, copie: () => !!(m['fanion.parties.' + uid] || {}).p1, effacer: () => { srv.carte = null; }, choisir: async (oui, vu) => { await S.choisirEffacee('p1', oui, vu); for (let i = 0; i < 4; i++) await S.flush(); }, file: () => (m['fanion.file.' + uid] || {}).p1 || null, saisir: x => { m['fanion.file.' + uid] = { p1: copie(x) }; }, attend: () => Object.keys(m['fanion.file.' + uid] || {}).length, conflits: () => ((m['fanion.conflits.' + uid] || {}).p1 || []).map(x => [x.h, x.eux, x.moi]) };
}
const depart = carte({}, T, 'u-b', 'autre'), vieille = carte({ 7: 4 }, T + 1), neuve = carte({ 8: 5 }, T + 2), q = x => ({ p1: x });
(async () => {
  let a = appareil({ 'fanion.file': q(vieille), 'fanion.depart': q(depart) }, depart);
  a.ouvrir(); egal('ancienne seule : reprise', a.vu(), { ancienne: null, deB: [4, null] }); await a.envoyer(); egal('ancienne seule : envoyée', a.srv(), [4, null]);
  // Le cas de ChatGPT : la même carte dans les deux files
  const deux = { 'fanion.file': q(vieille), 'fanion.depart': q(depart), 'fanion.file.u-b': q(neuve), 'fanion.depart.u-b': q(depart) };
  a = appareil(deux, depart); a.ouvrir(); egal('deux files : les deux restent', a.vu(), { ancienne: [4, null], deB: [null, 5] });
  a.ouvrir(); egal('deux files, redémarré sans réseau : les deux restent', a.vu(), { ancienne: [4, null], deB: [null, 5] });
  await a.envoyer(); egal('la file de B part d’abord', [a.srv(), a.vu().ancienne], [[null, 5], [4, null]]);
  a.ouvrir(); await a.envoyer(); egal('puis l’ancienne est réunie : 4 et 5', [a.srv(), a.vu()], [[4, 5], { ancienne: null, deB: null }]);
  const n = a.envois(); a.ouvrir(); await a.envoyer(); egal('redémarré encore : plus rien ne part', a.envois(), n);
  // Le même trou, deux scores : une question, rien d'écrasé
  a = appareil({ ...deux, 'fanion.file.u-b': q(carte({ 7: 6 }, T + 2)) }, depart); a.ouvrir(); await a.envoyer(); a.ouvrir(); await a.envoyer();
  egal('même trou, 4 et 6 : le 6 reste, la question est posée', [a.srv(), a.conflits()], [[6, null], [[7, 6, 4]]]);
  // Déjà envoyée de cet appareil, puis l'ancienne arrive
  a = appareil({ 'fanion.file': q(vieille), 'fanion.depart': q(depart) }, neuve); a.ouvrir(); await a.envoyer(); egal('le 5 déjà en ligne n’est pas écrasé', a.srv(), [4, 5]);
  a = appareil({ 'fanion.file': q(vieille), 'fanion.depart': q(depart) }, carte({ 7: 4, 8: 5 }, T + 3)); a.ouvrir(); await a.envoyer(); egal('le 4 déjà en ligne : rien ne change', [a.srv(), a.conflits()], [[4, 5], []]);
  // Sans point de départ, on ne peut pas réunir : l'ancienne reste, sans être envoyée
  a = appareil({ 'fanion.file': q(vieille), 'fanion.file.u-b': q(neuve), 'fanion.depart.u-b': q(depart) }, depart); a.ouvrir(); await a.envoyer(); a.ouvrir(); await a.envoyer();
  egal('sans point de départ : gardée, pas envoyée', [a.srv(), a.vu().ancienne], [[null, 5], [4, null]]);
  // La carte d'un autre compte
  a = appareil({ 'fanion.file': q(carte({ 7: 4 }, T + 1, 'u-a')), 'fanion.depart': q(depart) }, depart); a.ouvrir(); await a.envoyer(); egal('carte de A : ni reprise ni envoyée par B', [a.vu(), a.envois()], [{ ancienne: [4, null], deB: null }, 0]);
  // Le prénom dans la question : celui qui a corrigé ce joueur, pas le dernier passé au même trou (ChatGPT, 21 décembre 2026)
  const fusion = new Function('L', 'ls', 'document', 'esc', 'prenomDe', calculs + '\nreturn fusionnerCartes;')({ norm: x => String(x).toLowerCase() }, {}, { addEventListener() {} }, String, String);
  const J2 = [{ name: 'Luc' }, { name: 'Sam' }], b0 = { players: J2, scores: { 7: [3, 3] } }, cor = (qui, nom, a, at) => ({ at, qui, h: 7, nom, de: 3, a });
  const eux = { players: J2, scores: { 7: [6, 5] }, corrections: [cor('Alex', 'Luc', 6, 1), cor('Jo', 'Sam', 5, 2)] }, moi = { players: J2, scores: { 7: [4, 3] } }, f = fusion(b0, eux, moi);
  egal('Alex a corrigé Luc, Jo a corrigé Sam : la question sur Luc nomme Alex, le 5 de Sam reste', [f.conflits, f.g.scores[7]], [[{ h: 7, i: 0, eux: 6, moi: 4, qui: 'Alex', sur: true }], [6, 5]]);
  egal('l’historique ne donne pas ce score : personne n’est nommé', fusion(b0, { ...eux, corrections: [cor('Alex', 'Luc', 9, 1), cor('Jo', 'Sam', 5, 2)] }, moi).conflits[0].qui, '');
  const D = [{ name: 'Luc' }, { name: 'Luc' }]; egal('deux joueurs du même nom : personne n’est nommé', fusion({ ...b0, players: D }, { ...eux, players: D, scores: { 7: [6, 6] }, corrections: [cor('Alex', 'Luc', 6, 1), cor('Jo', 'Luc', 6, 2)] }, { ...moi, players: D }).conflits.map(c => c.qui), ['']);
  // Un conflit déjà en mémoire avant la mise à jour, avec le mauvais prénom : la carte rouverte, sans refaire la fusion (ChatGPT, 21 décembre 2026)
  const vieux = [{ h: 7, i: 0, eux: 6, moi: 4, qui: 'Jo' }], disque = { 'fanion.conflits.u-b': { c1: vieux }, 'fanion.file.u-b': { c1: moi } }, avant = JSON.stringify(disque);
  const html = new Function('L', 'ls', 'document', 'esc', 'prenomDe', 'Store', lire('corrections.js') + '\nreturn conflitsHtml;')({ norm: x => String(x).toLowerCase() }, { get: (k, d) => disque[k] || d }, { addEventListener() {} }, x => String(x).replace(/</g, '&lt;'), String, { cleFile: q => 'fanion.' + q + '.u-b' });
  const boutons = g => [...html(g).matchAll(/data-conflit="[^"]*">([^<]*)</g)].map(x => x[1]), carteR = { id: 'c1', players: J2, scores: { 7: [6, 5] }, corrections: eux.corrections };
  egal('ancien conflit : Alex, les deux choix restent', boutons(carteR), ['4 (le tien)', '6 (Alex)']);
  egal('ancien conflit, ma correction plus récente : Alex quand même', boutons({ ...carteR, corrections: eux.corrections.concat(cor('Moi', 'Luc', 4, 3)) })[1], '6 (Alex)');
  egal('ancien conflit sans preuve, ou deux Luc : en ligne', [boutons({ ...carteR, corrections: [cor('Jo', 'Sam', 5, 2)] })[1], boutons({ ...carteR, players: D })[1]], ['6 (en ligne)', '6 (en ligne)']);
  egal('rien ne change en mémoire : conflit, file, le 5 de Sam', [JSON.stringify(disque) === avant, carteR.scores[7]], [true, [6, 5]]);
  // Un vieil onglet de B : l'appareil a changé de compte, ou la session s'est fermée ailleurs, puis B revient (21 décembre 2026)
  const ses = { uid: 'u-a' }; a = appareil({ 'fanion.file.u-b': q(neuve), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', ses);
  await a.envoyer(); egal('autre compte ouvert : rien ne part, la carte attend', [a.essais().length, a.attend()], [0, 1]);
  ses.uid = null; await a.envoyer(); egal('session fermée : rien ne part, la carte attend', [a.essais().length, a.attend()], [0, 1]);
  ses.uid = 'u-b'; ses.refus = 'JWT expired'; await a.envoyer(); egal('session refusée par la base : la carte attend', a.attend(), 1);
  ses.refus = ''; const e = a.essais().length; await a.envoyer(); await a.envoyer(); egal('B revient : un seul envoi', [a.essais().length - e, a.attend(), a.srv()], [1, 0, [null, 5]]);
  // La réponse de v1 arrive après la saisie de v2 (ChatGPT, 21 décembre 2026) : un refus passager n'efface ni l'une ni l'autre
  const v2 = carte({ 7: 4, 8: 5 }, T + 9), pendant = m => { m['fanion.file.u-b'] = q(copie(v2)); };
  for (const refus of ['Erreur temporaire', 'Non autorisé', 'Failed to fetch', 'JWT expired', 'new row violates row-level security policy']) {
    const s = { uid: 'u-b', refus, pendant }; a = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await a.un();
    egal(`refus tardif de v1 (${refus}) : v2 reste`, a.vu().deB, [4, 5]); s.refus = ''; await a.envoyer(); egal(`puis v2 part (${refus})`, [a.srv(), a.attend()], [[4, 5], 0]);
  }
  const p = { uid: 'u-b', refus: 'Erreur temporaire' }; a = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', p); await a.un(); await a.un(); egal('refus passager : gardée, un essai par passage', [a.attend(), a.essais().length], [1, 2]);
  const x = { uid: 'u-b', refus: 'Erreur temporaire', pendant: m => { pendant(m); x.uid = 'u-a'; } }; a = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', x); await a.un(); x.refus = ''; await a.envoyer();
  egal('compte changé pendant l’envoi : v2 attend, rien ne part sous A', [a.vu().deB, a.essais()], [[4, 5], ['u-b']]); x.uid = 'u-b'; await a.envoyer(); egal('retour de B : v2 part une fois', [a.srv(), a.essais()], [[4, 5], ['u-b', 'u-b']]);
  const w = { uid: 'u-b', pendant }; a = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', w); await a.un(); egal('v1 enregistrée : v2 part tout de suite, sans attendre un autre score', [a.srv(), a.attend()], [[4, 5], 0]);
  // Le texte d'une erreur ne décide jamais d'effacer : c'est son code (ChatGPT, 21 décembre 2026)
  const passe = async (refus, code, avecV2, pendantPlus) => { const s = { uid: 'u-b', refus, code, pendant: m => { if (avecV2) pendant(m); if (pendantPlus) pendantPlus(s); } }; const y = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.un(); return [y, s]; };
  for (const [refus, code] of [['Erreur temporaire', '57014'], ['canceling statement due to statement timeout', '57014'], ['new row violates row-level security policy', '57014'], ['Cette partie appartient à un autre responsable.', '40001'], ['duplicate key value violates unique constraint "parties_pkey"', '23505'], ['new row violates row-level security policy', undefined]]) for (const deux of [false, true]) {
    const [y, s] = await passe(refus, code, deux); egal(`${refus} (${code}), ${deux ? 'v2 en attente' : 'v1 seule'} : gardée, un essai`, [y.vu().deB, y.essais().length], [deux ? [4, 5] : [4, null], 1]);
    s.refus = ''; await y.envoyer(); egal('puis elle part une fois', [y.attend(), y.essais()], [0, ['u-b', 'u-b']]);
  }
  for (const [refus, code] of [['new row violates row-level security policy', '42501'], ['Accès refusé', '42501'], ['Cette partie appartient à un autre responsable.', 'P0001']]) {
    const [y] = await passe(refus, code, false); egal(`refus de droits (${refus}, ${code}) : comme avant, pas de renvoi`, [y.attend(), y.essais().length], [0, 1]); await y.un(); egal('toujours pas de renvoi', y.essais().length, 1);
    const [z] = await passe(refus, code, true); egal('refus de droits de v1 : v2 reste, sans renvoi automatique', [z.vu().deB, z.essais().length], [[4, 5], 1]);
    const [t, st] = await passe(refus, code, false, s => { s.uid = 'u-a'; }); egal('refus reçu alors que le compte vient de changer : la carte attend', [t.vu().deB, t.essais().length], [[4, null], 1]); await t.envoyer(); egal('rien sous l’autre compte', t.essais(), ['u-b']); st.uid = 'u-b'; st.refus = ''; await t.envoyer(); egal('retour : un envoi', [t.attend(), t.essais().length], [0, 2]);
  }
  { const s = { uid: 'u-b', refus: 'Accès refusé', code: '42501', verif: pendant }; const y = appareil({ 'fanion.file.u-b': q(vieille), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.un(); egal('v2 tapée pendant la vérification du compte : elle reste', y.vu().deB, [4, 5]); }
  // ---- Un vieux score n'écrase jamais une correction (dossier 68b8d28e, 24 décembre 2026)
  const B4 = carte({ 7: 4 }, T + 1), C5 = carte({ 7: 5 }, T + 5, 'u-c', 'autre'), sorte = y => [y.srv(), y.conflits(), y.attend()], neuf = (en, s) => appareil({ 'fanion.file.u-b': q(B4) }, en, 'u-b', s);
  let y = neuf(null); await y.envoyer(); egal('carte neuve : créée une fois', [sorte(y), y.essais().length], [[[4, null], [], 0], 1]);
  { const s = { uid: 'u-b', perdue: true }; y = neuf(null, s); await y.un(); egal('réponse perdue : la carte attend', [y.srv(), y.attend()], [[4, null], 1]); await y.envoyer(); egal('renvoi : reconnue, rien de réécrit', [sorte(y), y.envois()], [[[4, null], [], 0], 1]); }
  { const s = { uid: 'u-b', perdue: true }; y = neuf(null, s); await y.un(); y.saisir(carte({ 7: 4, 8: 6 }, T + 2)); await y.envoyer(); egal('réponse perdue puis un autre score : les deux y sont', sorte(y), [[4, 6], [], 0]); }
  y = neuf(C5); await y.un(); egal('le 4 jamais confirmé, corrigé en 5 : le 5 reste, la question est posée', [y.srv(), y.conflits()], [[5, null], [[7, 5, 4]]]);
  await y.envoyer(); egal('l’autre est responsable : refusé, le 5 et le responsable restent', [y.srv(), y.carte().resp, y.carte().ownerUid, y.attend(), y.conflits()], [[5, null], 'u-c', 'u-c', 0, []]);
  egal('l’avis garde le 4 refusé', y.refus().p1.scores, [{ h: 7, i: 0, moi: 4 }]);
  y = neuf(carte({ 7: 5 }, T + 5, 'u-b', 'autre')); await y.envoyer(); egal('même responsable, autre appareil : le 5 reste, la question reste', sorte(y), [[5, null], [[7, 5, 4]], 0]);
  y = appareil({ 'fanion.file.u-b': q(carte({ 7: 4 }, T + 1)) }, carte({ 8: 6 }, T + 5, 'u-b', 'autre')); await y.envoyer(); egal('cases différentes : les deux scores restent', sorte(y), [[4, 6], [], 0]);
  { const s = { uid: 'u-b', entre: v => { v.carte = { ...copie(C5), resp: 'u-c' }; } }; y = neuf(null, s); await y.envoyer(); egal('la carte apparaît entre la lecture et la création : le 5 reste', [y.srv(), y.carte().resp], [[5, null], 'u-c']); }
  { const s = { uid: 'u-b', entre: v => { v.carte = { ...carte({ 7: 5 }, T + 5, 'u-b', 'autre'), resp: 'u-b' }; } }; y = neuf(carte({}, T, 'u-b', 'MOI'), s); await y.envoyer(); egal('le 5 arrive entre la lecture et l’écriture : le 5 reste', sorte(y), [[5, null], [[7, 5, 4]], 0]); }
  { const s = { uid: 'u-b', entre: v => { v.carte = { ...carte({ 7: 5 }, T + 5, 'u-c', 'autre'), resp: 'u-c' }; } }; y = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.envoyer(); egal('carte connue, responsable changé juste avant l’écriture', [y.srv(), y.carte().resp, y.refus().p1.scores], [[5, null], 'u-c', [{ h: 7, i: 0, moi: 4 }]]); }
  y = neuf(carte({ 7: 5 }, T + 5, 'u-c', 'MOI')); await y.envoyer(); egal('un autre compte du même appareil a corrigé après : le 5 reste', y.srv(), [5, null]);
  { const s = { uid: 'u-b', muette: true }; y = neuf(C5, s); await y.envoyer(); egal('lecture impossible : le score attend, rien n’est écrit', [y.srv(), y.attend(), y.essais().length], [[5, null], 1, 0]); }
  { const s = { uid: 'u-b' }; y = appareil({ 'fanion.file.u-b': q({ ...B4, ownerUid: 'u-b' }), 'fanion.depart.u-b': q(C5) }, C5, 'u-b', s); await y.envoyer(); egal('« Diriger » reste un geste qui compte', [y.srv(), y.carte().resp], [[4, null], 'u-b']); }
  // ---- Une partie effacée par quelqu'un d'autre ne revient jamais toute seule (ChatGPT, dossier 7afb153f)
  const parti = s => appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, null, 'u-b', s);
  y = parti(); await y.envoyer(); egal('carte connue, effacée en ligne : pas recréée, le score reste sur l’appareil', [y.carte(), y.envois(), y.attend(), y.file().effacee], [null, 0, 1, true]);
  await y.choisir(true); egal('Remettre : recréée une fois, avec le score', [y.srv(), y.envois(), y.attend(), 'effacee' in y.carte()], [[4, null], 1, 0, false]);
  y = parti(); await y.envoyer(); await y.choisir(false); await y.envoyer(); egal('Laisser : rien en ligne, rien en attente', [y.carte(), y.envois(), y.attend()], [null, 0, 0]);
  y = parti(); await y.envoyer(); y.saisir(carte({ 7: 4, 8: 6 }, T + 3)); await y.envoyer(); egal('un autre score avant le choix : toujours pas recréée', [y.carte(), y.file().effacee, y.file().scores[8][0]], [null, true, 6]);
  y = parti({ uid: 'u-b', dehors: true }); await y.envoyer(); egal('plus membre du groupe : l’avis sans donnée, comme avant', [y.carte(), y.attend(), Object.keys(y.refus())], [null, 0, ['acces']]);
  // Un vieil avis (autre onglet) ne décide pas pour un score qu'il ne montrait pas (ChatGPT, dossier 7afb153f)
  y = parti(); await y.envoyer(); { const vu = y.file().updatedAt; y.saisir(carte({ 7: 4, 8: 6 }, T + 9)); await y.envoyer();
    for (const oui of [false, true]) { await y.choisir(oui, vu); egal('vieil avis : le nouveau score reste, rien ne part', [y.carte(), y.file().effacee, y.file().scores[8][0]], [null, true, 6]); }
    await y.choisir(false, y.file().updatedAt); egal('l’avis à jour décide', [y.carte(), y.attend()], [null, 0]); }
  // Les droits se perdent entre l'avis et le geste (ChatGPT, dossier 7afb153f)
  const perd = async (s, avant) => { const z = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart), 'fanion.parties.u-b': q(B4) }, null, 'u-b', s); z.poserDerniere(); await z.envoyer(); egal('l’avis est là, la copie aussi', [z.file().effacee, z.copie()], [true, true]); s.dehors = true; s.refus = 'row-level security'; s.code = '42501'; await avant(z); return [z.carte(), z.envois(), z.attend(), z.copie() || !!z.derniere(), Object.keys(z.refus()), Object.keys(z.refus().acces || {})]; }, vide = [null, 0, 0, false, ['acces'], ['at']];
  egal('droits perdus, puis Remettre : rien n’est recréé, plus aucun détail', await perd({ uid: 'u-b' }, z => z.choisir(true)), vide);
  egal('droits perdus sans rien toucher : l’avis perd ses détails au prochain passage', await perd({ uid: 'u-b' }, z => z.envoyer()), vide);
  { const s = { uid: 'u-b' }, z = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, null, 'u-b', s); await z.envoyer(); s.uid = 'u-c'; await z.choisir(true); egal('un autre compte ouvert : rien ne part, la file de B reste à B', [z.carte(), z.envois(), z.attend(), z.refus()], [null, 0, 1, {}]);
    s.uid = 'u-b'; s.groupeMuet = true; const w = parti({ uid: 'u-b' }); await w.envoyer(); await w.envoyer(); egal('toujours membre : le choix attend', [w.attend(), w.file().effacee], [1, true]); }
  // Deux onglets, deux avis identiques : le premier choix règle la question (ChatGPT, dossier af873560)
  y = parti(); await y.envoyer(); { const vu = y.file().updatedAt; await y.choisir(false, vu); await y.choisir(true, vu); egal('« Laisser », puis « Remettre » du même avis dans l’autre onglet : rien ne revient', [y.carte(), y.envois(), y.attend()], [null, 0, 0]); }
  y = parti(); await y.envoyer(); { const vu = y.file().updatedAt; await y.choisir(true, vu); await y.choisir(false, vu); egal('« Remettre », puis « Laisser » du même avis : la partie reste', [y.srv(), y.envois(), y.attend()], [[4, null], 1, 0]); }
  // La carte laissée, encore ouverte dans l'autre onglet : un score de plus ne la recrée pas, la question revient
  y = parti(); await y.envoyer(); await y.choisir(false); y.saisir(carte({ 7: 4, 8: 6 }, T + 9)); await y.envoyer(); egal('« Laisser », puis un score dans l’autre onglet : pas recréée, la question revient', [y.carte(), y.envois(), (y.file() || {}).effacee], [null, 0, true]);
  await y.choisir(true); egal('… et « Remettre » la ramène une fois', [y.srv(), y.envois(), y.attend()], [[4, 6], 1, 0]);
  y = parti({ uid: 'u-b', groupeMuet: true }); await y.envoyer(); egal('dans le doute (lecture en panne) : le score attend', [y.carte(), y.attend(), y.file().effacee], [null, 1, undefined]);
  { const s = { uid: 'u-b', entre: v => { v.carte = null; } }; y = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.envoyer().catch(() => {}); egal('effacée juste avant l’écriture : pas recréée', [y.carte(), y.envois()], [null, 0]); }
  // Limite connue : la réponse de la création s'est perdue, puis quelqu'un a effacé. L'appareil ne peut pas le savoir : il recrée, comme une vraie création hors ligne
  { const s = { uid: 'u-b', perdue: true }; y = appareil({ 'fanion.file.u-b': q(B4) }, null, 'u-b', s); await y.un(); const cree = [!!y.carte(), y.attend()];
    y.effacer(); await y.envoyer();
    egal('limite connue : création sans réponse, puis effacée ailleurs : recréée au renvoi', [cree, !!y.carte(), y.envois()], [[true, 1], true, 2]); }
  // ---- « Non enregistré » reste (même dossier)
  { const s = { uid: 'u-b', refus: 'Accès refusé', code: '42501', dehors: true }; y = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.un(); egal('accès retiré : un avis sans aucune donnée de la ronde', [Object.keys(y.refus()), Object.keys(y.refus().acces || {}), y.attend()], [['acces'], ['at'], 0]); }
  { const s = { uid: 'u-b', refus: 'Erreur temporaire' }; y = appareil({ 'fanion.file.u-b': q(B4), 'fanion.depart.u-b': q(depart) }, depart, 'u-b', s); await y.un(); egal('refus passager : aucun avis', y.refus(), {}); }
  { const mem = { 'fanion.refus.u-b': { p1: { at: 1, scores: [{ h: 7, i: 0, moi: 4 }] }, acces: { at: 1 } } }, clics = []; let rendus = 0, ouverte = null;
    const F = new Function('L', 'ls', 'document', 'esc', 'prenomDe', 'Store', 'isOwner', 'openGame', 'render', lire('corrections.js') + '\nreturn { conflitsHtml, refusAccueil };')({ norm: x => String(x).toLowerCase() }, { get: (k, d) => k in mem ? copie(mem[k]) : d, set: (k, v) => { mem[k] = copie(v); } }, { addEventListener: (n, f) => clics.push(f) }, String, String, { cleFile: k => 'fanion.' + k + '.u-b' }, () => false, id => { ouverte = id; }, () => { rendus++; });
    const h = F.conflitsHtml(C5), clic = dataset => clics.forEach(f => f({ target: { closest: s => (s.includes('refus') ? { dataset } : null) } }));
    egal('sur la carte : le score refusé et celui en ligne', [/Trou 7<\/b> · Annie/.test(h), /Ton 4 n’a pas été enregistré\. La carte montre 5\./.test(h), /Diriger/.test(h)], [true, true, true]);
    const a = F.refusAccueil(); egal('à l’Accueil : deux avis, sans trou, nom ni score', [(a.match(/Un score n’a pas pu être enregistré/g) || []).length, (a.match(/data-refus-voir/g) || []).length, /Trou|Annie/.test(a)], [2, 1, false]);
    clic({ refusVoir: 'p1' }); egal('Voir ouvre la carte, l’avis reste', [ouverte, Object.keys(mem['fanion.refus.u-b'])], ['p1', ['p1', 'acces']]); clic({ refusFermer: 'p1' }); egal('Fermer enlève seulement celui-là', [Object.keys(mem['fanion.refus.u-b']), rendus, F.conflitsHtml(C5)], [['acces'], 1, '']); }
  { const mem = { 'fanion.file.u-b': { p1: { ...B4, scores: { ...B4.scores, 9: [null, 6] }, course: { name: 'Club <b>' }, createdAt: Date.UTC(2026, 11, 20, 17), effacee: true }, p2: B4 }, 'fanion.depart.u-b': { p1: { ...depart, scores: { ...depart.scores, 3: [5, null] } } } }, F = new Function('L', 'ls', 'document', 'esc', 'prenomDe', 'Store', 'isOwner', 'openGame', 'render', lire('corrections.js') + '\nreturn { conflitsHtml, refusAccueil };')({ norm: String }, { get: (k, d) => k in mem ? copie(mem[k]) : d }, { addEventListener() {} }, x => String(x).replace(/</g, '&lt;'), String, { cleFile: k => 'fanion.' + k + '.u-b' }, () => true, () => {}, () => {});
    const h = F.refusAccueil(); egal('partie effacée : le choix à l’Accueil, une fois, avec le terrain, la date et seulement les scores en attente', [(h.match(/data-effacee-remettre="p1"/g) || []).length, (h.match(/data-effacee-laisser/g) || []).length, h.includes('Club &lt;b>, 20 d'), (h.match(/Trou \d+<\/b> · \S+?<\/span><span>[^<]+/g) || []).map(x => x.replace(/<[^>]*>/g, ' ')), /data-effacee-remettre/.test(F.conflitsHtml(B4))], [1, 1, true, ['Trou 3  · Annie  score enlevé', 'Trou 7  · Annie  4', 'Trou 9  · Benoît  6'], true]); }
  if (ko) { console.error(`${ko} test(s) en échec, ${ok} réussis.`); process.exit(1); }
  console.log(`${ok} tests réussis.`);
})();
