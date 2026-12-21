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
  const sb = { rpc: async (n, a) => { srv.essais = (srv.essais || []).concat(ses.uid); if (ses.pendant) { const f = ses.pendant; ses.pendant = null; f(m); } if (ses.refus || !ses.uid) return { error: { message: ses.refus || 'permission denied for function partie_enregistrer', code: ses.code || (ses.uid ? undefined : '42501') } }; srv.envois++; srv.carte = copie(a.p_data); return { data: true }; }, from: () => { const q = { data: null, u: null }; const f = { update: x => { q.u = x.data; return f; }, select: () => q.u ? (srv.carte && String(srv.carte.updatedAt) === q.maj ? (srv.envois++, srv.carte = copie(q.u), Promise.resolve({ data: [{ id: 'p1' }] })) : Promise.resolve({ data: [] })) : f, eq: (k, v) => { if (/updatedAt/.test(k)) q.maj = v; return f; }, maybeSingle: async () => ({ data: srv.carte ? { data: copie(srv.carte) } : null }) }; return f; } };
  const S = new Function('window', 'HoldingAI', 'ls', 'sb', 'L', 'toast', 'S', 'toDb', 'fromDb', 'navigator', 'monNomDans', 'document', 'esc', 'prenomDe', 'setTimeout', calculs + '\nreturn {' + ['cleFile', 'rangerFile', 'flush', 'envoyerPartie'].concat(/async compteOuvert/.test(d) ? 'compteOuvert' : []).map(methode).join('\n') + '\nmode: "cloud", uid: "' + uid + '", sb, vueServeur() {}, cacheGame() {}, _emit() {} };')({ HoldingAI: 1 }, { session: async () => { if (ses.verif && srvEssais()) { const f = ses.verif; ses.verif = null; f(m); } return ses.uid ? { uid: ses.uid } : null; } }, ls, sb, { norm: x => String(x).toLowerCase() }, () => {}, {}, x => x, x => x, { onLine: true }, () => '', {}, x => x, x => x, () => {});
  const f = k => { const q = m[k] || {}; return q.p1 ? [q.p1.scores[7][0], q.p1.scores[8][0]] : null; };
  return { ouvrir: () => S.rangerFile(), un: async () => { await S.flush(); for (let i = 0; i < 50; i++) await Promise.resolve(); }, envoyer: async () => { for (let i = 0; i < 4; i++) await S.flush(); }, vu: () => ({ ancienne: f('fanion.file'), deB: f('fanion.file.' + uid) }), srv: () => [srv.carte.scores[7][0], srv.carte.scores[8][0]], envois: () => srv.envois, essais: () => srv.essais || [], attend: () => Object.keys(m['fanion.file.' + uid] || {}).length, conflits: () => ((m['fanion.conflits.' + uid] || {}).p1 || []).map(x => [x.h, x.eux, x.moi]) };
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
  // Un vieil onglet de B : l'appareil a changé de compte, ou la session s'est fermée ailleurs, puis B revient (21 décembre 2026)
  const ses = { uid: 'u-a' }; a = appareil({ 'fanion.file.u-b': q(neuve) }, depart, 'u-b', ses);
  await a.envoyer(); egal('autre compte ouvert : rien ne part, la carte attend', [a.essais().length, a.attend()], [0, 1]);
  ses.uid = null; await a.envoyer(); egal('session fermée : rien ne part, la carte attend', [a.essais().length, a.attend()], [0, 1]);
  ses.uid = 'u-b'; ses.refus = 'JWT expired'; await a.envoyer(); egal('session refusée par la base : la carte attend', a.attend(), 1);
  ses.refus = ''; const e = a.essais().length; await a.envoyer(); await a.envoyer(); egal('B revient : un seul envoi', [a.essais().length - e, a.attend(), a.srv()], [1, 0, [null, 5]]);
  // La réponse de v1 arrive après la saisie de v2 (ChatGPT, 21 décembre 2026) : un refus passager n'efface ni l'une ni l'autre
  const v2 = carte({ 7: 4, 8: 5 }, T + 9), pendant = m => { m['fanion.file.u-b'] = q(copie(v2)); };
  for (const refus of ['Erreur temporaire', 'Non autorisé', 'Failed to fetch', 'JWT expired', 'new row violates row-level security policy']) {
    const s = { uid: 'u-b', refus, pendant }; a = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', s); await a.un();
    egal(`refus tardif de v1 (${refus}) : v2 reste`, a.vu().deB, [4, 5]); s.refus = ''; await a.envoyer(); egal(`puis v2 part (${refus})`, [a.srv(), a.attend()], [[4, 5], 0]);
  }
  const p = { uid: 'u-b', refus: 'Erreur temporaire' }; a = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', p); await a.un(); await a.un(); egal('refus passager : gardée, un essai par passage', [a.attend(), a.essais().length], [1, 2]);
  const x = { uid: 'u-b', refus: 'Erreur temporaire', pendant: m => { pendant(m); x.uid = 'u-a'; } }; a = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', x); await a.un(); x.refus = ''; await a.envoyer();
  egal('compte changé pendant l’envoi : v2 attend, rien ne part sous A', [a.vu().deB, a.essais()], [[4, 5], ['u-b']]); x.uid = 'u-b'; await a.envoyer(); egal('retour de B : v2 part une fois', [a.srv(), a.essais()], [[4, 5], ['u-b', 'u-b']]);
  const w = { uid: 'u-b', pendant }; a = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', w); await a.un(); egal('v1 enregistrée : v2 part tout de suite, sans attendre un autre score', [a.srv(), a.attend()], [[4, 5], 0]);
  // Le texte d'une erreur ne décide jamais d'effacer : c'est son code (ChatGPT, 21 décembre 2026)
  const passe = async (refus, code, avecV2, pendantPlus) => { const s = { uid: 'u-b', refus, code, pendant: m => { if (avecV2) pendant(m); if (pendantPlus) pendantPlus(s); } }; const y = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', s); await y.un(); return [y, s]; };
  for (const [refus, code] of [['Erreur temporaire', '57014'], ['canceling statement due to statement timeout', '57014'], ['new row violates row-level security policy', '57014'], ['Cette partie appartient à un autre responsable.', '40001'], ['duplicate key value violates unique constraint "parties_pkey"', '23505'], ['new row violates row-level security policy', undefined]]) for (const deux of [false, true]) {
    const [y, s] = await passe(refus, code, deux); egal(`${refus} (${code}), ${deux ? 'v2 en attente' : 'v1 seule'} : gardée, un essai`, [y.vu().deB, y.essais().length], [deux ? [4, 5] : [4, null], 1]);
    s.refus = ''; await y.envoyer(); egal('puis elle part une fois', [y.attend(), y.essais()], [0, ['u-b', 'u-b']]);
  }
  for (const [refus, code] of [['new row violates row-level security policy', '42501'], ['Accès refusé', '42501'], ['Cette partie appartient à un autre responsable.', 'P0001']]) {
    const [y] = await passe(refus, code, false); egal(`refus de droits (${refus}, ${code}) : comme avant, pas de renvoi`, [y.attend(), y.essais().length], [0, 1]); await y.un(); egal('toujours pas de renvoi', y.essais().length, 1);
    const [z] = await passe(refus, code, true); egal('refus de droits de v1 : v2 reste, sans renvoi automatique', [z.vu().deB, z.essais().length], [[4, 5], 1]);
    const [t, st] = await passe(refus, code, false, s => { s.uid = 'u-a'; }); egal('refus reçu alors que le compte vient de changer : la carte attend', [t.vu().deB, t.essais().length], [[4, null], 1]); await t.envoyer(); egal('rien sous l’autre compte', t.essais(), ['u-b']); st.uid = 'u-b'; st.refus = ''; await t.envoyer(); egal('retour : un envoi', [t.attend(), t.essais().length], [0, 2]);
  }
  { const s = { uid: 'u-b', refus: 'Accès refusé', code: '42501', verif: pendant }; const y = appareil({ 'fanion.file.u-b': q(vieille) }, depart, 'u-b', s); await y.un(); egal('v2 tapée pendant la vérification du compte : elle reste', y.vu().deB, [4, 5]); }
  if (ko) { console.error(`${ko} test(s) en échec, ${ok} réussis.`); process.exit(1); }
  console.log(`${ok} tests réussis.`);
})();
