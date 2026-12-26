#!/usr/bin/env node
/* Essais du Réglage (nouveau Réglage du Fanion d'après la maquette, 22 décembre 2026) : le menu, la section ouverte par défaut,
   la liste « Tous les réglages » du téléphone, les groupes, et L'Échange inchangé. Faux objets, aucune base : node outils/tests-reglage.js */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const racine = path.join(__dirname, '..'), lire = f => fs.readFileSync(path.join(racine, 'src', f), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const vrai = (nom, x) => egal(nom, !!x, true);

// Charge des morceaux de src/ comme l'assembleur (bout à bout, mêmes variables) ; tout nom inconnu devient une fonction vide
function charger(code, rendre, faux) {
  const vide = () => '';
  const env = new Proxy(faux, {
    has: (o, k) => typeof k === 'string' && (k in o || !(k in globalThis)),
    get: (o, k) => k === Symbol.unscopables ? undefined : k in o ? o[k] : vide,
    set: (o, k, v) => { o[k] = v; return true; },
  });
  return new Function('env', `with (env) {\n${code}\nreturn { ${rendre.join(', ')} };\n}`)(env);
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOMS = { gratuit: 'Invité', participant: 'Joueur', organisateur: 'Capitaine' };
function faux(sg, extra = {}) {
  const S = { acctGroups: [{ gid: 'g1', name: 'Les joueurs de Luc', playerName: 'Luc Essai', owner: true, organizer: true }, { gid: 'g2', name: 'Vieux groupe', playerName: 'Luc Essai', archived: true }],
    profil: { recs: [{ id: 'p1', name: 'Luc Essai', index: '12.4', carteMembre: '' }], jeux: [] }, mesTextos: { numero: '5145550101', arrete: false }, players: [{ id: 'p1', name: 'Luc Essai' }], courses: [] };
  return Object.assign({
    S, Store: { uid: 'u-essai', gid: 'g1', mode: 'cloud', e164: '+15145550101' }, P: { admin: false }, esc, $: () => ({ textContent: '' }), ls: { get: (k, d) => d, set() {} },
    SG: () => sg, NF: k => NOMS[k] || '', MARQUE: { courriel: 'essai@example.com', api: 'https://example.com', duNom: 'du Fanion', id: 'fanion' }, HoldingAI: { compteUrl: 'https://compte.example.com', testeur: 1 },
    laboOuvert: () => !!sg, planOf: () => ({ name: 'Gratuit', max: 32 }), meId: () => 'p1', ownerId: () => 'p1', curGroup: () => ({ organizers: [] }), fmtPhone: x => x, groupName: () => 'Les joueurs de Luc',
    window: { Aide: {}, APP_CONFIG: {}, PushManager: 1, Notification: 1, HoldingAI: 1 }, navigator: { userAgent: 'essai', serviceWorker: {} }, Notification: { permission: 'default' },
    location: { hostname: 'localhost' }, document: { addEventListener() {} }, matchMedia: () => ({ matches: false }), L: { norm: x => String(x).toLowerCase() },
  }, extra);
}

// ---- Un faux DOM, juste assez pour sectionsReglages : des éléments à plat, lus dans le HTML ----
function dom(html) {
  const els = [], kebab = k => 'data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  for (const m of html.matchAll(/<([a-z0-9]+)((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*\/?>/gi)) {
    const attrs = {}; for (const a of m[2].matchAll(/([a-z-]+)(?:="([^"]*)")?/gi)) attrs[a[1]] = a[2] == null ? '' : a[2];
    const cls = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
    const el = { tag: m[1], attrs, hidden: 'hidden' in attrs, onclick: null,
      classList: { contains: c => cls.has(c), toggle: (c, oui) => { if (oui) cls.add(c); else cls.delete(c); }, has: c => cls.has(c) },
      dataset: new Proxy({}, { get: (o, k) => attrs[kebab(String(k))], set: (o, k, v) => { attrs[kebab(String(k))] = String(v); return true; } }),
      setAttribute: (k, v) => { attrs[k] = String(v); }, getAttribute: k => attrs[k], focus() { focus = el; }, scrollIntoView() {} };
    els.push(el);
  }
  let focus = null;
  const correspond = (el, sel) => sel.replace(/^#rgCommuns\s+/, '').split(/(?=[.[])/).every(p => {
    if (p[0] === '.') return el.classList.contains(p.slice(1));
    const a = p.match(/^\[([a-z-]+)(?:="([^"]*)")?\]$/); if (!a) throw new Error('sélecteur inconnu : ' + sel);
    return a[2] == null ? a[1] in el.attrs : el.attrs[a[1]] === a[2];
  });
  return { els, querySelectorAll: sel => els.filter(e => correspond(e, sel)), querySelector: sel => els.find(e => correspond(e, sel)) || null, focus: () => focus };
}
// Les blocs communs de reglages.js (data-rg), comme Reglages.monter les met dans #rgCommuns
const blocsCommuns = ['profil', 'forfait', 'factures', 'annuler', 'donnees', 'deconnexion', 'installer'].map(k => `<section class="rg-bloc" data-rg="${k}"${k === 'annuler' ? ' hidden' : ''}></section>`).join('');

// ================= Le Fanion =================
const golf = ['golf/sport.js', 'commun/compte.js', 'commun/textos-push.js', 'golf/profil.js', 'golf/suggestion.js', 'golf/module.js'].map(lire).join('\n');
const F = faux(true);
const G = charger(golf, ['SPORT', 'MODULE', 'vCompte', 'reglagesPropresHtml', 'sectionsReglages'], F);

// 1. Le menu, dans l'ordre de la maquette ajustée par Francois
egal('menu du Fanion', G.SPORT.reglagesMenu.map(x => x[1]), ['Mon Fanion', 'Notification', 'Samuel', 'Mon profil', 'Mon forfait', 'Facturation', 'Confidentialité', 'Testeur bêta', 'Aide', 'Se déconnecter']);
egal('pas de « Joueur Plus » ni d’« assistant »', G.SPORT.reglagesMenu.some(x => /Plus|assistant/i.test(x[1])), false);

// 2. L'écran : le bouton « Tous les réglages » et les boutons du menu (Gratuit à la place de Mon forfait tant que tout est ouvert)
F.S.fromLogin = false;
const ecran = G.vCompte(), propres = G.reglagesPropresHtml();
vrai('bouton « Tous les réglages »', /<button type="button" class="rg-tous" data-rg-tous aria-expanded="false" aria-controls="rgMenu">Tous les réglages<\/button>/.test(ecran));
egal('boutons du menu, dans l’ordre', [...ecran.matchAll(/data-rg-sec="([a-z]+)">([^<]*)</g)].map(m => m[1]), ['monfanion', 'notification', 'samuel', 'profil', 'forfait', 'factures', 'donnees', 'beta', 'aide', 'deconnexion']);
vrai('les boutons du menu sont de vrais boutons (clavier : Tab puis Entrée)', [...ecran.matchAll(/<button type="button" data-rg-sec=/g)].length === 10);

// 3. Ce que contient chaque section
const morceau = k => [...propres.matchAll(new RegExp(`<div data-sec="${k}">`, 'g'))].length;
vrai('Mon Fanion : le profil de golfeur', /<div data-sec="monfanion"><div class="pf-reglages"><section class="card pf-form"><h2>Mon profil de golfeur<\/h2>/.test(propres));
vrai('Mon Fanion : pas de carte de membre (décision du 7 décembre)', !propres.includes('Carte de membre'));
vrai('Notification : les textos', /<div data-sec="notification"><h3 class="acct-h">Texto<\/h3>/.test(propres));
egal('Notification : textos puis notifications de l’app', morceau('notification'), 2);
vrai('Notification : « Activer » les notifications de l’app', /data-pushon/.test(propres));
vrai('Samuel : l’interrupteur des suggestions, activé par défaut', /<div data-sec="samuel">[\s\S]*data-sug-active="oui" aria-pressed="true"[\s\S]*data-sug-active="non" aria-pressed="false"/.test(propres));
vrai('Mon profil : l’identifiant du compte', /data-sec="profil">Identifiant du compte/.test(propres));
vrai('Aide : Demander et Proposer (aide.js)', /<div data-sec="aide">[\s\S]*data-aide="question"[\s\S]*data-aide="idee"/.test(propres));
vrai('Mon forfait : Invité, Joueur, Capitaine', morceau('forfait') >= 1);
egal('plus de morceau sous l’ancienne clé « propres » ou « textos »', [morceau('propres'), morceau('textos')], [0, 0]);

// 4. La section ouverte par défaut, puis le téléphone
const cadre = h => dom(G.vCompte().replace('<div id="rgCommuns"></div>', `<div id="rgCommuns">${blocsCommuns}<section class="rg-propres"><h2>Réglage du Fanion</h2><div data-rg-propres>${h}</div></section></div>`));
F.S.rgSec = null; F.S.rgListe = false; let v = cadre(propres); G.sectionsReglages(v);
egal('Réglage s’ouvre sur Mon Fanion', F.S.rgSec, 'monfanion');
egal('le bouton Mon Fanion est enfoncé', v.querySelector('[data-rg-sec="monfanion"]').attrs['aria-pressed'], 'true');
egal('les blocs communs : leur section', ['profil', 'forfait', 'factures', 'donnees', 'deconnexion', 'installer'].map(k => v.querySelector(`[data-rg="${k}"]`).attrs['data-sec']), ['profil', 'forfait', 'factures', 'donnees', 'deconnexion', 'monfanion']);
egal('seul Mon Fanion se voit', v.querySelectorAll('#rgCommuns [data-sec]').filter(e => !e.classList.contains('rg-hors')).map(e => e.attrs['data-sec']), ['monfanion', 'monfanion']);
egal('aucune section vide au menu', v.querySelectorAll('[data-rg-sec]').filter(b => b.hidden).map(b => b.attrs['data-rg-sec']), []);
const tous = v.querySelector('[data-rg-tous]');
tous.onclick(); egal('« Tous les réglages » ouvre la liste', [F.S.rgListe, v.querySelector('.rg-cadre').classList.contains('rg-liste'), tous.attrs['aria-expanded']], [true, true, 'true']);
egal('la liste ouverte : le bouton de la section courante a le focus', v.focus() && v.focus().attrs['data-rg-sec'], 'monfanion');
v.querySelector('[data-rg-sec="forfait"]').onclick(); egal('toucher une section l’affiche et ferme la liste', [F.S.rgSec, F.S.rgListe, v.querySelector('.rg-cadre').classList.contains('rg-liste')], ['forfait', false, false]);
egal('le focus revient au bouton « Tous les réglages »', v.focus() === tous, true);
tous.onclick(); egal('le bouton ramène la liste', F.S.rgListe, true);
// Revenir dans Réglage : Mon Fanion de nouveau, liste fermée
F.S.rgSec = 'forfait'; F.S.rgListe = true; G.MODULE.aller('compte', {}); egal('rouvrir Réglage : Mon Fanion', [F.S.rgSec, F.S.rgListe], [null, false]);
v = cadre(propres); G.sectionsReglages(v); egal('… et la section par défaut est Mon Fanion', F.S.rgSec, 'monfanion');
// Une section sans contenu reste cachée : pas de cellulaire (textos) et pas de notifications possibles sur cet appareil
const F2 = faux(true, { navigator: { userAgent: 'essai' }, laboOuvert: () => false }); F2.S.mesTextos = null; F2.window.Aide = undefined;
const G2 = charger(golf, ['vCompte', 'reglagesPropresHtml', 'sectionsReglages'], F2);
v = dom(G2.vCompte().replace('<div id="rgCommuns"></div>', `<div id="rgCommuns">${blocsCommuns}<section class="rg-propres"><div>${G2.reglagesPropresHtml()}</div></section></div>`)); G2.sectionsReglages(v);
egal('sections vides cachées au menu', v.querySelectorAll('[data-rg-sec]').filter(b => b.hidden).map(b => b.attrs['data-rg-sec']), ['notification', 'samuel', 'aide']);

// 5. Les groupes : Le Fanion n'en montre pas dans Réglage (SPORT.sansGroupe, 3 décembre 2026)
F.S.fromLogin = true; const arrivee = G.vCompte(); F.S.fromLogin = false;
for (const [nom, h] of [['Réglage', ecran + propres], ['arrivée après la connexion', arrivee]])
  egal(`Le Fanion, ${nom} : ni liste de groupes, ni Créer, Archiver, Supprimer, Rétablir`, [/acct-groups|data-grpstate|data-gopen|Groupe archivé/.test(h), /Archiver|Supprimer|Rétablir/.test(h)], [false, false]);

// ================= L'Échange : exactement pareil qu'avant =================
let avant; try { avant = execSync('git show f5cb6f7:src/commun/compte.js', { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r/g, ''); } catch (e) { avant = null; }
const raq = lire('raquette/sport.js'), R = faux(false), Rv = faux(false);
const nouv = charger(raq + '\n' + lire('commun/compte.js') + '\nconst MODULE = {};', ['SPORT', 'vCompte', 'reglagesPropresHtml'], R);
egal('L’Échange : pas de menu de sections', [!!nouv.SPORT.reglagesMenu, !!nouv.SPORT.reglagesSections], [false, false]);
const rendus = G0 => { const s = G0 === nouv ? R.S : Rv.S, out = []; s.fromLogin = false; out.push(G0.vCompte(), G0.reglagesPropresHtml()); s.fromLogin = true; out.push(G0.vCompte()); s.fromLogin = false; return out; };
const apres = rendus(nouv);
vrai('L’Échange garde ses groupes dans Réglage (Archiver, Supprimer)', /acct-groups/.test(apres[1]) && /data-grpstate="archive"/.test(apres[1]) && /data-grpstate="delete"/.test(apres[1]));
vrai('L’Échange : pas de « Tous les réglages »', !/rg-tous/.test(apres.join('')));
if (avant) {
  const vieux = charger(raq + '\n' + avant + '\nconst MODULE = {};', ['SPORT', 'vCompte', 'reglagesPropresHtml'], Rv);
  egal('L’Échange : le HTML de Réglage est identique (écran, réglages propres, arrivée)', apres, rendus(vieux));
} else console.log('(L’Échange : comparaison avec f5cb6f7 sautée, commit introuvable)');

// ================= Mes préférences de jeu (Mon Fanion) : sur cet appareil (ls), aucune donnée en base =================
{
  const memoire = {}, lsVrai = { get: (k, d) => k in memoire ? JSON.parse(memoire[k]) : d, set: (k, v) => { memoire[k] = JSON.stringify(v); } };
  let toasts = [], rendus = 0, clic = null;
  const FP = faux(true, { ls: lsVrai, toast: m => toasts.push(m), render: () => { rendus++; }, document: { addEventListener: (t, f) => { if (t === 'click' && String(f).includes('[data-pref]')) clic = f; } } });
  FP.S.courses = []; FP.S.jeux = [];
  const P = charger(['golf/preferences.js', 'golf/partie.js', 'golf/terrains.js', 'golf/nouvelle-partie.js', 'golf/sport.js', 'commun/compte.js', 'commun/textos-push.js', 'golf/profil.js', 'golf/module.js'].map(lire).join('\n'),
    ['prefsReglage', 'distanceTexte', 'vergesTrou', 'appliquerJeuPrefere', 'noteJeuPrefere', 'newDraft', 'reglagesPropresHtml'], FP);
  const g = { course: { tees: [{ name: 'Blancs', yards: [350, 410] }] }, players: [{ tee: 'Blancs' }] };
  const presse = h => [...h.matchAll(/data-pref="([a-z]+)" data-val="([a-z]*)" aria-pressed="true"/g)].map(m => m[1] + ':' + m[2]);
  const toucher = (cle, val) => clic({ target: { closest: s => s === '[data-pref]' ? { dataset: { pref: cle, val } } : null }, preventDefault() {} });

  // Par défaut : verges et aucun jeu ; rien de changé à l'écran quand la préférence est absente
  egal('préférences : valeurs par défaut', presse(P.prefsReglage()), ['distance:verges', 'jeu:']);
  egal('sans préférence : les verges du trou, comme avant', P.vergesTrou(g, 1), '350 v (Blancs)');
  egal('sans préférence : rien en mémoire', Object.keys(memoire), []);
  vrai('Mon Fanion : la boîte « Mes préférences de jeu »', /<div data-sec="monfanion">[\s\S]*Mes préférences de jeu[\s\S]*Distances[\s\S]*Jeu préféré/.test(P.reglagesPropresHtml()));
  vrai('pas de Pointage, de saisie vocale ni de Stableford (sans effet réel)', !/Pointage|vocale|Stableford|Samuel/.test(P.prefsReglage()));
  const d0 = P.newDraft(); FP.S.jeuPrefPour = d0; P.appliquerJeuPrefere(d0);
  egal('sans jeu préféré : Nouvelle partie garde « Pas de jeu »', [d0.sansJeu, d0.mode, d0.perPoint], [true, 'full', '1']);

  // Changer en un toucher : la valeur, la persistance après relecture, le toast
  toucher('distance', 'metres');
  egal('mètres : gardés sur l’appareil', lsVrai.get('pelland.prefDistance'), 'metres');
  egal('mètres : le toast et l’écran redessiné', [toasts.pop(), rendus], ['Distances en mètres.', 1]);
  egal('mètres : relus, le bouton Mètres est enfoncé', presse(P.prefsReglage()), ['distance:metres', 'jeu:']);
  egal('mètres : la carte de pointage dit 320 m', P.vergesTrou(g, 1), '320 m (Blancs)');
  egal('mètres : 410 verges = 375 m', P.distanceTexte(410), '375 m');
  egal('mètres : le total des tertres (fiche du terrain)', P.distanceTexte(6500), (5944).toLocaleString('fr-CA') + ' m');
  toucher('distance', 'verges'); egal('revenir aux verges', [P.vergesTrou(g, 1), toasts.pop()], ['350 v (Blancs)', 'Distances en verges.']);

  // Jeu préféré : choisi d'avance dans un brouillon neuf, selon le nombre de joueurs
  toucher('jeu', 'vegas');
  egal('Vegas : gardé et annoncé', [lsVrai.get('pelland.prefJeu'), toasts.pop()], ['vegas', 'Jeu préféré : Vegas. Il sera choisi d’avance dans Nouvelle partie.']);
  egal('Vegas : relu, le bouton Vegas est enfoncé', presse(P.prefsReglage()), ['distance:verges', 'jeu:vegas']);
  let d = P.newDraft(); FP.S.jeuPrefPour = d; d.count = 4; P.appliquerJeuPrefere(d);
  egal('Vegas à 4 : choisi, 0,25 $ le point', [d.sansJeu, d.format, d.mode, d.perPoint], [false, 'vegas', 'bas', '0.25']);
  vrai('Vegas : la note dans Nouvelle partie', /Ton jeu préféré \(Réglage\) : Vegas\./.test(P.noteJeuPrefere(d)));
  d.count = 3; P.appliquerJeuPrefere(d);
  egal('Vegas à 3 : impossible, « Pas de jeu »', [d.sansJeu, d.mode, d.perPoint], [true, 'full', '1']);
  vrai('Vegas à 3 : la note le dit', /Vegas, à 4 joueurs\./.test(P.noteJeuPrefere(d)));
  toucher('jeu', 'match'); d = P.newDraft(); FP.S.jeuPrefPour = d; d.count = 2; P.appliquerJeuPrefere(d);
  egal('Partie par trous à 2 : match play, 10 $', [d.sansJeu, d.format, d.perPoint], [false, 'match', '10']);
  toucher('jeu', 'skins'); d = P.newDraft(); FP.S.jeuPrefPour = d; d.count = 3; P.appliquerJeuPrefere(d);
  egal('Skins à 3 : choisi', [d.sansJeu, d.format], [false, 'skins']);
  // L'organisateur touche au jeu (S.jeuPrefPour = null) ou reprend un brouillon : la préférence ne s'applique plus
  FP.S.jeuPrefPour = null; d.sansJeu = true; d.count = 4; P.appliquerJeuPrefere(d);
  egal('choix de l’organisateur respecté', [d.sansJeu, P.noteJeuPrefere(d)], [true, '']);
  vrai('rien dans le brouillon (aucune nouvelle donnée en base)', !/jeuPref|prefJeu/.test(JSON.stringify(d)));
  toucher('jeu', ''); egal('Aucun jeu préféré', [lsVrai.get('pelland.prefJeu'), toasts.pop()], ['', 'Aucun jeu préféré.']);
  toucher('jeu', 'inconnu'); egal('valeur inconnue : aucun jeu', lsVrai.get('pelland.prefJeu'), '');
  // Le Réglage de L'Échange n'a pas ces préférences
  vrai('L’Échange : pas de « Mes préférences de jeu »', !/Mes préférences de jeu|data-pref=/.test(apres.join('')) && !JSON.parse(fs.readFileSync(path.join(racine, 'src/apps/raquette.json'), 'utf8')).fichiers.includes('golf/preferences.js'));
}

console.log(`${ok} essais réussis${ko ? `, ${ko} ÉCHECS` : ''}.`);
process.exit(ko ? 1 : 0);
