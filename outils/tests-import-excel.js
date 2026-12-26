#!/usr/bin/env node
/* Import de joueurs (src/commun/banque.js) : le premier onglet visible, et jamais un autre numéro que celui du fichier.
   Personnes et numéros inventés, aucun réseau : node outils/tests-import-excel.js [xlsx.full.min.js 0.18.5, la version de l'app]
   Sans la bibliothèque, seuls les fichiers CSV sont essayés. */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/commun/banque.js'), 'utf8').replace(/\r/g, '');
const X = process.argv[2] ? require(path.resolve(process.argv[2])) : null;
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
// Le vrai code de l'import, jusqu'à la liste montrée à l'écran
const bloc = src.slice(src.indexOf('  function loadXLSX'), src.indexOf('  // Le Fanion : ajouter un joueur'));
async function importer(nom, contenu, SG = true) {
  let html = ''; const avis = [], norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const faux = { querySelectorAll: () => [], querySelector: () => ({}), set innerHTML(h) { html = h; } };
  const env = { window: { XLSX: X }, L: { norm }, S: { players: [], bank: [] }, SG: () => SG, BANQUE_MAX: 200, roomLeft: () => 99, planOf: () => ({ name: '', max: 99 }), esc: x => x, fmtPhone: x => x, closeSheet() { }, toast: t => avis.push(t), openSheet: (h, f) => f(faux) };
  await new Function(...Object.keys(env), bloc + '\nreturn importPlayersFile;')(...Object.values(env))({ name: nom, text: async () => contenu, arrayBuffer: async () => contenu }, true);
  return [...html.matchAll(/<b>([^<]*)<\/b><small>([^<]*)<\/small>/g)].map(m => { const n = m[2].split(' · ')[0]; return [m[1], /^\d{10}$/.test(n) ? n : null]; });
}
const feuille = (lignes, format) => { const f = X.utils.aoa_to_sheet(lignes); if (format) for (const a of Object.keys(f)) if (f[a] && f[a].t === 'n') f[a].z = format; return f; };
// onglets : [nom, feuille, état] ; état 0 visible, 1 caché, 2 très caché
const classeur = (onglets, type = 'xlsx') => { const wb = X.utils.book_new(); onglets.forEach(([n, f]) => X.utils.book_append_sheet(wb, f, n)); wb.Workbook = { Sheets: onglets.map(([n, , e]) => ({ name: n, Hidden: e || 0 })) }; const u = X.write(wb, { type: 'buffer', bookType: type }); return u.buffer.slice(u.byteOffset, u.byteOffset + u.length); };
(async () => {
  const T = ['Nom', 'Cellulaire'];
  egal('CSV ordinaire', await importer('l.csv', 'Nom,Cellulaire\nAlice Test,514-555-0101\nBenoît Essai,1 514 555 0102'), [['Alice Test', '5145550101'], ['Benoît Essai', '5145550102']]);
  // Un CSV fait d'une colonne en notation scientifique a perdu les derniers chiffres : jamais un numéro complet
  for (const n of ['5.15E+09', '5.145550E+09', '5.1455501E+09', '5.14555011E+09', '5,14555011E+09', '5.1455501e9', '1.51455501E+10', '1.514555010E+10', '1.5145550E+10'])
    for (const sep of [';']) egal(`CSV, « ${n} » : pas de numéro`, await importer('l.csv', `Nom${sep}Cellulaire\nAlice Test${sep}${n}`), [['Alice Test', null]]);
  egal('CSV, notation scientifique complète', await importer('l.csv', 'Nom;Cellulaire\nAlice Test;5.145550101E+09\nBenoît Essai;5,145550102E+09\nCarole Bidon;1.5145550103E+10'), [['Alice Test', '5145550101'], ['Benoît Essai', '5145550102'], ['Carole Bidon', '5145550103']]);
  egal('CSV sans titres, numéro abîmé en premier : le nom reste le nom', await importer('l.csv', '5.15E+09;Alice Test\n5.15E+09;Benoît Essai'), [['Alice Test', null], ['Benoît Essai', null]]);
  egal('L’Échange : numéro abîmé signalé, pas ajouté tout seul', await importer('l.csv', 'Nom;Cellulaire\nAlice Test;5.1455501E+09', false), [['Alice Test', null]]);
  if (X) {
    const bon = feuille([T, ['Alice Test', 5145550101], ['Benoît Essai', '514 555-0102']]), vieux = feuille([T, ['Vieux Brouillon', 5145550199]]), attendu = [['Alice Test', '5145550101'], ['Benoît Essai', '5145550102']];
    for (const type of ['xlsx', 'xls']) {
      egal(`${type}, un seul onglet`, await importer('l.' + type, classeur([['Liste', bon]], type)), attendu);
      egal(`${type}, premier onglet caché`, await importer('l.' + type, classeur([['Vieux', vieux, 1], ['Liste', bon]], type)), attendu);
      egal(`${type}, premier onglet très caché, puis caché`, await importer('l.' + type, classeur([['V1', vieux, 2], ['V2', vieux, 1], ['Liste', bon]], type)), attendu);
      egal(`${type}, deuxième onglet caché : le premier reste`, await importer('l.' + type, classeur([['Liste', bon], ['Vieux', vieux, 1]], type)), attendu);
      for (const z of ['0.00E+00', '0.0000000E+00', '0.00000000E+00', '(###) ###-####', '#,##0', '0.00']) egal(`${type}, format « ${z} » : le vrai numéro`, await importer('l.' + type, classeur([['Liste', feuille([T, ['Alice Test', 5145550101], ['Benoît Essai', 15145550102]], z)]], type)), attendu);
    }
    egal('xlsx sans titres, numéro en premier, notation scientifique', await importer('l.xlsx', classeur([['L', feuille([[5145550101, 'Alice Test'], [5145550102, 'Benoît Essai']], '0.00E+00')]])), attendu);
    egal('xlsx, prénom et nom séparés, case vide', await importer('l.xlsx', classeur([['L', feuille([['Prénom', 'Nom', 'Cell'], ['Alice', 'Test', 5145550101], ['Carole', 'Bidon', null]])]])), [['Alice Test', '5145550101'], ['Carole Bidon', null]]);
  }
  console.log(`${ok} tests réussis${X ? '' : ' (CSV seulement, sans la bibliothèque Excel)'}${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
