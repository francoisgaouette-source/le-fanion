  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  // Menu commun aux trois appareils (brief UI v2 et décisions de Francois, 6 décembre 2026) :
  // Accueil, Groupe (mes joueurs, organisateur), Ronde, Enjeux, Résultats, Apprendre, Réglages.
  // Plus de rôle « propriétaire » à l'écran : l'organisateur (canOrganize) et les participants.
  const VUES_RONDE = ['quatuors', 'setup', 'game', 'join', 'offre', 'jeux', 'jeuEdit'];
  const VUES_RESULTATS = ['live', 'history', 'saison', 'ligue', 'comps', 'compOrg', 'comp', 'compEdit'];
  // Une compétition en préparation s'ouvre avec la page d'une ronde : le menu Compétition reste allumé (Francois, 8 décembre 2026)
  const compOuverte = () => S.view === 'quatuors' && ((S.orgDraft && S.orgDraft.comp) || (S.rondeSel && (S.offres || []).some(o => o.comp && o.id === String(S.rondeSel).split('|')[0])));
  const VUES_APPRENDRE = ['apprendre', 'regles', 'etiquette', 'academie', 'histoire'];
  // Ronde : la partie ouverte s'il y en a une ; sinon l'organisateur organise, le participant voit les parties en cours
  const allerRonde = () => S.game && S.game.id ? openGame(S.game.id) : go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null });   // l'accueil de Ronde
  const ONGLETS_GOLF = [
    { texte: 'Accueil', vue: 'home', icone: 'accueil', vues: ['home', 'voyages', 'dispos'] },
    { texte: 'Groupe', vue: 'players', icone: 'joueurs', vues: ['players'], visible: () => canOrganize(), action: () => go('players', { pMode: 'banque' }), racine: v => v === 'players' },
    { texte: 'Ronde', vue: 'quatuors', icone: 'parties', vues: VUES_RONDE, action: allerRonde, racine: v => v === 'quatuors', visible: () => !voirVitrinePlus() },
    { texte: 'Pari', vue: 'listes', icone: 'enjeux', vues: ['listes', 'argent'], visible: () => !voirVitrinePlus() },   // Argent est dans Paris (Francois, 6 décembre 2026)
    { texte: 'Résultats', vue: 'live', icone: 'stats', vues: VUES_RESULTATS, action: () => go('live', { histTab: 'tout' }), racine: v => ['live', 'history'].includes(v), visible: () => !voirVitrinePlus() },
    { texte: 'Apprendre', vue: 'apprendre', icone: 'academie', vues: VUES_APPRENDRE, visible: () => !voirVitrinePlus() },
    // Le Laboratoire, une section à lui (Francois, 9 décembre 2026) : mes parties, mon élan, mes notes
    { texte: 'Labo', vue: 'labo', icone: 'labo', vues: ['labo'], visible: () => !voirVitrinePlus() },
    // « Découvrir Joueur Plus » et « Devenir Capitaine » (Francois, 8 décembre 2026) : chacun ouvre la page de son forfait
    { texte: `Découvrir ${NF('participant')}`, vue: 'vitrinePlus', icone: 'compte', vues: ['vitrinePlus'], visible: () => voirVitrinePlus() },
    { texte: `Devenir ${NF('organisateur')}`, vue: 'vitrineOrg', icone: 'joueurs', vues: ['vitrineOrg'], visible: () => voirVitrineOrg() },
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
  // « Découvrir Joueur Plus » et « Devenir Capitaine » (Francois, 8 décembre 2026) : des mots qui donnent le goût de cliquer ;
  // chacun ouvre la page de son forfait. En orange, dans la barre du haut à droite, à côté de l'ampoule (Francois, 9 décembre 2026).
  // Sur ordinateur seulement : au téléphone et à l'iPad, ils restent dans les onglets du bas.
  function barreOffres(plus, capitaine, v) {
    const el = $('#barOffres'); if (!el) return;
    const h = (plus ? `<button type="button" class="bar-offre${v === 'vitrinePlus' ? ' actif' : ''}" data-bar-offre="vitrinePlus">${icone('compte')}<span>Découvrir ${esc(NF('participant'))}</span></button>` : '')
      + (capitaine ? `<button type="button" class="bar-offre${v === 'vitrineOrg' ? ' actif' : ''}" data-bar-offre="vitrineOrg">${icone('joueurs')}<span>Devenir ${esc(NF('organisateur'))}</span></button>` : '');
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bar-offre]'); if (!b) return;
    if (b.dataset.barOffre === 'vitrineOrg') go('vitrineOrg', { vtCle: '' }); else go('vitrinePlus'); });
  function menuGolf() {
    const v = S.view, hist = S.histTab || 'parties', org = canOrganize();
    const pages = [
      // Plus de sous-menus (demande de Francois, 7 décembre 2026) : chaque rubrique est un seul bouton qui ouvre sa page ;
      // les choix (onglets de la ronde, En cours / Terminés / Argent…) sont dans la page elle-même
      { titre: 'Ronde', icone: 'parties', actif: VUES_RONDE.includes(v) && !compOuverte(), action: () => go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null }) },
      { titre: 'Compétition', icone: 'trophee', actif: (['live', 'history'].includes(v) && hist === 'comps') || ['comp', 'comps', 'compEdit', 'compOrg'].includes(v) || (v === 'quatuors' && compOuverte()), action: () => go('live', { histTab: 'comps' }) },
      { titre: 'Pari', icone: 'enjeux', actif: v === 'listes' || v === 'argent', action: () => go('listes') },
      { titre: 'Résultats', icone: 'stats', actif: ['live', 'history'].includes(v) && hist === 'tout', action: () => go('live', { histTab: 'tout' }) },
      // Plus d'« Apprendre » ici (Francois, 10 décembre 2026) : ses écrans ont chacun leur entrée. Le téléphone et l'iPad gardent l'onglet Apprendre.
      { titre: 'L’univers du golf', icone: 'histoire', actif: v === 'histoire', action: () => go('histoire') },
      { titre: 'Étiquette', icone: 'etiquette', actif: v === 'etiquette', action: () => go('etiquette') },
      { titre: 'Règles', icone: 'regles', actif: v === 'regles', action: () => go('regles') },
      { titre: 'Académie', icone: 'academie', actif: v === 'academie', action: () => go('academie') },
      { titre: 'Laboratoire', icone: 'labo', actif: v === 'labo', action: () => go('labo') },
    ];
    // Le menu par forfait (Francois, 8 décembre 2026) : le Joueur (gratuit) n'a que l'Accueil ; Ronde, Compétition, Pari,
    // Résultats et les écrans pour apprendre sont rangés sous « Joueur Plus », et ce que fait l'organisateur sous « Capitaine ».
    // Chaque choix ouvre la page, qui montre ce que le forfait ajoute.
    const plus = voirVitrinePlus(), capitaine = voirVitrineOrg();
    barreOffres(plus, capitaine, v);
    return [
      { titre: 'Accueil', icone: 'accueil', actif: v === 'home', action: () => go('home') },
      // « Découvrir Joueur Plus » et « Devenir Capitaine » : dans la barre du haut, à droite (Francois, 9 décembre 2026), voir barreOffres()
      // Groupe : « Gérer mes joueurs » (écran players). L'ancien tableau du Groupe est retiré (demande de Francois, 6 décembre 2026).
      ...(!org ? [] : [{ titre: 'Groupe', icone: 'joueurs', actif: v === 'players', action: () => go('players', { pMode: 'banque' }) }]),
      ...(plus ? [] : pages),
      // En bas à gauche, toujours visible
      { titre: 'Réglages', icone: 'reglages', bas: true, actif: v === 'compte' || v === 'profil', action: () => go('compte') },
    ];
  }
  // « Partie en cours » : la partie ouverte, sinon la liste des parties en cours
  function allerRondeEnCours() { if (S.game && S.game.id) openGame(S.game.id); else go('live', { histTab: 'parties' }); }

