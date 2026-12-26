  // =====================================================================
  // Organiser des parties (demande de Francois, 2 décembre 2026). Le déroulement :
  //  1. L'organisateur propose un terrain et une ou plusieurs dates (chaque date = une partie), le nombre de foursomes
  //     réservés par date, une date butoir, des rappels et le délai de relance.
  //  2. Les joueurs de l'organisateur (« Mes joueurs ») sont invités (notification et texto) et répondent Oui ou Non à chaque date ; tout le monde voit en direct
  //     qui vient (l'écran se met à jour tout seul).
  //  3. À la date butoir, si une date n'a pas des foursomes complets (ex. 11 inscrits), les joueurs sont relancés : ils ont le
  //     délai choisi par l'organisateur pour s'ajouter. Ensuite, on peut encore s'ajouter à la dernière minute s'il reste
  //     de la place.
  //  4. L'organisateur forme les foursomes, nomme un responsable par foursome, choisit le jeu, les montants et, s'il le
  //     veut, un jeu de plus (Snake, Junk, Bingo Bango Bongo). Les joueurs sont prévenus.
  //  5. Le jour venu, le responsable touche « Commencer la partie » : la carte de pointage est déjà remplie.
  // Aucun rappel ni relance ne part tout seul pour l'instant (RAPPELS_AUTO) : le service qui les enverrait n'est pas branché ; ici, l'organisateur peut aussi
  // les envoyer lui-même. Les données restent dans la table « offres » (champ data), avec les anciens champs.
  // =====================================================================
  // Tant que c'est false, l'app ne promet aucun envoi automatique et ne propose pas de rappels (26 décembre 2026). Mettre true en branchant le service.
  const RAPPELS_AUTO = false;
  const RAPPELS = [
    { k: 'j3', nom: '3 jours avant la date butoir', quand: o => o.deadline - 3 * 864e5 },
    { k: 'veille', nom: 'La veille de la date butoir', quand: o => o.deadline - 864e5 },
    { k: 'matin', nom: 'Le matin de la date butoir (8 h)', quand: o => { const d = new Date(o.deadline); d.setHours(8, 0, 0, 0); return d.getTime(); } },
  ];
  const RELANCES = [[0, 'Ne pas relancer'], [6, '6 heures'], [12, '12 heures'], [24, '24 heures'], [48, '48 heures']];
  const court = n => String(n || '').replace(/^Club de golf /i, '');
  // Une invitation de mon propre coin (je l'organise) ou d'un autre organisateur (j'y réponds seulement)
  const monCoin = o => !o.groupId || o.groupId === Store.gid;
  // Mon nom chez cet organisateur (chacun a pu l'écrire à sa façon)
  function monNomDans(gid) { if (S.sansCompte) return S.inviteNom || ''; const x = (S.myPlayers || []).find(y => y.gid === (gid || Store.gid)); return (x && x.playerName) || ls.get('pelland.me', '') || ''; }
  function offreVisible(o) {
    if (o.type === 'liste') return false;   // les listes du trou d'un coup (listes.js) ne sont pas des invitations
    if (!o.etiquette || !o.invites || monCoin(o)) return true;
    const x = (S.myPlayers || []).find(y => y.gid === o.groupId); if (idsConnus(o) && x && x.playerId) return o.invitesIds.includes(x.playerId);
    const moi = L.norm(monNomDans(o.groupId)); return o.invites.some(n => L.norm(n) === moi);
  }
  // Les joueurs invités (actifs) : tous, ou ceux d'une étiquette
  const invitesDe = etId => (S.players || []).filter(p => !etId || (p.etiquettes || []).includes(etId));
  // Qui est invité (Francois, 26 décembre 2026) : la fiche exacte de chaque joueur (o.invitesIds), jamais son nom seul. Un nouvel Alex, ou un
  // joueur renommé Alex, ne reçoit donc rien de ce qui était pour l'ancien. Les réponses (rep_…) restent par nom : un lot à part.
  // Limitée : une étiquette, ou les joueurs cochés dans « On remet ça? ». Sinon, la ronde est ouverte à tout le groupe.
  const PERSONNE = 'personne', limitee = o => !!(o.etiquette || o.suiteDe), idsConnus = o => Array.isArray(o.invitesIds);
  // Les fiches invitées ; null = ancienne ronde limitée, sans fiches enregistrées : rien ne part tant que l'organisateur n'a pas choisi
  const joueursInvites = o => !limitee(o) ? (S.players || []) : idsConnus(o) ? (S.players || []).filter(p => o.invitesIds.includes(p.id)) : null;
  const ficheDe = (o, nom) => (joueursInvites(o) || []).find(p => L.norm(p.name || '') === L.norm(nom));
  const nomsInvites = o => limitee(o) && idsConnus(o) && monCoin(o) ? joueursInvites(o).map(p => p.name) : o.invites || null;
  const estMoi = (o, p) => { const x = (S.myPlayers || []).find(y => y.gid === (o.groupId || Store.gid)); return x && x.playerId ? p.id === x.playerId : L.norm(p.name || '') === L.norm(monNomDans(o.groupId)); };
  // Pour les notifications. undefined = tout le groupe ; personne à joindre = [PERSONNE] (pour le serveur, une liste vide veut dire tout le groupe)
  const idsInvites = o => { if (!limitee(o)) return undefined; const l = (joueursInvites(o) || []).map(p => p.id); return l.length ? l : [PERSONNE]; };
  const inscrits = (o, dt) => offreReps(o).filter(r => (r.dates || []).includes(dt)).sort((a, b) => (a.at || 0) - (b.at || 0)).map(r => r.name);
  const placesDe = o => (+o.departs || 0) * 4;   // 0 : pas de limite (anciennes offres)
  function etatOffre(o, now = Date.now()) {
    const relance = o.relance && now < o.relance.fin;
    const phase = now < o.deadline ? 'ouvert' : relance ? 'relance' : 'ferme';
    return { phase, ouvert: phase !== 'ferme', relance };
  }
  // Places encore libres pour une date : jusqu'au nombre de foursomes réservés ; sans limite, de quoi compléter le dernier foursome
  function placesLibres(o, dt) { const n = inscrits(o, dt).length, p = placesDe(o); return p ? Math.max(0, p - n) : (4 - n % 4) % 4; }
  const incomplet = (o, dt) => { const n = inscrits(o, dt).length; return n > 0 && n % 4 !== 0 && (!placesDe(o) || n < placesDe(o)); };
  const fmtHeure = ms => new Date(ms).toLocaleString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(' h 00', ' h').replace(/(\d+):(\d+)/, '$1 h $2');
  const lienOffre = o => `${location.origin + location.pathname}?offre=${o.id}`;

  // Les tertres : l'organisateur choisit le même pour tous, ou chaque joueur choisit le sien en répondant Oui (demande de Francois, 3 décembre 2026)
  const teesDu = nom => ((S.courses.find(x => x.name === nom) || {}).tees || []).map(t => t.name);
  const tertreDe = (o, nom) => { if (o.tertreChoix !== 'joueur') return o.tertre || ''; const r = offreReps(o).find(x => L.norm(x.name || '') === L.norm(nom || '')); return (r && r.tertre) || ''; };
  const tertreTexte = o => o.tertreChoix === 'joueur' ? 'chaque joueur choisit son tertre' : o.tertre ? 'tertre ' + o.tertre : '';
  // Le joueur dit Oui : on lui demande son tertre
  function choisirTertre(o, dt) {
    const me = monNomDans(o.groupId), moiJ = (S.players || []).find(x => L.norm(x.name) === L.norm(me)), avant = (o['rep_' + presKey(me)] || {}).tertre || (moiJ && moiJ.tertreDefaut), tees = (o.tertres && o.tertres.length) ? o.tertres : teesDu(o.course);
    if (!tees.length) return enregistrerReponse(dt, true);
    openSheet(`<h3>Quel tertre ?</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))}. Choisis ton tertre pour dire Oui.</p>
      <div class="seg org-tees">${tees.map(t => `<button type="button" data-ttee="${esc(t)}" aria-pressed="${t === avant}"><b>${esc(t)}</b></button>`).join('')}</div>
      <div class="row"><button class="btn ghost small" type="button" data-tannuler>Annuler</button></div>`, sh => {
      sh.querySelectorAll('[data-ttee]').forEach(b => b.onclick = () => { closeSheet(); enregistrerReponse(dt, true, b.dataset.ttee); });
      sh.querySelector('[data-tannuler]').onclick = closeSheet;
    });
  }

  // ---------- Le formulaire de l'organisateur ----------
  // Le terrain principal (demande de Francois, 3 décembre 2026) : celui qu'on utilise tout le temps, choisi d'avance
  // dans chaque nouvelle invitation ; on peut en prendre un autre en tout temps. Gardé dans la fiche de l'organisateur
  // (table joueurs, champ data) pour le retrouver sur tous ses appareils, et sur cet appareil.
  // Depuis le 6 décembre 2026, il se choisit seulement dans le Profil (décision de Francois) ; l'ancien choix gardé sur
  // l'appareil sert encore à qui n'a pas de fiche de joueur.
  const terrainPrincipal = () => { const moi = (S.players || []).find(p => p.id === meId()), t = (moi ? moi.terrainPrincipal : ls.get('pelland.terrainPrincipal.' + Store.gid, '')) || '';
    return S.courses.some(c => c.name === t) ? t : ''; };
  // Invitation pour une compétition (demande de Francois, 4 décembre 2026) : le même déroulement que pour une partie
  // (terrain, dates, date butoir, réponses Oui / Non en direct), avec le format de la compétition (comp). À la date butoir,
  // « Préparer la compétition » ouvre la compétition avec les inscrits, pour former les équipes.
  const FMT_COMP = () => COMP_INFO.filter(x => x.ready);
  function nouvelleInvitation(comp) {
    const dl = new Date(Date.now() + 3 * 864e5);
    S.orgDraft = { ...(comp ? { comp: FMT_COMP()[0].f } : {}), etiquette: '', course: terrainPrincipal() || (S.courses[0] || {}).name || '', place: '', dates: [''], du: '', au: '', departs: 2, deadline: dl.toISOString().slice(0, 10), heure: '18:00', rappels: ['veille', 'matin'], relanceH: 24, trous: '18', tchoix: 'org', tee: '' };
    render();
  }
  function formulaireHtml(f) {
    return `<section class="card org-form"><h2>Nouvelle invitation</h2>${f.comp ? '' : '<button class="btn ghost small" type="button" data-resa>Coller</button>'}
      ${f.comp ? `<label>Format<select id="ofFmt">${FMT_COMP().map(x => `<option value="${x.f}" ${x.f === f.comp ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      ${f.remet ? remetChoixHtml(f) : ''}
      ${!f.remet && etiquettes().length ? `<label>Qui inviter<select id="ofEtiq"><option value="">Tous mes joueurs actifs (${invitesDe('').length})</option>${etiquettes().map(x => `<option value="${esc(x.id)}" ${f.etiquette === x.id ? 'selected' : ''}>${esc(x.nom)} (${invitesDe(x.id).length})</option>`).join('')}</select></label>` : ''}
      <label>Terrain<span class="org-terrain-l"><select id="ofCourse">${(() => { const pr = terrainPrincipal(); return [...S.courses].sort((a, b) => (b.name === pr) - (a.name === pr)).map(c => `<option value="${esc(c.name)}" ${c.name === f.course ? 'selected' : ''}>${esc(c.name)}${c.name === pr ? ' ★ principal' : ''}</option>`).join(''); })()}<option value="__autre">＋ Demander un autre terrain…</option></select>
</span></label>
      <div class="lbl">On joue</div>
      <div class="seg holes-seg">${[['18', '18 trous', '1 à 18'], ['front', '9 trous aller', '1 à 9'], ['back', '9 trous retour', '10 à 18']].map(([k, t, r]) => `<button type="button" data-oftrous="${k}" aria-pressed="${(f.trous || '18') === k}"><b>${t}</b><small>Trous ${r}</small></button>`).join('')}</div>
      ${f.comp ? `<div class="lbl">Période de la compétition</div>
      <div class="org-2"><label>Du<input type="date" id="ofDu" value="${esc(f.du || '')}"></label><label>Au<input type="date" id="ofAu" value="${esc(f.au || '')}"></label></div>
      <p class="note">Les joueurs jouent leurs matchs quand ils veulent pendant la période.</p>` : `<div class="lbl">Les parties (une par date)</div>
      ${f.dates.map((d, i) => `<div class="org-dt"><div class="row" style="flex-wrap:nowrap"><input type="date" data-ofd="${i}" value="${esc(String(d || '').slice(0, 10))}" aria-label="Date" style="flex:1;min-width:0"><button class="x" type="button" data-ofdx="${i}" aria-label="Retirer cette date">×</button></div><label class="org-fin"><span>Premier départ</span><input type="time" data-ofdeb="${i}" value="${esc(String(d || '').slice(11, 16))}"></label><label class="org-fin"><span>Dernier départ</span><input type="time" data-offin="${i}" value="${esc((f.fins || [])[i] || '')}"></label>${d ? dispoTexte(new Date(String(d).length > 11 ? d : String(d).slice(0, 10) + 'T00:00').getTime()) : ''}</div>`).join('')}
      ${f.prix || f.annule ? `<p class="note">${esc(infosResa({ prix: f.prix, annule: f.annule ? new Date(f.annule).getTime() : 0 }).join(' · '))}</p>` : ''}
      <p class="note">« Dernier départ » (facultatif) donne la plage horaire des départs.</p>
      <button class="btn ghost small" type="button" data-of="date">+ Ajouter</button>`}
      <label>Foursomes réservés${f.comp ? '' : ' par date'}<input id="ofDeparts" type="number" inputmode="numeric" min="1" max="20" value="${esc(f.departs)}"></label>
      <p class="note">${f.departs > 0 ? `${f.departs * 4} places${f.comp ? '' : ' par date'}.` : ''}</p>
      <div class="org-2"><label>Date butoir<input type="date" id="ofDeadline" value="${esc(f.deadline)}"></label><label>Heure<input type="time" id="ofHeure" value="${esc(f.heure)}"></label></div>
      ${!RAPPELS_AUTO ? '' : '<div class="lbl">Rappels à ceux qui n’ont pas répondu</div>' + RAPPELS.map(r => `<label class="org-coche"><input type="checkbox" data-ofr="${r.k}" ${f.rappels.includes(r.k) ? 'checked' : ''}> ${r.nom}</label>`).join('')}
      <label>${RAPPELS_AUTO ? 'S’il manque des joueurs à la date butoir, tes joueurs sont relancés et ont :' : 'S’il manque des joueurs à la date butoir, tu pourras toucher « Relancer ». Ils auront :'}<select id="ofRelance">${RELANCES.map(([h, t]) => `<option value="${h}" ${+f.relanceH === h ? 'selected' : ''}>${t}${h ? ' pour répondre' : ''}</option>`).join('')}</select></label>
      <div class="row"><button class="btn sms-btn" type="button" data-of="envoyer">Envoyer</button><button class="btn ghost small" type="button" data-of="annuler">Annuler</button></div></section>`;
  }
  function lireFormulaire() {
    const f = S.orgDraft; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : ''; };
    f.course = v('#ofCourse') || f.course; f.departs = Math.max(1, Math.min(20, parseInt(v('#ofDeparts'), 10) || f.departs || 1));
    if ($('#ofEtiq')) f.etiquette = v('#ofEtiq');
    if (f.remet && document.querySelector('[data-ofremet]')) f.remet.coches = [...document.querySelectorAll('[data-ofremet]')].filter(c => c.checked).map(c => c.value);
    if ($('#ofFmt')) f.comp = v('#ofFmt');
    if ($('#ofDu')) { f.du = v('#ofDu'); f.au = v('#ofAu'); }
    f.deadline = v('#ofDeadline') || f.deadline; f.heure = v('#ofHeure') || f.heure; f.relanceH = +v('#ofRelance');
    // La date, puis le premier départ en dessous (demande de Francois, 3 décembre 2026) : gardés ensemble (« AAAA-MM-JJTHH:MM »)
    document.querySelectorAll('[data-ofd]').forEach(i => { const k = +i.dataset.ofd, deb = document.querySelector(`[data-ofdeb="${k}"]`); f.dates[k] = i.value ? i.value + 'T' + (deb ? deb.value : '') : ''; });
    f.fins = f.fins || []; document.querySelectorAll('[data-offin]').forEach(i => { f.fins[+i.dataset.offin] = i.value; });
    f.rappels = [...document.querySelectorAll('[data-ofr]')].filter(c => c.checked).map(c => c.dataset.ofr);
  }
  async function envoyerInvitation() {
    lireFormulaire(); const f = S.orgDraft;
    // Une compétition se joue sur une période (du … au …) : une seule « date », le début de la période, garde les réponses
    if (f.comp) { if (!f.du || !f.au) return toast('Choisis le début et la fin de la période.'); if (f.au < f.du) return toast('La fin de la période doit être après le début.'); }
    const dates = f.comp ? [new Date(f.du + 'T00:00').getTime()] : f.dates.filter(Boolean).map(x => new Date(x).getTime()).filter(x => !isNaN(x)).sort((a, b) => a - b);
    // Plage horaire : l'heure du dernier départ de chaque date (après le premier départ)
    const plages = {}; f.dates.forEach((x, i) => { const dt = new Date(x).getTime(), fin = (f.fins || [])[i]; if (!x || isNaN(dt) || !fin) return; const debut = new Date(dt).toTimeString().slice(0, 5); if (fin > debut) plages[dt] = fin; });
    if (!f.comp && f.dates.some(x => x && !/T\d\d:\d\d/.test(x))) return toast('Indique le premier départ de chaque date.');
    if (!dates.length) return toast('Ajoute au moins une date.');
    const deadline = new Date(f.deadline + 'T' + (f.heure || '18:00')).getTime();
    if (isNaN(deadline)) return toast('Choisis la date butoir.');
    if (deadline > dates[0]) return toast(f.comp ? 'La date butoir doit être avant le début de la période.' : 'La date butoir doit être avant la première partie.');
    // « On remet ça? » (remet.js) : les joueurs cochés de la sortie d'avant, au lieu d'une étiquette
    const et = f.remet ? null : etiquettes().find(x => x.id === f.etiquette), liste = f.remet ? (S.players || []).filter(p => (f.remet.coches || []).includes(p.id)) : invitesDe(et ? et.id : '');
    if (f.remet && !liste.length) return toast('Coche au moins un joueur.');
    if (et && !liste.length) return toast(`Aucun joueur actif n’a l’étiquette « ${et.nom} ».`);
    const o = { id: Date.now().toString(36), course: f.course, place: '', dates, deadline, departs: f.departs, rappels: RAPPELS_AUTO ? RAPPELS.filter(r => f.rappels.includes(r.k)).map(r => r.k) : [], relanceH: f.relanceH, trous: f.trous || '18', ...(!f.comp && Object.keys(plages).length ? { plages } : {}), tertreChoix: 'joueur', tertres: teesDu(f.course),   // chaque joueur donne son tertre en répondant Oui ; l'organisateur décide dans Préparer
      by: ls.get('pelland.me', '') || '', groupId: Store.gid, createdAt: Date.now(), invites: liste.map(p => p.name), ...(et ? { etiquette: { id: et.id, nom: et.nom } } : {}), ...(f.remet ? { suiteDe: f.remet.de } : {}), ...(!f.comp && f.prix ? { prix: f.prix } : {}), ...(!f.comp && f.annule ? { annule: new Date(f.annule).getTime() } : {}), ...(f.comp ? { comp: { format: f.comp }, periode: { du: f.du, au: f.au } } : {}) };
    // Celui qui organise est inscrit d'office : Oui à chaque date, qu'il peut changer comme tout le monde (Francois, 19 décembre 2026)
    const moi = !f.comp && (monNomDans(Store.gid) || o.by);
    if (moi) { o['rep_' + presKey(moi)] = { name: moi, dates: dates.slice().sort(), non: [], at: Date.now() }; if (!o.invites.some(n => L.norm(n) === L.norm(moi))) o.invites.push(moi); }
    o.invitesIds = (S.players || []).filter(p => liste.includes(p) || (moi && estMoi(o, p))).map(p => p.id);
    try {
      await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); S.orgDraft = null; markStep('offre'); render();
      Push.notify({ title: (o.comp ? 'Nouvelle compétition – ' : 'Nouvelles parties – ') + court(o.course), body: `${o.dates.length > 1 ? o.dates.length + ' dates' : fmtDate(o.dates[0], o)}. Inscris-toi avant le ${fmtHeure(o.deadline)}.`, url: './?offre=' + o.id, tag: 'offre-' + o.id, playerIds: idsInvites(o) });
      // Un lien par joueur ; sans base (essai local) ou pendant la visite du bêta, le texto de groupe comme avant
      if (liensPermis(o) && !document.body.classList.contains('eb-en-visite') && invitesPerso(o).length) liensSheet(o);
      else offreSms(o, liste, o.comp ? 'compétition ' + fmtName(o.comp.format) + ' offerte' : '');
    } catch (e) { toast('Enregistrement impossible : ' + e.message); }
  }

  // ---------- La liste des invitations (organisateur) ----------
  function etatTexte(o) {
    const e = etatOffre(o);
    return e.phase === 'ouvert' ? `Date butoir : ${fmtHeure(o.deadline)}`
      : e.phase === 'relance' ? `Date butoir passée (${fmtHeure(o.deadline)}). Relance : on peut s’ajouter jusqu’au ${fmtHeure(o.relance.fin)}`
      : `Date butoir passée (${fmtHeure(o.deadline)}) : inscriptions fermées`;
  }
  // Les invités et leur réponse pour une date (demande de Francois, 3 décembre 2026) : Oui, Non ou pas encore répondu.
  // Les invités : la liste gardée à l'envoi ; pour les anciennes invitations, mes joueurs d'aujourd'hui. Ceux qui ont
  // répondu sans être sur la liste (ajout de dernière minute) s'ajoutent.
  function invitesHtml(o, dt) {
    const reps = offreReps(o), base = nomsInvites(o) || (monCoin(o) ? (S.players || []).map(p => p.name) : []);
    const noms = [...base]; reps.forEach(r => { if (r.name && !noms.some(n => L.norm(n) === L.norm(r.name))) noms.push(r.name); });
    if (!noms.length) return '';
    const etat = n => { const r = reps.find(x => L.norm(x.name || '') === L.norm(n)); return !r ? 'attente' : (r.dates || []).includes(dt) ? 'oui' : (r.non || []).includes(dt) ? 'non' : r.non ? 'attente' : 'non'; };   // anciennes réponses (cases à cocher) : date non cochée = non
    const l = noms.map(n => ({ n, e: etat(n) })), ordre = { oui: 0, non: 1, attente: 2 };
    l.sort((a, b) => ordre[a.e] - ordre[b.e] || a.n.localeCompare(b.n, 'fr'));
    const nb = k => l.filter(x => x.e === k).length, mot = { oui: 'Oui', non: 'Non', attente: 'Pas encore répondu' }, texte = x => (x.e === 'attente' && motEnvoi(o, x.n)) || mot[x.e];
    return `<details class="org-invites" data-visite="reponses" open><summary>Invité (${l.length}) : ${nb('oui')} oui · ${nb('non')} non · ${nb('attente')} sans réponse</summary>
      <ul>${l.map(x => `<li class="org-inv-${x.e}"><b>${esc(x.n)}</b><span class="pl-st ${{ oui: 'ok', non: 'notif-bad', attente: 'wait' }[x.e]}">${texte(x)}</span></li>`).join('')}</ul></details>${liensBoutonHtml(o)}`;
  }
  // Les départs : même présentation que Mes joueurs (panneau beige, une carte blanche par départ ; demande de Francois, 8 décembre 2026)
  function departsHtml(l, mot) {
    return `<div class="org-fs">${l.map((g, i) => `<div class="org-f"><b>${mot} ${i + 1}</b><ul>${g.joueurs.map(n => `<li><span>${esc(n)}</span>${n === g.responsable ? '<span class="pl-st ok" title="Il tient la carte de son foursome">★ Responsable</span>' : ''}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }
  function dateHtml(o, dt, orga) {
    const noms = inscrits(o, dt), p = placesDe(o), dans = p ? noms.slice(0, p) : noms, attente = p ? noms.slice(p) : [];
    const fs = (o.foursomes || {})[dt], jeu = (o.jeux || {})[dt], libres = placesLibres(o, dt);
    return `<div class="org-date"><div class="org-date-h"><b>${esc(fmtDate(dt, o))}</b>${orga ? `<span class="org-prep ${(o.cartes || {})[dt] ? 'fini' : ''}">${(o.cartes || {})[dt] ? 'Terminé' : 'En cours'}</span>` : ''}</div>
      ${p ? `<div class="org-barre" aria-hidden="true"><span style="width:${Math.min(100, Math.round(100 * noms.length / p))}%"></span></div>` : ''}
      <p class="org-noms">${dans.length ? esc(dans.join(', ')) : 'Personne pour l’instant'}</p>
      ${attente.length ? `<p class="note">En attente : ${esc(attente.join(', '))}</p>` : ''}
      ${invitesHtml(o, dt)}
      <p class="note">${[noms.length ? groupsText(Math.min(noms.length, p || noms.length)).replace(/quatuor/g, 'foursome') : '', libres && !fs ? `${libres} place${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}` : ''].filter(Boolean).map(esc).join(' · ')}</p>
      ${fs ? `${departsHtml(fs, 'Foursome')}
        ${jeu ? `<p class="note">${esc(jeuTexte(jeu))}</p>` : ''}` : ''}
      ${orga && o.comp ? `<div class="row"><button class="btn small org-preparer" type="button" data-org-comp="${esc(o.id)}|${dt}">${(o.cartes || {})[dt] ? 'Voir' : 'Préparer'}</button></div>`
      : orga ? `<div class="row">${noms.length >= 2 && !(o.cartes || {})[dt] ? `<button class="btn small" type="button" data-org-former="${esc(o.id)}|${dt}">${fs ? 'Modifier' : 'Répartir'}</button>` : ''}<button class="btn small org-preparer" type="button" data-org-preparer="${esc(o.id)}|${dt}">${(o.brouillons || {})[dt] ? 'Reprendre' : (o.cartes || {})[dt] ? 'Modifier' : 'Préparer'}</button></div>` : ''}</div>`;
  }
  function jeuTexte(j) {
    const x = j.extras || {}, plus = [x.snake && 'Snake ' + fmt$(x.snake), x.junk && 'Junk ' + fmt$(x.junk), x.bbb && 'Bingo Bango Bongo ' + fmt$(x.bbb)].filter(Boolean);
    return `Jeu : ${fmtLabel(j.format)}${j.stake ? ' · ' + fmt$(money(j.stake)) + ' la game' : ''}${j.perPoint ? ' · ' + fmt$(money(j.perPoint)) + ' par point' : ''}${plus.length ? ' · en plus : ' + plus.join(', ') : ''}`;
  }
  // Le titre d'une fiche : la date (ou les dates), le terrain en dessous (demande de Francois, 3 décembre 2026)
  function titreDates(o) {
    const j = ms => new Date(ms).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    if (o.periode) { const t = fmtPeriode(o.periode); return t.charAt(0).toUpperCase() + t.slice(1); }
    const l = (o.dates || []).slice().sort((x, y) => x - y).map(j);
    return l.length ? l[0].charAt(0).toUpperCase() + l[0].slice(1) + (l.length > 1 ? ` + ${l.length - 1} autre${l.length > 2 ? 's' : ''} date${l.length > 2 ? 's' : ''}` : '') : court(o.course);
  }
  function invitationHtml(o) {
    const e = etatOffre(o), orga = canOrganize() && monCoin(o);
    const prochains = (RAPPELS_AUTO && o.rappels || []).map(k => RAPPELS.find(r => r.k === k)).filter(r => r && r.quand(o) > Date.now() && !(o.rappelsEnvoyes || {})[r.k]);
    const aRelancer = !e.ouvert && !o.relance && +o.relanceH > 0 && o.dates.some(dt => incomplet(o, dt));
    return `<section class="card org-inv"><div class="org-inv-h"><div><h2>${esc(titreDates(o))}</h2><p class="org-terrain">${o.comp ? esc('Compétition · ' + fmtName(o.comp.format)) + ' · ' : ''}${esc(court(o.course))}${o.trous === 'front' ? ' · 9 trous aller' : o.trous === 'back' ? ' · 9 trous retour' : ' · 18 trous'}${tertreTexte(o) ? ' · ' + esc(tertreTexte(o)) : ''}</p><p class="org-etat org-${e.phase}">${esc(etatTexte(o))}</p></div>
        <div class="row org-inv-act"><button class="btn ghost small" type="button" data-accueil-offre="${esc(o.id)}">Répondre</button></div></div>
      ${o.dates.map(dt => dateHtml(o, dt, orga)).join('')}
      ${orga && (prochains.length || +o.relanceH || aRelancer) ? `<div class="org-suivi">
        ${prochains.length ? `<p class="note">Prochain rappel : ${esc(fmtHeure(prochains[0].quand(o)))}.</p>` : ''}
        ${+o.relanceH ? `<p class="note">${o.relance ? `Relance envoyée le ${esc(fmtHeure(o.relance.at))}.` : RAPPELS_AUTO ? `Si des foursomes sont incomplets à la date butoir, tes joueurs auront ${o.relanceH} h pour s’ajouter.` : aRelancer ? 'Pour relancer les joueurs, touche « Relancer ».' : e.phase === 'ouvert' ? `S’il manque des joueurs à la date butoir, tu pourras toucher « Relancer » ici : ils auront ${o.relanceH} h pour s’ajouter.` : ''}</p>` : ''}
        ${aRelancer ? `<button class="btn small" type="button" data-org-relancer="${esc(o.id)}">Relancer</button>` : ''}</div>` : ''}</section>`;
  }
  const offresActives = comp => (S.offres || []).filter(o => !!o.comp === comp && o.dates.some(dt => dt > Date.now() - 864e5));
  function compInvitationsHtml() {
    const actives = offresActives(true);
    return `${S.orgDraft && S.orgDraft.comp ? formulaireHtml(S.orgDraft) : canOrganize() ? `<section class="card banque-tete"><div><h2>Créer une compétition</h2><p class="note">${actives.length} compétition${actives.length > 1 ? 's' : ''} en préparation. Propose un terrain et des dates : tes joueurs voient les inscriptions en direct. À la date butoir, tu formes les équipes.</p></div>
        <button class="btn" type="button" data-of="nouvelle-comp" aria-label="Ajouter une compétition">Ajouter</button></section>` : ''}
      ${actives.length ? actives.map(invitationHtml).join('') : S.orgDraft ? '' : '<section class="card"><p class="note">Aucune compétition en préparation.</p></section>'}`;
  }
  // Préparer la compétition d'une date : le format, le terrain et la date de l'invitation ; les inscrits sont cochés pour former les équipes
  function preparerComp(o, dt) {
    const deja = (o.cartes || {})[dt]; if (deja && typeof deja === 'string') return openComp(deja);
    const d = newCompDraft((o.comp || {}).format || 'match'), j = new Date(dt), c = S.courses.find(x => x.name === o.course);
    d.date = `${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, '0')}-${String(j.getDate()).padStart(2, '0')}`;
    if (c) { d.courseId = c.id; d.tee = (c.tees[0] || {}).name; }
    if (o.periode) d.periode = o.periode;
    d.inscrits = inscrits(o, dt); d.offre = { id: o.id, groupId: o.groupId, dt };
    go('compEdit', { compDraft: d });
  }
  function organiserHtml() {
    const actives = offresActives(false);
    return `${S.orgDraft && !S.orgDraft.comp ? formulaireHtml(S.orgDraft) : canOrganize() ? `<section class="card banque-tete"><div><h2>Organiser une partie</h2><p class="note">${actives.length} partie${actives.length > 1 ? 's' : ''} en préparation. Propose un terrain et des dates : tes joueurs voient les inscriptions en direct. À la date butoir, tu formes les foursomes.</p></div>
        <button class="btn" type="button" data-of="nouvelle" aria-label="Ajouter une invitation">Ajouter</button></section>` : ''}
      ${actives.length ? actives.map(invitationHtml).join('') : S.orgDraft ? '' : `<section class="card"><p class="note">Aucune partie en préparation.${canOrganize() ? '' : ' L’organisateur envoie les invitations.'}</p></section>`}`;
  }

  // ---------- Relancer les joueurs ----------
  // Une seule liste pour la notification et le texto. Ronde limitée (étiquette, ou joueurs cochés dans « On remet ça ? ») : seulement ses invités
  async function relancer(o) {
    const vises = joueursInvites(o); if (!vises) return choisirInvites(o);
    const autres = vises.filter(p => !estMoi(o, p));
    if (!autres.length) return toast('Rien n’est parti : aucun autre joueur à relancer.');
    const at = Date.now(), relance = { at, fin: at + (+o.relanceH || 24) * 3600e3, par: 'organisateur' };
    try { await Store.saveOffre({ id: o.id, groupId: o.groupId, relance }, true); o.relance = relance; render(); } catch (e) { return toast('Relance impossible : ' + e.message); }
    const manque = o.dates.filter(dt => incomplet(o, dt)).map(dt => `${fmtDate(dt, o)} : ${placesLibres(o, dt)} place${placesLibres(o, dt) > 1 ? 's' : ''}`).join(' ; ');
    const txt = `Il reste de la place à ${court(o.course)} (${manque}). Tu as jusqu’au ${fmtHeure(relance.fin)} pour t’ajouter : ${lienCommun(o, autres)}`;
    Push.notify({ title: 'Il reste de la place – ' + court(o.course), body: `Tu as jusqu’au ${fmtHeure(relance.fin)} pour t’ajouter.`, url: './?offre=' + o.id, tag: 'relance-' + o.id, playerIds: idsInvites(o) });
    const avecCell = autres.filter(p => p.phone);
    if (avecCell.length) openSms(avecCell, txt); else toast('Relance dans l’app seulement : aucun cellulaire pour un texto.');
  }

  // Une ancienne ronde limitée : les noms enregistrés sont montrés, l'organisateur choisit les fiches. Rien n'est coché d'avance : un nom ne prouve pas
  // que c'est la même personne. Son choix écrit invitesIds ; rien ne part d'ici.
  const invitesAChoisir = o => limitee(o) && !idsConnus(o) && canOrganize() && monCoin(o) && o.dates.some(dt => dt > Date.now());
  const choisirInvitesHtml = o => invitesAChoisir(o) ? `<p class="note">Rien ne part pour cette ronde tant que tu n’as pas confirmé tes invités.</p><div class="row"><button class="btn small" type="button" data-choisir-invites="${esc(o.id)}">Choisir</button></div>` : '';
  const finCell = p => { const d = String(p.phone || '').replace(/\D/g, ''); return d ? ' · …' + d.slice(-4) : ''; };
  function choisirInvites(o) {
    const l = (S.players || []).filter(p => !estMoi(o, p));
    openSheet(`<h3>Qui est invité ?</h3><p class="note">Cette ronde a gardé des noms seulement : <b>${esc((o.invites || []).join(', ') || 'aucun nom')}</b>. Coche les bons joueurs. Rien ne part tout de suite.</p>
      <div class="choix-noms">${l.map(p => `<label class="org-coche"><input type="checkbox" data-inv="${esc(p.id)}"> ${esc(p.name)}<small>${esc(finCell(p))}</small></label>`).join('')}</div>
      <div class="row"><button class="btn" type="button" data-ok>Garder</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async () => {
        const c = new Set([...sh.querySelectorAll('[data-inv]')].filter(x => x.checked).map(x => x.dataset.inv)); if (!c.size) return toast('Coche au moins un joueur.');
        try { await garderInvites(o, c); } catch (e) { return toast('Impossible : ' + e.message); }
        closeSheet(); render(); toast('C’est gardé. Rien n’est encore parti.');
      };
    });
  }
  async function garderInvites(o, ids) {
    const l = (S.players || []).filter(p => ids.has(p.id) || estMoi(o, p)), patch = { id: o.id, groupId: o.groupId, invitesIds: l.map(p => p.id), invites: l.map(p => p.name) };
    await Store.saveOffre(patch, true); Object.assign(o, patch);
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-choisir-invites]'); if (!b) return; const o = (S.offres || []).find(x => x.id === b.dataset.choisirInvites); if (o) choisirInvites(o); });

  // Les liens vers l'explication des jeux, dans le choix du jeu (demande de Francois, 8 décembre 2026).
  // L'explication s'ouvre par-dessus ; en la fermant, on revient à la fenêtre du jeu telle qu'on l'avait laissée.
  const liensJeux = formats => `<p class="note jeu-liens">Comment ça se joue : ${formats.map(k => `<button type="button" class="linkbtn" data-fjinfo="jeu-${esc(k)}">${esc(fmtLabel(k))}</button>`).join(' · ')}</p>`;
  function lierInfosJeux(sh, lire, draw) {
    sh.querySelectorAll('[data-fjinfo]').forEach(b => b.onclick = e => { e.preventDefault(); lire(); showInfo(b.dataset.fjinfo);
      if (!$('#sheet .info-i')) return;   // pas d'explication pour ce jeu : on reste ici
      const t = setInterval(() => { if ($('#sheetWrap').hidden) { clearInterval(t); draw(); } }, 200); });
  }
  // ---------- Décider du jeu seulement (Francois, 7 décembre 2026) : le jeu, les montants et les extras, sans former
  // les foursomes. Rangé dans o.jeux[dt], comme le fait la feuille des foursomes, qui le reprend ensuite tel quel.
  function deciderJeu(o, dt) {
    const j0 = (o.jeux || {})[dt] || {};
    const jeu = { format: j0.format || 'pelland', stake: j0.stake || '', perPoint: j0.perPoint || '1', leadChangeValue: j0.leadChangeValue || '', par3Value: j0.par3Value || '5', extras: { ...(j0.extras || {}) } };
    const formats = gamesFor(4);
    const draw = () => openSheet(`<h3>Décider du jeu</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))}</p>
      <label>Le jeu<select id="fJeu">${formats.map(k => `<option value="${esc(k)}" ${k === jeu.format ? 'selected' : ''}>${esc(fmtLabel(k))}</option>`).join('')}</select></label>
      ${liensJeux(formats)}
      <div class="org-2"><label>La game (mise)<span class="money-in"><input id="fStake" type="text" inputmode="decimal" value="${esc(jeu.stake)}" placeholder="0"><i>$</i></span></label>
        <label>Par point<span class="money-in"><input id="fPoint" type="text" inputmode="decimal" value="${esc(jeu.perPoint)}" placeholder="1"><i>$</i></span></label></div>
      ${jeu.format === 'pelland' ? `<div class="org-2"><label>Par revirement<span class="money-in"><input id="fLead" type="text" inputmode="decimal" value="${esc(jeu.leadChangeValue)}" placeholder="0"><i>$</i></span></label>
        <label>Normales 3<span class="money-in"><input id="fPar3" type="text" inputmode="decimal" value="${esc(jeu.par3Value)}" placeholder="5"><i>$</i></span></label></div>` : ''}
      <div class="lbl">Un jeu de plus (facultatif)</div>
      ${[['snake', 'Snake'], ['junk', 'Junk'], ['bbb', 'Bingo Bango Bongo']].map(([k, nom]) => `<label class="extra-ligne"><input type="checkbox" data-fx="${k}" ${jeu.extras[k] ? 'checked' : ''}><span><b>${nom}</b> <button type="button" class="linkbtn" data-fjinfo="jeu-${k}">Expliquer</button></span><span class="money-in"><input type="text" inputmode="decimal" data-fxv="${k}" value="${esc(jeu.extras[k] ? String(jeu.extras[k]) : '')}" placeholder="1"><i>$</i></span></label>`).join('')}
      <p class="note">Vous pourrez encore le changer en formant les quatuors.</p>
      <div class="row"><button class="btn" type="button" data-jsave>Enregistrer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const q = sel => sh.querySelector(sel);
      const lire = () => {
        jeu.format = q('#fJeu').value; jeu.stake = q('#fStake').value; jeu.perPoint = q('#fPoint').value;
        if (q('#fLead')) { jeu.leadChangeValue = q('#fLead').value; jeu.par3Value = q('#fPar3').value; }
        sh.querySelectorAll('[data-fx]').forEach(c => { const k = c.dataset.fx, v = money(sh.querySelector(`[data-fxv="${k}"]`).value); jeu.extras[k] = c.checked ? (v || 1) : 0; });
      };
      q('[data-close]').onclick = closeSheet;
      q('#fJeu').onchange = () => { lire(); draw(); };
      lierInfosJeux(sh, lire, draw);
      q('[data-jsave]').onclick = async () => {
        lire(); const jeux = { ...(o.jeux || {}), [dt]: { ...jeu } };
        try { await Store.saveOffre({ id: o.id, groupId: o.groupId, jeux }, true); o.jeux = jeux; closeSheet(); render(); toast('Le jeu est choisi.'); }
        catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    });
    draw();
  }

  // ---------- Former les foursomes, le responsable, le jeu et les montants ----------
  async function formerFoursomes(o, dt) {
    const noms = inscrits(o, dt), p = placesDe(o), dans = p ? noms.slice(0, p) : noms, ins = noms;
    // Samuel propose un nombre de départs selon ceux qui ont dit oui : 4 par départ, jamais un joueur seul
    const departsProposes = () => Math.max(1, Math.min(Math.ceil(dans.length / 4), Math.floor(dans.length / 2) || 1));
    let games = []; try { games = await Store.listGames(); } catch (e) { }
    const pc = pairAnnee(games), nJeux = games.filter(g => (g.createdAt || 0) >= new Date(new Date().getFullYear(), 0, 1).getTime()).length;
    const deja = (o.foursomes || {})[dt];
    // Le nombre de départs (heures de départ) : celui déjà formé, sinon les foursomes réservés, sinon de quoi placer tout le monde
    let departs = deja ? deja.length : departsProposes();
    let mode = deja ? 'manuel' : 'intelligent', attente = [];
    const avecResp = (gs, ancien) => gs.map(g => { const a = (ancien || []).find(x => x.joueurs.includes(x.responsable) && g.includes(x.responsable)); return { joueurs: g, responsable: a ? a.responsable : g[0] }; });
    const former = () => { const r = groupesDeparts(dans, departs, mode === 'hasard' ? null : pc); attente = r.waiting; groupes = avecResp(r.groups); };
    let groupes = deja ? deja.map(g => ({ joueurs: g.joueurs.slice(), responsable: g.responsable })) : [];
    // Les choix de départ d'un joueur. Un départ plein (autre que le sien) se choisit avec le joueur à échanger :
    // « Départ 2 · avec Gilles ». La personne décide qui sort ; l'app ne devine plus (Banc d'essai CF8, 19 décembre 2026).
    const choixDepart = i => groupes.map((g, k) => k !== i && g.joueurs.length >= 4
      ? `<optgroup label="Départ ${k + 1} (complet)">${g.joueurs.map((x, j) => `<option value="${k}.${j}">Départ ${k + 1} · avec ${esc(x)}</option>`).join('')}</optgroup>`
      : `<option value="${k}" ${k === i ? 'selected' : ''}>Départ ${k + 1}</option>`).join('');
    if (!deja) former(); else attente = dans.filter(n => !deja.some(g => g.joueurs.includes(n)));
    const j0 = (o.jeux || {})[dt] || {};
    const jeu = { format: j0.format || 'pelland', stake: j0.stake || '', perPoint: j0.perPoint || '1', leadChangeValue: j0.leadChangeValue || '', par3Value: j0.par3Value || '5', extras: { ...(j0.extras || {}) } };
    // Samuel ne propose que les jeux qui se jouent avec le nombre de joueurs de chaque départ (demande de Francois, 8 décembre 2026) :
    // à 4, à 3 ou à 2, et seulement ceux qui marchent pour tous les départs quand ils n'ont pas tous le même nombre.
    const tailles = () => [...new Set(groupes.map(g => g.joueurs.length).filter(n => n >= 2))].sort((a, b) => b - a);
    const jeuxPossibles = () => { const t = tailles(); if (!t.length) return gamesFor(4); return gamesFor(t[0]).filter(k => t.every(n => gamesFor(n).includes(k))); };
    let jeuChange = '';
    const ajusterJeu = () => { const f = jeuxPossibles(); jeuChange = ''; if (!f.includes(jeu.format)) { jeuChange = jeu.format; jeu.format = f[0]; } };
    const tailleTexte = () => { const t = tailles(); return t.length ? t.map(String).join(' et ') + ' joueurs' : ''; };
    const draw = () => { ajusterJeu(); const formats = jeuxPossibles(); return openSheet(`<h3>Foursome</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))} · ${dans.length} joueurs</p>
      ${(() => { const prop = departsProposes(); return `<div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose ${prop} départ${prop > 1 ? 's' : ''}</b> : ${dans.length} joueur${dans.length > 1 ? 's ont' : ' a'} dit oui${placesDe(o) && ins.length > dans.length ? ` (${ins.length - dans.length} de plus que les places réservées)` : ''}, ${dans.length ? groupesDeparts(dans, prop, null).groups.map(g => g.length).join(' + ') + ' joueurs' : 'personne pour l’instant'}.${prop !== departs ? ` <button class="linkbtn" type="button" data-fprop>Prendre</button>` : ''}</p></div>`; })()}
      <label>Nombre de départs<input id="fDeparts" type="number" inputmode="numeric" min="1" max="${Math.max(1, Math.floor(dans.length / 2))}" value="${departs}"></label>
      <p class="note">${dans.length} inscrits sur ${departs} départ${departs > 1 ? 's' : ''} : 4 joueurs au plus par départ${attente.length ? `, ${attente.length} en attente` : ''}.</p>
      <div class="seg fs-mode">${[['manuel', 'Manuellement', 'Je place chaque joueur'], ['hasard', 'Au hasard', 'Tirage aléatoire'], ['intelligent', 'Intelligemment', 'Tout le monde joue avec tout le monde']].map(([k, t, s]) => `<button type="button" data-fmode="${k}" aria-pressed="${mode === k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      ${mode === 'intelligent' ? `<p class="note">L’app regarde les ${nJeux} partie${nJeux > 1 ? 's' : ''} jouée${nJeux > 1 ? 's' : ''} depuis le 1<sup>er</sup> janvier dans ce groupe et réunit le moins possible ceux qui ont déjà joué ensemble.</p>` : ''}
      <div class="org-fs-edit">${groupes.map((g, i) => `<div class="auto-g"><b>Départ ${i + 1}${g.joueurs.length !== 4 ? ` (${g.joueurs.length} joueur${g.joueurs.length > 1 ? 's' : ''})` : ''}</b>
        ${mode === 'manuel' ? `<div class="fs-manuel">${g.joueurs.map(n => `<label class="fs-j"><span>${esc(n)}</span><select data-fplace="${esc(n)}">${choixDepart(i)}<option value="-1">En attente</option></select></label>`).join('')}</div>` : `<span>${g.joueurs.map(esc).join(', ')}</span>`}
        ${g.joueurs.length ? `<label>Responsable<select data-fresp="${i}">${g.joueurs.map(n => `<option ${n === g.responsable ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '<span class="note">Personne pour l’instant</span>'}</div>`).join('')}
        ${attente.length ? `<div class="auto-g wait"><b>En attente</b>${mode === 'manuel' ? `<div class="fs-manuel">${attente.map(n => `<label class="fs-j"><span>${esc(n)}</span><select data-fplace="${esc(n)}">${choixDepart(-1)}<option value="-1" selected>En attente</option></select></label>`).join('')}</div>` : `<span>${attente.map(esc).join(', ')}</span>`}</div>` : ''}</div>
      ${mode !== 'manuel' ? '<div class="row"><button class="btn small" type="button" data-fredo>Refaire</button></div>' : ''}
      ${o.comp ? '' : `      <div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose les jeux qui se jouent à ${tailleTexte() || '4 joueurs'}</b>${tailles().length > 1 ? ' : les départs n’ont pas tous le même nombre de joueurs, alors seulement les jeux qui marchent pour chacun.' : '.'}${jeuChange ? ` ${esc(fmtLabel(jeuChange))} ne se joue pas ainsi : il passe à ${esc(fmtLabel(jeu.format))}.` : ''}</p></div>
      <label>Le jeu<select id="fJeu">${formats.map(k => `<option value="${esc(k)}" ${k === jeu.format ? 'selected' : ''}>${esc(fmtLabel(k))}</option>`).join('')}</select></label>
      ${liensJeux(formats)}
      <div class="org-2"><label>La game (mise)<span class="money-in"><input id="fStake" type="text" inputmode="decimal" value="${esc(jeu.stake)}" placeholder="0"><i>$</i></span></label>
        <label>Par point<span class="money-in"><input id="fPoint" type="text" inputmode="decimal" value="${esc(jeu.perPoint)}" placeholder="1"><i>$</i></span></label></div>
      ${jeu.format === 'pelland' ? `<div class="org-2"><label>Par revirement<span class="money-in"><input id="fLead" type="text" inputmode="decimal" value="${esc(jeu.leadChangeValue)}" placeholder="0"><i>$</i></span></label>
        <label>Normales 3<span class="money-in"><input id="fPar3" type="text" inputmode="decimal" value="${esc(jeu.par3Value)}" placeholder="5"><i>$</i></span></label></div>` : ''}
      <div class="lbl">Un jeu de plus (facultatif)</div>
      ${[['snake', 'Snake'], ['junk', 'Junk'], ['bbb', 'Bingo Bango Bongo']].map(([k, nom]) => `<label class="extra-ligne"><input type="checkbox" data-fx="${k}" ${jeu.extras[k] ? 'checked' : ''}><span><b>${nom}</b> <button type="button" class="linkbtn" data-fjinfo="jeu-${k}">Expliquer</button></span><span class="money-in"><input type="text" inputmode="decimal" data-fxv="${k}" value="${esc(jeu.extras[k] ? String(jeu.extras[k]) : '')}" placeholder="1"><i>$</i></span></label>`).join('')}`}
      <p class="note">Chaque responsable verra « Commencer la partie » : la carte de pointage sera déjà remplie avec son foursome, le jeu et les montants.</p>
      <div class="row"><button class="btn" type="button" data-fsave>Enregistrer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      const lire = () => {
        sh.querySelectorAll('[data-fresp]').forEach(s => { groupes[+s.dataset.fresp].responsable = s.value; });
        if (q('#fJeu')) { jeu.format = q('#fJeu').value; jeu.stake = q('#fStake').value; jeu.perPoint = q('#fPoint').value; }
        if (q('#fLead')) { jeu.leadChangeValue = q('#fLead').value; jeu.par3Value = q('#fPar3').value; }
        sh.querySelectorAll('[data-fx]').forEach(c => { const k = c.dataset.fx, v = money(sh.querySelector(`[data-fxv="${k}"]`).value); jeu.extras[k] = c.checked ? (v || 1) : 0; });
      };
      q('[data-close]').onclick = closeSheet;
      if (q('#fJeu')) q('#fJeu').onchange = () => { lire(); draw(); };
      lierInfosJeux(sh, lire, draw);
      if (q('[data-fredo]')) q('[data-fredo]').onclick = () => { lire(); former(); draw(); };
      if (q('[data-fprop]')) q('[data-fprop]').onclick = () => { lire(); departs = departsProposes();
        if (mode === 'manuel') { while (groupes.length > departs) attente = attente.concat(groupes.pop().joueurs); while (groupes.length < departs) groupes.push({ joueurs: [], responsable: '' }); } else former(); draw(); };
      sh.querySelectorAll('[data-fmode]').forEach(b => b.onclick = () => { lire(); mode = b.dataset.fmode; if (mode !== 'manuel') former(); draw(); });
      // Le nombre de départs : on refait les groupes (manuellement : les départs en trop vont en attente, les nouveaux sont vides)
      q('#fDeparts').onchange = () => { lire(); departs = Math.max(1, Math.min(Math.floor(dans.length / 2) || 1, parseInt(q('#fDeparts').value, 10) || 1));
        if (mode === 'manuel') { while (groupes.length > departs) attente = attente.concat(groupes.pop().joueurs); while (groupes.length < departs) groupes.push({ joueurs: [], responsable: '' }); } else former(); draw(); };
      // Manuellement : chaque joueur va au départ choisi (4 au plus)
      sh.querySelectorAll('[data-fplace]').forEach(s => s.onchange = () => { lire(); const n = s.dataset.fplace, [k, avec] = s.value.split('.').map(Number);
        // Départ plein : on échange avec le joueur choisi, qui prend la place laissée (autre départ ou « En attente »),
        // sans détour par « En attente » (Banc d'essai CF5 et CF8, 19 décembre 2026)
        const de = groupes.findIndex(g => g.joueurs.includes(n));
        if (k >= 0 && k !== de && groupes[k].joueurs.length >= 4) {
          const g = groupes[k], autre = g.joueurs[avec >= 0 && avec < g.joueurs.length ? avec : g.joueurs.length - 1];
          g.joueurs = g.joueurs.map(x => x === autre ? n : x); if (g.responsable === autre) g.responsable = n;
          if (de >= 0) { const d = groupes[de]; d.joueurs = d.joueurs.map(x => x === n ? autre : x); if (d.responsable === n) d.responsable = autre; }
          else attente = attente.map(x => x === n ? autre : x);
          toast(`${n} et ${autre} ont changé de place.`); return draw();
        }
        groupes.forEach(g => { g.joueurs = g.joueurs.filter(x => x !== n); if (g.responsable === n) g.responsable = g.joueurs[0] || ''; }); attente = attente.filter(x => x !== n);
        if (k >= 0) { groupes[k].joueurs.push(n); if (!groupes[k].responsable) groupes[k].responsable = n; } else attente.push(n);
        draw(); });
      q('[data-fsave]').onclick = async () => {
        lire();
        if (groupes.some(g => g.joueurs.length === 1)) return toast('Un départ n’a qu’un joueur : ajoutez-en un, ou mettez-le avec un autre départ.');
        groupes = groupes.filter(g => g.joueurs.length);
        const foursomes = { ...(o.foursomes || {}), [dt]: groupes }, jeux = o.comp ? (o.jeux || {}) : { ...(o.jeux || {}), [dt]: jeu };   // une compétition a son format : pas de jeu ici
        try { await Store.saveOffre({ id: o.id, groupId: o.groupId, foursomes, jeux }, true); o.foursomes = foursomes; o.jeux = jeux; closeSheet(); render(); }
        catch (e) { return toast('Enregistrement impossible : ' + e.message); }
        Push.notify({ title: 'Les foursomes sont prêts – ' + court(o.course), body: `${fmtDate(dt, o)}. Regarde ton foursome et ton responsable.`, url: './?offre=' + o.id, tag: 'foursomes-' + o.id, playerIds: idsInvites(o) });
        toast('Foursomes enregistrés. Les joueurs sont prévenus.');
      };
    }); };
    draw();
  }

  // ---------- L'écran du joueur (lien de l'invitation) ----------
  function vOffreGolf() {
    $('#barTitle').textContent = 'Invitation';
    const o = S.offre;
    if (o === undefined) { (S.sansCompte ? chargerInvitation(S.offreId) : Store.getOffre(S.offreId)).then(x => { S.offre = x; if (S.view === 'offre') render(); }); return '<p class="note">Chargement…</p>'; }
    if (!o && S.sansCompte && S.inviteJeton) return lienMortHtml();
    if (!o) return '<section class="card"><h2>Invitation introuvable</h2><p class="note">Elle a peut-être été retirée.</p></section>';
    // Sans compte : l'invité choisit d'abord son nom dans la liste des invités (le texto part en groupe, le lien est le même pour tous)
    if (S.sansCompte) {
      const noms = o.invitesNoms || [], garde = ls.get('fanion.inviteNom', '');
      if (!S.inviteNom && garde && noms.some(n => L.norm(n) === L.norm(garde))) S.inviteNom = noms.find(n => L.norm(n) === L.norm(garde));
      if (!S.inviteNom) return `<section class="card">${o.comp ? `<span class="regle-n">Compétition · ${esc(fmtName(o.comp.format))}</span>` : ''}<h2>${esc(court(o.course))}</h2>
        <p class="note">Qui es-tu ? Touche ton nom pour répondre. Pas besoin de compte.</p>
        ${noms.length ? `<div class="list org-qui">${noms.map(n => `<button class="item" type="button" data-oqui="${esc(n)}"><b>${esc(n)}</b></button>`).join('')}</div>` : '<p class="note">Aucun invité pour l’instant.</p>'}</section>`;
    }
    // Réponse par date : Oui ou Non, rien d'autre (décision de Francois, 2 décembre 2026). Un toucher enregistre tout de suite.
    const me = monNomDans(o.groupId), key = 'rep_' + presKey(me), rep = o[key] || {}, mine = rep.dates || [], non = rep.non || [], e = etatOffre(o);
    const ligne = dt => {
      const noms = inscrits(o, dt), coche = mine.includes(dt), ditNon = non.includes(dt), libres = placesLibres(o, dt), passe = dt < Date.now();
      const absents = offreReps(o).filter(r => (r.non || []).includes(dt)).map(r => r.name);
      const fs = (o.foursomes || {})[dt], monF = fs ? fs.find(g => g.joueurs.some(n => L.norm(n) === L.norm(me))) : null;
      // Oui : pendant les inscriptions et la relance ; après, seulement s'il reste de la place. Non : toujours possible.
      const peutOui = !passe && (e.ouvert || coche || libres > 0), peutNon = !passe;
      const monT = o.tertreChoix === 'joueur' && coche ? rep.tertre : '';
      return `<div class="org-dispo"><div class="org-ouinon"><span class="org-quand">${esc(fmtDate(dt, o))}</span>
          <button type="button" class="org-rep oui" data-orep="${dt}|1" aria-pressed="${coche}" ${peutOui ? '' : 'disabled'}>Oui</button><button type="button" class="org-rep non" data-orep="${dt}|0" aria-pressed="${ditNon}" ${peutNon ? '' : 'disabled'}>Non</button></div>
        ${o.tertreChoix === 'joueur' && coche ? `<p class="note org-montee">${monT ? `Ton tertre : <b>${esc(monT)}</b>` : '<b>Choisis ton tertre.</b>'} ${passe ? '' : `<button class="linkbtn" type="button" data-otee="${dt}">${monT ? 'Changer' : 'Choisir'}</button>`}</p>` : ''}
        <p class="note">${noms.length} inscrit${noms.length > 1 ? 's' : ''}${placesDe(o) ? ' sur ' + placesDe(o) : ''}${noms.length ? ' : ' + esc(noms.join(', ')) : ''}</p>
        ${absents.length ? `<p class="note">Ne viennent pas : ${esc(absents.join(', '))}</p>` : ''}
        ${!e.ouvert && !coche && libres > 0 && !passe ? `<p class="note org-tard">Il reste ${libres} place${libres > 1 ? 's' : ''} : tu peux encore t’ajouter.</p>` : ''}
        ${monF ? `<div class="org-monf" data-visite="foursome"><b>Ton foursome</b><span>${monF.joueurs.map(n => esc(n) + (n === monF.responsable ? ' ★' : '')).join(', ')}</span><small>Responsable : ${esc(monF.responsable)}</small>
          ${(o.jeux || {})[dt] ? `<small>${esc(jeuTexte(o.jeux[dt]))}</small>` : ''}
          ${L.norm(monF.responsable) === L.norm(me) && !S.sansCompte ? `<button class="btn small" type="button" data-org-commencer="${dt}">Commencer</button>` : ''}</div>` : ''}</div>`;
    };
    return `<section class="card">${o.comp ? `<span class="regle-n">Compétition · ${esc(fmtName(o.comp.format))}</span>` : ''}<h2>${esc(court(o.course))}</h2>${infosResa(o).length ? `<p class="note">${esc(infosResa(o).join(' · '))}</p>` : ''}<p class="org-etat org-${e.phase}">${esc(etatTexte(o))}</p>
      ${o.tertreChoix !== 'joueur' && o.tertre ? `<p class="note">On joue du tertre <b>${esc(o.tertre)}</b>.</p>` : ''}
      ${S.sansCompte ? `<p class="note org-moi">Tu réponds comme <b>${esc(me)}</b>.${S.inviteJeton ? '' : ' <button class="linkbtn" type="button" data-oqui-changer>Changer</button>'}</p>` : ''}
      <p class="note">${e.ouvert ? 'Tu viens ? Réponds Oui ou Non pour chaque date. Tout le monde voit la liste en direct.' : 'Les inscriptions sont fermées. S’il reste de la place, tu peux encore répondre Oui.'}</p>
      <div class="dispo">${o.dates.map(ligne).join('')}</div>
      ${S.sansCompte ? '' : '<div class="row dispo-btns"><button class="btn ghost" type="button" data-org-retour>Retour</button></div>'}</section>
      ${incitationPayant()}
      ${S.sansCompte ? `<section class="card org-continuer"><h2>Ton compte</h2><p class="note">${mine.length || non.length ? 'Ta réponse est enregistrée. ' : ''}Avec ton compte, tu vois tes résultats et tes gains, et tu réponds aux prochaines invitations en un geste.</p>
        <button class="btn" type="button" data-ocontinuer>Continuer</button><p class="note" style="font-size:13px">Un seul compte pour toutes les apps de L’Établi.</p>${lienPiedHtml()}</section>` : ''}
      ${S.sansCompte ? `<section class="card viral org-toi-aussi"><div class="viral-flag" aria-hidden="true"><svg width="26" height="26" viewBox="${MARQUE.logoVue}">${MARQUE.logo}</svg></div>
        <div><h3>Toi aussi, t’organises une gang?</h3><p>Invite tes amis en une minute : ${SPORT.atouts}.</p>
        <div class="row"><button class="btn small" type="button" data-oorganiser>Organiser</button></div></div></section>` : ''}`;
  }
  // Oui ou Non pour une date, enregistré tout de suite
  async function enregistrerReponse(dt, oui, tertre) {
    const o = S.offre, me = monNomDans(o.groupId); if (!me) return toast('Connecte-toi d’abord.');
    const e = etatOffre(o), key = 'rep_' + presKey(me), avant = o[key] || {}, dates = (avant.dates || []).filter(x => x !== dt), non = (avant.non || []).filter(x => x !== dt);
    const ajout = oui && !(avant.dates || []).includes(dt), retrait = !oui && (avant.dates || []).includes(dt);
    // Après la fermeture : on ne peut dire Oui que s'il reste de la place
    if (ajout && !e.ouvert && placesLibres(o, dt) <= 0) return toast('Désolé, il n’y a plus de place à cette date.');
    (oui ? dates : non).push(dt);
    const rep = { name: me, dates: dates.sort(), non: non.sort(), at: avant.at || Date.now(), maj: Date.now(), ...(tertre || avant.tertre ? { tertre: tertre || avant.tertre } : {}), ...(avant.tard || (!e.ouvert && ajout) ? { tard: true } : {}) };
    const patch = { id: o.id, groupId: o.groupId, [key]: rep }, fs0 = (o.foursomes || {})[dt];
    // Sans compte : seulement sa réponse ; une fois les foursomes formés, le changement passe par le compte
    if (S.sansCompte) {
      if (fs0 && (ajout || retrait)) return toast('Les foursomes sont formés : touche « Continuer » pour changer ta réponse avec ton compte.');
      try { const cle = await repondreInvitation(o, me, key, rep); S.offre[cle] = rep; render(); toast(oui ? 'C’est noté : tu viens.' : 'C’est noté : tu ne viens pas.'); }
      catch (x) { toast('Enregistrement impossible : ' + x.message); }
      return;
    }
    // Une place à prendre (foursomes formés, ou inscriptions fermées) : la base tranche, le premier arrivé l'a (remplacants.js)
    if (ajout && (fs0 || !e.ouvert)) {
      let x; try { x = await prendrePlace(o, dt, key, rep); } catch (err) { return toast('Enregistrement impossible : ' + err.message); }
      if (!x) { toast('Désolé, quelqu’un a pris la place juste avant toi : c’est complet.'); Store.getOffre(o.id).then(y => { if (y) { S.offre = y; render(); } }).catch(() => { }); return; }
      S.offre = x; S.offres = (S.offres || []).map(y => y.id === x.id ? x : y); render(); toast('C’est noté : tu as la place.');
      remplacerDansCarte(x, dt, me).catch(() => { });
      Push.notify({ title: `${me} s’ajoute – ${court(o.course)}`, body: fmtDate(dt, o), url: './?offre=' + o.id, tag: 'tard-' + o.id });
      return;
    }
    // Foursomes déjà formés : un Oui de dernière minute entre dans le premier foursome incomplet (ou un nouveau) ;
    // un Non retire le joueur de son foursome (s'il était responsable, le suivant le devient)
    let promu = '';
    if (fs0 && (ajout || retrait)) {
      let l = fs0.map(g => ({ ...g, joueurs: g.joueurs.slice() }));
      if (ajout) { const g = l.find(x => x.joueurs.length < 4); if (g) g.joueurs.push(me); else l.push({ joueurs: [me], responsable: me }); }
      else {
        const k0 = l.findIndex(g => g.joueurs.some(n => L.norm(n) === L.norm(me)));
        l.forEach(g => { g.joueurs = g.joueurs.filter(n => L.norm(n) !== L.norm(me)); if (L.norm(g.responsable || '') === L.norm(me)) g.responsable = g.joueurs[0] || ''; });
        // La liste d'attente (Francois, 13 décembre 2026) : le premier en attente prend la chaise vide de ce foursome (premier arrivé)
        const suivant = k0 >= 0 ? inscrits({ ...o, [key]: rep }, dt).find(n => !l.some(g => g.joueurs.some(x => L.norm(x) === L.norm(n)))) : null;
        if (suivant) { l[k0].joueurs.push(suivant); if (!l[k0].responsable) l[k0].responsable = suivant; promu = suivant; }
        l = l.filter(g => g.joueurs.length);
      }
      patch.foursomes = { ...o.foursomes, [dt]: l };
      if (retrait) { const r0 = (o.remplace || {})[dt] || {}; patch.remplace = { ...(o.remplace || {}), [dt]: { ...r0, partants: [...new Set([...(r0.partants || []), me])] } }; }
    }
    try { await Store.saveOffre(patch, true); Object.assign(S.offre, patch); render(); toast(ajout && !e.ouvert ? 'Tu es ajouté. L’organisateur est prévenu.' : oui ? 'C’est noté : tu viens.' : 'C’est noté : tu ne viens pas.'); }
    catch (x) { return toast('Enregistrement impossible : ' + x.message); }
    if ((!e.ouvert || fs0) && (ajout || retrait)) Push.notify({ title: `${me} ${ajout ? 's’ajoute' : 'ne vient plus'} – ${court(o.course)}`, body: fmtDate(dt, o), url: './?offre=' + o.id, tag: 'tard-' + o.id });
    if (promu) {
      Push.notify({ title: `Une place s’est libérée – ${court(o.course)}`, body: `${promu} prend la place de ${me}, ${fmtDate(dt, o)}.`, url: './?offre=' + o.id, tag: 'attente-' + o.id });
      remplacerDansCarte(S.offre, dt, promu).catch(() => { });
    }
  }
  // Le responsable commence la partie : Nouvelle partie déjà remplie (terrain, foursome, responsable, jeu, montants, jeux de plus)
  function commencerPartie(o, dt) {
    const me = monNomDans(o.groupId), g = ((o.foursomes || {})[dt] || []).find(x => x.joueurs.some(n => L.norm(n) === L.norm(me))); if (!g) return;
    partieRemplie(o, dt, g);
  }
  // L'organisateur prépare la partie d'une date (bouton « Préparer », demande de Francois, 3 décembre 2026) : Nouvelle partie
  // remplie avec le terrain, le jeu, les montants et un foursome (le sien, sinon le premier ; sans foursome, les 4 premiers inscrits)
  function preparerPartie(o, dt) {
    if (!o) return;
    S.confirmEffPrep = false;
    // Une préparation sur pause : on la reprend telle quelle
    // Cartes déjà créées : on rouvre ce qui avait été choisi, et on enregistre sur les mêmes cartes
    const ca = (o.cartes || {})[dt];
    if (ca && !(o.brouillons || {})[dt]) { const d = JSON.parse(JSON.stringify(ca.prep)); d.cartes = ca.ids; if (d.groupes) d.players = d.groupes[d.gi || 0].players; go('setup', { draft: d }); return; }
    const br = (o.brouillons || {})[dt]; if (br) { const d = JSON.parse(JSON.stringify(br)); if (d.groupes) d.players = d.groupes[d.gi || 0].players; go('setup', { draft: d }); return; }
    const me = monNomDans(o.groupId), l = (o.foursomes || {})[dt] || [];
    // Tous les foursomes de la date (ceux formés, sinon les inscrits par groupes de 4) ; le mien est ouvert
    const p = placesDe(o), ins = inscrits(o, dt), dans = p ? ins.slice(0, p) : ins;
    const fs = l.length ? l : Array.from({ length: Math.max(1, Math.ceil(dans.length / 4)) }, (_, k) => ({ joueurs: dans.slice(k * 4, k * 4 + 4), responsable: '' }));
    const gi = Math.max(0, fs.findIndex(x => x.joueurs.some(n => L.norm(n) === L.norm(me))));
    const d = partieRemplie(o, dt, fs[gi], true);
    const tee = (d.players[0] || {}).tee || 'II';
    d.groupes = fs.map((g, k) => {
      if (k === gi) return { players: d.players, responsable: d.responsable };
      const pl = [0, 1, 2, 3].map(i => ({ name: g.joueurs[i] || '', index: '', tee: tertreDe(o, g.joueurs[i]) || tee, custom: false }));
      pl.forEach(x => { const fj = (S.players || []).find(y => L.norm(y.name) === L.norm(x.name)), h = fj ? hcpJoueur(fj) : ''; if (h) x.index = h.replace('.', ','); });
      return { players: pl, responsable: Math.max(0, g.joueurs.indexOf(g.responsable)) };
    });
    d.gi = gi;
    go('setup', { draft: d });
  }
  function partieRemplie(o, dt, g, sansAller) {
    const j = (o.jeux || {})[dt] || {}, d = newDraft(), c = S.courses.find(x => x.name === o.course);
    if (c) d.courseId = c.id;
    d.offre = o.id + '|' + dt;
    g.joueurs.slice(0, 4).forEach((n, i) => { d.players[i].name = n; d.players[i].custom = false; if (tertreDe(o, n)) d.players[i].tee = tertreDe(o, n); const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(n)), h = fj ? hcpJoueur(fj) : ''; if (h && !String(d.players[i].index || '').trim()) d.players[i].index = h.replace('.', ','); });
    d.responsable = Math.max(0, g.joueurs.indexOf(g.responsable));
    if (j.format) { d.format = j.format; d.sansJeu = false; d.mode = 'bas'; }
    if (o.trous) d.holes = o.trous;
    ['stake', 'perPoint', 'leadChangeValue', 'par3Value'].forEach(k => { if (j[k] != null && j[k] !== '') d[k] = String(j[k]); });
    const x = j.extras || {}; ['snake', 'junk', 'bbb'].forEach(k => { if (x[k]) { d['x' + k] = true; d['x' + k + 'V'] = String(x[k]); } });
    if (sansAller) return d;
    go('setup', { draft: d });
  }

  // ---------- En direct : on relit les invitations toutes les 15 secondes sur ces écrans ----------
  setInterval(async () => {
    if (document.hidden || !['quatuors', 'compOrg', 'offre'].includes(S.view) || !$('#sheetWrap').hidden || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return;
    try {
      if (S.view === 'offre' && S.offre) { const x = await Store.getOffre(S.offre.id); if (x && JSON.stringify(x) !== JSON.stringify(S.offre)) { S.offre = x; render(); } }
      if (['quatuors', 'compOrg'].includes(S.view)) { const l = await Store.listOffres(); if (JSON.stringify(l) !== JSON.stringify(S.offres)) { S.offres = l; render(); } const oi = l.find(liensPermis); if (oi) chargerEnvois(oi); }
    } catch (e) { }
  }, 15000);

  // ---------- Les clics ----------
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const of = e.target.closest('[data-of]');
    if (of) {
      const a = of.dataset.of;
      if (a === 'nouvelle') nouvelleInvitation();
      else if (a === 'nouvelle-comp') nouvelleInvitation(true);
      else if (a === 'annuler') { S.orgDraft = null; render(); }
      else if (a === 'date') { lireFormulaire(); S.orgDraft.dates.push(''); render(); }
      else if (a === 'envoyer') envoyerInvitation();
      return;
    }
    const tr = e.target.closest('[data-oftrous]'); if (tr && S.orgDraft) { lireFormulaire(); S.orgDraft.trous = tr.dataset.oftrous; render(); return; }
    const dx = e.target.closest('[data-ofdx]'); if (dx) { lireFormulaire(); S.orgDraft.dates.splice(+dx.dataset.ofdx, 1); (S.orgDraft.fins || []).splice(+dx.dataset.ofdx, 1); if (!S.orgDraft.dates.length) S.orgDraft.dates.push(''); render(); return; }
    const fo = e.target.closest('[data-org-former]'); if (fo) { const [id, dt] = fo.dataset.orgFormer.split('|'); formerFoursomes(S.offres.find(x => x.id === id), +dt); return; }
    const pc = e.target.closest('[data-org-comp]'); if (pc) { const [id, dt] = pc.dataset.orgComp.split('|'); preparerComp(S.offres.find(x => x.id === id), +dt); return; }
    const pr = e.target.closest('[data-org-preparer]'); if (pr) { const [id, dt] = pr.dataset.orgPreparer.split('|'); preparerPartie(S.offres.find(x => x.id === id), +dt); return; }
    const re = e.target.closest('[data-org-relancer]'); if (re) { relancer(S.offres.find(x => x.id === re.dataset.orgRelancer)); return; }
    if (S.view !== 'offre') return;
    const oq = e.target.closest('[data-oqui]'); if (oq) { S.inviteNom = oq.dataset.oqui; ls.set('fanion.inviteNom', S.inviteNom); render(); return; }
    if (e.target.closest('[data-oqui-changer]')) { S.inviteNom = ''; ls.set('fanion.inviteNom', ''); render(); return; }
    if (e.target.closest('[data-ocontinuer]')) { commencer(); return; }
    // « Toi aussi, t'organises une gang? » (feuille de route n° 2) : le compte d'abord, puis la fenêtre pour organiser s'ouvre toute seule
    if (e.target.closest('[data-oorganiser]')) { ls.set('etabli.apresConnexion', 'organiser'); commencer(); return; }
    const rp = e.target.closest('[data-orep]'); if (rp) { const [dt, oui] = rp.dataset.orep.split('|');
      // Chaque joueur choisit son tertre : un Oui demande d'abord le tertre
      if (oui === '1' && S.offre.tertreChoix === 'joueur' && rp.getAttribute('aria-pressed') !== 'true') choisirTertre(S.offre, +dt); else enregistrerReponse(+dt, oui === '1'); return; }
    const ot = e.target.closest('[data-otee]'); if (ot) { choisirTertre(S.offre, +ot.dataset.otee); return; }
    if (e.target.closest('[data-org-retour]')) { history.replaceState(null, '', location.pathname); go('home'); return; }
    const co = e.target.closest('[data-org-commencer]'); if (co) commencerPartie(S.offre, +co.dataset.orgCommencer);
  });
  // « Demander un autre terrain » (Francois, 17 décembre 2026) : le dernier choix du menu des terrains ouvre la demande (nom et site)
  document.addEventListener('change', e => { if (e.target && e.target.id === 'ofCourse' && e.target.value === '__autre' && S.orgDraft) { e.stopImmediatePropagation(); e.target.value = S.orgDraft.course || ''; lireFormulaire(); demanderTerrainSheet(true); } }, true);
  document.addEventListener('change', e => { if (e.target && ['ofDeparts', 'ofCourse'].includes(e.target.id) && S.orgDraft) { lireFormulaire(); render(); } });
  // =====================================================================
  // Un lien propre à chaque joueur (engin commun Invitation, étape 2 ; Francois, 21 décembre 2026).
  // Le lien : ?offre=<id>#i=<jeton>. Le jeton est fait par la base, rendu une seule fois, et ne passe jamais par le serveur (après #).
  // Le joueur répond sans compte et seulement pour lui : c'est la base qui sait qui il est (supabase/migrations/20261222_invitation_fanion.sql).
  // Les anciens liens ?offre=<id> marchent comme avant. Aucun envoi automatique ici : l'organisateur touche « Envoyer » ou « Copier ».
  // =====================================================================
  const jetonDuLien = h => (/^#i=([0-9a-f]{64})$/.exec(String(h || '')) || [])[1] || '';
  const lienPerso = (o, jeton) => `${lienOffre(o)}#i=${jeton}`;
  const membreDe = (o, p) => o.id + ':' + p.id;
  Object.assign(Store, {
    async inv(fn, args) { return ok(await this.sb.rpc(fn, args)); },
    // Un nouveau lien pour ce joueur : l'ancien, s'il y en avait un, est retiré
    async inviterPerso(o, p) {
      const d = dix(p.phone);
      const r = await this.inv('inv_inviter', { p_app: 'fanion', p_groupe: o.groupId, p_membre: membreDe(o, p), p_prenom: prenomDe(p.name).slice(0, 40), p_tel: d.length === 10 ? '+1' + d : null,
        p_quoi: court(o.course).slice(0, 120), p_questions: {}, p_invitant: prenomDe(monNomDans(o.groupId)).slice(0, 40), p_jours: Math.max(7, Math.ceil((Math.max(...o.dates) - Date.now()) / 864e5) + 2) });
      return { lien: lienPerso(o, r.jeton), arret: !!r.arret };
    },
    async noterInvite(o, p, canal) { return this.inv('inv_noter_envoi', { p_app: 'fanion', p_groupe: o.groupId, p_membre: membreDe(o, p), p_canal: canal, p_relance: false }); },
  });

  // ---------- L'organisateur : qui a reçu et ouvert son lien ----------
  const liensPermis = o => Store.mode === 'cloud' && !!Store.uid && !S.sansCompte && canOrganize() && monCoin(o) && !!o.groupId && o.dates.some(dt => dt > Date.now());
  const invitesPerso = o => (joueursInvites(o) || []).filter(p => !estMoi(o, p));
  const envoiDe = (o, p) => ((S.invEtat || {}).gid === o.groupId && S.invEtat.par[membreDe(o, p)]) || null;
  async function chargerEnvois(o, force) {
    const x = S.invEtat || {}; if (S.invCharge || (!force && x.gid === o.groupId && Date.now() - x.at < 14000)) return;
    S.invCharge = true;
    try {
      const par = {}; (await Store.inv('inv_etat', { p_app: 'fanion', p_groupe: o.groupId }) || []).forEach(r => { par[r.membre] = { envoye: !!r.envoyee_le, vu: !!r.vu_le }; });
      const change = x.gid !== o.groupId || JSON.stringify(par) !== JSON.stringify(x.par); S.invEtat = { gid: o.groupId, at: Date.now(), par };
      if (change && !force && $('#sheetWrap').hidden && !S.orgDraft) render();
    } catch (e) { S.invEtat = { gid: o.groupId, at: Date.now(), panne: true, par: x.gid === o.groupId ? x.par : {} }; }   // hors ligne : on réessaie plus tard
    finally { S.invCharge = false; }
  }
  // Le lien commun, dans un texto à plusieurs joueurs. Celui qui a déjà son lien personnel ne peut pas répondre par le lien commun : le texto le
  // lui dit. Aussi quand on ne sait pas qui en a un (état pas chargé, ou en panne). Aucun lien personnel n'est refait ni retiré ici.
  function lienCommun(o, joueurs) {
    const x = S.invEtat || {}, inconnu = x.gid !== o.groupId || x.panne, perso = liensPermis(o) && (inconnu || joueurs.some(p => (envoiDe(o, p) || {}).envoye));
    return lienOffre(o) + (perso ? ' (si tu as reçu ton propre lien, réponds avec celui-là)' : '');
  }
  // Dans la liste des invités : « Lien ouvert » ou « Lien envoyé » au lieu de « Pas encore répondu »
  function motEnvoi(o, nom) {
    if (!liensPermis(o)) return '';
    const p = ficheDe(o, nom), e = p && envoiDe(o, p);
    return !e ? '' : e.vu ? 'Lien ouvert' : e.envoye ? 'Lien envoyé' : '';
  }
  function liensBoutonHtml(o) { if (invitesAChoisir(o)) return choisirInvitesHtml(o); if (!liensPermis(o) || !invitesPerso(o).length) return ''; chargerEnvois(o); return `<div class="row"><button class="btn ghost small" type="button" data-liens="${esc(o.id)}">Lien</button></div>`; }

  // ---------- Envoyer ou copier ----------
  const texteLien = (o, p, lien) => `Salut ${prenomDe(p.name)} ! ${prenomDe(monNomDans(o.groupId))} t’invite à jouer (${court(o.course)}, ${o.dates.length > 1 ? o.dates.length + ' dates' : fmtDate(o.dates[0], o)}). Réponds ici, sans compte : ${lien}`;
  // Rend false si rien n'est parti (STOP, erreur) : l'envoi n'est alors pas noté
  async function envoyerLien(o, p) {
    if (!p.phone || refuseTexto(p) || !(joueursInvites(o) || []).includes(p)) return false;
    await chargerEnvois(o); const premier = (S.invEtat || {}).gid === o.groupId && !S.invEtat.panne && !(envoiDe(o, p) || {}).envoye;
    // Rien n'est parti : une première invitation est effacée, pour que le joueur puisse encore répondre par le lien de groupe
    const rate = async () => { if (premier) await Store.inv('inv_retirer', { p_app: 'fanion', p_groupe: o.groupId, p_membre: membreDe(o, p), p_effacer: true }).catch(() => 0); return false; };
    const { lien, arret } = await Store.inviterPerso(o, p); if (arret) { retenirStop([p.phone]); return rate(); }
    const auto = BETA || await smsService();
    // Noté avant d'ouvrir Messages : sur le téléphone, l'app passe alors à l'arrière-plan
    const n = await Store.noterInvite(o, p, auto ? 'texto' : 'sms'); if (n && n.ok === false) return rate();
    return await openSms([dix(p.phone)], texteLien(o, p, lien)) !== false || rate();
  }
  async function copierLien(o, p) {
    const { lien } = await Store.inviterPerso(o, p); await Store.noterInvite(o, p, 'copie');
    try { await navigator.clipboard.writeText(lien); toast(`Le lien de ${prenomDe(p.name)} est copié.`); return ''; } catch (e) { return lien; }
  }
  function liensSheet(o) {
    const repondu = p => offreReps(o).some(r => L.norm(r.name || '') === L.norm(p.name));
    let occupe = false, montre = {};
    const draw = sh => {
      const l = invitesPerso(o), aEnvoyer = l.filter(p => p.phone && !refuseTexto(p) && !repondu(p) && !(envoiDe(o, p) || {}).envoye), auto = BETA || S.smsReady;
      const etat = p => { const e = envoiDe(o, p) || {}; return repondu(p) ? 'A répondu' : e.vu ? 'Lien ouvert' : e.envoye ? 'Lien envoyé' : refuseTexto(p) ? 'Pas de texto' : p.phone ? 'À envoyer' : 'Pas de cellulaire'; };
      sh.innerHTML = `<h3>Un lien par joueur</h3><p class="note">Chaque joueur répond avec son propre lien, sans compte, et personne ne peut répondre à sa place. Un nouveau lien remplace l’ancien.</p>
        <ul class="liens-l">${l.map(p => `<li><div><b>${esc(p.name)}</b><small>${etat(p)}</small></div>
          ${p.phone && !refuseTexto(p) ? `<button class="btn small" type="button" data-lenvoi="${esc(p.id)}" ${occupe ? 'disabled' : ''} aria-label="Envoyer à ${esc(p.name)}">Envoyer</button>` : ''}<button class="btn ghost small" type="button" data-lcopie="${esc(p.id)}" ${occupe ? 'disabled' : ''} aria-label="Copier le lien de ${esc(p.name)}">Copier</button>
          ${montre[p.id] ? `<input type="text" readonly value="${esc(montre[p.id])}" aria-label="Lien de ${esc(p.name)}">` : ''}</li>`).join('')}</ul>
        <div class="row">${auto && aEnvoyer.length > 1 ? `<button class="btn sms-btn" type="button" data-ltous ${occupe ? 'disabled' : ''}>${occupe ? 'Un instant…' : `Tous (${aEnvoyer.length})`}</button>` : ''}<button class="btn ghost small" type="button" data-close>Fermer</button></div>`;
      const faire = f => async () => { if (occupe) return; occupe = true; draw(sh); try { await f(); } catch (e) { toast('Ça n’a pas marché. Réessaie dans un instant.'); } await chargerEnvois(o, true); occupe = false; if (!$('#sheetWrap').hidden && sh.querySelector('.liens-l')) draw(sh); };
      const joueur = id => l.find(p => p.id === id);
      sh.querySelectorAll('[data-lenvoi]').forEach(b => b.onclick = faire(async () => { const p = joueur(b.dataset.lenvoi); if (!await envoyerLien(o, p)) toast(`Rien n’est parti pour ${prenomDe(p.name)}. Copie-lui son lien.`); }));
      sh.querySelectorAll('[data-lcopie]').forEach(b => b.onclick = faire(async () => { const x = await copierLien(o, joueur(b.dataset.lcopie)); if (x) montre[b.dataset.lcopie] = x; }));
      const t = sh.querySelector('[data-ltous]');
      if (t) t.onclick = faire(async () => { let n = 0; for (const p of aEnvoyer) if (await envoyerLien(o, p)) n++; toast(`${BETA ? 'Bêta : ' : ''}${n} texto${n > 1 ? 's' : ''} ${BETA ? 'simulé' : 'envoyé'}${n > 1 ? 's' : ''}, un par joueur${BETA ? '. Rien n’est parti.' : '.'}`); });
      sh.querySelector('[data-close]').onclick = () => { closeSheet(); render(); };
    };
    openSheet('', draw);
    Promise.all([chargerEnvois(o, true), BETA ? null : smsService()]).then(() => { const sh = $('#sheet'); if (!occupe && !$('#sheetWrap').hidden && sh.querySelector('.liens-l')) draw(sh); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-liens]'); if (b) { const o = (S.offres || []).find(x => x.id === b.dataset.liens); if (o) liensSheet(o); return; }
    const a = e.target.closest && e.target.closest('[data-oarret]'); if (a) { a.disabled = true; Store.inv('inv_arreter_textos', { p_jeton: S.inviteJeton }).then(() => { S.inviteArret = true; render(); }).catch(() => { a.disabled = false; toast('Ça n’a pas marché. Réessaie dans un instant.'); }); }
  });

  // ---------- Le joueur : son lien ----------
  // Le jeton est lu au démarrage, retiré de l'adresse, et gardé pour l'onglet : un rechargement marche encore
  function lireJeton() {
    const id = new URLSearchParams(location.search).get('offre'); if (!id) return '';
    const cle = 'fanion.lien.' + id; let j = jetonDuLien(location.hash);
    try { if (j) { sessionStorage.setItem(cle, j); history.replaceState(history.state, '', location.pathname + location.search); } else j = sessionStorage.getItem(cle) || ''; } catch (e) { }
    return j;
  }
  S.inviteJeton = lireJeton();
  // L'invitation du joueur sans compte : par son lien personnel, sinon par l'ancien lien (le même pour tous)
  async function chargerInvitation(id) {
    if (!S.inviteJeton) return Store.offrePublique(id);
    let r; try { r = await Store.inv('invitation_voir', { p_jeton: S.inviteJeton }); } catch (e) { S.lienPanne = true; return null; }
    if (!r || !r.ok || !r.offre || r.offre.id !== id) { S.lienMort = true; return null; }
    S.inviteNom = r.nom; S.inviteTextos = !!r.textos; S.inviteArret = !!r.arret; return r.offre;
  }
  const lienMortHtml = () => S.lienPanne ? '<section class="card"><h2>Pas de réponse</h2><p class="note">Vérifie ta connexion, puis rouvre ton lien.</p></section>'
    : `<section class="card"><h2>Ce lien ne marche plus</h2><p class="note">Il a peut-être été remplacé : ouvre le plus récent, ou demande à ton organisateur de te le renvoyer. Avec ton compte, tu peux aussi répondre dans l’app.</p><button class="btn" type="button" data-ocontinuer>Continuer</button></section>`;
  const lienPiedHtml = () => !S.sansCompte || !S.inviteJeton || !S.inviteTextos ? '' : S.inviteArret ? '<p class="note">Tu ne reçois plus de textos du Fanion.</p>'
    : '<p class="note">Tu ne veux plus de textos du Fanion ? <button class="linkbtn" type="button" data-oarret>Arrêter</button></p>';
  // Enregistre la réponse sans compte ; rend la clé de la réponse
  async function repondreInvitation(o, me, key, rep) {
    if (!S.inviteJeton) {
      try { await Store.repondreSansCompte(o.id, me, key, rep); return key; }
      catch (x) { throw /lien_personnel/.test(x.message) ? new Error(`${prenomDe(me)} a reçu son propre lien : réponds avec celui-là, ou avec ton compte.`) : x; }
    }
    const r = await Store.inv('invitation_repondre', { p_jeton: S.inviteJeton, p_rep: rep });
    if (!r.ok) throw new Error({ lien_invalide: 'ce lien a été remplacé, ouvre le plus récent.', foursomes: 'les foursomes sont formés, touche « Continuer » pour changer ta réponse avec ton compte.' }[r.raison] || 'réessaie dans un instant.');
    return r.cle;
  }
