#!/usr/bin/env node
/* Tests du moteur des expériences du Laboratoire (src/golf/experiences-moteur.js) : node outils/tests-experiences.js */
'use strict';
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'golf', 'experiences-moteur.js'), 'utf8');
const M = new Function(src + '\nreturn ExpMoteur;')();
let ok = 0, ko = 0;
const vrai = (nom, x, d) => { if (x) ok++; else { ko++; console.error('ÉCHEC ' + nom + (d === undefined ? '' : ' : ' + JSON.stringify(d))); } };
const F = M.FANION, s = (cible, index, graine = 1, n = 100) => M.simuler(F, { cible, index, graine, n });
vrai('reproductible', JSON.stringify(s('fanion', 12)) === JSON.stringify(s('fanion', 12)));
vrai('une autre graine change le nuage', JSON.stringify(s('fanion', 12).points) !== JSON.stringify(s('fanion', 12, 2).points));
{ const f = s('fanion', 12), c = s('centre', 12); vrai('mêmes tirages pour les deux choix', f.points.every((p, i) => Math.abs(p.x - c.points[i].x - 10) < 1e-9 && Math.abs(p.y - c.points[i].y) < 1e-9)); }
for (const i of [0, 8, 18, 36]) for (const k of ['fanion', 'centre']) { const r = s(k, i), t = {}; r.points.forEach(p => { t[p.zone] = (t[p.zone] || 0) + 1; });
  vrai(`100 balles, index ${i}, ${k}`, Object.values(r.comptes).reduce((a, b) => a + b) === 100);
  vrai(`totaux tirés des points, index ${i}, ${k}`, Object.keys(r.comptes).every(z => r.comptes[z] === (t[z] || 0)) && r.points.every(p => p.zone === M.classer(F, p))); }
let touche = false; for (let x = -60; x < 60; x += .25) for (let y = -60; y < 60; y += .25) { const n = F.zones.filter(z => ((x - z.x) / z.rx) ** 2 + ((y - z.y) / z.ry) ** 2 <= 1).length; if (n > 1) touche = true; }
vrai('le vert et la fosse ne se chevauchent pas', !touche);
vrai('le fanion est sur le vert', M.classer(F, F.cibles.fanion) === 'vert');
vrai('la fosse est devant le fanion', M.classer(F, { x: 10, y: -17 }) === 'fosse');
vrai('le même bâton : moins d’une verge d’écart', Math.abs(Math.hypot(10, 145) - 145) < 1);
vrai('de 8 à 18, le nuage grossit d’au moins 30 %', M.ecart(18, 145) / M.ecart(8, 145) > 1.3, M.ecart(18, 145) / M.ecart(8, 145));
vrai('index négatif ou trop grand : bornés', M.ecart(-3, 145) === M.ecart(0, 145) && M.ecart(54, 145) === M.ecart(36, 145));
const moy = s('centre', 5, 7, 20000), d = moy.points.reduce((a, p) => a + Math.hypot(p.x, p.y), 0) / 20000;
vrai('la distance moyenne retrouve la source (71 pieds à 162,5 verges)', Math.abs(d * 3 * 162.5 / 145 - 71) < 1.5, d);
// Contrôle contre le taux de verts publié (34 % et 19 %, à 150-175 verges) : à 7 points près
for (const [i, v] of [[5, 34], [15, 19]]) { const p = s('centre', i, 7, 20000).comptes.vert / 200; vrai(`verts touchés, index ${i}`, Math.abs(p - v) < 7, p); }
const ph = (fv, ff, cv, cf) => M.phraseFanion({ vert: fv, fosse: ff }, { vert: cv, fosse: cf });
vrai('phrase : se valent', /se valent/.test(ph(20, 5, 22, 3)));
vrai('phrase : le centre gagne', /^Vise le centre : 9 balles de plus sur le vert, et 6 de moins/.test(ph(20, 9, 29, 3)));
vrai('phrase : le fanion gagne', /^Cette fois, le fanion te donne 8/.test(ph(30, 5, 22, 5)));
vrai('phrase : la fosse seulement', /en sauve 7 de la fosse/.test(ph(20, 9, 22, 2)));
console.log([0, 8, 15, 18, 30].map(i => `index ${i} : fanion ${JSON.stringify(s('fanion', i).comptes)} centre ${JSON.stringify(s('centre', i).comptes)}`).join('\n'));
console.log(ko ? `${ko} test(s) en échec, ${ok} réussis` : `${ok} tests réussis`); process.exit(ko ? 1 : 0);
