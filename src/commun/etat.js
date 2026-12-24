  // =====================================================================
  // État de l'interface
  // =====================================================================
  const BALL = '<span class="ydot" aria-label="coup">●</span>';
  const S = { players: [], confirmDel: null, view: 'home', game: null, unwatch: null, undo: [], courses: [], draft: null, editCourse: null };
  // Responsable : celui qui a créé ou réclamé la partie ; après une passation, le joueur désigné (ownerUid vide)
  const myIdx = g => g.players.findIndex(p => L.norm(p.name) === L.norm(ls.get('pelland.me', '') || ''));
  const isOwner = () => !!S.game && (S.game.ownerUid === Store.uid || (S.game.responsable != null && myIdx(S.game) === S.game.responsable));
  const handoffBtn = (g, owner) => owner && g.status !== 'terminée' ? `<div class="row handoff-row"><span class="note">Responsable : <b>${esc((g.players[g.responsable] || {}).name || '')}</b> ★</span><span class="row" style="gap:8px"><button class="btn ghost small" data-editmoney type="button">Modifier</button><button class="btn ghost small" data-handoff type="button">Changer</button></span></div>` : '';

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), Math.min(9000, 2200 + msg.length * 45));
  }
  function setHeard(t) { $('#heard').textContent = t; }
  function setReply(t) { if (t) toast(t); }
  function updateMic() { $('#micBtn').classList.toggle('on', Voice.listening && !Voice.wake); }

  function go(view, opts = {}) {
    MODULE.quitter(view);   // le module ferme ce qu'il suivait en direct (partie, compétition…)
    if (view === 'compte') S.acctGroups = null;
    if (view !== 'compte') S.fromLogin = false;
    if (view === 'players') S.pFocused = false;
    MODULE.avant(view);
    S.view = view; Object.assign(S, opts);
    MODULE.aller(view, opts);
    if (view === 'offre') { S.offre = undefined; S.offreSel = null; }
    render(); window.scrollTo(0, 0);
  }

  function render() {
    const v = $('#view');
    $('#back').hidden = S.view === 'home' || S.view === 'login';
    document.body.classList.toggle('tv-mode', S.view === 'compTv');   // écran télé : sans barre ni bouton de Samuel
    $('#dbBadge').textContent = !navigator.onLine ? 'Hors ligne' : Store.mode === 'cloud' ? '' : 'Local';
    // Mon compte : l'ancien bouton aux initiales reste caché ; le visage de Philippe (porte.js) le remplace
    const ab = $('#acctBtn');
    ab.hidden = true;  // Mon compte : par le menu de Philippe (HoldingAI) ; idées et questions : les deux icônes (gabarit.js)
    ab.classList.toggle('on', S.view === 'compte');
    // Le bouton « Profil » à côté du rond (Le Fanion seulement : l'Échange n'a pas ce bouton)
    const pb = $('#profilBtn'); if (pb) { pb.hidden = !!Store.needLogin || S.view === 'login' || S.sansCompte; pb.classList.toggle('on', S.view === 'profil'); }
    $('#dbBadge').classList.toggle('offline', !navigator.onLine);
    const showDock = false; // plus d'interface vocale
    document.body.classList.toggle('view-game', S.view === 'game');
    $('#dock').hidden = !showDock; document.body.classList.toggle('no-dock', !showDock);
    const R = { ...MODULE.vues, offre: MODULE.vues.offre || vOffre, players: vPlayers, login: vLogin, compte: vCompte }[S.view];
    // Compte gratuit (Le Fanion) : un écran fermé montre ce qu'il faut pour l'ouvrir (forfait.js)
    const fermee = vueFermee(S.view);
    v.innerHTML = fermee ? vitrineParticipant(S.view) : R();
    // Le titre de l'écran en haut de la page (ordinateur ; SPORT.titreEcran, Le Fanion, maquette du 6 décembre 2026)
    if (SPORT.titreEcran && !fermee && !['game', 'quatuors', 'login', 'compTv', 'offre', 'join', 'vitrineOrg', 'vitrinePlus', 'forfaits'].includes(S.view)) {
      const t = S.view === 'home' ? 'Accueil' : ($('#barTitle').textContent || '').trim(), h = v.querySelector('h1, h2');
      // Une page qui a déjà son grand titre (.mr-tete, .banque-tete) n'en reçoit pas un deuxième (échelle des titres, 9 décembre 2026)
      if (t && !(h && h.textContent.trim() === t) && !v.querySelector('.mr-tete h1, .banque-tete h2')) v.insertAdjacentHTML('afterbegin', `<h2 class="titre-ecran">${esc(t)}</h2>`);
    }
    document.body.classList.toggle('view-home', S.view === 'home');
    if (fermee) commonNav(v); else bind[S.view] && bind[S.view](v);
    gabarit();   // menus et colonnes selon l'appareil (gabarit.js)
    if (MODULE.apresRendu) MODULE.apresRendu(S.view);   // Le Fanion : la bande « Carte de pointage » (golf/carte.js)
    leoApres();
  }

  const APP = MARQUE.nom;
  function curGroup() { return (S.groups || []).find(x => x.id === Store.gid) || { id: Store.gid, name: MARQUE.groupeDefaut }; }
  function groupName() { return curGroup().name; }
  const ownerId = () => curGroup().owner || null;
  // Banques (joueurs, terrains, compétitions) : seul le propriétaire du groupe ajoute ou enlève
  const isProprio = () => !['gratuit', 'payant'].includes(modeBeta()) && (!ownerId() || (!!meId() && meId() === ownerId()));
  const meId = () => ((S.players || []).find(p => L.norm(p.name) === L.norm(ls.get('pelland.me', '') || '')) || {}).id;
  // Le Fanion : seul le propriétaire du compte organise ses parties, sans aide (décision de Francois, 3 décembre 2026)
  const isOrganizer = id => !ownerId() || id === ownerId() || (!SG() && (curGroup().organizers || []).includes(id));
  // Qui peut organiser : le propriétaire et les organisateurs qu'il nomme (tout le monde tant qu'il n'y a pas de propriétaire)
  // Testeur bêta : en mode « gratuit » ou « payant », il voit l'app comme un joueur, même s'il possède un groupe
  // Tant que tout est gratuit (SPORT.ouvert), aucun forfait à essayer : le testeur voit l'app comme tout le monde (n° 16, Francois, 14 décembre 2026)
  const modeBeta = () => (!SPORT.ouvert && Store.testeur && Store.testeur.testeur && Store.testeur.mode()) || null;
  const canOrganize = () => !['gratuit', 'payant'].includes(modeBeta()) && isOrganizer(meId()) && organisateurPaye();