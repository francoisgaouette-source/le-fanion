  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  // Menu commun aux trois appareils (brief UI v2 et décisions de Francois, 6 décembre 2026) :
  // Accueil, Groupe (mes joueurs, organisateur), Ronde, Enjeux, Résultats, Apprendre, Réglages.
  // Plus de rôle « propriétaire » à l'écran : l'organisateur (canOrganize) et les participants.
  const VUES_RONDE = ['quatuors', 'setup', 'game', 'join', 'offre', 'jeux', 'jeuEdit', 'carte'];
  const VUES_RESULTATS = ['live', 'history', 'saison', 'ligue', 'comps', 'compOrg', 'comp', 'compEdit'];
  // Une compétition en préparation s'ouvre avec la page d'une ronde : le menu Compétition reste allumé (Francois, 8 décembre 2026)
  const compOuverte = () => S.view === 'quatuors' && ((S.orgDraft && S.orgDraft.comp) || (S.rondeSel && (S.offres || []).some(o => o.comp && o.id === String(S.rondeSel).split('|')[0])));
  const VUES_APPRENDRE = ['apprendre', 'regles', 'etiquette'];   // Académie et L'univers du golf sont à l'Accueil (Francois, 24 décembre 2026)
  // Ronde : la partie ouverte s'il y en a une ; sinon l'organisateur organise, le participant voit les parties en cours
  const allerRonde = () => S.game && S.game.id ? openGame(S.game.id) : go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null });   // l'accueil de Ronde
  const ONGLETS_GOLF = [
    // Quatre onglets et « Plus » (Francois, 11 décembre 2026) : le reste (Pari, Labo, Apprendre, Réglages…) est dans feuillePlus (finis-partie.js)
    { texte: 'Accueil', vue: 'home', icone: 'accueil', vues: ['home', 'voyages', 'dispos', 'academie', 'histoire'] },
    { texte: 'Ronde', vue: 'quatuors', icone: 'parties', vues: VUES_RONDE, action: allerRonde, racine: v => v === 'quatuors', visible: () => !voirVitrinePlus() },
    { texte: 'Résultat', vue: 'live', icone: 'stats', vues: VUES_RESULTATS, action: () => go('live', { histTab: 'tout' }), racine: v => ['live', 'history'].includes(v), visible: () => !voirVitrinePlus() },
    { texte: 'Joueur', vue: 'players', icone: 'joueurs', vues: ['players', 'gang'], action: () => canOrganize() ? go('players', { pMode: 'banque' }) : go('gang'), racine: v => v === 'players' || v === 'gang' },
    { texte: `Découvrir ${NF('participant')}`, vue: 'vitrinePlus', icone: 'compte', vues: ['vitrinePlus'], visible: () => voirVitrinePlus() },
    { texte: 'Plus', icone: 'plus', vues: ['listes', 'argent', ...VUES_APPRENDRE, 'labo', 'vitrineOrg', 'compte', 'profil'], action: () => feuillePlus(), racine: v => ['listes', 'labo', 'apprendre', 'compte', 'vitrineOrg'].includes(v) },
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
    const h = L.trouCourant(g), hi = L.holeInfo(g, h, 0), a = avancePartie(g), [h0] = L.holeRange(g);
    return `<h2>Détail de la partie</h2>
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
    if (S.historyList == null) { if (!S.listeChargement) { S.listeChargement = true; Store.listGames().then(l => { S.historyList = l; S.listeChargement = false; render(); }).catch(() => { S.listeChargement = false; }); } return '<h2>Partie</h2><p class="note">Chargement…</p>'; }
    const l = S.historyList.filter(g => g.status !== 'terminée').slice(0, 30);
    const fmt = g => new Date(g.createdAt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' });
    return `<h2>Partie</h2>${l.length ? `<div class="lg-items">${l.map(g => `<button type="button" class="lg-item ${S.game && S.game.id === g.id ? 'choisi' : ''}" data-liste-partie="${esc(g.id)}"><b>${esc(fmt(g))} · ${esc(g.course.name.replace(/^Club de golf /i, ''))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}</small></button>`).join('')}</div>` : '<p class="note">Aucune partie en cours.</p>'}`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-liste-partie]'); if (b) openGame(b.dataset.listePartie); });
  // Menu de gauche sur ordinateur : les mêmes entrées qu'au téléphone et à l'iPad (brief UI v2, 6 décembre 2026) ;
  // Réglages en bas à gauche. Les nouveaux jeux, terrains et compétitions se demandent par l'ampoule (💡).
  // « Découvrir Joueur Plus » et « Devenir Capitaine » (Francois, 8 décembre 2026) : des mots qui donnent le goût de cliquer ;
  // chacun ouvre la page de son forfait. En orange, dans la barre du haut à droite, à côté de l'ampoule (Francois, 9 décembre 2026).
  // Sur ordinateur seulement : au téléphone et à l'iPad, ils restent dans les onglets du bas.
  function barreOffres(plus, capitaine, v) {
    const el = $('#barOffres'); if (!el) return;
    const h = (plus ? `<button type="button" class="bar-offre${v === 'vitrinePlus' ? ' actif' : ''}" data-bar-offre="vitrinePlus">${icone('compte')}<span>Découvrir</span></button>` : '')
      + (capitaine ? `<button type="button" class="bar-offre${v === 'vitrineOrg' ? ' actif' : ''}" data-bar-offre="vitrineOrg">${icone('joueurs')}<span>Devenir</span></button>` : '');
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bar-offre]'); if (!b) return;
    if (b.dataset.barOffre === 'vitrineOrg') go('vitrineOrg', { vtCle: '' }); else go('vitrinePlus'); });
  function menuGolf() {
    const v = S.view, hist = S.histTab || 'parties', org = canOrganize();
    const carteMenu = { titre: 'Carte de pointage', icone: 'carte', actif: v === 'carte' || v === 'game', action: ouvrirCarte };
    const pages = [
      // Plus de sous-menus (demande de Francois, 7 décembre 2026) : chaque rubrique est un seul bouton qui ouvre sa page ;
      // les choix (onglets de la ronde, En cours / Terminés / Argent…) sont dans la page elle-même
      { titre: 'Ronde', icone: 'parties', actif: VUES_RONDE.includes(v) && !['jeux', 'jeuEdit', 'carte', 'game'].includes(v) && !compOuverte(), action: () => go('quatuors', { rondeSel: null, rondeTab: null, orgDraft: null }) },
      // La carte de ma partie, en un clic (Francois, 24 décembre 2026) ; sans partie en cours, la page propose d'en commencer une (carte.js)
      carteMenu,
      { titre: 'Compétition', icone: 'trophee', actif: (['live', 'history'].includes(v) && hist === 'comps') || ['comp', 'comps', 'compEdit', 'compOrg'].includes(v) || (v === 'quatuors' && compOuverte()), action: () => go('live', { histTab: 'comps' }) },
      // La banque de jeux dans le menu (Francois, 17 décembre 2026) ; elle n'était qu'un lien dans Ronde
      { titre: 'Jeu', icone: 'jeu', actif: v === 'jeux' || v === 'jeuEdit', action: () => go('jeux') },
      { titre: 'Pari', icone: 'enjeux', actif: v === 'listes' || v === 'argent', action: () => go('listes') },
      { titre: 'Résultat', icone: 'stats', actif: ['live', 'history'].includes(v) && hist === 'tout', action: () => go('live', { histTab: 'tout' }) },
      // Plus d'« Apprendre » ici (Francois, 10 décembre 2026) : ses écrans ont chacun leur entrée. Le téléphone et l'iPad gardent l'onglet Apprendre.
      // L'univers du golf et l'Académie : à l'Accueil, sous « À découvrir » (Francois, 24 décembre 2026), voir decouverteHtml (carte.js)
      // Règles et Étiquette réunies en une entrée, avec deux onglets (Francois, 16 décembre 2026 : « Le code du golf »)
      { titre: 'Le code du golf', icone: 'regles', actif: v === 'regles' || v === 'etiquette', action: () => go('regles') },
      { titre: 'Laboratoire', icone: 'labo', vue: 'labo', actif: v === 'labo', action: () => go('labo') },
    ].filter(p => !pageCachee(p.vue || ''));
    // Le menu par forfait (Francois, 8 décembre 2026) : le Joueur (gratuit) n'a que l'Accueil ; Ronde, Compétition, Pari,
    // Résultats et les écrans pour apprendre sont rangés sous « Joueur Plus », et ce que fait l'organisateur sous « Capitaine ».
    // Chaque choix ouvre la page, qui montre ce que le forfait ajoute.
    const plus = voirVitrinePlus(), capitaine = voirVitrineOrg();
    barreOffres(plus, capitaine, v);
    return [
      { titre: 'Accueil', icone: 'accueil', actif: v === 'home', action: () => go('home') },
      // « Découvrir Joueur Plus » et « Devenir Capitaine » : dans la barre du haut, à droite (Francois, 9 décembre 2026), voir barreOffres()
      // Groupe : « Gérer mes joueurs » (écran players). L'ancien tableau du Groupe est retiré (demande de Francois, 6 décembre 2026).
      ...(!org ? [] : [{ titre: 'Joueur', icone: 'joueurs', actif: v === 'players', action: () => go('players', { pMode: 'banque' }) }]),
      ...(plus ? (mesCartes().length ? [carteMenu] : []) : pages),
      // En bas à gauche, toujours visible
      { titre: 'Réglage', icone: 'reglages', bas: true, actif: v === 'compte' || v === 'profil', action: () => go('compte') },
    ];
  }
  // « Partie en cours » : la partie ouverte, sinon la liste des parties en cours
  function allerRondeEnCours() { if (S.game && S.game.id) openGame(S.game.id); else go('live', { histTab: 'parties' }); }

