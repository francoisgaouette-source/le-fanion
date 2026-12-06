  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  const ONGLETS_GOLF = [
    // Un compte joueur (pas organisateur) : Accueil, Résultats et Apprendre (décision de Francois, 3 décembre 2026)
    { texte: 'Accueil', vue: 'home', icone: 'accueil', get vues() { return ['home', ...(canOrganize() ? ['live', 'history', 'argent'] : []), 'game', 'setup', 'quatuors', 'join', 'offre', 'profil', 'listes']; } },
    { texte: 'Joueurs', vue: 'players', icone: 'joueurs', vues: ['players'], visible: () => canOrganize() },
    { texte: 'Stats', long: 'Statistiques', vue: 'comps', icone: 'stats', vues: ['comps', 'compOrg', 'comp', 'compEdit', 'jeux', 'jeuEdit'], visible: () => canOrganize() },
    { texte: 'Résultats', vue: 'history', icone: 'stats', vues: ['live', 'history', 'argent', 'comps', 'comp'], visible: () => !canOrganize() },
    // Téléphone et iPad (sans menu de gauche) : Règles, Étiquette, Académie et Laboratoire sous « Apprendre » (2 décembre 2026)
    { texte: 'Apprendre', vue: 'apprendre', icone: 'academie', vues: ['apprendre', 'regles', 'etiquette', 'academie', 'labo'] },
    // Réglages : toujours le dernier onglet (etabli-reglages, 6 décembre 2026)
    { texte: 'Réglages', vue: 'compte', icone: 'reglages', vues: ['compte'] },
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
    return `<h2>Parties</h2>${l.length ? `<div class="lg-items">${l.map(g => `<button type="button" class="lg-item ${S.game && S.game.id === g.id ? 'choisi' : ''}" data-liste-partie="${esc(g.id)}"><b>${esc(fmt(g))} · ${esc(g.course.name.replace(/^Club de golf /i, ''))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}</small></button>`).join('')}</div>` : '<p class="note">Aucune partie en cours.</p>'}`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-liste-partie]'); if (b) openGame(b.dataset.listePartie); });
  // Menu de gauche sur ordinateur (demande de Francois, 1er décembre 2026) : Banques, Groupes, Parties, Compétitions, Résultats

  function menuGolf() {
    const v = S.view, hist = S.histTab || 'parties';
    return [
      // Le profil s'ouvre par le bouton « Profil » en haut, à côté du rond du compte (demande de Francois, 5 décembre 2026)
      { titre: 'Accueil', icone: 'accueil', actif: v === 'home', action: () => go('home') },
      // Banques et Organiser : seulement pour le propriétaire du compte organisateur
      ...(!canOrganize() ? [] : [{ titre: 'Banques', icone: 'banques', items: [
        { texte: 'Joueurs', actif: v === 'players', action: () => go('players', { pMode: 'banque' }) },
        { texte: 'Jeux', actif: ['jeux', 'jeuEdit'].includes(v), action: () => go('jeux') },
        { texte: 'Compétitions', actif: (v === 'comps' && !S.compLive) || (v === 'compEdit' && !!(S.compDraft || {}).id), action: () => go('comps', { compLive: false }) },
      ] }]),
      // Organiser : des parties ou une compétition (nouvelle compétition, format au choix ; celles en cours sont sous Résultats)
      // Seul le propriétaire du compte organisateur organise (et efface) parties, voyages et compétitions (décision de Francois, 3 décembre 2026)
      ...(!canOrganize() ? [] : [{ titre: 'Organiser', icone: 'parties', items: [
        { texte: 'Parties', actif: v === 'quatuors', action: () => go('quatuors') },
        // Voyages : bientôt (demande de Francois, 4 décembre 2026) ; l'écran reste dans le code
        { texte: 'Voyages · bientôt', actif: false, action: () => toast('Les voyages arrivent bientôt.') },
        { texte: 'Compétitions', actif: v === 'compOrg' || (v === 'compEdit' && !(S.compDraft || {}).id), action: () => isProprio() ? go('compOrg') : toast('Seul l’organisateur peut organiser une compétition.') },
        // Listes : la cagnotte du trou d'un coup (listes.js, demande de Francois, 4 décembre 2026)
        { texte: 'Listes', actif: v === 'listes', action: () => go('listes') },
      ] }]),
      // En bas à gauche, toujours visibles : Règles, Étiquette, Académie, Laboratoire (apprendre.js ; demande de Francois, 2 décembre 2026)
      { titre: 'Règles', icone: 'regles', bas: true, actif: v === 'regles', action: () => go('regles') },
      { titre: 'Étiquette', icone: 'etiquette', bas: true, actif: v === 'etiquette', action: () => go('etiquette') },
      { titre: 'Académie', icone: 'academie', bas: true, actif: v === 'academie', action: () => go('academie') },
      { titre: 'Laboratoire', icone: 'labo', bas: true, actif: v === 'labo', action: () => go('labo') },
      // Réglages : en bas du menu latéral (etabli-reglages, 6 décembre 2026)
      { titre: 'Réglages', icone: 'reglages', bas: true, actif: v === 'compte', action: () => go('compte') },
      { titre: 'Résultats', icone: 'stats', items: [
        // Résultats : Parties et Compétitions en sous-menus ; En cours / Terminés en onglets dans la page (demande de Francois, 4 décembre 2026)
        { texte: 'Parties', actif: (['live', 'history'].includes(v) && hist === 'parties') || v === 'game', action: () => go(v === 'history' ? 'history' : 'live', { histTab: 'parties' }) },
        { texte: 'Argent', actif: v === 'argent', action: () => go('argent') },
        { texte: 'Compétitions', actif: (['live', 'history'].includes(v) && hist === 'comps') || v === 'comp' || (v === 'comps' && !!S.compLive), action: () => go(v === 'history' ? 'history' : 'live', { histTab: 'comps' }) },
      ] },
    ].map(m => m.items ? { ...m, items: [...m.items].sort((x, y) => x.texte.localeCompare(y.texte, 'fr')) } : m);   // sous-menus en ordre alphabétique (demande de Francois, 3 décembre 2026)
  }

