  // =====================================================================
  // Contenu propre au golf, lu par le tronc commun (accueil, aperçus, Samuel, textes d'invitation)
  // =====================================================================
  const SPORT = {
    // Plus de groupe à l'écran (décision de Francois, 3 décembre 2026) : l'organisateur invite ses joueurs (« Mes joueurs »)
    sansGroupe: true,
    // La liste des « STOP » aux textos (idée 7, 14 décembre 2026) : la base du Fanion la tient (20261221_textos_arretes.sql)
    stopTextos: true,
    // Le cellulaire des autres joueurs : seulement pour l'organisateur et le propriétaire ; chacun voit le sien (Francois, dossier 5184cccc, 24 décembre 2026)
    cellulairesOrganisateurs: true,
    // Tout est ouvert gratuitement jusqu'à l'ouverture des paiements (décision de Francois, 10 décembre 2026).
    // Pour remettre les forfaits : enlever cette ligne (rien d'autre à défaire ; les vrais forfaits payés ne sont pas touchés).
    ouvert: { max: 32, court: 'Gratuit : tout est ouvert.' },
    // Forfaits payants : le nombre de joueurs actifs (décision de Francois, 3 décembre 2026). Le Gratuit : 4.
    // « plan » est la valeur que l'équipe inscrit dans la base après le paiement.
    // Les forfaits à la saison (Groupe, Club, Ligue) restent reconnus pour ceux qui les ont payés ; « organisateur » = le forfait au mois (6 décembre 2026)
    forfaits: [{ plan: 'groupe', nom: 'Groupe', max: 32, prix: 49 }, { plan: 'club', nom: 'Club', max: 64, prix: 89 }, { plan: 'ligue', nom: 'Ligue', max: 128, prix: 149 }, { plan: 'organisateur', nom: 'Organisateur', max: 500, prix: 10 }],
    // Compte gratuit : répondre aux invitations et jouer ses parties, rien d'autre (forfait.js, vueFermee)
    titreEcran: true,
    // Réglages en sections, comme la maquette (6 décembre 2026) : sur ordinateur, un menu à gauche et une section à la fois
    // Le nouveau Réglage, d'après la maquette de ChatGPT (approuvé par Francois, 22 décembre 2026) : « Mon Fanion » en premier,
    // ouvert par défaut. Une section sans contenu reste cachée. « Se déconnecter » au menu (Francois, 7 décembre 2026).
    reglagesMenu: [['monfanion', 'Mon Fanion'], ['notification', 'Notification'], ['samuel', 'Samuel'], ['profil', 'Mon profil'], ['forfait', 'Mon forfait'], ['factures', 'Facturation'], ['donnees', 'Confidentialité'], ['beta', 'Testeur bêta'], ['aide', 'Aide'], ['deconnexion', 'Se déconnecter']],
    // Où va chaque morceau (compte.js) : le profil de golfeur et l'installation dans « Mon Fanion », les textos dans « Notification »
    reglagesSections: { propres: 'monfanion', textos: 'notification', installer: 'monfanion' },
    vuesGratuites: ['home', 'game', 'carte', 'offre', 'join', 'compte', 'login', 'dispos', 'ligue'],
    // Le sondage « Recommanderiez-vous… » attend au moins 2 parties terminées (retour.js)
    assezUtilise: () => (S.historyList || []).filter(g => g.status === 'terminée').length >= 2,
    // Les prix du 6 décembre 2026 (décision de Francois) : ce que l'app affiche. Ils remplacent les forfaits à la saison
    // ci-dessus, qui servent encore au nombre de joueurs actifs jusqu'au paiement au mois (Stripe, compte commun).
    offre: {
      // Les noms des forfaits (Francois, 13 décembre 2026) : Invité (gratuit), Joueur (payant), Capitaine
      noms: { gratuit: 'Invité', participant: 'Joueur', organisateur: 'Capitaine' },
      lignes: [
        { nom: 'Invité', quoi: 'Répondre aux invitations et jouer.', prix: '0 $' },
        { nom: 'Joueur', quoi: 'Tout le reste pour un joueur : profil, résultats et argent, paris, Samuel, Apprendre.', prix: '5 $ par mois' },
        { nom: 'Capitaine', quoi: 'Organiser les rondes et les compétitions. Vos joueurs actifs ont le forfait Joueur sans payer.', prix: '10 $ par mois + 1 $ par joueur actif' },
      ],
      court: 'Jouer est gratuit. Capitaine : 10 $ par mois + 1 $ par joueur actif.',
      note: 'Plus taxes. Au mois, annulable en tout temps. Le paiement en ligne arrive bientôt : en attendant, écrivez-nous pour activer votre forfait.',
    },
    // Vitrine des forfaits (demande de Francois, 7 décembre 2026) : le compte gratuit voit tout ce que le forfait Participant
    // lui donnerait, et le Participant voit ce que l'organisateur peut faire. Chaque fonction : son écran, un mot, un aperçu dessiné.
    vitrine: {
      participant: [
        { cle: 'quatuors', vues: ['quatuors', 'setup', 'jeux', 'jeuEdit'], t: 'Ronde', d: 'Tes rondes à venir, tes réponses et les parties en cours, au même endroit.',
          mk: () => `<div class="mk mk-offre"><div class="mk-date"><b>Samedi 14 juin, 8 h</b><span>Pinegrove</span></div><div class="mk-q"><span>Ton quatuor : toi, Marc, Julie et Luc</span></div><div class="mk-yes"><span>Tu y vas</span><span>3 autres dates</span></div></div>` },
        { cle: 'comps', vues: ['comps', 'compOrg', 'comp', 'compEdit'], t: 'Compétition', d: 'Tes invitations aux compétitions de la saison, ton inscription et le classement.',
          mk: () => `<div class="mk"><div class="mk-f"><span>Compétition d’été</span><b>3e sur 12</b></div><div class="mk-f"><span>Prochaine ronde</span><b>Samedi, 8 h</b></div></div>` },
        { cle: 'listes', vues: ['listes', 'argent'], t: 'Pari', d: 'Les enjeux de chaque partie et l’argent : qui doit quoi à qui, sans calcul.',
          mk: () => `<div class="mk mk-jeu"><div class="mk-money"><span>Skins <b>+15 $</b></span><span>Nassau <b>−5 $</b></span><span>Total <b>+10 $</b></span></div><div class="mk-q"><span>Marc te doit 10 $</span></div></div>` },
        { cle: 'live', vues: ['live', 'history'], t: 'Résultat', d: 'Tes parties jouées, tes points, tes gains et le classement des compétitions.',
          mk: () => `<div class="mk"><div class="mk-f"><span>Pinegrove, samedi</span><b>84 · 2 oiselets</b></div><div class="mk-f"><span>Compétition d’été</span><b>3e sur 12</b></div><div class="mk-f"><span>Gains de la saison</span><b>+45 $</b></div></div>` },
        { cle: 'profil', vues: ['profil'], t: 'Ton profil', d: 'Ton handicap, tes statistiques et les souvenirs de tes parties.',
          mk: () => `<div class="mk"><div class="mk-row"><span class="mk-av">TOI</span><b>Handicap 14,2</b><span class="mk-pill ok">en baisse</span></div><div class="mk-f"><span>Normales cette saison</span><b>38 %</b></div></div>` },
        { cle: 'apprendre', vues: ['apprendre', 'regles', 'etiquette', 'academie', 'histoire'], t: 'Apprendre', d: 'Chaque jeu expliqué simplement, et tes questions sur les règles et l’étiquette à Samuel.',
          mk: () => `<div class="mk mk-jeu"><b>La game à Pelland</b><ul><li>Plus bas net du trou : 2 points</li><li>Skin, oiselet, press et reroll</li></ul></div>` },
        { cle: 'labo', vues: ['labo'], t: 'Laboratoire', d: 'L’analyse de tes parties, ton élan filmé et commenté par Samuel, et tes notes avec étiquettes.',
          mk: () => `<div class="mk"><div class="mk-row"><span class="mk-av">🎥</span><b>Mon élan : sommet</b><span class="mk-pill ok">Samuel</span></div><div class="mk-f"><span>« Garde le bras gauche plus droit au sommet »</span></div><div class="mk-f"><span>Note</span><b>#driver #tempo</b></div></div>` },
        { cle: 'samuel', vues: [], t: 'Samuel, ton caddie', d: 'Pose tes questions de golf et de règles, à l’oral ou par écrit, même sur le terrain.',
          mk: () => `<div class="mk"><div class="mk-q"><span>« Ma balle est dans l’eau, je fais quoi ? »</span></div><div class="mk-f"><span>Samuel</span><b>Un coup de pénalité, puis…</b></div></div>` },
      ],
      organisateur: [
        { cle: 'players', t: 'Inviter un joueur', d: 'Ajoute chaque joueur avec son cellulaire : l’invitation part par texto.' },
        { cle: 'quatuors', t: 'Préparer une ronde', d: 'Offre des dates : l’app voit qui est disponible et forme les quatuors.' },
        { cle: 'setup', t: 'Créer une partie', d: 'Terrain, équipes, jeu et montants : tu lances la partie et tu entres les scores.' },
        { cle: 'jeux', t: 'Choisir le jeu', d: 'Les règles et les montants de chaque jeu : la game à Pelland, Nassau, Vegas, skins…' },
        { cle: 'comps', t: 'Organiser une compétition', d: 'Crée une compétition sur une ou plusieurs rondes, invite tes joueurs et suis le classement.' },
        { cle: 'listes', t: 'Lancer un pari', d: 'Crée un pari sur l’année, une compétition ou une partie, et invite qui tu veux.' },
        { cle: 'etiquettes', t: 'Gérer ton groupe', d: 'Joueurs actifs ou inactifs, étiquettes, index et tertres de chacun.' },
      ],
    },
    // Tuiles réservées à l'organisateur : explication, aperçu dessiné et fiche
    verrous: {
      players: 'Réservé à l’organisateur : il ajoute les joueurs et leur cellulaire.',
      jeux: 'Réservé à l’organisateur : il choisit les jeux, les règles et les montants.',
      quatuors: 'Réservé à l’organisateur : il offre les dates et forme les quatuors. Vous répondez avec le lien reçu par texto.',
      setup: 'Réservé à l’organisateur : il crée les parties. Vous les suivez en direct dans Parties en cours.',
    },
    apercus: {
      players: () => `<div class="mk mk-list">${[['Marc Lavoie', 'ok', 'Compte créé'], ['Julie Roy', 'ok', 'Compte créé'], ['Éric Gagnon', 'wait', 'Invité']].map(([n, c, t]) =>
      `<div class="mk-row"><span class="mk-av">${n.split(' ').map(x => x[0]).join('')}</span><b>${n}</b><span class="mk-pill ${c}">${t}</span></div>`).join('')}<div class="mk-add">+ Ajouter un joueur et son cellulaire</div></div>`,
      quatuors: () => `<div class="mk mk-offre"><div class="mk-date"><b>Samedi 14 juin, 8 h</b><span>Pinegrove</span></div>
      <div class="mk-yes">${['Marc', 'Julie', 'Éric', 'Luc', 'Ana', 'Paul', 'Guy', 'Bob'].map(n => `<span>${n}</span>`).join('')}</div>
      <div class="mk-q"><span>Quatuor 1 : Marc, Julie, Éric, Luc</span><span>Quatuor 2 : Ana, Paul, Guy, Bob</span></div></div>`,
      setup: () => `<div class="mk mk-setup"><div class="mk-f"><span>Terrain</span><b>Pinegrove, tertres blancs</b></div><div class="mk-f"><span>Jeu</span><b>La game à Pelland</b></div>
      <div class="mk-teams"><div class="r"><b>Rouges</b>Marc et Paul</div><div class="b"><b>Bleus</b>Julie et Luc</div></div><div class="mk-f"><span>La game commence à</span><b>10 $</b></div></div>`,
      jeux: () => `<div class="mk mk-jeu"><b>La game à Pelland</b><ul><li>Plus bas net du trou : 2 points</li><li>Skin, oiselet, press et reroll</li></ul>
      <div class="mk-money"><span>Départ <b>10 $</b></span><span>Revirement <b>5 $</b></span><span>Normale 3 <b>5 $</b></span></div></div>`,
    },
    apercuInfos: {
      players: { t: 'Inviter un joueur', d: 'L’organisateur ajoute chaque joueur avec son cellulaire ; l’invitation part par texto.', you: 'Vous avez reçu cette invitation : votre compte est créé.' },
      quatuors: { t: 'Partie à préparer', d: 'L’organisateur offre des dates ; l’app voit qui est disponible et forme les quatuors.', you: 'Vous recevez un texto avec un lien : cochez vos dates, c’est tout.' },
      setup: { t: 'Créer une partie', d: 'Terrain, joueurs, équipes, jeu et montants : l’organisateur lance la partie et entre les scores.', you: 'Vous suivez la partie en direct dans Parties en cours.' },
      jeux: { t: 'Banque de jeux', d: 'Les règles et les montants de chaque jeu : la game à Pelland, Nassau, Vegas, skins, Wolf…', you: 'Les règles détaillées sont aussi sur lefanion.ai/regles.' },
    },
    // Accueil du participant
    bienvenueVous: `          <li><b>Répondre aux dates</b> avec le lien reçu par texto.</li>
          <li><b>Suivre les parties en direct</b> : scores, points et argent, trou par trou.</li>
          <li><b>Revoir les parties jouées</b> et qui doit quoi à qui.</li>
          <li><b>Voir le classement</b> des compétitions.</li>
          <li><b>Poser vos questions</b> à Samuel, votre caddie : touchez son visage dans le coin.</li>`,
    bienvenueOrg: '<li>Inviter les joueurs</li><li>Offrir les dates et former les quatuors</li><li>Créer les parties</li><li>Gérer les jeux et les compétitions</li>',
    // Bien démarrer
    etapeJoueurs: n => `${n} joueur${n > 1 ? 's' : ''} avec cellulaire : il en faut 3 pour un premier quatuor.`,
    etapeOffre: 'Vos joueurs répondent par texto ; l’app forme les quatuors.',
    etapePartie: 'Choisissez le terrain et le jeu ; l’app compte tout, en direct.',
    // Samuel
    ecrans: { home: 'Accueil', players: 'Joueur', quatuors: 'Ronde', listes: 'Pari', live: 'Résultat', comps: 'Compétition', jeux: 'Jeu et mise', apprendre: 'Apprendre', histoire: 'L’univers du golf', regles: 'Le code du golf', compte: 'Réglage' },
    questionsLeo: ['Comment créer une ronde ?', 'Comment marche la press ?', 'Combien coûtent les forfaits ?'],
    leoAccueil: 'Posez-moi vos questions sur l’app, les règles des jeux ou les forfaits.',
    visite: nom => [
      { puce: 'Bonjour !', titre: `Bienvenue${nom ? ', ' + nom : ''} ! Moi, c’est Samuel, votre caddie.`, texte: `Je vous fais faire le tour de l’app en cinq coups. Ça prend une minute.` },
      { puce: 'Coup 1', titre: 'Groupe', texte: 'Vos joueurs : le nom et le cellulaire de chacun, et l’invitation part par texto. Vous voyez leur index, leur présence et leur dernière sortie.' },
      { puce: 'Coup 2', titre: 'Ronde', texte: 'Créez une ronde : un terrain et des dates. Chacun répond Oui ou Non, je forme les foursomes, puis « Démarrer la ronde » prépare les cartes.' },
      { puce: 'Coup 3', titre: 'Le pointage en direct', texte: 'Un responsable par foursome entre les scores ; les autres suivent sur leur téléphone. À la fin, je dis qui doit quoi à qui au 19e.' },
      { puce: 'Coup 4', titre: 'Pari et Résultats', texte: 'Des cagnottes pour la saison, un trou d’un coup, une compétition ou une partie. Dans Résultats : vos parties et vos compétitions, avec le classement en direct.' },
      { puce: 'Coup 5', titre: 'L’ampoule 💡', texte: 'Un terrain, un jeu ou une compétition qui manque ? Demandez-le par l’ampoule, en haut : l’équipe l’ajoute. Vos questions, posez-les-moi en touchant mon visage.' },
    ],
    // La visite d'un compte joueur (pas organisateur) à sa première arrivée : le concept, ce qu'il peut faire,
    // puis bâtir son profil (demande de Francois, 4 décembre 2026)
    visiteJoueur: nom => [
      { puce: 'Bonjour !', titre: `Bienvenue${nom ? ', ' + nom : ''} ! Moi, c’est Samuel, votre caddie.`, texte: 'Le Fanion organise votre golf : votre organisateur invite, forme les foursomes et prépare les cartes. Vous, vous jouez. Je vous montre tout en cinq coups.' },
      { puce: 'Coup 1', titre: 'Les invitations', texte: 'On vous offre des dates : vous répondez Oui ou Non pour chacune, et vous choisissez votre tertre. Un texto vous avertit, et je vous rappelle la date butoir.' },
      { puce: 'Coup 2', titre: 'Votre partie', texte: 'Le jour venu, vous voyez votre foursome et votre heure de départ. La carte de pointage se remplit en direct sur votre téléphone.' },
      { puce: 'Coup 3', titre: 'Les résultats et l’argent', texte: 'À la fin, je calcule les gagnants et qui doit quoi à qui. Les faits saillants de vos parties sont sur l’accueil, le reste dans Résultats.' },
      { puce: 'Coup 4', titre: 'Apprendre', texte: 'Posez-moi vos questions sur les règles, l’étiquette et votre jeu.' },
      { puce: 'Coup 5', titre: 'Votre profil', texte: 'Votre nom, une photo, votre index et votre tertre par défaut. Avec votre profil, l’organisateur prépare votre carte sans rien vous demander.' },
    ],
    // Textes
    parrainage: app => `On organise notre golf avec ${app} : invitations par texto, quatuors, pointage et gageures calculées. Pour tes joueurs, jouer est gratuit :`,
    avisExemple: 'ex. Plus besoin de 40 textos pour former les quatuors.',
    lieuExemple: 'ex. Golf Simulateur Laval, baies 2 et 3',
    amiJoueur: 'un ami golfeur',
    autreGroupe: 'un autre organisateur de golf',
    gratuitPour: 'un quatuor',
    quatuors: 'quatuors',
    atouts: 'invitations par texto, quatuors, pointage et argent calculés',
    vueDates: 'quatuors',
    vuePartie: 'setup',
    leoBouton: 'Ronde',
    leoProchaine: 'Prêt pour la prochaine ronde ? Créez-la dans Ronde et je forme les foursomes.',
  };
