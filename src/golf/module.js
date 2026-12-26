  // =====================================================================
  // Le module golf, vu du tronc commun : écrans, navigation, données au démarrage, liens d'ouverture
  // =====================================================================
  // Le propriétaire du groupe a changé pendant que l'app était ouverte (Francois, 5184cccc, 24 décembre 2026) : l'ancien perd tout de suite
  // les cellulaires déjà chargés, sans attendre un redémarrage. La base refuse déjà la lecture ; ceci vide ce qui est resté à l'écran.
  // Relu en ouvrant Joueur, au retour du réseau et quand on revient à l'app. Sans réseau ou si la lecture échoue : rien ne change.
  async function relireDroits() {
    if (!SPORT.cellulairesOrganisateurs || Store.mode !== 'cloud' || Store.needLogin || navigator.onLine === false) return;
    const gid = Store.gid, avant = ownerId(), l = await Store.listGroups().catch(() => []);
    if (gid !== Store.gid || !l.some(g => g.id === gid)) return;
    S.groups = l; if (ownerId() === avant) return;
    if (!isOrganizer(meId())) {
      [S.players, S.bank, S.retiredPl].forEach(t => (t || []).forEach(p => { if (p.id !== meId()) { delete p.phone; delete p.phoneHint; } }));
      try { localStorage.removeItem('fanion.snap.' + gid + '.' + (Store.uid || '')); } catch (e) { }   // la copie d'ouverture (demarrage.js) : sinon les numéros reviendraient en rouvrant l'app hors réseau
      Store.arrets = null; closeSheet(); render();
      // Comme à la déconnexion : plus aucune copie écrite, puis la page repart à neuf. Une ancienne réponse encore en route ne remet rien.
      Store.sorti = true; location.href = location.pathname; return;
    }
    render();
    const [j, b] = await Promise.all([Store.listPlayers().catch(() => null), S.bank ? Store.listBank().catch(() => null) : null]);
    if (gid !== Store.gid) return; if (j) S.players = j; if (b) S.bank = b; render();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') relireDroits(); });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => relireDroits());   // au retour du réseau, sans changer d'écran
  // Mes joueurs : « Dernière partie : … · Prochaine : … » sous le nom (parties de l'historique et invitations où il a dit Oui)
  function joueurDates(p) {
    if (S.historyList == null && S.offres == null) return '';
    const nom = L.norm(p.name || ''), lui = x => x && (x.id && x.id === p.id || L.norm(x.name || '') === nom);
    const jour = ms => new Date(ms).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
    const jouees = (S.historyList || []).filter(g => (g.players || []).some(lui) && Object.keys(g.scores || {}).some(k => (g.scores[k] || []).some(v => v != null))).map(g => +new Date(g.createdAt)).filter(Boolean);
    const derniere = jouees.length ? Math.max(...jouees) : null;
    const avenir = (S.offres || []).flatMap(o => { const r = offreReps(o).find(lui); return r ? (r.dates || []).filter(dt => dt > Date.now() - 6 * 3600e3) : []; });
    const prochaine = avenir.length ? Math.min(...avenir) : null;
    return `<small class="pl-dates">Dernière partie : ${derniere ? esc(jour(derniere)) : 'aucune'} · Prochaine : ${prochaine ? esc(jour(prochaine)) : 'aucune'}</small>`;
  }
  // L'enveloppe bêta (enveloppe-beta/, jamais chargée par la vraie app) : les outils prêtés à la visite et au programme bêta,
  // dès le chargement (aussi quand l'app s'ouvre sur une invitation, ?offre=…, sans passer par MODULE.lien)
  const outilsBeta = () => ({ S, L, ls, Store, go, render, canOrganize, nouvelleInvitation, openGame, neufGains, presKey });
  if (window.EnveloppeBeta) EnveloppeBeta.outils = outilsBeta();
  const MODULE = {
    offreSansCompte: true,
    // Réglages du Fanion : le profil de golfeur (index, tertre, terrain principal, photo, carte de membre), qui
    // s'ouvrait par le bouton « Profil » de l'en-tête avant le menu commun (brief UI v2, 6 décembre 2026)
    // Profil = mon profil de golfeur, directement dans Réglages (Francois, 7 décembre 2026) ; la carte commune « Mon profil » est cachée (styles.css)
    // Mon Fanion (nouveau Réglage, 22 décembre 2026) : le profil de golfeur, puis « Mes préférences de jeu » (preferences.js, sur cet appareil)
    reglagesPropres: () => { const b = $('#barTitle'), t = b && b.textContent, h = vProfil(); if (b) b.textContent = t; return `<div class="pf-reglages">${h}${prefsReglage()}</div>`; },   // pas de carte de membre (retirée par Francois le 7 décembre 2026 ; elle serait lisible par chaque organisateur)
    // Les autres morceaux du Fanion dans Réglage, chacun avec sa section : les notifications de l'app et l'aide (💡 et ?)
    reglagesPlus: () => [['notification', notifReglage()], ['samuel', suggestionReglage()], ['aide', aideReglage()]],
    // « Sur cet appareil » : le bloc commun Installer, sous un titre, dans Mon Fanion
    reglagesMonte: rg => appareilReglage(rg),
    vues: { home: () => refusAccueil() + vHome() + decouverteHtml(), carte: vCarte, gang: vGang, jeux: vJeux, jeuEdit: vJeuEdit, quatuors: vQuatuors, setup: vSetup, game: () => S.game && confEnAttente(S.game) && !isOwner() ? partieTete(S.game) + confirmationHtml(S.game) : (S.game ? confirmationHtml(S.game) : '') + (S.game && S.game.status === 'terminée' ? partieTete(S.game) + resumePartie(S.game) : '') + vGame() + (S.game ? correctionsHtml(S.game) : '') + souvenirsHtml(S.game) + faireConnaitreAuBesoin(S.game), join: vJoin, history: vHistory, live: vHistory, comps: vComps, compOrg: vCompOrg, compEdit: vCompEdit, comp: vComp, compTv: vCompTv, regles: vRegles, etiquette: vEtiquette, academie: vAcademie, labo: vLabo, apprendre: vApprendre, histoire: vHistoire, offre: vOffreGolf, voyages: vVoyages, saison: vSaison, dispos: vDispos, ligue: vLigue, profil: vProfil, argent: vArgent, listes: vListes, vitrineOrg: vVitrineOrg, vitrinePlus: vVitrinePlus, forfaits: vForfaits },
    // Première visite sans compte : une phrase devient une partie, des invitations et une carte de pointage (essai.js)
    essai: essaiGolf,
    // L'app selon l'appareil (appareil.js) : onglets, liste des parties (iPad paysage), détails de la partie (ordinateur)
    onglets: ONGLETS_GOLF, liste: listeGolf, detail: detailGolf, menu: menuGolf,
    apresRendu: view => bandeCarte(view),
    // Avant de changer d'écran : on arrête de suivre en direct ce qu'on quitte
    quitter(view) {
      if (S.unwatch && view !== 'game') { S.unwatch(); S.unwatch = null; S.game = null; }
      if (S.unwatchPres && view !== 'game') { S.unwatchPres(); S.unwatchPres = null; }
      if (S.unwatchComp && view !== 'comp' && view !== 'compEdit') { S.unwatchComp(); S.unwatchComp = null; }
      if (view === 'comps') S.compList = null;
    },
    avant(view) {
      document.body.classList.toggle('view-players', view === 'players');   // Gérer mes joueurs : même style que le Groupe (styles.css)
      if (view !== 'game' && view !== 'setup' && Voice.wake) Voice.setWake(false);
    },
    // Après avoir changé d'écran
    aller(view, opts) {
      if (view === 'setup' && !S.offres) Store.listOffres().then(l => { S.offres = l; if (S.view === 'setup') render(); });
      if (view === 'compOrg') { S.orgDraft = S.orgDraft && S.orgDraft.comp ? S.orgDraft : null; Store.listOffres().then(l => { S.offres = l; if (S.view === 'compOrg') render(); }); }
      if (view === 'quatuors' && S.historyList == null) Store.listGames().then(l => { S.historyList = l; if (S.view === 'quatuors') render(); }).catch(() => {});   // Mes rondes : les terminées
      if (view === 'quatuors') { if (S.orgDraft && S.orgDraft.comp) S.orgDraft = null; Store.listOffres().then(l => { S.offres = l; if (S.view === 'quatuors') render(); }); Store.listQuatuors().then(l => { S.quatuors = l; }); }
      if (view === 'history' || view === 'live') { S.historyList = null; S.confirmDelGame = null; if (S.orgDraft && S.orgDraft.comp) S.orgDraft = null; }
      if ((view === 'history' || view === 'live') && opts && opts.histTab === 'comps') Store.listOffres().then(l => { S.offres = l; if (['history', 'live'].includes(S.view)) render(); }).catch(() => {});   // Compétition : les invitations en préparation
      if (view === 'players' || view === 'gang') relireDroits();
      if (view === 'players') Promise.all([Store.listGames().catch(() => S.historyList || []), Store.listOffres().catch(() => S.offres || [])]).then(([l, o]) => { S.historyList = l; S.offres = o; if (S.view === 'players') render(); });
      if (view === 'labo') S.laboList = null;
      if (view === 'carte') Store.listGames().then(l => { S.historyList = l; if (S.view === 'carte') render(); }).catch(() => { if (S.historyList == null) S.historyList = []; if (S.view === 'carte') render(); });
      if ((view === 'history' || view === 'live') && opts && opts.histTab === 'comps') chargerLigueCarte();
      if (view === 'listes') { S.profil = null; S.pfConfirme = null; S.listes = null; S.listeDraft = null; S.liConfirme = null; S.liAnnG = null; S.liSel = null; S.liTab = S.liTab || 'encours'; }
      if (view === 'profil' || view === 'compte') { S.profil = null; S.profilForm = null; S.pfConfirme = null; }   // le profil de golfeur est aussi dans Réglages
      if (view === 'compte') { S.rgSec = null; S.rgListe = false; S.pfCarteX = false; }   // Réglage s'ouvre toujours sur Mon Fanion
      if (view === 'voyages') { S.voyages = null; S.historyList = null; S.voyageEdit = null; }
      if (view === 'setup') { setHeard('Touchez le micro et dites les joueurs et leurs index.'); setReply(''); }
      if (view === 'game') { setHeard('Appuyez sur le micro et parlez.'); setReply(''); }
    },
    // Bouton retour : vrai si le module s'en occupe (sinon : accueil)
    retour() {
      // Règles, Laboratoire, Académie et L'univers du golf : le retour va à l'Accueil (la page Apprendre n'est plus au menu, 24 décembre 2026)
      if (S.view === 'quatuors' && (S.rondeSel || S.rondeTab || (S.orgDraft && !S.orgDraft.comp))) { S.rondeSel = null; S.rondeTab = null; S.orgDraft = null; render(); }   // dossier d'une ronde → accueil de Ronde
      else if (S.view === 'listes' && (S.liSel || S.listeDraft)) { if (S.listeDraft) S.listeDraft = null; else S.liSel = null; render(); }   // page d'un pari → la liste des paris
      else if (S.view === 'compTv') go('comp');
      else if (S.view === 'comp' && S.compMatch) { S.compMatch = null; render(); }
      else if (S.view === 'comp') go('comps');
      else if (S.view === 'comps') go('live', { histTab: 'comps' });
      else if (S.view === 'ligue' && S.ligueSoir) { S.ligueSoir = null; render(); }
      else if (S.view === 'ligue') go('live', { histTab: 'comps' });
      else if (S.view === 'saison') go('live', { histTab: 'tout' });
      else if (S.view === 'compEdit') { if (S.compDraft && S.compDraft.id) openComp(S.compDraft.id); else go('comps'); }
      else return false;
      return true;
    },
    phrase(text) { handle(text); },
    ouvrir(id) { openGame(id); },
    nouvellePartie() { typePartieSheet(); },
    groupesTexte(n) { return groupsText(n); },
    // Rendre un joueur inactif (décision de Francois, 3 décembre 2026) : permis, sauf s'il est invité à une partie pas
    // encore jouée (une de mes invitations avec une date à venir) ou s'il est dans une partie pas finie. Rend la raison, ou ''.
    // Mes joueurs : le handicap de chaque joueur (actifs et inactifs)
    joueurInfo: p => hcpBouton(p) + tertreBouton(p),
    // Mes joueurs : la date de sa dernière partie jouée et de sa prochaine partie (demande de Francois, 6 décembre 2026)
    joueurDates: p => joueurDates(p),
    // Mes joueurs, au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, puis la bande du groupe avec ses chiffres
    // Réglages : le même haut de page que les autres menus (titre, puis la bande sombre)
    reglagesTete: () => { const f = modeBeta() || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
      return mrTete('Réglage', 'Ton Fanion, tes notifications, ton compte, ton forfait et tes données.', '')
        + mrMoi('Mon compte Le Fanion', [SPORT.ouvert ? ['Gratuit', '', false] : [NF(f) || NF('gratuit'), 'forfait', f !== 'gratuit'], [(S.players || []).length, 'joueur']], ''); },
    joueursTete: banque => { const n = S.players.length, sans = S.players.filter(p => !hasAccepted(p)).length;
      return mrTete('Joueur', 'Seuls les actifs reçoivent tes invitations. <span class="sans-compte">En rouge</span> : le joueur n’a pas encore créé son compte.', '<button class="btn mr-creer" data-ajoutj type="button" aria-label="Ajouter un joueur">＋ Ajouter</button>')
        + mrCompteurs([[`${n} / ${planOf().max}`, `actif${n > 1 ? 's' : ''}`], [Math.max(0, banque - n), `inactif${banque - n > 1 ? 's' : ''}`], [sans, 'sans compte', sans > 0]]); },
    // Une invitation qui vise une étiquette ne se voit que par ses invités (et par son organisateur)
    offreVisible: o => offreVisible(o),
    // Démarrage : copie gardée sur l'appareil, puis chargement à jour
    depuisCopie(snap) {
      Object.assign(S, { quatuors: snap.quatuors || [], jeux: snap.jeux || [], courses: [...(snap.courses || []), ...(window.QC_COURSES || []).filter(q => !(snap.courses || []).some(c => c.id === q.id) && !(snap.retired || []).includes(q.id))].sort((x, y) => x.name.localeCompare(y.name, 'fr')) });
    },
    async charger() {
      const [courses, quatuors, jeux] = await Promise.all([Store.listCourses().catch(() => []), Store.listQuatuors().catch(() => []), Store.listJeux().catch(() => [])]);
      return { courses, quatuors, jeux };
    },
    garder(d, garde) { Object.assign(S, { courses: garde(d.courses, S.courses), quatuors: garde(d.quatuors, S.quatuors), jeux: garde(d.jeux, S.jeux) }); },
    // La banque de terrains se gère dans la console de L'Établi (sous Le Fanion) depuis le 6 décembre 2026 : plus rien à charger ici
    ensuite() { },
    copie(d) { return { quatuors: d.quatuors, jeux: d.jeux, courses: d.courses.filter(c => !(window.QC_COURSES || []).some(q => q === c)), retired: (Store.retired || []).map(c => c.id) }; },
    // Aperçu d'une animation pour la console de L'Établi (?apercu=<cle>) : avant la connexion ; vrai si c'en est un
    apercu: params => apercuAnimation(params),
    // Ouverture par un lien (?partie=…) ou par le raccourci Siri ; vrai si le module s'en occupe
    lien(params) {
      // L'enveloppe bêta (enveloppe-beta/, jamais chargée par la vraie app) : la visite guidée emprunte ces outils
      if (window.EnveloppeBeta && EnveloppeBeta.prise(outilsBeta(), params)) return true;
      const code = (params.get('partie') || params.get('code') || '').toUpperCase();
      if (code) openGame(code);
      else if (params.has('ecoute') || params.has('pelland')) {
        // Ouverture par le raccourci Siri : reprendre la dernière partie et écouter
        const last = ls.get('pelland.lastGame', null);
        if (last) openGame(last); else render();
      } else return false;
      return true;
    },
  };
