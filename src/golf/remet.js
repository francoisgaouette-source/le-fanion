  // =====================================================================
  // « On remet ça? » (feuille de route n° 3, décidée; précisions acceptées par Francois le 11 décembre 2026, croissance.md) :
  // après une sortie, le capitaine voit sur l'Accueil « On remet ça? Les N mêmes, au même terrain ». « Remettre » ouvre
  // l'invitation déjà remplie : même terrain, mêmes trous, même heure une semaine plus tard, même délai pour répondre,
  // ceux qui ont dit Oui cochés d'avance, les autres invités décochés. Il peut tout changer, puis il envoie.
  //  - capitaine seulement (celui qui a envoyé l'invitation);
  //  - visible jusqu'à 30 jours après la sortie, jusqu'à la prochaine ronde qu'il crée, ou jusqu'à « Fermer »; jamais de rappel;
  //  - la nouvelle invitation garde « suiteDe » : on pourra compter les gangs qui remettent ça.
  // =====================================================================
  const REMET_FERMES = 'fanion.remet.fermes', REMET_JOURS = 30;
  const finOffre = o => Math.max(...(o.dates || [0]));
  function remetCandidat() {
    if (Store.needLogin || S.sansCompte || typeof canOrganize !== 'function' || !canOrganize()) return null;
    const moi = L.norm(monNomDans(Store.gid) || ls.get('pelland.me', '') || ''); if (!moi) return null;
    const l = (S.offres || []).filter(o => !o.comp && o.type !== 'liste' && monCoin(o)), fermes = ls.get(REMET_FERMES, []) || [];
    const mien = o => L.norm(o.by || '') === moi;
    const c = l.filter(o => mien(o) && (o.dates || []).length && finOffre(o) < Date.now() && Date.now() - finOffre(o) < REMET_JOURS * 864e5 && !fermes.includes(o.id))
      .sort((a, b) => finOffre(b) - finOffre(a))[0];
    if (!c) return null;
    // Une ronde créée depuis la sortie : c'est déjà remis
    if (l.some(o => o.id !== c.id && mien(o) && (o.createdAt || 0) > finOffre(c))) return null;
    const dt = finOffre(c), reps = offreReps(c);
    const oui = reps.filter(r => (r.dates || []).includes(dt)).map(r => r.name).filter(Boolean);
    const autres = (c.invites || []).filter(n => !oui.some(x => L.norm(x) === L.norm(n)));
    if (oui.length < 2) return null;   // seul, ce n'est pas une gang à réinviter
    return { o: c, dt, oui, autres };
  }
  // La même heure, une semaine plus tard (ou plus, jusqu'à ce que ce soit dans au moins 2 heures)
  function remetDate(dt) { let d = dt + 7 * 864e5; while (d < Date.now() + 2 * 3600e3) d += 7 * 864e5; return d; }
  const localIso = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  function remetBrouillon(c) {
    const o = c.o, nd = remetDate(c.dt);
    let dl = nd - Math.max(3600e3, c.dt - (o.deadline || c.dt - 864e5)); if (dl < Date.now() + 3600e3) dl = Math.max(Date.now() + 3600e3, nd - 12 * 3600e3);
    const di = localIso(dl);
    // Chaque ligne = une fiche. Cochée d'avance seulement si c'est sûrement elle : seule à porter ce nom, et déjà invitée la dernière fois
    // (une ronde plus ancienne n'a que les noms : l'organisateur vérifie avant d'envoyer)
    const lignes = [...c.oui.map(n => [n, 1]), ...c.autres.map(n => [n, 0])].flatMap(([n, oui]) => { const l = (S.players || []).filter(p => L.norm(p.name) === L.norm(n));
      return l.length ? l.map(p => { const connue = !idsConnus(o) || o.invitesIds.includes(p.id); return { n, id: p.id, coche: !!oui && l.length === 1 && connue, detail: l.length > 1 || !connue ? finCell(p) : '' }; }) : [{ n, id: '' }]; });
    return { etiquette: '', course: o.course, place: o.place || '', dates: [localIso(nd)], du: '', au: '', departs: o.departs || 1, deadline: di.slice(0, 10), heure: di.slice(11, 16),
      rappels: o.rappels && o.rappels.length ? o.rappels.slice() : ['veille', 'matin'], relanceH: o.relanceH == null ? 24 : o.relanceH, trous: o.trous || '18', tchoix: 'org', tee: '',
      remet: { de: o.id, lignes, coches: lignes.filter(x => x.coche).map(x => x.id) } };
  }
  function carteRemet() {
    const c = remetCandidat(); if (!c) return '';
    const j = new Date(remetDate(c.dt)).toLocaleDateString('fr-CA', { weekday: 'long' }), d0 = new Date(c.dt), h = `${d0.getHours()} h${d0.getMinutes() ? ' ' + String(d0.getMinutes()).padStart(2, '0') : ''}`;
    return `<section class="card mp-action acc-remet"><div class="mp-action-h"><small>Ta dernière sortie · ${esc(court(c.o.course))}</small></div>
      <h2>On remet ça?</h2>
      <p class="note">Les ${c.oui.length} mêmes, au même terrain : ${esc(j)} prochain, ${esc(h)}. Tu vérifies l’invitation avant de l’envoyer.</p>
      <div class="row"><button class="btn" type="button" data-remet="${esc(c.o.id)}">Remettre</button><button class="btn ghost small" type="button" data-remet-fermer="${esc(c.o.id)}">Fermer</button></div></section>`;
  }
  // Dans le formulaire : qui inviter, cochés d'avance (ceux qui ont joué), les autres invités décochés
  function remetChoixHtml(f) {
    const r = f.remet || {};
    return `<div class="lbl">Qui inviter</div><div class="choix-noms">${(r.lignes || []).map(({ n, id, detail }) => {
      return `<label class="org-coche"><input type="checkbox" data-ofremet value="${esc(id)}" ${id && (r.coches || []).includes(id) ? 'checked' : ''} ${id ? '' : 'disabled'}> ${esc(n)}${id ? `<small>${esc(detail || '')}</small>` : ' <small>(plus dans tes joueurs)</small>'}</label>`; }).join('')}</div>
      <p class="note">Cochés : ceux qui ont joué la dernière fois.</p>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const r = e.target.closest('[data-remet]');
    if (r) { const c = remetCandidat(); if (!c || c.o.id !== r.dataset.remet) return; go('quatuors', { orgDraft: remetBrouillon(c) }); window.scrollTo(0, 0); return; }
    const f = e.target.closest('[data-remet-fermer]');
    if (f) { const l = ls.get(REMET_FERMES, []) || []; if (!l.includes(f.dataset.remetFermer)) l.push(f.dataset.remetFermer); ls.set(REMET_FERMES, l.slice(-30)); render(); }
  });
