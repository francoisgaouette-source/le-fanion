  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  // Menu commun aux trois appareils (brief UI v2 et décisions de Francois, 6 décembre 2026) :
  // Accueil, Groupe (mes joueurs, organisateur), Ronde, Enjeux, Résultats, Apprendre, Réglages.
  // Plus de rôle « propriétaire » à l'écran : l'organisateur (canOrganize) et les participants.
  const VUES_RONDE = ['quatuors', 'setup', 'game', 'join', 'offre', 'jeux', 'jeuEdit'];
  const VUES_RESULTATS = ['live', 'history', 'comps', 'compOrg', 'comp', 'compEdit'];
  const VUES_APPRENDRE = ['apprendre', 'regles', 'etiquette', 'academie', 'labo'];
  // Ronde : la partie ouverte s'il y en a une ; sinon l'organisateur organise, le participant voit les parties en cours
  const allerRonde = () => S.game && S.game.id ? openGame(S.game.id) : go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null });   // l'accueil de Ronde
  const ONGLETS_GOLF = [
    { texte: 'Accueil', vue: 'home', icone: 'accueil', vues: ['home', 'voyages'] },
    { texte: 'Groupe', vue: 'players', icone: 'joueurs', vues: ['players'], visible: () => canOrganize(), action: () => go('players', { pMode: 'banque' }), racine: v => v === 'players' },
    { texte: 'Ronde', vue: 'quatuors', icone: 'parties', vues: VUES_RONDE, action: allerRonde, racine: v => v === 'quatuors' },
    { texte: 'Enjeux', vue: 'listes', icone: 'enjeux', vues: ['listes', 'argent'] },   // Argent est dans Enjeux (Francois, 6 décembre 2026)
    { texte: 'Résultats', vue: 'live', icone: 'stats', vues: VUES_RESULTATS, action: () => go('live', { histTab: 'tout' }), racine: v => ['live', 'history'].includes(v) },
    { texte: 'Apprendre', vue: 'apprendre', icone: 'academie', vues: VUES_APPRENDRE },
    // Réglages : l'écran commun de L'Établi (compte : Mon profil, forfait, factures…) ; toujours le dernier onglet
    { texte: 'Réglages', vue: 'compte', icone: 'reglages', vues: ['compte', 'profil'] },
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
  // Menu de gauche sur ordinateur : les mêmes entrées qu'au téléphone et à l'iPad (brief UI v2, 6 décembre 2026) ;
  // Réglages en bas à gauche. Les nouveaux jeux, terrains et compétitions se demandent par l'ampoule (💡).
  function menuGolf() {
    const v = S.view, hist = S.histTab || 'parties', org = canOrganize();
    return [
      { titre: 'Accueil', icone: 'accueil', actif: v === 'home', action: () => go('home') },
      // Groupe : « Gérer mes joueurs » (écran players). L'ancien tableau du Groupe est retiré (demande de Francois, 6 décembre 2026).
      ...(!org ? [] : [{ titre: 'Groupe', icone: 'joueurs', actif: v === 'players', action: () => go('players', { pMode: 'banque' }) }]),
      // Comme la maquette (6 décembre 2026) : les 5 onglets de la ronde sont sous « Ronde » ; la carte d'une partie est dans Pointage
      { titre: 'Ronde', icone: 'parties', items: ONGLETS_RONDE.map(([k, t]) => ({ texte: t,
        actif: (v === 'quatuors' && !!(S.rondeSel || S.rondeTab) && (ONGLETS_RONDE.some(x => x[0] === S.rondeTab) ? S.rondeTab : 'invites') === k) || (k === 'pointage' && v === 'game') || (k === 'jeu' && ['jeux', 'jeuEdit'].includes(v)) || (k === 'invites' && ['setup', 'offre'].includes(v)),
        action: () => go('quatuors', { rondeTab: k }) })) },
      // Compétitions, juste sous Ronde (demande de Francois, 6 décembre 2026) : sorties de Résultats
      { titre: 'Compétitions', icone: 'trophee', items: [
        { texte: 'Mes compétitions', actif: (['live', 'history'].includes(v) && hist === 'comps') || v === 'comp' || v === 'comps' || v === 'compEdit', action: () => go(v === 'history' ? 'history' : 'live', { histTab: 'comps' }) },
        ...(org ? [{ texte: 'Organiser une compétition', actif: v === 'compOrg', action: () => go('compOrg') }] : []),
      ] },
      // Comme la maquette : En cours et Terminés sous « Enjeux »
      { titre: 'Enjeux', icone: 'enjeux', items: [['encours', 'En cours'], ['termines', 'Terminés']].map(([k, t]) => ({ texte: t,
        actif: v === 'listes' && (S.liTab || 'encours') === k, action: () => go('listes', { liTab: k }) })).concat([{ texte: 'Argent', actif: v === 'argent', action: () => go('argent') }]) },
      // Résultats : un seul clic, tout sur la même page (demande de Francois, 6 décembre 2026) : plus de sous-menu
      { titre: 'Résultats', icone: 'stats', actif: ['live', 'history'].includes(v) && hist === 'tout', action: () => go('live', { histTab: 'tout' }) },
      { titre: 'Apprendre', icone: 'academie', items: [
        { texte: 'Académie', actif: v === 'academie', action: () => go('academie') },
        { texte: 'Laboratoire', actif: v === 'labo', action: () => go('labo') },
        { texte: 'Règles', actif: v === 'regles', action: () => go('regles') },
        { texte: 'Étiquette', actif: v === 'etiquette', action: () => go('etiquette') },
      ] },
      // En bas à gauche, toujours visible
      { titre: 'Réglages', icone: 'reglages', bas: true, actif: v === 'compte' || v === 'profil', action: () => go('compte') },
    ];
  }
  // « Partie en cours » : la partie ouverte, sinon la liste des parties en cours
  function allerRondeEnCours() { if (S.game && S.game.id) openGame(S.game.id); else go('live', { histTab: 'parties' }); }

