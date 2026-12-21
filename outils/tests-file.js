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
function appareil(stock, enLigne, uid = 'u-b') {
  const m = copie(stock), base = enLigne ? copie(enLigne) : null, srv = { carte: base, envois: 0 }; m['fanion.appareil'] = 'MOI';
  const ls = { get: (k, x) => k in m ? copie(m[k]) : x, set: (k, v) => { m[k] = copie(v); } };
  const sb = { rpc: async (n, a) => { srv.envois++; srv.carte = copie(a.p_data); return { data: true }; }, from: () => { const q = { data: null, u: null }; const f = { update: x => { q.u = x.data; return f; }, select: () => q.u ? (srv.carte && String(srv.carte.updatedAt) === q.maj ? (srv.envois++, srv.carte = copie(q.u), Promise.resolve({ data: [{ id: 'p1' }] })) : Promise.resolve({ data: [] })) : f, eq: (k, v) => { if (/updatedAt/.test(k)) q.maj = v; return f; }, maybeSingle: async () => ({ data: srv.carte ? { data: copie(srv.carte) } : null }) }; return f; } };
  const S = new Function('ls', 'sb', 'L', 'toast', 'S', 'toDb', 'fromDb', 'navigator', 'monNomDans', 'document', 'esc', 'prenomDe', 'setTimeout', calculs + '\nreturn {' + ['cleFile', 'rangerFile', 'flush', 'envoyerPartie'].map(methode).join('\n') + '\nmode: "cloud", uid: "' + uid + '", sb, vueServeur() {}, cacheGame() {}, _emit() {} };')(ls, sb, { norm: x => String(x).toLowerCase() }, () => {}, {}, x => x, x => x, { onLine: true }, () => '', {}, x => x, x => x, () => {});
  const f = k => { const q = m[k] || {}; return q.p1 ? [q.p1.scores[7][0], q.p1.scores[8][0]] : null; };
  return { ouvrir: () => S.rangerFile(), envoyer: async () => { for (let i = 0; i < 4; i++) await S.flush(); }, vu: () => ({ ancienne: f('fanion.file'), deB: f('fanion.file.' + uid) }), srv: () => [srv.carte.scores[7][0], srv.carte.scores[8][0]], envois: () => srv.envois, conflits: () => ((m['fanion.conflits.' + uid] || {}).p1 || []).map(x => [x.h, x.eux, x.moi]) };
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
  const html = new Function('L', 'ls', 'document', 'esc', 'prenomDe', 'Store', lire('corrections.js') + '\nreturn conflitsHtml;')({ norm: x => String(x).toLowerCase() }, { get: (k, d) => disque[k] || d }, { addEventListener() {} }, String, String, { cleFile: q => 'fanion.' + q + '.u-b' });
  const boutons = g => [...html(g).matchAll(/data-conflit="[^"]*">([^<]*)</g)].map(x => x[1]), carteR = { id: 'c1', players: J2, scores: { 7: [6, 5] }, corrections: eux.corrections };
  egal('ancien conflit : Alex, les deux choix restent', boutons(carteR), ['4 (le tien)', '6 (Alex)']);
  egal('ancien conflit, ma correction plus récente : Alex quand même', boutons({ ...carteR, corrections: eux.corrections.concat(cor('Moi', 'Luc', 4, 3)) })[1], '6 (Alex)');
  egal('ancien conflit sans preuve, ou deux Luc : en ligne', [boutons({ ...carteR, corrections: [cor('Jo', 'Sam', 5, 2)] })[1], boutons({ ...carteR, players: D })[1]], ['6 (en ligne)', '6 (en ligne)']);
  egal('rien ne change en mémoire : conflit, file, le 5 de Sam', [JSON.stringify(disque) === avant, carteR.scores[7]], [true, [6, 5]]);
  if (ko) { console.error(`${ko} test(s) en échec, ${ok} réussis.`); process.exit(1); }
  console.log(`${ok} tests réussis.`);
})();
