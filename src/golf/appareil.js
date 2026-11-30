  // =====================================================================
  // Le Fanion selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des parties (iPad paysage)
  // et les détails de la partie (colonne de droite sur ordinateur). Aucun calcul ici : tout vient de logic.js.
  // =====================================================================
  const ONGLETS_GOLF = [
    { texte: 'Parties', vue: 'home', icone: 'parties', vues: ['home', 'live', 'history', 'game', 'setup', 'quatuors', 'join', 'offre'] },
    { texte: 'Parcours', vue: 'courses', icone: 'parcours', vues: ['courses', 'course', 'clubs'] },
    { texte: 'Joueurs', vue: 'players', icone: 'joueurs', vues: ['players'] },
    { texte: 'Stats', long: 'Statistiques', vue: 'comps', icone: 'stats', vues: ['comps', 'comp', 'compEdit', 'jeux', 'jeuEdit'] },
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
