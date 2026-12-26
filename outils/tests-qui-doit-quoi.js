#!/usr/bin/env node
/* « Qui doit quoi » (src/golf/profil.js et src/golf/listes.js) : les cents arrondis une seule fois par paire, et les homonymes
   gardés séparés. Le code est pris dans app.js assemblé (lancer d'abord node outils/assembler.js fanion) :
   node outils/tests-qui-doit-quoi.js
   Les gains d'une partie sont donnés tels quels (g.gains) : gainsPartie (le calcul des jeux) n'est pas ce qu'on essaie ici. */
'use strict';
const fs = require('fs'), path = require('path');
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8').replace(/\r/g, '');
const morceau = (de, a) => { const i = app.indexOf(de), j = app.indexOf(a, i); if (i < 0 || j < 0) throw new Error('Morceau introuvable : ' + de); return app.slice(i, j); };
const code = morceau('  // Qui doit à qui dans une partie', '  async function chargerProfil')
  + morceau('  const repPari = ', '  const cagnotte = ')
  + morceau('  // Les dettes des cagnottes gagnées', '  // ---------- L\'écran Enjeux')
  + morceau('  // Les cas où l\'app ne peut pas savoir qui est qui', '  async function reglerProfil');
const L = require('../logic.js');
const M = new Function('L', 'gainsPartie', 'confEnAttente', 'esc', 'Store', 'S', 'fmt$', code + '\nreturn { dettesPartie, centsPaires, soldesProfil, dettesListes, notesComptes, cleNom, precisionLigne, aVerifierHtml };')(
  L, g => (g.gains || []).slice(), () => false, s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), {}, {}, m => m.toFixed(2).replace('.', ',') + ' $');

// Comparaison : les clés d'un objet en ordre (les soldes sont des { nom: montant })
const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(c => [c, v[c]])) : v);
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = canon(a), B = canon(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} :\n  ${A}\n  au lieu de ${B}`); } };
const T0 = Date.UTC(2026, 11, 1), jour = n => T0 + n * 86400000;
let nId = 0; const partie = (noms, gains, quand = jour(1), x = {}) => ({ id: 'g' + (++nId), status: 'terminée', finishedAt: quand, updatedAt: quand, groupId: 'A', players: noms.map(n => ({ name: n, index: 10, tee: 'Blancs' })), gains, ...x });
const enjeu = (joueurs, gagnant, montant, quand = jour(2)) => ({ id: 'e' + (++nId), groupId: 'A', nom: 'Trou d’un coup', joueurs, montant, gagnant: { nom: gagnant, quand } });
// Les soldes de quelqu'un, en { nom: montant }
const soldes = (qui, games, listes = [], regles = {}) => { const so = M.soldesProfil(games, [qui], regles, listes); const o = {}; so.forEach(x => { o[x.nom + (x.seul ? ' (' + x.seul + ')' : '')] = x.m; }); return o; };
const total = o => Math.round(Object.values(o).reduce((a, v) => a + v, 0) * 100) / 100;

// ---------- 1. Les cents ----------
{
  const g = partie(['Annie', 'Benoît', 'Chloé', 'Denis'], [1, 7, -1, -7]);
  const s = { Annie: soldes('Annie', [g]), Benoît: soldes('Benoît', [g]), Chloé: soldes('Chloé', [g]), Denis: soldes('Denis', [g]) };
  egal('+1/+7/−1/−7 : le total de chacun est juste', ['Annie', 'Benoît', 'Chloé', 'Denis'].map(n => total(s[n])), [1, 7, -1, -7]);
  ['Annie', 'Benoît', 'Chloé', 'Denis'].forEach(a => ['Annie', 'Benoît', 'Chloé', 'Denis'].forEach(b => { if (a < b && (s[a][b] || s[b][a])) egal(`+1/+7/−1/−7 : ${a} et ${b} lisent le même montant`, s[a][b], -s[b][a]); }));
  egal('+1/+7/−1/−7 : chaque paire au cent près du montant exact', M.dettesPartie(g).every(x => Math.abs(x.c - Math.abs(g.gains[x.i] * g.gains[x.j]) / 8 * 100) < 1), true);
}
{
  const g = partie(['Annie', 'Benoît', 'Chloé'], [0.25, -0.125, -0.125]);   // deux dettes de 12,5 ¢
  const a = soldes('Annie', [g]), b = soldes('Benoît', [g]), c = soldes('Chloé', [g]);
  egal('12,5 ¢ : Annie lit 13 ¢ et 12 ¢, total 25 ¢', [a, total(a)], [{ Benoît: 0.13, Chloé: 0.12 }, 0.25]);
  egal('12,5 ¢ : Benoît et Chloé lisent le même montant qu’Annie', [b, c], [{ Annie: -0.13 }, { Annie: -0.12 }]);
  const g2 = partie(['Chloé', 'Benoît', 'Annie'], [-0.125, -0.125, 0.25]);
  egal('12,5 ¢ : même résultat si les joueurs sont dans un autre ordre', soldes('Annie', [g2]), a);
  const g3 = partie(['Annie', 'Benoît'], [0.125, -0.125]);
  egal('une seule dette de 12,5 ¢ : la même des deux côtés', [soldes('Annie', [g3]).Benoît, soldes('Benoît', [g3]).Annie], [0.13, -0.13]);
}
{ // Au hasard : chaque paire au plancher ou au plafond, les totaux justes, les deux côtés pareils, l'ordre des parties sans effet
  let graine = 7; const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  let bons = 0, n = 300;
  for (let e = 0; e < n; e++) {
    const k = 2 + Math.floor(hasard() * 5), noms = ['Annie', 'Benoît', 'Chloé', 'Denis', 'Élise', 'Félix'].slice(0, k);
    const gains = noms.map(() => Math.round((hasard() * 20 - 10) * 100) / 100 / (hasard() < 0.3 ? 3 : 1));
    const g = partie(noms, gains), d = M.dettesPartie(g), pos = gains.reduce((a, v) => a + Math.max(0, v), 0), neg = gains.reduce((a, v) => a + Math.max(0, -v), 0);
    const parI = {}, parJ = {}; d.forEach(x => { parI[x.i] = (parI[x.i] || 0) + x.c; parJ[x.j] = (parJ[x.j] || 0) + x.c; });
    const okCase = d.every(x => Math.abs(x.c - (-gains[x.i]) * gains[x.j] / pos * 100) < 1);
    const okI = !pos ? !d.length : gains.every((v, i) => v >= 0 || Math.abs((parI[i] || 0) - (-v * 100)) < 1);
    const okJ = !pos || gains.every((w, j) => w <= 0 || Math.abs((parJ[j] || 0) - w * neg / pos * 100) < 1);
    const okTot = !pos || Math.abs(d.reduce((a, x) => a + x.c, 0) - neg * 100) < 1;
    const g2 = partie(noms, gains), so = noms.map(q => soldes(q, [g, g2])), so2 = noms.map(q => soldes(q, [g2, g]));
    const okSym = noms.every((a, i) => noms.every((b, j) => (so[i][b] || 0) === -(so[j][a] || 0)));
    if (okCase && okI && okJ && okTot && okSym && JSON.stringify(so) === JSON.stringify(so2)) bons++; else if (process.env.DBG) console.log(JSON.stringify({gains, d, okCase, okI, okJ, okTot, okSym}));
  }
  egal(`${n} parties au hasard : cents justes, deux côtés pareils, ordre sans effet`, bons, n);
}

// ---------- 2. Les homonymes ----------
{
  const g = partie(['Moi', 'Eric', 'Éric', 'Paul'], [-6, 2, 1, 3]);
  const s = soldes('Moi', [g]);
  egal('Eric et Éric : deux lignes séparées', s, { Paul: -3, Eric: -2, Éric: -1 });
  egal('Eric ne voit que sa propre dette', soldes('Eric', [g]), { Moi: 2 });
  egal('Éric ne voit que la sienne', soldes('Éric', [g]), { Moi: 1 });
  const g2 = partie(['Moi', 'Eric', 'Zoé', 'Paul'], [-6, 2, 1, 3]);
  egal('remplacer Éric par Zoé : rien ne change pour les autres', soldes('Moi', [g2]), { Paul: -3, Eric: -2, Zoé: -1 });
  egal('« eric » (casse différente) = la même personne que « Eric »', soldes('Moi', [g, partie(['Moi', 'eric'], [-1, 1], jour(3))]), { Paul: -3, eric: -3, Éric: -1 });
}
{
  const g = partie(['Moi', 'Luc', 'Luc', 'Paul'], [-4, 3, 1, 0]);
  const so = M.soldesProfil([g], ['Moi'], {}, []);
  egal('deux « Luc » dans la même partie : deux lignes, rattachées à cette partie', so.map(x => [x.nom, x.m, !!x.seul]), [['Luc', -1, true], ['Luc', -3, true]]);
  egal('deux « Luc » : clés différentes', new Set(so.map(x => x.k)).size, 2);
  const autre = partie(['Moi', 'Luc'], [-5, 5], jour(4));
  egal('un « Luc » d’une autre partie ne se mêle à aucun des deux', M.soldesProfil([g, autre], ['Moi'], {}, []).map(x => [x.nom, x.m, !!x.seul]), [['Luc', -1, true], ['Luc', -3, true], ['Luc', -5, false]]);
  const so2 = M.soldesProfil([g, autre], ['Luc'], {}, []);
  egal('je m’appelle Luc et la partie a deux Luc : elle n’est pas comptée, c’est signalé', [so2.map(x => [x.nom, x.m]), so2.incertains.length], [[['Moi', 5]], 1]);
  egal('… et la note le dit à l’écran', /deux joueurs portent ton nom/.test(M.notesComptes(so2)), true);
}
{ // Moi écrit sans accent : reconnu s'il n'y a qu'un joueur possible
  egal('mon nom écrit sans accent, seul possible : reconnu', soldes('Éric', [partie(['Eric', 'Paul'], [-2, 2])]), { Paul: -2 });
  egal('mon nom exact gagne sur le même nom sans accent', soldes('Éric', [partie(['Eric', 'Éric', 'Paul'], [-2, 1, 1])]), { Eric: 1 });
  const so = M.soldesProfil([partie(['Eric', 'Erič', 'Paul'], [-2, 1, 1])], ['Éric'], {}, []);
  egal('deux joueurs possibles sans nom exact : partie non comptée et signalée', [so.length, so.incertains.length], [0, 1]);
}

// ---------- 3. « Réglé » ----------
{
  const g = partie(['Moi', 'Eric', 'Éric'], [-3, 2, 1], jour(1));
  const so = M.soldesProfil([g], ['Moi'], {}, []), kEric = so.find(x => x.nom === 'Eric').k;
  egal('la clé d’Eric n’est pas celle d’Éric', [kEric, so.find(x => x.nom === 'Éric').k], ['nom:g:A|eric', 'nom:g:A|éric']);
  const regles = { [kEric]: jour(2) };
  egal('« Réglé » avec Eric : Éric reste', soldes('Moi', [g], [], regles), { Éric: -1 });
  egal('une partie après le « Réglé » recompte', soldes('Moi', [g, partie(['Moi', 'Eric'], [-4, 4], jour(3))], [], regles), { Éric: -1, Eric: -4 });
  // Deux « Luc » dans la même partie : « Réglé » avec l'un ne touche pas l'autre
  const gl = partie(['Moi', 'Luc', 'Luc'], [-4, 3, 1]), sl = M.soldesProfil([gl], ['Moi'], {}, []);
  egal('« Réglé » avec un des deux Luc : l’autre reste', M.soldesProfil([gl], ['Moi'], { [sl.find(x => x.m === -3).k]: jour(5) }, []).map(x => [x.nom, x.m]), [['Luc', -1]]);
}
{ // Anciens « Réglé », rangés sous le nom sans accents
  const g = partie(['Moi', 'Eric', 'Paul'], [-3, 2, 1], jour(1)), apres = partie(['Moi', 'Eric'], [-1, 1], jour(5));
  const so = M.soldesProfil([g, apres], ['Moi'], { eric: jour(2) }, []);
  egal('ancien « Réglé » sans ambiguïté : toujours valide', [so.map(x => [x.nom, x.m]), so.ambigus.length], [[['Paul', -1], ['Eric', -1]], 0]);
  const gA = partie(['Moi', 'Eric', 'Éric', 'Paul'], [-6, 2, 1, 3], jour(1)), apA = partie(['Moi', 'Éric'], [-2, 2], jour(5));
  const sa = M.soldesProfil([gA, apA], ['Moi'], { eric: jour(2) }, []);
  egal('ancien « Réglé » ambigu (Eric et Éric) : rien n’est recréé avant sa date', sa.map(x => [x.nom, x.m]), [['Éric', -2], ['Paul', -3]]);
  egal('… et il est signalé, avec les deux noms', sa.ambigus.map(x => [x.quand, x.noms]), [[jour(2), ['Eric', 'Éric']]]);
  egal('… la note à l’écran nomme les deux', /visait à la fois Eric et Éric/.test(M.notesComptes(sa)), true);
  // Un nouveau « Réglé » avec Éric ne touche qu'Éric ; l'ancien reste
  const r2 = { eric: jour(2), 'nom:g:A|éric': jour(6) }, sb = M.soldesProfil([gA, apA, partie(['Moi', 'Eric'], [-7, 7], jour(7))], ['Moi'], r2, []);
  egal('nouveau « Réglé » avec Éric : seulement Éric, et l’ancien est gardé', [sb.map(x => [x.nom, x.m]), sb.ambigus.length], [[['Paul', -3], ['Eric', -7]], 1]);
  egal('ancien « Réglé » qui ne couvre qu’une personne avant sa date : pas d’alerte', M.soldesProfil([partie(['Moi', 'Eric'], [-1, 1], jour(1)), partie(['Moi', 'Éric'], [-1, 1], jour(4))], ['Moi'], { eric: jour(2) }, []).ambigus.length, 0);
}

// ---------- 4. Resynchronisation ----------
{
  const g = partie(['Moi', 'Annie', 'Benoît'], [-0.25, 0.125, 0.125]), e = enjeu(['Moi', 'Annie'], 'Annie', 50);
  const une = soldes('Moi', [g], [e]);
  egal('la même partie reçue deux fois : comptée une fois', soldes('Moi', [g, JSON.parse(JSON.stringify(g))], [e]), une);
  egal('… reçue trois fois, et l’enjeu deux fois : pareil', soldes('Moi', [g, g, JSON.parse(JSON.stringify(g))], [e, JSON.parse(JSON.stringify(e))]), une);
  const plusRecente = { ...JSON.parse(JSON.stringify(g)), updatedAt: g.updatedAt + 1, gains: [-1, 0.5, 0.5] };
  egal('deux versions de la même partie : la plus récente seulement', soldes('Moi', [plusRecente, g], [e]), soldes('Moi', [plusRecente], [e]));
  egal('… dans n’importe quel ordre', soldes('Moi', [g, plusRecente], [e]), soldes('Moi', [plusRecente], [e]));
}

// ---------- 5. Le trou d'un coup (dettesListes) ----------
{
  const e = enjeu(['Moi', 'Eric', 'Éric', 'Paul'], 'Éric', 50);
  egal('trou d’un coup d’Éric : Eric lui doit aussi (avant, il était exclu)', soldes('Eric', [], [e]), { Éric: -50 });
  egal('… et moi aussi, une seule fois', soldes('Moi', [], [e]), { Éric: -50 });
  egal('… Éric reçoit de trois joueurs', total(soldes('Éric', [], [e])), 150);
  egal('« Réglé » avec Éric : le trou d’un coup est réglé, pas Eric', soldes('Moi', [partie(['Moi', 'Eric'], [-2, 2], jour(1))], [e], { 'nom:g:A|éric': jour(3) }), { Eric: -2 });
  const deuxLuc = enjeu(['Moi', 'Luc', 'Luc'], 'Luc', 50), so = M.soldesProfil([], ['Moi'], {}, [deuxLuc]);
  egal('enjeu gagné par « Luc » avec deux Luc : rien de compté, c’est signalé', [so.length, so.incertains.length, /nom du gagnant/.test(M.notesComptes(so))], [0, 1, true]);
  egal('enjeu : deux « Luc » non gagnants restent deux lignes', M.soldesProfil([], ['Moi'], {}, [enjeu(['Moi', 'Luc', 'Luc'], 'Moi', 10)]).map(x => [x.nom, x.m, !!x.seul]), [['Luc', 10, true], ['Luc', 10, true]]);
  egal('gagnant qui n’est pas dans la liste : tous lui doivent', soldes('Moi', [], [enjeu(['Moi', 'Paul'], 'Zoé', 20)]), { Zoé: -20 });
  egal('enjeu sans gagnant : rien', soldes('Moi', [], [{ id: 'x', joueurs: ['Moi', 'Paul'], montant: 20 }]), {});
}

// ---------- 6. Sans homonyme ni fraction : exactement comme avant ----------
{
  // L'ancien calcul (f5cb6f7), recopié ici comme référence
  const ancDettesPartie = g => { const t = g.gains.slice(), pos = t.reduce((a, v) => a + Math.max(0, v), 0), out = []; if (!pos) return out; t.forEach((v, i) => { if (v < 0) t.forEach((w, j) => { if (w > 0) out.push({ de: g.players[i].name, a: g.players[j].name, m: -v * w / pos }); }); }); return out; };
  const joueursPari = x => x.joueurs;
  const ancDettesListes = l => { const out = []; (l || []).filter(x => x.gagnant).forEach(x => joueursPari(x).filter(n => L.norm(n) !== L.norm(x.gagnant.nom)).forEach(n => out.push({ de: n, a: x.gagnant.nom, m: +x.montant || 0, quand: x.gagnant.quand || 0 }))); return out; };
  const ancSoldes = (games, noms, regles, listes) => {
    const moi = noms.filter(Boolean).map(L.norm), b = {};
    const ajoute = (x, quand) => { const d = moi.includes(L.norm(x.de)), a = moi.includes(L.norm(x.a)); if (d === a) return; const autre = d ? x.a : x.de, k = L.norm(autre); if ((regles[k] || 0) >= quand) return; b[k] = b[k] || { k, nom: autre, m: 0 }; b[k].m += a ? x.m : -x.m; };
    games.filter(g => g.status === 'terminée').forEach(g => { const quand = g.finishedAt || g.updatedAt || g.createdAt || 0; ancDettesPartie(g).forEach(x => ajoute(x, quand)); });
    ancDettesListes(listes).forEach(x => ajoute(x, x.quand));
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).filter(x => Math.abs(x.m) >= 0.01).sort((x, y) => y.m - x.m);
  };
  const games = [partie(['Moi', 'Annie', 'Benoît', 'Chloé'], [-6, 2, 2, 2], jour(1)), partie(['Moi', 'Annie'], [5, -5], jour(2)), partie(['Annie', 'Benoît', 'Moi', 'Denis'], [4, 4, -4, -4], jour(3)), partie(['Chloé', 'Denis'], [3, -3], jour(4))];
  const listes = [enjeu(['Moi', 'Annie', 'Benoît'], 'Benoît', 50, jour(5)), enjeu(['Moi', 'Chloé'], 'Moi', 20, jour(6))];
  ['Moi', 'Annie', 'Benoît', 'Chloé', 'Denis'].forEach(q => [{}, { annie: jour(2) }, { benoit: jour(9) }].forEach((r, n) => {
    const nouv = M.soldesProfil(games, [q], r, listes).map(x => ({ nom: x.nom, m: x.m })), anc = ancSoldes(games, [q], r, listes).map(x => ({ nom: x.nom, m: x.m }));
    egal(`comme avant : ${q}, « Réglé » n° ${n}`, nouv, anc);
  }));
}

if (ko) { console.error(`${ko} test(s) en échec, ${ok} réussis.`); process.exit(1); }
console.log(`${ok} tests réussis.`);

// ---------- « Réglé » entre deux groupes : chaque fiche ne reçoit que la clé de la paire ----------
{
  const R = morceau('  async function reglerProfil', '\n  }\n') + '\n  }\n';
  const essai = async (recs, k, panne) => {
    const ecrit = [], S = { profil: { recs }, pfConfirme: k };
    const Store = { majJoueur: async (id, p) => { if (panne === id) throw new Error('panne'); ecrit.push([id, JSON.parse(JSON.stringify(p))]); } };
    const f = new Function('S', 'Store', 'reglesProfil', 'toast', 'render', R + '\nreturn reglerProfil;')(S, Store, () => { throw new Error('ne doit pas fusionner'); }, () => {}, () => {});
    await f(k); return ecrit;
  };
  (async () => {
    const A = { id: 'A', regles: { 'nom:luc': 2 } }, B = { id: 'B', regles: { 'nom:luc': 1 } };
    const e = await essai([A, B], 'nom:eric');
    egal('régler Eric : le Luc du groupe A garde sa date', e[0][1].regles['nom:luc'], 2);
    egal('régler Eric : le Luc du groupe B garde la sienne (pas recopiée de A)', e[1][1].regles['nom:luc'], 1);
    egal('régler Eric : Eric ajouté dans les deux fiches, même instant', [!!e[0][1].regles['nom:eric'], e[0][1].regles['nom:eric'] === e[1][1].regles['nom:eric']], [true, true]);
    const A2 = { id: 'A', regles: { 'nom:luc': 2 } }, B2 = { id: 'B', regles: { 'nom:luc': 1 } };
    const e2 = await essai([A2, B2], 'nom:eric', 'B');
    egal('écriture qui échoue dans B : B intact, A seulement pour Eric', [B2.regles, Object.keys(A2.regles).sort(), A2.regles['nom:luc']], [{ 'nom:luc': 1 }, ['nom:eric', 'nom:luc'], 2]);
    const Bi = partie(['Luc', 'Francois'], [-2, 2], jour(3)), Bj = { ...Bi, players: [...Bi.players].reverse(), gains: [2, -2] };
    egal('ordre des joueurs inversé après resynchronisation : même solde', soldes('Francois', [Bi]), soldes('Francois', [Bj]));
    // ---------- Deux « Luc » écrits pareil, dans deux groupes différents (jamais ensemble) ----------
    {
      const gA = partie(['Moi', 'Luc'], [5, -5], jour(1), { groupId: 'A' }), gB = partie(['Moi', 'Luc'], [-5, 5], jour(1), { groupId: 'B' });
      const so = M.soldesProfil([gA, gB], ['Moi'], {}, []);
      egal('Luc de A et Luc de B : deux soldes, +5 et −5, jamais 0', so.map(x => [x.nom, x.m, x.groupe]), [['Luc', 5, 'A'], ['Luc', -5, 'B']]);
      egal('… deux clés différentes', so[0].k !== so[1].k, true);
      egal('… à l’écran : le nom du groupe s’il est connu', so.map(x => M.precisionLigne(x, so, { A: 'Les gars du mardi', B: 'Club B' })), ['<small> · groupe Les gars du mardi</small>', '<small> · groupe Club B</small>']);
      egal('… sinon la partie', /la partie du/.test(M.precisionLigne(so[0], so, {})), true);
      egal('… et rien de plus quand le nom est seul', (p => M.precisionLigne(p, [p, { nom: 'Annie' }], { A: 'X' }))({ nom: 'Paul', groupe: 'A' }), '');
      const kA = so.find(x => x.m === 5).k, lire = recs => { const r = {}; recs.forEach(x => Object.entries(x.regles || {}).forEach(([k, t]) => { r[k] = Math.max(r[k] || 0, t); })); return r; };
      const gB2 = { ...JSON.parse(JSON.stringify(gB)), players: [...gB.players].reverse(), gains: [...gB.gains].reverse() };
      // Régler seulement la paire de A (reglerProfil écrit la clé dans chaque fiche), puis relire avec B reçu deux fois, joueurs inversés
      const fA = { id: 'rA', regles: {} }, fB = { id: 'rB', regles: {} };
      await essai([fA, fB], kA);
      egal('régler le Luc de A, B reçu deux fois en ordre inversé : la dette de B reste', M.soldesProfil([gA, gB, gB2], ['Moi'], lire([fA, fB]), []).map(x => [x.nom, x.m, x.groupe]), [['Luc', -5, 'B']]);
      // Écriture refusée sur la fiche B
      const fA2 = { id: 'rA', regles: {} }, fB2 = { id: 'rB', regles: {} };
      await essai([fA2, fB2], kA, 'rB');
      egal('écriture refusée sur la fiche B : B intact', fB2.regles, {});
      egal('… et la lecture (la plus récente par clé) ne solde pas B', M.soldesProfil([gB2, gA, gB], ['Moi'], lire([fA2, fB2]), []).map(x => [x.nom, x.m, x.groupe]), [['Luc', -5, 'B']]);
      // Ancien « Réglé » (nom sans accents) : gardé pour les deux, signalé
      const sv = M.soldesProfil([gA, gB], ['Moi'], { luc: jour(2) }, []);
      egal('ancien « Réglé » « luc » : rien de recréé, signalé', [sv.length, sv.ambigus.length, /plusieurs joueurs nommés Luc/.test(M.notesComptes(sv))], [0, 1, true]);
      // Enjeu d'un autre groupe : pas mêlé
      egal('enjeu du groupe B et partie du groupe A : deux Luc', M.soldesProfil([gA], ['Moi'], {}, [{ ...enjeu(['Moi', 'Luc'], 'Luc', 5), groupId: 'B' }]).map(x => [x.m, x.groupe]), [[5, 'A'], [-5, 'B']]);
      // Sans groupe (vieille partie) : la personne n'est reliée à rien d'autre
      const s0 = M.soldesProfil([partie(['Moi', 'Luc'], [-1, 1], jour(1), { groupId: undefined }), partie(['Moi', 'Luc'], [-2, 2], jour(2), { groupId: undefined }), partie(['Moi', 'Luc'], [-3, 3], jour(3))], ['Moi'], {}, []);
      egal('parties sans groupe : une ligne par partie, jamais réunies', s0.map(x => [x.m, x.groupe]), [[-1, null], [-2, null], [-3, 'A']]);
      egal('… à l’écran : la partie', /la partie du/.test(M.precisionLigne(s0[0], s0, {})), true);
    }
    // ---------- Témoin de ChatGPT : je m'appelle Alex dans A et Jean dans B, où un autre joueur s'appelle Alex ----------
    {
      const fiches = [{ groupe: 'A', noms: ['Alex'], id: 'fA' }, { groupe: 'B', noms: ['Jean'], id: 'fB' }];
      const gA = partie(['Alex', 'Paul'], [2, -2], jour(1), { groupId: 'A' }), gB = partie(['Jean', 'Alex'], [-5, 5], jour(2), { groupId: 'B' });
      const lit = (games, fi) => { const so = M.soldesProfil(games, ['Alex', 'Jean'], {}, [], ['fA', 'fB'], fi); return [so.map(x => [x.nom, x.m, x.groupe]), so.incertains.length]; };
      egal('Alex dans A, Jean dans B : je dois 5 $ à « Alex · groupe B », rien d’incertain', lit([gA, gB], fiches), [[['Paul', 2, 'A'], ['Alex', -5, 'B']], 0]);
      egal('… relu dans l’ordre inverse (groupes et fiches) : pareil', lit([gB, gA], fiches.slice().reverse()), lit([gA, gB], fiches));
      egal('… sans les fiches par groupe (ancienne règle) : la partie de B serait incertaine', lit([gA, gB])[1], 1);
      const so = M.soldesProfil([gA, gB], ['Alex', 'Jean'], {}, [], ['fA', 'fB'], fiches);
      egal('… à l’écran : « Alex » sans précision (un seul Alex dans la liste)', M.precisionLigne(so.find(x => x.nom === 'Alex'), so, { B: 'Club B' }), '');
      // Même nom dans les deux fiches : rien ne change
      const memes = [{ groupe: 'A', noms: ['Alex'], id: 'fA' }, { groupe: 'B', noms: ['Alex'], id: 'fB' }];
      const g1 = partie(['Alex', 'Paul'], [-3, 3], jour(1), { groupId: 'A' }), g2 = partie(['Alex', 'Zoé'], [4, -4], jour(2), { groupId: 'B' });
      egal('mes fiches de A et B au même nom : même résultat qu’avant', M.soldesProfil([g1, g2], ['Alex'], {}, [], ['fA', 'fB'], memes).map(x => [x.nom, x.m]), M.soldesProfil([g1, g2], ['Alex'], {}, [], ['fA', 'fB']).map(x => [x.nom, x.m]));
      // Groupe où je n'ai pas de fiche, ou partie sans groupe : tous mes noms, et l'ambiguïté reste signalée
      const gC = partie(['Jean', 'Alex'], [-1, 1], jour(3), { groupId: 'C' }), g0 = partie(['Jean', 'Alex'], [-1, 1], jour(3), { groupId: undefined });
      egal('groupe sans fiche à moi / partie sans groupe : deux « moi », signalé', [M.soldesProfil([gC], ['Alex', 'Jean'], {}, [], [], fiches).incertains.length, M.soldesProfil([g0], ['Alex', 'Jean'], {}, [], [], fiches).incertains.length], [1, 1]);
    }
    // ---------- Témoin de ChatGPT : mon ancien nom porté aujourd'hui par un autre joueur du même groupe ----------
    {
      const fiche = [{ groupe: 'B', nom: 'Jean', anciens: ['Alex'], id: 'fB' }], joueurs = { B: [{ id: 'fB', name: 'Jean' }, { id: 'jx', name: 'Alex' }] };
      const lit = (games, jg) => { const so = M.soldesProfil(games, ['Jean', 'Alex'], {}, [], ['fB'], fiche, jg); return [so.map(x => [x.nom, x.m, x.groupe]), so.incertains.map(x => x.ancien || null)]; };
      const recente = partie(['Jean', 'Alex'], [-5, 5], jour(5), { groupId: 'B' }), vieille = partie(['Alex', 'Paul'], [3, -3], jour(1), { groupId: 'B' });
      egal('partie récente avec Jean et Alex : moi = Jean, je dois 5 $ à Alex', lit([recente], joueurs), [[['Alex', -5, 'B']], []]);
      egal('… même sans la liste des joueurs du groupe', lit([recente]), [[['Alex', -5, 'B']], []]);
      egal('vieille partie où seul « Alex » est inscrit, Alex porté par un autre : signalé, rien compté', lit([vieille], joueurs), [[], ['Alex']]);
      egal('… la note le dit', /« Alex » était ton ancien nom/.test(M.notesComptes(M.soldesProfil([vieille], ['Jean', 'Alex'], {}, [], ['fB'], fiche, joueurs))), true);
      const inv = g => ({ ...JSON.parse(JSON.stringify(g)), players: [...g.players].reverse(), gains: [...g.gains].reverse() });
      egal('resynchronisation (reçues deux fois, joueurs inversés) : pareil', lit([inv(vieille), recente, vieille, inv(recente)], joueurs), lit([recente, vieille], joueurs));
      egal('… et les deux ensemble donnent bien la dette et le signalement', lit([recente, vieille], joueurs), [[['Alex', -5, 'B']], ['Alex']]);
      // Renommage simple, sans collision : les anciennes parties comptent comme avant
      const ren = [{ groupe: 'B', nom: 'Jean', anciens: ['Jo'], id: 'fB' }], jB = { B: [{ id: 'fB', name: 'Jean' }, { id: 'p', name: 'Paul' }] };
      egal('renommage simple (Jo devenu Jean) : la vieille partie compte', M.soldesProfil([partie(['Jo', 'Paul'], [4, -4], jour(1), { groupId: 'B' }), partie(['Jean', 'Paul'], [1, -1], jour(4), { groupId: 'B' })], ['Jean', 'Jo'], {}, [], ['fB'], ren, jB).map(x => [x.nom, x.m]), [['Paul', 5]]);
    }
    // ---------- Ancien nom, liste du groupe pas chargée : « À vérifier au retour de la connexion » ----------
    {
      const fiche = [{ groupe: 'B', nom: 'Jean', anciens: ['Alex'], id: 'fB' }];
      const vieille = partie(['Alex', 'Paul'], [3, -3], jour(1), { groupId: 'B' }), autre = partie(['Jean', 'Zoé'], [-2, 2], jour(4), { groupId: 'B' });
      const sa = M.soldesProfil([vieille, autre], ['Jean', 'Alex'], {}, [], ['fB'], fiche, {});
      egal('(a) liste inconnue : la paire est à part, hors des soldes sûrs', [sa.map(x => [x.nom, x.m]), sa.aVerifier.map(x => [x.nom, x.m]), sa.incertains.length], [[['Zoé', -2]], [['Paul', 3]], 0]);
      const h = M.aVerifierHtml(sa);
      egal('(a) l’écran : « À vérifier au retour de la connexion », montant visible, « Régler » inactif', [/À vérifier au retour de la connexion/.test(h), /3,00 \$/.test(h), /<button[^>]*disabled[^>]*>Régler<\/button>/.test(h), /data-pf-regle/.test(h)], [true, true, true, false]);
      egal('(a) sans liste du tout (paramètre absent) : pareil', M.soldesProfil([vieille], ['Jean', 'Alex'], {}, [], ['fB'], fiche).aVerifier.length, 1);
      const fA = { id: 'fB', regles: {} }, w1 = await essai([fA], sa.aVerifier[0].k), w2 = await essai([fA], sa.aVerifier[0].k);
      egal('(a) même en appelant reglerProfil (deux fois) : rien n’est écrit', [w1, w2, fA.regles], [[], [], {}]);
      egal('(a) « Réglé » avec Zoé : les autres dettes restent normales, la paire à vérifier ne bouge pas', (() => { const k = sa.find(x => x.nom === 'Zoé').k, so = M.soldesProfil([vieille, autre], ['Jean', 'Alex'], { [k]: jour(9) }, [], ['fB'], fiche, {}); return [so.length, so.aVerifier.map(x => x.m)]; })(), [0, [3]]);
      // (b) La liste arrive, et « Alex » appartient à un autre joueur
      const jb = { B: [{ id: 'fB', name: 'Jean' }, { id: 'jx', name: 'Alex' }] }, recente = partie(['Jean', 'Alex'], [-5, 5], jour(5), { groupId: 'B' });
      const sb = M.soldesProfil([vieille, recente], ['Jean', 'Alex'], {}, [], ['fB'], fiche, jb);
      egal('(b) liste chargée, Alex est un autre : vieille partie non comptée, signalée, rien à vérifier', [sb.map(x => [x.nom, x.m]), sb.aVerifier.length, sb.incertains.map(x => x.ancien)], [[['Alex', -5]], 0, ['Alex']]);
      const fB2 = { id: 'fB', regles: {} }, w3 = await essai([fB2], sb[0].k);
      const sc = M.soldesProfil([vieille, recente], ['Jean', 'Alex'], fB2.regles, [], ['fB'], fiche, jb);
      egal('(b) régler l’Alex actuel : une seule clé écrite, la vieille partie toujours pas comptée ni réglée', [w3.length, Object.keys(fB2.regles), sc.length, sc.aVerifier.length, sc.incertains.length], [1, [sb[0].k], 0, 0, 1]);
      // (c) La liste arrive, personne ne porte « Alex »
      const sd = M.soldesProfil([vieille], ['Jean', 'Alex'], {}, [], ['fB'], fiche, { B: [{ id: 'fB', name: 'Jean' }, { id: 'p', name: 'Paul' }] });
      egal('(c) liste chargée sans collision : comptée comme avant', [sd.map(x => [x.nom, x.m]), sd.aVerifier.length, sd.incertains.length], [[['Paul', 3]], 0, 0]);
      // (d) Renommage simple (Jo devenu Jean), liste connue
      const ren = [{ groupe: 'B', nom: 'Jean', anciens: ['Jo'], id: 'fB' }], jB = { B: [{ id: 'fB', name: 'Jean' }, { id: 'p', name: 'Paul' }] };
      const se = M.soldesProfil([partie(['Jo', 'Paul'], [4, -4], jour(1), { groupId: 'B' }), partie(['Jean', 'Paul'], [1, -1], jour(4), { groupId: 'B' })], ['Jean', 'Jo'], {}, [], ['fB'], ren, jB);
      egal('(d) renommage simple, liste connue : inchangé', [se.map(x => [x.nom, x.m]), se.aVerifier.length], [[['Paul', 5]], 0]);
    }
    if (ko) { console.error(ko + ' échec(s).'); process.exit(1); } else console.log('Réglé entre groupes : ' + ok + ' au total.');
  })();
}
