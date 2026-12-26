#!/usr/bin/env node
/* Essais de la carte de pointage au menu et du menu allégé (dossier f57aba7e, 24 décembre 2026).
   Faux objets, aucune base : node outils/tests-menu.js */
'use strict';
const fs = require('fs'), path = require('path');
const lire = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const vrai = (nom, x) => egal(nom, !!x, true);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const H = 3600e3, T = Date.now();
const partie = (id, o = {}) => ({ id, groupId: 'g1', status: 'en cours', createdAt: T - 2 * H, updatedAt: T - H, course: { name: 'Club de golf ' + id }, currentHole: 7, players: [{ name: 'Luc Essai' }, { name: 'Benoît Essai' }], ...o });
function monde({ liste = [], copie = [], der = '', view = 'home', plus = false, org = true, ferme = [], regles = [], acad = [], ligue } = {}) {
  const vu = { go: [], open: [] };
  const bar = { offsetHeight: 60, apres: null, after(x) { this.apres = x; } };
  const env0 = {
    vu, bar, S: { view, historyList: liste, game: null }, Store: { gid: 'g1', mode: 'cloud', uid: 'u1', needLogin: false, partiesCopie: () => copie }, ICONES: {}, icone: k => `<svg ${k}>`, esc,
    ls: { get: (k, d) => k === 'pelland.lastGame' ? der : d }, L: { trouCourant: g => g.currentHole, norm: x => String(x).toLowerCase() }, aMoi: g => g.players.some(p => p.name === 'Luc Essai'),
    go: (v, o) => vu.go.push(v), openGame: id => vu.open.push(id), $: s => s === '#bandeCarte' ? bar.apres : { textContent: '' }, vueFermee: v => ferme.includes(v) ? 'participant' : '',
    mrTete: (t, s, b) => `<h1>${t}</h1><p>${s}</p>${b}`, chargerApprobations() {}, REGLES_CANADA: regles, ACADEMIE: acad, leconVue: x => !x.aApprouver || x.oui,
    document: { addEventListener() {}, querySelector: () => bar, createElement: () => ({ style: {}, hidden: false, innerHTML: '' }) }, matchMedia: () => ({ matches: false }),
    canOrganize: () => org, voirVitrinePlus: () => plus, voirVitrineOrg: () => false, barreOffres() {}, pageCachee: () => false, NF: x => x, MARQUE: { personnage: 'Samuel' },
    SOIREES_ESSAI: 4, setTimeout() {}, clearTimeout() {},
  };
  if (ligue !== undefined) env0.S.ligueCarte = ligue;
  const env = new Proxy(env0, { has: (o, k) => typeof k === 'string' && (k in o || !(k in globalThis)), get: (o, k) => k === Symbol.unscopables ? undefined : k in o ? o[k] : () => '', set: (o, k, v) => { o[k] = v; return true; } });
  const noms = ['mesCartes', 'carteAReprendre', 'ouvrirCarte', 'vCarte', 'bandeCarte', 'decouverteHtml', 'menuGolf', 'avecLigue', 'formatLigueHtml', 'etatLigue', 'carteLigue', 'ONGLETS_GOLF'];
  return { ...new Function('env', `with (env) {\n${lire('golf/ligue.js')}\n${lire('golf/carte.js')}\n${lire('golf/appareil.js')}\nreturn { ${noms.join(', ')} };\n}`)(env), vu, bar, S: env0.S, env: env0 };
}
const ids = l => l.map(g => g.id);

// ---- La carte à reprendre ----
let m = monde({ liste: [partie('A')] }); m.ouvrirCarte(); egal('une partie : elle s’ouvre', m.vu, { go: [], open: ['A'] });
m = monde(); m.ouvrirCarte(); egal('aucune partie : la page', m.vu, { go: ['carte'], open: [] });
m = monde({ liste: [partie('A'), partie('B')] }); m.ouvrirCarte(); egal('deux parties sans contexte : on fait choisir', m.vu, { go: ['carte'], open: [] });
m = monde({ liste: [partie('A'), partie('B')], der: 'A' }); m.ouvrirCarte(); egal('deux parties : la dernière ouverte', m.vu.open, ['A']);
m = monde({ liste: [partie('A', { status: 'terminée' }), partie('B')], der: 'A' }); m.ouvrirCarte(); egal('la dernière ouverte est terminée : celle en cours', m.vu.open, ['B']);
m = monde({ liste: [partie('A', { groupId: 'g2' }), partie('B')], der: 'A' }); m.ouvrirCarte(); egal('jamais la carte d’un autre groupe', m.vu.open, ['B']);
m = monde({ liste: [partie('A', { players: [{ name: 'Denis Essai' }] })], der: 'A' }); m.ouvrirCarte(); egal('jamais la partie d’un autre', m.vu, { go: ['carte'], open: [] });
m = monde({ liste: null, copie: [partie('A')] }); m.ouvrirCarte(); egal('hors ligne : la copie de l’appareil', m.vu.open, ['A']);
m = monde({ liste: [partie('A', { status: 'terminée', updatedAt: T })], copie: [partie('A')] }); egal('la version la plus récente gagne', ids(m.mesCartes()), []);
m = monde({ liste: [partie('V', { createdAt: T - 90 * 24 * H, updatedAt: T - 90 * 24 * H }), partie('A')] }); m.ouvrirCarte(); egal('une vieille partie oubliée ne bloque pas', m.vu.open, ['A']);
m = monde({ liste: [partie('A')], view: 'game' }); m.S.game = partie('A'); m.ouvrirCarte(); egal('déjà dans la carte : la page', m.vu.go, ['carte']);

// ---- La bande ----
m = monde({ liste: [partie('A')] }); m.bandeCarte('regles'); vrai('bande visible, avec terrain et trou', m.bar.apres && !m.bar.apres.hidden && /A · trou 7/.test(m.bar.apres.innerHTML)); egal('sous l’en-tête', m.bar.apres.style.top, '60px');
m.S.historyList = [partie('A', { status: 'terminée' })]; m.bandeCarte('home'); egal('partie terminée : la bande part', m.bar.apres.hidden, true);
m = monde({ liste: [partie('A')] }); m.bandeCarte('game'); egal('une seule carte, déjà ouverte : pas de bande', m.bar.apres, null);
m = monde({ liste: [partie('A'), partie('B')] }); m.bandeCarte('game'); vrai('dans une carte, une autre en cours : changer', /Changer de carte/.test(m.bar.apres.innerHTML));
m.bandeCarte('home'); vrai('deux parties sans contexte : la bande le dit', /2 parties en cours/.test(m.bar.apres.innerHTML));
m = monde({ liste: [partie('V', { createdAt: T - 90 * 24 * H, updatedAt: T - 90 * 24 * H })] }); m.bandeCarte('home'); egal('vieille partie : pas de bande', m.bar.apres, null);

// ---- La page ----
vrai('sans partie : Commencer', /data-carte-debut/.test(monde().vCarte())); vrai('écran fermé : pas de Commencer', !/data-carte-debut/.test(monde({ ferme: ['setup'] }).vCarte()));
const pg = monde({ liste: [partie('A'), partie('B', { status: 'terminée' })] }).vCarte(); vrai('en cours et dernière terminée', /data-carte-ouvrir="A"/.test(pg) && /Dernière carte terminée[\s\S]*data-carte-ouvrir="B"/.test(pg));

// ---- Le menu ----
const titres = o => monde(o).menuGolf().map(x => x.titre);
egal('menu de l’ordinateur', titres(), ['Accueil', 'Joueur', 'Ronde', 'Carte de pointage', 'Compétition', 'Jeu', 'Pari', 'Résultat', 'Le code du golf', 'Laboratoire', 'Réglage']);
egal('compte gratuit, sans partie', titres({ plus: true, org: false }), ['Accueil', 'Réglage']); egal('compte gratuit, avec sa partie', titres({ plus: true, org: false, liste: [partie('A')] }), ['Accueil', 'Carte de pointage', 'Réglage']);
egal('une seule entrée allumée dans une partie', monde({ view: 'game' }).menuGolf().filter(x => x.actif).map(x => x.titre), ['Carte de pointage']);
egal('les onglets du téléphone ne changent pas', monde().ONGLETS_GOLF.filter(o => !o.visible || o.visible()).map(o => o.texte), ['Accueil', 'Ronde', 'Résultat', 'Joueur', 'Plus']);

// ---- L'accueil : À découvrir ----
const u = o => ({ vue: 'histoire', titre: 'Le Masters', texte: 'En 1934', cle: 'm', aApprouver: true, ...o });
egal('rien d’approuvé : rien', monde({ regles: [u()] }).decouverteHtml(), '');
const d = monde({ regles: [u({ oui: true })] }).decouverteHtml(); vrai('une fiche approuvée : aperçu et lien', /Le Masters/.test(d) && /data-apprendre="histoire"/.test(d) && !/Académie/.test(d));
egal('forfait gratuit : pas d’aperçu vers un écran fermé', monde({ regles: [u({ oui: true })], ferme: ['histoire', 'academie'] }).decouverteHtml(), '');
vrai('Académie dès qu’elle a une leçon', /data-apprendre="academie"/.test(monde({ acad: [{ titre: 'Le putt', idee: 'x' }] }).decouverteHtml()));

// ---- La ligue parmi les formats ----
m = monde(); vrai('Ligue dans le choix du format', /<option value="ligue">Ligue<\/option><\/select>/.test(m.avecLigue('<select id="ofFmt"><option value="match">M</option></select>'))); vrai('Ligue dans les formats', /<b>Ligue<\/b>[\s\S]*data-ligue-ouvrir/.test(m.formatLigueHtml()));
const lg = (n, etat = 'valide') => ({ nom: 'Ligue du mardi', club: 'Essai', soirees: Array.from({ length: n }, () => ({ etat })) });
egal('états de la ligue', [undefined, { gid: 'g2', l: lg(1) }, { gid: 'g1', l: lg(0) }, { gid: 'g1', l: lg(1, 'publie') }, { gid: 'g1', l: lg(4) }].map(ligue => monde({ ligue }).etatLigue()), ['', '', 'avenir', 'encours', 'fini']);
vrai('carte de la ligue', /Ligue du mardi[\s\S]*1 \/ 4 soirées/.test(monde({ ligue: { gid: 'g1', l: lg(1) } }).carteLigue('encours')));

// ---- Effacer une partie (Banc d'essai M6c) : plus rien ne la propose, sans rouvrir l'app ----
(async () => {
  const src = lire('golf/actions-partie.js'), f = src.slice(src.indexOf('  async function removeGame('), src.indexOf('  function openGame('));
  const essai = async (panne) => { const S = { game: partie('A'), historyList: [partie('A'), partie('B')] }, Store = { uid: 'u1', saveGame: async () => {}, deleteGame: async () => { if (panne) throw new Error('panne'); } };
    await new Function('S', 'Store', 'ls', f + '\nreturn removeGame;')(S, Store, { get: () => null, set() {} })('A').catch(() => {}); return [S.game && S.game.id, ids(S.historyList)]; };
  egal('effacée : ni ouverte, ni dans la liste', await essai(false), [null, ['B']]); egal('effacement raté : la carte reste', await essai(true), ['A', ['A', 'B']]);
  // ---- Effacée par quelqu'un d'autre : la copie de cet appareil part, jamais une carte en attente (ChatGPT, dossier af873560) ----
  { const D = lire('golf/donnees.js'), mem = {}, copie = x => JSON.parse(JSON.stringify(x)), vieux = (id, o) => partie(id, o), srv = { liste: [], panne: null, compte: true };
    const q = { select: () => q, eq: (k, v) => { q.id = k === 'id' ? v : null; return q; }, order: () => q, limit: async () => srv.panne ? { error: srv.panne } : { data: srv.liste.map(data => ({ data })) }, maybeSingle: async () => srv.panne ? { error: srv.panne } : { data: srv.liste.filter(g => g.id === q.id).map(data => ({ data }))[0] || null } };
    const Store = {}; new Function('Store', 'ls', 'ok', 'fromDb', 'toast', 'navigator', 'BETA', D.slice(D.indexOf('  Object.assign(Store, {'), D.indexOf('\n  });') + 6))(Store, { get: (k, d) => k in mem ? copie(mem[k]) : d, set: (k, v) => { mem[k] = copie(v); } }, r => { if (r.error) throw r.error; return r.data; }, x => x, () => {}, { onLine: true }, false);
    Object.assign(Store, { mode: 'cloud', uid: 'u1', gid: 'g1', sb: { from: () => q }, _subs: {}, watch: () => () => {}, compteOuvert: async () => srv.compte });
    const poser = () => { mem['fanion.parties.u1'] = { A: vieux('A'), B: vieux('B'), N: vieux('N', { updatedAt: Date.now() }), X: vieux('X', { groupId: 'g2' }), P: vieux('P') }; mem['fanion.file.u1'] = { P: vieux('P') }; }, la = () => Object.keys(mem['fanion.parties.u1']).sort().join('');
    srv.liste = [vieux('B')]; poser(); await Store.listGames(); egal('A effacée ailleurs : sa copie part ; la neuve, l’autre groupe et celle en attente restent', la(), 'BNPX');
    poser(); srv.compte = false; srv.liste = []; await Store.listGames(); egal('session perdue, liste vide : on garde tout', la(), 'ABNPX'); srv.compte = true;
    poser(); srv.panne = new Error('panne'); await Store.listGames(); egal('base en panne : on garde tout', la(), 'ABNPX'); srv.panne = null;
    const ouvrir = async id => { const vus = []; Store.watchGame(id, g => vus.push(g && g.id)); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); return vus; };
    poser(); srv.liste = [vieux('B')]; egal('ancien lien d’une partie effacée : la copie s’efface devant la base', [await ouvrir('A'), la()], [['A', null], 'BNPX']);
    poser(); mem['fanion.file.u1'].P.effacee = true; egal('effacée, en attente du choix : dans aucune liste, mais gardée', [ids(Store.partiesCopie()).includes('P'), ids(await Store.listGames()), !!Store.pending('P')], [false, ['B'], true]);
    { const m = monde({ copie: [partie('A'), partie('B')], liste: [partie('A'), partie('B')], der: 'A' }); m.env.Store.pending = id => id === 'A' ? { effacee: true } : null; m.ouvrirCarte(); egal('A effacée en attente, B en cours : « Carte de pointage » ouvre B', [ids(m.mesCartes()), m.vu.open], [['B'], ['B']]); }
    for (const oui of [false, true]) {   // le choix sur A ne touche ni B, ni son score en attente, ni son point de départ
      const B = { ...vieux('B'), scores: { 3: [5] } }; poser(); mem['fanion.file.u1'] = { A: { ...vieux('A'), effacee: true }, B }; mem['fanion.depart.u1'] = { A: vieux('A'), B: vieux('B') }; const envoyer = Store.flush; let parti = 0; Store.flush = async () => { parti++; };
      await Store.choisirEffacee('A', oui); await Store.choisirEffacee('B', false); Store.flush = envoyer;
      egal(`${oui ? 'Remettre' : 'Laisser'} A : B intacte`, [mem['fanion.file.u1'].B, mem['fanion.depart.u1'], 'B' in mem['fanion.parties.u1'], 'A' in mem['fanion.file.u1'], parti], [B, { B: vieux('B') }, true, oui, oui ? 1 : 0]); }
    delete mem['fanion.depart.u1'];
    { const m = monde({ copie: [], liste: [partie('A')], der: 'A' }); m.env.Store.pending = id => id === 'A' ? { effacee: true } : null; egal('ni la bande ni la page ne la proposent', [ids(m.mesCartes()), m.carteAReprendre()], [[], null]); }
    poser(); egal('carte en attente : elle s’ouvre', await ouvrir('P'), ['P', 'P']); srv.panne = new Error('panne'); poser(); egal('lien, base en panne : la copie reste', [await ouvrir('A'), la()], [['A', 'A'], 'ABNPX']); }
  { const g = src.slice(src.indexOf('  function oublierPartie('), src.indexOf('  // Applique des actions')), vue = { innerHTML: '' }, titre = { textContent: 'Chargement…' }, S = { historyList: [partie('A'), partie('B')], undo: [] }, mem = {}; let cb, rendus = 0;
    new Function('S', 'Store', 'ls', 'L', 'render', '$', 'esc', 'isOwner', 'setTimeout', g + '\nreturn openGame;')(S, { watchPresence: () => () => {}, watchGame: (id, f) => { cb = f; return () => {}; }, copiesAMoi: () => true }, { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = v; } }, { trouCourant: () => 7 }, () => { rendus++; }, k => k === '#barTitle' ? titre : vue, esc, () => false, () => {})('A');
    cb(partie('A')); egal('la copie s’affiche d’abord', [S.game.id, mem['pelland.lastGame']], ['A', 'A']); cb(null);
    egal('puis la base dit « effacée » : plus rien ne la propose', [S.game, ids(S.historyList), mem['pelland.lastGame'], /introuvable[\s\S]*effacée/.test(vue.innerHTML), titre.textContent], [null, ['B'], null, true, 'Carte de pointage']); }
  // ---- « Plus » au téléphone (Banc d'essai M8) ----
  const plusSrc = lire('golf/finis-partie.js'), fp = plusSrc.slice(plusSrc.indexOf('  function feuillePlus()'));
  const feuille = gratuit => { let html = '', alle = null; const btns = []; const corps = fp.slice(0, fp.indexOf('\n  }\n') + 5);
    new Function('voirVitrinePlus', 'ouvrirCarte', 'go', 'pageCachee', 'voirVitrineOrg', 'NF', 'window', 'finisPartie', 'openSheet', 'closeSheet', 'icone', 'esc', corps + '\nfeuillePlus();')(() => gratuit, () => {}, (v, o) => { alle = [v, o]; }, () => false, () => false, x => x, {}, () => {}, (h, cb) => { html = h;
      const n = (h.match(/data-plus-choix/g) || []).length; for (let i = 0; i < n; i++) btns.push({ dataset: { plusChoix: String(i) } }); cb({ querySelector: () => ({}), querySelectorAll: () => btns }); }, () => {}, () => '', esc);
    return { noms: [...html.matchAll(/<span>([^<]*)<\/span>/g)].map(x => x[1]), toucher: nom => { btns[[...html.matchAll(/<span>([^<]*)<\/span>/g)].findIndex(x => x[1] === nom)].onclick(); return alle; } }; };
  const pl = feuille(false); egal('Plus : la Compétition a son entrée', pl.noms.slice(0, 2), ['Carte de pointage', 'Compétition']); egal('elle ouvre la page Compétition', pl.toucher('Compétition'), ['live', { histTab: 'comps' }]);
  vrai('compte gratuit : pas de Compétition', !feuille(true).noms.includes('Compétition'));
  console.log(ko ? `${ko} échec(s), ${ok} réussis.` : `${ok} essais réussis.`); process.exit(ko ? 1 : 0);
})();
