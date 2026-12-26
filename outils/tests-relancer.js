#!/usr/bin/env node
/* « Relancer » (src/golf/organiser.js) : la notification et le texto visent les mêmes joueurs, jamais plus que les invités de la ronde.
   Joueurs inventés, aucun envoi : node outils/tests-relancer.js [autre organiser.js] */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '../src/golf/organiser.js'), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const bout = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i) + b.length); };
const code = bout('  const idsInvites', ': undefined;') + '\n' + bout('  async function relancer(o) {', '\n  }');
const joueur = (n, plus) => ({ id: n, name: n, phone: '514555010' + n.length, etiquettes: [], ...plus }), TOUS = ['Org', 'Alice', 'Benoît', 'Carole'].map(n => joueur(n));
async function relancer(o, { players = TOUS, panne } = {}) {
  const m = { notif: 'aucune', texto: 'aucun', avis: [], garde: 0 };
  const env = { S: { players }, Store: { saveOffre: async () => { if (panne) throw new Error('réseau'); m.garde++; } }, render() { }, toast: t => m.avis.push(t), incomplet: () => false, fmtDate: x => x, placesLibres: () => 1, court: x => x, fmtHeure: x => x, lienOffre: () => 'lien',
    Push: { notify: d => { m.notif = d.playerIds || 'tous'; } }, L: { norm: x => String(x).toLowerCase().trim() }, ls: { get: () => 'Org' }, openSms: d => { m.texto = d.map(p => p.name || p); } };
  const ronde = { id: 'o', dates: [], course: 'T', ...o };
  await new Function(...Object.keys(env), code + '\nreturn relancer;')(...Object.values(env))(ronde); m.marque = !!ronde.relance; return m;
}
(async () => {
  const e = { etiquette: { id: 'e', nom: 'Samedi' } }, rien = m => [m.notif, m.texto, m.garde, m.marque, m.avis.length];
  let m = await relancer({ ...e, invites: ['Org', 'Alice', 'Benoît'] }); egal('étiquette : seulement les invités', [m.notif, m.texto], [['Org', 'Alice', 'Benoît'], ['Alice', 'Benoît']]);
  m = await relancer({ ...e, invites: ['Org', 'Alice', 'Benoît', 'Carole'] }); egal('étiquette, tous invités', [m.notif, m.texto], [['Org', 'Alice', 'Benoît', 'Carole'], ['Alice', 'Benoît', 'Carole']]);
  m = await relancer({ suiteDe: 'x', invites: ['Org', 'Alice'] }); egal('« On remet ça ? » : seulement les joueurs cochés', [m.notif, m.texto], [['Org', 'Alice'], ['Alice']]);
  m = await relancer({ invites: ['Org', 'Alice'] }); egal('ronde ouverte à tous : tout le groupe, même un joueur ajouté depuis', [m.notif, m.texto], ['tous', ['Alice', 'Benoît', 'Carole']]);
  m = await relancer({}); egal('vieille ronde sans liste ni étiquette : tout le groupe', [m.notif, m.texto], ['tous', ['Alice', 'Benoît', 'Carole']]);
  m = await relancer({ ...e, invites: ['Org', 'Alice', 'Parti'] }); egal('un invité retiré du groupe n’est pas relancé', [m.notif, m.texto], [['Org', 'Alice'], ['Alice']]);
  m = await relancer({ ...e, invites: ['Org', 'Alice'] }, { players: TOUS.map(p => p.name === 'Carole' ? { ...p, etiquettes: ['e'] } : p) }); egal('l’étiquette change après coup : la liste de la ronde reste', m.texto, ['Alice']);
  for (const invites of [undefined, []]) { m = await relancer({ ...e, invites }); egal('liste introuvable : rien ne part, rien n’est noté, et c’est dit', rien(m), ['aucune', 'aucun', 0, false, 1]); }
  m = await relancer({ ...e, invites: ['Org', 'Parti'] }); egal('plus aucun invité à joindre : rien ne part', rien(m), ['aucune', 'aucun', 0, false, 1]);
  m = await relancer({ ...e, invites: ['Org', 'Alice'] }, { players: [joueur('Org'), joueur('Alice', { phone: '' }), joueur('Carole')] }); egal('invité sans cellulaire : avis dans l’app, Messages ne s’ouvre pas vide', [m.notif, m.texto, m.avis.length], [['Org', 'Alice'], 'aucun', 1]);
  m = await relancer({ ...e, invites: ['Org', 'Alice'] }, { panne: true }); egal('enregistrement raté : rien ne part', rien(m), ['aucune', 'aucun', 0, false, 1]);
  // La garde commune (src/commun/textos-push.js) : une liste vide n'avertit personne, au lieu de tout le groupe
  const tp = fs.readFileSync(process.argv[3] || path.join(__dirname, '../src/commun/textos-push.js'), 'utf8').replace(/\r/g, ''), i = tp.indexOf('    async notify(data) {'), corps = tp.slice(i, tp.indexOf('\n    }\n', i) + 6);
  const avis = async (data, gratuits = []) => {
    const recus = [], env = { Store: { mode: 'cloud', uid: 'u', gid: 'g', token: async () => 't' }, BETA: false, simule() { }, PUSH_API: 'x', NF: x => x, lignePayant: () => gratuits.length ? 'Forfait Joueur.' : '', joueursGratuits: () => gratuits.map(id => ({ id })), fetch: async (u, r) => { const b = JSON.parse(r.body); recus.push([b.playerIds || 'tous', b.sauf || []]); } };
    await new Function(...Object.keys(env), 'return {' + corps + '};')(...Object.values(env)).notify(data); return recus;
  };
  egal('avis : liste vide, personne', await avis({ playerIds: [] }), []);
  egal('avis : liste vide avec des comptes gratuits, personne', await avis({ playerIds: [] }, ['a']), []);
  egal('avis : seulement les joueurs nommés', await avis({ playerIds: ['a', 'b'] }), [[['a', 'b'], []]]);
  egal('avis : sans liste, tout le groupe', await avis({}), [['tous', []]]);
  egal('avis : les comptes gratuits reçoivent leur version', await avis({ playerIds: ['a', 'b'] }, ['a']), [[['a', 'b'], ['a']], [['a'], []]]);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
