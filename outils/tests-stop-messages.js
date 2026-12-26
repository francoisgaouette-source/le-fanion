#!/usr/bin/env node
/* La liste des STOP est relue à chaque ouverture de Messages ; lecture ratée = rien ne s'ouvre (src/commun/textos-push.js).
   Faux objets, aucun réseau, aucun texto : node outils/tests-stop-messages.js */
'use strict';
const fs = require('fs'), path = require('path');
// Un autre fichier peut être nommé, pour rejouer ces essais sur une ancienne version
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '../src/commun/textos-push.js'), 'utf8').replace(/\r/g, '');
let ok = 0, ko = 0;
const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
function monde({ connus, lecture = [], mode = 'cloud', stopTextos = true, serveur = false, panne = false, pendant, players = [], bank = [], reponse, service, groupes = [] }) {
  const x = { proprio: 'moi' }, m = { ouverts: [], postes: [], avis: [], lectures: 0, lecture }, loc = { set href(u) { m.ouverts.push(u); } }, win = { location: loc, addEventListener() { } }; win.top = win;
  const liste = l => ({ gid: 'g1', joueurs: new Set(), nums: new Set(l) });
  // lecture : liste des refus, 'coupure', 'refus' (la base répond une erreur), 'vide' (réponse sans liste), 'lente' (jamais de réponse), 'change' (le groupe change pendant la lecture)
  const Store = { mode, gid: 'g1', uid: 'u1', arrets: connus ? liste(connus) : null, token: async () => 'j', myGroupList: async () => groupes, sb: { rpc: async (nom, p) => {
    m.lectures++; m.demande = [nom, p.p_group]; const l = m.lecture; await null; await null; if (pendant) await pendant(x);
    if (l === 'coupure') throw new Error('réseau'); if (l === 'refus') return { data: null, error: { code: '42501' } }; if (l === 'vide') return { data: null, error: null };
    if (l === 'lente') return new Promise(() => { }); if (l === 'change') { Store.gid = 'g2'; return { data: [], error: null }; }
    return { data: l.map(n => ({ player_id: 'p-' + n, phone: n })), error: null }; } } };
  // pendant(x) : ce que fait la personne pendant que la liste est relue
  const S = { players, bank, view: 'home' }, feuille = { hidden: true }, ecoute = {}, doc = { hidden: false, addEventListener(t, f) { (ecoute[t] = ecoute[t] || []).push(f); }, removeEventListener(t, f) { ecoute[t] = (ecoute[t] || []).filter(g => g !== f); } };
  const voir = cache => { doc.hidden = cache; (ecoute.visibilitychange || []).slice().forEach(f => f()); };
  const env = { window: win, location: { hostname: 'app.lefanion.ai' }, document: doc, $: () => feuille, navigator: { userAgent: 'Android' }, MARQUE: { api: '', duNom: '', site: '' }, SPORT: { stopTextos }, Store, S,
    toast: t => m.avis.push(t), dix: n => String(n || '').replace(/\D/g, '').slice(-10), fmtPhone: x => x, ownerId: () => x.proprio, meId: () => 'moi', esc: x => x, render() { }, APP: '', setTimeout: (f, ms) => setTimeout(f, ms === 8000 && m.lecture !== 'lente' ? 8000 : 0), lignePayant: () => '', joueursGratuits: () => [],
    fetch: async u => { if (String(u).endsWith('/status')) return { ok: true, json: async () => ({ ready: serveur }) }; if (panne) throw new Error('coupure'); m.postes.push(1); if (service) await service(x); return { ok: true, json: async () => structuredClone(reponse || { sent: 1 }) }; } };
  // Ce que le fichier déclare lui-même n'a pas à être fourni
  for (const k of Object.keys(env)) if (new RegExp('^  (?:const|let|function|async function) ' + k + '\\b', 'm').test(src)) delete env[k];
  const f = new Function(...Object.keys(env), src + '\nreturn { openSms, openSmsApp };')(...Object.values(env)); Object.assign(x, f, { m, Store, S, feuille, voir }); return x;
}
const A = '5145550101', B = '5145550102', a = x => x.m.ouverts.map(u => [u.includes(A), u.includes(B)]);
const tic = () => new Promise(f => setTimeout(f, 5));
(async () => {
  let x = monde({ connus: [B], lecture: [B] }); await x.openSmsApp([A, B], 'Salut');
  egal('le refus est retiré, l’autre reste', [a(x), x.m.demande], [[[true, false]], ['textos_arretes', 'g1']]);
  x = monde({ connus: [], lecture: [] }); await x.openSmsApp([A, B], 'Salut'); egal('lecture réussie mais vide : tout le monde', [a(x), x.m.avis], [[[true, true]], []]);
  x = monde({ lecture: [] }); await x.openSmsApp([A], 'Salut'); egal('jamais lue avant, puis vide : s’ouvre', a(x), [[true, false]]);
  // Groupes A et B : la liste du groupe ouvert est vide, puis le joueur dit STOP dans un autre groupe (même numéro)
  x = monde({ connus: [], lecture: 'coupure' }); egal('ancienne liste vide, relecture ratée : fermé', [await x.openSmsApp([A, B], 'Salut'), a(x), x.m.avis.length], [false, [], 1]);
  x.m.lecture = [B]; await x.openSmsApp([A, B], 'Salut'); egal('lecture suivante réussie : le refus est exclu, l’autre reste', a(x), [[true, false]]);
  await x.openSmsApp([A, B], 'Salut'); egal('relue à chaque ouverture', x.m.lectures, 3);
  x = monde({ connus: [], lecture: [B] }); egal('seul un refus tout neuf : rien', [await x.openSmsApp([B], 'Salut'), a(x)], [false, []]);
  x = monde({ connus: [B], lecture: [] }); await x.openSmsApp([B], 'Salut'); egal('il a repris les textos (START) : s’ouvre', a(x), [[false, true]]);
  for (const lecture of ['coupure', 'refus', 'vide', 'lente', 'change']) for (const connus of [undefined, [B]]) {
    x = monde({ connus, lecture }); egal(`lecture « ${lecture} », ${connus ? 'ancienne liste' : 'aucune liste'} : fermé`, [await x.openSmsApp([A], 'Salut'), a(x), x.m.avis.length], [false, [], 1]); }
  // L'autre chemin : openSms, quand le service de textos n'est pas branché ou coupe
  for (const o of [{}, { serveur: true, panne: true }]) { const nom = o.serveur ? 'le service coupe' : 'service non branché';
    x = monde({ connus: [], lecture: 'coupure', ...o }); egal(nom + ', lecture ratée : fermé', [await x.openSms([A], 'Salut'), a(x)], [false, []]);
    x = monde({ connus: [], lecture: [B], ...o }); await x.openSms([A, B], 'Salut'); egal(nom + ', refus tout neuf : exclu', a(x), [[true, false]]);
    x = monde({ connus: [], lecture: [], ...o }); await x.openSms([A, B], 'Salut'); egal(nom + ', liste vide : tout le monde', a(x), [[true, true]]); }
  x = monde({ connus: [], lecture: 'coupure', serveur: true }); await x.openSms([A], 'Salut'); egal('le service envoie : Messages ne sert pas, aucune relecture ici', [a(x), x.m.lectures], [[], 0]);
  x = monde({ lecture: 'coupure' }); await x.openSmsApp([], 'Salut'); egal('sans destinataire : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ mode: 'local' }); await x.openSmsApp([A], 'Salut'); egal('sans compte : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  x = monde({ stopTextos: false }); await x.openSmsApp([A], 'Salut'); egal('L’Échange : comme avant', [x.m.ouverts.length, x.m.lectures], [1, 0]);
  // La personne change d'idée pendant la relecture : Messages ne s'ouvre pas après coup, et l'app le dit
  const gestes = { écran: x => { x.S.view = 'players'; }, 'autre partie, même page': x => { x.S.offreId = 'o2'; }, 'autre ronde, même page': x => { x.S.rondeSel = 'r2'; },
    compte: x => { x.Store.uid = 'u2'; }, groupe: x => { x.Store.gid = 'g2'; }, 'fenêtre de choix rouverte': x => { x.feuille.hidden = false; } };
  for (const [nom, pendant] of Object.entries(gestes)) for (const voie of ['openSmsApp', 'openSms']) {
    x = monde({ lecture: [], pendant }); egal(`${nom} changé (${voie}) : fermé, et c’est dit`, [await x[voie]([A], 'Salut'), a(x), x.m.avis.length, /tu as changé/.test(x.m.avis[0])], [false, [], 1, true]); }
  // Partir puis revenir avant la fin de la lecture : l'ancienne demande reste annulée, un nouveau toucher ouvre
  const tour = (change, remet) => async x => { change(x); await new Promise(f => setTimeout(f, 250)); remet(x); };
  const retours = { page: tour(gestes.écran, x => { x.S.view = 'home'; }), compte: tour(gestes.compte, x => { x.Store.uid = 'u1'; }), groupe: tour(gestes.groupe, x => { x.Store.gid = 'g1'; }), 'fenêtre de choix': tour(gestes['fenêtre de choix rouverte'], x => { x.feuille.hidden = true; }) };
  await Promise.all(Object.entries(retours).flatMap(([nom, pendant]) => ['openSmsApp', 'openSms'].map(async voie => {
    let une = true; const x = monde({ lecture: [], pendant: y => { if (une) { une = false; return pendant(y); } } });
    egal(`${nom} : parti puis revenu (${voie}) : fermé, et c’est dit`, [await x[voie]([A], 'Salut'), a(x), /tu as changé/.test(x.m.avis[0])], [false, [], true]);
    await x[voie]([A], 'Salut'); egal(`${nom} : un nouveau toucher ouvre (${voie})`, a(x), [[true, false]]); })));
  x = monde({ lecture: [], pendant: gestes.compte }); await x.openSmsApp([A], 'Salut'); egal('compte changé : la liste lue pour l’ancien compte n’est pas gardée', x.Store.arrets, null);
  x = monde({ lecture: 'coupure', pendant: gestes.écran }); await x.openSmsApp([A], 'Salut'); egal('écran changé et lecture ratée : un seul avis', x.m.avis.length, 1);
  // « J'ai le goût de jouer » : l'app envoie, puis ouvre elle-même la page de la partie. Ce n'est pas un changement d'idée.
  for (const voie of ['openSmsApp', 'openSms']) { x = monde({ lecture: [] }); const p = x[voie]([A], 'Salut'); x.S.view = 'offre'; x.S.offreId = 'o1'; await p; egal(`l’app change elle-même de page après l’envoi (${voie}) : s’ouvre`, a(x), [[true, false]]); }
  x = monde({ lecture: [] }); x.feuille.hidden = false; const pf = x.openSmsApp([A], 'Salut'); x.feuille.hidden = true; await pf; egal('la fenêtre se ferme : s’ouvre', a(x), [[true, false]]);
  // Une autre sélection pendant l'attente : seulement la dernière
  x = monde({ lecture: [] }); let r1 = x.openSmsApp([A], 'Salut'), r2 = x.openSmsApp([B], 'Salut'); egal('deux joueurs de suite : seulement le dernier', [await r1, (await r2) !== false, a(x), x.m.avis.length], [false, true, [[false, true]], 1]);
  x = monde({ lecture: [] }); r1 = x.openSmsApp([A], 'Salut'); r2 = x.openSmsApp([A], 'Salut'); await r1; await r2; egal('double toucher : une seule ouverture, aucun avis', [a(x), x.m.avis], [[[true, false]], []]);
  // La personne retirée à la relecture est nommée
  const players = [{ id: 'a', name: 'Alice Test', phone: A }, { id: 'b', name: 'Benoît Essai', phone: B }], dit = x => x.m.avis.filter(t => /numéro de Benoît Essai a été exclu de ce texto/.test(t)).length;
  for (const voie of ['openSmsApp', 'openSms']) {
    x = monde({ connus: [], lecture: [B], players }); await x[voie]([A, B], 'Salut'); egal(`STOP tout neuf dans un envoi à plusieurs (${voie}) : nommé`, [a(x), dit(x)], [[[true, false]], 1]);
    x.voir(true); x.voir(false); await tic(); egal('redit au retour de Messages', dit(x), 2); x.voir(true); x.voir(false); await tic(); egal('une seule fois', dit(x), 2); }
  x = monde({ connus: [], lecture: [], players }); await x.openSms([A, B], 'Salut'); x.voir(true); x.voir(false); egal('aucun refus : aucun avis', x.m.avis, []);
  x = monde({ connus: [B], lecture: [B], players }); await x.openSms([A, B], 'Salut'); await new Promise(f => setTimeout(f, 5)); egal('STOP déjà connu : nommé une seule fois', [a(x), dit(x)], [[[true, false]], 1]);
  // Deux joueurs au même numéro : le STOP vient du numéro, jamais d'une personne ; seuls les joueurs visés sont nommés
  const C = '5145550103', al = { id: 'a', name: 'Alice Test', phone: B }, be = { id: 'b', name: 'Benoît Essai', phone: '(514) 555-0102' }, ca = { id: 'c', name: 'Carole Bidon', phone: C }, he = { id: 'h', name: 'Hugo Faux', phone: A };
  const chemins = { 'déjà connu': { connus: [B], lecture: [B] }, 'relecture': { connus: [], lecture: [B] }, 'service': { connus: [], lecture: [B], serveur: true, reponse: { sent: 1, failed: [{ to: B, stop: true }] } } };
  for (const [nom, o] of Object.entries(chemins)) for (const ps of [[al, be, ca], [be, al, ca]]) {
    const jouer = async (dest, plus) => { x = monde({ ...o, players: ps, ...plus }); if (plus && 'proprio' in plus) x.proprio = plus.proprio; const r = await x.openSms(dest, 'Salut'); await tic(); return r; }, avis = () => x.m.avis.filter(t => !/^Texto envoyé/.test(t)), exclu = () => x.m.ouverts.every(u => !u.includes(B)), ou = `${nom}, ${ps[0].name} en premier`;
    await jouer([al, ca]); egal(`Alice seule visée (${ou})`, [avis(), exclu()], [['Le numéro d’Alice Test a été exclu de ce texto.'], true]);
    await jouer([be, ca]); egal(`Benoît seul visé (${ou})`, [avis(), exclu()], [['Le numéro de Benoît Essai a été exclu de ce texto.'], true]);
    await jouer([al, be, ca]); egal(`les deux visés (${ou})`, [avis(), exclu()], [['Alice Test et Benoît Essai partagent un numéro qui ne reçoit plus de textos.'], true]);
    await jouer([B, C]); egal(`numéros seulement, deux joueurs possibles : anonyme (${ou})`, [avis(), exclu()], [['Un numéro a été exclu du texto.'], true]);
    await jouer([B, C], { players: [ca] }); egal(`aucun joueur trouvé : ni nom ni numéro (${ou})`, [avis(), exclu()], [['Un numéro a été exclu du texto.'], true]);
    await jouer([B, C], { players: [be, ca] }); egal(`numéro d’un seul joueur : nommé (${ou})`, avis(), ['Le numéro de Benoît Essai a été exclu de ce texto.']);
    for (const proprio of ['autre', null]) { await jouer([al, ca], { proprio }); egal(`pas propriétaire : anonyme (${ou})`, [avis(), exclu()], [['Un numéro a été exclu du texto.'], true]); }
    await jouer([al, ca], { players: [ca] }); egal(`joueur qui n’est plus dans le groupe : anonyme (${ou})`, avis(), ['Un numéro a été exclu du texto.']);
    egal(`Alice seule, rien d’autre (${ou})`, [await jouer([al]), avis(), x.m.ouverts], [false, ['Le numéro d’Alice Test ne reçoit plus de textos. Rien n’est parti.'], []]);
  }
  x = monde({ connus: [B, C], lecture: [B, C], players: [al, ca, he] }); await x.openSms([al, ca, he], 'Salut'); await tic(); egal('deux numéros exclus', x.m.avis, ['Les numéros d’Alice Test et de Carole Bidon ont été exclus de ce texto.']);
  await x.openSms([al, ca], 'Salut'); egal('deux numéros, rien ne part', x.m.avis[1], 'Les numéros d’Alice Test et de Carole Bidon ne reçoivent plus de textos. Rien n’est parti.');
  x = monde({ connus: [], lecture: [], players: [al, be] }); await x.openSms([al, be], 'Salut'); egal('numéro partagé, aucun STOP : un seul destinataire', x.m.ouverts[0].split(B).length - 1 + x.m.ouverts[0].split('(514)').length - 1, 1);
  x = monde({ mode: 'local' }); await x.openSms([], 'Salut'); egal('sans destinataire', x.m.ouverts.length, 1);
  // Les deux avis différés (STOP déjà connu, STOP appris du service) : annulés si le compte, le groupe ou le droit change pendant l'attente
  const perdre = { groupe: x => { x.Store.gid = 'g2'; }, compte: x => { x.Store.uid = 'u2'; }, droit: x => { x.proprio = 'autre'; } };
  for (const nom of ['déjà connu', 'service']) for (const [quoi, change] of Object.entries(perdre)) {
    x = monde({ ...chemins[nom], players: [al, ca] }); await x.openSms([al, ca], 'Salut'); const avant = x.m.avis.length; change(x); await tic(); egal(`avis différé (${nom}), ${quoi} changé : rien`, x.m.avis.slice(avant), []); }
  // Au retour de Messages : même règle, et la liste est relue
  const retour = async change => { x = monde({ ...chemins.relecture, players: [al, ca] }); await x.openSms([al, ca], 'Salut'); await tic(); const avant = x.m.avis.length; x.voir(true); change(x); x.voir(false); await tic(); return x.m.avis.slice(avant); };
  egal('retour, rien n’a changé : redit', await retour(() => { }), ['Le numéro d’Alice Test a été exclu de ce texto.']);
  for (const [quoi, change] of Object.entries({ ...perdre, 'relecture ratée': x => { x.m.lecture = 'coupure'; }, 'textos repris, ou liste partielle': x => { x.m.lecture = []; } })) egal(`retour, ${quoi} : rien`, await retour(change), []);
  // Réponse tardive du service, après un changement de groupe ou de compte
  const tard = async (service, groupes) => { x = monde({ ...chemins.service, players: [al, ca], service, groupes }); x.Store.arrets = null; await x.openSms([al, ca], 'Salut'); await tic(); return [x.m.avis, x.Store.arrets, x.m.ouverts]; };
  const aMoi = [{ gid: 'g1', owner: true }];
  egal('tardive, autre groupe, toujours propriétaire : confirmé sans détail', await tard(perdre.groupe, aMoi), [['Envoi précédent confirmé.'], null, []]);
  egal('tardive, autre groupe, plus propriétaire : silence', await tard(perdre.groupe, [{ gid: 'g1', owner: false }]), [[], null, []]);
  egal('tardive, autre groupe, droit inconnu : silence', await tard(perdre.groupe, []), [[], null, []]);
  egal('tardive, autre compte : silence', await tard(perdre.compte, aMoi), [[], null, []]);
  egal('tardive, parti puis revenu : confirmé sans détail', await tard(tour(perdre.groupe, x => { x.Store.gid = 'g1'; }), aMoi), [['Envoi précédent confirmé.'], null, []]);
  x = monde({ ...chemins.service, players: [al, ca] }); x.Store.token = async () => { x.Store.gid = 'g2'; return 'j'; }; egal('groupe changé avant l’envoi : rien ne part', [await x.openSms([al, ca], 'Salut'), x.m.postes, x.m.ouverts], [false, [], []]);
  x = monde({ ...chemins.service, players: [al, ca], service: x => { x.S.view = 'players'; } }); await x.openSms([al, ca], 'Salut'); await tic(); egal('autre page seulement : le détail reste', x.m.avis, ['Texto envoyé à 1 joueur.', 'Le numéro d’Alice Test a été exclu de ce texto.']);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
