  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  const ONGLETS_GOLF = [
    { texte: 'Accueil', vue: 'home', icone: 'accueil', vues: ['home', 'live', 'history', 'game', 'setup', 'quatuors', 'join', 'offre'] },
    { texte: 'Parcours', vue: 'courses', icone: 'parcours', vues: ['courses', 'course', 'clubs'] },
    { texte: 'Joueurs', vue: 'players', icone: 'joueurs', vues: ['players', 'groupe'] },
    { texte: 'Stats', long: 'Statistiques', vue: 'comps', icone: 'stats', vues: ['comps', 'comp', 'compEdit', 'jeux', 'jeuEdit'] },
    // Téléphone et iPad (sans menu de gauche) : Règles, Étiquette, Académie et Laboratoire sous « Apprendre » (2 décembre 2026)
    { texte: 'Apprendre', vue: 'apprendre', icone: 'academie', vues: ['apprendre', 'regles', 'etiquette', 'academie', 'labo'] },
  ];
  // Trous joués (au moins un score) et nombre de trous de la partie
  function avancePartie(g) {
    const [h0, h1] = L.holeRange(g), n = h1 - h0 + 1;
    let joues = 0; for (let h = h0; h <= h1; h++) if (((g.scores || {})[h] || []).some(v => v != null)) joues++;
    return { n, joues, pct: Math.round(100 * joues / n) };
  }
  // Colonne de droite (ordinateur) : les détails de la partie ouverte
  function detailGolf(view) {
    const g = S.game; if (view !== 'game' || !g) return '';
    const h = g.currentHole || 1, hi = L.holeInfo(g, h, 0), a = avancePartie(g), [h0] = L.holeRange(g);
    return `<h2>Détails de la partie</h2>
      <dl class="det-liste">
        <div><dt>Trou actuel</dt><dd>${h - h0 + 1} / ${a.n}</dd></div>
        <div><dt>Normale (par)</dt><dd>${hi.par}</dd></div>
        <div><dt>Joueurs</dt><dd>${g.players.length}</dd></div>
        <div><dt>Parcours</dt><dd>${esc(g.course.name)}</dd></div>
      </dl>
      <h3>Progression</h3>
      <div class="det-barre" role="progressbar" aria-valuemin="0" aria-valuemax="${a.n}" aria-valuenow="${a.joues}"><span style="width:${a.pct}%"></span></div>
      <p class="note">${a.pct} % (${a.joues} / ${a.n} trous joués)</p>
      <p class="note">${g.players.map(p => esc(p.name)).join(', ')}</p>`;
  }
  // Liste à gauche (iPad paysage) : les parties en cours, la partie ouverte en évidence
  function listeGolf(view) {
    if (!['game', 'live', 'history'].includes(view)) return '';
    if (S.historyList == null) { if (!S.listeChargement) { S.listeChargement = true; Store.listGames().then(l => { S.historyList = l; S.listeChargement = false; render(); }).catch(() => { S.listeChargement = false; }); } return '<h2>Parties</h2><p class="note">Chargement…</p>'; }
    const l = S.historyList.filter(g => g.status !== 'terminée').slice(0, 30);
    const fmt = g => new Date(g.createdAt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' });
    return `<h2>Parties</h2>${l.length ? `<div class="lg-items">${l.map(g => `<button type="button" class="lg-item ${S.game && S.game.id === g.id ? 'choisi' : ''}" data-liste-partie="${esc(g.id)}"><b>${esc(fmt(g))} · ${esc(g.course.name.replace(/^Club de golf /i, ''))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}</small></button>`).join('')}</div>` : '<p class="note">Aucune partie en cours.</p>'}
      <button class="btn small" type="button" data-typepartie>Créer une partie</button>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-liste-partie]'); if (b) openGame(b.dataset.listePartie); });
  // Menu de gauche sur ordinateur (demande de Francois, 1er décembre 2026) : Banques, Groupes, Parties, Compétitions, Résultats
  async function changerGroupe(g) {
    if (g.gid === Store.gid) { go('groupe'); return; }
    try { ls.set('pelland.ouvrirGroupe', true); await Store.switchGroup(g); ls.set('pelland.lastGame', null); location.href = location.pathname; } catch (e) { toast(e.message); }
  }
  function menuGolf() {
    const v = S.view, hist = S.histTab || 'parties';
    const groupes = (S.myPlayers || []).filter(x => !x.archived && !x.deleted);
    if (!groupes.some(x => x.gid === Store.gid)) groupes.unshift({ gid: Store.gid, name: groupName() });
    return [
      { titre: 'Accueil', icone: 'accueil', actif: v === 'home', action: () => go('home') },
      { titre: 'Banques', icone: 'banques', items: [
        { texte: 'Joueurs', actif: v === 'players', action: () => go('players', { pMode: 'banque' }) },
        { texte: 'Terrains', actif: ['courses', 'course', 'clubs'].includes(v), action: () => go('courses') },
        { texte: 'Jeux', actif: ['jeux', 'jeuEdit'].includes(v), action: () => go('jeux') },
        { texte: 'Compétitions', actif: (v === 'comps' && !S.compLive) || (v === 'compEdit' && !!(S.compDraft || {}).id), action: () => go('comps', { compLive: false }) },
      ] },
      { titre: 'Groupes', icone: 'joueurs', items: groupes.map(g => ({ texte: g.name || g.gid, actif: v === 'groupe' && g.gid === Store.gid, action: () => changerGroupe(g) }))
        .concat([{ texte: '+ Créer un groupe', action: () => Store.groupeGratuit().then(g => g ? deuxiemeGroupeSheet(g) : newGroupSheet()).catch(() => newGroupSheet()) }]) },
      { titre: 'Parties', icone: 'parties', items: [
        { texte: 'Créer une partie', actif: v === 'setup', action: () => typePartieSheet() },
        { texte: 'Organiser', actif: v === 'quatuors', action: () => go('quatuors') },
      ] },
      // Compétitions : « Organiser » ouvre une nouvelle compétition (format au choix). Celles en cours sont sous Résultats.
      { titre: 'Compétitions', icone: 'trophee', items: [
        { texte: 'Organiser', actif: v === 'compEdit' && !(S.compDraft || {}).id, action: () => isProprio() ? go('compEdit', { compDraft: newCompDraft('match') }) : toast('Seul le propriétaire du groupe peut organiser une compétition.') },
      ] },
      // En bas à gauche, toujours visibles : Règles, Étiquette, Académie, Laboratoire (apprendre.js ; demande de Francois, 2 décembre 2026)
      { titre: 'Règles', icone: 'regles', bas: true, actif: v === 'regles', action: () => go('regles') },
      { titre: 'Étiquette', icone: 'etiquette', bas: true, actif: v === 'etiquette', action: () => go('etiquette') },
      { titre: 'Académie', icone: 'academie', bas: true, actif: v === 'academie', action: () => go('academie') },
      { titre: 'Laboratoire', icone: 'labo', bas: true, actif: v === 'labo', action: () => go('labo') },
      { titre: 'Résultats', icone: 'stats', items: [
        { texte: 'Parties en cours', actif: v === 'live' || v === 'game', action: () => go('live') },
        { texte: 'Compétitions en cours', actif: (v === 'comps' && !!S.compLive) || v === 'comp', action: () => go('comps', { compLive: true }) },
        { texte: 'Parties terminées', actif: v === 'history' && hist === 'parties', action: () => go('history', { histTab: 'parties' }) },
        { texte: 'Compétitions terminées', actif: v === 'history' && hist === 'comps', action: () => go('history', { histTab: 'comps' }) },
      ] },
    ];
  }

  // Téléphone et iPad : le groupe en haut de l'accueil (il n'y a pas de menu de gauche). Un toucher ouvre ce choix :
  // la page du groupe, un autre groupe, ou créer un groupe (demande de Francois, 2 décembre 2026).
  function groupesSheet() {
    const groupes = (S.myPlayers || []).filter(x => !x.archived && !x.deleted && x.gid !== Store.gid);
    openSheet(`<h3>${esc(groupName())}</h3>
      <div class="list"><button type="button" class="item" data-gs="page"><b>Voir la page du groupe</b><span>Membres et parties</span></button>
        ${groupes.map((g, i) => `<button type="button" class="item" data-gs="${i}"><b>${esc(g.name || g.gid)}</b><span>Passer à ce groupe</span></button>`).join('')}
        <button type="button" class="item" data-gs="creer"><b>+ Créer un groupe</b></button></div>
      <button class="btn ghost" data-close type="button">Fermer</button>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-gs]').forEach(b => b.onclick = () => {
        const k = b.dataset.gs; closeSheet();
        if (k === 'page') go('groupe');
        else if (k === 'creer') Store.groupeGratuit().then(g => g ? deuxiemeGroupeSheet(g) : newGroupSheet()).catch(() => newGroupSheet());
        else changerGroupe(groupes[+k]);
      });
    });
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-accueil-groupe]')) groupesSheet(); });
