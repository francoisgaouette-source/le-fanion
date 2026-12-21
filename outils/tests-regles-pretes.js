#!/usr/bin/env node
/* Les réponses prêtes de Samuel (src/golf/regles-pretes.js) : node outils/tests-regles-pretes.js */
'use strict';
const fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'golf', 'regles-pretes.js'), 'utf8');
const Store = { uid: 'u-a' }, disque = {}, ls = { get: (k, d) => k in disque ? JSON.parse(disque[k]) : d, set: (k, v) => { disque[k] = JSON.stringify(v); } };
const { REPONSES_PRETES: R, reponsePrete, memoireRegle, retenirRegle } = new Function('ls', 'Store', code + '\nreturn { REPONSES_PRETES, reponsePrete, memoireRegle, retenirRegle };')(ls, Store);
let ok = 0, ko = 0; const egal = (nom, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`); } };
egal('25 réponses, identifiants uniques', [R.length, new Set(R.map(x => x.id)).size], [25, 25]);
R.forEach(x => { egal(`${x.id} : sa question la retrouve`, (reponsePrete(x.q) || {}).id, x.id); egal(`${x.id} : finit par la règle`, /\nRègles? [\dE]/.test(x.r) && /Règle[^\n]*$/.test(x.r), true); egal(`${x.id} : moins de 900 caractères`, x.r.length < 900, true); });
const cas = [
  ['ma balle est tombée dans le lac au 7', 'eau-jaune'], ['Ma balle est dans le ruisseau, piquets jaunes', 'eau-jaune'], ['balle dans la zone rouge à gauche', 'eau-rouge'],
  ['je trouve pas ma balle dans le bois', 'perdue'], ['ma balle est sortie, piquets blancs', 'hors-limites'], ['je joue une balle provisoire comment', 'provisoire'],
  ['ma balle est dans un buisson, je peux pas la jouer', 'injouable'], ['je peux toucher le sable avec mon bâton dans la fosse ?', 'sable'],
  ['ma balle est dans une flaque sur l’allée, je peux la déplacer ?', 'flaque'], ['ma balle est sur le chemin de voiturette', 'chemin'], ['il y a un râteau collé sur ma balle', 'amovible'],
  ['je peux enlever les feuilles autour de ma balle ?', 'detritus'], ['un chien a pris ma balle', 'bouge-autre'], ['je peux laisser le drapeau quand je putt ?', 'drapeau'],
  ['j’ai joué la balle d’un autre joueur', 'mauvaise-balle'], ['j’ai 15 bâtons dans mon sac', 'quatorze'], ['ma balle est enfoncée dans l’allée', 'enfoncee'], ['ma balle est dans un divot', 'divot'],
  ['j’ai frappé la balle deux fois en sortant du sable', 'double'], ['je peux casser une branche qui me gêne ?', 'ameliorer'], ['ma balle est sur le vert du 3, je joue le 4', 'mauvais-vert'],
  // Rien de sûr : Samuel cherche
  ['quelle est la règle pour les cellulaires', null], ['bonjour', null],
  ['ma balle est dans une flaque dans la fosse de sable, au bord du ruisseau et mon partenaire dit que je dois prendre une pénalité mais moi je pense que non, qui a raison exactement ?', null]
];
cas.forEach(([q, id]) => egal(`« ${q} »`, (reponsePrete(q) || {}).id || null, id));
// La mémoire de l'appareil
egal('rien en mémoire au départ', memoireRegle('Les cellulaires ?'), null); retenirRegle('Les cellulaires ?', 'Permis. Règle 4.3'); egal('la même question, écrite autrement : en mémoire', (memoireRegle('  les CELLULAIRES ? ') || {}).r, 'Permis. Règle 4.3');
egal('un autre compte sur l’appareil ne la voit pas', (Store.uid = 'u-b', memoireRegle('Les cellulaires ?')), null); egal('sans compte : rien de gardé', (Store.uid = null, retenirRegle('x ?', 'y'), memoireRegle('x ?')), null); Store.uid = 'u-a';
  for (let i = 0; i < 59; i++) retenirRegle('question ' + i, 'r'); egal('60 réponses : toutes gardées', [Object.keys(JSON.parse(disque['fanion.regles.memoire.u-a'])).length, !!memoireRegle('Les cellulaires ?')], [60, true]);
  retenirRegle('question 61', 'r'); egal('la 61e : la plus vieille part', [Object.keys(JSON.parse(disque['fanion.regles.memoire.u-a'])).length, memoireRegle('Les cellulaires ?'), !!memoireRegle('question 61')], [60, null, true]);
  const d = JSON.parse(disque['fanion.regles.memoire.u-a']); d['question 0'].ed = '2019'; disque['fanion.regles.memoire.u-a'] = JSON.stringify(d); egal('réponse d’une ancienne édition des Règles : ignorée', memoireRegle('question 0'), null);
if (ko) { console.error(`${ko} test(s) en échec, ${ok} réussis.`); process.exit(1); }
console.log(`${ok} tests réussis.`);
