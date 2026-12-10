  // ---------------- Terrains ----------------
  // ---------- Écran d'accueil et compte (règles communes de L'Établi, installer.js) ----------
  // Réglages de l'écran « Mets l'app sur ton écran d'accueil » : couleurs de l'app, Samuel qui tutoie
  function reglagesInstaller() {
    const portrait = new URL('samuel.webp', location.href).href;   // portrait officiel de Samuel
    return { nom: MARQUE.nomApp, personnage: MARQUE.personnage, portrait, marque: MARQUE.couleur, douce: MARQUE.douce, tu: true };
  }
  // Liens reçus par des invités (partie, invitation, dates, soirée) : utilisables dans le navigateur du téléphone
  const lienInvite = () => ['joueur', 'partie', 'code', 'offre', 'soiree'].some(k => new URLSearchParams(location.search).has(k));
  // « Résultat d'abord » : garder (créer son groupe) demande le compte ; sur téléphone, d'abord l'écran d'accueil,
  // puis la connexion depuis l'icône (l'iPhone ne partage pas la connexion faite dans Safari).
  // pour : « groupe » (Créer mon groupe), « samuel » (poser une question à Samuel : sa fenêtre s'ouvre une fois connecté)
  // ou « connexion » (« Se connecter » du site : ?connexion=1)
  async function commencer(pour) {
    const samuel = pour === 'samuel';
    if (samuel) ls.set('etabli.apresConnexion', 'samuel');
    if (window.Installer && !lienInvite() && !Installer.demander({ ...reglagesInstaller(),
      raison: pour === 'connexion' ? `Pour te connecter, mets d’abord ${MARQUE.nomApp} sur ton écran d’accueil ; tu retrouveras ton compte en l’ouvrant.`
        : samuel ? `Pour poser tes questions à ${MARQUE.personnage}, mets d’abord ${MARQUE.nomApp} sur ton écran d’accueil ; tu créeras ton compte en l’ouvrant.`
        : `Pour ${SG() ? 'organiser tes parties' : 'garder ton groupe'}, mets d’abord ${MARQUE.nomApp} sur ton écran d’accueil ; tu créeras ton compte en l’ouvrant.` })) return false;
    await HoldingAI.connecter(); return true;
  }

  function vLogin() {
    $('#barTitle').textContent = APP;
    $('#back').hidden = true;
    const refQ = new URLSearchParams(location.search).get('ref');
    const groups = S.groups || [];
    const refGroup = refQ && groups.find(g => g.id === refQ);
    const hero = `<div class="hero"><h1>${APP}</h1><p>${MARQUE.accroche}</p></div>`;
    // Pas encore connecté, première visite : un vrai exemple tout de suite (MODULE.essai), le compte au moment de garder
    if (!Store.uid && !lienInvite() && MODULE.essai) return MODULE.essai();
    // Pas encore connecté, avec un lien d'invité : le compte (le même pour toutes les apps de L'Établi)
    if (!Store.uid) return hero + `<section class="card"><h2>Connexion</h2>
        <p class="note">Votre compte : votre cellulaire et votre mot de passe. Philippe s’en occupe. Un seul compte pour toutes les apps de L’Établi.</p>
        <p class="note"><b>Invité par texto ?</b> Utilisez le cellulaire où vous avez reçu l’invitation : vous retrouverez ${SG() ? 'vos invitations' : 'votre groupe'}.</p>
        <button class="btn" id="haiGo" type="button">Continuer</button>
        <p class="note" id="loginMsg">${esc(S.loginMsg || Store.error || '')}</p></section>`;
    // Connecté, mais ce cellulaire n'est inscrit dans aucun groupe : invitation à demander, ou nouveau groupe
    const nom = Store.nom || '';
    return hero + `${refQ ? `<div class="ref-hello">${refGroup ? `Recommandé par <b>${esc(refGroup.name)}</b>. ` : ''}${SG() ? 'Organisez vos parties' : 'Créez votre groupe'} : c’est gratuit pour ${SPORT.gratuitPour}, et vos joueurs reçoivent l’invitation par texto.</div>` : ''}
      <section class="card"><h2>${nom ? 'Bienvenue, ' + esc(nom.split(' ')[0]) + ' !' : 'Bienvenue !'}</h2>
        <p class="note">Votre cellulaire${Store.e164 ? ' (' + esc(fmtPhone(Store.e164.slice(2))) + ')' : ''} ${SG() ? 'n’a encore reçu aucune invitation.' : 'n’est inscrit dans aucun groupe pour l’instant.'}</p>
        <p class="note"><b>Invité par un organisateur ?</b> Demandez-lui de vérifier votre cellulaire dans Joueurs, puis rouvrez le lien de son texto.</p>
      </section>
      <section class="card"><h2>${SG() ? 'Organiser mes parties' : 'Créer un groupe'}</h2>
        ${SG() ? '' : '<label>Nom du groupe<input id="ngName" type="text" placeholder="ex. Les lève-tôt du samedi"></label>'}
        <label>Votre prénom et nom<input id="ngMe" type="text" autocapitalize="words" value="${esc(nom)}"></label>
        <button class="btn" id="ngCreate" type="button">${SG() ? 'Commencer' : 'Créer le groupe'}</button>
        <p class="note" id="acMsg"></p>
        <p class="note">${SG() ? 'Ajoutez ensuite vos joueurs dans Mes joueurs' : 'Vous en serez le propriétaire. Ajoutez ensuite vos joueurs dans Joueurs'} : ils reçoivent l’invitation par texto. ${SPORT.ouvert ? SPORT.ouvert.court : 'Gratuit jusqu’à 4 joueurs.'}</p>
      </section>
      <p class="note" style="text-align:center"><button class="linkbtn" id="haiOut" type="button">Changer de compte</button></p>`;
  }
