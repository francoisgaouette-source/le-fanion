#!/usr/bin/env node
/* Tests des extras du Fanion (Snake et Junk), calculés dans logic.js : node outils/tests-extras.js */
'use strict';
const L = require('../logic.js');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };

// Une partie de 4 joueurs sur 18 trous, toutes les normales à 4 sauf le 3 (normale 3)
const course = { name: 'Essai', holes: Array.from({ length: 18 }, (_, i) => ({ par: i === 2 ? 3 : 4, si: i + 1 })), tees: [{ name: 'Bleu', rating: 72, slope: 113 }] };
const partie = extras => ({ course, players: ['Marc', 'Julie', 'Toi', 'Simon'].map(name => ({ name, strokes: 0, index: 0, tee: 'Bleu' })), scores: {}, events: {}, extras, firstHole: 1, lastHole: 18 });
const jouer = (g, actions) => L.apply(g, actions).game || L.apply(g, actions);

// Snake : personne n'a encore le serpent
let g = partie({ snake: 2, junk: 0 });
egal('snake vide', L.snakeState(g).holder, null);
egal('snake vide : pas d’argent', L.extrasGains(g).map(x => x.total), [0, 0, 0, 0]);
// Julie fait 3 roulés au 3 : elle prend le serpent
g = jouer(g, [{ type: 'extra', hole: 3, player: 1, putts: 3 }, { type: 'extra', hole: 3, player: 0, putts: 2 }]);
egal('Julie prend le serpent', L.snakeState(g).holder, 1);
egal('Julie paie 2 $ à chacun', L.extrasGains(g).map(x => x.snake), [2, -6, 2, 2]);
// Au 8, Simon fait 3 roulés et Toi 4 : celui qui en a fait le plus le prend
g = jouer(g, [{ type: 'extra', hole: 8, player: 3, putts: 3 }, { type: 'extra', hole: 8, player: 2, putts: 4 }]);
egal('4 roulés battent 3', L.snakeState(g).holder, 2);
egal('le serpent a changé de main deux fois', L.snakeState(g).passes, 2);
// Égalité sur un trou : le premier sur la carte
g = jouer(g, [{ type: 'extra', hole: 12, player: 1, putts: 3 }, { type: 'extra', hole: 12, player: 3, putts: 3 }]);
egal('égalité : le premier sur la carte', L.snakeState(g).holder, 1);

// Junk : oiselet au brut compté tout seul, exploits cochés, greenie seulement sur une normale 3
g = partie({ snake: 0, junk: 1 });
g = jouer(g, [{ type: 'scores', hole: 1, scores: { 0: 4, 1: 5, 2: 3, 3: 4 } }]);          // Toi : oiselet
g = jouer(g, [{ type: 'extra', hole: 2, player: 2, junk: 'sandy', on: true }, { type: 'extra', hole: 3, player: 2, junk: 'greenie', on: true },
  { type: 'extra', hole: 4, player: 2, junk: 'greenie', on: true },                                  // pas une normale 3 : ne compte pas
  { type: 'extra', hole: 5, player: 0, junk: 'chippy', on: true }, { type: 'extra', hole: 6, player: 1, junk: 'poley', on: true }, { type: 'extra', hole: 7, player: 3, junk: 'barkie', on: true }]);
egal('junk : les comptes', L.junkCounts(g).map(x => x.total), [1, 1, 3, 1]);
// Toi : 3 exploits × 3 joueurs = 9 $, moins 3 $ payés = +6 ; chacun des autres : 3 − 5 = −2
egal('junk : l’argent', L.extrasGains(g).map(x => x.junk), [-2, -2, 6, -2]);
egal('junk : la somme fait zéro', L.extrasGains(g).reduce((t, x) => t + x.total, 0), 0);
// Décocher un exploit
g = jouer(g, [{ type: 'extra', hole: 2, player: 2, junk: 'sandy', on: false }]);
egal('junk : décocher', L.junkCounts(g)[2].total, 2);

// Bingo Bango Bongo : 3 points par trou, chaque point d'écart entre deux joueurs vaut la mise
g = partie({ snake: 0, junk: 0, bbb: 1 });
g = jouer(g, [{ type: 'extra', hole: 1, player: 1, bbb: 'bingo' }, { type: 'extra', hole: 1, player: 2, bbb: 'bango' }, { type: 'extra', hole: 1, player: 2, bbb: 'bongo' }, { type: 'extra', hole: 2, player: 2, bbb: 'bingo' }]);
egal('bbb : les points', L.bbbPoints(g), [0, 1, 3, 0]);
// Toi : (3−0) + (3−1) + (3−0) = 8 ; Marc : (0−1) + (0−3) + 0 = −4
egal('bbb : l’argent', L.extrasGains(g).map(x => x.bbb), [-4, 0, 8, -4]);
g = jouer(g, [{ type: 'extra', hole: 2, player: 2, bbb: 'bingo' }]);
egal('bbb : redonner le point au même joueur le retire', L.bbbPoints(g), [0, 1, 2, 0]);
g = jouer(g, [{ type: 'extra', hole: 1, player: 3, bbb: 'bingo' }]);
egal('bbb : un point passe à un autre joueur', L.bbbPoints(g), [0, 0, 2, 1]);

console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`);
process.exit(ko ? 1 : 0);
