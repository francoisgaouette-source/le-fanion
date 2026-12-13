  // ---------------- Samuel, le caddie en personne : visage dans le coin, salut à l'arrivée, visite guidée ----------------
  let leo = null;
  const LEO_CACHE = ['game', 'setup', 'compEdit', 'comp', 'compTv', 'offre', 'login', 'join', 'jeuEdit', 'course'];   // écrans de saisie : on ne cache rien
  const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssSet = k => { try { sessionStorage.setItem(k, '1'); } catch (e) { } };
  const visiteKey = () => 'fanion.leo.visite.' + (Store.uid || meId() || '');
  function leoApres() {
    if (!window.CaddieGuide) return;
    const off = Store.needLogin || !meId() || LEO_CACHE.includes(S.view) || (!aParticipant() && !BETA);   // Samuel vient avec le forfait Participant ; sur le bêta, aussi pour le joueur gratuit (programme bêta, 13 décembre 2026)
    if (off) { if (leo) leo.cacher(true); return; }
    if (!leo) leo = CaddieGuide.presence({ surFace: () => openCaddie(), label: 'Parler à ' + MARQUE.personnage + ', ' + MARQUE.role });
    leo.cacher(false);
    document.body.classList.add('avec-leo');
    if (S.view !== 'home' || document.getElementById('welcome') || document.querySelector('.cd-fond')) return;
    // Première fois : la visite (propriétaire et organisateurs ; les participants ont leur accueil) ; sinon un mot à chaque ouverture
    // Sur le bêta, la visite de l'enveloppe la remplace (« Revoir la visite avec Samuel » reste)
    if (BETA) { /* rien */ }
    else if (canOrganize() && !ls.get(visiteKey(), 0)) { ls.set(visiteKey(), Date.now()); setTimeout(leoVisite, 600); return; }
    // Un compte joueur (si le sport a sa visite) : le concept et ce qu'il peut faire, puis bâtir son profil
    if (!BETA && !canOrganize() && SPORT.visiteJoueur && !ls.get(visiteKey(), 0)) { ls.set(visiteKey(), Date.now()); setTimeout(leoVisiteJoueur, 600); return; }
    if (ssGet('fanion.leo.salut') || carteRetourChoix()) return;   // une seule chose à la fois : la carte de retour passe avant le salut
    ssSet('fanion.leo.salut');
    setTimeout(() => { if (S.view === 'home' && !document.querySelector('.cd-fond, #welcome')) leo.dire(leoMessage()); }, 1200);
  }
  function leoMessage() {
    const h = new Date().getHours(), salut = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir', nom = firstName(ls.get('pelland.me', ''));
    const today = new Date().toISOString().slice(0, 10);
    const live = (S.historyList || []).filter(g => g.status !== 'terminée').length;
    const compAuj = (S.compList || []).filter(c => c.date === today).length;
    const nbJ = (S.players || []).length;
    let texte, bouton = null, action = null;
    if (live) { texte = `${live} partie${live > 1 ? 's' : ''} en cours${SG() ? '' : ' dans le groupe'}.`; bouton = 'Suivre en direct'; action = () => go('live'); }
    else if (compAuj) { texte = `Une compétition se joue aujourd’hui. Bonne chance !`; bouton = 'Voir le classement'; action = () => go('live', { histTab: 'comps' }); }
    else if (canOrganize() && nbJ < 4) { texte = `Il te faut au moins 4 joueurs pour ${SPORT.gratuitPour}. On les invite ?`; bouton = 'Inviter des joueurs'; action = () => go('players', { pMode: 'banque' }); }
    else if (canOrganize()) { texte = SPORT.leoProchaine; bouton = SPORT.leoBouton; action = () => go(SPORT.vueDates); }
    else texte = 'Tout est en ordre. Touche mon visage si tu as une question.';
    return { titre: `${salut}${nom ? ', ' + nom : ''} !`, texte, bouton, action, duree: 9000 };
  }
  function leoVisiteJoueur() {
    if (!window.CaddieGuide) return;
    CaddieGuide.ouvrir({
      etapes: SPORT.visiteJoueur(firstName(ls.get('pelland.me', ''))),
      fin: { titre: 'On commence par ton profil ?', texte: 'Une minute : ta photo, ton index et ton tertre par défaut. J’active aussi tes notifications pour les invitations et les rappels. Une question ? Touche mon visage en bas à droite.', bouton: 'Bâtir mon profil',
        // Le geste du joueur permet de demander la permission des notifications (comme l'ancien bouton « Entrer »)
        action: () => { try { if (Push.supported() && !Push.needsInstall() && Push.perm() !== 'denied') Push.enable().catch(() => { }); } catch (e) { } go('profil'); } },
    });
  }
  function leoVisite() {
    if (!window.CaddieGuide) return;
    const nom = firstName(ls.get('pelland.me', ''));
    CaddieGuide.ouvrir({
      etapes: SPORT.visite(nom),
      fin: { titre: 'Une question ? Je suis dans le coin.', texte: 'Touche mon visage en bas à droite, n’importe quand. On commence par inviter tes joueurs ?', bouton: (S.players || []).length < 4 ? 'Inviter des joueurs' : 'C’est parti', action: () => { if ((S.players || []).length < 4) go('players', { pMode: 'banque' }); } },
    });
  }
  // Texto : les joueurs de la partie sont cochés ; on peut ajouter des joueurs d'une autre partie (ou du groupe)