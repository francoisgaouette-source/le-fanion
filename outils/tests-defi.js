#!/usr/bin/env node
/* Tests du défi de Samuel (src/golf/defi-moteur.js) : node outils/tests-defi.js */
'use strict';
const L = require('../logic.js');
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'golf', 'defi-moteur.js'), 'utf8');
const D = new Function(src + '\nreturn DefiMoteur;')();
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const course = { name: 'Essai', holes: Array.from({ length: 18 }, (_, i) => ({ par: 4, si: i + 1 })), tees: [{ name: 'Bleu', rating: 72, slope: 113 }] };
// Une carte : mes scores (Toi), trous 1 à n ; « doubles » trous à 6 (double boguey), les autres à 4
const carte = (id, t, n, doubles, o = {}) => {
  const scores = {}; for (let h = 1; h <= n; h++) scores[h] = [h <= doubles ? 6 : 4, 4];
  return { id, createdAt: t, finishedAt: t + 1, status: 'terminée', course, firstHole: 1, lastHole: n,
    players: (o.noms || ['Toi', 'Marc']).map(name => ({ name, strokes: 0, index: 0, tee: 'Bleu' })), scores };
};
// Référence : 6 doubles sur 18
const ref = carte('r', 1000, 18, 6);
egal('ronde de référence', D.ronde(L, ref, 'toi'), { trous: 18, doubles: 6, complete: true });
egal('cibles : 5 sur 18, 2 sur 9', [D.cible({ trous: 18, doubles: 6 }, 18), D.cible({ trous: 18, doubles: 6 }, 9)], [5, 2]);
egal('cible non entière : 4 sur 18 → 1 au plus sur 9', D.cible({ trous: 18, doubles: 4 }, 9), 1);
const d = D.figer(L, ref, 'Toi', 2000);
egal('défi figé', [d.ref, d.trous, d.doubles, d.cible18, d.cible9, d.etat], ['r', 18, 6, 5, 2, 'ouvert']);
egal('pas de défi sous 20 %', D.figer(L, carte('x', 1000, 18, 3), 'Toi', 2000), null);
egal('pas de défi sur une ronde incomplète', D.figer(L, { ...carte('x', 1000, 18, 6), lastHole: 18, scores: { 1: [6, 4], 2: [6, 4] } }, 'Toi', 2000), null);
// Exemple de ChatGPT : 3 doubles sur 9 ailleurs → égalé
let j = D.juger(L, d, [ref, carte('a', 3000, 9, 3)], 'Toi');
egal('3 sur 9 : égalé', [j.defi.etat, j.defi.verdict, j.defi.juge, j.change], ['juge', 'egal', 'a', true]);
egal('2 sur 9 : réussi', D.juger(L, d, [ref, carte('a', 3000, 9, 2)], 'Toi').defi.verdict, 'reussi');
egal('6 sur 18 de nouveau : égalé', D.juger(L, d, [ref, carte('a', 3000, 18, 6)], 'Toi').defi.verdict, 'egal');
egal('7 sur 18 : raté', D.juger(L, d, [ref, carte('a', 3000, 18, 7)], 'Toi').defi.verdict, 'rate');
// L'ancienne carte corrigée ne change pas la référence
const refCorrigee = carte('r', 1000, 18, 1);
egal('référence figée malgré la correction', D.juger(L, d, [refCorrigee, carte('a', 3000, 9, 3)], 'Toi').defi.verdict, 'egal');
// La carte de jugement corrigée : 3 sur 9 devient 2 sur 9 → « Égalé » devient « Réussi », marqué corrigé
const jugeA = D.juger(L, d, [ref, carte('a', 3000, 9, 3)], 'Toi').defi;
j = D.juger(L, jugeA, [ref, carte('a', 3000, 9, 2)], 'Toi');
egal('rejugé après correction', [j.defi.verdict, j.corrige, !!j.defi.corrigeLe], ['reussi', true, true]);
egal('rien ne change si rien n’a changé', D.juger(L, j.defi, [ref, carte('a', 3000, 9, 2)], 'Toi').change, false);
// Carte de jugement devenue incomplète : suspendu
const inc = carte('a', 3000, 9, 2); delete inc.scores[9];
egal('carte incomplète : suspendu', D.juger(L, jugeA, [ref, inc], 'Toi').defi.etat, 'suspendu');
// Une ronde partielle, puis une complète : c'est la complète qui juge
const partielle = carte('p', 2500, 9, 0); delete partielle.scores[5];
egal('la ronde incomplète ne juge pas', D.juger(L, d, [ref, partielle, carte('a', 3000, 9, 1)], 'Toi').defi.juge, 'a');
// Une ronde jouée AVANT la présentation du défi ne juge pas
egal('ronde d’avant le défi ignorée', D.juger(L, d, [ref, carte('v', 1500, 9, 0)], 'Toi').defi.etat, 'ouvert');
// Noms : seulement une correspondance unique
egal('nom en double : la ronde ne compte pas', (() => { const r = D.juger(L, d, [ref, carte('a', 3000, 9, 0, { noms: ['Toi', 'toi '] })], 'Toi'); return [r.defi.etat, r.pasCompte]; })(), ['ouvert', 1]);
egal('nom absent : la ronde ne compte pas', D.juger(L, d, [ref, carte('a', 3000, 9, 0, { noms: ['Julie', 'Marc'] })], 'Toi').defi.etat, 'ouvert');
egal('majuscules et espaces : reconnu', D.juger(L, d, [ref, carte('a', 3000, 9, 1, { noms: ['  TOI', 'Marc'] })], 'toi').defi.verdict, 'reussi');
// Abandonné ou fermé : plus jugé
egal('abandonné : rien ne change', D.juger(L, { ...d, etat: 'abandonne' }, [ref, carte('a', 3000, 9, 0)], 'Toi').change, false);
console.log(ko ? `${ko} échec(s), ${ok} réussis.` : `${ok} tests réussis.`);
process.exit(ko ? 1 : 0);
