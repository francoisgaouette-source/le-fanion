#!/usr/bin/env node
/* Le lien personnel d'un joueur (golf/organiser.js) : fausse base, faux téléphone, numéros inventés. node outils/tests-invitation.js */
'use strict';
const fs = require('fs'), path = require('path');
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const src = fs.readFileSync(path.join(__dirname, '../src/golf/organiser.js'), 'utf8'), lf = src.replace(/\r/g, ''), entre = (a, b) => lf.slice(lf.indexOf(a), lf.indexOf(b)), code = entre('  const PERSONNE =', '  const inscrits =') + entre('  const invitesAChoisir =', '  const choisirInvitesHtml =') + entre('  const finCell =', '  function choisirInvites(') + entre('  async function garderInvites(', '  document.addEventListener(\'click\', e => { const b = e.target.closest && e.target.closest(\'[data-choisir-invites]\')') + 'const choisirInvitesHtml = o => "CHOISIR";' + lf.slice(lf.indexOf('  const jetonDuLien'));
const J = 'a'.repeat(64), DT = Date.now() + 5 * 864e5, o = { id: 'off1', groupId: 'g1', course: 'Club de golf Le Versant', dates: [DT], invites: ['Alice Roy', 'Marc Côté', 'Luc', 'Sans Tel', 'Parti'] };
function monter({ hash = '', garde = {}, reponses = {}, smsPret = false, beta = false, stop = [], compte = true, rate = false } = {}) {
  const appels = [], textos = [], gardes = [], adresses = [], toasts = [], ses = { ...garde };
  const S = { sansCompte: !compte, players: [{ id: 'p0', name: 'Alice Roy', phone: '5145550100' }, { id: 'p1', name: 'Marc Côté', phone: '514 555-0101' }, { id: 'p2', name: 'Luc', phone: '5145550102' }, { id: 'p3', name: 'Sans Tel' }] };
  const env = { S, Store: { mode: 'cloud', uid: 'u', gid: 'g1', sb: { rpc: async (fn, a) => { appels.push([fn, a]); const r = reponses[fn]; return r instanceof Error ? { error: { message: r.message } } : { data: typeof r === 'function' ? r(a) : r === undefined ? {} : r }; } },
      saveOffre: async p => { gardes.push(p); }, offrePublique: async id => ({ id, ancien: true }), repondreSansCompte: async () => { if (reponses.ancien) throw new Error(reponses.ancien); } },
    ok: ({ data, error }) => { if (error) throw new Error(error.message); return data; }, L: { norm: s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() }, dix: n => String(n || '').replace(/\D/g, '').slice(-10),
    court: n => n.replace(/^Club de golf /, ''), prenomDe: n => n.split(' ')[0], monNomDans: () => 'Alice Roy', lienOffre: x => 'https://beta.lefanion.ai/?offre=' + x.id, fmtDate: () => 'samedi', canOrganize: () => compte, monCoin: x => x.groupId === 'g1',
    BETA: beta, smsService: async () => smsPret, refuseTexto: p => stop.includes(p.id), retenirStop: () => 0, openSms: async (n, t) => { if (rate) return false; textos.push([n, t]); }, toast: t => toasts.push(t), esc: x => String(x), offreReps: () => [], render: () => 0, openSheet: () => 0, closeSheet: () => 0, commencer: () => 0,
    $: () => ({ hidden: true }), document: { addEventListener: () => 0 }, location: { search: '?offre=off1', pathname: '/', hash }, history: { state: null, replaceState: (a, b, u) => adresses.push(u) },
    sessionStorage: { getItem: k => ses[k] || null, setItem: (k, v) => { ses[k] = v; } }, navigator: { clipboard: { writeText: async t => { env.copie = t; } } } };
  const f = new Function(...Object.keys(env), code + '\n;return { lireJeton, chargerInvitation, repondreInvitation, envoyerLien, copierLien, invitesPerso, liensPermis, chargerEnvois, motEnvoi, lienMortHtml, lienPiedHtml, idsInvites, ficheDe, nomsInvites, garderInvites, invitesAChoisir, liensBoutonHtml, lienCommun };')(...Object.values(env));
  return { ...f, S, gardes, appels, textos, adresses, toasts, ses, env };
}
(async () => {
  let m = monter({ hash: '#i=' + J, compte: false, reponses: { invitation_voir: { ok: true, nom: 'Marc Côté', textos: true, offre: { id: 'off1' } }, invitation_repondre: { ok: true, cle: 'rep_marc-cote' } } });
  egal('jeton lu', m.S.inviteJeton, J); egal('retiré de l’adresse', m.adresses, ['/?offre=off1']); egal('gardé pour l’onglet', m.ses['fanion.lien.off1'], J);
  egal('la partie', await m.chargerInvitation('off1'), { id: 'off1' }); egal('le nom vient de la base', m.S.inviteNom, 'Marc Côté');
  egal('réponse', [await m.repondreInvitation(o, 'Luc', 'rep_luc', { name: 'Luc', dates: [DT] }), m.appels[1][0], m.appels[1][1].p_jeton], ['rep_marc-cote', 'invitation_repondre', J]);
  egal('peut arrêter les textos', /data-oarret/.test(m.lienPiedHtml()), true);
  m = monter({ garde: { 'fanion.lien.off1': J }, compte: false }); egal('rechargement', m.S.inviteJeton, J);
  for (const h of ['', '#i=abc', '#autre', '#i=' + J + 'x']) egal('pas un jeton : ' + h.slice(0, 8), monter({ hash: h, compte: false }).S.inviteJeton, '');
  m = monter({ compte: false }); egal('ancien lien', await m.chargerInvitation('off1'), { id: 'off1', ancien: true }); egal('ancienne réponse', await m.repondreInvitation(o, 'Luc', 'rep_luc', {}), 'rep_luc');
  m = monter({ compte: false, reponses: { ancien: 'lien_personnel' } }); egal('ancien lien, joueur au lien personnel', await m.repondreInvitation(o, 'Luc', 'rep_luc', {}).catch(e => /son propre lien/.test(e.message)), true);
  m = monter({ hash: '#i=' + J, compte: false, reponses: { invitation_voir: { ok: false, raison: 'lien_invalide' } } }); egal('lien remplacé', [await m.chargerInvitation('off1'), /ne marche plus/.test(m.lienMortHtml())], [null, true]);
  m = monter({ hash: '#i=' + J, compte: false, reponses: { invitation_voir: { ok: true, nom: 'Marc', offre: { id: 'autre' } } } }); egal('jeton d’une autre partie', await m.chargerInvitation('off1'), null);
  m = monter({ hash: '#i=' + J, compte: false, reponses: { invitation_voir: new Error('réseau') } }); egal('panne', [await m.chargerInvitation('off1'), /connexion/.test(m.lienMortHtml())], [null, true]);
  m = monter({ hash: '#i=' + J, compte: false, reponses: { invitation_repondre: { ok: false, raison: 'foursomes' } } }); egal('foursomes formés', await m.repondreInvitation(o, 'Marc', 'k', {}).catch(e => /Continuer/.test(e.message)), true);
  const app = (x, fn) => (x.appels.find(a => a[0] === fn) || [])[1], vide = { inv_etat: [] };
  const inv = { ...vide, inv_inviter: { jeton: J, arret: false }, inv_noter_envoi: { ok: true } };
  m = monter({ beta: true, reponses: inv }); egal('les invités, sans moi ni les inconnus', m.invitesPerso(o).map(p => p.id), ['p1', 'p2', 'p3']);
  egal('envoi', await m.envoyerLien(o, m.S.players[1]), true); egal('un seul numéro, son lien', [m.textos[0][0], m.textos[0][1].endsWith('?offre=off1#i=' + J)], [['5145550101'], true]);
  egal('membre et cellulaire', [app(m, 'inv_inviter').p_membre, app(m, 'inv_inviter').p_tel, app(m, 'inv_inviter').p_questions, app(m, 'inv_noter_envoi').p_canal], ['off1:p1', '+15145550101', {}, 'texto']);
  m = monter({ reponses: inv }); await m.envoyerLien(o, m.S.players[1]); egal('par Messages', app(m, 'inv_noter_envoi').p_canal, 'sms'); egal('rien à effacer', app(m, 'inv_retirer'), undefined);
  m = monter({ reponses: inv, rate: true }); egal('premier envoi raté : effacé', [await m.envoyerLien(o, m.S.players[1]), app(m, 'inv_retirer').p_membre, app(m, 'inv_retirer').p_effacer], [false, 'off1:p1', true]);
  m = monter({ reponses: { ...inv, inv_etat: [{ membre: 'off1:p1', envoyee_le: 'x' }] }, rate: true }); egal('renvoi raté : l’invitation reste', [await m.envoyerLien(o, m.S.players[1]), app(m, 'inv_retirer')], [false, undefined]);
  m = monter({ reponses: { ...inv, inv_etat: new Error('réseau') }, rate: true }); egal('état inconnu : rien d’effacé', [await m.envoyerLien(o, m.S.players[1]), app(m, 'inv_retirer')], [false, undefined]);
  m = monter({ reponses: inv, stop: ['p1'] }); egal('STOP connu', [await m.envoyerLien(o, m.S.players[1]), m.appels.length, m.textos.length], [false, 0, 0]);
  m = monter({ reponses: { ...vide, inv_inviter: { jeton: J, arret: true } } }); egal('STOP appris de la base', [await m.envoyerLien(o, m.S.players[1]), m.textos.length], [false, 0]);
  m = monter({ reponses: inv }); await m.copierLien(o, m.S.players[3]); egal('copie, sans cellulaire', [m.env.copie, m.appels[0][1].p_tel, m.textos.length], ['https://beta.lefanion.ai/?offre=off1#i=' + J, null, 0]);
  m = monter({ reponses: { inv_etat: [{ membre: 'off1:p1', envoyee_le: 'x', vu_le: 'y' }, { membre: 'off1:p2', envoyee_le: 'x' }] } }); await m.chargerEnvois(o); egal('l’état', [m.motEnvoi(o, 'Marc Côté'), m.motEnvoi(o, 'Luc'), m.motEnvoi(o, 'Sans Tel')], ['Lien ouvert', 'Lien envoyé', '']);
  egal('partie passée', m.liensPermis({ ...o, dates: [1] }), false); egal('partie d’un autre', m.liensPermis({ ...o, groupId: 'g2' }), false);
  // Qui est invité : la fiche, jamais le nom seul
  m = monter({ reponses: inv }); const et = { ...o, etiquette: { id: 'e' } }, ids = x => m.idsInvites({ ...o, ...x });
  egal('tout le groupe', ids({ invites: ['Luc'] }), undefined); egal('étiquette', ids({ etiquette: { id: 'e' }, invitesIds: ['p2'] }), ['p2']); egal('« On remet ça? »', ids({ suiteDe: 'x', invitesIds: ['p1', 'p2'] }), ['p1', 'p2']);
  egal('personne à joindre', [ids({ suiteDe: 'x' }), ids({ etiquette: { id: 'e' }, invitesIds: ['parti'] })], [['personne'], ['personne']]);
  egal('ancienne ronde : aucun lien, il faut choisir', [m.invitesPerso(et).length, m.invitesAChoisir(et), m.liensBoutonHtml(et), await m.envoyerLien(et, m.S.players[1]), m.textos.length, m.appels.length], [0, true, 'CHOISIR', false, 0, 0]);
  const neuve = { ...et, invitesIds: ['p0', 'p1'] }; egal('fiches connues : seulement elles', [m.invitesPerso(neuve).map(p => p.id), m.invitesAChoisir(neuve), await m.envoyerLien(neuve, m.S.players[2])], [['p1'], false, false]);
  m.S.players.push({ id: 'p9', name: 'Luc', phone: '5145550109' }); egal('deux Luc : la fiche invitée', [m.ficheDe({ ...et, invitesIds: ['p9'] }, 'Luc').id, m.nomsInvites({ ...et, invitesIds: ['p9'] })], ['p9', ['Luc']]);
  const vieille = { ...et }; await m.garderInvites(vieille, new Set(['p9'])); egal('le choix est gardé, avec l’organisateur', [m.gardes[0].invitesIds, m.gardes[0].invites, m.idsInvites(vieille), m.invitesAChoisir(vieille), m.textos.length], [['p0', 'p9'], ['Alice Roy', 'Luc'], ['p0', 'p9'], false, 0]);
  egal('partie passée : rien à choisir', m.invitesAChoisir({ ...et, dates: [1] }), false);
  // Le lien commun d'une relance : dit d'utiliser son propre lien à qui en a un, ou quand on ne le sait pas
  const mention = 'https://beta.lefanion.ai/?offre=off1 (si tu as reçu ton propre lien, réponds avec celui-là)', nu = 'https://beta.lefanion.ai/?offre=off1', J1 = [{ id: 'p1' }], J2 = [{ id: 'p2' }];
  m = monter({ reponses: { inv_etat: [{ membre: 'off1:p1', envoyee_le: 'x' }] } }); egal('état pas chargé', m.lienCommun(o, J2), mention);
  await m.chargerEnvois(o); egal('avec et sans lien personnel', [m.lienCommun(o, J1), m.lienCommun(o, J2), m.lienCommun(o, [...J2, ...J1])], [mention, nu, mention]); egal('aucun lien refait', m.appels.map(a => a[0]), ['inv_etat']);
  m = monter({ reponses: { inv_etat: new Error('réseau') } }); await m.chargerEnvois(o); egal('état en panne', m.lienCommun(o, J2), mention);
  // L'app ne promet aucun envoi automatique tant que le service n'est pas branché
  egal('rappels automatiques débranchés', /const RAPPELS_AUTO = false;/.test(lf), true);
  for (const [t, attendu] of [['ouvert', /tu pourras toucher « Relancer »/], ['fini', /Pour relancer les joueurs, touche « Relancer »/]]) {
    const e = { RAPPELS: [{ k: 'veille', quand: () => 9e15 }], RAPPELS_AUTO: false, etatOffre: () => ({ phase: t, ouvert: t === 'ouvert' }), canOrganize: () => true, monCoin: () => true, incomplet: () => true, esc: String, titreDates: () => '', fmtName: () => '', court: String, tertreTexte: () => '', etatTexte: () => '', dateHtml: () => '', fmtHeure: String };
    const h = new Function(...Object.keys(e), entre('  function invitationHtml(o) {', '  const offresActives =') + '\nreturn invitationHtml;')(...Object.values(e))({ id: 'x', course: 'T', dates: [DT], rappels: ['veille'], relanceH: 24 });
    egal('phrase, ' + t, [attendu.test(h), /Prochain rappel|tes joueurs auront/.test(h)], [true, false]);
  }
  const rd = fs.readFileSync(path.join(__dirname, '../src/golf/ronde.js'), 'utf8').replace(/\r/g, ''), phrase = new Function('RAPPELS_AUTO', rd.slice(rd.indexOf('  function phraseRelance('), rd.indexOf('  function ongletInvites(')) + '\nreturn phraseRelance;')(false), futur = Date.now() + 1e7;
  egal('page de la ronde', [phrase({ relanceH: 24, deadline: 1 }, true), phrase({ relanceH: 24, deadline: futur }, false).includes('ils auront 24 h'), phrase({ relanceH: 0, deadline: futur }, false), phrase({ relanceH: 24, deadline: 1 }, false)], ['Pour relancer les joueurs, touche « Relancer ». ', true, '', '']);
  // « On remet ça? » : coché d'avance seulement si c'est sûrement la même fiche
  const rs = fs.readFileSync(path.join(__dirname, '../src/golf/remet.js'), 'utf8').replace(/\r/g, ''), brouillon = (players, sortie) => { const e = { S: { players }, L: m.env.L, idsConnus: x => Array.isArray(x.invitesIds), finCell: () => 'fin', remetDate: d => d + 7 * 864e5, localIso: d => new Date(d).toISOString().slice(0, 16) };
    return new Function(...Object.keys(e), rs.slice(rs.indexOf('  function remetBrouillon('), rs.indexOf('  function carteRemet(')) + '\nreturn remetBrouillon;')(...Object.values(e))({ o: { id: 'v', course: 'T', deadline: DT - 1e6, ...sortie }, dt: DT, oui: ['Luc', 'Parti'], autres: ['Marc'] }).remet; };
  const luc = { id: 'p2', name: 'Luc' }, marc = { id: 'p1', name: 'Marc' };
  egal('remet : le même Luc', brouillon([luc, marc], { invitesIds: ['p1', 'p2'] }).coches, ['p2']); egal('remet : un nouveau Luc n’est pas coché', brouillon([{ id: 'n', name: 'Luc' }, marc], { invitesIds: ['p1', 'p2'] }).coches, []);
  egal('remet : deux Luc, aucun coché', [brouillon([luc, { id: 'n', name: 'Luc' }], {}).coches, brouillon([luc, { id: 'n', name: 'Luc' }], {}).lignes.length], [[], 4]);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})();
