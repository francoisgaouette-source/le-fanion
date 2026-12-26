#!/usr/bin/env node
/* Le lien personnel d'un joueur (golf/organiser.js) : fausse base, faux téléphone, numéros inventés. node outils/tests-invitation.js */
'use strict';
const fs = require('fs'), path = require('path');
let ok = 0, ko = 0; const egal = (nom, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A === B) ok++; else { ko++; console.error(`ÉCHEC ${nom} : ${A} au lieu de ${B}`); } };
const src = fs.readFileSync(path.join(__dirname, '../src/golf/organiser.js'), 'utf8'), code = src.slice(src.indexOf('  const jetonDuLien'));
const J = 'a'.repeat(64), DT = Date.now() + 5 * 864e5, o = { id: 'off1', groupId: 'g1', course: 'Club de golf Le Versant', dates: [DT], invites: ['Alice Roy', 'Marc Côté', 'Luc', 'Sans Tel', 'Parti'] };
function monter({ hash = '', garde = {}, reponses = {}, smsPret = false, beta = false, stop = [], compte = true, rate = false } = {}) {
  const appels = [], textos = [], adresses = [], toasts = [], ses = { ...garde };
  const S = { sansCompte: !compte, players: [{ id: 'p0', name: 'Alice Roy', phone: '5145550100' }, { id: 'p1', name: 'Marc Côté', phone: '514 555-0101' }, { id: 'p2', name: 'Luc', phone: '5145550102' }, { id: 'p3', name: 'Sans Tel' }] };
  const env = { S, Store: { mode: 'cloud', uid: 'u', gid: 'g1', sb: { rpc: async (fn, a) => { appels.push([fn, a]); const r = reponses[fn]; return r instanceof Error ? { error: { message: r.message } } : { data: typeof r === 'function' ? r(a) : r === undefined ? {} : r }; } },
      offrePublique: async id => ({ id, ancien: true }), repondreSansCompte: async () => { if (reponses.ancien) throw new Error(reponses.ancien); } },
    ok: ({ data, error }) => { if (error) throw new Error(error.message); return data; }, L: { norm: s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() }, dix: n => String(n || '').replace(/\D/g, '').slice(-10),
    court: n => n.replace(/^Club de golf /, ''), prenomDe: n => n.split(' ')[0], monNomDans: () => 'Alice Roy', lienOffre: x => 'https://beta.lefanion.ai/?offre=' + x.id, fmtDate: () => 'samedi', canOrganize: () => compte, monCoin: x => x.groupId === 'g1',
    BETA: beta, smsService: async () => smsPret, refuseTexto: p => stop.includes(p.id), retenirStop: () => 0, openSms: async (n, t) => { if (rate) return false; textos.push([n, t]); }, toast: t => toasts.push(t), esc: x => String(x), offreReps: () => [], render: () => 0, openSheet: () => 0, closeSheet: () => 0, commencer: () => 0,
    $: () => ({ hidden: true }), document: { addEventListener: () => 0 }, location: { search: '?offre=off1', pathname: '/', hash }, history: { state: null, replaceState: (a, b, u) => adresses.push(u) },
    sessionStorage: { getItem: k => ses[k] || null, setItem: (k, v) => { ses[k] = v; } }, navigator: { clipboard: { writeText: async t => { env.copie = t; } } } };
  const f = new Function(...Object.keys(env), code + '\n;return { lireJeton, chargerInvitation, repondreInvitation, envoyerLien, copierLien, invitesPerso, liensPermis, chargerEnvois, motEnvoi, lienMortHtml, lienPiedHtml };')(...Object.values(env));
  return { ...f, S, appels, textos, adresses, toasts, ses, env };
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
  // Qui reçoit les notifications d'une invitation
  const bout = src.slice(src.indexOf('  const PERSONNE ='), src.indexOf('  const inscrits =')), ids = x => new Function('S', 'L', bout + '\n;return idsInvites;')({ players: m.S.players }, m.env.L)(x);
  egal('tout le groupe', ids({ invites: ['Luc'] }), undefined); egal('étiquette', ids({ etiquette: { id: 'e' }, invites: ['Luc'] }), ['p2']); egal('« On remet ça? »', ids({ suiteDe: 'x', invites: ['Marc Cote', 'Luc'] }), ['p1', 'p2']);
  egal('liste introuvable : personne', [ids({ suiteDe: 'x' }), ids({ etiquette: { id: 'e' } })], [['personne'], ['personne']]);
  console.log(`${ok} tests réussis${ko ? `, ${ko} échecs` : '.'}`); process.exit(ko ? 1 : 0);
})();
