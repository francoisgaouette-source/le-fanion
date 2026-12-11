  // =====================================================================
  // La visite guidée (Francois, 11 décembre 2026) : à l'arrivée sur le bêta, Samuel fait le tour des VRAIS écrans en cinq étapes,
  // en commençant comme organisateur. Elle tourne dans sa propre page (?visite=1), où tout vit en mémoire : VISITE (entete.js) coupe
  // l'enregistrement sur l'appareil, la base de données et les appels au serveur. Rien ne s'écrit, rien ne part ; la page d'après
  // repart à neuf. Seul « fanion.visite » est gardé sur l'appareil : { uid, moi, amis, etape, etat: '' | 'finie' | 'passee' | 'invite' }.
  // Lancée par beta.js après la connexion ; revue par « Plus » ou par la pastille BÊTA.
  // =====================================================================
  const visiteLue = () => { try { return JSON.parse(localStorage.getItem('fanion.visite') || '{}') || {}; } catch (e) { return {}; } };
  const visiteNoter = x => { try { localStorage.setItem('fanion.visite', JSON.stringify({ ...visiteLue(), ...x })); } catch (e) { } };
  function ouvrirVisite(x) { visiteNoter({ ...(x || {}), etat: '', etape: (x && x.etape) || 1 }); location.href = location.pathname + '?visite=1'; }
  window.VisiteFanion = { etat: visiteLue, noter: visiteNoter, ouvrir: ouvrirVisite };
  // « Créer ma vraie partie » (?creer=1) : le vrai écran de création, selon ce que la personne a le droit de faire
  function creerVraie() {
    history.replaceState(null, '', location.pathname);
    if (canOrganize()) { go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null }); nouvelleInvitation(); } else go('setup');
  }

  // ---------- Le monde de la visite (en mémoire) ----------
  const V_TERRAIN = { id: 'visite-versant', name: 'Centre de golf Le Versant – Versant 2', city: 'Terrebonne',
    holes: [[5, 11], [4, 9], [4, 5], [3, 17], [4, 1], [3, 13], [4, 15], [4, 3], [5, 7], [3, 18], [4, 8], [3, 12], [5, 4], [4, 16], [4, 14], [5, 10], [3, 6], [4, 2]].map(([par, si]) => ({ par, si })),
    tees: [{ name: 'Onyx', rating: 70.2, slope: 125 }] };
  // Qui gagne chaque trou, du 1 au 15 (-1 : égalité) ; au 16 : les scores des trois autres
  const V_GAGNANTS = [1, 0, 2, 1, 3, 0, 1, 0, 2, 1, 0, 3, 2, 1, -1], V_16 = [null, 5, 6, 5];
  let V = null;
  function visitePreparer() {
    const t = visiteLue(), J = fpJoueurs(t.moi, t.moi ? t.amis : []);
    const refus = FP_EXEMPLES.find(x => !J.some(j => L.norm(j.nom) === L.norm(x)));   // celui qui dit non est toujours un prénom d'exemple
    V = { J, refus, n: i => J[i].nom, etape: Math.min(5, Math.max(1, +t.etape || 1)) };
    const ids = [...J.map(j => j.nom), refus].map((nom, i) => ({ id: 'v' + i, name: nom, groupId: 'visite', membre: i !== 3, acct: 'visite', authEmail: 'visite', phone: '514555010' + i, createdAt: 1 }));   // v3 : le remplaçant, pas invité au départ
    ls.set('pelland.group', 'visite'); ls.set('pelland.me', J[0].nom); ls.set('pelland.uid', 'visite');
    ls.set('pelland.groups', { visite: { id: 'visite', name: 'Les joueurs de ' + J[0].nom, owner: 'v0', nPlayers: 5 } });
    ls.set('pelland.mygroups', [{ gid: 'visite', name: 'Visite', playerId: 'v0', playerName: J[0].nom, owner: true }]);
    ls.set('pelland.players', ids); ls.set('pelland.courses', [V_TERRAIN]);
    ls.set('pelland.terrainPrincipal.visite', V_TERRAIN.name);
  }
  const vSommeil = ms => new Promise(r => setTimeout(r, ms));
  const vAttendre = async test => { for (;;) { let x = null; try { x = test(); } catch (e) { } if (x) return x; await vSommeil(150); } };
  const vQuand = dt => { const d = new Date(dt); return d.toLocaleDateString('fr-CA', { weekday: 'long' }) + ' à ' + d.getHours() + ' h' + (d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : ''); };
  // Le jour et l'heure écrits dans la phrase (sans IA) ; à défaut : samedi, 7 h 30. Toujours au moins deux jours plus loin.
  function visitePhrase(texte) {
    const t = L.norm(texte || ''), jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    let j = jours.findIndex(x => t.includes(x)); if (j < 0) j = 6;
    const m = String(texte || '').match(/\b(\d{1,2})\s*[h:]\s*([0-5]\d)?/i), h = m && +m[1] >= 5 && +m[1] <= 20 ? [+m[1], +(m[2] || 0)] : [7, 30];
    const d = new Date(); d.setHours(h[0], h[1], 0, 0); do d.setDate(d.getDate() + 1); while (d.getDay() !== j || d - Date.now() < 2 * 864e5);
    const p = String(texte || '').match(/(\d{1,3})\s*\$/);
    return { dt: d.getTime(), mise: p && +p[1] > 0 && +p[1] <= 20 ? +p[1] : 2 };
  }
  const vDate = dt => { const d = new Date(dt), z = x => String(x).padStart(2, '0'); return { jour: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, heure: `${z(d.getHours())}:${z(d.getMinutes())}` }; };
  function vPartie(finie, mise) {
    const scores = {}; V_GAGNANTS.forEach((w, k) => { const par = V_TERRAIN.holes[k].par;
      scores[k + 1] = [0, 1, 2, 3].map(i => w < 0 ? par + (i > 1 ? 1 : 0) : i === w ? par - (k % 5 === 1 ? 1 : 0) : par + 1 + ((i + k) % 3 === 0 ? 1 : 0)); });
    scores[16] = V_16.slice();
    const g = { id: 'VISITE', groupId: 'visite', ownerUid: 'visite', responsable: 0, createdAt: Date.now(), course: V_TERRAIN, mode: 'bas', format: 'skins', perPoint: mise || 2, stake: 0,
      players: L.buildPlayers(V_TERRAIN, V.J.map(j => ({ name: j.nom, index: 12, tee: 'Onyx' })), 'bas'), currentHole: 16, firstHole: 1, lastHole: 18, scores, events: {}, status: 'en cours' };
    if (finie) vFinir(g);
    return g;
  }
  // Samuel joue les deux derniers trous : égalité au 17, et le 18 va à la personne qui visite
  function vFinir(g) { if (g.scores[16][0] == null) g.scores[16][0] = 5; g.scores[17] = [3, 3, 4, 4]; g.scores[18] = [4, 5, 5, 6]; g.currentHole = 18; g.status = 'terminée'; g.finishedAt = Date.now(); return g; }
  // Qui paie qui : [[de, à, montant]…]
  function vReglement(gains) {
    const doit = gains.map((v, i) => ({ i, v: -v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), recoit = gains.map((v, i) => ({ i, v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), l = [];
    for (const d of doit) for (const r of recoit) { const x = Math.min(d.v, r.v); if (x > 0) { l.push([d.i, r.i, x]); d.v -= x; r.v -= x; } }
    return l;
  }

  // ---------- Le guide : la carte de Samuel, et ce qu'on peut toucher ----------
  // Pendant la visite, seuls la carte et « cible » répondent ; toucher ailleurs fait signe à la carte.
  let vCible = '', vAussi = '', vMarque = null;   // vAussi : ce qui répond aussi, sans être encadré
  function vMontrer() {
    if (!V || !V.carte) return;
    const e = vCible && [...document.querySelectorAll(vCible)].find(x => x.getClientRects().length);
    if (vMarque && vMarque === e) return;
    document.querySelectorAll('.visite-cible').forEach(x => x.classList.remove('visite-cible'));
    vMarque = e || null; if (!e) return;
    e.classList.add('visite-cible');
    e.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  const vViser = c => { vCible = c || ''; vAussi = ''; vMarque = null; vMontrer(); };
  // vDire({ texte, bouton, saisie, cible }) : la promesse se règle quand on touche le bouton de la carte
  function vDire(o) {
    const titre = ['', 'Organise ta partie', 'Invite ta gang', 'Le côté de l’invité', 'Au 16e trou', 'C’est réglé'][V.etape];
    const ex = [...V.J.filter(j => j.exemple).map(j => j.nom), ...(V.etape < 3 ? [V.refus] : [])];
    V.carte.innerHTML = `<div class="vis-haut"><span class="vis-pas" role="img" aria-label="Étape ${V.etape} de 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= V.etape ? 'fait' : ''}"></i>`).join('')}</span><b>${titre}</b><button type="button" class="vis-passer" data-vis-passer>Passer</button></div>
      <div class="vis-sam"><img src="samuel.webp" alt="Samuel" width="44" height="44"><div aria-live="polite">${o.texte}</div></div>
      ${o.saisie ? `<textarea id="visPhrase" rows="3" maxlength="160" aria-label="Ta partie, en une phrase">${esc(o.saisie)}</textarea>` : ''}
      ${o.bouton ? `<button type="button" class="vis-btn" data-vis-ok>${esc(o.bouton)}</button>` : ''}
      <p class="vis-note">Visite : rien n’est envoyé ni gardé.${ex.length ? ` ${esc(fpEt(ex))} : prénom${ex.length > 1 ? 's' : ''} d’exemple.` : ''}</p>`;
    const b = V.carte.querySelector('[data-vis-ok]');
    if (b && !o.saisie) b.focus({ preventScroll: true });
    vViser(o.cible);
    return new Promise(r => { V.ok = r; });
  }
  function vQuitter(etat, ou) { visiteNoter({ etat }); location.href = location.pathname + (ou || ''); }
  function vEtape(n) { V.etape = n; visiteNoter({ etape: n }); window.scrollTo(0, 0); }

  async function vEnregistrer(patch) {
    const o = { ...(await Store.getOffre(V.o.id)), ...patch }; await Store.saveOffre(o); V.o = o;
    S.offres = await Store.listOffres(); if (S.view === 'offre') S.offre = o; render();
  }
  const vReponse = (nom, dt, oui) => ({ ['rep_' + presKey(nom)]: { name: nom, dates: oui ? [dt] : [], non: oui ? [] : [dt], at: Date.now() } });
  // L'invitation telle qu'elle est après l'envoi (aussi quand on reprend au milieu)
  function vInvitation(quand) {
    const d = visitePhrase(''), dt = quand || d.dt; V.mise = V.mise || d.mise;
    return { id: 'visite', groupId: 'visite', course: V_TERRAIN.name, place: '', dates: [dt], deadline: Math.max(Date.now() + 36e5, dt - 14 * 36e5), departs: 1, rappels: [], relanceH: 0, trous: '18', by: V.n(0), createdAt: Date.now(),
      invites: [V.n(0), V.n(1), V.n(2), V.refus], jeux: { [dt]: { format: 'skins', perPoint: V.mise } }, ...vReponse(V.n(0), dt, true) };
  }
  const vFormulaire = (jour, heure, butoir) => { nouvelleInvitation(); Object.assign(S.orgDraft, { departs: 1, deadline: butoir, dates: [jour ? jour + 'T' + heure : ''], course: V_TERRAIN.name }); render(); };

  async function vEtape1() {
    vEtape(1); S.offres = []; go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null });
    const toi = V.n(0) === 'Toi' ? '' : ' ' + esc(V.n(0));
    await vDire({ texte: `<b>Salut${toi} ! Je suis Samuel, ton caddie.</b> On organise ta partie de samedi. Écris-la en une phrase, ou garde la mienne.`,
      saisie: `Samedi à 7 h 30 au Versant avec ${V.n(1)}, ${V.n(2)} et ${V.refus}. On joue aux skins à 2 $.`, bouton: 'Créer ma partie' });
    const d = visitePhrase(($('#visPhrase') || {}).value), q = vDate(d.dt), b = vDate(d.dt - 864e5); V.mise = d.mise; V.dt = d.dt;
    vDire({ texte: '<b>Parfait.</b> Regarde : je remplis la partie pour toi.' });
    vFormulaire('', '', b.jour);
    vViser('#ofCourse'); await vSommeil(900);
    S.orgDraft.dates = [q.jour]; render(); vViser('[data-ofd="0"]'); await vSommeil(900);
    S.orgDraft.dates = [q.jour + 'T' + q.heure]; render(); vViser('[data-ofdeb="0"]'); await vSommeil(900);
    return vEtape2();
  }
  async function vEtape2() {
    vEtape(2);
    if (!S.orgDraft) {   // reprise : le formulaire déjà rempli
      const d = visitePhrase(''), q = vDate(d.dt); V.dt = d.dt; V.mise = d.mise; S.offres = [];
      go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null }); vFormulaire(q.jour, q.heure, vDate(d.dt - 864e5).jour);
    }
    vDire({ texte: `<b>Ta partie est prête : ${esc(vQuand(V.dt))}, au Versant.</b> Touche « Envoyer l’invitation » pour inviter ${esc(fpEt([V.n(1), V.n(2), V.refus]))}.`, cible: '[data-of="envoyer"]' });
    await vAttendre(() => (S.offres || []).length && !S.orgDraft);
    const dt = S.offres[0].dates[0], anc = S.offres[0].id;
    vDire({ texte: '<b>C’est parti.</b> Les réponses rentrent toutes seules…' });
    await Store.deleteOffre(anc); V.o = vInvitation(dt); await Store.saveOffre(V.o); S.offres = await Store.listOffres();
    go('quatuors', { rondeSel: V.o.id + '|' + dt, rondeTab: null, orgDraft: null }); vViser('.org-invites');
    for (const [nom, oui, mot] of [[V.n(1), true, 'J’y serai !'], [V.n(2), true, 'Compte sur moi.'], [V.refus, false, 'Désolé, je suis au chalet.']]) {
      await vSommeil(1700); await vEnregistrer(vReponse(nom, dt, oui));
      vDire({ texte: `<b>${esc(nom)} ${oui ? 'vient' : 'ne vient pas'}.</b> « ${mot} »`, cible: '.org-invites' });
    }
    await vSommeil(2200);
    const l = ls.get('pelland.players', []); l.forEach(p => { p.membre = true; }); ls.set('pelland.players', l); S.players = await Store.listPlayers();
    ls.set('fanion.remplacants.visite', ['v3']);
    await vEnregistrer({ foursomes: { [dt]: [{ joueurs: [V.n(0), V.n(1), V.n(2)], responsable: V.n(0) }] }, remplace: { [dt]: { partants: [V.refus] } } });
    const trouver = { texte: `<b>Il manque une personne.</b> Je te propose ${esc(V.n(3))}. Touche « Trouver un remplaçant ».`, cible: '[data-remplacer]' };
    for (;;) {
      vDire(trouver);
      await vAttendre(() => !$('#sheetWrap').hidden && document.querySelector('#sheet [data-rp]'));
      vDire({ texte: `${esc(V.n(3))} est déjà coché. Touche <b>« Offrir la place »</b>.`, cible: '#sheet [data-ok]' });
      await vAttendre(() => $('#sheetWrap').hidden);
      const x = await Store.getOffre(V.o.id); if ((((x.remplace || {})[dt] || {}).noms || []).length) { V.o = x; break; }
    }
    return vEtape3();
  }
  // Se mettre à la place d'un joueur (0 : soi)
  async function vSuis(i) {
    const l = ls.get('pelland.players', []); l.forEach(p => { p.membre = true; }); ls.set('pelland.players', l); S.players = await Store.listPlayers();
    ls.set('pelland.me', V.n(i)); ls.set('pelland.mygroups', [{ gid: 'visite', name: 'Visite', playerId: 'v' + i, playerName: V.n(i), owner: !i }]); S.myPlayers = await Store.myGroupList();
  }
  async function vEtape3() {
    vEtape(3);
    if (!V.o) {   // reprise : la place déjà offerte
      const o = vInvitation(), dt = o.dates[0];
      V.o = Object.assign(o, vReponse(V.n(1), dt, true), vReponse(V.n(2), dt, true), vReponse(V.refus, dt, false), { foursomes: { [dt]: [{ joueurs: [V.n(0), V.n(1), V.n(2)], responsable: V.n(0) }] }, remplace: { [dt]: { partants: [V.refus], noms: [V.n(3)] } } });
      await Store.saveOffre(o); S.offres = await Store.listOffres();
    }
    const dt = V.o.dates[0];
    await vSuis(3); go('offre', { offreId: V.o.id });
    vDire({ texte: `<b>Voici ce que ${esc(V.n(3))} reçoit.</b> Le texto ouvre cette page. Mets-toi à sa place : touche « Oui ».`, cible: `[data-orep="${dt}|1"]` });
    await vAttendre(() => S.offre && ((S.offre['rep_' + presKey(V.n(3))] || {}).dates || []).length);
    await vDire({ texte: `<b>Un toucher, et c’est fait.</b> ${esc(V.n(3))} a la place : vous êtes quatre. Pas d’appels, pas de chaîne de textos.`, bouton: 'Aller jouer', cible: '.org-monf' });
    await vSuis(0);
    return vEtape4();
  }
  async function vEtape4() {
    vEtape(4); const g = vPartie(false, V.mise); S.historyList = []; await Store.saveGame(g); openGame(g.id); await vAttendre(() => S.game && S.view === 'game');
    const p = g.perPoint, gn = neufGains(g), m = gn.indexOf(Math.max(...gn)), d = v => `${v} $`;
    const demande = { texte: `<b>Vous êtes au 16, aux skins à ${d(p)}.</b> Le plus bas score, s’il est seul, gagne ${d(p)} de chacun. Le 15 a fini égal : ce trou compte double. ${esc(V.n(m))} mène à ${d(gn[m])}, tu es à ${d(gn[0])}. Touche « Saisir le score ».`, cible: '.saisir-score' };
    for (;;) {
      vDire(demande);
      await vAttendre(() => !$('#sheetWrap').hidden && document.querySelector('#sheet [data-save]'));
      vDire({ texte: `La normale est 5. <b>Choisis ton score</b> : 4 pour gagner ${d(p * 6)}, 5 pour l’égalité.`, cible: '#sheet .as-row:first-child .as-opts' });
      await vAttendre(() => $('#sheetWrap').hidden || document.querySelector('#sheet .as-n[data-p="0"][aria-pressed="true"]'));
      vDire({ texte: 'Touche <b>« Enregistrer »</b> et regarde l’argent bouger.', cible: '#sheet [data-save]' }); vAussi = '#sheet .as-row:first-child .as-opts';
      await vAttendre(() => $('#sheetWrap').hidden);
      if (S.game && L.getScore(S.game, 16, 0) != null) break;
    }
    const a = neufGains(S.game), gagne = a[0] > gn[0], perd = a[0] < gn[0];
    await vDire({ texte: `<b>${gagne ? `Tu gagnes ${d(p * 6)} !` : perd ? `${esc(V.n(a.findIndex((x, i) => x > gn[i])))} gagne le trou.` : 'Égalité : l’argent passe au 17.'}</b> Tu es à ${fpArgent(a[0])}. Je compte tout, et tout le monde le voit.`, bouton: 'Finir la partie', cible: '.leader-box' });
    V.partie = JSON.parse(JSON.stringify(S.game));
    return vEtape5();
  }
  async function vEtape5() {
    vEtape(5); const g = V.partie ? vFinir(V.partie) : vPartie(true, V.mise); S.historyList = []; await Store.saveGame(g); openGame(g.id);
    await vAttendre(() => S.game && S.game.status === 'terminée' && S.view === 'game'); window.scrollTo(0, 0);
    const gn = neufGains(g), l = vReglement(gn);
    await vDire({ texte: `<b>${gn[0] > 0 ? `Tu finis à ${fpArgent(gn[0])} !` : 'La partie est finie.'}</b> ${l.map(([x, y, v]) => x === 0 ? `Tu dois ${v} $ à ${esc(V.n(y))}` : `${esc(V.n(x))} ${y === 0 ? `te doit ${v} $` : `doit ${v} $ à ${esc(V.n(y))}`}`).join(', ')}. Pas de calcul, pas de chicane.`, bouton: 'Créer ma vraie partie', cible: '.r19-argent' });
    vQuitter('finie', '?creer=1');
  }
  function demarrerVisite() {
    document.title = 'Visite du Fanion'; document.body.classList.add('visite');
    V.carte = document.createElement('section'); V.carte.id = 'visite'; V.carte.setAttribute('aria-label', 'Visite guidée'); document.body.appendChild(V.carte);
    const h = () => document.documentElement.style.setProperty('--vis-h', V.carte.offsetHeight + 'px'); new ResizeObserver(h).observe(V.carte);
    Voice.say = () => { };
    const permis = e => e.target.closest && (e.target.closest('#visite') || (vCible && e.target.closest(vCible)) || (vAussi && e.target.closest(vAussi)));
    const garde = e => {
      if (permis(e)) { const ok = e.target.closest('[data-vis-ok]'), pa = e.target.closest('[data-vis-passer]');
        if (e.type === 'click' && pa) vQuitter('passee'); else if (e.type === 'click' && ok) { const f = V.ok; V.ok = null; if (f) f(); } return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.type === 'click') { V.carte.classList.remove('vis-ici'); void V.carte.offsetWidth; V.carte.classList.add('vis-ici'); }
    };
    window.addEventListener('click', garde, true); window.addEventListener('submit', garde, true);
    window.addEventListener('keydown', e => { if (/^(Tab|Shift|Arrow|Page|Home|End)/.test(e.key) || e.ctrlKey || e.metaKey) return; if (!permis(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    setInterval(vMontrer, 250);
    [0, vEtape1, vEtape2, vEtape3, vEtape4, vEtape5][V.etape]().catch(e => { console.error(e); V.ok = null; vDire({ texte: 'La visite s’est arrêtée. Touche « Passer » pour aller à l’app.' }); });
  }
  if (VISITE) visitePreparer();
