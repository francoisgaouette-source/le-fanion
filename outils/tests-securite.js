#!/usr/bin/env node
/* Tests de sécurité du code client et du serveur (dossier 831d570a, 23 décembre 2026) : node outils/tests-securite.js
   - esc() et imageSure() (src/commun/entete.js) : une photo piégée ne produit aucun attribut onerror ;
   - chaque photo affichée passe par esc(imageSure(…)) ;
   - le filtre d'adresses du serveur (urlPropre, worker.js) refuse les adresses piégées. */
'use strict';
const fs = require('fs'), path = require('path');
const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const vrai = (nom, v) => egal(nom, !!v, true);

// ---- esc et imageSure, tirés tels quels de src/commun/entete.js
const entete = lire('src/commun/entete.js');
const ligneEsc = entete.match(/^\s*const esc = .*$/m), blocImage = entete.match(/^\s*const imageSure = [\s\S]*?\? s : ''; };$/m);
vrai('esc est dans entete.js', ligneEsc); vrai('imageSure est dans entete.js', blocImage);
const { esc, imageSure } = new Function(ligneEsc[0] + '\n' + blocImage[0] + '\nreturn { esc, imageSure };')();

const piege = 'https://x.test/a.jpg" onerror="alert(1)';
const pieges = [piege, 'https://x.test/a.jpg"onerror="alert(1)"', "https://x.test/a.jpg'onerror='alert(1)'", 'https://x.test/<script>.jpg',
  'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'http://x.test/a.jpg', ' data:text/html;base64,PHNjcmlwdD4=', 'data:image/svg+xml,<svg onload=alert(1)>',
  'data:image/png;base64,AAA" onerror="alert(1)', '//x.test/a.jpg', 'https://x.test/a b.jpg', 'https://x.test/a`b.jpg', 'https://x.test/a\\b.jpg'];
// La fiche du terrain (src/golf/terrains.js), comme l'app la bâtit
const fiche = c => { const photo = imageSure(c.photo); return `${photo ? `<img class="terr-photo" src="${esc(photo)}" alt="${esc(c.name)}">` : ''}`; };
// Les attributs d'une balise, lus comme le navigateur : nom=valeur, la valeur entre guillemets restant une seule valeur
const attributs = html => [...html.matchAll(/\s([a-z-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi)].map(m => m[1].toLowerCase());
for (const p of pieges) {
  egal('refusée : ' + p, imageSure(p), '');
  const html = fiche({ photo: p, name: 'Club "piégé" <b>' });
  vrai('aucun onerror : ' + p, !/onerror|onload/i.test(attributs(html).join(' ')));
}
egal('la photo piégée ne donne pas d’image du tout', fiche({ photo: piege, name: 'X' }), '');
// Même si une adresse passait, esc() garde tout dans l'attribut src
const html = `<img src="${esc(piege)}">`;
egal('esc : un seul attribut', attributs(html), ['src']);
vrai('esc : les guillemets sont échappés', html.includes('&quot;'));
// Les bonnes adresses passent
const bonnes = ['https://static.wixstatic.com/media/abc.jpg', 'https://x.test/a.jpg?w=600&h=400', 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==',
  'data:image/png;base64,iVBORw0KGgo=', 'data:image/webp;base64,UklGRg=='];
for (const b of bonnes) egal('acceptée : ' + b.slice(0, 50), imageSure(b), b);
egal('la fiche montre une vraie photo', fiche({ photo: bonnes[1], name: 'Le Versant' }), '<img class="terr-photo" src="https://x.test/a.jpg?w=600&amp;h=400" alt="Le Versant">');
egal('rien sans photo', [fiche({}), imageSure(null), imageSure(undefined), imageSure('')], ['', '', '', '']);

// ---- Chaque photo affichée passe par esc(imageSure(…))
const photos = { 'src/golf/terrains.js': 'terr-photo', 'src/golf/souvenirs.js': 'sv-photo', 'src/golf/profil.js': 'pf-carte-img', 'src/golf/elan-auto.js': 'ea-images' };
for (const [f, repere] of Object.entries(photos)) {
  const src = lire(f);
  vrai(f + ' : ' + repere + ' est là', src.includes(repere));
  const imgs = [...src.matchAll(/<img [^>]*src="\$\{([^}]*\}?)\}"/g)].map(m => m[1]);
  vrai(f + ' : au moins une image', imgs.length);
  // Seule exception : l'aperçu des photos choisies sur le téléphone (terrains.js, URL.createObjectURL : une adresse blob: du navigateur)
  for (const x of imgs) if (!(f === 'src/golf/terrains.js' && x === 'u')) vrai(f + ' : src="${' + x + '}" passe par esc(imageSure(…))', /^esc\((imageSure\([^)]*\)|photo)\)$/.test(x));
  if (f === 'src/golf/terrains.js') vrai('terrains.js : l’aperçu u vient de URL.createObjectURL', /map\(f => URL\.createObjectURL\(f\)\)[^\n]*src="\$\{u\}"/.test(src));
}
vrai('terrains.js : photo = imageSure(c.photo)', /const photo = imageSure\(c\.photo\)/.test(lire('src/golf/terrains.js')));

// ---- Le filtre d'adresses du serveur (worker.js)
const worker = lire('worker.js');
const ligneUrl = worker.match(/^const urlPropre = .*$/m);
vrai('urlPropre est dans worker.js', ligneUrl);
const urlPropre = new Function(ligneUrl[0] + '\nreturn urlPropre;')();
for (const p of [piege, 'https://x.test/a.jpg"onerror="alert(1)"', "https://x.test/a'b", 'https://x.test/<b>', 'https://x.test/a>b', 'https://x.test/a b',
  'https://x.test/a\tb', 'https://x.test/a\nb', 'javascript:alert(1)', 'ftp://x.test/a', 'https://x.test/' + 'a'.repeat(600), 42, null])
  egal('serveur : refusée ' + JSON.stringify(p).slice(0, 50), [urlPropre(p, null), urlPropre(p, '')], [null, '']);
for (const b of ['https://www.golfquebec.org/carte.pdf', 'http://club.test/photo.jpg?x=1&y=2', 'https://static.wixstatic.com/media/a~mv2.jpg/v1/fill/w_600,h_400/a.jpg'])
  egal('serveur : acceptée ' + b.slice(0, 40), urlPropre(b, null), b);
egal('les trois filtres http() du serveur passent par urlPropre', (worker.match(/const http = u => urlPropre\(u, (null|'')\);/g) || []).length, 3);
egal('plus aucun ancien filtre http()', (worker.match(/const http = u => \(typeof u/g) || []).length, 0);

// ---- L'ancien propriétaire, app restée ouverte : ses cellulaires chargés partent (golf/module.js, relireDroits)
const morceauDroits = lire('src/golf/module.js').replace(/\r/g, '').match(/  async function relireDroits\(\) \{[\s\S]*?\n  \}\n/);
vrai('relireDroits est dans module.js', morceauDroits);
const droits = async (o = {}) => {
  const S = { groups: [{ id: 'g1', owner: o.avant || 'moi' }], players: [{ id: 'moi', phone: '1' }, { id: 'p2', phone: '2', phoneHint: '22' }], bank: [{ id: 'p3', phone: '3' }], retiredPl: [{ id: 'p4', phone: '4' }] }; let rendus = 0;
  const Store = { gid: 'g1', mode: 'cloud', arrets: {}, listGroups: async () => { if (o.change) Store.gid = 'g2'; return o.groupes || [{ id: 'g1', owner: o.owner || 'moi' }]; }, listPlayers: async () => { throw new Error('coupé'); }, listBank: async () => { throw new Error('coupé'); } };
  const page = { pathname: '/', href: '' }, ownerId = () => S.groups[0].owner, copies = new Set(['fanion.snap.g1.u1', 'fanion.snap.g2.u1']); Store.uid = 'u1';
  await new Function('SPORT', 'Store', 'S', 'navigator', 'ownerId', 'isOrganizer', 'meId', 'closeSheet', 'render', 'localStorage', 'location', morceauDroits[0] + '\nreturn relireDroits();')({ cellulairesOrganisateurs: !o.raquette }, Store, S, { onLine: !o.coupe }, ownerId, id => id === ownerId(), () => 'moi', () => {}, () => { rendus++; }, { removeItem: k => copies.delete(k) }, page);
  return { tel: [...S.players, ...S.bank, ...S.retiredPl].filter(p => p.phone).map(p => p.id), arrets: !!Store.arrets, rendus: rendus > 0, copies: [...copies], neuf: page.href === '/' && Store.sorti === true };
};
// ---- Les anciens joueurs : « Remettre » et ✕ (commun/liaisons.js) disent seulement ce que la base a confirmé
const boutonsAnciens = lire('src/commun/liaisons.js').replace(/\r/g, '').match(/      const relireAnciens = [\s\S]*?(?=      v\.querySelectorAll\('\[data-phone\]'\))/);
vrai('les boutons des anciens joueurs sont dans liaisons.js', boutonsAnciens);
const anciens = async (geste, o = {}) => {
  const b = { dataset: { remettre: '0', oublier: '0' }, disabled: false }, S = { players: [], bank: [], retiredPl: [{ id: 'a', name: 'Alain', phone: '5145550111' }, { id: 'b', name: 'Béa', phone: '' }] }, dit = [], invite = [], appels = [], feuille = { go: {}, non: {}, fermee: false };
  const panne = o.erreur && new Error(o.erreur), Store = { listPlayers: async () => o.actif ? [{ id: 'ancien-a' }] : [], listBank: async () => [], retiredPlayers: async () => o.actif ? [{ id: 'b', name: 'Béa' }] : S.retiredPl,
    remettreAncien: async x => { appels.push(x.id); if (panne) throw panne; return { id: o.pris || 'ancien-' + x.id, deja: !!(o.deja || o.pris) }; }, oublierAncien: async x => { appels.push(x.id); if (panne) throw panne; } };
  new Function('v', 'S', 'Store', 'roomLeft', 'toast', 'SG', 'planOf', 'render', 'inviteText', 'SPORT', 'NUMERO_PRIS', 'openSheet', 'closeSheet', 'esc', boutonsAnciens[0])({ querySelectorAll: q => q.includes(geste) ? [b] : [] }, S, Store, () => 5, t => dit.push(t), () => true, () => ({ max: 32 }), () => {}, (n, t, id) => invite.push(id), { cellulairesOrganisateurs: !o.echange }, 'NUMERO PRIS', (h, f) => { feuille.h = h; f({ querySelector: k => k === '#ancienGo' ? feuille.go : feuille.non }); }, () => { feuille.fermee = true; }, String);
  await b.onclick(); if (o.demande) { const avant = appels.length; if (o.demande === 'oui') await feuille.go.onclick(); else feuille.non.onclick(); return { titre: feuille.h.match(/<h3>(.*?)<\/h3>/)[1], avant, fermee: feuille.fermee, dit, appels, restent: S.retiredPl.map(x => x.id) }; }
  return { dit, invite, appels, restent: S.retiredPl.map(x => x.id), actifs: S.players.length };
};
const TOUS = ['moi', 'p2', 'p3', 'p4'];
(async () => {
egal('remettre : confirmé, puis l’invitation', await anciens('remettre', { actif: true }), { dit: ['Alain est de retour dans tes joueurs.'], invite: ['ancien-a'], appels: ['a'], restent: ['b'], actifs: 1 });
egal('déjà remis : pas de deuxième invitation', await anciens('remettre', { actif: true, deja: true }), { dit: ['Alain est déjà dans tes joueurs.'], invite: [], appels: ['a'], restent: ['b'], actifs: 1 });
egal('le numéro est à quelqu’un d’autre : on le dit, l’ancien reste, pas d’invitation', await anciens('remettre', { pris: 'p2' }), { dit: ['NUMERO PRIS'], invite: [], appels: ['a'], restent: ['a', 'b'], actifs: 0 });
egal('réponse perdue : on relit et on demande de vérifier', await anciens('remettre', { actif: true, erreur: 'Failed to fetch' }), { dit: ['Pas de réponse. Vérifie si Alain est déjà dans tes joueurs avant de réessayer.'], invite: [], appels: ['a'], restent: ['b'], actifs: 1 });
egal('refus : rien n’est annoncé', await anciens('remettre', { erreur: 'refus' }), { dit: ['Impossible : refus'], invite: [], appels: ['a'], restent: ['a', 'b'], actifs: 0 });
const Q = 'Enlever Alain de la liste des joueurs retirés ?';
egal('✕ : rien ne part avant la réponse ; Annuler garde A', await anciens('oublier', { demande: 'non' }), { titre: Q, avant: 0, fermee: true, dit: [], appels: [], restent: ['a', 'b'] });
egal('✕ puis Enlever : seulement A, une fois', await anciens('oublier', { demande: 'oui' }), { titre: Q, avant: 0, fermee: true, dit: ['Alain est enlevé de la banque.'], appels: ['a'], restent: ['b'] });
egal('L’Échange : ✕ comme avant', await anciens('oublier', { echange: true }), { dit: ['Alain est enlevé de la banque.'], invite: [], appels: ['a'], restent: ['b'], actifs: 0 });
egal('enlever raté : A reste et l’erreur est dite', await anciens('oublier', { demande: 'oui', erreur: 'coupé' }), { titre: Q, avant: 0, fermee: true, dit: ['Impossible : coupé'], appels: ['a'], restent: ['a', 'b'] });
egal('propriétaire inchangé : rien ne bouge', await droits(), { tel: TOUS, arrets: true, rendus: false, copies: ['fanion.snap.g1.u1', 'fanion.snap.g2.u1'], neuf: false });
egal('groupe transféré : seulement mon numéro, même si la relecture échoue', await droits({ owner: 'denis' }), { tel: ['moi'], arrets: false, rendus: true, copies: ['fanion.snap.g2.u1'], neuf: true });
const gagne = await droits({ avant: 'denis' }); egal('je deviens propriétaire : pas de page neuve', [gagne.neuf, gagne.rendus, gagne.tel], [false, true, TOUS]);
egal('lecture des groupes impossible : rien ne bouge', (await droits({ groupes: [] })).tel, TOUS);
egal('hors ligne : rien ne bouge', (await droits({ owner: 'denis', coupe: true })).tel, TOUS);
egal('L’Échange : inchangé', (await droits({ owner: 'denis', raquette: true })).tel, TOUS);
egal('groupe changé pendant la lecture : rien ne bouge', (await droits({ owner: 'denis', change: true })).tel, TOUS);

console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : ''}.`);
process.exit(ko ? 1 : 0);
})();
