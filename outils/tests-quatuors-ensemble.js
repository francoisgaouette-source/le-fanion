#!/usr/bin/env node
/* Tests de « Garder deux joueurs ensemble » (src/golf/quatuors.js) : node outils/tests-quatuors-ensemble.js
   Sans navigateur. L'ancienne version (commit f5cb6f7) sert à vérifier que, sans paire, le tirage est exactement le même. */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const L = require('../logic.js');
const racine = path.join(__dirname, '..');
const nouveau = fs.readFileSync(path.join(racine, 'src', 'golf', 'quatuors.js'), 'utf8');
let ancien = null;
try { ancien = execSync('git show f5cb6f7:src/golf/quatuors.js', { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { }

// Un faux document : on garde l'écouteur de clics pour simuler les boutons
const faux = () => { const ecoute = []; return { ecoute, addEventListener: (t, f, c) => ecoute.push({ t, f, c }) }; };
const charger = (src, S, toasts, doc) => new Function('L', 'S', 'toast', 'document',
  src + '\nreturn { groupesDeparts, autoGroups, groupSizes, ' + ['pairesValides', 'blocsEnsemble', 'avisPaires', 'verifierPaire', 'pairesDe'].map(f => `${f}: typeof ${f} === 'undefined' ? null : ${f}`).join(', ') + ' };')(L, S, m => toasts.push(m), doc);
const S = { offres: [] }, toasts = [], doc = faux();
const Q = charger(nouveau, S, toasts, doc);
const A = ancien ? charger(ancien, { offres: [] }, [], faux()) : null;

// Hasard reproductible (graine)
const vraiRandom = Math.random;
const graine = s => { let x = s >>> 0 || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

let ok = 0, ko = 0;
const vrai = (nom, c) => { if (c) ok++; else { ko++; console.error('ÉCHEC ' + nom); } };
const egal = (nom, a, b) => { const X = JSON.stringify(a), Y = JSON.stringify(b); if (X === Y) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${X} au lieu de ${Y}`); } };

const noms = n => Array.from({ length: n }, (_, i) => 'Joueur ' + String(i + 1).padStart(2, '0'));
// Un historique bidon mais fixe (rapide : le tirage intelligent l'appelle très souvent)
const pcDe = liste => { const ix = new Map(liste.map((n, i) => [n, i])); return (a, b) => { let i = ix.get(a), j = ix.get(b); if (i > j) [i, j] = [j, i]; return (i * 7 + j * 3) % 5; }; };
// Le tirage intelligent est lent à 48 joueurs (une demi-seconde) : on le fait sur des tailles choisies
const TAILLES_PC = new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 20, 24, 32, 48]);
// Personne de perdu ni de doublé
const complet = (nom, liste, r) => { const tous = r.groups.flat().concat(r.waiting); vrai(nom + ' : personne de perdu ni de doublé', tous.length === liste.length && new Set(tous).size === liste.length && liste.every(n => tous.includes(n))); };
const ensemble = (r, a, b) => r.groups.some(g => g.includes(a) && g.includes(b));
const tailles = r => r.groups.map(g => g.length);

// ---------- 1. Sans paire : exactement comme avant ----------
if (!A) console.warn('(ancienne version introuvable : essai de non-régression sauté)');
else {
  let n0 = 0;
  for (let n = 2; n <= 48; n++) {
    const l = noms(n), pc = pcDe(l);
    for (const k of [1, Math.ceil(n / 4), Math.floor(n / 2) || 1]) for (const p of TAILLES_PC.has(n) && k === Math.ceil(n / 4) ? [null, pc] : [null]) for (const paires of p ? [undefined, [[l[0], 'Désisté']]] : [undefined, [], [[l[0], 'Désisté']], [[l[0], l[0]]], [[l[0]]]]) {
      graine(n * 1000 + k * 10 + (p ? 1 : 0)); const vieux = A.groupesDeparts(l, k, p);
      graine(n * 1000 + k * 10 + (p ? 1 : 0)); const neuf = Q.groupesDeparts(l, k, p, paires);
      if (JSON.stringify(vieux) !== JSON.stringify(neuf)) { ko++; console.error(`ÉCHEC non-régression groupesDeparts n=${n} k=${k} pc=${!!p} paires=${JSON.stringify(paires)}`); } else ok++; n0++;
    }
    for (const hasard of TAILLES_PC.has(n) ? [false, true] : [true]) for (const paires of [undefined, [[l[0], 'Désisté']]]) {
      graine(n * 77 + (hasard ? 1 : 0)); const vieux = A.autoGroups(l, pc, hasard);
      graine(n * 77 + (hasard ? 1 : 0)); const neuf = Q.autoGroups(l, pc, hasard, paires);
      if (JSON.stringify(vieux) !== JSON.stringify(neuf)) { ko++; console.error(`ÉCHEC non-régression autoGroups n=${n} hasard=${hasard}`); } else ok++; n0++;
    }
  }
  console.log(`  non-régression : ${n0} comparaisons avec l'ancienne version`);
}

// ---------- 2. La paire toujours ensemble : 200 tirages au hasard, chaque mode, 4 à 48 joueurs ----------
Math.random = vraiRandom;
// [nom, tirage, le plus de joueurs dans les 200 tirages]
const modes = [['hasard', (l, k, p) => Q.groupesDeparts(l, k, null, p), 48], ['intelligent', (l, k, p) => Q.groupesDeparts(l, k, pcDe(l), p), 20],
  ['varier', (l, k, p) => Q.autoGroups(l, pcDe(l), false, p), 20], ['au hasard (ancienne fenêtre)', (l, k, p) => Q.autoGroups(l, pcDe(l), true, p), 16]];
for (const [mode, f, nMax] of modes) {
  let bons = 0, perdus = 0, avis = 0;
  for (let t = 0; t < 200; t++) {
    const n = 4 + Math.floor(Math.random() * (nMax - 3)), l = noms(n), k = Math.ceil(n / 4);
    const i = Math.floor(Math.random() * n); let j = Math.floor(Math.random() * (n - 1)); if (j >= i) j++;
    const r = f(l, k, [[l[i], l[j]]]);
    const tous = r.groups.flat().concat(r.waiting);
    if (tous.length !== n || new Set(tous).size !== n) perdus++;
    // La paire est ensemble, sauf si l'un des deux est en attente (et alors c'est dit)
    if (ensemble(r, l[i], l[j])) bons++; else if ((r.waiting.includes(l[i]) || r.waiting.includes(l[j])) && r.avis.length) avis++;
  }
  vrai(`${mode} : 200 tirages, paire ensemble (${bons}, en attente avec avis : ${avis})`, bons + avis === 200);
  vrai(`${mode} : 200 tirages, personne de perdu`, perdus === 0);
}
// Plusieurs paires, toutes les tailles : jamais personne de perdu, toutes les paires ensemble quand ça tient
for (let n = 4; n <= 48; n++) {
  const l = noms(n), paires = []; for (let i = 0; i + 1 < n && paires.length < Math.floor(n / 4); i += 4) paires.push([l[i], l[i + 1]]);
  for (const [mode, f] of modes) { if (mode !== 'hasard' && !TAILLES_PC.has(n)) continue; const r = f(l, Math.ceil(n / 4), paires); complet(`${mode}, ${n} joueurs, ${paires.length} paires`, l, r);
    vrai(`${mode}, ${n} joueurs : paires ensemble`, paires.every(([a, b]) => ensemble(r, a, b) || r.waiting.includes(a) || r.waiting.includes(b))); }
}

// ---------- 3. Les cas limites ----------
let l = noms(6), r;
// Un quatuor de 3 avec une paire
for (let t = 0; t < 50; t++) { r = Q.groupesDeparts(l, 2, pcDe(l), [[l[0], l[5]]]); if (!ensemble(r, l[0], l[5]) || r.avis.length) break; }
vrai('quatuor de 3 avec une paire : ensemble, sans avis', ensemble(r, l[0], l[5]) && !r.avis.length); egal('quatuor de 3 : tailles gardées', tailles(r), [3, 3]);
// Deux paires qui se touchent : A-B et B-C dans un départ de 4
l = noms(8);
for (let t = 0; t < 50; t++) { r = Q.groupesDeparts(l, 2, pcDe(l), [[l[0], l[1]], [l[1], l[7]]]); if (!r.groups.some(g => [l[0], l[1], l[7]].every(n => g.includes(n)))) break; }
vrai('A avec B, B avec C : les trois ensemble', r.groups.some(g => [l[0], l[1], l[7]].every(n => g.includes(n))) && !r.avis.length); complet('A-B-C', l, r);
// Trois liés, mais des départs de 2 : ça ne tient pas → avis, personne de perdu
l = noms(4); r = Q.groupesDeparts(l, 2, null, [[l[0], l[1]], [l[1], l[2]]]);
vrai('A-B-C dans des départs de 2 : un avis', r.avis.length >= 1); complet('A-B-C dans des départs de 2', l, r); egal('départs de 2 gardés', tailles(r), [2, 2]);
vrai('A-B-C dans des départs de 2 : une paire tient quand même', ensemble(r, l[0], l[1]) || ensemble(r, l[1], l[2]));
// Cinq liés à la chaîne : trop pour un départ de 4
l = noms(8); r = Q.groupesDeparts(l, 2, pcDe(l), [[l[0], l[1]], [l[1], l[2]], [l[2], l[3]], [l[3], l[4]]]);
vrai('cinq liés : un avis', r.avis.length >= 1); complet('cinq liés', l, r);
// Trois paires, deux départs de 3 : une seule ne peut pas tenir
l = noms(6); r = Q.groupesDeparts(l, 2, null, [[l[0], l[1]], [l[2], l[3]], [l[4], l[5]]]);
egal('trois paires dans 3 + 3 : un seul avis', r.avis.length, 1); complet('trois paires dans 3 + 3', l, r);
vrai('trois paires dans 3 + 3 : deux paires ensemble', [[0, 1], [2, 3], [4, 5]].filter(([a, b]) => ensemble(r, l[a], l[b])).length === 2);
// Départ plein : l'autre joueur de la paire est en attente
l = noms(9); r = Q.groupesDeparts(l, 2, null, [[l[0], l[8]]]);
egal('départ plein : le 9e reste en attente', r.waiting, [l[8]]); vrai('départ plein : avis « en attente »', r.avis.length === 1 && /en attente/.test(r.avis[0])); complet('départ plein', l, r);
// Un joueur s'est désisté : paire ignorée, sans erreur, et tirage identique à celui sans paire
l = noms(8); graine(42); const sans = Q.groupesDeparts(l, 2, pcDe(l)); graine(42); const des = Q.groupesDeparts(l, 2, pcDe(l), [[l[3], 'Parti Ailleurs']]); Math.random = vraiRandom;
egal('désisté : paire ignorée, même tirage que sans paire', des, sans);
egal('désisté : pas d\'avis', Q.avisPaires(Q.pairesValides([[l[3], 'Parti Ailleurs']], l), sans.groups, sans.waiting), []);
// Échange fait à la main : on ne refait rien, un petit avis le dit
const aLaMain = [[l[0], l[2], l[3], l[4]], [l[1], l[5], l[6], l[7]]];
egal('échange à la main : avis sans re-mélange', Q.avisPaires(Q.pairesValides([[l[0], l[1]]], l), aLaMain, [], true), [`${l[0]} et ${l[1]} ne sont pas dans le même départ.`]);
egal('échange à la main : les départs ne bougent pas', aLaMain[0].concat(aLaMain[1]).length, 8);
egal('avis avec des départs enregistrés ({ joueurs })', Q.avisPaires([[l[0], l[1]]], [{ joueurs: [l[0], l[1]] }], [], true), []);
// Duo et trio
l = noms(2); r = Q.groupesDeparts(l, 1, pcDe(l), [[l[0], l[1]]]); vrai('duo : ensemble', ensemble(r, l[0], l[1]) && !r.avis.length); egal('duo : un départ de 2', tailles(r), [2]);
l = noms(3); r = Q.groupesDeparts(l, 1, null, [[l[0], l[2]]]); vrai('trio : ensemble', ensemble(r, l[0], l[2])); egal('trio : un départ de 3', tailles(r), [3]);
l = noms(5); for (let t = 0; t < 30; t++) { r = Q.groupesDeparts(l, 2, pcDe(l), [[l[0], l[4]]]); if (!ensemble(r, l[0], l[4])) break; }
vrai('3 + 2 : ensemble', ensemble(r, l[0], l[4])); egal('3 + 2 : tailles', tailles(r).sort(), [2, 3]);
l = noms(3); r = Q.autoGroups(l, pcDe(l), false, [[l[0], l[1]]]); vrai('varier, trio : ensemble', ensemble(r, l[0], l[1]));
l = noms(2); r = Q.autoGroups(l, pcDe(l), false, [[l[0], l[1]]]); egal('varier, 2 joueurs : pas de quatuor, personne de perdu', [r.groups, r.waiting], [[], l]);
// Un seul joueur, ou un joueur lié à lui-même : refusé
egal('refus : un seul joueur', Q.verifierPaire([], 'Marc', ''), 'Choisis deux joueurs.');
egal('refus : aucun joueur', Q.verifierPaire([], '', ''), 'Choisis deux joueurs.');
egal('refus : lié à lui-même', Q.verifierPaire([], 'Marc', 'Marc'), 'Choisis deux joueurs différents.');
egal('refus : lié à lui-même (accents, majuscules)', Q.verifierPaire([], 'Éric', ' eric '), 'Choisis deux joueurs différents.');
egal('refus : paire déjà là (dans l\'autre sens)', Q.verifierPaire([['Luc', 'Marc']], 'Marc', 'Luc'), 'Marc et Luc sont déjà ensemble.');
egal('accepté : deux joueurs différents', Q.verifierPaire([['Luc', 'Marc']], 'Marc', 'Paul'), '');
egal('paires abîmées ignorées au tirage', Q.pairesValides([['Marc'], ['Marc', 'Marc'], ['Marc', 'Luc'], ['luc', 'marc'], null, ['Marc', 'Paul']], ['Marc', 'Luc']), [['Marc', 'Luc']]);
egal('blocs : A-B et B-C', Q.blocsEnsemble(['A', 'B', 'C', 'D'], [['A', 'B'], ['C', 'B']]), [['A', 'B', 'C'], ['D']]);
egal('pairesDe : une seule date', Q.pairesDe({ ensemble: { 1: [['A', 'B']], 2: [['C', 'D']] } }, 2), [['C', 'D']]);
egal('pairesDe : sans paire', Q.pairesDe({}, 2), []);

// ---------- 4. La fenêtre « Répartir » d'organiser.js : la sortie est reconnue par le clic ----------
const clic = (dans) => doc.ecoute.filter(x => x.t === 'click' && x.c === true).forEach(x => x.f({ target: { closest: s => dans[s] || null } }));
l = noms(8); S.offres = [{ id: 'o1', groupId: 'g', ensemble: { 500: [[l[0], l[7]]] } }];
vrai('l\'écouteur du clic est posé (phase de capture)', doc.ecoute.some(x => x.t === 'click' && x.c === true));
clic({ '[data-org-former]': { dataset: { orgFormer: 'o1|500' } } });
let tousEnsemble = true; for (let t = 0; t < 100; t++) { r = Q.groupesDeparts(l, 2, t % 2 ? pcDe(l) : null); if (!ensemble(r, l[0], l[7])) tousEnsemble = false; }
vrai('Répartir : la paire de la sortie compte (100 tirages, deux modes)', tousEnsemble);
clic({ '#sheetWrap': {} });   // « Refaire », le mode : dans la fenêtre
vrai('dans la fenêtre : la paire compte encore', ensemble(Q.groupesDeparts(l, 2, null), l[0], l[7]));
toasts.length = 0; Q.groupesDeparts(noms(4).concat([l[0], l[7]]).slice(2), 1, null);   // 4 joueurs dont la paire : pas d'avis
egal('pas d\'avis quand la paire tient', toasts, []);
S.offres[0].ensemble[500] = [[l[0], l[1]], [l[1], l[2]], [l[2], l[3]], [l[3], l[4]]]; Q.groupesDeparts(l, 2, null);
vrai('ça ne tient pas : Samuel le dit (toast)', toasts.length === 1);
clic({});   // ailleurs dans l'app : la sortie est oubliée (Nouvelle partie n'a pas de paire)
graine(7); const apres = Q.groupesDeparts(l, 2, null); graine(7); const simple = Q.groupesDeparts(l, 2, null, []); Math.random = vraiRandom;
egal('ailleurs : plus de paire, tirage comme avant', apres, simple);

// ---------- 5. Vite, même à 48 joueurs et 24 paires ----------
l = noms(48); const p24 = []; for (let i = 0; i < 48; i += 2) p24.push([l[i], l[i + 1]]);
const t0 = Date.now(); r = Q.groupesDeparts(l, 12, pcDe(l), p24); const ms = Date.now() - t0;
vrai(`48 joueurs, 24 paires, intelligent : ${ms} ms`, ms < 5000); complet('48 joueurs, 24 paires', l, r); vrai('48 joueurs : 24 paires ensemble', p24.every(([a, b]) => ensemble(r, a, b)));
l = noms(39); const p19 = []; for (let i = 0; i + 1 < 39; i += 2) p19.push([l[i], l[i + 1]]);
const t1 = Date.now(); r = Q.groupesDeparts(l, 13, pcDe(l), p19); const ms2 = Date.now() - t1;   // 13 départs de 3 : impossible de tout garder
vrai(`39 joueurs en départs de 3, 19 paires : ${ms2} ms`, ms2 < 10000); complet('39 joueurs, 19 paires', l, r); vrai('39 joueurs : des avis', r.avis.length > 0);

console.log(`Quatuors (garder ensemble) : ${ok} réussis, ${ko} échoués.`);
process.exit(ko ? 1 : 0);
