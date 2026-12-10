/* Fichier assemblé par outils/assembler.js à partir de src/ (src/apps/fanion.json). Ne pas le modifier directement :
   modifier les fichiers de src/, puis lancer « node outils/assembler.js fanion ». */
/* Pelland — application (interface, voix, base de données). */
(function () {
  'use strict';
  if (window.PELLAND_FRAMED) return; // l'app tourne dans le cadre iPhone (ordinateur)
  const L = window.PellandLogic;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };
  // ==== src/apps/fanion.json (marque) ====
  const MARQUE = Object.freeze({"id":"fanion","nom":"Le Fanion","nomMaj":"Le Fanion","duNom":"du Fanion","nomApp":"Le Fanion","exemplesAide":{"idee":"Après la ronde, on passe 20 minutes à calculer qui doit combien à qui.","question":"Je ne trouve pas comment changer le responsable de mon foursome."},"domaine":"fanion.ai","site":"https://lefanion.ai","api":"https://lefanion.ai","courriel":"bonjour@fanion.ai","slogan":"le golf entre amis","accroche":"Le golf entre amis : pointage, jeux et parties à venir.","description":"l’app de golf entre amis","groupeDefaut":"La gang à Pelland","personnage":"Samuel","role":"votre caddie","roleMaj":"Votre caddie","leRole":"le caddie","icone":"L’icône du Fanion","logoVue":"0 0 64 64","logo":"<ellipse cx=\"32\" cy=\"54\" rx=\"22\" ry=\"6\" fill=\"#2D562B\"/><ellipse cx=\"32\" cy=\"53.5\" rx=\"4\" ry=\"1.6\" fill=\"#FAF3E6\"/><rect x=\"29.5\" y=\"10\" width=\"3\" height=\"44\" rx=\"1.5\" fill=\"#2D562B\"/><circle cx=\"31\" cy=\"9\" r=\"2.6\" fill=\"#2D562B\"/><path d=\"M32.5 11c6 0 10 3 18 3-4 3-6 5-6 7-5-1-8-2-12-2z\" fill=\"#2D562B\"/>","couleur":"#2D562B","douce":"#DFDFCE","promesse":"Du premier départ au dernier dollar."});
  // ==== src/golf/sport.js ====
  // =====================================================================
  // Contenu propre au golf, lu par le tronc commun (accueil, aperçus, Samuel, textes d'invitation)
  // =====================================================================
  const SPORT = {
    // Plus de groupe à l'écran (décision de Francois, 3 décembre 2026) : l'organisateur invite ses joueurs (« Mes joueurs »)
    sansGroupe: true,
    // Tout est ouvert gratuitement jusqu'à l'ouverture des paiements (décision de Francois, 10 décembre 2026).
    // Pour remettre les forfaits : enlever cette ligne (rien d'autre à défaire ; les vrais forfaits payés ne sont pas touchés).
    ouvert: { max: 32, court: 'Gratuit pour l’instant : tout est ouvert.' },
    // Forfaits payants : le nombre de joueurs actifs (décision de Francois, 3 décembre 2026). Le Gratuit : 4.
    // « plan » est la valeur que l'équipe inscrit dans la base après le paiement.
    // Les forfaits à la saison (Groupe, Club, Ligue) restent reconnus pour ceux qui les ont payés ; « organisateur » = le forfait au mois (6 décembre 2026)
    forfaits: [{ plan: 'groupe', nom: 'Groupe', max: 32, prix: 49 }, { plan: 'club', nom: 'Club', max: 64, prix: 89 }, { plan: 'ligue', nom: 'Ligue', max: 128, prix: 149 }, { plan: 'organisateur', nom: 'Organisateur', max: 500, prix: 10 }],
    // Compte gratuit : répondre aux invitations et jouer ses parties, rien d'autre (forfait.js, vueFermee)
    titreEcran: true,
    // Réglages en sections, comme la maquette (6 décembre 2026) : sur ordinateur, un menu à gauche et une section à la fois
    reglagesMenu: [['profil', 'Profil'], ['forfait', 'Mon forfait'], ['factures', 'Factures et paiements'], ['beta', 'Testeur bêta'], ['deconnexion', 'Se déconnecter']],   // « Se déconnecter » au menu (Francois, 7 décembre 2026)
    vuesGratuites: ['home', 'game', 'offre', 'join', 'compte', 'login', 'dispos', 'ligue'],
    // Le sondage « Recommanderiez-vous… » attend au moins 2 parties terminées (retour.js)
    assezUtilise: () => (S.historyList || []).filter(g => g.status === 'terminée').length >= 2,
    // Les prix du 6 décembre 2026 (décision de Francois) : ce que l'app affiche. Ils remplacent les forfaits à la saison
    // ci-dessus, qui servent encore au nombre de joueurs actifs jusqu'au paiement au mois (Stripe, compte commun).
    offre: {
      // Les noms des forfaits (Francois, 8 décembre 2026) : Joueur (gratuit), Joueur Plus, Capitaine
      noms: { gratuit: 'Joueur', participant: 'Joueur Plus', organisateur: 'Capitaine' },
      lignes: [
        { nom: 'Joueur', quoi: 'Répondre aux invitations et jouer.', prix: '0 $' },
        { nom: 'Joueur Plus', quoi: 'Tout le reste pour un joueur : profil, résultats et argent, paris, Samuel, Apprendre.', prix: '5 $ par mois' },
        { nom: 'Capitaine', quoi: 'Organiser les rondes et les compétitions. Vos joueurs actifs ont le Joueur Plus sans payer.', prix: '10 $ par mois + 1 $ par joueur actif' },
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
        { cle: 'live', vues: ['live', 'history'], t: 'Résultats', d: 'Tes parties jouées, tes points, tes gains et le classement des compétitions.',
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
        { cle: 'players', t: 'Inviter tes joueurs', d: 'Ajoute chaque joueur avec son cellulaire : l’invitation part par texto.' },
        { cle: 'quatuors', t: 'Préparer les rondes', d: 'Offre des dates : l’app voit qui est disponible et forme les quatuors.' },
        { cle: 'setup', t: 'Créer les parties', d: 'Terrain, équipes, jeu et montants : tu lances la partie et tu entres les scores.' },
        { cle: 'jeux', t: 'Choisir les jeux', d: 'Les règles et les montants de chaque jeu : la game à Pelland, Nassau, Vegas, skins…' },
        { cle: 'comps', t: 'Organiser les compétitions', d: 'Crée une compétition sur une ou plusieurs rondes, invite tes joueurs et suis le classement.' },
        { cle: 'listes', t: 'Lancer des paris', d: 'Crée un pari sur l’année, une compétition ou une partie, et invite qui tu veux.' },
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
      players: { t: 'Inviter des joueurs', d: 'L’organisateur ajoute chaque joueur avec son cellulaire ; l’invitation part par texto.', you: 'Vous avez reçu cette invitation : votre compte est créé.' },
      quatuors: { t: 'Parties à préparer', d: 'L’organisateur offre des dates ; l’app voit qui est disponible et forme les quatuors.', you: 'Vous recevez un texto avec un lien : cochez vos dates, c’est tout.' },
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
    ecrans: { home: 'Accueil', players: 'Groupe', quatuors: 'Ronde', listes: 'Pari', live: 'Résultats', comps: 'Compétition', jeux: 'Jeux et conditions', apprendre: 'Apprendre', histoire: 'L’univers du golf', regles: 'Règles', compte: 'Réglages' },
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
  // ==== src/commun/base.js ====
  // Sans groupe (Le Fanion, 3 décembre 2026) : le groupe reste dans la base, mais ne se voit plus à l'écran.
  // Chaque organisateur a son coin (ses joueurs, ses terrains, ses jeux) ; un joueur voit tout ensemble.
  function SG() { return !!(typeof SPORT !== 'undefined' && SPORT.sansGroupe); }

  // =====================================================================
  // Base de données : Supabase (projet « Le Fanion ») avec le compte HoldingAI ; sinon stockage local
  // Connexion : « Continuer avec HoldingAI » (holdingai.js). La base reçoit le jeton HoldingAI ; ses règles lisent
  // auth.jwt()->>'sub' (le compte) et son cellulaire confirmé. Voir supabase/LISEZMOI.md.
  // Hors ligne : les parties sont gardées sur le téléphone et envoyées au retour du réseau (file d'attente).
  // =====================================================================
  const CFG = window.FANION_CONFIG || window.APP_CONFIG || {};
  // Lignes de la base → objets de l'app (mêmes champs qu'avant)
  const rowGroupe = r => ({ ...(r.data || {}), id: r.id, owner: r.owner || '', organizers: r.organizers || [], ...(r.plan ? { plan: r.plan } : {}),
    ...(r.paid_until ? { paidUntil: Number(r.paid_until) } : {}), ...(r.max_joueurs ? { maxJoueurs: r.max_joueurs } : {}),
    nPlayers: r.n_players, archived: !!r.archived, deleted: !!r.deleted });
  const rowJoueur = r => ({ ...(r.data || {}), id: r.id, groupId: r.group_id, ...(r.acct ? { acct: r.acct } : {}), ...(r.auth_email ? { authEmail: r.auth_email } : {}) });
  const ok = ({ data, error }) => { if (error) throw Object.assign(new Error(error.message || 'Erreur de la base'), { code: error.code }); return data; };
  const Store = {
    mode: 'local', uid: null, sb: null, error: '',
    async init() {
      if (!CFG.supabaseUrl || !window.supabase || !window.HoldingAI) {
        this.error = !window.supabase ? 'Les outils de la base n’ont pas pu se charger (réseau ou bloqueur de contenu).' : 'Configuration manquante (config.js).';
      } else {
        try {
          this.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { accessToken: async () => (await HoldingAI.jeton()) || null });
          this.mode = 'cloud';
          // « Résultat d'abord » (règle de L'Établi, 29 novembre 2026) : pas de connexion forcée au démarrage.
          // Sans session, la première visite montre un vrai exemple (MODULE.essai) ; le compte se demande au moment de garder.
          // Si la personne s'est déjà connectée sur cet appareil, le compte suit tout seul (holdingai.js).
          const dep = await HoldingAI.demarrer({ obligatoire: false });
          if (dep.redirection) { this.redirecting = true; return; }
          if (dep.erreur) toast(dep.erreur.message);
          // Hors ligne sur le terrain avec un jeton expiré : on garde le compte connu (le jeton sera renouvelé au retour du réseau)
          if (!dep.session && navigator.onLine === false) { try { const j = JSON.parse(localStorage.getItem('hai.jetons') || 'null'), c = j && j.access && JSON.parse(decodeURIComponent(escape(atob(j.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); if (c && c.sub) dep.session = { uid: c.sub, phone: c.phone || '', email: c.email || '', nom: (c.user_metadata || {}).nom || '' }; } catch (e) { } }
          // « Se connecter » sur le site (app.<domaine>/?connexion=1) : sans session, droit au compte de L'Établi,
          // sans passer par l'exemple ni l'essai (sur téléphone, d'abord l'écran d'accueil, comme pour garder son groupe).
          const q = new URLSearchParams(location.search);
          if (q.has('connexion')) { q.delete('connexion'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
            if (!dep.session && await commencer('connexion')) { this.redirecting = true; return; } }
          if (dep.session) this.setUser(dep.session); else this.needLogin = true;
          // Testeurs bêta (compte commun, 4 décembre 2026) : le mode choisi pour cette app (gratuit, payant, organisateur)
          if (dep.session && HoldingAI.testeur) await this.chargerTesteur();
        } catch (e) { console.error(e); this.mode = 'local'; this.error = 'Base injoignable : ' + (e.message || e); toast('Base partagée injoignable : mode local.'); }
      }
      if (this.mode === 'local') {
        this.uid = ls.get('pelland.uid', null) || ('local-' + Math.random().toString(36).slice(2, 10));
        ls.set('pelland.uid', this.uid);
      }
      if (this.mode === 'cloud' && !this.needLogin) {
        // Compte relié à aucun joueur : on reste connecté, mais il faut un groupe (invitation ou nouveau groupe)
        const m = await this.ensureMember();
        if (m === false) { this.noGroup = true; this.needLogin = true; }
        if (this.flush) { this.flush(); window.addEventListener('online', () => this.flush()); }
      }
    },
    // ---------- Compte (HoldingAI) ----------
    phoneE164(phone) { let d = String(phone || '').replace(/\D/g, ''); if (d.length === 10) d = '1' + d; return d.length === 11 ? '+' + d : ''; },
    setUser(s) { this.uid = s ? s.uid : null; this.e164 = s ? this.phoneE164(s.phone) || null : null; this.email = s ? (s.email || this.e164 || s.uid) : null; this.nom = s ? s.nom || '' : ''; },
    async token() { return window.HoldingAI ? await HoldingAI.jeton() : null; },
    // Testeur bêta : { testeur, modes, mode(app) } ; sans code, testeur = false et l'app est normale
    testeur: null,
    async chargerTesteur() { try { this.testeur = await HoldingAI.testeur(); } catch (e) { this.testeur = null; } return this.testeur; },
    async ensureMember(player) {
      if (this.mode !== 'cloud' || !this.uid) return;
      try {
        if (player) { await this.linkTo(player); return true; }
        const inv = new URLSearchParams(location.search).get('joueur');
        const l = ok(await this.sb.from('liens').select('player_id, group_id').eq('uid', this.uid).maybeSingle());
        const mine = (!l || inv) ? await this.myPlayers() : [];
        // Invitation reçue (?joueur=…) : on se relie à ce joueur-là si c'est bien notre cellulaire
        const cible = inv && mine.find(p => p.id === inv);
        if (cible) { await this.linkTo(cible); return true; }
        if (l) {
          if (this.gid !== l.group_id) this.setGroup(l.group_id);
          // Nouvel appareil : on retrouve le nom de « mon » joueur (sert à savoir qui je suis dans le groupe)
          try { const j = ok(await this.sb.from('joueurs').select('data').eq('id', l.player_id).maybeSingle()); if (j && j.data && j.data.name) ls.set('pelland.me', j.data.name); } catch (e) { }
          return true;
        }
        if (mine.length) { await this.linkTo(mine[0]); return true; }
        return false;
      } catch (e) { console.warn('membre', e.message); return null; }
    },
    // Tous les joueurs (un par groupe) inscrits avec le cellulaire de ce compte
    async myPlayers() {
      if (this.mode !== 'cloud' || !this.e164) return [];
      const rows = ok(await this.sb.rpc('mes_groupes')) || [];
      this._mesGroupes = rows;
      return rows.map(r => ({ ...(r.joueur || {}), id: r.player_id, groupId: r.group_id, ...(r.acct ? { acct: r.acct } : {}) }));
    },
    async myGroupList() {
      if (this.mode !== 'cloud') { const gs = await this.listGroups(); return this.myGroups().map(x => ({ ...x, name: (gs.find(g => g.id === x.gid) || {}).name || x.name })); }
      const pl = await this.myPlayers(), rows = this._mesGroupes || [];
      return pl.map(p => { const r = rows.find(x => x.player_id === p.id) || {}, g = r.groupe || {};
        const orgs = r.organizers || [];
        return { gid: p.groupId, name: g.name || p.groupId, playerId: p.id, playerName: p.name, owner: r.owner === p.id, organizer: orgs.includes(p.id) || (r.owner === p.id && !orgs.length), archived: !!r.archived, deleted: !!r.deleted }; })
        .filter(x => !x.deleted).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    },
    // Archiver, rétablir ou supprimer le groupe actif (propriétaire seulement ; vérifié par la base)
    async setGroupState(flags) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('groupe_etat', { p_id: this.gid, p_archived: flags.archived == null ? null : !!flags.archived, p_deleted: flags.deleted == null ? null : !!flags.deleted })); return; }
      const all = ls.get('pelland.groups', {}); all[this.gid] = { ...(all[this.gid] || { id: this.gid }), ...flags }; ls.set('pelland.groups', all);
    },
    // Rend ce joueur (et son groupe) actif pour ce compte
    async linkTo(player) {
      let g = player.groupId || 'pelland';
      if (this.mode === 'cloud') {
        try { g = ok(await this.sb.rpc('relier_joueur', { p_joueur: player.id })) || g; }
        catch (e) { throw Object.assign(new Error('Ton cellulaire n’est pas celui inscrit pour ' + player.name + '. Demande à l’organisateur de le vérifier dans Joueurs.'), { code: 'local/nolink' }); }
      }
      this.setGroup(g); if (player.name) ls.set('pelland.me', player.name);
    },
    async logout() { if (window.HoldingAI) HoldingAI.deconnexion(); ls.set('pelland.me', null); location.href = location.pathname; },
    // Ajoute ou change le cellulaire d'un joueur. Le joueur se connecte ensuite avec son compte HoldingAI (même cellulaire).
    async setPhone(player, phone) {
      const digits = String(phone || '').replace(/\D/g, '').replace(/^1(\d{10})$/, '$1');
      if (digits.length !== 10) throw new Error('Numéro de cellulaire invalide (10 chiffres).');
      if (this.mode !== 'cloud') { const list = ls.get('pelland.players', []); const x = list.find(q => q.id === player.id); if (x) { x.phoneHint = digits.slice(-2); x.phone = digits; } ls.set('pelland.players', list); return; }
      await this.savePhone(player.id, digits, true, player.groupId || this.gid);
      ok(await this.sb.rpc('joueur_maj', { p_id: player.id, p_patch: { phoneHint: digits.slice(-2) } }));
    },
    async savePhone(id, digits, strict, groupId) {
      const r = await this.sb.from('telephones').upsert({ player_id: id, group_id: groupId || this.gid, phone: digits, e164: this.phoneE164(digits) });
      if (r.error) { console.warn('telephones', r.error.message); this.phonesBlocked = true; if (strict) throw new Error(/duplicate|unique/i.test(r.error.message) ? 'Ce cellulaire est déjà inscrit.' : 'Numéro non conservé : ' + r.error.message); }
      else this.phonesBlocked = false;
    },
    // ---- Nouveaux terrains : proposés par les joueurs, approuvés par l'équipe Fanion (table admins) avant d'entrer dans la banque commune
    async isAdmin() {
      if (this.mode !== 'cloud') return !!ls.get('pelland.admin', false);
      try { return !!ok(await this.sb.from('admins').select('uid').eq('uid', this.uid).maybeSingle()); } catch (e) { return false; }
    },
    // ---- Parties : copie sur le téléphone + file d'attente (hors ligne sur le terrain), envoyées dès que possible
    // Temps réel : changements de la base (autres joueurs) + nos propres enregistrements (immédiats, même hors ligne)
    // Groupes : chaque groupe a ses joueurs, parties, dates et quatuors (les terrains sont communs). Pelland = premier groupe.
    get gid() { return ls.get('pelland.group', 'pelland') || 'pelland'; },
    setGroup(id) { ls.set('pelland.group', id || 'pelland'); },
    async listGroups() {
      let list = [];
      if (this.mode === 'cloud') { try { list = (ok(await this.sb.from('groupes').select('*')) || []).map(rowGroupe); } catch (e) { } }
      else list = Object.values(ls.get('pelland.groups', {}));
      if (!list.find(g => g.id === 'pelland') && this.mode !== 'cloud') list.push({ id: 'pelland', name: MARQUE.groupeDefaut });
      return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'fr'));
    },
    async saveGroup(gr) {
      if (this.mode === 'cloud') {
        // forfait, compteur et état : gérés par la base (et par Fanion pour le forfait)
        const { id, owner, organizers, plan, paidUntil, maxJoueurs, nPlayers, lastAdd, lastDel, archived, deleted, ...rest } = gr;
        ok(await this.sb.rpc('groupe_maj', { p_id: id, p_patch: rest, p_owner: owner == null ? null : owner, p_organizers: organizers == null ? null : organizers }));
        return;
      }
      const all = ls.get('pelland.groups', {}); all[gr.id] = gr; ls.set('pelland.groups', all);
    },
    // Mes groupes (sur ce téléphone) : un joueur peut faire partie de plusieurs groupes
    myGroups() { return ls.get('pelland.mygroups', []); },
    rememberGroup(gid, name, playerId, playerName, owner) {
      if (!gid || !playerId) return;
      const all = this.myGroups(), old = all.find(x => x.gid === gid) || {}, l = all.filter(x => x.gid !== gid);
      l.unshift({ gid, name: name || old.name || gid, playerId, playerName: playerName || '', owner: !!(owner || old.owner) });
      ls.set('pelland.mygroups', l.slice(0, 12));
    },
    async switchGroup(entry) {
      if (this.mode !== 'cloud') { ls.set('pelland.me', entry.playerName || ls.get('pelland.me', '')); this.setGroup(entry.gid); return; }
      await this.linkTo({ id: entry.playerId, name: entry.playerName, groupId: entry.gid });
    },
    // Parrainage : ?ref=<code> (un groupe ou un centre) est gardé 90 jours sur ce téléphone, puis noté sur le groupe créé
    refCode() { const r = ls.get('pelland.ref', null); return r && r.until > Date.now() ? r.code : ''; },
    // Le groupe gratuit que ce compte possède déjà (non supprimé, sans forfait Groupe en cours), ou null
    async groupeGratuit() {
      if (this.mode !== 'cloud') return null;
      try {
        await this.myPlayers();
        const r = (this._mesGroupes || []).find(x => x.owner === x.player_id && !x.deleted && !planOf({ plan: x.plan, paidUntil: x.paid_until, maxJoueurs: x.max_joueurs }).paid);
        return r ? { id: r.group_id, name: (r.groupe || {}).name || r.group_id } : null;
      } catch (e) { return null; }
    },
    // Nouveau groupe, créé par la personne connectée (son compte HoldingAI a son cellulaire confirmé)
    async createGroup(groupName, name, ref) {
      // Sans groupe : le coin de l'organisateur porte un nom caché, tiré de son prénom
      if (SG() && !String(groupName || '').trim() && String(name || '').trim()) groupName = 'Les joueurs de ' + String(name).trim().split(' ')[0];
      if (!String(groupName || '').trim()) throw new Error('Donne un nom au groupe.');
      if (!String(name || '').trim()) throw new Error('Entre ton prénom et nom.');
      const pid = slug(name) + '-' + Math.random().toString(36).slice(2, 6);
      const gr = { id: slug(groupName) + '-' + Math.random().toString(36).slice(2, 6), name: groupName.trim(), owner: pid, createdAt: Date.now(), nPlayers: 1 };
      const rc = String(ref || this.refCode() || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 60); if (rc) gr.ref = rc;
      if (this.mode === 'cloud') {
        if (!this.uid || !this.e164) throw new Error('Ton compte L’Établi doit avoir un cellulaire confirmé. Ouvre « Mon compte » chez Philippe.');
        // Forfait Gratuit : un seul groupe gratuit par compte (vérifié par la base)
        const gratuit = await this.groupeGratuit();
        if (gratuit) throw Object.assign(new Error(SG() ? 'Tu organises déjà tes parties avec le forfait Gratuit.' : `Avec le forfait Gratuit, tu as droit à un groupe de 4 joueurs : tu as déjà « ${gratuit.name} ». Passe ce groupe au forfait Groupe pour en créer un autre.`), { code: 'local/gratuit' });
        try { await this.sb.from('gratuits').delete().eq('uid', this.uid); } catch (e) { }
        const { id, owner, nPlayers, ...gdata } = gr;
        ok(await this.sb.rpc('creer_groupe', { p_groupe: gr.id, p_joueur: pid, p_donnees_groupe: gdata,
          p_donnees_joueur: { id: pid, name: name.trim(), phoneHint: this.e164.slice(-2), updatedAt: Date.now() } }));
      } else { await this.saveGroup(gr); const list = ls.get('pelland.players', []); list.push({ id: pid, name: name.trim(), groupId: gr.id, authEmail: 'local', acct: 'local' }); ls.set('pelland.players', list); }
      this.setGroup(gr.id); this.needLogin = false; this.noGroup = false; ls.set('pelland.me', name.trim());
      if (this.ensureSeed) await this.ensureSeed();
      return gr;
    },
    // Membres du groupe (par défaut) ; avec bank = true, toute la banque de joueurs du groupe (membres et non-membres)
    async listPlayers(all, bank) {
      const mine = p => (all || (p.groupId || 'pelland') === this.gid) && (bank || all || p.membre !== false);
      if (this.mode === 'cloud') {
        let q = this.sb.from('joueurs').select('id, group_id, acct, auth_email, data'); if (!all) q = q.eq('group_id', this.gid);
        const list = (ok(await q) || []).map(rowJoueur).filter(mine);
        try { const ph = ok(await this.sb.from('telephones').select('player_id, phone').eq('group_id', this.gid)) || []; const m = {}; ph.forEach(x => { m[x.player_id] = x.phone; }); list.forEach(p => { if (m[p.id]) p.phone = m[p.id]; }); this.phonesBlocked = false; } catch (e) { this.phonesBlocked = true; }
        return list.sort(byName);
      }
      return ls.get('pelland.players', []).filter(mine).sort(byName);
    },
    // Données privées du groupe (quatuors, jeux maison, terrains et joueurs retirés) : table donnees_groupe
    async gdata() {
      try { const r = ok(await this.sb.from('donnees_groupe').select('data').eq('group_id', this.gid).maybeSingle()); return r ? r.data : null; } catch (e) { return null; }
    },
    async setGdata(field, list) { ok(await this.sb.rpc('donnees_maj', { p_group: this.gid, p_patch: { groupId: this.gid, [field]: list, updatedAt: Date.now() } })); },
    // Demandes d'ajout de jeux : table demandes (envoi seulement ; lues par l'équipe Fanion)
    // Jeux maison du groupe
    // Offres de parties : { id, groupId, course, dates:[ms], deadline:ms, by, createdAt, rep_<joueur>: { name, dates:[ms], at } }
    // Sans groupe (Le Fanion) : toutes les invitations de tous mes organisateurs (la base ne montre que les miennes)
    async listOffres() {
      // Le Fanion : mon nom chez chaque organisateur sert à savoir si une invitation (par étiquette) me vise
      if (SG() && !S.myPlayers && MODULE.offreVisible) { try { S.myPlayers = await this.myGroupList(); } catch (e) { } }
      if (this.mode === 'cloud') {
        try { let q = this.sb.from('offres').select('id, group_id, data'); if (!SG()) q = q.eq('group_id', this.gid);
          return (ok(await q) || []).map(r => ({ ...(r.data || {}), id: r.id, groupId: r.group_id })).filter(o => !MODULE.offreVisible || MODULE.offreVisible(o)).sort((a, b) => b.createdAt - a.createdAt); } catch (e) { return []; }
      }
      return Object.values(ls.get('pelland.offres', {})).filter(o => SG() || (o.groupId || 'pelland') === this.gid).filter(o => !MODULE.offreVisible || MODULE.offreVisible(o)).sort((a, b) => b.createdAt - a.createdAt);
    },
    async getOffre(id) {
      if (this.mode === 'cloud') { try { const r = ok(await this.sb.from('offres').select('id, group_id, data').eq('id', id).maybeSingle()); return r ? { ...(r.data || {}), id: r.id, groupId: r.group_id } : null; } catch (e) { return null; } }
      return ls.get('pelland.offres', {})[id] || null;
    },
    // Sans compte (décision de Francois, 4 décembre 2026) : lire l'invitation et répondre Oui / Non par le lien du texto.
    // La base ne montre que le terrain, les dates, les réponses et les noms des invités (offre_publique).
    async offrePublique(id) { try { const r = ok(await this.sb.rpc('offre_publique', { p_id: id })); return r ? { ...r } : null; } catch (e) { return null; } },
    async repondreSansCompte(id, nom, cle, rep) { ok(await this.sb.rpc('offre_repondre', { p_id: id, p_nom: nom, p_cle: cle, p_rep: rep })); },
    async saveOffre(o, merge) {
      if (this.mode === 'cloud') { const g = o.groupId || this.gid; ok(await this.sb.rpc('offre_maj', { p_id: o.id, p_group: g, p_patch: { ...o, groupId: g } })); return; }
      const all = ls.get('pelland.offres', {}); all[o.id] = merge ? { ...(all[o.id] || {}), ...o } : o; ls.set('pelland.offres', all);
    },
    async deleteOffre(id) {
      if (this.mode === 'cloud') { ok(await this.sb.from('offres').delete().eq('id', id)); return; }
      const all = ls.get('pelland.offres', {}); delete all[id]; ls.set('pelland.offres', all);
    },
    async listBank() { return this.listPlayers(false, true); },
    // Membre du groupe ou seulement dans la banque (choisi par l'organisateur parmi les joueurs confirmés)
    async setMembre(id, on) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('joueur_maj', { p_id: id, p_patch: { membre: !!on, updatedAt: Date.now() } })); return; }
      ls.set('pelland.players', ls.get('pelland.players', []).map(x => x.id === id ? { ...x, membre: !!on } : x));
    },
    // Ajout à la banque de joueurs (le compteur du groupe est tenu par la base : 64 au plus)
    async savePlayer(name, count, membre = false) {
      const p = { id: slug(name) + '-' + Math.random().toString(36).slice(2, 6), name: name.trim(), groupId: this.gid, membre: !!membre, createdAt: Date.now(), updatedAt: Date.now() };
      if (this.mode === 'cloud') {
        const r = await this.sb.from('joueurs').insert({ id: p.id, group_id: this.gid, data: p });
        if (r.error) throw /64|500|maximum/i.test(r.error.message) ? new Error(SG() ? `Ta liste est pleine (${BANQUE_MAX} joueurs).` : 'La banque du groupe est pleine (64 joueurs).') : /row-level|violates/i.test(r.error.message) ? new Error(SG() ? 'Seul l’organisateur ajoute des joueurs.' : 'Seul le propriétaire du groupe ajoute des joueurs.') : new Error(r.error.message);
        return p;
      }
      const list = ls.get('pelland.players', []); list.push(p); ls.set('pelland.players', list); return p;
    },
    async majJoueur(id, patch) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('joueur_maj', { p_id: id, p_patch: { ...patch, updatedAt: Date.now() } })); return; }
      ls.set('pelland.players', ls.get('pelland.players', []).map(x => x.id === id ? { ...x, ...patch } : x));
    },
    async renamePlayer(id, name) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('joueur_maj', { p_id: id, p_patch: { name: name.trim(), updatedAt: Date.now() } })); return; }
      ls.set('pelland.players', ls.get('pelland.players', []).map(x => x.id === id ? { ...x, name: name.trim() } : x));
    },
    // Joueurs retirés du groupe : gardés dans la banque (nom, cellulaire) pour les remettre en un geste
    async retiredPlayers() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.joueursRetires) || []; }
      return ls.get('pelland.joueursRetires', []);
    },
    async setRetiredPlayers(list) {
      if (this.mode === 'cloud') return this.setGdata('joueursRetires', list);
      ls.set('pelland.joueursRetires', list);
    },
    async keepInBank(p) {
      if (!p) return;
      let phone = p.phone || '';
      if (!phone && this.mode === 'cloud') { try { const r = ok(await this.sb.from('telephones').select('phone').eq('player_id', p.id).maybeSingle()); if (r) phone = r.phone || ''; } catch (e) { } }
      const l = (await this.retiredPlayers()).filter(x => x.name.toLowerCase() !== p.name.toLowerCase());
      l.unshift({ name: p.name, phone, retireLe: Date.now() });
      // Banque de joueurs : 64 au plus (joueurs du groupe + retirés) ; au-delà, les plus anciens retirés sont oubliés
      await this.setRetiredPlayers(l.slice(0, Math.max(0, BANQUE_MAX - (S.players || []).length + 1)));
    },
    async deletePlayer(id) {
      if (this.mode === 'cloud') {
        const r = ok(await this.sb.from('joueurs').delete().eq('id', id).select('id'));
        if (!r || !r.length) throw new Error(SG() ? 'Seul l’organisateur retire des joueurs.' : 'Seul le propriétaire du groupe retire des joueurs.');
        return;
      }
      ls.set('pelland.players', ls.get('pelland.players', []).filter(x => x.id !== id));
    },
    _subs: {},
    _emit(g) { (this._subs[g.id] || []).forEach(cb => cb(g)); },
    watch(table, col, id, cb) {
      const ch = this.sb.channel(table + ':' + id + ':' + Math.random().toString(36).slice(2, 7))
        .on('postgres_changes', { event: '*', schema: 'public', table, filter: col + '=eq.' + id }, p => { if (p.new && Object.keys(p.new).length) cb(p.new); })
        .subscribe();
      return () => { try { this.sb.removeChannel(ch); } catch (e) { } };
    },
    // Présences : { cléJoueur: { ok: true|false, at } } par partie ; chaque membre écrit sa propre réponse
    watchPresence(id, cb) {
      if (this.mode === 'cloud') {
        this.sb.from('presences').select('data').eq('game_id', id).maybeSingle().then(r => cb(r.error ? null : (r.data ? r.data.data : {})));
        return this.watch('presences', 'game_id', id, r => cb(r.data || {}));
      }
      const read = () => cb(ls.get('pelland.presence', {})[id] || {}); read();
      const on = e => { if (e.key === 'pelland.presence') read(); }; window.addEventListener('storage', on);
      this._presSubs = (this._presSubs || []).concat([[id, read]]);
      return () => { window.removeEventListener('storage', on); this._presSubs = (this._presSubs || []).filter(x => x[1] !== read); };
    },
    async setPresence(id, key, yes) {
      const v = { ok: yes, at: Date.now() };
      if (this.mode === 'cloud') { ok(await this.sb.rpc('presence_maj', { p_partie: id, p_cle: key, p_valeur: v })); return; }
      const all = ls.get('pelland.presence', {}); all[id] = { ...(all[id] || {}), [key]: v }; ls.set('pelland.presence', all);
      (this._presSubs || []).forEach(([gid, f]) => { if (gid === id) f(); });
    },
    async listPresence(ids) {
      if (this.mode === 'cloud') { const m = {}; if (!(ids || []).length) return m; try { (ok(await this.sb.from('presences').select('game_id, data').in('game_id', ids)) || []).forEach(r => { m[r.game_id] = r.data; }); } catch (e) { } return m; }
      return ls.get('pelland.presence', {});
    },
    // Avis des joueurs : un par compte ; publié seulement si approuvé par l'équipe Fanion
    async getAvis() {
      if (this.mode !== 'cloud' || !this.uid) return ls.get('fanion.avis', null);
      try { const r = ok(await this.sb.from('avis').select('*').eq('uid', this.uid).maybeSingle()); return r ? { stars: r.stars, text: r.text, name: r.name, groupName: r.group_name, ok: r.ok, at: Number(r.at) } : null; } catch (e) { return null; }
    },
    async saveAvis(a) {
      if (this.mode !== 'cloud' || !this.uid) { ls.set('fanion.avis', a); return; }
      ok(await this.sb.from('avis').upsert({ uid: this.uid, stars: a.stars, text: String(a.text || '').slice(0, 280), name: String(a.name || '').slice(0, 40), group_name: String(a.groupName || '').slice(0, 60), ok: !!a.ok, at: a.at || Date.now() }));
    },
    // Compétitions : { groupId, format, name, date, course, tee, allowance, flights, teams:[…], scores:{ <équipe>: { <trou>: [s1, s2] } } }
    // Un score à la fois, fusionné, pour que deux équipes puissent entrer leurs scores en même temps
    // Remplace un champ entier (ex. tableau.manual)
    // Notifications : un abonnement par compte et par groupe (abonnements_push)
    async savePushSub(g, playerId, js, etat) {
      ok(await this.sb.from('abonnements_push').upsert({ id: this.uid + '_' + g, uid: this.uid, group_id: g, player_id: playerId, sub: js ? JSON.parse(js) : null, etat, at: Date.now() }));
    },
    async deletePushSub(g) { await this.sb.from('abonnements_push').delete().eq('id', this.uid + '_' + g); },
    async listPushSubs() { return (ok(await this.sb.from('abonnements_push').select('player_id, sub, etat, at').eq('group_id', this.gid)) || []).map(r => ({ playerId: r.player_id, sub: r.sub, etat: r.etat, at: Number(r.at || 0) })); }
  };
  // Approbateur des terrains (compte) et taille maximale de la banque de joueurs
  const P = { admin: false, mine: [], todo: [], charge: false };
  // Liste de joueurs (actifs et inactifs) : 500 au Fanion depuis le 3 décembre 2026 (aussi dans la base), 64 à L'Échange
  const BANQUE_MAX = SG() ? 500 : 64;
  const presKey = name => L.norm(name).replace(/[^a-z0-9]+/g, '-');
  function slug(s) { return L.norm(s).replace(/\s+/g, '-').slice(0, 30) || 'terrain'; }
  const byName = (a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
  // Doublons possibles : même nom à une lettre ou deux près (accents, fautes), ou même nom de famille et même initiale.
  function duplicateMap(list) {
    const L2 = window.PellandLogic, n = list.map(p => L2.norm(p.name)), out = {};
    const lev = (a, b) => { const m = a.length, k = b.length; let pr = Array.from({ length: k + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= k; j++) c[j] = Math.min(pr[j] + 1, c[j - 1] + 1, pr[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); pr = c; } return pr[k]; };
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = n[i], b = n[j], wa = a.split(' '), wb = b.split(' ');
      const similar = lev(a, b) <= 2 || (wa.length > 1 && wb.length > 1 && wa[wa.length - 1] === wb[wb.length - 1] && wa[0][0] === wb[0][0]) || (wa.length === 1 || wb.length === 1) && (wa[0] === wb[0]);
      if (similar) { (out[list[i].id] = out[list[i].id] || []).push(list[j].name); (out[list[j].id] = out[list[j].id] || []).push(list[i].name); }
    }
    return out;
  }

  // =====================================================================
  // Voix : reconnaissance (Safari iOS) et synthèse
  // ==== src/golf/donnees.js ====
  // Base de données : ce qui est propre au golf (terrains, parties, quatuors, jeux, compétitions)
  Object.assign(Store, {
    async ensureSeed() { return this.listCourses(); },
    async listCourses() {
      let list;
      if (this.mode === 'cloud') list = (ok(await this.sb.from('terrains').select('id, data')) || []).map(r => ({ ...(r.data || {}), id: r.id }));
      else list = ls.get('pelland.courses', []);
      // Le bêta : sa base d'essai n'a pas de terrains. Il lit (lecture seule) la banque de la vraie base, avec le même compte.
      if (this.mode === 'cloud' && BETA) {
        try {
          const r = await fetch('https://iuoaiambosdpsvsymupz.supabase.co/rest/v1/terrains?select=id,data', { headers: { apikey: 'sb_publishable_OyJAYcd00NPMK0_yiW54dA_ySQhECPK', Authorization: 'Bearer ' + await HoldingAI.jeton() } });
          if (r.ok) (await r.json()).forEach(x => { if (!list.some(c => c.id === x.id)) list.push({ ...(x.data || {}), id: x.id }); });
          else console.warn('terrains (vraie base)', r.status);
        } catch (e) { console.warn('terrains (vraie base)', e.message); }
      }
      // Terrains retirés : par l'équipe dans la console (« retire », pour tous) ou, autrefois, par ce groupe seulement
      const out = [...await this.retiredCourses(), ...list.filter(c => c.retire).map(c => c.id)];
      this.retired = list.filter(c => out.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      return list.filter(c => !out.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    },
    async retiredCourses() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.terrainsRetires) || []; }
      return ls.get('pelland.terrainsRetires.' + this.gid, []);
    },
    // Demande d'un terrain (nom, site, photos de la carte) : l'équipe la traite dans la console de L'Établi
    async proposeCourse(course, meta) {
      const p = { course: JSON.parse(JSON.stringify(course)), statut: 'propose', groupe: this.gid, cree: Date.now(), ...meta, proposeUid: this.uid || '' };
      if (this.mode === 'cloud') { const r = ok(await this.sb.from('terrains_proposes').insert({ groupe: this.gid, propose_uid: this.uid, statut: 'propose', data: p }).select('id').single()); return { ...p, id: r.id }; }
      const l = ls.get('pelland.terrainsProposes', []); p.id = 'p' + Date.now(); l.push(p); ls.set('pelland.terrainsProposes', l); return p;
    },
    async newCode() {
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      for (let n = 0; n < 20; n++) {
        const code = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
        let used = null; try { used = await this.getGame(code); } catch (e) { return code; }
        if (!used) return code;
      }
      return 'P' + Date.now().toString(36).toUpperCase().slice(-5);
    },
    cacheGame(g) { const all = ls.get('fanion.parties', {}); all[g.id] = g; const ids = Object.keys(all); if (ids.length > 40) ids.sort((a, b) => (all[a].updatedAt || 0) - (all[b].updatedAt || 0)).slice(0, ids.length - 40).forEach(k => delete all[k]); ls.set('fanion.parties', all); },
    cachedGame(id) { return ls.get('fanion.parties', {})[id] || null; },
    async getGame(id) {
      if (this.mode === 'cloud') {
        try { const r = ok(await this.sb.from('parties').select('data').eq('id', id).maybeSingle()); if (r) { const g = fromDb(r.data); this.vueServeur(g); return this.pending(id) || g; } return this.pending(id) || null; }
        catch (e) { const c = this.cachedGame(id); if (c) return c; throw e; }
      }
      return ls.get('pelland.games', {})[id] || null;
    },
    pending(id) { const q = ls.get('fanion.file', {}); return q[id] ? q[id] : null; },
    // La dernière version de chaque carte lue dans la base de données : le point de départ de nos changements (corrections.js)
    _serveur: {},
    vueServeur(g) { if (g && g.id) this._serveur[g.id] = JSON.stringify(g); },
    async saveGame(g) {
      try { noterCorrections(this.mode === 'cloud' ? this.cachedGame(g.id) : ls.get('pelland.games', {})[g.id], g); } catch (e) { }
      g.appareil = APPAREIL_ID();
      g.updatedAt = Date.now(); if (!g.groupId) g.groupId = this.gid;
      if (this.mode === 'cloud') {
        if (!g.ownerUid) g.ownerUid = this.uid;
        this.cacheGame(g);
        const q = ls.get('fanion.file', {}); if (!q[g.id] && this._serveur[g.id]) { const b = ls.get('fanion.depart', {}); b[g.id] = JSON.parse(this._serveur[g.id]); ls.set('fanion.depart', b); }
        q[g.id] = g; ls.set('fanion.file', q);
        this._emit(g);
        // hors ligne : la partie reste dans la file et part au retour du réseau ; on n'attend pas plus de 5 s
        const p = this.flush(); await Promise.race([p, new Promise(r => setTimeout(r, navigator.onLine ? 5000 : 0))]); return;
      }
      const all = ls.get('pelland.games', {}); all[g.id] = g; ls.set('pelland.games', all);
      this._emit(g);
    },
    async flush() {
      if (this.mode !== 'cloud' || this._flushing || navigator.onLine === false) return;
      this._flushing = true;
      try {
        const q = ls.get('fanion.file', {});
        for (const id of Object.keys(q)) {
          const g = q[id];
          const r = await this.envoyerPartie(g);
          if (r.fusion) continue;
          const now = ls.get('fanion.file', {});
          if (!r.error || /appartient|row-level|violates/i.test(r.error.message || '')) {
            if (now[id] && now[id].updatedAt === g.updatedAt) { delete now[id]; ls.set('fanion.file', now); }
            if (!r.error) { this.vueServeur(g); const b = ls.get('fanion.depart', {}); if (now[id]) b[id] = JSON.parse(JSON.stringify(g)); else delete b[id]; ls.set('fanion.depart', b); }
            if (r.error) toast('Non enregistré : ' + r.error.message);
          } else if (!/fetch|network|Failed/i.test(r.error.message || '')) { toast('Non enregistré : ' + r.error.message); delete now[id]; ls.set('fanion.file', now); }
          else break;
        }
      } catch (e) { /* réseau : on réessaiera */ } finally { this._flushing = false; }
    },
    // Envoie une carte. Si quelqu'un d'autre l'a changée depuis notre point de départ, rien n'est écrasé : on fusionne
    // et la carte fusionnée repart (au prochain passage, ci-dessous). Sinon, l'enregistrement habituel.
    async envoyerPartie(g) {
      const base = ls.get('fanion.depart', {})[g.id], simple = () => this.sb.rpc('partie_enregistrer', { p_id: g.id, p_group: g.groupId, p_owner: g.ownerUid || '', p_data: toDb(g) });
      if (!base || !base.updatedAt) return simple();
      const u = await this.sb.from('parties').update({ data: toDb(g), ...(g.ownerUid ? { owner_uid: g.ownerUid } : {}) }).eq('id', g.id).eq('data->>updatedAt', String(base.updatedAt)).select('id');
      if (u.error || (u.data || []).length) return u;
      const s = await this.sb.from('parties').select('data').eq('id', g.id).maybeSingle();
      if (s.error) return s;
      const eux = s.data && fromDb(s.data.data);
      if (!eux || eux.appareil === g.appareil || !eux.updatedAt) return simple();   // carte effacée, ou notre propre envoi dont la réponse s'est perdue
      const { g: fus, conflits, joueurs } = fusionnerCartes(base, eux, g);
      fus.id = g.id; fus.groupId = g.groupId; fus.updatedAt = Date.now(); fus.appareil = g.appareil;
      const q = ls.get('fanion.file', {}), b = ls.get('fanion.depart', {});
      if (q[g.id] && q[g.id].updatedAt !== g.updatedAt) return { fusion: true };   // un nouveau score vient d'arriver : on refera la fusion avec lui
      q[g.id] = fus; ls.set('fanion.file', q); b[g.id] = eux; ls.set('fanion.depart', b); this.vueServeur(eux);
      if (conflits.length) { const t = ls.get('fanion.conflits', {}) || {}; t[g.id] = (t[g.id] || []).concat(conflits); ls.set('fanion.conflits', t); }
      this.cacheGame(fus); this._emit(fus); S.undo = [];
      toast(joueurs ? 'Les joueurs de cette carte ont été changés ailleurs : vérifiez vos derniers scores.' : conflits.length ? 'Quelqu’un d’autre a corrigé la même carte : regardez les scores à confirmer.' : 'Vos changements et ceux d’un autre joueur ont été réunis.');
      setTimeout(() => this.flush(), 50);
      return { fusion: true };
    },
    watchGame(id, cb) {
      (this._subs[id] = this._subs[id] || []).push(cb);
      if (this.mode === 'cloud') {
        const c = this.cachedGame(id); if (c) cb(c);
        this.getGame(id).then(g => g && cb(g)).catch(e => toast('Lecture impossible : ' + e.message));
        const off = this.watch('parties', 'id', id, r => { if (!this.pending(id)) { const g = fromDb(r.data); this.vueServeur(g); this.cacheGame(g); cb(g); } });
        return () => { off(); this._subs[id] = (this._subs[id] || []).filter(x => x !== cb); };
      }
      this.getGame(id).then(g => g && cb(g));
      const onStorage = e => { if (e.key === 'pelland.games') this.getGame(id).then(g => g && cb(g)); };
      window.addEventListener('storage', onStorage);
      return () => { this._subs[id] = (this._subs[id] || []).filter(x => x !== cb); window.removeEventListener('storage', onStorage); };
    },
    async listQuatuors() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.quatuors) || []; }
      return ls.get('pelland.quatuors.' + this.gid, this.gid === 'pelland' ? ls.get('pelland.quatuors', []) : []);
    },
    async saveQuatuors(list) {
      if (this.mode === 'cloud') { await this.setGdata('quatuors', list); return; }
      ls.set('pelland.quatuors.' + this.gid, list);
    },
    async saveGameRequest(req) {
      if (this.mode === 'cloud') { ok(await this.sb.from('demandes').insert({ data: req })); return; }
      ls.set('pelland.demandesJeux', ls.get('pelland.demandesJeux', []).concat([req]));
    },
    // Voyages du groupe (voyages.js) : dans les données privées du groupe, comme les quatuors
    async listVoyages() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.voyages) || []; }
      return ls.get('pelland.voyages.' + this.gid, []);
    },
    async saveVoyages(list) {
      if (this.mode === 'cloud') { await this.setGdata('voyages', list); return; }
      ls.set('pelland.voyages.' + this.gid, list);
    },
    async listJeux() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.jeux) || []; }
      return ls.get('pelland.jeux.' + this.gid, []);
    },
    async saveJeux(list) {
      if (this.mode === 'cloud') { await this.setGdata('jeux', list); return; }
      ls.set('pelland.jeux.' + this.gid, list);
    },
    async deleteGame(id) {
      if (this.mode === 'cloud') { const q = ls.get('fanion.file', {}); delete q[id]; ls.set('fanion.file', q); ok(await this.sb.from('parties').delete().eq('id', id)); return; }
      const all = ls.get('pelland.games', {}); delete all[id]; ls.set('pelland.games', all);
    },
    async listComps() {
      if (this.mode === 'cloud') { try { return (ok(await this.sb.from('competitions').select('id, data, scores').eq('group_id', this.gid)) || []).map(r => ({ ...(r.data || {}), id: r.id, scores: r.scores || {} })).sort((a, b) => (b.date || '').localeCompare(a.date || '')); } catch (e) { return []; } }
      return Object.values(ls.get('pelland.comps', {})).filter(c => c.groupId === this.gid).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    },
    async saveComp(c) {
      if (this.mode === 'cloud') { const { scores, ...rest } = c; ok(await this.sb.rpc('comp_fusion', { p_id: c.id, p_group: c.groupId || this.gid, p_patch: JSON.parse(JSON.stringify(rest)) })); return; }
      const all = ls.get('pelland.comps', {}); all[c.id] = { ...(all[c.id] || {}), ...c }; ls.set('pelland.comps', all);
    },
    async setCompScore(id, tid, h, arr) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('comp_score', { p_comp: id, p_equipe: String(tid), p_trou: String(h), p_valeur: arr })); return; }
      const all = ls.get('pelland.comps', {}); const c = all[id]; if (!c) return; c.scores = c.scores || {}; c.scores[tid] = c.scores[tid] || {}; c.scores[tid][h] = arr; ls.set('pelland.comps', all);
    },
    async setCompField(id, path, value) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('comp_maj', { p_comp: id, p_chemin: path.split('.'), p_valeur: value === undefined ? null : value })); return; }
      const all = ls.get('pelland.comps', {}); const c = all[id]; if (!c) return; const ks = path.split('.'); let o = c; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = value; ls.set('pelland.comps', all);
    },
    async deleteComp(id) {
      if (this.mode === 'cloud') { ok(await this.sb.from('competitions').delete().eq('id', id)); return; }
      const all = ls.get('pelland.comps', {}); delete all[id]; ls.set('pelland.comps', all);
    },
    watchComp(id, cb) {
      if (this.mode === 'cloud') {
        const get = () => this.sb.from('competitions').select('id, data, scores').eq('id', id).maybeSingle().then(r => { if (r.data) cb({ ...(r.data.data || {}), id: r.data.id, scores: r.data.scores || {} }); });
        get();
        return this.watch('competitions', 'id', id, r => cb({ ...(r.data || {}), id: r.id, scores: r.scores || {} }));
      }
      const get = () => { const c = ls.get('pelland.comps', {})[id]; if (c) cb(c); };
      get(); const on = e => { if (e.key === 'pelland.comps') get(); }; window.addEventListener('storage', on);
      return () => window.removeEventListener('storage', on);
    },
    async listGames() {
      if (this.mode === 'cloud') {
        let list = [];
        try { list = (ok(await this.sb.from('parties').select('data').eq('group_id', this.gid).order('updated_at', { ascending: false }).limit(200)) || []).map(r => fromDb(r.data)); list.forEach(g => { if (!this.pending(g.id)) this.vueServeur(g); }); }
        catch (e) { list = Object.values(ls.get('fanion.parties', {})).filter(g => g.groupId === this.gid); }
        const q = ls.get('fanion.file', {}); Object.values(q).filter(g => g.groupId === this.gid).forEach(g => { list = list.filter(x => x.id !== g.id).concat([g]); });
        return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 200);
      }
      return Object.values(ls.get('pelland.games', {})).filter(g => (g.groupId || 'pelland') === this.gid).sort((a, b) => b.createdAt - a.createdAt);
    },
  });
  // Les parties gardent les équipes sous la forme { e1: [...], e2: [...] } (comme avant).
  function toDb(g) {
    const o = JSON.parse(JSON.stringify(g));
    if (Array.isArray(o.teams)) o.teams = { e1: o.teams[0], e2: o.teams[1] };
    return o;
  }
  function fromDb(o) {
    if (o && o.teams && !Array.isArray(o.teams)) o.teams = [o.teams.e1, o.teams.e2];
    return o;
  }
  // ==== src/commun/voix.js ====
  // =====================================================================
  const Voice = {
    SR: window.SpeechRecognition || window.webkitSpeechRecognition,
    rec: null, wake: false, listening: false, speaking: false, armedUntil: 0, onText: null, wakeLock: null,
    get supported() { return !!this.SR; },
    _make(continuous) {
      const r = new this.SR();
      r.lang = 'fr-CA'; r.continuous = continuous; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = e => {
        let fin = '', interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) fin += t; else interim += t;
        }
        if (interim) setHeard('… ' + interim);
        if (fin) this._final(fin.trim(), continuous);
      };
      r.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.setWake(false); setReply('Micro refusé. Autorise le micro pour Safari dans Réglages.'); }
      };
      r.onend = () => {
        this.listening = false; updateMic();
        if (this.wake && !this.speaking) setTimeout(() => this._startWake(), 250);
      };
      return r;
    },
    _final(text, fromWake) {
      if (!fromWake) { this.stop(); this.onText && this.onText(text, false); return; }
      const rest = L.afterWake(text);
      if (rest != null) {
        if (rest.length > 1) { this.armedUntil = 0; this.onText && this.onText(rest, true); }
        else { this.armedUntil = Date.now() + 8000; setHeard('« Pelland » entendu…'); this.say('Oui?'); }
      } else if (Date.now() < this.armedUntil) {
        this.armedUntil = 0; this.onText && this.onText(text, true);
      } else setHeard('(ignoré) ' + text);
    },
    ptt() {
      if (!this.supported) return setReply('La reconnaissance vocale n\'est pas offerte ici. Ouvre l\'app dans Safari, ou utilise le micro du clavier.');
      if (this.listening && !this.wake) { this.stop(); return; }
      const wasWake = this.wake; if (wasWake) this.setWake(false);
      speechSynthesis.cancel();
      try { this.rec = this._make(false); this.rec.start(); this.listening = true; updateMic(); setHeard('J\'écoute…'); } catch (e) { setReply('Micro occupé, réessaie.'); }
    },
    stop() { try { this.rec && this.rec.stop(); } catch (e) { } this.listening = false; updateMic(); },
    setWake(on) {
      if (on && !this.supported) { setReply('Écoute continue indisponible ici. Ouvre l\'app dans Safari.'); on = false; }
      this.wake = on; $('#wakeBtn').setAttribute('aria-pressed', on);
      if (on) { this._startWake(); this.keepAwake(true); setHeard('Écoute continue : dites « Pelland » puis la commande.'); }
      else { this.armedUntil = 0; this.stop(); this.keepAwake(false); }
    },
    _startWake() {
      if (!this.wake || this.listening || this.speaking) return;
      try { this.rec = this._make(true); this.rec.start(); this.listening = true; updateMic(); } catch (e) { /* relance au prochain onend */ }
    },
    async keepAwake(on) {
      try {
        if (on && 'wakeLock' in navigator) this.wakeLock = await navigator.wakeLock.request('screen');
        else if (!on && this.wakeLock) { await this.wakeLock.release(); this.wakeLock = null; }
      } catch (e) { /* refusé : sans gravité */ }
    },
    say(text) { return; /* voix retirée */ },
    // Parler à voix haute, seulement là où on l'a demandé (relecture du pointage vocal, demande de Francois, 5 décembre 2026).
    // L'écoute est coupée pendant que l'app parle, pour qu'elle ne s'entende pas elle-même.
    parler(text) {
      if (!('speechSynthesis' in window) || !text) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-CA';
      const v = speechSynthesis.getVoices().find(v => /fr[-_]CA/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^fr/i.test(v.lang));
      if (v) u.voice = v;
      u.rate = 1.05;
      // couper l'écoute pendant que l'app parle, pour ne pas s'entendre elle-même
      this.speaking = true; if (this.listening) this.stop();
      u.onend = u.onerror = () => { this.speaking = false; if (this.wake) setTimeout(() => this._startWake(), 200); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Voice.wake) Voice.keepAwake(true); });
  // ==== src/commun/etat.js ====
  // =====================================================================
  // État de l'interface
  // =====================================================================
  const BALL = '<span class="ydot" aria-label="coup">●</span>';
  const S = { players: [], confirmDel: null, view: 'home', game: null, unwatch: null, undo: [], courses: [], draft: null, editCourse: null };
  // Responsable : celui qui a créé ou réclamé la partie ; après une passation, le joueur désigné (ownerUid vide)
  const myIdx = g => g.players.findIndex(p => L.norm(p.name) === L.norm(ls.get('pelland.me', '') || ''));
  const isOwner = () => !!S.game && (S.game.ownerUid === Store.uid || (S.game.responsable != null && myIdx(S.game) === S.game.responsable));
  const handoffBtn = (g, owner) => owner && g.status !== 'terminée' ? `<div class="row handoff-row"><span class="note">Responsable : <b>${esc((g.players[g.responsable] || {}).name || '')}</b> ★</span><span class="row" style="gap:8px"><button class="btn ghost small" data-editmoney type="button">Modifier les montants</button><button class="btn ghost small" data-handoff type="button">Changer de responsable</button></span></div>` : '';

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
  const modeBeta = () => (Store.testeur && Store.testeur.testeur && Store.testeur.mode()) || null;
  const canOrganize = () => !['gratuit', 'payant'].includes(modeBeta()) && isOrganizer(meId()) && organisateurPaye();
  // ==== src/commun/gabarit.js ====
  // =====================================================================
  // L'app selon l'appareil (gabarit commun de L'Établi, 29 novembre 2026) :
  //  - ordinateur (≥ 1100 px) : menu latéral à la couleur de l'app, espace de travail, détail à droite (MODULE.detail) ;
  //  - iPad paysage (900–1099 px) : la liste à gauche (MODULE.liste), le détail à droite ; iPad portrait : une colonne ;
  //  - téléphone (< 700 px) : une colonne, barre d'onglets en bas (le dernier : Compte), flèche de retour et visage du guide
  //    en haut sur l'écran d'une tâche.
  // Le module fournit ses onglets (MODULE.onglets) ; le rond du compte, en haut à droite, ouvre la page du compte commun sur l'onglet de l'app (lien compte.letabli.ai/compte?app=…, 4 décembre 2026 ; avant : porte.js).
  // La mise en page est faite par styles.css ; ici, seulement les menus et les classes du <body>.
  // =====================================================================
  const ICONES = {
    accueil: '<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    parties: '<path d="M6 21V3.5M6.8 4l11 4-11 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="9" cy="20.5" rx="6" ry="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    parcours: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>',
    joueurs: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5M15 14.3c2.6-.4 5 .9 5.6 3.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    stats: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    seances: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    rotations: '<path d="M20 11a8 8 0 0 0-14.3-4.8M4 13a8 8 0 0 0 14.3 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.2 2.8v3.6h3.6M18.8 21.2v-3.6h-3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    lieux: '<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    banques: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophee: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1.5a3 3 0 0 0 3 3M17 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    regles: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8h6M9 11.5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    reglages: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    enjeux: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2.1c1.8.4 2.9 1 2.9 2.2s-1.2 2.1-2.9 2.1c-1.4 0-2.5-.6-3-1.6M12 6v1.8M12 16.2V18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    compte: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const icone = k => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONES[k] || ''}</svg>`;
  // Un onglet peut avoir visible() : caché quand elle répond non (ex. selon le rôle : organisateur ou joueur)
  const ongletVu = o => !o.visible || o.visible();
  const ongletDe = view => (MODULE.onglets || []).find(o => ongletVu(o) && (o.vues || [o.vue]).includes(view));
  let gabaritPret = false, menuActions = [], menuOuvert = '', menuSuivi = '';
  // Menu en sections (ordinateur) : [{ titre, icone, actif?, action?, items: [{ texte, actif, action }] }]
  function menuSections() {
    const el = $('#mlSections'); if (!el || !MODULE.menu) return;
    menuActions = [];
    const bouton = (x, cls) => { menuActions.push(x.action); return `<button type="button" class="${cls}${x.classe ? ' ' + x.classe : ''}${x.actif ? ' actif' : ''}" data-menu="${menuActions.length - 1}"${x.actif ? ' aria-current="page"' : ''}>${x.icone ? icone(x.icone) : ''}<span>${esc(x.texte)}</span></button>`; };
    const sections = MODULE.menu(), haut = sections.filter(s => !s.bas), bas = sections.filter(s => s.bas);
    // Accordéon : une rubrique avec des choix s'ouvre d'un clic (une seule à la fois) ; celle de l'écran en cours est ouverte
    const avecActif = haut.find(s => (s.items || []).some(x => x.actif));
    if (avecActif && menuSuivi !== S.view) { menuOuvert = avecActif.titre; }
    menuSuivi = S.view;
    const section = s => {
      const items = s.items || [];
      if (!items.length) return `<div class="ml-section">${bouton({ ...s, texte: s.titre }, 'ml-titre ml-titre-lien')}</div>`;
      const ouvert = menuOuvert === s.titre;
      return `<div class="ml-section${ouvert ? ' ouvert' : ''}"><button type="button" class="ml-titre ml-rubrique" data-menu-rubrique="${esc(s.titre)}" aria-expanded="${ouvert}">${icone(s.icone)}<span>${esc(s.titre)}</span><svg class="ml-fleche" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      ${ouvert ? items.map(x => bouton(x, 'ml-item')).join('') : ''}</div>`;
    };
    // Celles du bas (ex. Règles) restent toujours visibles en bas à gauche
    el.innerHTML = `<div class="ml-defile">${haut.map(section).join('')}</div>${bas.length ? `<div class="ml-bas">${bas.map(section).join('')}</div>` : ''}`;
  }
  function gabaritMenus() {
    if (gabaritPret) return;   // une seule fois (démarrage, puis premier rendu)
    const ong = MODULE.onglets || [];
    const lien = (o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.texte)}</span></button>`;
    // Ordinateur : le module peut donner un menu en sections (MODULE.menu, refait à chaque rendu), sinon les onglets
    $('#menuLateral').innerHTML = `<button type="button" class="ml-marque" data-menu-accueil aria-label="${esc(MARQUE.nomApp)}, accueil"><span class="ml-symbole" aria-hidden="true"><svg viewBox="${MARQUE.logoVue}" width="28" height="28">${MARQUE.logo}</svg></span><span class="ml-nom"><b>${esc(MARQUE.nomApp)}</b><i>Fait à L’Établi</i></span></button>
      ${MODULE.menu ? '<div class="ml-sections" id="mlSections"></div>' : ong.map((o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.long || o.texte)}</span></button>`).join('')}`;   // l'ampoule, le point d'interrogation et le rond du compte restent en haut à droite (barre commune, 3 décembre 2026)
    $('#ongletsBas').innerHTML = ong.map(lien).join('');   // la barre du bas garde seulement les sections de l'app
    // iPad : les onglets en texte dans l'en-tête, avant l'ampoule
    const ne = document.createElement('nav'); ne.className = 'nav-entete'; ne.setAttribute('aria-label', 'Menu');
    ne.innerHTML = ong.map((o, i) => `<button type="button" data-onglet="${i}">${esc(o.texte)}</button>`).join('');
    const mc = document.querySelector('.bar [data-aide]'); if (mc) mc.before(ne);
    $('#ongletsBas').style.setProperty('--n', ong.length);
    document.addEventListener('click', e => {
      if (!e.target.closest) return;
      if (e.target.closest('[data-menu-accueil]')) { go('home'); return; }
      const ru = e.target.closest('[data-menu-rubrique]'); if (ru) { const t = ru.dataset.menuRubrique; menuOuvert = menuOuvert === t ? '' : t; menuSections(); return; }
      const m = e.target.closest('[data-menu]'); if (m) { const f = menuActions[+m.dataset.menu]; if (f) f(); return; }
      const b = e.target.closest('[data-onglet]'); if (!b) return;
      const o = ong[+b.dataset.onglet]; if (!o) return;
      if (o.action) o.action(); else go(o.vue);
    });
    gabaritPret = true;
  }
  // « Une idée? » (ampoule) et « Questions et problèmes » (point d'interrogation) : la petite fenêtre commune aide.js
  // (identique dans toutes les apps), par-dessus la page : on reste dans l'app (barre commune, 3 décembre 2026).
  if (window.Aide) Aide.regler({ app: MARQUE.nomApp, slug: MARQUE.id, source: location.hostname.startsWith('beta.') ? location.host : 'app.' + MARQUE.domaine, marque: MARQUE.couleur, tu: true, portrait: 'samuel.webp',
    exemples: MARQUE.exemplesAide,   // un exemple tiré de l'app dans l'ampoule et le « ? » (demande de Francois, 8 décembre 2026)
    // « Résultat d’abord » : sur téléphone, « Continuer » montre d’abord l’écran d’accueil (correctif commun, 7 décembre 2026)
    installer: { ...reglagesInstaller(), raison: `Pour nous écrire, mets d’abord ${MARQUE.nomApp} sur ton écran d’accueil ; tu te connecteras en l’ouvrant.` } });   // le portrait du guide de l'app (Samuel)
  // Appelé après chaque rendu (render, src/commun/etat.js)
  function gabarit() {
    if (!gabaritPret) gabaritMenus();
    const connecte = !Store.needLogin && S.view !== 'login';
    const o = connecte ? ongletDe(S.view) : null;
    // Un onglet qui ouvre une tâche (Rotations) reste une tâche ; un onglet peut dire lui-même ses écrans de départ (racine(vue))
    const racine = !!o && (o.racine ? o.racine(S.view) : !o.action && o.vue === S.view);
    const b = document.body.classList;
    b.toggle('connecte', connecte);
    try { localStorage.setItem('etabli.gabarit', connecte ? 'connecte' : ''); } catch (e) { }   // pour le premier affichage (index.html)
    b.toggle('essai', S.view === 'login' && !Store.uid);
    b.toggle('tache', connecte && !racine);
    document.querySelectorAll('[data-onglet]').forEach(x => { const og = (MODULE.onglets || [])[+x.dataset.onglet]; x.hidden = !!og && !ongletVu(og); });
    $('#ongletsBas').style.setProperty('--n', (MODULE.onglets || []).filter(ongletVu).length);
    document.querySelectorAll('[data-onglet]').forEach(x => { const actif = connecte && o && (MODULE.onglets || [])[+x.dataset.onglet] === o; x.classList.toggle('actif', !!actif); if (actif) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    const det = connecte && MODULE.detail ? MODULE.detail(S.view) || '' : '';
    $('#detail').innerHTML = det; b.toggle('avec-detail', !!det);
    const lst = connecte && MODULE.liste ? MODULE.liste(S.view) || '' : '';
    $('#listeGauche').innerHTML = lst; b.toggle('avec-liste', !!lst);
    if (connecte) menuSections();
  }
  // Une fiche dans un cadre (ex. explication-golf.html) prend la hauteur de son contenu, sans barre de défilement
  function ajusterFiche(f) {
    try {
      const d = f.contentDocument; if (!d || !d.body) return;
      const h = () => { const cs = getComputedStyle(d.body); f.style.height = Math.ceil(d.body.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom)) + 'px'; }; h();   // la hauteur du contenu (peut aussi rapetisser)
      if (!f._obs && window.ResizeObserver) { f._obs = new ResizeObserver(h); f._obs.observe(d.body); }
    } catch (e) { }
  }
  document.addEventListener('load', e => { if (e.target.matches && e.target.matches('iframe[data-fiche-auto]')) ajusterFiche(e.target); }, true);
  // Première visite : le guide en grand, la promesse, un seul bouton orange et la carte du résultat d'exemple.
  // Sur téléphone, la promesse et le bouton passent avant le portrait (styles.css).
  function essaiHaut({ bouton, carteTitre, carteLignes }) {
    return `<section class="essai-haut">
      <img class="essai-portrait" src="samuel.webp" alt="${esc(MARQUE.personnage)}" width="320" height="320">
      <div class="essai-texte">
        <span class="essai-nom">${esc(MARQUE.personnage)}</span>
        <h1>${esc(MARQUE.promesse)}</h1>
        <a class="btn-essai" href="#essai-exemple" data-essai-voir>${esc(bouton)} <span aria-hidden="true">→</span></a>
      </div>
      <div class="carte-resultat"><span class="cr-icone" aria-hidden="true"><svg viewBox="0 0 64 64" width="40" height="40">${MARQUE.logo}</svg></span>
        <div><small>Résultat (exemple)</small><b>${esc(carteTitre)}</b>${carteLignes.map(l => `<span>${esc(l)}</span>`).join('')}</div></div>
    </section>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-essai-voir]'); if (!a) return;
    e.preventDefault(); const c = document.getElementById('essai-exemple');
    if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  // ==== src/commun/bienvenue.js ====
  // ---------------- Accueil ----------------
  // Membres invités (ni propriétaire ni organisateur) : ces tuiles sont grisées ; survol ou toucher = explication
  const LOCKED = SPORT.verrous;
  function lockTiles(html) {
    if (canOrganize()) return html;
    return html.replace(new RegExp(`<button class="tile" data-go="(${Object.keys(LOCKED).join('|')})"`, 'g'), (m, k) => `<button class="tile locked" data-locked="${k}" data-tip="${esc(LOCKED[k])} Touche pour voir un aperçu."`)
      .replace(/(data-locked="\w+" data-tip="[^"]*"[^>]*>)/g, '$1<span class="tile-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>Aperçu</span>');
  }
  // =====================================================================
  // Participants (ni propriétaire ni organisateur) : accueil à la première visite du groupe,
  // et aperçu de chaque tuile réservée à l'organisateur.
  // =====================================================================
  const firstName = n => String(n || '').trim().split(/\s+/)[0] || '';
  function organizerOf() {
    const orgId = (curGroup().organizers || [])[0] || ownerId();
    return (S.players || []).find(p => p.id === orgId) || null;
  }
  const isParticipant = () => !Store.needLogin && !!meId() && !canOrganize();
  const welcomeKey = () => 'pelland.welcome.' + Store.gid + '.' + meId();
  // Petits aperçus dessinés de chaque écran réservé (données d'exemple)
  const MOCK = SPORT.apercus;
  const LOCKED_INFO = SPORT.apercuInfos;
  function lockedSheet(k) {
    const x = LOCKED_INFO[k], org = organizerOf();
    openSheet(`<div class="lk">
        <div class="lk-head"><span class="lk-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.2" fill="none"/></svg></span>
          <div><h3>${esc(x.t)}</h3><p>Réservé à ${org ? esc(org.name) : 'l’organisateur'}</p></div></div>
        <div class="lk-shot" aria-hidden="true">${MOCK[k]()}</div>
        <p class="lk-d">${esc(x.d)}</p>
        <p class="lk-you"><b>Pour toi :</b> ${esc(x.you)}</p>
        <div class="sheet-actions"><button class="btn" data-close type="button">Compris</button></div>
        <p class="lk-own">Envie d’organiser ta propre gang ? <button class="linkbtn" data-viral type="button">${SG() ? 'Organiser mes parties, gratuit' : 'Créer mon groupe gratuit'}</button></p>
      </div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-copyuid]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copyuid); toast('Identifiant copié.'); } catch (x) { toast('Sélectionne le code pour le copier.'); } });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-locked]'); if (t) { e.preventDefault(); lockedSheet(t.dataset.locked); } });

  // Accueil du participant : une étiquette de sac à son nom, ce qu'il peut faire, ce que l'organisateur fait
  function showWelcome() {
    const me = (S.players || []).find(p => p.id === meId()) || { name: ls.get('pelland.me', '') }, org = organizerOf();
    const wrap = document.createElement('div'); wrap.id = 'welcome'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'wlTitle');
    wrap.innerHTML = `<div class="wl-in">
      <div class="wl-tag" aria-hidden="true">
        <span class="wl-strap"></span>
        <div class="wl-card">
          <span class="wl-hole"></span>
          <div class="wl-brand"><svg width="16" height="19" viewBox="${MARQUE.logoVue}">${MARQUE.logo}</svg>${APP}</div>
          <div class="wl-name">${esc(me.name)}</div>
          <div class="wl-grp">${esc(groupName())}</div>
          <div class="wl-role">Participant</div>
        </div>
      </div>
      <h1 id="wlTitle">Bienvenue dans la gang, ${esc(firstName(me.name))}.</h1>
      <p class="wl-lead">Tu fais partie de « ${esc(groupName())} » comme participant. ${org ? esc(firstName(org.name)) + ' organise' : 'L’organisateur s’occupe de tout'} ; toi, tu joues.</p>
      <div class="wl-cols">
        <section class="wl-you"><h2>Ce que tu fais</h2><ul>
${SPORT.bienvenueVous}</ul></section>
        <section class="wl-org"><h2>Ce que ${org ? esc(firstName(org.name)) : 'l’organisateur'} ${SG() ? 'organise pour toi' : 'fait pour le groupe'}</h2><ul>
          ${SPORT.bienvenueOrg}</ul>
          <p>Ces tuiles sont grisées pour toi. Touches-en une pour voir à quoi elle sert.</p></section>
      </div>
      <p class="wl-notif">🔔 En entrant, les notifications s’activent : nouvelles dates, rappels, parties et résultats. ${SG() ? 'Elles restent actives tant que l’organisateur t’invite.' : 'Elles restent actives tant que tu es membre du groupe.'}</p>
      <button class="btn wl-go" id="wlGo" type="button">${SG() ? 'Entrer' : 'Entrer dans le groupe'}</button>
      <p class="wl-own">Envie d’organiser ta propre gang ? <button class="linkbtn" id="wlOwn" type="button">${SG() ? 'Organiser mes parties, gratuit' : 'Créer mon groupe gratuit'}</button></p>
    </div>`;
    document.body.appendChild(wrap);
    const close = () => { try { ls.set(welcomeKey(), Date.now()); } catch (e) { } wrap.classList.add('out'); setTimeout(() => wrap.remove(), 250); };
    // Notifications du groupe : activées d'office en entrant (le geste du joueur permet de demander la permission au téléphone)
    wrap.querySelector('#wlGo').onclick = () => { close(); if (Push.supported() && !Push.needsInstall() && Push.perm() !== 'denied') Push.enable().then(() => toast(SG() ? 'Notifications activées.' : 'Notifications du groupe activées.')).catch(() => Push.signaler()).then(() => render()); else Push.signaler(); };
    wrap.querySelector('#wlOwn').onclick = () => { close(); setTimeout(newGroupSheet, 260); };
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    wrap.tabIndex = -1; setTimeout(() => { wrap.scrollTop = 0; wrap.focus({ preventScroll: true }); }, 50);
  }
  function maybeWelcome() { if (S.view === 'home' && isParticipant() && !ls.get(welcomeKey(), 0) && !document.getElementById('welcome')) showWelcome(); }
  // ==== src/golf/accueil.js ====
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-welcome]'); if (t) { e.preventDefault(); showWelcome(); } });
  // Accueil (demande de Francois, 3 décembre 2026) : mes prochaines parties et qui joue, les parties qui attendent ma réponse,
  // les faits saillants, les nouveautés (dont les animations). Le reste est dans le menu (Organiser, Résultats).
  // Avant : accueil « Mes parties » (demande de Francois, 1er décembre 2026) : on arrive sur ses parties, pas sur la liste
  // de toutes les fonctions (elles sont dans le menu). En cours, à préparer, dernières jouées ; un gros bouton.
  function vHome() {
    if (!Store.needLogin) {
      // Les parties et les dates offertes, rafraîchies en arrière-plan (au plus aux 20 secondes)
      if (!S.accueilCharge && (S.historyList == null || Date.now() - (S.accueilT || 0) > 20000)) {
        S.accueilCharge = true;
        Promise.all([Store.listGames(), Store.listOffres(), Store.listComps().catch(() => S.compList || []), Store.listJeux().catch(() => S.jeux || [])]).then(([l, o, cp, jx]) => { S.historyList = l; S.offres = o; S.compList = cp; S.jeux = jx; S.accueilT = Date.now(); S.accueilCharge = false; if (S.view === 'home') render();
          chargerListes(l).then(li => { S.listesAccueil = li; if (S.view === 'home') render(); }).catch(() => { }); })
          .catch(() => { S.accueilCharge = false; S.accueilT = Date.now(); if (S.historyList == null) S.historyList = []; if (S.offres == null) S.offres = []; if (S.view === 'home') render(); });
      }
    }
    const parties = S.historyList || [], enCours = parties.filter(g => g.status !== 'terminée'), jouees = parties.filter(g => g.status === 'terminée').slice(0, 3);
    const offres = (S.offres || []).filter(o => Date.now() <= o.deadline || (o.dates || []).some(d => new Date(d).getTime() > Date.now()));
    const jour = t => new Date(t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const trous = g => Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
    const partie = g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))}</span><b>${esc(court(g.course.name))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}${g.status !== 'terminée' ? ` · ${trous(g)} trou${trous(g) > 1 ? 's' : ''} joué${trous(g) > 1 ? 's' : ''}` : ''}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Dates offertes où je n'ai pas encore répondu (avant la date butoir)
    const moi = L.norm(ls.get('pelland.me', '') || '');
    // Toutes mes invitations, de tous mes organisateurs (mon nom peut être écrit autrement chez chacun)
    // Ma réponse dans une invitation
    const maRep = o => offreReps(o).find(r => L.norm(r.name || '') === L.norm(monNomDans(o.groupId))) || {};
    // Invitations sans réponse : les dates à venir où je n'ai dit ni Oui ni Non (avant la date butoir ou pendant la relance)
    const aRepondre = moi ? (S.offres || []).map(o => ({ o, dts: (o.dates || []).filter(dt => dt > Date.now() && !(maRep(o).dates || []).includes(dt) && !(maRep(o).non || []).includes(dt)) }))
      .filter(x => x.dts.length && etatOffre(x.o).phase !== 'ferme') : [];
    const repondre = ({ o, dts }) => `<button class="mp-partie mp-urgent" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">Réponds avant le ${esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }))}</span><b>${esc(titreOffre(o))}</b><small>${esc(dts.map(d => fmtDate(d, o)).join(' · '))} : réponds Oui ou Non</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Mes prochaines parties : les dates à venir où j'ai dit Oui (avec mon foursome et mon tertre quand on les connaît)
    const aJouer = moi ? (S.offres || []).flatMap(o => (maRep(o).dates || []).filter(dt => dt > Date.now() - 6 * 3600e3).map(dt => ({ o, dt }))).sort((a, b) => a.dt - b.dt) : [];
    const aJouerHtml = ({ o, dt }) => { const me = L.norm(monNomDans(o.groupId)), prep = ((o.cartes || {})[dt] || {}).prep, deCartes = prep && prep.groupes ? prep.groupes.map(g => ({ joueurs: g.players.map(p => p.name).filter(Boolean) })) : [],
        fs = ((o.foursomes || {})[dt] || deCartes).find(g => g.joueurs.some(n => L.norm(n) === me)), t = tertreDe(o, monNomDans(o.groupId)),
        oui = offreReps(o).filter(r => (r.dates || []).includes(dt) && L.norm(r.name || '') !== me).map(r => String(r.name || '').split(' ')[0]);
      return `<button class="mp-partie" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">${esc(fmtDate(dt, o))}</span><b>${esc(titreOffre(o))}</b><small>${esc([fs ? 'Avec ' + (fs.joueurs.filter(n => L.norm(n) !== me).map(n => n.split(' ')[0]).join(', ') || 'personne encore') : (oui.length ? 'Ont dit Oui : ' + oui.join(', ') : 'Personne d’autre pour l’instant'), t ? 'tertre ' + t : ''].filter(Boolean).join(' · '))}</small><span class="mp-aller" aria-hidden="true">›</span></button>`; };
    // Compétitions en cours : aujourd'hui, à venir, ou d'hier (pour finir d'entrer les scores)
    const hier = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const finComp = c => [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    const comps = (S.compList || []).filter(c => finComp(c) >= hier).sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(0, 5);
    const comp = c => `<button class="mp-partie" type="button" data-accueil-comp="${esc(c.id)}"><span class="mp-quand">${esc(c.date ? jour(new Date(c.date + 'T12:00').getTime()) : '')}</span><b>${esc(c.name)}</b><small>${esc(court((c.course || {}).name))} · ${(c.date || '') <= new Date().toISOString().slice(0, 10) ? 'classement en direct' : 'à venir'}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Quoi de neuf (30 derniers jours) : joueurs, terrains, jeux, compétitions. Date d'ajout ; sinon la meilleure trace :
    // l'identifiant d'un jeu (créé avec l'heure), l'approbation d'un terrain, la dernière mise à jour d'un joueur.
    const nJours = joursNouvelles(), depuis = Date.now() - nJours * 864e5;
    const dateJeu = j => j.createdAt || (/^j[0-9a-z]{6,}$/.test(j.id || '') ? parseInt(j.id.slice(1), 36) : 0);
    const neuf = [
      ...(S.players || []).filter(x => x.membre !== false && x.id !== meId()).map(x => ({ t: x.createdAt || x.updatedAt || 0, quoi: 'Nouveau joueur', nom: x.name, go: 'players', ic: 'joueurs' })),
      ...(S.courses || []).filter(c => !c.catalog).map(c => ({ t: c.createdAt || c.approuveLe || 0, quoi: 'Nouveau terrain', nom: c.name, terrain: c.id, ic: 'parcours' })),
      ...(S.jeux || []).map(j => ({ t: dateJeu(j), quoi: 'Nouveau jeu', nom: j.name, go: 'jeux', ic: 'parties' })),
      ...(S.compList || []).map(c => ({ t: c.createdAt || 0, quoi: 'Nouvelle compétition', nom: c.name, comp: c.id, ic: 'trophee' })),
      // Les nouveautés de l'app elle-même, dont les animations (demande de Francois, 3 décembre 2026)
      ...[['2026-12-01', 'Nouvelles animations', 'Chaque jeu expliqué en animation', 'jeux', 'parties'],
        ['2026-12-01', 'Nouvelles animations', 'Les formats de compétition en animation', 'comps', 'trophee'],
        ['2026-12-02', 'Nouveaux jeux', 'Snake, Junk et Bingo Bango Bongo (avec animation)', 'jeux', 'parties'],
        ['2026-12-03', 'Nouveau', 'Profil : ton index, ton tertre et l’argent des parties', 'profil', 'joueurs']]
        .map(([d, quoi, nom, go, ic]) => ({ t: new Date(d + 'T08:00').getTime(), quoi, nom, go, ic })),
      // Les parties terminées de la période, avec leur fait le plus marquant (oiselets, aigles, résultat)
      ...parties.filter(g => g.status === 'terminée').map(g => ({ t: g.finishedAt || g.createdAt || 0, quoi: 'Partie terminée', nom: court(g.course.name) + ' · ' + g.players.map(p => String(p.name || '').split(' ')[0]).join(', '), partie: g.id, ic: 'parties' })),
    ].filter(x => x.t > depuis && x.t <= Date.now() + 864e5 && x.nom).sort((a, b) => b.t - a.t).slice(0, 20);
    const ilya = t => { const j = Math.floor((Date.now() - t) / 864e5); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
    const nouveaute = x => `<button class="mp-neuf" type="button" ${x.partie ? `data-liste-partie="${esc(x.partie)}"` : x.comp ? `data-accueil-comp="${esc(x.comp)}"` : x.terrain ? `data-fiche-terrain="${esc(x.terrain)}"` : `data-go="${x.go}"`}><span class="mp-neuf-ic" aria-hidden="true">${icone(x.ic)}</span><span><small>${esc(x.quoi)}</small><b>${esc(x.nom)}</b><i class="mp-neuf-quand">${esc(ilya(x.t))}</i></span></button>`;   // le type sur une ligne, le titre, puis quand : les titres sont alignés (demande de Francois)
    const autres = (S.myPlayers || []).filter(x => !x.archived && !x.deleted && (x.gid || x.groupId) !== Store.gid).length;
    const charge = S.historyList == null;
    // En-tête : au téléphone, le nom de l'app ; à l'ordinateur, le titre de l'écran comme partout (barre commune de L'Établi :
    // jamais le visage du guide ni sa phrase dans la barre ; Francois, 6 décembre 2026).
    const prenom = firstName(Store.nom || ''), quat = (S.quatuors || []).length, libre = aParticipant();   // compte gratuit : invitations et parties seulement
    $('#barTitle').innerHTML = `<span class="titre-app">${esc(APP)}</span><span class="titre-salut"><b>Accueil</b></span>`;
    // Maquette du brief UI v2 (6 décembre 2026) : à gauche la prochaine action et les nouvelles, à droite ce qui attend
    // (réponses manquantes, invitations, autres sorties). Au téléphone, une seule colonne, dans l'ordre de « order » (styles.css).
    const avert = `${!Store.needLogin && Store.mode === 'cloud' && S.players && S.players.length && !meId() ? `<div class="warn">Vous êtes dans la réserve de l’organisateur : il vous ajoutera à ses joueurs quand il y aura une place.</div>` : ''}
      ${curGroup().archived ? `<div class="warn archived-band">Ces parties sont mises de côté.${meId() && meId() === ownerId() ? ' <button class="linkbtn" data-go="compte" type="button">Les rétablir dans Mon compte</button>' : ''}</div>` : ''}`;
    const sorties = enCours.length || aJouer.length || comps.length ? `<section class="card acc-carte acc-sorties"><h2>Autres sorties</h2><div class="mp-liste">${enCours.map(partie).join('')}${aJouer.map(aJouerHtml).join('')}${comps.map(comp).join('')}</div></section>`
      : `<section class="card acc-carte acc-sorties"><h2>Autres sorties</h2><p class="note mp-vide">Aucune partie de prévue.</p></section>`;
    const attente = aRepondre.length ? `<section class="card acc-carte acc-repondre"><h2>Les parties qui attendent ta réponse</h2><div class="mp-liste">${aRepondre.map(repondre).join('')}</div></section>` : '';
    const faits = !libre ? '' : (() => { const fs = jouees.map(g => ({ g, l: faitsSaillants(g) })).filter(x => x.l.length); return fs.length ? `<section class="mp-bloc acc-faits"><h2>Faits saillants</h2><div class="mp-faits">${fs.map(({ g, l }) => `<button class="mp-fait" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))} · ${esc(court(g.course.name))}</span><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></button>`).join('')}</div></section>` : ''; })();
    const nouvelles = !libre ? '' : `<section class="card acc-carte acc-nouvelles"><div class="mp-nouvelles-tete"><h2>Nouvelles des ${nJours} dernier${nJours > 1 ? 's' : ''} jour${nJours > 1 ? 's' : ''}</h2>
        <label class="mp-jours">Nombre de jours <input id="joursNouvelles" type="number" inputmode="numeric" min="1" max="90" value="${nJours}"></label></div>
        ${neuf.length ? `<div class="mp-neufs">${neuf.map(nouveaute).join('')}</div>` : '<p class="note mp-vide">Rien de neuf pendant cette période.</p>'}</section>`;
    const enjeux = libre ? listesAccueil() : '';
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête et bande à mon nom, puis les colonnes de l'accueil
    // L'en-tête « Bonjour … » et « Créer une ronde » sont retirés (Francois, 7 décembre 2026) : on garde la bande à mon nom
    const tete = Store.needLogin ? '' : mrMoi('Mon golf', [[aRepondre.reduce((t, x) => t + x.dts.length, 0), 'à répondre', aRepondre.length > 0], [aJouer.length, `partie${aJouer.length > 1 ? 's' : ''} à venir`], [enCours.length, 'en cours']], '');
    return `${tete}${avert}<div class="acc-grille">
      <div class="acc-col acc-gauche">${Store.needLogin || charge ? '' : (() => { const d = derniereCarte(parties), act = prochaineAction({ enCours, jouees, aRepondre, aJouer });
        return d.recente && !enCours.length ? d.html + act : act + d.html; })()}${nouvelles}${faits}</div>
      <div class="acc-col acc-droite">${Store.needLogin || charge ? '' : reponsesManquantes()}${attente}${sorties}${carteEnvie()}${enjeux ? `<div class="acc-enjeux">${enjeux}</div>` : ''}</div>
    </div>
      ${retourCarte()}
      ${Store.mode === 'local' && Store.error ? `<div class="warn"><b>Pourquoi le mode local :</b> ${esc(Store.error)}</div>` : ''}`;
  }
  // « Ta dernière partie » (demande de Francois, 8 décembre 2026) : le 19e trou de ma plus récente partie terminée, sur l'Accueil
  // pendant 7 jours : le gagnant, l'argent, le mot de Samuel, Partager et Proposer la revanche. En tête le jour même.
  function derniereCarte(parties) {
    const t = g => g.finishedAt || g.createdAt || 0;
    const g = parties.filter(x => x.status === 'terminée' && x.course && Date.now() - t(x) < 7 * 864e5).sort((a, b) => t(b) - t(a))[0];
    return g ? { html: resumePartie(g, true), recente: Date.now() - t(g) < 18 * 3600e3 } : { html: '', recente: false };
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const trouve = id => (S.historyList || []).find(x => x.id === id);
    const p = e.target.closest('[data-acc-partager]'); if (p) { const g = trouve(p.dataset.accPartager); if (g) partagerResume(g); return; }
    const r = e.target.closest('[data-acc-revanche]'); if (r) { const g = trouve(r.dataset.accRevanche); if (g) { go('setup', { draft: revancheDraft(g) }); toast('La revanche : mêmes joueurs, même jeu. Vérifiez, puis créez la carte.'); } }
  });
  // Réponses manquantes (maquette du brief UI v2) : pour l'organisateur, les invités de sa prochaine ronde qui n'ont pas
  // encore répondu, avec « Relancer » : un texto préparé avec le lien de l'invitation, que l'organisateur envoie lui-même.
  function reponsesManquantes() {
    if (!canOrganize()) return '';
    const r = mesRondes().find(x => monCoin(x.o) && !(x.o.cartes || {})[x.dt] && x.dt > Date.now()); if (!r) return '';
    const { o, dt } = r, reps = offreReps(o), base = o.invites || (S.players || []).map(p => p.name);
    const sansRep = base.filter(n => { const x = reps.find(y => L.norm(y.name || '') === L.norm(n)); return !x || (!(x.dates || []).includes(dt) && x.non && !(x.non || []).includes(dt)); });
    const tel = n => ((S.players || []).find(p => L.norm(p.name || '') === L.norm(n)) || {}).phone;
    return `<section class="card acc-carte acc-manquantes"><h2>Réponses manquantes</h2><p class="note">${esc(fmtDate(dt, o))} · ${esc(String(o.course || '').replace(/^Club de golf /i, ''))}</p>
      ${sansRep.length ? `<ul class="acc-noms">${sansRep.map(n => `<li><span class="acc-av" aria-hidden="true">${esc(initiales(n))}</span><b>${esc(n)}</b>${tel(n) ? `<button class="linkbtn" type="button" data-accueil-relancer="${esc(o.id + '|' + n)}">Relancer</button>` : '<small>Pas de cellulaire</small>'}</li>`).join('')}</ul>`
        : '<p class="note">Tout le monde a répondu.</p>'}</section>`;
  }
  const initiales = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-accueil-relancer]'); if (!b) return;
    const i = b.dataset.accueilRelancer.indexOf('|'), o = (S.offres || []).find(x => x.id === b.dataset.accueilRelancer.slice(0, i)), n = b.dataset.accueilRelancer.slice(i + 1);
    const p = (S.players || []).find(x => L.norm(x.name || '') === L.norm(n)); if (!o || !p || !p.phone) return;
    openSmsApp([String(p.phone).replace(/\D/g, '')], `Salut ${n.split(' ')[0]}! Peux-tu me dire si tu joues avec nous (${String(o.course || '').replace(/^Club de golf /i, '')}) ? Réponds ici : ${lienOffre(o)}`);
  });
  // Nouvelles des N derniers jours (brief UI v2, décision de Francois, 6 décembre 2026) : N est gardé sur l'appareil
  const joursNouvelles = () => Math.max(1, Math.min(90, Math.round(+ls.get('fanion.joursNouvelles', 7)) || 7));
  document.addEventListener('change', e => { if (e.target && e.target.id === 'joursNouvelles') { ls.set('fanion.joursNouvelles', Math.max(1, Math.min(90, Math.round(+e.target.value) || 7))); render(); } });

  // La prochaine action (brief UI v2, 6 décembre 2026) : une seule chose à faire, avec un seul bouton principal.
  // Dans l'ordre : reprendre la partie en cours, régler le 19e d'une partie finie aujourd'hui, répondre à une invitation,
  // puis (organisateur) préparer la prochaine ronde, ou (joueur) voir sa prochaine ronde.
  function prochaineAction({ enCours, jouees, aRepondre, aJouer }) {
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const carte = (petit, titre, texte, bouton, attr, etat, second) => `<section class="card mp-action"><div class="mp-action-h"><small>${esc(petit)}</small>${etat ? `<span class="org-prep">${esc(etat)}</span>` : ''}</div>
      <h2>${esc(titre)}</h2>${texte ? `<p class="note">${esc(texte)}</p>` : ''}${bouton || second ? `<div class="mp-action-btns">${bouton ? `<button class="btn" type="button" ${attr}>${esc(bouton)}</button>` : ''}${second || ''}</div>` : ''}</section>`;
    const g = enCours[0];
    if (g) { const n = Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).map(Number), h = n.length ? Math.max(...n) + 1 : (g.firstHole || 1);
      return carte('Partie en cours · ' + court(g.course.name), 'Reprendre la partie', g.players.map(p => p.name.split(' ')[0]).join(', '), h <= 18 ? `Reprendre au trou ${h}` : 'Ouvrir la carte', `data-liste-partie="${esc(g.id)}"`, 'Partie en cours'); }
    // La partie finie : c'est la carte « Ta dernière partie » (derniereCarte) qui la montre, en tête si elle est d'aujourd'hui
    const r0 = aRepondre[0];
    if (r0) return carte('Invitation · ' + titreOffre(r0.o), 'Répondre à l’invitation', `${r0.dts.map(d => fmtDate(d, r0.o)).join(' · ')} : réponds avant le ${new Date(r0.o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}.`, 'Répondre', `data-accueil-offre="${esc(r0.o.id)}"`, 'En attente de ta réponse');
    const ronde = canOrganize() ? mesRondes().find(r => monCoin(r.o)) : null;
    if (ronde) { const { o, dt } = ronde, cle = esc(o.id + '|' + dt), n = inscrits(o, dt).length, fs = (o.foursomes || {})[dt], et = etatRonde(o, dt), ouvert = etatOffre(o).ouvert;
      const aller = (tab, mot) => [mot, `data-accueil-ronde="${cle}|${tab}"`];
      const [bouton, attr] = (o.cartes || {})[dt] ? aller('pointage', 'Ouvrir les cartes')
        : fs && dt - Date.now() < 36 * 3600e3 ? aller('pointage', 'Démarrer la ronde')
        : fs ? aller('quatuors', 'Voir les foursomes')
        : !ouvert && n >= 2 ? aller('quatuors', 'Former les foursomes')
        : aller('invites', 'Voir les réponses');
      const titre = (o.cartes || {})[dt] ? 'La ronde est démarrée' : fs ? (dt - Date.now() < 36 * 3600e3 ? 'Démarrer la ronde' : 'Les foursomes sont formés') : !ouvert && n >= 2 ? 'Former les foursomes' : 'Les réponses arrivent';
      const texte = `${n} inscrit${n > 1 ? 's' : ''}${placesDe(o) ? ' sur ' + placesDe(o) : ''}. ${ouvert ? 'Date butoir : ' + fmtHeure(o.deadline) + '.' : 'Les inscriptions sont fermées.'}`;
      return carte(`${fmtDate(dt, o)} · ${court(o.course)}`, titre, texte, bouton, attr, et.t, `<button class="btn ghost" type="button" data-accueil-ronde="${cle}|invites">Ouvrir la ronde</button>`); }
    const a0 = aJouer[0];
    if (a0) return carte(`${fmtDate(a0.dt, a0.o)} · ${court(a0.o.course)}`, 'Vous êtes inscrit', 'Votre foursome et votre tertre sont dans la ronde.', 'Voir ma ronde', `data-accueil-offre="${esc(a0.o.id)}"`, '');
    return carte('Aucune ronde à venir', canOrganize() ? 'Préparer la prochaine ronde' : 'Pas de ronde pour l’instant', canOrganize() ? 'Dans Ronde, touchez « Créer une ronde » : un terrain, des dates, et vos joueurs répondent.' : 'L’organisateur envoie les invitations : vous les verrez ici.', canOrganize() ? 'Aller à Ronde' : '', 'data-go="quatuors"', '');
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-accueil-ronde]'); if (!b) return; const [id, dt, tab] = b.dataset.accueilRonde.split('|'); go('quatuors', { rondeSel: id + '|' + dt, rondeTab: tab, orgDraft: null }); });

  // « Profil » en haut, à côté du rond du compte (demande de Francois, 5 décembre 2026) : remplace la carte « Mon profil » du bas
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#profilBtn, [data-go-profil]')) go('profil'); });
  document.addEventListener('click', e => { if (!e.target.closest) return; const o = e.target.closest('[data-accueil-offre]'); if (o) { go('offre', { offreId: o.dataset.accueilOffre }); return; } const c = e.target.closest('[data-accueil-comp]'); if (c) openComp(c.dataset.accueilComp); });

  // Faits saillants d'une partie terminée (demande de Francois, 4 décembre 2026) : le résultat, le meilleur score,
  // les aigles et les oiselets, le plus gros gain. Calculé ici à partir de la carte (logic.js), rien n'est enregistré.
  function faitsSaillants(g) {
    const out = [], n = (g.players || []).length, prenom = i => esc(String(g.players[i].name || '').split(' ')[0]);
    if (!n) return out;
    const sansJeu = g.custom && g.custom.id === 'sansjeu';
    try {
      // Le résultat
      if (!sansJeu) {
        if (isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`<b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b> gagne ${esc(fmt$(mx))} (${esc(gameName(g))})`); }
        else { const t = L.teamPoints(g).tot; if (t[0] !== t[1]) { const k = t[0] > t[1] ? 0 : 1; out.push(`Les <b>${esc(L.TEAMS[k])}</b> gagnent par ${Math.abs(t[0] - t[1])} point${Math.abs(t[0] - t[1]) > 1 ? 's' : ''}`); } else if (t[0]) out.push('Égalité entre les deux équipes'); }
      }
      // Le meilleur score (au net, par rapport à la normale), parmi ceux qui ont joué le plus de trous
      const tt = g.players.map((p, i) => ({ i, ...L.totals(g, i) })), mxj = Math.max(...tt.map(x => x.played));
      if (mxj > 0) { const b = tt.filter(x => x.played === mxj).sort((a, c) => (a.net - a.par) - (c.net - c.par))[0], ecart = b.net - b.par;
        out.push(`Meilleur score : <b>${prenom(b.i)}</b>, ${b.gross} (${ecart === 0 ? 'la normale' : (ecart > 0 ? '+' : '−') + Math.abs(ecart)} au net)`); }
      // Aigles et oiselets (au brut)
      const [h0, h1] = L.holeRange(g), ois = Array(n).fill(0), aigles = [];
      for (let h = h0; h <= h1; h++) g.players.forEach((p, i) => { const s = L.getScore(g, h, i); if (s == null) return; const d = s - L.holeInfo(g, h, i).par; if (d <= -2) aigles.push(`${prenom(i)} au ${h}`); else if (d === -1) ois[i]++; });
      if (aigles.length) out.push(`${aigles.length > 1 ? 'Aigles' : 'Aigle'} : <b>${aigles.join(', ')}</b>`);
      const oi = ois.map((k, i) => [k, i]).filter(([k]) => k > 0).sort((a, c) => c[0] - a[0]);
      if (oi.length) out.push(`Oiselets : ${oi.slice(0, 3).map(([k, i]) => `<b>${prenom(i)}</b> ${k}`).join(', ')}`);
      // Le plus gros gain (jeu d'équipe ; pour les autres jeux, c'est déjà le résultat)
      if (!sansJeu && !isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`Plus gros gain : <b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b>, ${esc(fmt$(mx))}`); }
    } catch (e) { }
    return out.slice(0, 4);
  }
  // ==== src/commun/forfait.js ====
  // ---------------- Propriétaire et forfait du groupe ----------------
  // Forfait gardé dans players/_groupe_<g> : plan = 'groupe' (16 joueurs, payé) et paidUntil (ms). Sans forfait : Gratuit, 4 joueurs.
  function planOf(gr) {
    gr = gr || curGroup();
    // Limite donnée par Fanion (groupe de test, entente spéciale) : l'emporte sur le forfait
    if (Number(gr.maxJoueurs) > 0) { const b = gr.plan === 'groupe' && (!gr.paidUntil || gr.paidUntil > Date.now()); return { name: b ? 'Groupe' : 'Test', max: Number(gr.maxJoueurs), until: b ? gr.paidUntil || null : null, paid: true }; }
    const f = forfaits().find(x => x.plan === gr.plan);
    if (f && (!gr.paidUntil || gr.paidUntil > Date.now())) return { name: f.nom, max: f.max, until: gr.paidUntil || null, paid: true, plan: f.plan };
    // Période d'ouverture (SPORT.ouvert, 10 décembre 2026) : tout est gratuit ; « ouvert » le distingue d'un vrai forfait payé
    if (SPORT.ouvert) return { name: 'Gratuit', max: SPORT.ouvert.max, until: null, paid: true, ouvert: true };
    return { name: 'Gratuit', max: 4, until: null, paid: false, expired: !!f };
  }
  // Forfaits payants du sport (L'Échange : le forfait Groupe de 16 joueurs)
  function forfaits() { return SPORT.forfaits || [{ plan: 'groupe', nom: 'Groupe', max: 16, prix: 49 }]; }
  // Le forfait suivant (plus de joueurs), ou rien si on a déjà le plus grand
  function forfaitSuivant(pl) { pl = pl || planOf(); return forfaits().find(x => x.max > pl.max) || null; }
  // ---------------- Qui a accès à quoi (Le Fanion, décision de Francois, 6 décembre 2026) ----------------
  // Seulement si le sport a ses prix (SPORT.offre) ; L'Échange garde tout ouvert. Dans la base, seul Fanion change le
  // forfait d'un groupe (plan, paid_until) : la console, ou plus tard le paiement Stripe.
  // - Organisateur : son coin a un forfait actif (planOf().paid).
  // - Participant : joueur actif (membre) chez au moins un organisateur qui a son forfait. (Le Participant payé seul viendra avec Stripe.)
  // - Gratuit : répondre aux invitations et jouer ses parties (SPORT.vuesGratuites), rien d'autre.
  // Testeur bêta : le mode choisi (gratuit, payant, organisateur) l'emporte. Sans compte (essai, mode local) : tout est ouvert,
  // sauf si l'appareil a « fanion.essaiAcces » (pour essayer le blocage hors ligne).
  const accesVerifie = () => !!SPORT.offre && (Store.mode === 'cloud' ? !S.sansCompte && !Store.needLogin : !!ls.get('fanion.essaiAcces', 0));
  const planPaye = r => planOf({ plan: r.plan, paidUntil: r.paid_until, maxJoueurs: r.max_joueurs }).paid;
  function organisateurPaye() {
    if (SPORT.ouvert || !accesVerifie()) return true;
    const m = modeBeta(); if (m) return m === 'organisateur';
    return planOf().paid;
  }
  function aParticipant() {
    if (SPORT.ouvert || !accesVerifie()) return true;
    const m = modeBeta(); if (m) return m !== 'gratuit';
    if (Store.mode !== 'cloud') return planOf().paid && meId() && ((S.players || []).find(p => p.id === meId()) || {}).membre !== false;
    return (Store._mesGroupes || []).some(r => !r.deleted && (r.joueur || {}).membre !== false && planPaye(r));
  }
  // L'écran demandé est-il fermé ? '' s'il est ouvert, sinon le forfait qu'il faut
  function vueFermee(view) {
    const libres = SPORT.vuesGratuites; if (!libres || libres.includes(view) || view === 'vitrineOrg' || view === 'vitrinePlus' || view === 'forfaits' || aParticipant()) return '';
    return 'participant';
  }
  // Le forfait de chaque joueur dans Mes joueurs (demande de Francois, 7 décembre 2026) : organisateur, payant ou gratuit.
  // Organisateur : le propriétaire du coin, ou un joueur qui a son propre forfait Organisateur (p.forfait). Payant : son propre
  // forfait Participant, ou joueur actif chez un organisateur qui a son forfait (inclus). Gratuit : le reste. Sans compte : rien (nom en rouge).
  function forfaitJoueur(p) {
    if (SPORT.ouvert || !SPORT.offre || !p || !hasAccepted(p)) return '';
    if (p.id === meId() && modeBeta()) return modeBeta();
    if (p.id === ownerId() || p.forfait === 'organisateur') return 'organisateur';
    if (p.forfait === 'participant' || (p.membre !== false && planOf().paid)) return 'payant';
    return 'gratuit';
  }
  // Les noms des forfaits viennent du sport (Le Fanion : Joueur, Joueur Plus, Capitaine, Francois, 8 décembre 2026)
  function NF(k) { return ((SPORT.offre || {}).noms || {})[k] || { gratuit: 'Gratuit', participant: 'Participant', organisateur: 'Organisateur' }[k]; }
  function forfaitPastille(p) {
    const f = forfaitJoueur(p); if (!f) return '';
    const inclus = f === 'payant' && p.forfait !== 'participant' && p.id !== meId();
    // Un seul organisateur par groupe (Francois, 7 décembre 2026) : un joueur qui a son propre forfait Organisateur
    // l'a pour son groupe à lui. Ici, c'est un joueur : on le dit clairement, avec une autre pastille.
    if (f === 'organisateur' && p.id !== ownerId() && !(p.id === meId() && modeBeta())) return ` <span class="pl-st fp-autre" title="${esc(`Il a son propre forfait ${NF('organisateur')}, pour son groupe à lui. Ici, dans ton groupe, c’est un joueur.`)}">${NF('organisateur')} d’un autre groupe</span>`;
    const t = { organisateur: [NF('organisateur'), 'Forfait ' + NF('organisateur')], payant: [NF('participant'), inclus ? `Forfait ${NF('participant')}, inclus par ton forfait ${NF('organisateur')}` : 'Forfait ' + NF('participant')], gratuit: [NF('gratuit'), 'Compte gratuit : il répond aux invitations et joue ses parties'] }[f];
    // Forfait Participant offert par l'organisateur : « Inclus par vous » plutôt que « Payant » (demande de Francois, 7 décembre 2026)
    if (inclus) return ` <span class="pl-st fp-${f}" title="${esc(t[1])}">${meId() === ownerId() ? 'Inclus par toi' : 'Inclus par l’organisateur'}</span>`;
    return ` <span class="pl-st fp-${f}" title="${esc(t[1])}">${t[0]}</span>`;
  }
  // Compte gratuit qui reçoit une communication (invitation, rappel, relance) : on l'invite à prendre le forfait Participant
  // (demande de Francois, 7 décembre 2026). Montré sur l'écran où mène chaque texto et notification (l'invitation).
  function incitationPayant() {
    if (!SPORT.offre || S.sansCompte || aParticipant()) return '';
    const o = SPORT.offre, prix = (o.lignes.find(x => x.nom === NF('participant')) || {}).prix || '';
    return `<section class="card incite-payant"><h2>Passe au forfait ${NF('participant')}</h2>
      <p class="note">Ton compte est gratuit : tu réponds aux invitations et tu joues. Avec le forfait ${NF('participant')}${prix ? ' (' + esc(prix) + ', plus taxes)' : ''}, tu as aussi ton profil, tes résultats et tes gains, les enjeux, Samuel et Apprendre.</p>
      <div class="row"><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('participant'))}">Prendre le forfait ${NF('participant')}</a></div>
      <p class="note" style="font-size:13px">Si ton organisateur a le forfait ${NF('organisateur')}, tu l’as sans payer. Annulable en tout temps.</p></section>`;
  }
  // Ce qu'on montre à la place d'un écran fermé (et sur l'accueil d'un compte gratuit)
  function verrouHtml(court) {
    const o = SPORT.offre, org = ownsAGroup(), ligne = k => o.lignes.find(x => x.nom === k) || {};
    const mail = `<a class="btn${court ? ' ghost small' : ''}" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent(org ? 'Forfait ' + NF('organisateur') : 'Forfait ' + NF('participant'))}">Nous écrire</a>`;
    const texte = org
      ? `Ton forfait ${NF('organisateur')} n’est pas encore actif. Il donne les rondes, les invitations, les quatuors, les paris et ton Groupe, et tes joueurs actifs ont tout le reste sans payer : ${ligne(NF('organisateur')).prix}, plus taxes.`
      : `Ton compte gratuit sert à répondre aux invitations et à jouer tes parties. Le profil, les résultats et l’argent, les paris, Samuel et Apprendre viennent avec le forfait ${NF('participant')}, ${ligne(NF('participant')).prix}, plus taxes. Si ton organisateur a le forfait ${NF('organisateur')}, tu l’as sans payer.`;
    return `<section class="card verrou"><h2>${org ? 'Organiser avec ' + esc(MARQUE.nom) : `Avec le forfait ${NF('participant')}`}</h2><p class="note">${esc(texte)}</p>
      <p class="note">${esc(o.note.replace(/^Plus taxes\. /, ''))}</p><div class="row">${mail}${court ? '' : '<button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button>'}</div></section>`;
  }
  // ---------------- Vitrine des forfaits (demande de Francois, 7 décembre 2026) ----------------
  // Compte gratuit : à la place d'un écran fermé, l'aperçu de cet écran et tout ce que le forfait Participant donnerait.
  // Participant : « Organiser » montre ce que l'organisateur peut faire (vitrineOrg), avec les aperçus dessinés.
  const CADENAS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';
  const prixForfait = nom => (((SPORT.offre || {}).lignes || []).find(x => x.nom === nom) || {}).prix || '';
  function vitrineParticipant(view, court) {
    const V = (SPORT.vitrine || {}).participant; if (!V) return verrouHtml(court);
    const ici = V.find(x => (x.vues || []).includes(view)), prix = prixForfait(NF('participant'));
    const mail = `<a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('participant'))}">Prendre le forfait ${NF('participant')}</a>`;
    const carte = x => `<button type="button" class="vt-carte${ici && x === ici ? ' ici' : ''}" ${x.vues.length ? `data-go="${x.vues[0]}"` : 'data-vt-samuel'}>
        <span class="vt-tete"><b>${esc(x.t)}</b><span class="vt-cadenas">${CADENAS}${NF('participant')}</span></span><small>${esc(x.d)}</small>${court ? '' : `<span class="vt-shot" aria-hidden="true">${x.mk()}</span>`}</button>`;
    return `<section class="card vitrine"><h2>${ici ? esc(ici.t) + ` vient avec le forfait ${NF('participant')}` : view === 'vitrinePlus' ? `Ce que le forfait ${NF('participant')} ajoute` : `Avec le forfait ${NF('participant')}, tu aurais aussi`}</h2>
      <p class="note">Ton compte est gratuit : tu réponds aux invitations et tu joues tes parties. Voici tout ce que le forfait ${NF('participant')} ajoute${prix ? ` (${esc(prix)}, plus taxes)` : ''}.</p>
      ${court ? '' : boutonDemo('participant')}
      ${ici && !court ? `<div class="vt-focus"><div class="vt-shot" aria-hidden="true">${ici.mk()}</div><p>${esc(ici.d)}</p></div>` : ''}
      <div class="vt-grille">${V.filter(x => !(ici && x === ici && !court)).map(carte).join('')}</div>
      <div class="row">${mail}${court ? '' : '<button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button>'}</div>
      <p class="note vt-note">Si ton organisateur a le forfait ${NF('organisateur')}, tu as le ${NF('participant')} sans payer. ${esc((SPORT.offre.note || '').replace(/^Plus taxes\. /, ''))}</p></section>`;
  }
  // Choisi au menu « Capitaine » : la carte de cette fonction est mise en évidence et amenée à l'écran
  function vVitrineOrg() {
    if (S.vtCle) setTimeout(() => { const c = document.querySelector(`.vt-org [data-vt-cle="${S.vtCle}"]`); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    const V = (SPORT.vitrine || {}).organisateur || [], prix = prixForfait(NF('organisateur')), org = typeof organizerOf === 'function' ? organizerOf() : null;
    $('#barTitle').textContent = NF('organisateur');
    return `<section class="card vitrine"><h2>Ce que le forfait ${esc(NF('organisateur'))} ajoute</h2>
      <p class="note">${org && org.id !== meId() ? `Ici, c’est ${esc(org.name)} qui organise. ` : ''}Avec le forfait ${NF('organisateur')}${prix ? ` (${esc(prix)}, plus taxes)` : ''}, tu organises tes propres parties, et tes joueurs actifs ont le ${NF('participant')} sans payer.</p>
      ${boutonDemo('organisateur')}
      <div class="vt-grille vt-org">${V.map(x => `<div class="vt-carte${S.vtCle === x.cle ? ' ici' : ''}" data-vt-cle="${esc(x.cle)}"><span class="vt-tete"><b>${esc(x.t)}</b><span class="vt-cadenas">${CADENAS}${NF('organisateur')}</span></span><small>${esc(x.d)}</small>
        ${SPORT.apercus && SPORT.apercus[x.cle] ? `<span class="vt-shot" aria-hidden="true">${SPORT.apercus[x.cle]()}</span>` : ''}</div>`).join('')}</div>
      <div class="row"><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('organisateur'))}">Prendre le forfait ${NF('organisateur')}</a><button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button></div>
      <p class="note vt-note">${esc((SPORT.offre.note || '').replace(/^Plus taxes\. /, ''))}</p></section>`;
  }
  // ---------------- La démo d'une minute (demande de Francois, 8 décembre 2026) ----------------
  // Sur la page de chaque forfait, « Voir la démo » : chaque fonction du forfait défile en grand (son aperçu dessiné, son
  // titre, sa phrase), environ 7 secondes chacune, puis le prix et « Prendre le forfait ». Toucher l'image met en pause ;
  // ‹ › pour reculer ou avancer ; Échap ou ✕ pour fermer. Rien n'est enregistré ni envoyé.
  function boutonDemo(k) { return `<button class="btn vt-demo-btn" type="button" data-vt-demo="${k}"><span aria-hidden="true">▶</span> Voir la démo (1 minute)</button>`; }
  function diapos(k) {
    const vit = SPORT.vitrine || {}, prix = prixForfait(NF(k));
    const V = k === 'organisateur' ? (vit.organisateur || []).map(x => ({ t: x.t, d: x.d, shot: SPORT.apercus && SPORT.apercus[x.cle] ? SPORT.apercus[x.cle]() : '' }))
      : (vit.participant || []).map(x => ({ t: x.t, d: x.d, shot: x.mk ? x.mk() : '' }));
    const intro = k === 'organisateur' ? `Tu organises tes parties de A à Z. Tes joueurs actifs ont le ${NF('participant')} sans payer.` : 'Tu réponds et tu joues déjà. Voici tout ce que tu aurais de plus.';
    return [{ intro: true, t: `${NF(k)} en une minute`, d: intro }, ...V, { fin: true, t: `Le forfait ${NF(k)}`, d: prix ? `${prix}, plus taxes. Au mois, annulable en tout temps.` : '' }];
  }
  function ouvrirDemo(k) {
    fermerDemo();
    const D = diapos(k), duree = Math.round(Math.min(8000, Math.max(5000, 56000 / Math.max(1, D.length - 2))));
    const el = document.createElement('div'); el.className = 'vt-demo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Démo du forfait ${NF(k)}`);
    el.innerHTML = `<div class="vd-barres">${D.map(() => '<span><i></i></span>').join('')}</div>
      <button class="vd-fermer" type="button" aria-label="Fermer la démo">✕</button>
      <div class="vd-scene"></div>
      <div class="vd-nav"><button class="vd-prec" type="button" aria-label="Précédent">‹</button><button class="vd-pause" type="button">Pause</button><button class="vd-suiv" type="button" aria-label="Suivant">›</button></div>`;
    document.body.appendChild(el); document.body.classList.add('vd-ouverte');
    let i = 0, t = null, enPause = false, reste = duree, debut = 0;
    const scene = el.querySelector('.vd-scene'), barres = [...el.querySelectorAll('.vd-barres i')];
    const montrer = () => {
      const x = D[i];
      scene.innerHTML = x.intro ? `<div class="vd-diapo vd-intro"><span class="vt-cadenas">${CADENAS}${esc(NF(k))}</span><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p></div>`
        : x.fin ? `<div class="vd-diapo vd-fin"><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Prendre le forfait ${esc(NF(k))}</a><button class="btn ghost" type="button" data-vd-revoir>Revoir la démo</button></div>`
        : `<div class="vd-diapo"><small>${i} / ${D.length - 2}</small><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p>${x.shot ? `<div class="vd-shot" aria-hidden="true">${x.shot}</div>` : ''}</div>`;
      barres.forEach((b, j) => { b.style.animation = 'none'; b.style.width = j < i ? '100%' : '0'; });
      const b = barres[i]; void b.offsetWidth; b.style.width = ''; b.style.animation = `vdBarre ${duree}ms linear forwards`;
      enPause = false; const bp = el.querySelector('.vd-pause'); bp.textContent = 'Pause'; bp.hidden = i >= D.length - 1; reste = duree; planifier();
      const r = scene.querySelector('[data-vd-revoir]'); if (r) r.onclick = () => { i = 0; montrer(); };
    };
    const planifier = () => { clearTimeout(t); debut = Date.now(); if (i < D.length - 1) t = setTimeout(() => { i++; montrer(); }, reste); else { barres[i].style.animation = 'none'; barres[i].style.width = '100%'; } };
    const pause = () => { if (i >= D.length - 1) return; enPause = !enPause; const b = barres[i];
      if (enPause) { clearTimeout(t); reste -= Date.now() - debut; b.style.animationPlayState = 'paused'; } else { b.style.animationPlayState = 'running'; planifier(); }
      el.querySelector('.vd-pause').textContent = enPause ? 'Reprendre' : 'Pause'; };
    el.querySelector('.vd-fermer').onclick = fermerDemo;
    el.querySelector('.vd-prec').onclick = () => { i = Math.max(0, i - 1); montrer(); };
    el.querySelector('.vd-suiv').onclick = () => { i = Math.min(D.length - 1, i + 1); montrer(); };
    el.querySelector('.vd-pause').onclick = pause;
    scene.onclick = e => { if (!e.target.closest('a, button')) pause(); };
    el._touche = e => { if (e.key === 'Escape') fermerDemo(); else if (e.key === 'ArrowRight') el.querySelector('.vd-suiv').click(); else if (e.key === 'ArrowLeft') el.querySelector('.vd-prec').click(); else if (e.key === ' ') { e.preventDefault(); pause(); } };
    document.addEventListener('keydown', el._touche);
    el._arret = () => clearTimeout(t);
    montrer();
  }
  function fermerDemo() { const el = document.querySelector('.vt-demo'); if (!el) return; el._arret && el._arret(); document.removeEventListener('keydown', el._touche); el.remove(); document.body.classList.remove('vd-ouverte'); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-demo]'); if (b) { e.preventDefault(); ouvrirDemo(b.dataset.vtDemo); } });
  // Au menu (Francois, 8 décembre 2026) : « Joueur Plus » pour le compte gratuit, « Capitaine » pour qui n'organise pas ;
  // chacun montre ce que le forfait ajoute.
  const voirVitrinePlus = () => !!(SPORT.vitrine && SPORT.offre) && !Store.needLogin && !S.sansCompte && !aParticipant();
  // Forfaits au menu (Francois, 8 décembre 2026) : une seule page, « Ce que vous manquez », qui résume toutes les fonctions
  // des forfaits qu'on n'a pas encore (Joueur Plus et Capitaine pour le Joueur ; Capitaine pour le Joueur Plus).
  function voirForfaits() { return voirVitrinePlus() || voirVitrineOrg(); }
  function vForfaits() {
    $('#barTitle').textContent = 'Ce que tu manques';
    const vit = SPORT.vitrine || {}, blocs = [];
    const bloc = (k, V, phrase) => { const prix = prixForfait(NF(k));
      return `<div class="fo-bloc"><div class="fo-tete"><h3><span class="vt-cadenas">${CADENAS}${esc(NF(k))}</span></h3>${prix ? `<span class="fo-prix">${esc(prix)}, plus taxes</span>` : ''}</div>
        <p class="note">${phrase}</p>
        <ul class="fo-liste">${V.map(x => `<li><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul>
        <a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Prendre le forfait ${esc(NF(k))}</a></div>`; };
    if (voirVitrinePlus()) blocs.push(bloc('participant', vit.participant || [], `Pour jouer et suivre tout ton golf.`));
    if (voirVitrineOrg()) blocs.push(bloc('organisateur', vit.organisateur || [], `Pour organiser tes parties. Tes joueurs actifs ont le ${esc(NF('participant'))} sans payer.`));
    return `<section class="card vitrine forfaits"><h2>Ce que tu manques avec ton forfait ${aParticipant() ? esc(NF('participant')) : 'gratuit'}</h2>
      <p class="note">${aParticipant() ? `Tu as le forfait ${esc(NF('participant'))}.` : `Ton compte ${esc(NF('gratuit'))} est gratuit : tu réponds aux invitations et tu joues tes parties.`} Voici, en résumé, tout ce que les autres forfaits ajoutent.</p>
      <div class="fo-grille">${blocs.join('')}</div>
      <p class="note vt-note">${esc((SPORT.offre && SPORT.offre.note) || '')}</p></section>`;
  }
  function vVitrinePlus() { $('#barTitle').textContent = NF('participant'); return vitrineParticipant('vitrinePlus'); }
  // « Organiser » au menu : pour qui n'organise pas (gratuit ou Participant), quand le sport a ses prix
  const voirVitrineOrg = () => !SPORT.ouvert && !!(SPORT.vitrine && SPORT.offre) && !Store.needLogin && !S.sansCompte && !canOrganize();
  // Les boutons de l'organisateur (Créer une ronde, une compétition, un pari) restent visibles pour les autres, avec un
  // cadenas : ils mènent à « Organiser », ce que l'organisateur peut faire (Francois, 7 décembre 2026).
  const boutonOrg = (texte, cls) => voirVitrineOrg() ? `<button class="btn ${cls || 'small'} vt-verrou" type="button" data-vt-org title="Avec le forfait ${NF('organisateur')}">${CADENAS} ${esc(texte)}</button>` : '';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-org]'); if (b) { e.preventDefault(); e.stopPropagation(); go('vitrineOrg'); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-samuel]'); if (b) { e.preventDefault(); toast(`Samuel vient avec le forfait ${NF('participant')} : touche « Prendre le forfait ${NF('participant')} ».`); } });
  // Les prix affichés : ceux du sport (SPORT.offre, Le Fanion) ou les forfaits à la saison (L'Échange)
  function offreListe() {
    const o = SPORT.offre; if (!o) return '';
    return `<ul class="info-list offre-liste">${o.lignes.map(x => `<li><b>${esc(x.nom)}</b> · <span class="offre-prix">${esc(x.prix)}</span><small>${esc(x.quoi)}</small></li>`).join('')}</ul>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}`;
  }
  function forfaitsListe() {
    if (SPORT.offre) return offreListe();
    const pl = planOf();
    return `<ul class="info-list forfaits-liste">${forfaits().map(x => `<li${x.max > pl.max ? '' : ' class="pris"'}><b>${x.nom}</b> : ${x.max} joueurs actifs · ${x.prix} $ + taxes la saison${x.plan === pl.plan ? ' (le vôtre)' : ''}</li>`).join('')}</ul>`;
  }
  // « Mon compte » sous le nom de la personne connectée (et, pour le propriétaire, le choix de l'organisateur)
  function acctAct(sameOrg) {
    const acct = '';   // Mon compte : bouton en haut à droite
    const pick = sameOrg !== undefined ? `<button class="linkbtn" data-pickorg type="button">${sameOrg ? 'Nommer un organisateur' : 'Changer l’organisateur'}</button>` : '';
    return acct || pick ? `<div class="who-act">${[acct, pick].filter(Boolean).join('<span aria-hidden="true"> · </span>')}</div>` : '';
  }
  function groupInfo(compact) {
    // Rôle dans le groupe : organisateur ou participant. Le propriétaire (forfait) se gère dans Mon compte.
    const own = (S.players || []).find(p => p.id === ownerId()), pl = planOf(), n = (S.players || []).length, over = n > pl.max;
    const buy = !pl.paid && meId() && meId() === ownerId() ? ` <a class="linkbtn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait Groupe</a>` : '';
    const orgId = (curGroup().organizers || [])[0], org = (S.players || []).find(p => p.id === orgId) || own;
    const me = (S.players || []).find(p => p.id === meId());
    const tagO = '<span class="role-tag org" title="Prépare les parties">Organisateur</span>';
    const moiOrg = me && org && me.id === org.id;
    return `<div class="grp-info${compact ? ' compact' : ''}">
      <div class="grp-info-k">Rôles dans ce groupe</div>
      ${moiOrg ? `<div class="who-line"><b>Tu es</b>${tagO}</div>`
        : `<div class="who-line"><b>${org ? esc(org.name) : 'Aucun organisateur'}</b>${org ? tagO : ''}</div>
      ${me ? `<div class="who-line me-line"><b>Tu es</b><span class="role-tag part">Participant</span><button class="linkbtn" data-welcome type="button">Ce que je peux faire</button></div>` : ''}`}
      ${over ? `<div class="plan-line"><small class="over">${n} / ${pl.max} joueurs : forfait dépassé</small>${buy}</div>` : ''}
    </div>`;
  }

  // Invitation acceptée = le joueur a créé son compte (cellulaire confirmé + mot de passe)
  const hasAccepted = p => !!(p && (p.acct || p.authEmail));
  function pickOrganizerSheet() {
    const cur = (curGroup().organizers || [])[0] || ownerId();
    openSheet(`<h3>${SG() ? 'Mon aide' : 'Organisateur du groupe'}</h3><p class="note">${SG() ? `Ton aide peut inviter tes joueurs, former les ${SPORT.quatuors} et créer les parties. Tu gardes le forfait.` : `Il prépare les parties : dates offertes, ${SPORT.quatuors}, nouvelles parties. Le propriétaire garde le forfait.`}</p>
      <div class="pick-list">${(S.players || []).map(p => { const ok = p.id === ownerId() || hasAccepted(p); return `<button class="btn ${p.id === cur ? '' : 'ghost'} small ${ok ? '' : 'pick-off'}" ${ok ? `data-orgpick="${esc(p.id)}"` : 'disabled'} type="button">${esc(p.name)}${p.id === ownerId() ? (SG() ? ' · toi (aucun aide)' : ' · propriétaire') : ''}${p.id === cur ? ' ✓' : ''}${ok ? '' : '<small>Invitation pas encore acceptée</small>'}</button>`; }).join('')}</div>
      <p class="note">Seuls les joueurs qui ont accepté leur invitation (compte créé) peuvent être ${SG() ? 'ton aide' : 'organisateurs'}.</p>
      <div class="sheet-actions"><button class="btn ghost" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-orgpick]').forEach(b => b.onclick = async () => {
        const id = b.dataset.orgpick, gr = { ...curGroup(), organizers: id === ownerId() ? [] : [id] };
        try { await Store.saveGroup(gr); S.groups = await Store.listGroups(); closeSheet(); toast((SG() ? 'Aide : ' : 'Organisateur : ') + ((S.players.find(p => p.id === id) || {}).name || '')); render(); } catch (e) { toast('Impossible : ' + e.message); }
      });
    });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-pickorg]'); if (t) { e.preventDefault(); pickOrganizerSheet(); } });

  // Lien d'achat : le site transmet l'identifiant du groupe à Stripe, pour activer le bon groupe
  function buyUrl(plan) { return MARQUE.site + '/achat.html?groupe=' + encodeURIComponent(Store.gid) + '&nom=' + encodeURIComponent(groupName()) + (plan && SPORT.forfaits ? '&forfait=' + encodeURIComponent(plan) : ''); }
  // Places qui restent dans le forfait (Gratuit : 4 joueurs actifs ; ensuite selon le forfait)
  function roomLeft() { return planOf().max - (S.players || []).length; }
  function limitSheet(wanted) {
    const pl = planOf(), own = (S.players || []).find(p => p.id === ownerId()), meOwner = !!meId() && meId() === ownerId();
    const left = Math.max(0, roomLeft());
    if (SPORT.forfaits) return limitSheetForfaits(wanted);
    openSheet(`<h3>${pl.paid ? (SG() ? 'Ta liste est complète' : 'Le groupe est complet') : 'Passe au forfait Groupe'}</h3>
      <p>${pl.paid ? `Le forfait ${pl.name} permet ${pl.max} joueurs.` : `Le forfait Gratuit permet ${pl.max} joueurs, pour essayer avec ${SPORT.gratuitPour}.`}${wanted ? ` Tu veux en ajouter ${wanted}, il reste ${left} place${left > 1 ? 's' : ''}.` : ''}</p>
      ${pl.paid ? '<p class="note">Pour une ligue de plus de 16 joueurs, écris à ' + MARQUE.courriel + '.</p>'
        : `<ul class="info-list"><li>Jusqu’à 16 joueurs</li><li>Dates offertes, disponibilités et ${SPORT.quatuors}</li><li>49 $ + taxes pour la saison, au prix fondateur</li></ul>
      ${meOwner ? '' : `<p class="note">${SG() ? 'Seul l’organisateur' : 'Seul le propriétaire du groupe'}${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}`}
      <div class="sheet-actions">${!pl.paid && meOwner ? `<a class="btn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait Groupe</a>` : ''}<button class="btn ghost" data-close type="button">${!pl.paid && meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }

  // Le Fanion : la liste de joueurs actifs est pleine. On peut passer au forfait suivant, ou rendre un joueur inactif
  // pour en activer un autre (sauf un joueur invité à une partie pas encore jouée).
  function limitSheetForfaits(wanted) {
    const pl = planOf(), own = (S.players || []).find(p => p.id === ownerId()), meOwner = !!meId() && meId() === ownerId(), suiv = forfaitSuivant(pl), left = Math.max(0, roomLeft());
    if (SPORT.offre) return openSheet(`<h3>Ta liste est complète</h3>
      <p>${pl.paid ? `${pl.ouvert ? 'Tu peux avoir' : 'Ton forfait permet'} ${pl.max} joueurs actifs` : `Le compte gratuit permet ${pl.max} joueurs actifs, pour essayer`}${left ? ` : il reste ${left} place${left > 1 ? 's' : ''}` : ''}. Les autres restent inactifs dans la réserve : échange-les autant que tu veux.</p>
      ${SPORT.ouvert ? '' : offreListe()}
      ${SPORT.ouvert || meOwner ? '' : `<p class="note">Seul l’organisateur${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}
      <div class="sheet-actions">${meOwner && !SPORT.ouvert ? `<a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait Organisateur')}">Nous écrire</a>` : ''}<button class="btn ghost" data-close type="button">${meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
    openSheet(`<h3>Ta liste est complète</h3>
      <p>Le forfait ${pl.name} permet ${pl.max} joueurs actifs${left ? ` : il reste ${left} place${left > 1 ? 's' : ''}` : ''}. Les autres restent inactifs dans la réserve : échange-les autant que tu veux.</p>
      ${forfaitsListe()}
      ${!suiv ? `<p class="note">Pour plus de ${pl.max} joueurs actifs, écris à ${MARQUE.courriel}.</p>` : meOwner ? '' : `<p class="note">Seul l’organisateur${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}
      <div class="sheet-actions">${suiv && meOwner ? `<a class="btn" href="${buyUrl(suiv.plan)}" target="_blank" rel="noopener">Passer au forfait ${suiv.nom}</a>` : ''}<button class="btn ghost" data-close type="button">${suiv && meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  // Deuxième groupe avec le forfait Gratuit : même offre que pour un 5e joueur
  function deuxiemeGroupeSheet(g) {
    const url = MARQUE.site + '/achat.html?groupe=' + encodeURIComponent(g.id) + '&nom=' + encodeURIComponent(g.name || '');
    openSheet(`<h3>Passe au forfait Groupe</h3>
      <p>Le forfait Gratuit permet un groupe de 4 joueurs, pour essayer avec ${SPORT.gratuitPour}. Tu as déjà « ${esc(g.name)} » : pour créer un deuxième groupe, passe-le au forfait Groupe.</p>
      <ul class="info-list"><li>Jusqu’à 16 joueurs</li><li>Dates offertes, disponibilités et ${SPORT.quatuors}</li>${SG() ? '' : '<li>Un autre groupe gratuit possible</li>'}<li>49 $ + taxes pour la saison, au prix fondateur</li></ul>
      <div class="sheet-actions"><a class="btn" href="${url}" target="_blank" rel="noopener">Passer au forfait Groupe</a><button class="btn ghost" data-close type="button">Plus tard</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  // ==== src/commun/demarrer.js ====
  // ---------------- Bien démarrer : 4 premiers pas pour un nouveau groupe (propriétaire et organisateur) ----------------
  // Le progrès est gardé sur le groupe (onb), donc le même sur tous les téléphones ; l'écran d'accueil est propre à chaque téléphone.
  async function markStep(key) {
    const gr = curGroup(); if ((gr.onb || {})[key]) return;
    const ng = { ...gr, onb: { ...(gr.onb || {}), [key]: Date.now() } };
    S.groups = (S.groups || []).map(g => g.id === ng.id ? ng : g);
    try { await Store.saveGroup(ng); } catch (e) { }
  }
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  function onboardSteps() {
    const onb = curGroup().onb || {}, me = meId();
    const withPhone = (S.players || []).filter(p => p.id !== me && (p.phone || p.authEmail)).length;
    return [
      { k: 'joueurs', done: withPhone >= 3, t: 'Ajoute tes joueurs', d: withPhone ? SPORT.etapeJoueurs(withPhone) : 'Avec leur cellulaire : chacun reçoit son invitation par texto.', go: 'players', b: 'Joueurs' },
      { k: 'offre', done: !!onb.offre || (S.offres || []).length > 0, t: 'Offre une première date', d: SPORT.etapeOffre, go: SPORT.vueDates, b: 'Offrir' },
      { k: 'partie', done: !!onb.partie, t: 'Joue une première partie', d: SPORT.etapePartie, go: SPORT.vuePartie, b: 'Commencer' },
      { k: 'ecran', done: standalone() || !!ls.get('pelland.onb.ecran', 0), t: 'Ajoute l’app à ton écran d’accueil', d: 'Elle s’ouvre ensuite comme une vraie app.', act: 'ecran', b: 'Comment' },
    ];
  }
  function onboardCard() {
    if (Store.needLogin || !canOrganize() || ls.get('pelland.onb.hide.' + Store.gid, 0)) return '';
    const st = onboardSteps(), n = st.filter(x => x.done).length;
    if (n === st.length) return '';
    const next = st.find(x => !x.done);
    return `<section class="card onboard"><div class="onb-head"><h3>Bien démarrer</h3><span class="onb-count">${n} / ${st.length}</span></div>
      <div class="onb-bar"><i style="width:${Math.round(n / st.length * 100)}%"></i></div>
      <ol class="onb-list">${st.map(x => `<li class="${x.done ? 'done' : x === next ? 'next' : ''}"><span class="onb-dot">${x.done ? '✓' : ''}</span><div><b>${esc(x.t)}</b>${x === next ? `<small>${esc(x.d)}</small>` : ''}</div>${x.done ? '' : x === next ? `<button class="btn small" ${x.go ? `data-go="${x.go}"` : `data-onbact="${x.act}"`} type="button">${esc(x.b)}</button>` : `<button class="onb-more" ${x.go ? `data-go="${x.go}"` : `data-onbact="${x.act}"`} type="button" aria-label="${esc(x.b)}">›</button>`}</li>`).join('')}</ol>
      <p class="note onb-foot">Une question ? <button class="linkbtn" data-caddie type="button">Demande à ${MARQUE.personnage}, ${MARQUE.role}</button> · <button class="linkbtn" data-onbhide type="button">Masquer</button></p></section>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-onbact],[data-onbhide]'); if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-onbhide')) { ls.set('pelland.onb.hide.' + Store.gid, 1); return render(); }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    openSheet(`<h3>${MARQUE.nomMaj} sur ton écran d’accueil</h3>
      <ol class="info-list">${ios ? '<li>Ouvre ' + APP + ' dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li>'
        : '<li>Ouvre ' + APP + ' dans <b>Chrome</b>.</li><li>Touche le menu <b>⋮</b> en haut à droite.</li><li>Choisis <b>Ajouter à l’écran d’accueil</b> (ou <b>Installer l’application</b>).</li>'}</ol>
      <p class="note">${MARQUE.icone} apparaît avec tes autres apps. Partage ces étapes avec tes joueurs.</p>
      <div class="sheet-actions"><button class="btn" data-ecranok type="button">C’est fait</button><button class="btn ghost" data-close type="button">Plus tard</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ecranok]').onclick = () => { ls.set('pelland.onb.ecran', 1); closeSheet(); render(); };
    });
  });
  // ==== src/commun/compte.js ====
  // ---------------- Mon compte : le compte de la personne et tous les groupes dont elle fait partie ----------------
  function groupRows(l, cur, base) {
    return `<div class="acct-groups">${l.map((x, k) => [x, base ? base.indexOf(x) : k]).map(([x, i]) => `<div class="acct-g ${x.gid === cur ? 'cur' : ''}"><div><b><span class="g-k">Groupe :</span> ${esc(x.name)}</b><small>${esc(x.playerName)} · ${x.organizer ? 'organisateur' : 'participant'}</small></div>${x.gid === cur ? '<span class="acct-cur">Groupe actuel</span>' : `<button class="btn small" data-gopen="${i}" type="button">Ouvrir</button>`}${x.gid === cur && x.owner && !S.fromLogin ? `<div class="g-manage"><button class="btn ghost small" data-pickorg type="button">${(curGroup().organizers || []).length ? 'Changer l’organisateur' : 'Nommer un organisateur'}</button>${x.archived
        ? '<button class="btn ghost small" data-grpstate="unarchive" type="button">Rétablir le groupe</button>'
        : '<button class="btn ghost small" data-grpstate="archive" type="button">Archiver le groupe</button>'}<button class="btn ghost small danger-txt" data-grpstate="delete" type="button">Supprimer le groupe</button>
        <small>Archiver : le groupe est mis de côté pour tous, rien n’est perdu et tu peux le rétablir. Supprimer : il disparaît pour tous avec ses parties, ses dates et ses compétitions, sans retour possible.</small></div>` : ''}</div>`).join('') || '<p class="note">Aucun groupe pour l’instant.</p>'}</div>`;
  }
  // Réglages (compétence etabli-reglages, 6 décembre 2026) : les six blocs communs (reglages.js, identique dans toutes les apps),
  // puis « Réglages du Fanion » : le forfait du groupe, les groupes, le mode bêta. Arrivée après la connexion (S.fromLogin) :
  // l'écran sert seulement à choisir son groupe.
  function vCompte() {
    $('#barTitle').textContent = S.fromLogin ? 'Mon compte' : 'Réglages';
    // Le sport peut ranger les Réglages en sections (Le Fanion, comme la maquette : sur ordinateur, un menu à gauche et une section à la fois)
    // Le module peut mettre un en-tête au-dessus (Le Fanion : titre et bande sombre, comme les autres menus ; Francois, 8 décembre 2026)
    if (!S.fromLogin) return (MODULE.reglagesTete ? MODULE.reglagesTete() : '') + (SPORT.reglagesMenu
      ? `<div class="rg-cadre"><nav class="rg-menu" aria-label="Sections des réglages">${SPORT.reglagesMenu.map(([k, t]) => `<button type="button" data-rg-sec="${k}">${esc(t)}</button>`).join('')}</nav><div id="rgCommuns"></div></div>`
      : '<div id="rgCommuns"></div>');
    if (S.acctGroups == null) { Store.myGroupList().then(l => { S.acctGroups = l; S.myPlayers = l; if (S.view === 'compte') render(); }).catch(() => { S.acctGroups = []; render(); }); return '<p class="note">Chargement…</p>'; }
    const u = { uid: Store.uid }, cell = (Store.e164 || '').replace(/^\+1/, '');
    const mine = S.acctGroups.find(g => g.gid === Store.gid) || S.acctGroups[0];
    if (mine && !S.fromLogin) ls.set('pelland.me', mine.playerName);
    return `<section class="card"><h2>${esc(mine ? mine.playerName : ls.get('pelland.me', '') || '')}</h2>
        ${S.fromLogin && !SG() ? '<p class="note"><b>Bienvenue !</b> Choisis ton groupe.</p>' : ''}
        <p class="note">${cell ? 'Cellulaire confirmé : ' + esc(fmtPhone(cell)) : 'Ton compte L’Établi n’a pas de cellulaire confirmé : ajoute-le dans « Mon compte L’Établi ».'}</p>
        ${u.uid ? `<p class="note uid-ligne">Identifiant du compte : <code>${esc(u.uid)}</code> <button class="linkbtn" data-copyuid="${esc(u.uid)}" type="button">Copier</button>${P.admin ? ' · <b>approbateur des terrains ✓</b>' : ''}</p>` : ''}</section>
      ${S.fromLogin ? '' : forfaitHtml()}
      <h3 class="acct-h">Compte L’Établi</h3>
      <div class="acct-box acct-g"><div><b>Cellulaire et mot de passe</b><small>Ton compte L’Établi sert dans toutes les apps de L’Établi. Philippe s’en occupe.</small></div><a class="btn ghost small" href="${esc(HoldingAI.compteUrl)}">Gérer</a></div>
      ${SG() ? organiserMoiHtml() : `<h3 class="acct-h acct-h-act"><span>Mes groupes (${S.acctGroups.filter(x => !x.archived).length})</span><button class="btn ghost small" data-viral type="button">+ Créer un groupe</button></h3>
      ${groupRows(S.acctGroups.filter(x => !x.archived), S.fromLogin ? null : Store.gid, S.acctGroups).replace(S.fromLogin ? /Ouvrir/g : /^$/, 'Entrer')}
      ${S.acctGroups.some(x => x.archived) ? `<h3 class="acct-h">Groupes archivés (${S.acctGroups.filter(x => x.archived).length})</h3>
        ${groupRows(S.acctGroups.filter(x => x.archived), S.fromLogin ? null : Store.gid, S.acctGroups)}<p class="note">Un groupe archivé garde ses joueurs, ses parties et ses résultats. Son propriétaire peut le rétablir.</p>` : ''}
      <p class="note">Ce sont les groupes où ton cellulaire est inscrit. Pour en rejoindre un autre, demande à son organisateur de t’ajouter dans Joueurs.</p>`}
      <button class="btn ghost danger-txt acct-logout" id="logout2" type="button">Se déconnecter</button>`;
  }
  // Ce qui est propre à l'app, sous « Réglages du Fanion » : forfait du groupe (nombre de joueurs), groupes, mode bêta.
  function reglagesPropresHtml() {
    const l = S.acctGroups || [], u = Store.uid;
    // Le module peut ajouter ses propres réglages en tête (ex. Le Fanion : le profil de golfeur)
    // Avec des sections (SPORT.reglagesMenu), chaque morceau dit la sienne (data-sec)
    const sec = (k, h) => !SPORT.reglagesMenu || !h ? h : `<div data-sec="${k}">${h}</div>`;
    return `${sec('profil', MODULE.reglagesPropres ? MODULE.reglagesPropres() : '')}${sec('forfait', forfaitHtml())}
      ${SG() ? sec('forfait', SPORT.offre ? '' : organiserMoiHtml()) : `<h3 class="acct-h acct-h-act"><span>Mes groupes (${l.filter(x => !x.archived).length})</span><button class="btn ghost small" data-viral type="button">+ Créer un groupe</button></h3>
      ${groupRows(l.filter(x => !x.archived), Store.gid, l)}
      ${l.some(x => x.archived) ? `<h3 class="acct-h">Groupes archivés (${l.filter(x => x.archived).length})</h3>
        ${groupRows(l.filter(x => x.archived), Store.gid, l)}<p class="note">Un groupe archivé garde ses joueurs, ses parties et ses résultats. Son propriétaire peut le rétablir.</p>` : ''}
      <p class="note">Ce sont les groupes où ton cellulaire est inscrit. Pour en rejoindre un autre, demande à son organisateur de t’ajouter dans Joueurs.</p>`}
      ${sec('beta', typeof carteTesteur === 'function' ? carteTesteur() : '')}
      ${typeof forfaitsAppHtml === 'function' ? forfaitsAppHtml() : ''}
      ${u ? `<p class="note uid-ligne" data-sec="profil">Identifiant du compte, pour l’aide : <code>${esc(u)}</code> <button class="linkbtn" data-copyuid="${esc(u)}" type="button">Copier</button>${P.admin ? ' · <b>approbateur des terrains ✓</b>' : ''}</p>` : ''}`;
  }
  // Forfait du groupe actif (le propriétaire peut passer au forfait Groupe ou le renouveler)
  function forfaitHtml() {
    const pl = planOf(), n = (S.players || []).length, meOwner = !!meId() && meId() === ownerId();
    const own = (S.players || []).find(p => p.id === ownerId());
    const until = pl.until ? 'jusqu’au ' + new Date(pl.until).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }) : pl.expired ? 'saison terminée' : 'sans limite de temps';
    // Le sport a ses propres prix (Le Fanion, 6 décembre 2026) : les joueurs actifs, puis les forfaits et leurs prix
    // Mon forfait, refait (Francois, 8 décembre 2026) : les trois forfaits côte à côte, le mien marqué ;
    // « Se désabonner » est ici (et plus dans Mes données), avec le téléchargement des données avant de partir
    if (SPORT.offre) {
      const cles = ['gratuit', 'participant', 'organisateur'], lignes = SPORT.offre.lignes || [];
      const f = (typeof modeBeta === 'function' && modeBeta()) || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
      const choisir = k => k === 'organisateur' && !ownsAGroup() ? `<button class="btn small" data-viral type="button">Commencer</button>`
        : `<a class="btn ghost small" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Choisir ${esc(NF(k))}</a>`;
      const tuile = (k, i) => { const x = lignes[i] || {}, moi = k === f;
        return `<div class="fo-tuile${moi ? ' moi' : ''}"><div class="fo-t-h"><b>${esc(NF(k))}</b>${moi ? '<span class="fo-actuel">Mon forfait</span>' : ''}</div>
          <span class="fo-t-prix">${esc(x.prix || '')}</span><small>${esc(x.quoi || '')}</small>${moi || k === 'gratuit' ? '' : choisir(k)}</div>`; };
      const detail = meOwner ? `${n} joueur${n > 1 ? 's' : ''} actif${n > 1 ? 's' : ''} dans ton groupe.` : !SPORT.ouvert && f === 'participant' && aParticipant() ? 'Offert par ton organisateur.' : '';
      return `<h3 class="acct-h">Mon forfait</h3>
      <div class="acct-box fo-reg">
        ${SPORT.ouvert ? `<p><b>Gratuit pour l’instant.</b> Tout Le Fanion est ouvert, jusqu’à ${SPORT.ouvert.max} joueurs actifs. Aucun paiement, et on te préviendra avant que ça change.</p>${ownsAGroup() ? '' : '<div class="row"><button class="btn small" data-viral type="button">Organiser mes parties</button></div>'}` : `<div class="fo-grille3">${cles.map(tuile).join('')}</div>`}
        ${detail ? `<p class="fo-detail">${detail}</p>` : ''}
        ${SPORT.offre.note && !SPORT.ouvert ? `<p class="note">${esc(SPORT.offre.note)}</p>` : ''}
      </div>
      <h3 class="acct-h">Se désabonner</h3>
      <div class="acct-box fo-desab">
        <p>Avant de partir, tu peux télécharger tes données du Fanion : un fichier à garder chez toi.</p>
        <p><b>Attention :</b> une fois désabonné, tes données du Fanion disparaissent. Si tu te reconnectes plus tard à ton compte, tu repartiras de zéro.</p>
        ${meOwner ? `<p>Ton groupe aussi disparaît : ses joueurs, ses parties, ses invitations, ses compétitions et ses paris.</p>` : ''}
        <div class="row"><button class="btn ghost small" data-fo-telecharger type="button">Télécharger mes données</button><button class="btn ghost small fo-rouge" data-fo-desab type="button">Me désabonner</button></div>
        <div data-fo-confirm></div>
      </div>`;
    }
    return `<h3 class="acct-h">${SG() ? 'Nombre de joueurs' : 'Forfait du groupe · ' + esc(groupName())}</h3>
      <div class="acct-box">
        <div class="forfait-l"><b>${pl.name}</b><span class="${n > pl.max ? 'over' : ''}">${n} / ${pl.max} joueurs</span><span>${until}</span></div>
        ${SPORT.forfaits ? forfaitsListe() : ''}
        <p class="note">${SPORT.forfaits ? `Le forfait ${pl.name} permet ${pl.max} joueurs actifs ; les autres restent inactifs dans la réserve.` : pl.paid ? 'Le forfait Groupe permet jusqu’à 16 joueurs.' : 'Le forfait Gratuit permet 4 joueurs. Le forfait Groupe va jusqu’à 16.'} ${meOwner ? (SG() ? 'C’est toi qui gères le forfait.' : 'Tu es le propriétaire : c’est toi qui gères le forfait.') : (SG() ? 'Le forfait est géré par l’organisateur' : 'Le forfait est géré par le propriétaire du groupe') + (own ? ' (' + esc(own.name) + ')' : '') + '.'}</p>
        ${meOwner ? (SPORT.forfaits ? `<div class="row">${pl.paid ? `<a class="btn ghost small" href="${buyUrl(pl.plan)}" target="_blank" rel="noopener">Renouveler</a>` : ''}${forfaitSuivant(pl) ? `<a class="btn small" href="${buyUrl(forfaitSuivant(pl).plan)}" target="_blank" rel="noopener">Passer au forfait ${forfaitSuivant(pl).nom}</a>` : ''}</div>` : `<a class="btn small" href="${buyUrl()}" target="_blank" rel="noopener">${pl.paid ? 'Renouveler ou gérer' : 'Passer au forfait Groupe'}</a>`) : ''}
      </div>`;
  }
  // Sans groupe : l'organisateur nomme ses aides ; quelqu'un qui n'organise pas encore peut commencer
  function aidesHtml() {
    if (!meId() || meId() !== ownerId()) return '';
    const aide = (S.players || []).find(p => p.id === (curGroup().organizers || [])[0]);
    return `<h3 class="acct-h">Mon aide</h3><div class="acct-box acct-g"><div><b>${aide ? esc(aide.name) : 'Personne'}</b><small>Ton aide peut inviter tes joueurs et former les foursomes à ta place.</small></div><button class="btn ghost small" data-pickorg type="button">${aide ? 'Changer' : 'Nommer un aide'}</button></div>`;
  }
  function organiserMoiHtml() {
    if (ownsAGroup()) return '';
    return `<h3 class="acct-h">Organiser mes parties</h3><div class="acct-box acct-g"><div><b>Toi aussi, invite tes joueurs</b><small>${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre ? SPORT.offre.court : 'Gratuit pour 4 joueurs.'} Tu gardes tes invitations actuelles.</small></div><button class="btn small" data-viral type="button">Commencer</button></div>`;
  }
  // Gérer le groupe actif : archiver / rétablir / supprimer (propriétaire seulement)
  function manageGroupHtml() {
    if (S.fromLogin) return '';
    const me = (S.acctGroups || []).find(x => x.gid === Store.gid);
    if (!me || !me.owner) return '';
    return `<h3 class="acct-h">Gérer « ${esc(me.name)} »</h3>
      <section class="card manage-g">
        ${me.archived
          ? `<p class="note">Ce groupe est archivé. Rétablis-le pour recommencer à organiser des parties.</p><button class="btn small" data-grpstate="unarchive" type="button">Rétablir le groupe</button>`
          : `<p class="note"><b>Archiver :</b> le groupe passe dans « Groupes archivés », pour toi et pour tous les joueurs. Rien n’est perdu ; tu peux le rétablir.</p><button class="btn ghost small" data-grpstate="archive" type="button">Archiver le groupe</button>`}
        <p class="note" style="margin-top:14px"><b>Supprimer :</b> le groupe disparaît pour toi et pour tous les joueurs, avec ses parties, ses dates et ses compétitions. Impossible de revenir en arrière.</p>
        <button class="btn ghost small danger-txt" data-grpstate="delete" type="button">Supprimer le groupe</button>
      </section>`;
  }
  async function setGroupState(kind) {
    const me = (S.acctGroups || []).find(x => x.gid === Store.gid); if (!me) return;
    const done = async (flags, msg) => {
      try { await Store.setGroupState(flags); } catch (e) { toast('Impossible : ' + (/permission/i.test(e.message) ? (SG() ? 'seul l’organisateur peut le faire.' : 'seul le propriétaire peut le faire.') : e.message)); return false; }
      S.groups = await Store.listGroups().catch(() => S.groups); S.acctGroups = null; toast(msg); return true;
    };
    if (kind === 'archive') { if (await done({ archived: Date.now() }, `« ${me.name} » est archivé.`)) render(); return; }
    if (kind === 'unarchive') { if (await done({ archived: 0 }, `« ${me.name} » est rétabli.`)) render(); return; }
    openSheet(`<h3>Supprimer « ${esc(me.name)} » ?</h3>
      <p>Le groupe disparaîtra pour toi et pour ses ${(S.players || []).length} joueurs, avec ses parties, ses dates offertes et ses compétitions.</p>
      <p class="warn">C’est définitif. Pour seulement le mettre de côté, choisis plutôt « Archiver ».</p>
      <label>Pour confirmer, écris le nom du groupe<input id="delName" type="text" autocomplete="off" placeholder="${esc(me.name)}"></label>
      <div class="sheet-actions"><button class="btn" id="delGo" type="button" style="background:var(--red)" disabled>Supprimer définitivement</button><button class="btn ghost" data-close type="button">Annuler</button></div>`, sh => {
      const inp = sh.querySelector('#delName'), go2 = sh.querySelector('#delGo');
      inp.oninput = () => { go2.disabled = L.norm(inp.value) !== L.norm(me.name); };
      sh.querySelector('[data-close]').onclick = closeSheet;
      go2.onclick = async () => {
        go2.disabled = true;
        if (!(await done({ deleted: Date.now() }, `« ${me.name} » est supprimé.`))) { go2.disabled = false; return; }
        closeSheet();
        const rest = (await Store.myGroupList().catch(() => [])).filter(x => x.gid !== me.gid);
        if (rest.length) openGroup(rest.find(x => !x.archived) || rest[0]);
        else { S.acctGroups = []; go('compte'); setTimeout(newGroupSheet, 400); }
      };
    });
  }
  async function openGroup(x) {
    try { await Store.switchGroup(x); ls.set('pelland.lastGame', null); location.href = location.pathname; } catch (e) { toast(e.message); }
  }
  // Réglages en sections (SPORT.reglagesMenu) : chaque bloc commun (data-rg) va dans une section ; sur ordinateur, seule la
  // section choisie se voit (classe rg-hors, styles.css) ; au téléphone, tout reste l'un sous l'autre, comme avant.
  // « Se déconnecter » a sa propre section si le module la met dans son menu (Le Fanion), sinon il reste sous Profil
  const SECTION_BLOC = { profil: 'profil', get deconnexion() { return (SPORT.reglagesMenu || []).some(x => x[0] === 'deconnexion') ? 'deconnexion' : 'profil'; }, forfait: 'forfait', annuler: 'forfait', factures: 'factures', donnees: 'donnees' };
  function sectionsReglages(v) {
    v.querySelectorAll('[data-rg]').forEach(b => { b.dataset.sec = SECTION_BLOC[b.dataset.rg] || 'profil'; });
    const presentes = SPORT.reglagesMenu.map(x => x[0]).filter(k => v.querySelector(`#rgCommuns [data-sec="${k}"]`));
    if (!presentes.includes(S.rgSec)) S.rgSec = presentes[0];
    const montrer = () => {
      v.querySelectorAll('#rgCommuns [data-sec]').forEach(b => b.classList.toggle('rg-hors', b.dataset.sec !== S.rgSec));
      v.querySelectorAll('[data-rg-sec]').forEach(b => { b.hidden = !presentes.includes(b.dataset.rgSec); b.setAttribute('aria-pressed', b.dataset.rgSec === S.rgSec); });
    };
    v.querySelectorAll('[data-rg-sec]').forEach(b => b.onclick = () => { S.rgSec = b.dataset.rgSec; montrer(); });
    montrer();
  }
  function bindCompte(v) {
      const rg = v.querySelector('#rgCommuns');
      if (rg && window.Reglages) {
        if (S.acctGroups == null) Store.myGroupList().then(l => { S.acctGroups = l; S.myPlayers = l; if (S.view === 'compte') render(); }).catch(() => { S.acctGroups = []; });
        Reglages.monter(rg, { app: (window.APP_CONFIG.HOLDINGAI || {}).app, nom: MARQUE.nomApp, feminin: MARQUE.id === 'lechange' ? false : undefined, tu: true,
          base: { url: window.APP_CONFIG.supabaseUrl, cle: window.APP_CONFIG.supabaseKey },
          surDeconnexion: () => Store.logout(),
          propres: el => { el.innerHTML = S.acctGroups == null ? '<p class="note">Chargement…</p>' : reglagesPropresHtml(); } });
        if (SPORT.reglagesMenu) sectionsReglages(v);
        if (SPORT.offre) rg.classList.add('rg-offre');   // le bloc commun « Mon forfait » et « Quitter » cèdent la place à ceux de l'app
        const ftl = v.querySelector('[data-fo-telecharger]'); if (ftl) ftl.onclick = () => { const b = rg.querySelector('[data-rg-action="telecharger"]'); if (b) {
          // la section « Mes données » est cachée (Le Fanion) : son message (téléchargé, erreur) s'affiche ici en toast
          const av = rg.querySelector('[data-rg-avis="donnees"]');
          if (av) { const ob = new MutationObserver(() => { const t = av.textContent.trim(); if (t && t !== 'Un instant…') { toast(t); ob.disconnect(); } }); ob.observe(av, { childList: true, characterData: true, subtree: true }); setTimeout(() => ob.disconnect(), 30000); }
          b.click(); toast('Préparation du fichier…'); } };
        const fds = v.querySelector('[data-fo-desab]'); if (fds) fds.onclick = () => { const z = v.querySelector('[data-fo-confirm]'); if (!z) return;
          z.innerHTML = `<div class="rg-confirmer" role="alertdialog"><p>Es-tu certain ? Tes données du Fanion vont disparaître. Pense à les télécharger d’abord.</p>
            <div class="row"><button class="btn small fo-rouge-plein" data-fo-oui type="button">Oui, me désabonner</button><button class="btn ghost small" data-fo-non type="button">Garder mon forfait</button></div></div>`;
          z.querySelector('[data-fo-non]').onclick = () => { z.innerHTML = ''; };
          // Oui : Le Fanion efface tout ce qu'il garde au nom de la personne (effacer_mes_donnees), vide cet appareil,
          // puis le compte retire l'accès de l'app (bouton « Quitter » du bloc commun)
          z.querySelector('[data-fo-oui]').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Effacement…';
            try { if (Store.mode === 'cloud') { const r = await Store.sb.rpc('effacer_mes_donnees', { p_app: (window.APP_CONFIG.HOLDINGAI || {}).app || null }); if (r.error) throw r.error; } }
            catch (err) { b.disabled = false; b.textContent = 'Oui, me désabonner'; return toast('L’effacement n’a pas fonctionné. Réessaie dans un instant.'); }
            Object.keys(localStorage).filter(k => /^(pelland|fanion)\./.test(k)).forEach(k => localStorage.removeItem(k));
            // Bêta : rien ne part pour vrai, le compte commun garde l'accès ; au retour, un monde d'essai neuf est créé
            if (/^beta\./.test(location.hostname)) { toast('Bêta : données effacées. Un monde d’essai neuf t’attend.'); setTimeout(() => { location.href = location.origin + '/'; }, 1200); return; }
            const q = rg.querySelector('[data-rg-action="quitter"]'); if (q) { q.click(); const oui = rg.querySelector('[data-rg-zone="quitter"] [data-c="oui"]'); if (oui) return oui.click(); }
            location.href = location.origin + '/'; }; };
        // « Mon forfait » : le bloc commun dit « Gratuit » (forfait du compte) ; ici, le nom du forfait de l'app
        // (Joueur, Joueur Plus ou Capitaine), comme la bande du haut (Francois, 8 décembre 2026)
        if (SPORT.offre && !SPORT.ouvert) { const nomF = () => { const b = rg.querySelector('[data-rg="forfait"] > p > b'); if (!b || b.textContent !== 'Gratuit') return;
            const f = (typeof modeBeta === 'function' && modeBeta()) || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
            b.textContent = NF(f) || NF('gratuit'); };
          nomF(); new MutationObserver(nomF).observe(rg, { childList: true, subtree: true }); }
      }
      commonNav(v);
      v.querySelectorAll('[data-gopen]').forEach(b => b.onclick = () => { b.disabled = true; b.textContent = '…'; openGroup(S.acctGroups[+b.dataset.gopen]); });
      v.querySelectorAll('[data-grpstate]').forEach(b => b.onclick = () => setGroupState(b.dataset.grpstate));
      const lo = v.querySelector('#logout2'); if (lo) lo.onclick = () => Store.logout();
      const cp = v.querySelector('#chgPw'); if (cp) cp.onclick = () => openSheet(`<h3>Changer mon mot de passe</h3>
          <label>Nouveau mot de passe<input id="np1" type="password" autocomplete="new-password" placeholder="6 caractères ou plus"></label>
          <label>Confirme<input id="np2" type="password" autocomplete="new-password"></label>
          <p class="note" id="npMsg"></p>
          <div class="row"><button class="btn small" id="npGo" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelector('#npGo').onclick = async () => {
          const a = sh.querySelector('#np1').value, b = sh.querySelector('#np2').value, m = sh.querySelector('#npMsg');
          if (a.length < 6) return m.textContent = 'Au moins 6 caractères.'; if (a !== b) return m.textContent = 'Les deux mots de passe ne sont pas pareils.';
          try { closeSheet(); location.href = HoldingAI.compteUrl; }
          catch (e) { m.textContent = /recent/.test(e.code || '') ? 'Pour ta sécurité : déconnecte-toi, puis « Mot de passe oublié ? » sur l’écran de connexion.' : 'Impossible : ' + (e.code || e.message); }
        };
      });
    }
  // ==== src/commun/avis.js ====
  // ---------------- Avis des joueurs : demandés après une partie terminée ; publiés sur fanion.ai si le joueur accepte et après approbation ----------------
  const AVIS_K = 'fanion.avis.etat';   // { given: true } ou { later: date }
  function avisCard(where) {
    if (Store.needLogin || !meId()) return '';
    const st = ls.get(AVIS_K, {}) || {};
    if (where === 'game') ls.set(AVIS_K, { ...st, eligible: 1 });
    if (st.given || (st.later && Date.now() - st.later < 30 * 864e5)) return '';
    if (where === 'home' && !st.eligible) return '';
    return `<section class="card avis-card"><div class="av-stars" aria-hidden="true">★★★★★</div>
      <h3>${MARQUE.nomMaj} te plaît ?</h3><p>Dis-le en une phrase. Avec ton accord, ton commentaire pourra paraître sur ${MARQUE.domaine} pour aider d’autres groupes à se lancer.</p>
      <div class="row"><button class="btn small" data-avis type="button">Donner mon avis</button><button class="btn ghost small" data-avislater type="button">Plus tard</button></div></section>`;
  }
  const shortName = n => { const w = String(n || '').trim().split(/\s+/); return (w[0] || '') + (w.length > 1 ? ' ' + w[w.length - 1][0].toUpperCase() + '.' : ''); };
  async function avisSheet() {
    const me = (S.players || []).find(p => p.id === meId()) || { name: ls.get('pelland.me', '') };
    const old = await Store.getAvis() || {};
    let stars = old.stars || 0;
    openSheet(`<div class="avis-sheet"><h3>Ton avis sur ${APP}</h3>
      <div class="av-pick" role="radiogroup" aria-label="Note sur 5">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" data-star="${n}" aria-label="${n} étoile${n > 1 ? 's' : ''}">★</button>`).join('')}</div>
      <label class="fld">En une phrase, qu’est-ce que ${APP} change pour ${SG() ? 'tes parties' : 'ton groupe'} ?<textarea id="avText" maxlength="280" rows="3" placeholder="${SPORT.avisExemple}">${esc(old.text || '')}</textarea></label>
      <p class="note" id="avCount"></p>
      <label class="av-ok"><input type="checkbox" id="avOk" ${old.ok === false ? '' : 'checked'}><span>J’accepte que ${APP} publie ce commentaire sur ${MARQUE.domaine}, signé <b>${esc(shortName(me.name))}</b>, ${esc(groupName())}.</span></label>
      <div class="sheet-actions"><button class="btn" id="avSend" type="button">Envoyer</button><button class="btn ghost" data-close type="button">Annuler</button></div></div>`, sh => {
      const paint = () => { sh.querySelectorAll('[data-star]').forEach(b => { const on = +b.dataset.star <= stars; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(+b.dataset.star === stars)); }); };
      const ta = sh.querySelector('#avText'), cnt = () => { sh.querySelector('#avCount').textContent = `${ta.value.length} / 280`; };
      sh.querySelectorAll('[data-star]').forEach(b => b.onclick = () => { stars = +b.dataset.star; paint(); });
      ta.oninput = cnt; paint(); cnt();
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#avSend').onclick = async () => {
        if (!stars) { toast('Choisis une note de 1 à 5 étoiles.'); return; }
        const a = { stars, text: ta.value.trim().slice(0, 280), name: shortName(me.name).slice(0, 40), groupName: String(groupName() || '').slice(0, 60), ok: sh.querySelector('#avOk').checked, at: Date.now() };
        try { await Store.saveAvis(a); ls.set(AVIS_K, { ...(ls.get(AVIS_K, {}) || {}), given: 1 }); closeSheet(); toast('Merci ! Ton avis est envoyé.'); render(); }
        catch (e) { toast('Envoi impossible : ' + e.message); }
      };
    });
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-avis],[data-avislater]'); if (!t) return;
    if (t.hasAttribute('data-avis')) { avisSheet(); return; }
    ls.set(AVIS_K, { ...(ls.get(AVIS_K, {}) || {}), later: Date.now() }); render();
  });
  // ==== src/commun/retour.js ====
  // ---------------- Boucle de retour : idées → équipe (console HoldingAI) → réponse et nouveautés dans l'app, sondage éclair ----------------
  const RETOUR_API = MARQUE.api + '/api/retour';
  const R = { idees: [], nouveautes: [], sondageDernier: null, charge: false, sondage: null };
  const JOUR = 864e5;
  const STATUT_IDEE = { recue: ['Reçue', ''], etudiee: ['À l’étude', 'etude'], prevue: ['Prévue', 'prevue'], faite: ['Faite ✓', 'faite'], non: ['Pas pour l’instant', 'non'] };
  const TYPE_IDEE = { idee: ['💡', 'Une idée'], probleme: ['🐞', 'Un problème'], aime: ['❤️', 'J’aime'], autre: ['💬', 'Autre'] };
  const PLACE_IDEE = { idee: 'Ce serait pratique si…', probleme: 'Qu’est-ce qui accroche ? Sur quel écran ?', aime: 'Ce que tu aimes le plus…', autre: 'Ton message…' };
  const cleIdee = i => i.statut + '|' + (i.repondu || '');
  const vuKey = () => 'fanion.retour.' + (Store.uid || '');
  const vuR = () => ls.get(vuKey(), {}) || {};
  const noterVu = o => ls.set(vuKey(), { ...vuR(), ...o });
  async function retourApi(body) {
    const tok = Store.mode === 'cloud' && await Store.token(); if (!tok) throw new Error('Connexion requise.');
    const r = await fetch(RETOUR_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Erreur ' + r.status); return d;
  }
  async function chargerRetour() {
    if (Store.needLogin || Store.mode !== 'cloud') return;
    try { const d = await retourApi({ action: 'lire' }); Object.assign(R, { idees: d.idees || [], nouveautes: d.nouveautes || [], sondageDernier: d.sondageDernier, charge: true }); }
    catch (e) { return; }
    if (S.view === 'home' && !document.querySelector('#sheetWrap:not([hidden]), #welcome, .cd-fond')) render();
  }
  // Une seule carte à la fois en haut de l'accueil : réponse reçue, puis nouveauté, puis sondage éclair
  function carteRetourChoix() {
    if (!R.charge || Store.needLogin) return null;
    const vu = vuR(), vuI = vu.idees || {};
    const rep = R.idees.find(i => (i.reponse || ['prevue', 'faite', 'non'].includes(i.statut)) && vuI[i.id] !== cleIdee(i));
    if (rep) return { k: 'reponse', i: rep };
    const cree = Number(ls.get('fanion.premiereVisite', 0)) || (ls.set('fanion.premiereVisite', Date.now()), Date.now());
    const depuis = Math.max(cree, Number(vu.nv || 0));
    const nv = R.nouveautes.find(n => new Date(n.cree).getTime() > depuis);
    if (nv) return { k: 'nouveaute', n: nv };
    if (R.sondage) return { k: 'sondage' };
    // « Recommanderiez-vous… » : seulement quand la personne s'est vraiment servie de l'app (Francois, 9 décembre 2026) :
    // au moins 3 semaines depuis sa première visite, l'app ouverte au moins 6 jours différents, et ce que le sport demande
    // en plus (SPORT.assezUtilise : au golf, au moins 2 parties terminées)
    const auj = new Date().toISOString().slice(0, 10), jours = ls.get('fanion.joursUtilises', []) || [];
    if (!jours.includes(auj)) { jours.push(auj); ls.set('fanion.joursUtilises', jours.slice(-60)); }
    if (Date.now() - cree < 21 * JOUR || jours.length < 6 || (SPORT.assezUtilise && !SPORT.assezUtilise())) return null;
    const dernier = Math.max(new Date(R.sondageDernier || 0).getTime(), Number(vu.sondage || 0));
    if (Date.now() - dernier >= 90 * JOUR && Date.now() - Number(vu.sondagePlusTard || 0) >= 14 * JOUR) return { k: 'sondage' };
    return null;
  }
  function retourCarte() {
    const c = carteRetourChoix(); if (!c) return '';
    if (c.k === 'reponse') {
      const i = c.i, [mot] = STATUT_IDEE[i.statut] || STATUT_IDEE.recue;
      return `<section class="card retour-carte"><b>${i.statut === 'faite' ? '🎉 Ton idée est en ligne !' : '💬 L’équipe t’a répondu'}</b>
        <p class="note">Tu as écrit : « ${esc(i.texte.length > 140 ? i.texte.slice(0, 140) + '…' : i.texte)} » · <b>${esc(mot)}</b></p>
        ${i.reponse ? `<p>${esc(i.reponse)}</p>` : ''}
        <div class="row"><button class="btn small" type="button" data-retour="vu-idee" data-id="${esc(i.id)}">Merci !</button><button class="btn ghost small" type="button" data-idee>Voir mes envois</button></div></section>`;
    }
    if (c.k === 'nouveaute') {
      const n = c.n;
      return `<section class="card retour-carte"><b>✨ Nouveau : ${esc(n.titre)}</b>${n.texte ? `<p>${esc(n.texte)}</p>` : ''}
        <div class="row"><button class="btn small" type="button" data-retour="vu-nv" data-t="${new Date(n.cree).getTime()}">Super</button><button class="btn ghost small" type="button" data-idee>Proposer une idée</button></div></section>`;
    }
    if (!R.sondage) return `<section class="card retour-carte"><b>Recommanderais-tu ${APP} à ${SPORT.amiJoueur} ?</b>
        <p class="note">0 = pas du tout, 10 = sans hésiter. Une seule question.</p>
        <div class="nps" role="group" aria-label="Note de 0 à 10">${Array.from({ length: 11 }, (_, n) => `<button type="button" class="nps-n" data-note="${n}">${n}</button>`).join('')}</div>
        <div class="row"><button class="linkbtn" type="button" data-retour="sondage-plus-tard">Plus tard</button></div></section>`;
    const n = R.sondage.note, q = n >= 9 ? 'Merci ! Qu’est-ce que tu aimes le plus ?' : n >= 7 ? (SG() ? 'Merci ! Qu’est-ce qui le rendrait parfait pour tes parties ?' : 'Merci ! Qu’est-ce qui le rendrait parfait pour ton groupe ?') : 'Merci de ta franchise. Qu’est-ce qui accroche le plus ?';
    return `<section class="card retour-carte"><b>${esc(q)}</b>
        <textarea id="sondageRaison" rows="3" maxlength="2000" placeholder="Facultatif, mais ça nous aide beaucoup"></textarea>
        <div class="row"><button class="btn small" type="button" data-retour="sondage-envoyer">Envoyer</button><button class="linkbtn" type="button" data-retour="sondage-passer">Passer</button></div></section>`;
  }
  async function finirSondage(raison) {
    const n = R.sondage.note; R.sondage = null; noterVu({ sondage: Date.now() });
    retourApi({ action: 'sondage', note: n, raison: raison || null, groupe: groupName() }).catch(() => { });
    if (raison) envoyerIdee({ type: n >= 9 ? 'aime' : n <= 6 ? 'probleme' : 'idee', texte: raison, source: 'sondage' }).catch(() => { });
    render();
    if (n >= 9) openSheet(`<h3>Merci, ça fait vraiment plaisir !</h3><p>Tu connais ${SPORT.autreGroupe} qui court après ses joueurs ? Envoie-lui ton lien : c’est gratuit pour ${SPORT.gratuitPour}${meId() === ownerId() ? ', et tu obtiens 5 $ de rabais sur ta prochaine saison s’il passe au forfait Groupe' : ''}.</p>
      <div class="sheet-actions"><button class="btn" data-refshare type="button">Partager mon lien</button><button class="btn ghost" data-close type="button">Plus tard</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; sh.querySelector('[data-refshare]').addEventListener('click', () => setTimeout(closeSheet, 300)); });
    else toast('Merci ! Ta réponse est bien reçue. L’équipe la lit.');
  }
  // Demande d'ajout (terrain, jeu, format de compétition) : part dans la console de L'Établi pour approbation
  function demanderAjout(quoi, titre, details) {
    return envoyerIdee({ type: 'autre', texte: `Demande d’ajout · ${quoi} : ${titre}${details ? '\n' + details : ''}`.slice(0, 1900), contact: true, source: 'demande-ajout' });
  }
  async function envoyerIdee({ type, texte, contact, source }) {
    const me = (S.players || []).find(p => p.id === meId());
    // Envoyée depuis le bêta (beta.lefanion.ai) : notée « beta » dans la console
    const d = await retourApi({ action: 'idee', type, texte, contact: !!contact, source: source || (location.hostname.startsWith('beta.') ? 'beta' : undefined), prenom: firstName((me && me.name) || ls.get('pelland.me', '')), groupe: groupName(), ecran: S.view, appareil: navigator.userAgent.slice(0, 160) });
    if (d.idee) R.idees.unshift(d.idee);
    return d;
  }
  function ideeSheet(type0) {
    let type = type0 || 'idee';
    const mesEnvois = () => R.idees.length ? `<h4 class="idee-h">Tes envois</h4><ul class="idee-liste">${R.idees.map(i => {
      const [mot, cls] = STATUT_IDEE[i.statut] || STATUT_IDEE.recue;
      return `<li><div class="idee-tete"><span>${(TYPE_IDEE[i.type] || TYPE_IDEE.autre)[0]} ${esc(new Date(i.cree).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }))}</span><span class="idee-statut ${cls}">${esc(mot)}</span></div>
        <p>${esc(i.texte)}</p>${i.reponse ? `<p class="idee-rep"><b>Réponse de l’équipe :</b> ${esc(i.reponse)}</p>` : ''}</li>`;
    }).join('')}</ul>` : '';
    openSheet(`<h3>Une idée ? Une question ?</h3>
      <p class="note">Ça va directement à l’équipe ${MARQUE.duNom}. On lit tout, et la réponse s’affiche ici, dans l’app.</p>
      <div class="seg idee-types">${Object.entries(TYPE_IDEE).map(([k, [ic, mot]]) => `<button type="button" data-itype="${k}" aria-pressed="${k === type}"><b>${ic}</b><small>${esc(mot)}</small></button>`).join('')}</div>
      <label class="fld"><span class="sr-only">Ton message</span><textarea id="ideeTexte" rows="4" maxlength="2000" placeholder="${esc(PLACE_IDEE[type])}"></textarea></label>
      <label class="av-ok"><input type="checkbox" id="ideeContact"><span>L’équipe peut me texter pour en parler.</span></label>
      <div class="sheet-actions"><button class="btn" id="ideeGo" type="button">Envoyer</button><button class="btn ghost" data-close type="button">Fermer</button></div>
      <div id="ideeMiennes">${mesEnvois()}</div>`, sh => {
      const ta = sh.querySelector('#ideeTexte');
      sh.querySelectorAll('[data-itype]').forEach(b => b.onclick = () => { type = b.dataset.itype; sh.querySelectorAll('[data-itype]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); ta.placeholder = PLACE_IDEE[type]; });
      sh.querySelector('[data-close]').onclick = closeSheet;
      const go2 = sh.querySelector('#ideeGo');
      go2.onclick = async () => {
        const texte = ta.value.trim(); if (texte.length < 2) { toast('Écris quelques mots.'); ta.focus(); return; }
        go2.disabled = true;
        try { await envoyerIdee({ type, texte, contact: sh.querySelector('#ideeContact').checked }); }
        catch (e) { go2.disabled = false; toast('Envoi impossible : ' + e.message); return; }
        go2.disabled = false; ta.value = ''; sh.querySelector('#ideeContact').checked = false;
        sh.querySelector('#ideeMiennes').innerHTML = mesEnvois();
        toast(type === 'aime' ? 'Merci ! Ça fait vraiment plaisir à l’équipe.' : 'Merci ! C’est bien reçu. Tu verras notre réponse ici.');
      };
      // Ouvrir la liste vaut lecture des réponses
      const vu = vuR().idees || {}; R.idees.forEach(i => { vu[i.id] = cleIdee(i); }); noterVu({ idees: vu });
      if (!R.charge) chargerRetour().then(() => { const m = sh.querySelector('#ideeMiennes'); if (m) m.innerHTML = mesEnvois(); });
    });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const t = e.target.closest('[data-idee]'); if (t) { e.preventDefault(); if (window.Aide) Aide.ouvrir('idee'); else ideeSheet(); return; }   // la fenêtre commune aide.js (connexion requise, 7 décembre 2026)
    const nb = e.target.closest('.retour-carte [data-note]'); if (nb) { R.sondage = { note: Number(nb.dataset.note) }; render(); setTimeout(() => { const x = document.getElementById('sondageRaison'); if (x) x.focus(); }, 60); return; }
    const b = e.target.closest('[data-retour]'); if (!b) return;
    const g = b.dataset.retour;
    if (g === 'vu-idee') { const i = R.idees.find(x => x.id === b.dataset.id); const vu = vuR().idees || {}; if (i) vu[i.id] = cleIdee(i); noterVu({ idees: vu }); }
    else if (g === 'vu-nv') noterVu({ nv: Number(b.dataset.t) });
    else if (g === 'sondage-plus-tard') noterVu({ sondagePlusTard: Date.now() });
    else if (g === 'sondage-envoyer') { finirSondage((document.getElementById('sondageRaison') || {}).value || ''); return; }
    else if (g === 'sondage-passer') { finirSondage(''); return; }
    render();
  });
  // ==== src/commun/parrainage.js ====
  // ---------------- Parrainage : le propriétaire partage son lien ; les groupes créés avec ce lien sont comptés ----------------
  function refLink(code) { return location.origin + location.pathname + '?ref=' + encodeURIComponent(code || Store.gid); }
  function referralCard() {
    if (Store.needLogin || !meId() || meId() !== ownerId()) return '';
    const mine = (S.groups || []).filter(g => g.ref === Store.gid), paid = mine.filter(g => planOf(g).paid && !planOf(g).ouvert && g.id !== 'pelland').length;
    return `<section class="card referral"><h3>Parraine un autre groupe</h3>
      <p>Pour chaque groupe qui s’inscrit avec ton lien et passe au forfait Groupe, <b>tu obtiens 5 $ de rabais sur ta prochaine saison</b>. Les rabais s’additionnent.</p>
      <div class="ref-stats"><span><b>${mine.length}</b> groupe${mine.length > 1 ? 's' : ''} inscrit${mine.length > 1 ? 's' : ''}</span><span><b>${paid}</b> au forfait Groupe</span></div>
      <div class="row"><button class="btn small" data-refshare type="button">Partager mon lien</button><button class="btn ghost small" data-refcopy type="button">Copier</button></div></section>`;
  }
  document.addEventListener('click', async e => {
    const t = e.target.closest && e.target.closest('[data-refshare],[data-refcopy]'); if (!t) return;
    const url = refLink(), text = SPORT.parrainage(APP);
    if (t.hasAttribute('data-refshare') && navigator.share) { try { await navigator.share({ title: APP, text, url }); } catch (x) { } return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast('Lien copié.'); } catch (x) { openSheet(`<h3>Ton lien</h3><p class="note">Copie-le :</p><input type="text" readonly value="${esc(url)}" onclick="this.select()"><div class="sheet-actions"><button class="btn" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; }); }
  });
  // ==== src/commun/viral.js ====
  // ---------------- Effet viral : chaque joueur invité peut lancer son propre groupe, gratuit ----------------
  // Montré aux membres qui ne sont pas propriétaires d'un groupe (à l'accueil, et à la fin d'une partie).
  function ownsAGroup() { const me = meId(); return (!!me && me === ownerId()) || Store.myGroups().some(x => x.owner); }
  function viralCard(where) {
    if (ownsAGroup() || Store.needLogin) return '';
    if (where === 'home' && (ls.get('pelland.viral.hide', 0) || 0) > Date.now()) return '';
    return `<section class="card viral"><div class="viral-flag" aria-hidden="true"><svg width="26" height="26" viewBox="${MARQUE.logoVue}">${MARQUE.logo}</svg></div>
      <div><h3>Toi aussi, organise ta gang</h3>
      <p>${SG() ? 'Invite tes propres joueurs' : 'Crée ton propre groupe'} en une minute : ${SPORT.atouts}. <b>${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre ? SPORT.offre.court : 'Gratuit pour 4 joueurs.'}</b></p>
      <div class="row"><button class="btn small" data-viral type="button">${SG() ? 'Organiser mes parties' : 'Créer mon groupe'}</button>${where === 'home' ? '<button class="btn ghost small" data-viralhide type="button">Plus tard</button>' : ''}</div>
      ${SG() ? '<p class="note">Tu gardes les invitations que tu reçois déjà.</p>' : `<p class="note">Tu restes dans « ${esc(groupName())} » : passe d’un groupe à l’autre à l’accueil.</p>`}</div></section>`;
  }
  function myPhone() { const me = (S.players || []).find(p => p.id === meId()); return (me && me.phone) || ''; }
  function newGroupSheet() {
    openSheet(`<h3>${SG() ? 'Organiser mes parties' : 'Créer un groupe'}</h3>
      ${SG() ? '' : '<label>Nom du groupe<input id="vgName" type="text" autocapitalize="sentences" placeholder="ex. Les lève-tôt du samedi"></label>'}
      <label>Ton prénom et nom<input id="vgMe" type="text" autocapitalize="words" value="${esc(ls.get('pelland.me', '') || '')}"></label>
      <p class="note" id="vgMsg">${SG() ? 'Ajoute ensuite tes joueurs dans Mes joueurs ; ils reçoivent l’invitation par texto. Tu gardes les invitations que tu reçois déjà. ' + (SPORT.ouvert ? SPORT.ouvert.court : 'Gratuit jusqu’à 4 joueurs.') : 'Même compte et même mot de passe : tu passeras d’un groupe à l’autre à l’accueil. Ajoute ensuite tes joueurs dans Joueurs ; ils reçoivent l’invitation par texto. Gratuit jusqu’à 4 joueurs.'}</p>
      <div class="row"><button class="btn small" id="vgGo" type="button">${SG() ? 'Commencer' : 'Créer le groupe'}</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      const b = sh.querySelector('#vgGo');
      // Déjà un groupe gratuit : on le dit tout de suite, avec le passage au forfait Groupe
      Store.groupeGratuit().then(g => { if (!g || !sh.isConnected) return; b.disabled = true;
        sh.querySelector('#vgMsg').innerHTML = `<b>Avec le forfait Gratuit, tu as droit à un groupe de 4 joueurs.</b> Tu as déjà « ${esc(g.name)} ». Passe-le au forfait Groupe (jusqu’à 16 joueurs) pour créer un autre groupe, ou supprime-le dans Mon compte. <a class="linkbtn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait Groupe</a>`; }).catch(() => { });
      b.onclick = async () => {
        const msg = sh.querySelector('#vgMsg'); b.disabled = true; msg.textContent = 'Création…';
        try { await Store.createGroup(sh.querySelector('#vgName') ? sh.querySelector('#vgName').value : '', sh.querySelector('#vgMe').value, Store.gid); ls.set('pelland.lastGame', null); location.href = location.pathname; }
        catch (e) { msg.textContent = e.message; b.disabled = false; }
      };
      setTimeout(() => { const i = sh.querySelector('#vgName') || sh.querySelector('#vgMe'); if (i) i.focus(); }, 50);
    });
  }
  function rememberCurrent() { if (!Store.needLogin && meId()) Store.rememberGroup(Store.gid, groupName(), meId(), ls.get('pelland.me', ''), meId() === ownerId()); }
  async function switchGroupSheet() {
    let l = [];
    try { l = (await Store.myPlayers()).map(p => ({ gid: p.groupId || 'pelland', playerId: p.id, playerName: p.name, name: ((S.groups || []).find(g => g.id === (p.groupId || 'pelland')) || {}).name || p.groupId })); } catch (e) { }
    if (!l.length) l = Store.myGroups();
    openSheet(`<h3>Mes groupes</h3>
      <div class="pick-list">${l.map((x, i) => `<button class="btn ${x.gid === Store.gid ? '' : 'ghost'} small" data-gsw="${i}" type="button" ${x.gid === Store.gid ? 'disabled' : ''}>${esc(x.name)}${x.gid === Store.gid ? ' · actuel' : ''}</button>`).join('')}</div>
      <p class="note" id="gswMsg">Les groupes où ton cellulaire est inscrit. Touches-en un pour y passer.</p>
      <div class="row"><button class="btn ghost small" data-viral type="button">Créer un autre groupe</button><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-gsw]').forEach(b => b.onclick = async () => {
        const msg = sh.querySelector('#gswMsg'); msg.textContent = 'Changement…';
        try { await Store.switchGroup(l[+b.dataset.gsw]); ls.set('pelland.lastGame', null); location.href = location.pathname; }
        catch (e) { msg.textContent = e.message; }
      });
    });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-typepartie]'); if (!t) return; e.preventDefault(); MODULE.nouvellePartie(); });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-viral],[data-viralhide],#switchGroup'); if (!t) return;
    e.preventDefault();
    if (t.id === 'switchGroup') return go('compte');
    if (t.hasAttribute('data-viralhide')) { ls.set('pelland.viral.hide', Date.now() + 30 * 864e5); return render(); }
    closeSheet();
    // Forfait Gratuit = un seul groupe : un deuxième groupe demande le forfait Groupe, comme un 5e joueur
    Store.groupeGratuit().then(g => g ? deuxiemeGroupeSheet(g) : newGroupSheet()).catch(() => newGroupSheet());
  });
  // ==== src/golf/aide.js ====
  // ---------------- Petit « i » d'explication ----------------
  const info = key => `<button type="button" class="info" data-info="${key}" aria-label="Explication">i</button>`;
  const HELP = {
    handicap: ['Handicap', ['Hcp de parcours = index × slope ÷ 113 + (évaluation − normale), arrondi. Il dépend du tertre choisi.', 'Bas handicap : le meilleur joue à 0 et les autres reçoivent la différence (ex. 12 − 7 = 5 coups).', 'Full handicap : chacun reçoit son Hcp au complet.', 'Les coups se placent d’abord sur les trous les plus difficiles (handicap 1, 2, 3…). Au-delà de 18, un 2e coup.']],
    argent: ['L’argent de la game à Pelland', ['La game commence à : le montant de départ, gagné par l’équipe qui mène à la fin.', 'À chaque revirement : ajouté chaque fois que l’équipe qui mène perd son avance (retour à égalité ou l’autre passe devant).', 'Par point net : multiplié par l’écart de points à la fin.', 'Chaque normale 3 : gagné par l’équipe qui a la skin et fait la normale ; sinon reporté à la normale 3 suivante.', 'Tous les montants sont par joueur.']],
    equipes: ['Les équipes', ['Meilleur + Pire : le plus bas index joue avec le plus haut, les deux du milieu ensemble.', 'Le meilleur joueur est toujours chez les Rouges.', 'Je choisis : vous décidez qui joue avec qui.']],
    game: ['La game commence à', ['Le montant de départ, par joueur. L’équipe qui mène à la fin du parcours le gagne.']],
    par3now: ['Les pars 3 sont à', ['Le montant en jeu à la prochaine normale 3, par joueur.', 'L’équipe qui a la skin et fait la normale le gagne. Sinon, il est reporté et s’ajoute à la normale 3 suivante.']],
    revirement: ['À chaque revirement', ['Un revirement, c’est quand l’équipe qui mène perd son avance : quand les points reviennent à égalité (à zéro) ou quand l’autre équipe passe devant. Chaque revirement ajoute ce montant à la game, par joueur.', 'La case montre le montant par revirement et le nombre de revirements jusqu’ici.']],
    meneurs: ['Meneurs', ['L’équipe en avance et son écart en points nets.', 'Gain par joueur en ce moment = la game + les revirements + les normales 3 (gagnées moins perdues) + l’écart × le montant par point.']],
    press: ['Press et reroll', ['Avant le départ d’un trou, l’équipe en déficit peut presser : les points du trou comptent double.', 'L’autre équipe peut alors répondre par un reroll : les points comptent quatre fois.', 'Le responsable touche le bouton Press du trou. Oublié ? On peut le toucher après les scores : revenez au trou avec ‹ et touchez Press, ou retirez-la avec Pressé ✓.']],
  };
  function showInfo(key) {
    let t, lines;
    if (key.startsWith('jeu-perso')) { const c = key === 'jeu-perso' ? (S.game || {}).custom : jeuOf(key.slice(4)); if (!c) return; t = c.name || 'Jeu maison'; lines = [...persoLines(c), gainRule({ format: 'perso', custom: c, players: [], perPoint: c.pp }) + '.']; }
    else if (key.startsWith('jeu-')) { const g = GAMES_INFO.find(x => x.f === key.slice(4)); if (!g) return; t = L.FORMATS[g.f]; lines = [g.who, ...g.rules, ...g.money.map(m => 'Argent : ' + m)]; }
    else if (HELP[key]) [t, lines] = HELP[key]; else return;
    // Un jeu qui a une animation : l'animation, avec l'explication dessous
    const fa = key.startsWith('jeu-') && typeof ANIMS_JEUX !== 'undefined' && ANIMS_JEUX[key.slice(4)];
    if (fa) return animer(fa, `<span class="info-i" hidden></span><div class="info-jeu"><div class="lbl">L’explication</div><ul class="info-list">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`);
    openSheet(`<span class="info-i" hidden></span><h3>${esc(t)}</h3><ul class="info-list">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="sheet-actions"><button class="btn" data-close type="button">Compris</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-info]'); if (!b) return; e.preventDefault(); e.stopPropagation(); showInfo(b.dataset.info); }, true);
  // ==== src/golf/comprendre.js ====
  // ---------------- Comprendre en une minute (schémas pas à pas des jeux et des compétitions) ----------------
  // Généré à partir des fiches « explication-visuelle » ; le même composant est sur le site (site/comprendre/).
  const COMPRENDRE = {
    jeux: "<div class=\"pas-piliers\">\n  <div class=\"pas-pilier\"><span>Le but</span><b>Pourquoi on fait ça</b><p>Mettre du piquant dans la partie du samedi et garder tout le monde dans le coup jusqu’au 18e, même entre niveaux différents.</p></div>\n  <div class=\"pas-pilier o\"><span>L’objectif</span><b>Ce qu’on vise</b><p>Selon le jeu : gagner plus de trous, de points ou de skins que les autres. Le compte final décide qui doit quoi.</p></div>\n  <div class=\"pas-pilier m\"><span>Le moyen</span><b>Comment on y arrive</b><p>Chaque score devient un score net avec les coups de handicap, puis le jeu le compte, trou par trou.</p></div>\n</div><div class=\"pas\" id=\"pas-jeux\">\n  <figure class=\"pas-scene\">\n    <svg viewBox=\"0 0 400 260\" role=\"img\" aria-label=\"Un trou de la game à Pelland, compté étape par étape\"><defs><marker id=\"jeux-encre\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-encre\"/></marker><marker id=\"jeux-bleu\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-bleu\"/></marker><marker id=\"jeux-corail\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-corail\"/></marker><marker id=\"jeux-vert\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-vert\"/></marker><marker id=\"jeux-or\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-or\"/></marker><marker id=\"jeux-ciel\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-ciel\"/></marker><marker id=\"jeux-gris\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-gris\"/></marker><marker id=\"jeux-rouge\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-rouge\"/></marker></defs>\n  <rect x=\"0\" y=\"0\" width=\"400\" height=\"260\" rx=\"18\" class=\"f-vertBg\" opacity=\".45\"/>\n<g class=\"calque actif\" data-i=\"0\"><rect x=\"14\" y=\"12\" width=\"372\" height=\"26\" rx=\"13\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab\" x=\"200\" y=\"29.5\" text-anchor=\"middle\">4 joueurs, en équipes de deux → la game à Pelland</text></g><g class=\"calque\" data-i=\"1\"><text class=\"lab petit\" x=\"104\" y=\"52\" text-anchor=\"middle\">Les Rouges</text><text class=\"lab petit\" x=\"296\" y=\"52\" text-anchor=\"middle\">Les Bleus</text>\n   <rect x=\"14\" y=\"58\" width=\"86\" height=\"36\" rx=\"10\" class=\"f-rougeBg s-rouge t-fin\"/>\n     <text class=\"lab\" x=\"24\" y=\"74\">Marc</text><rect x=\"106\" y=\"58\" width=\"86\" height=\"36\" rx=\"10\" class=\"f-rougeBg s-rouge t-fin\"/>\n     <text class=\"lab\" x=\"116\" y=\"74\">Luc</text><rect x=\"208\" y=\"58\" width=\"86\" height=\"36\" rx=\"10\" class=\"f-cielBg s-ciel t-fin\"/>\n     <text class=\"lab\" x=\"218\" y=\"74\">Éric</text><rect x=\"300\" y=\"58\" width=\"86\" height=\"36\" rx=\"10\" class=\"f-cielBg s-ciel t-fin\"/>\n     <text class=\"lab\" x=\"310\" y=\"74\">Paul</text></g><g class=\"calque\" data-i=\"2\"><rect x=\"58\" y=\"78\" width=\"36\" height=\"12\" rx=\"6\" class=\"f-carte s-rouge t-fin\"/>\n     <text class=\"lab petit\" x=\"76\" y=\"87.5\" text-anchor=\"middle\">net 4</text><rect x=\"150\" y=\"78\" width=\"36\" height=\"12\" rx=\"6\" class=\"f-carte s-rouge t-fin\"/>\n     <text class=\"lab petit\" x=\"168\" y=\"87.5\" text-anchor=\"middle\">net 6</text><rect x=\"252\" y=\"78\" width=\"36\" height=\"12\" rx=\"6\" class=\"f-carte s-ciel t-fin\"/>\n     <text class=\"lab petit\" x=\"270\" y=\"87.5\" text-anchor=\"middle\">net 5</text><rect x=\"344\" y=\"78\" width=\"36\" height=\"12\" rx=\"6\" class=\"f-carte s-ciel t-fin\"/>\n     <text class=\"lab petit\" x=\"362\" y=\"87.5\" text-anchor=\"middle\">net 5</text><text class=\"lab petit\" x=\"200\" y=\"106\" text-anchor=\"middle\">net = score − coups de handicap reçus</text></g><g class=\"calque\" data-i=\"3\"><rect x=\"14\" y=\"112\" width=\"372\" height=\"60\" rx=\"12\" class=\"f-carte s-bleu t-fin\"/>\n   <text class=\"lab\" x=\"26\" y=\"128\">Trou 7, normale 4</text>\n   <text class=\"lab petit\" x=\"26\" y=\"142\">Marc, plus bas net : +2 Rouges</text>\n   <text class=\"lab petit\" x=\"26\" y=\"154\">Luc, plus haut net : +2 Bleus</text>\n   <text class=\"lab petit\" x=\"26\" y=\"166\">Skin de Marc, normale au brut : +1 Rouges</text>\n   <line x1=\"290\" y1=\"120\" x2=\"290\" y2=\"164\" class=\"s-gris t-fin\"/>\n   <text class=\"lab gros\" x=\"338\" y=\"138\" text-anchor=\"middle\">3 à 2</text>\n   <text class=\"lab petit\" x=\"338\" y=\"156\" text-anchor=\"middle\">pour les Rouges</text></g><g class=\"calque\" data-i=\"4\"><rect x=\"14\" y=\"180\" width=\"372\" height=\"24\" rx=\"12\" class=\"f-orBg s-or t-fin\"/>\n  <text class=\"lab\" x=\"200\" y=\"196.5\" text-anchor=\"middle\">Si les Bleus avaient pressé : trou double → 6 à 4</text></g><g class=\"calque\" data-i=\"5\"><rect x=\"14\" y=\"212\" width=\"372\" height=\"36\" rx=\"12\" class=\"f-corailBg s-corail t-fin\"/>\n   <text class=\"lab\" x=\"200\" y=\"227\" text-anchor=\"middle\">Au 19e : game 10 $ + 5 $ par revirement</text>\n   <text class=\"lab petit\" x=\"200\" y=\"242\" text-anchor=\"middle\">+ 1 $ par point d’écart + normales 3, par joueur</text></g></svg>\n    <div class=\"pas-bar\"><div class=\"pas-points\"><i class=\"on\"></i><i></i><i></i><i></i><i></i><i></i></div><button class=\"pas-btn\" type=\"button\">Étape suivante</button></div>\n  </figure>\n  <ol class=\"pas-etapes\"><li><button type=\"button\" class=\"pas-etape actif\" data-i=\"0\"><span class=\"n\">1</span><span><b>Choisir le jeu</b><span>Selon le nombre : à 4 en équipes, la game à Pelland, le Nassau, le Vegas ou le Best Ball. Équipes qui changent : Sixes ou Wolf. Chacun pour soi : les skins, ou le 9 points à trois.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"1\"><span class=\"n\">2</span><span><b>Former les équipes</b><span>Les deux meilleurs index ne jouent pas ensemble. Le plus courant : le meilleur avec le moins bon, les deux du milieu ensemble.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"2\"><span class=\"n\">3</span><span><b>Passer au net</b><span>Chacun reçoit ses coups de handicap, placés d’abord sur les trous les plus difficiles. C’est ce qui permet à un débutant de battre un bon joueur.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"3\"><span class=\"n\">4</span><span><b>Compter le trou</b><span>Le jeu décide comment. À la game à Pelland : le plus bas net rapporte 2 points, le plus haut net en donne 2, et la skin vaut 1 point.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"4\"><span class=\"n\">5</span><span><b>Les extras</b><span>Press (le trou compte double), reroll (quatre fois), oiselets, revirements : on les choisit avant le départ, avec les montants.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"5\"><span class=\"n\">6</span><span><b>Le compte au 19e</b><span>L’app additionne tout et dit ce que chacun doit ou gagne, par joueur. Vous réglez entre amis.</span></span></button></li></ol>\n</div>",
    competitions: "<div class=\"pas-piliers\">\n  <div class=\"pas-pilier\"><span>Le but</span><b>Pourquoi on fait ça</b><p>Donner à la gang sa grande journée : du monde de tous les niveaux, des matchs serrés et un vrai gagnant dans chaque classe.</p></div>\n  <div class=\"pas-pilier o\"><span>L’objectif</span><b>Ce qu’on vise</b><p>Finir en tête de sa classe : le plus de matchs gagnés, le plus de points ou le plus bas total, selon le format.</p></div>\n  <div class=\"pas-pilier m\"><span>Le moyen</span><b>Comment on y arrive</b><p>Des équipes réparties en classes, un handicap ajusté au format et chaque équipe qui entre ses scores sur son téléphone.</p></div>\n</div><div class=\"pas\" id=\"pas-comp\">\n  <figure class=\"pas-scene\">\n    <svg viewBox=\"0 0 400 260\" role=\"img\" aria-label=\"Un membre-membre Stableford : des équipes aux classes, puis au classement\"><defs><marker id=\"comp-encre\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-encre\"/></marker><marker id=\"comp-bleu\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-bleu\"/></marker><marker id=\"comp-corail\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-corail\"/></marker><marker id=\"comp-vert\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-vert\"/></marker><marker id=\"comp-or\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-or\"/></marker><marker id=\"comp-ciel\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-ciel\"/></marker><marker id=\"comp-gris\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-gris\"/></marker><marker id=\"comp-rouge\" viewBox=\"0 0 10 10\" refX=\"7\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M1 1 9 5 1 9z\" class=\"f-rouge\"/></marker></defs>\n  <rect x=\"0\" y=\"0\" width=\"400\" height=\"260\" rx=\"18\" class=\"f-orBg\" opacity=\".45\"/>\n<g class=\"calque actif\" data-i=\"0\"><rect x=\"14\" y=\"12\" width=\"372\" height=\"26\" rx=\"13\" class=\"f-carte s-bleu t-fin\"/>\n   <text class=\"lab\" x=\"200\" y=\"29.5\" text-anchor=\"middle\">Membre-membre Stableford · équipes de 2</text></g><g class=\"calque\" data-i=\"1\"><rect x=\"14\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"42.5\" y=\"64\" text-anchor=\"middle\">Éq. 1 · 9</text><rect x=\"77\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"105.5\" y=\"64\" text-anchor=\"middle\">Éq. 2 · 24</text><rect x=\"140\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"168.5\" y=\"64\" text-anchor=\"middle\">Éq. 3 · 14</text><rect x=\"203\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"231.5\" y=\"64\" text-anchor=\"middle\">Éq. 4 · 6</text><rect x=\"266\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"294.5\" y=\"64\" text-anchor=\"middle\">Éq. 5 · 19</text><rect x=\"329\" y=\"50\" width=\"57\" height=\"20\" rx=\"10\" class=\"f-carte s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"357.5\" y=\"64\" text-anchor=\"middle\">Éq. 6 · 28</text><text class=\"lab petit\" x=\"200\" y=\"82\" text-anchor=\"middle\">le chiffre : handicap d’équipe</text></g><g class=\"calque\" data-i=\"2\"><rect x=\"14\" y=\"86\" width=\"116\" height=\"82\" rx=\"12\" class=\"f-carte s-bleu t-fin\"/>\n    <text class=\"lab\" x=\"72\" y=\"103\" text-anchor=\"middle\">Classe A</text>\n    <rect x=\"22\" y=\"112\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"64\" y=\"126\" text-anchor=\"middle\">Éq. 4 · 6</text><rect x=\"22\" y=\"138\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"64\" y=\"152\" text-anchor=\"middle\">Éq. 1 · 9</text><rect x=\"142\" y=\"86\" width=\"116\" height=\"82\" rx=\"12\" class=\"f-carte s-bleu t-fin\"/>\n    <text class=\"lab\" x=\"200\" y=\"103\" text-anchor=\"middle\">Classe B</text>\n    <rect x=\"150\" y=\"112\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"192\" y=\"126\" text-anchor=\"middle\">Éq. 3 · 14</text><rect x=\"150\" y=\"138\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"192\" y=\"152\" text-anchor=\"middle\">Éq. 5 · 19</text><rect x=\"270\" y=\"86\" width=\"116\" height=\"82\" rx=\"12\" class=\"f-carte s-bleu t-fin\"/>\n    <text class=\"lab\" x=\"328\" y=\"103\" text-anchor=\"middle\">Classe C</text>\n    <rect x=\"278\" y=\"112\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"320\" y=\"126\" text-anchor=\"middle\">Éq. 6 · 28</text><rect x=\"278\" y=\"138\" width=\"84\" height=\"20\" rx=\"10\" class=\"f-bleuBg s-bleu t-fin\"/>\n  <text class=\"lab petit\" x=\"320\" y=\"152\" text-anchor=\"middle\">Éq. 2 · 24</text></g><g class=\"calque\" data-i=\"3\"><rect x=\"14\" y=\"176\" width=\"372\" height=\"22\" rx=\"11\" class=\"f-orBg s-or t-fin\"/>\n   <text class=\"lab\" x=\"200\" y=\"191.5\" text-anchor=\"middle\">Chacun joue à 85 % de son handicap de parcours</text></g><g class=\"calque\" data-i=\"4\"><rect x=\"112\" y=\"114\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"115.5\" y1=\"127\" x2=\"118.5\" y2=\"127\" class=\"s-encre t-fin\"/><rect x=\"112\" y=\"140\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"115.5\" y1=\"153\" x2=\"118.5\" y2=\"153\" class=\"s-encre t-fin\"/><rect x=\"240\" y=\"114\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"243.5\" y1=\"127\" x2=\"246.5\" y2=\"127\" class=\"s-encre t-fin\"/><rect x=\"240\" y=\"140\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"243.5\" y1=\"153\" x2=\"246.5\" y2=\"153\" class=\"s-encre t-fin\"/><rect x=\"368\" y=\"114\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"371.5\" y1=\"127\" x2=\"374.5\" y2=\"127\" class=\"s-encre t-fin\"/><rect x=\"368\" y=\"140\" width=\"10\" height=\"16\" rx=\"2.5\" class=\"f-carte s-encre t-fin\"/><line x1=\"371.5\" y1=\"153\" x2=\"374.5\" y2=\"153\" class=\"s-encre t-fin\"/><text class=\"lab petit\" x=\"200\" y=\"213\" text-anchor=\"middle\">chaque équipe entre ses scores sur son téléphone</text></g><g class=\"calque\" data-i=\"5\"><rect x=\"22\" y=\"112\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-vertBg s-vert t\"/>\n  <text class=\"lab petit\" x=\"72\" y=\"126\" text-anchor=\"middle\">1. Éq. 4 · 37 pts</text><rect x=\"22\" y=\"138\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-carte s-gris t-fin\"/>\n  <text class=\"lab petit\" x=\"72\" y=\"152\" text-anchor=\"middle\">2. Éq. 1 · 35 pts</text><rect x=\"150\" y=\"112\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-vertBg s-vert t\"/>\n  <text class=\"lab petit\" x=\"200\" y=\"126\" text-anchor=\"middle\">1. Éq. 3 · 39 pts</text><rect x=\"150\" y=\"138\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-carte s-gris t-fin\"/>\n  <text class=\"lab petit\" x=\"200\" y=\"152\" text-anchor=\"middle\">2. Éq. 5 · 33 pts</text><rect x=\"278\" y=\"112\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-vertBg s-vert t\"/>\n  <text class=\"lab petit\" x=\"328\" y=\"126\" text-anchor=\"middle\">1. Éq. 6 · 36 pts</text><rect x=\"278\" y=\"138\" width=\"100\" height=\"20\" rx=\"10\" class=\"f-carte s-gris t-fin\"/>\n  <text class=\"lab petit\" x=\"328\" y=\"152\" text-anchor=\"middle\">2. Éq. 2 · 34 pts</text><rect x=\"14\" y=\"220\" width=\"372\" height=\"28\" rx=\"14\" class=\"f-vertBg s-vert t-fin\"/>\n   <circle cx=\"34\" cy=\"234\" r=\"5\" class=\"f-vert\"/>\n   <text class=\"lab\" x=\"48\" y=\"238.5\">Classement en direct : il bouge à chaque score</text></g></svg>\n    <div class=\"pas-bar\"><div class=\"pas-points\"><i class=\"on\"></i><i></i><i></i><i></i><i></i><i></i></div><button class=\"pas-btn\" type=\"button\">Étape suivante</button></div>\n  </figure>\n  <ol class=\"pas-etapes\"><li><button type=\"button\" class=\"pas-etape actif\" data-i=\"0\"><span class=\"n\">1</span><span><b>Choisir le format</b><span>Dans la banque de compétitions : membre-membre (match play, Stableford ou en coups), membre-invité, scramble, coupe Ryder ou tableau à élimination.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"1\"><span class=\"n\">2</span><span><b>Former les équipes</b><span>Le plus souvent, des équipes de 2 (de 4 au scramble). L’app calcule le handicap de chaque équipe.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"2\"><span class=\"n\">3</span><span><b>Les classes</b><span>Les équipes sont réparties en classes A, B, C selon leur handicap d’équipe. On se mesure à des équipes de son niveau.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"3\"><span class=\"n\">4</span><span><b>Le handicap du format</b><span>Chaque format a son allocation : 90 % du handicap en match play, 85 % en Stableford et en coups, 25-20-15-10 % au scramble.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"4\"><span class=\"n\">5</span><span><b>Jouer et entrer les scores</b><span>Tout le monde est averti quand la compétition est créée. Le jour venu, chaque équipe entre ses scores sur son téléphone.</span></span></button></li><li><button type=\"button\" class=\"pas-etape\" data-i=\"5\"><span class=\"n\">6</span><span><b>Le classement en direct</b><span>Le classement de chaque classe bouge à chaque score, pour tous. À la fin, le classement final reste dans « Parties et compétitions jouées ».</span></span></button></li></ol>\n</div>"
  };
  function comprendreBloc(k, titre, sous) {
    return `<details class="card jeu comprendre"><summary><b>${titre}</b><span>${sous}</span></summary>${COMPRENDRE[k]}<p class="note">Toutes les explications, avec le lexique et une question pour vérifier : <a href="https://lefanion.ai/regles/${k === 'jeux' ? '' : 'competitions.html'}" target="_blank" rel="noopener">lefanion.ai</a></p></details>`;
  }
  // « Comprendre en une minute » : schéma pas à pas et question pour vérifier. Même code pour le site et l’app.
  (function () {
    function aller(pas, i) {
      var etapes = pas.querySelectorAll('.pas-etape'), n = etapes.length;
      pas.querySelectorAll('.calque').forEach(function (g) { var k = +g.getAttribute('data-i'); g.classList.toggle('actif', k === i); g.classList.toggle('vu', k < i); });
      etapes.forEach(function (e) { var k = +e.getAttribute('data-i'); e.classList.toggle('actif', k === i); e.classList.toggle('vue', k < i); });
      pas.querySelectorAll('.pas-points i').forEach(function (p, k) { p.classList.toggle('on', k === i); });
      var b = pas.querySelector('.pas-btn'); if (b) b.textContent = i >= n - 1 ? 'Recommencer' : 'Étape suivante';
      pas.setAttribute('data-cur', i);
    }
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.pas-btn, .pas-etape, .pas-quiz button') : null;
      if (!t) return;
      var quiz = t.closest('.pas-quiz');
      if (quiz) {
        var bonne = +quiz.getAttribute('data-bonne'), choisi = +t.getAttribute('data-i');
        quiz.querySelectorAll('button').forEach(function (x) { var k = +x.getAttribute('data-i'); x.classList.toggle('bon', k === bonne); x.classList.toggle('faux', k === choisi && k !== bonne); });
        var e = quiz.querySelector('.expl'); if (e) { e.hidden = false; e.setAttribute('data-texte', e.getAttribute('data-texte') || e.textContent); e.textContent = (choisi === bonne ? 'Exact ! ' : 'Pas tout à fait. ') + e.getAttribute('data-texte'); }
        return;
      }
      var pas = t.closest('.pas'); if (!pas) return;
      var n = pas.querySelectorAll('.pas-etape').length, cur = +(pas.getAttribute('data-cur') || 0);
      if (t.classList.contains('pas-btn')) aller(pas, cur >= n - 1 ? 0 : cur + 1); else aller(pas, +t.getAttribute('data-i'));
    });
  })();
  // ==== src/golf/jeux.js ====
  // ---------------- Les jeux (règles) ----------------
  // Le bas handicap selon le jeu (demande de Francois, 4 décembre 2026) : obligatoire, recommandé ou au choix.
  // Jeux maison : champ « hcp » du jeu (au choix par défaut).
  const HCP_JEU = { pelland: 'recommande', neuf: 'recommande', bestball: 'choix', match: 'oblige', vegas: 'choix', nassau: 'recommande', wolf: 'recommande', sixes: 'recommande', skins: 'recommande' };
  const HCP_TEXTE = { oblige: 'Bas handicap obligatoire', recommande: 'Bas handicap recommandé', choix: 'Bas ou full handicap, au choix' };
  function hcpRegle(f) { const j = (S.jeux || []).find(x => x.id === f); return (j ? j.hcp : HCP_JEU[f]) || 'choix'; }
  const GAMES_INFO = [
    { f: 'pelland', who: '4 joueurs, en équipes de deux (Rouges et Bleus)', rules: [
      'À chaque trou, le joueur au plus bas score net gagne 2 points pour son équipe.',
      'Le joueur au plus haut score net donne 2 points à l’équipe adverse.',
      'Égalité entre deux équipes : pas de points ; dans la même équipe : 2 points une seule fois.',
      'Skin : 1 point à l’équipe du joueur qui l’obtient. S’il ne fait pas la normale (au brut), le point va à l’autre équipe.',
      'Oiselet (au brut) : 1 point à l’équipe du joueur, pour chaque oiselet.',
      'Cabane : oiselet brut + skin + plus haut net chez l’adversaire = 12 points pour le trou.',
      'Press : l’équipe en déficit double les points du trou, skin et oiselets compris ; l’autre peut répondre par un reroll (×4).'],
      money: ['La game : montant de départ gagné par l’équipe qui mène à la fin.', 'Chaque revirement (l’équipe qui mène perd son avance : retour à égalité ou l’autre passe devant) ajoute un montant.', 'Normales 3 : la skin + la normale gagne le montant choisi (5 $ par défaut), sinon reporté à la normale 3 suivante.', 'Chaque point net d’écart vaut le montant par point.', 'Montants par joueur.'] },
    { f: 'neuf', who: '3 joueurs, chacun pour soi', rules: ['À chaque trou : 5 points au meilleur net, 3 au deuxième, 1 au troisième.', 'Égalité : on partage (4-4-1, 5-2-2 ou 3-3-3).'],
      money: ['Chacun gagne ou paie la différence de points avec chaque autre joueur, × le montant par point.'] },
    { f: 'bestball', who: '4 joueurs, en équipes de deux', rules: ['Le meilleur net de chaque équipe compte.', 'L’équipe la plus basse gagne le trou ; égalité : trou partagé.'],
      money: ['Écart de trous gagnés × le montant par trou, par joueur.'] },
    { f: 'match', who: '2 joueurs, un contre un', rules: ['Au net, avec les coups de handicap de chacun.', 'Le plus bas score du trou le gagne ; égalité : trou partagé.', 'On compte l’avance en trous (« 2 d’avance »). Dès que l’avance dépasse le nombre de trous qui restent, le match est fini : « gagne 3 et 2 » veut dire 3 trous d’avance avec 2 trous à jouer.', 'Égalité après le dernier trou : match nul.'],
      money: ['Un seul pari, pour la partie : le gagnant du match empoche le montant ; match nul, personne ne paie.'] },
    { f: 'vegas', who: '4 joueurs, en équipes de deux', rules: ['Sur chaque trou, les deux scores nets de l’équipe forment un nombre, le plus bas d’abord : 4 et 5 donnent 45.', 'Un oiselet (au brut) renverse le nombre de l’autre équipe : son 45 devient 54. Oiselet des deux côtés : rien ne change.', 'Maximum par joueur : double boguey net, pour garder des nombres à deux chiffres.', 'L’écart entre les deux nombres donne les points du trou à l’équipe la plus basse.'],
      money: ['Écart de points × le montant par point, par joueur. Les points montent vite : on joue souvent à 0,10 $ ou 0,25 $ le point.'] },
    { f: 'nassau', who: '4 joueurs, en équipes de deux', rules: ['Trois paris en Best Ball : l’aller (trous 1 à 9), le retour (10 à 18) et le total des 18 trous.', 'Le meilleur net de chaque équipe gagne le trou ; l’équipe qui gagne le plus de trous gagne le pari.', 'Égalité dans un pari : personne ne gagne.', 'Sur 9 trous : un seul pari.'],
      money: ['Chaque pari gagné vaut la mise ; perdu, −la mise. Maximum : 3 fois la mise, par joueur.'] },
    { f: 'wolf', who: '4 joueurs ; le loup tourne à chaque trou', rules: ['Joueur 1 est le loup au trou 1, joueur 2 au trou 2, et ainsi de suite.', 'Le loup choisit un partenaire : chaque gagnant fait +1, chaque perdant −1.', 'Le loup joue seul : 2 points par adversaire, gagnés ou perdus.', 'Seul à l’aveugle (avant les coups de départ) : 3 points par adversaire.'],
      money: ['Points × le montant par point.'] },
    { f: 'sixes', who: '4 joueurs ; les équipes changent', rules: ['1+2 contre 3+4, puis 1+3 contre 2+4, puis 1+4 contre 2+3 (6 trous chacun sur 18, 3 sur 9).', 'Dans chaque tranche : Best Ball, 1 point par trou gagné.'],
      money: ['La tranche gagnée vaut la mise ; perdue, −la mise.'] },
    { f: 'skins', who: '3 ou 4 joueurs, chacun pour soi', rules: ['Le seul meilleur net du trou gagne le skin.', 'Égalité : le skin est reporté et s’ajoute au trou suivant.'],
      money: ['Chaque autre joueur paie le montant par skin au gagnant.'] },
    { f: 'snake', nom: 'Snake', extra: true, who: '2 à 4 joueurs, avec n’importe quel jeu', rules: ['Celui qui fait 3 roulés (ou plus) sur un vert prend le serpent.', 'Il le garde jusqu’à ce qu’un autre joueur fasse 3 roulés.', 'Sur un même trou, celui qui en a fait le plus le prend ; égalité : le premier sur la carte.', 'Dans l’app : on entre les roulés de chacun sur le trou en cours.'],
      money: ['Celui qui a le serpent à la fin paie le montant à chaque autre joueur.'] },
    { f: 'junk', nom: 'Junk (les extras)', extra: true, who: '2 à 4 joueurs, avec n’importe quel jeu', rules: ['Oiselet (ou mieux) au brut : compté tout seul par l’app.', 'Sandy : la normale après être passé par une fosse de sable.', 'Greenie : sur une normale 3, le plus près du drapeau sur le vert, et la normale.', 'Chippy : la balle entre d’à côté du vert.', 'Poley : un roulé réussi plus long que le drapeau.', 'Barkie : la balle touche un arbre, et on fait quand même la normale.', 'Dans l’app : on coche les exploits de chacun sur le trou en cours.'],
      money: ['Chaque exploit vaut le montant, payé par chaque autre joueur.'] },
    { f: 'bbb', nom: 'Bingo Bango Bongo', extra: true, who: '2 à 4 joueurs, chacun pour soi, avec n’importe quel jeu', rules: ['Trois points à gagner sur chaque trou, au brut.', 'Bingo : le premier dont la balle est sur le vert.', 'Bango : une fois toutes les balles sur le vert, la plus près du drapeau.', 'Bongo : le premier à entrer sa balle.', 'L’ordre de jeu est respecté : le plus loin du trou joue en premier.', 'Dans l’app : sur le trou en cours, on donne chaque point à un joueur (ou à personne).'],
      money: ['À la fin, chaque point d’écart entre deux joueurs vaut le montant.'] },
  ];
  function vJeux() {
    $('#barTitle').textContent = 'Les jeux';
    return `<section class="card banque-tete"><div><h2>Les jeux</h2><p class="note">${GAMES_INFO.length + (S.jeux || []).length} jeux. Les jeux de partie, leurs règles et leur façon de compter. Pour chacun : combien de joueurs, et comment l’argent se règle.</p></div>
        ${canOrganize() ? '<button class="btn" data-jnew type="button" aria-label="Ajouter un jeu">Ajouter</button>' : ''}</section>
      <img class="jeux-quatuor" src="personnages/samuel-quatuor.webp" alt="Samuel et trois amis, prêts à jouer" width="900" height="600" loading="lazy">
      <div class="jeux jeux-grille">${GAMES_INFO.map(x => `<details class="card jeu"><summary><b>${esc(x.nom || L.FORMATS[x.f])}${x.extra ? ' <span class="soon-tag">En plus du jeu</span>' : ''}</b><span>${esc(x.who)}</span><small class="jeu-bref">${esc(x.rules[0])}</small>${ANIMS_JEUX[x.f] ? `<button class="btn small jeu-anim" type="button" data-jeu-anim="${x.f}"><span aria-hidden="true">▶</span> Regarder l’animation</button>` : ''}</summary>
        <h3>Règles</h3><ul>${x.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <h3>L’argent</h3><ul>${x.money.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${HCP_JEU[x.f] ? `<h3>Handicap</h3><p class="note">${HCP_TEXTE[HCP_JEU[x.f]]}.</p>` : ''}</details>`).join('')}</div>
      ${(S.jeux || []).length ? `<h2 class="jeux-h">Mes jeux maison</h2>
      <div class="jeux jeux-grille">${(S.jeux || []).map(j => `<details class="card jeu"><summary><b>${esc(j.name)}</b><span>${j.mode === 'equipes' ? '4 joueurs, en équipes de deux' : '3 ou 4 joueurs, chacun pour soi'}</span></summary>
        <ul>${persoLines(j).map(r => `<li>${esc(r)}</li>`).join('')}<li>${esc(gainRule({ format: 'perso', custom: j, players: [], perPoint: j.pp }))}.</li><li>${HCP_TEXTE[j.hcp || 'choix']}.</li></ul>
        ${canOrganize() ? `<div class="row" style="margin-top:10px"><button class="btn small" data-jedit="${esc(j.id)}" type="button">Modifier</button><button class="btn ghost small" data-jdel="${esc(j.id)}" type="button">${S.confirmDelJ === j.id ? 'Confirmer' : 'Retirer'}</button></div>` : ''}</details>`).join('')}</div>` : ''}`;
  }
  // Ajouter un jeu : on demande d'abord si les règles sont sur le web (adresse) ; sinon, on demande de l'expliquer
  // Demander un jeu (tout le monde, l'équipe comprise) : le nom, et un site web et/ou des explications ; la demande va
  // dans la console de L'Établi, et l'équipe du Fanion ajoute le jeu à la banque (décision de Francois, 1er décembre 2026)
  function askNewGame() {
    openSheet(`<h3>Ajouter un jeu</h3>
      <p class="note">Donne le site web où les règles sont expliquées, ou explique le jeu toi-même (ou les deux). L’équipe du Fanion l’ajoute à la banque ; la réponse s’affiche dans l’app.</p>
      <label>Nom du jeu<input id="ngName" type="text" placeholder="ex. Le Bingo Bango Bongo"></label>
      <label>Site web avec les règles<input id="ngUrl" type="url" inputmode="url" placeholder="https://…"></label>
      <label>Explications<textarea id="ngTxt" rows="6" placeholder="Combien de joueurs ? En équipes ou chacun pour soi ? Comment on gagne des points à chaque trou ? Comment l’argent se règle ?"></textarea></label>
      <div class="row"><button class="btn small" id="ngSend" type="button">Envoyer la demande</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      q('#ngSend').onclick = async () => {
        const name = q('#ngName').value.trim(), url = q('#ngUrl').value.trim(), text = q('#ngTxt').value.trim();
        if (!name) return toast('Donne le nom du jeu.');
        const urlOk = /^\S+\.\S{2,}/.test(url.replace(/^https?:\/\//i, ''));
        if (url && !urlOk) return toast('Vérifie l’adresse du site.');
        if (!urlOk && text.length < 20) return toast('Donne un site web ou explique le jeu en quelques phrases.');
        const req = { name, url: urlOk ? url : '', text, group: groupName(), groupId: Store.gid, by: ls.get('pelland.me', '') || '', at: Date.now() };
        try { await Store.saveGameRequest(req); } catch (e) { }
        const b = q('#ngSend'); b.disabled = true;
        try { await demanderAjout('Jeu', name, `Groupe : ${req.group}\nDemandé par : ${req.by}` + (req.url ? `\nRègles sur le web : ${req.url}` : '') + (text ? `\nExplications :\n${text}` : '')); }
        catch (e) { b.disabled = false; return toast('Envoi impossible : ' + e.message); }
        closeSheet(); toast('Demande envoyée à l’équipe du Fanion. La réponse s’affichera dans l’app.');
      };
    });
  }
  function vJeuEdit() {
    const j = S.editJeu || (S.editJeu = { name: '', mode: 'equipes', low: 2, high: 2, team: 0, birdie: 0, stake: 0, ranks: '5, 3, 1, 0', skin: 0, pp: 1 });
    $('#barTitle').textContent = j.id ? 'Modifier le jeu' : 'Ajouter un jeu';
    const numIn = (k, label, help) => `<label>${label}<input data-jf="${k}" type="text" inputmode="decimal" value="${esc(j[k] ?? '')}"></label>${help ? `<p class="note" style="margin-top:-4px">${help}</p>` : ''}`;
    return `<section class="card">
        <label>Nom du jeu<input data-jf="name" type="text" value="${esc(j.name)}" placeholder="ex. La game du mardi"></label>
        <div class="seg"><button type="button" data-jmode="equipes" aria-pressed="${j.mode === 'equipes'}"><b>En équipes</b><small>2 contre 2, 4 joueurs</small></button><button type="button" data-jmode="individuel" aria-pressed="${j.mode !== 'equipes'}"><b>Chacun pour soi</b><small>3 ou 4 joueurs</small></button></div>
      </section>
      <section class="card"><h2>Points à chaque trou</h2><p class="note">Tout se compte au net. Mettez 0 pour ne pas utiliser une règle.</p>
        ${j.mode === 'equipes'
          ? numIn('low', 'Plus bas net : points à son équipe') + numIn('high', 'Plus haut net : points à l’équipe adverse') + numIn('team', 'Meilleur total des deux nets de l’équipe') + numIn('birdie', 'Chaque oiselet (au brut) : points à l’équipe')
          : numIn('ranks', 'Points par rang (1er, 2e, 3e, 4e)', 'Séparés par des virgules, ex. 5, 3, 1, 0. Égalités partagées.') + numIn('birdie', 'Chaque oiselet (au brut)') + numIn('skin', 'Skin : seul meilleur net du trou', 'Reporté au trou suivant en cas d’égalité.')}
      </section>
      <section class="card"><h2>L’argent</h2>
        ${numIn('pp', 'Montant par point ($)')}
        ${j.mode === 'equipes' ? numIn('stake', 'Mise : gagnée par l’équipe qui mène à la fin ($)') : '<p class="note">Chacun gagne ou paie la différence de points avec chaque autre joueur.</p>'}
      </section>
      <section class="card"><h2>Handicap</h2><p class="note">Pour ce jeu, le bas handicap (le plus bas joue à 0, les autres reçoivent la différence) est :</p>
        <div class="seg">${[['oblige', 'Obligatoire', 'Pas de choix'], ['recommande', 'Recommandé', 'Proposé en premier'], ['choix', 'Au choix', 'Bas ou full']].map(([k, t, s]) => `<button type="button" data-jhcp="${k}" aria-pressed="${(j.hcp || 'choix') === k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div></section>
      <section class="card"><h2>Résumé</h2><ul class="info-list" id="jSum">${persoLines(j).map(r => `<li>${esc(r)}</li>`).join('')}</ul></section>
      <button class="btn" id="jSave" type="button">Enregistrer le jeu</button>`;
  }
  // ==== src/golf/quatuors.js ====
  // ---------------- Quatuors ----------------
  function vQuatuors() {
    $('#barTitle').textContent = 'Ronde';
    const q = S.quatuors || [], nq = S.newQuat || (S.newQuat = { name: '', players: ['', '', '', ''] });
    const opts = i => { const taken = nq.players.filter((x, j) => j !== i && x).map(L.norm);
      return `<option value="">— Joueur ${i + 1} —</option>` + S.players.filter(p => !taken.includes(L.norm(p.name))).map(p => `<option value="${esc(p.name)}" ${p.name === nq.players[i] ? 'selected' : ''}>${esc(p.name)}</option>`).join(''); };
    void opts;
    return `${rondeHtml()}
      ${q.length ? '<h3 class="ronde-anciens">Quatuors enregistrés</h3>' : ''}<div class="list">${q.length ? q.map(x => `<div class="item quat">
          <div><b>${esc(x.name || x.players.join(', '))}</b>${x.name ? `<span>${esc(x.players.join(', '))}</span>` : ''}</div>
          <span class="row" style="flex-wrap:nowrap;flex:none">${S.confirmDelQ === x.id
            ? `<button class="btn small" data-qdel="${esc(x.id)}" type="button" style="background:var(--red)">Retirer</button><button class="btn ghost small" data-qcancel type="button">Annuler</button>`
            : canOrganize() ? `<button class="btn small" data-qplay="${esc(x.id)}" type="button">Jouer</button><button class="btn ghost small" data-qrem="${esc(x.id)}" type="button">Rappel</button><button class="btn ghost small" data-qask="${esc(x.id)}" type="button">Retirer</button>` : ''}</span></div>`).join('')
        : ''}</div>`;
  }

  // Tailles des groupes : le plus de 4 possible, des groupes de 3 au besoin (5 → 4 + 1 en attente)
  // « 1 quatuor de 4 et 1 de 3 · 1 en attente »
  function groupsText(n) {
    const z = groupSizes(n), q4 = z.filter(x => x === 4).length, q3 = z.filter(x => x === 3).length, wait = n - z.reduce((a, b) => a + b, 0);
    if (!z.length) return n ? `${n} disponible${n > 1 ? 's' : ''} : pas assez pour un quatuor` : '';
    const parts = []; if (q4) parts.push(`${q4} quatuor${q4 > 1 ? 's' : ''} de 4`); if (q3) parts.push(`${q3} quatuor${q3 > 1 ? 's' : ''} de 3`);
    return parts.join(' et ') + (wait ? ` · ${wait} en attente` : '');
  }
  function groupSizes(n) {
    for (let a = Math.floor(n / 4); a >= 0; a--) { const r = n - 4 * a; if (r % 3 === 0) return Array(a).fill(4).concat(Array(r / 3).fill(3)); }
    return n >= 4 ? [4] : n === 3 ? [3] : [];
  }
  // Varier les groupes : coût = nombre de fois (récentes surtout) où deux joueurs ont déjà été ensemble
  function pairHistory(games, quats) {
    const m = {}, add = (names, w) => { const k = names.map(L.norm); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const key = [k[i], k[j]].sort().join('|'); m[key] = (m[key] || 0) + w; } };
    (games || []).slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 30).forEach((g, i) => add(g.players.map(p => p.name), 1 / (1 + i * 0.15)));
    (quats || []).forEach(q => add(q.players, 0.5));
    return (a, b) => m[[L.norm(a), L.norm(b)].sort().join('|')] || 0;
  }
  // Depuis le 1er janvier : combien de fois chaque paire de joueurs a joué dans la même partie (toutes comptent pareil)
  function pairAnnee(games) {
    const debut = new Date(new Date().getFullYear(), 0, 1).getTime(), m = {};
    (games || []).filter(g => (g.createdAt || 0) >= debut).forEach(g => { const k = (g.players || []).map(p => L.norm(p.name || '')).filter(Boolean);
      for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const key = [k[i], k[j]].sort().join('|'); m[key] = (m[key] || 0) + 1; } });
    return (a, b) => m[[L.norm(a), L.norm(b)].sort().join('|')] || 0;
  }
  // Répartir des joueurs sur k départs (4 au plus par départ, groupes équilibrés) ; ceux en trop sont en attente.
  // pc = null : au hasard ; sinon on cherche les groupes qui réunissent le moins de paires déjà vues (carrés : on évite les répétitions)
  function groupesDeparts(names, k, pc) {
    k = Math.max(1, Math.min(k, Math.floor(names.length / 2) || 1));   // jamais un joueur seul
    const placed = Math.min(names.length, 4 * k), base = Math.floor(placed / k), plus = placed % k;
    const sizes = Array.from({ length: k }, (_, i) => base + (i < plus ? 1 : 0)).filter(z => z > 0);
    const melange = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const couper = pool => { const gs = []; let at = 0; sizes.forEach(z => { gs.push(pool.slice(at, at + z)); at += z; }); return gs; };
    const pris = names.slice(0, placed), attente = names.slice(placed);
    if (!pc) return { groups: couper(melange(pris)), waiting: attente };
    const cout = gs => gs.reduce((t, g) => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const x = pc(g[i], g[j]); t += x * x + x; } return t; }, 0);
    let best = null, bestC = Infinity;
    for (let r = 0; r < 80; r++) {
      const gs = couper(melange(pris)); let c = cout(gs), mieux = true;
      while (mieux) { mieux = false;
        for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) for (let i = 0; i < gs[a].length; i++) for (let j = 0; j < gs[b].length; j++) {
          [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]]; const c2 = cout(gs);
          if (c2 < c - 1e-9) { c = c2; mieux = true; } else [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]];
        } }
      if (c < bestC) { bestC = c; best = gs.map(g => g.slice()); }
    }
    return { groups: best, waiting: attente, deja: bestC };
  }
  function autoGroups(names, pc, hasard) {
    if (hasard) pc = () => 0;
    const sizes = groupSizes(names.length), placed = sizes.reduce((a, b) => a + b, 0);
    const cost = gs => gs.reduce((t, g) => { let c = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) c += pc(g[i], g[j]); return t + c; }, 0);
    let best = null, bestC = Infinity;
    for (let r = 0; r < 60; r++) {
      const sh = names.slice().sort(() => Math.random() - 0.5);
      // les premiers à avoir répondu sont placés ; les autres en attente
      const pool = names.slice(0, placed).sort(() => Math.random() - 0.5);
      let gs = [], k = 0; sizes.forEach(z => { gs.push(pool.slice(k, k + z)); k += z; });
      let c = cost(gs), improved = true;
      while (improved) { improved = false;
        for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) for (let i = 0; i < gs[a].length; i++) for (let j = 0; j < gs[b].length; j++) {
          [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]]; const c2 = cost(gs);
          if (c2 < c - 1e-9) { c = c2; improved = true; } else [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]];
        } }
      if (c < bestC) { bestC = c; best = gs.map(g => g.slice()); }
      void sh;
    }
    return { groups: best || [], waiting: names.slice(placed) };
  }
  // Former les groupes d'une date : en variant les partenaires (selon l'historique de tous) ou au hasard.
  // onPlay(g) : depuis Nouvelle partie, « Jouer ce groupe » remplit la partie avec ces joueurs.
  async function autoQuatuorsSheet(o, dt, onPlay) {
    const reps = offreReps(o).filter(r => (r.dates || []).includes(dt)).sort((a, b) => (a.at || 0) - (b.at || 0));
    const names = reps.map(r => r.name);
    let games = []; try { games = await Store.listGames(); } catch (e) { }
    const pc = pairHistory(games, S.quatuors);
    let mode = 'varier', res = autoGroups(names, pc, false);
    const label = `${o.course.replace(/^Club de golf /i, '')} – ${fmtDate(dt, o)}`;
    const draw = () => openSheet(`<h3>Former les groupes</h3><p class="note">${esc(label)} · ${names.length} disponibles : <b>${esc(groupsText(names.length))}</b>.</p>
      <div class="seg"><button type="button" data-gmode="varier" aria-pressed="${mode === 'varier'}"><b>Varier les partenaires</b><small>Selon les parties passées de tous</small></button><button type="button" data-gmode="hasard" aria-pressed="${mode === 'hasard'}"><b>Au hasard</b><small>Tirage aléatoire</small></button></div>
      <p class="note">${mode === 'varier' ? 'Les groupes évitent de remettre ensemble ceux qui ont souvent joué ensemble, pour que chacun joue avec tout le monde.' : 'Les joueurs sont répartis au hasard.'}</p>
      <div class="auto-groups">${res.groups.map((g, i) => `<div class="auto-g"><b>Groupe ${i + 1}${g.length === 3 ? ' (3 joueurs)' : ''}</b><span>${g.map(esc).join(', ')}</span>${onPlay ? `<button class="btn small" data-gplay="${i}" type="button" style="margin-top:8px">Jouer ce groupe</button>` : ''}</div>`).join('')}
      ${res.waiting.length ? `<div class="auto-g wait"><b>En attente</b><span>${res.waiting.map(esc).join(', ')}</span></div>` : ''}</div>
      <div class="row"><button class="btn${onPlay ? ' ghost small' : ''}" data-autosave type="button">Enregistrer ces quatuors</button><button class="btn ghost small" data-autoredo type="button">Refaire</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelectorAll('[data-gmode]').forEach(b => b.onclick = () => { mode = b.dataset.gmode; res = autoGroups(names, pc, mode === 'hasard'); draw(); });
        sh.querySelector('[data-autoredo]').onclick = () => { res = autoGroups(names, pc, mode === 'hasard'); draw(); };
        sh.querySelectorAll('[data-gplay]').forEach(b => b.onclick = () => { closeSheet(); onPlay(res.groups[+b.dataset.gplay]); });
        sh.querySelector('[data-autosave]').onclick = async () => {
          const add = res.groups.map((g, i) => ({ id: 'q' + Date.now().toString(36) + i, name: `${label}${res.groups.length > 1 ? ' – groupe ' + (i + 1) : ''}`, players: g.slice(), date: dt }));
          const list = (S.quatuors || []).concat(add);
          try { await Store.saveQuatuors(list); S.quatuors = list; closeSheet(); toast(`${add.length} quatuor${add.length > 1 ? 's' : ''} enregistré${add.length > 1 ? 's' : ''}.`); render(); }
          catch (e) { toast('Enregistrement impossible : ' + e.message); }
        };
      });
    draw();
  }
  function draftFromQuatuor(x) {
    const d = newDraft(), me = L.norm(ls.get('pelland.me', '') || '');

    x.players.forEach((n, i) => { if (d.players[i]) { d.players[i].name = n; d.players[i].custom = false; } });
    const r = x.players.findIndex(n => L.norm(n) === me); if (r >= 0) d.responsable = r;
    return d;
  }
  // ==== src/commun/offres.js ====
  // ---------------- Offres de parties ----------------
  // Avec l'offre, la plage horaire des départs (o.plages[dt] = heure du dernier départ) : « jeu. 10 décembre, de 9 h à 10 h »
  const fmtHeureCourte = hm => { const [h, m] = String(hm).split(':'); return (+h) + ' h' + (m && m !== '00' ? ' ' + m : ''); };
  // Période d'une compétition (o.periode = { du: 'AAAA-MM-JJ', au: 'AAAA-MM-JJ' }) : « du 1 juin au 31 août » (demande de Francois, 7 décembre 2026)
  const fmtPeriode = p => { const j = d => new Date(d + 'T12:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', ...(new Date(d + 'T12:00').getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }).replace(/^1 /, '1er '); return p.du === p.au ? 'le ' + j(p.du) : 'du ' + j(p.du) + ' au ' + j(p.au); };
  const fmtDate = (ms, o) => { if (o && o.periode) return fmtPeriode(o.periode); if (o && o.comp) return new Date(ms).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long' }); const t = new Date(ms).toLocaleString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(' h 00', ' h').replace(/(\d+):(\d+)/, '$1 h $2'); const fin = o && o.plages && o.plages[ms]; if (!fin) return t; const r = t.replace(/ à (\d+ h(?: \d+)?)$/, ', de $1 à ' + fmtHeureCourte(fin)); return r === t ? t + ' – ' + fmtHeureCourte(fin) : r; };
  const fmtDay = ms => new Date(ms).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  const offreReps = o => Object.keys(o).filter(k => k.startsWith('rep_')).map(k => o[k]);
  function offresHtml() {
    const f = S.newOffre;
    const list = (S.offres || []).map(o => {
      const reps = offreReps(o), past = Date.now() > o.deadline;
      return `<div class="offre"><div class="offre-h"><b>${esc(o.course)}</b>${o.place ? `<span class="place">${esc(o.place)}</span>` : ''}<small>${past ? 'Réponses fermées' : 'Réponses avant le ' + esc(fmtDay(o.deadline))} · ${reps.length} réponse${reps.length > 1 ? 's' : ''}</small></div>
        ${o.dates.map(dt => { const yes = reps.filter(r => (r.dates || []).includes(dt)).map(r => r.name);
          return `<div class="offre-d"><div><b>${esc(fmtDate(dt, o))}</b><span>${yes.length ? esc(yes.join(', ')) : 'Personne pour l’instant'}</span>${yes.length ? `<span class="grp">${esc(MODULE.groupesTexte(yes.length))}</span>` : ''}</div><span class="cnt ${yes.length >= 4 ? 'ok' : ''}">${yes.length}</span></div>${yes.length >= 3 && canOrganize() ? `<div class="row offre-acts"><button class="btn small" data-oauto="${esc(o.id)}|${dt}" type="button">Former les groupes</button><button class="btn ghost small" data-oquat="${esc(o.id)}|${dt}" type="button">Manuel</button></div>` : ''}`; }).join('')}
        ${canOrganize() ? '' : '<!--'}<div class="row"><button class="btn small" data-orem="${esc(o.id)}" type="button">Rappel</button><button class="btn ghost small" data-osms="${esc(o.id)}" type="button">Renvoyer le texto</button><button class="btn ghost small" data-odel="${esc(o.id)}" type="button">${S.confirmDelO === o.id ? 'Confirmer' : 'Retirer'}</button></div>${canOrganize() ? '' : '-->'}</div>`; }).join('');
    const form = f ? `<div class="offre-form">
        <label>Terrain<select id="oCourse">${S.courses.map(c => `<option value="${esc(c.name)}" ${c.name === f.course ? 'selected' : ''}>${esc(c.name)}${c.sim ? ' (simulateur)' : ''}</option>`).join('')}</select></label>
        <label>Lieu (facultatif)<input id="oPlace" type="text" value="${esc(f.place || '')}" placeholder="${SPORT.lieuExemple}"></label>
        <div class="lbl">Dates offertes</div>
        ${f.dates.map((d, i) => `<div class="row" style="flex-wrap:nowrap"><input type="datetime-local" data-od="${i}" value="${esc(d)}" style="flex:1;min-width:0"><button class="x" type="button" data-odx="${i}" aria-label="Retirer">×</button></div>`).join('')}
        <button class="btn ghost small" id="oAddDate" type="button">+ Ajouter une date</button>
        <label>Date butoir pour répondre<input type="date" id="oDeadline" value="${esc(f.deadline)}"></label>
        <div class="row"><button class="btn sms-btn" id="oSend" type="button">Enregistrer et texter les joueurs</button><button class="btn ghost small" id="oCancel" type="button">Annuler</button></div></div>`
      : canOrganize() ? `<button class="btn" id="oNew" type="button">Créer des parties</button>` : `<p class="note">${SG() ? 'Seul l’organisateur offre des parties.' : 'Seuls le propriétaire et l’organisateur du groupe offrent des parties.'}</p>`;
    return `<section class="card"><h2>Parties offertes</h2><p class="note">Propose des dates : tous les joueurs reçoivent un texto et indiquent dans l’app les dates où ils sont disponibles, avant la date butoir.</p>${form}${list}</section>`;
  }
  // Rappels : à ceux qui n'ont pas répondu, ou aux joueurs disponibles pour une date
  function reminderSheet(o) {
    const me = L.norm(ls.get('pelland.me', '') || ''), reps = offreReps(o), answered = new Set(reps.map(r => L.norm(r.name)));
    const course = o.course.replace(/^Club de golf /i, '') + (o.place ? ' – ' + o.place : ''), link = `${location.origin + location.pathname}?offre=${o.id}`, past = Date.now() > o.deadline;
    const byNames = names => (S.players || []).filter(p => L.norm(p.name) !== me && names.has(L.norm(p.name)));
    const noAns = (S.players || []).filter(p => L.norm(p.name) !== me && !answered.has(L.norm(p.name)));
    const choices = [];
    if (!past) choices.push({ label: 'Ceux qui n’ont pas encore répondu', ps: noAns, text: `Rappel – ${groupName()} : tu n’as pas encore indiqué tes disponibilités pour les parties à ${course}. Réponds avant le ${fmtDay(o.deadline)} : ${link}` });
    if (!past) choices.push({ label: SG() ? 'Tous mes joueurs' : 'Tous les joueurs du groupe', ps: (S.players || []).filter(p => L.norm(p.name) !== me), text: `Rappel – ${groupName()} : parties offertes à ${course} : ${o.dates.map(fmtDate).join(', ')}. Indique tes disponibilités : ${link}` });
    o.dates.filter(dt => dt > Date.now() - 3600e3).forEach(dt => { const yes = new Set(reps.filter(r => (r.dates || []).includes(dt)).map(r => L.norm(r.name)));
      if (yes.size) choices.push({ label: `Joueurs du ${fmtDate(dt)}`, ps: byNames(yes), text: `Rappel – ${groupName()} : on joue ${fmtDate(dt)} à ${course}. À bientôt sur le terrain !` }); });
    const draw = (sh, sel) => {
      const c = sel != null ? choices[sel] : null;
      sh.innerHTML = `<h3>Rappel</h3>
        ${choices.length ? `<div class="list">${choices.map((x, i) => `<button class="item rem-opt ${sel === i ? 'on' : ''}" data-rc="${i}" type="button"><b>${esc(x.label)}</b><span>${x.ps.length} joueur${x.ps.length > 1 ? 's' : ''}${x.ps.length ? ' : ' + esc(x.ps.map(p => p.name.split(' ')[0]).join(', ')) : ''}</span></button>`).join('')}</div>` : '<p class="note">Aucun rappel à envoyer pour l’instant.</p>'}
        ${c ? `<label>Message<textarea id="rmMsg" rows="4">${esc(c.text)}</textarea></label>${c.ps.some(p => !p.phone) ? `<p class="warn" style="margin:6px 0">Pas de numéro pour ${esc(c.ps.filter(p => !p.phone).map(p => p.name).join(', '))}.</p>` : ''}` : ''}
        <div class="row"><button class="btn small" id="rmGo" type="button" ${c && c.ps.some(p => p.phone) ? '' : 'disabled'}>Envoyer le texto${c ? ` (${c.ps.filter(p => p.phone).length})` : ''}</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`;
      sh.querySelectorAll('[data-rc]').forEach(bt => bt.onclick = () => draw(sh, +bt.dataset.rc));
      sh.querySelector('[data-close]').onclick = closeSheet;
      const go = sh.querySelector('#rmGo'); if (go) go.onclick = () => { if (!c) return; const txt = sh.querySelector('#rmMsg').value; closeSheet();
        Push.notify({ title: 'Rappel – ' + groupName(), body: txt.replace(/^Rappel – [^:]*: /, '').slice(0, 200), url: './?offre=' + o.id, tag: 'rappel-' + o.id, playerIds: c.ps.map(p => p.id) });
        openSms(c.ps.filter(p => p.phone).map(p => p.phone), txt); };
    };
    openSheet('', sh => draw(sh, choices.length === 1 ? 0 : null));
  }
  function offreSms(o, liste, quoi) {
    const me = L.norm(ls.get('pelland.me', '') || '');
    const qui = liste || (o && o.etiquette && o.invites ? (S.players || []).filter(p => o.invites.some(n => L.norm(n) === L.norm(p.name))) : S.players || []);
    const nums = qui.filter(p => p.phone && L.norm(p.name) !== me).map(p => p.phone);
    const missing = qui.filter(p => !p.phone && L.norm(p.name) !== me).map(p => p.name);
    const body = [`${groupName()} (${APP}) – ${quoi || 'parties offertes'} à ${o.course.replace(/^Club de golf /i, '')}${o.place ? ' – ' + o.place : ''} :`, ...o.dates.map(d => '• ' + fmtDate(d, o)),
      `Indique tes disponibilités avant le ${fmtDay(o.deadline)} : ${location.origin + location.pathname}?offre=${o.id}`].join('\n');
    if (missing.length) toast(`Pas de numéro pour ${missing.join(', ')}.`);
    openSms(nums, body);
  }
  function vOffre() {
    $('#barTitle').textContent = 'Disponibilités';
    const o = S.offre;
    if (o === undefined) { Store.getOffre(S.offreId).then(x => { S.offre = x; if (S.view === 'offre') render(); }); return '<p class="note">Chargement…</p>'; }
    if (!o) return '<section class="card"><h2>Offre introuvable</h2><p class="note">Elle a peut-être été retirée.</p></section>';
    const me = ls.get('pelland.me', '') || '', key = 'rep_' + presKey(me), mine = (o[key] || {}).dates || [], past = Date.now() > o.deadline;
    const sel = S.offreSel || (S.offreSel = mine.slice());
    return `<section class="card"><h2>${esc(o.course)}</h2>${o.place ? `<p class="note" style="margin-top:-6px">${esc(o.place)}</p>` : ''}
      <p class="note">${past ? 'La date butoir est passée : les réponses sont fermées.' : `Coche les dates où tu es disponible, avant le <b>${esc(fmtDay(o.deadline))}</b>.`}</p>
      <div class="dispo">${o.dates.map(dt => `<button type="button" class="dispo-d" data-dispo="${dt}" aria-pressed="${sel.includes(dt)}" ${past ? 'disabled' : ''}><b>${sel.includes(dt) ? '✓' : ''}</b><span>${esc(fmtDate(dt, o))}</span></button>`).join('')}</div>
      <div class="row dispo-btns">${past ? '' : `<button class="btn" id="dispoSave" type="button">Enregistrer</button>`}<button class="btn ghost" id="dispoCancel" type="button">${past ? 'Retour' : 'Annuler'}</button></div>
      ${o[key] ? `<p class="note">Réponse enregistrée${sel.length ? '' : ' : aucune date'}.</p>` : ''}</section>`;
  }
  // Dates offertes (Parties à préparer) avec les joueurs qui se sont dits disponibles
  function offreDates() {
    const out = [];
    (S.offres || []).forEach(o => o.dates.forEach(dt => { if (dt < Date.now() - 864e5) return;
      const names = offreReps(o).filter(r => (r.dates || []).includes(dt)).sort((a, b) => (a.at || 0) - (b.at || 0)).map(r => r.name);
      out.push({ key: o.id + '|' + dt, course: o.course, label: `${o.course.replace(/^Club de golf /i, '')} – ${fmtDate(dt, o)}`, names }); }));
    return out.sort((a, b) => +a.key.split('|')[1] - +b.key.split('|')[1]);
  }
  // ==== src/golf/nouvelle-partie.js ====
  // ---------------- Nouvelle partie ----------------
  // La revanche (recommandations 2027) : mêmes joueurs, même terrain, même jeu et mêmes montants ; l'index est repris du profil
  function revancheDraft(g) {
    const d = newDraft(), c = S.courses.find(x => x.id === (g.courseId || (g.course || {}).id)) || S.courses.find(x => x.name === (g.course || {}).name);
    if (c) d.courseId = c.id;
    d.players = [0, 1, 2, 3].map(i => { const p = g.players[i]; if (!p) return { name: '', index: '', tee: 'II' };
      const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)), h = fj ? hcpJoueur(fj) : '';
      return { name: p.name, index: h ? h.replace('.', ',') : String(p.index ?? '').replace('.', ','), tee: p.tee, custom: !fj }; });
    d.src = 'libre'; d.responsable = g.responsable || 0; d.mode = g.mode || 'bas';
    d.holes = g.firstHole === 10 ? 'back' : g.lastHole === 9 ? 'front' : '18';
    if (g.custom && g.custom.id === 'sansjeu') { d.sansJeu = true; d.mode = 'full'; }
    else { d.sansJeu = false; d.format = g.format === 'perso' && g.custom ? g.custom.id : g.format;
      const s = v => v == null || v === '' ? '' : String(v).replace('.', ',');
      d.stake = s(g.stake); d.leadChangeValue = s(g.leadChangeValue); d.perPoint = s(g.perPoint); d.par3Value = s(g.par3Value);
      const x = g.extras || {}; ['snake', 'junk', 'bbb'].forEach(k => { if (x[k]) { d['x' + k] = true; d['x' + k + 'V'] = s(x[k]); } });
      if (g.teamMode) d.teamMode = g.teamMode; if (g.teamMode === 'manual' && g.teams) d.teams = JSON.parse(JSON.stringify(g.teams)); }
    d.teeTous = (g.players[0] || {}).tee;
    return d;
  }
  function newDraft() {
    return {
      courseId: (S.courses[0] || {}).id || '', sansJeu: true, mode: 'full', responsable: 0, teamMode: 'auto', teams: null, stake: '', leadChangeValue: '', perPoint: '1', par3Value: '5', count: 4,
      players: [0, 1, 2, 3].map(() => ({ name: '', index: '', tee: 'II' }))
    };
  }
  // Ce qui manque avant de pouvoir créer la partie
  function validIndex(v) { const x = parseFloat(String(v).replace(',', '.')); return String(v).trim() !== '' && /^[-+]?\d+([.,]\d)?$/.test(String(v).trim()) && x >= -10 && x <= 54; }
  // 4 joueurs = la game à Pelland ; 3 joueurs = le 9 points ; 2 joueurs = un contre un (match play, Nassau, skins)
  const gamesFor = n => (n === 2 ? ['match', 'nassau', 'skins'] : n === 3 ? ['neuf', 'skins'] : ['pelland', 'bestball', 'nassau', 'vegas', 'wolf', 'sixes', 'skins'])
    .concat((S.jeux || []).filter(j => j.mode === 'equipes' ? n === 4 : true).map(j => 'perso:' + j.id));
  // Jeu maison choisi dans Nouvelle partie → objet « partie » minimal pour les textes de règles
  const jeuOf = key => (S.jeux || []).find(j => 'perso:' + j.id === key);
  const fakeG = key => key && key.startsWith('perso:') ? { format: 'perso', custom: jeuOf(key) || {}, players: [] } : { format: key, players: [] };
  const fmtLabel = key => key && key.startsWith('perso:') ? ((jeuOf(key) || {}).name || 'Jeu maison') : L.FORMATS[key];
  const gameName = g => L.formatOf(g) === 'perso' ? ((g.custom || {}).name || 'Jeu maison') : L.FORMATS[L.formatOf(g)];
  const filledIdx = d => d.players.map((p, i) => i).filter(i => String(d.players[i].name || '').trim());
  function syncCount(d) { const n = filledIdx(d).length; d.count = n === 2 ? 2 : n === 3 ? 3 : 4;
    // À 2 joueurs, le jeu par défaut devient le match play, avec un enjeu pour la partie (10 $)
    if (d.count === 2 && !gamesFor(2).includes(d.format)) { d.format = 'match'; if (!d.perPoint || d.perPoint === '1') d.perPoint = '10'; }
    return d.count; }
  // Partie à équipes de deux (formation des équipes à choisir) : seulement à 4 joueurs
  const teamGame = (key, n) => n === 4 && (key === 'pelland' || key === 'bestball' || key === 'nassau' || key === 'vegas' || ((jeuOf(key) || {}).mode === 'equipes'));
  function missingList(d) {
    const out = [], idx = filledIdx(d);
    if (useOffres(d) && !d.offre) return ['la date de la partie'];
    if (!S.courses.find(x => x.id === d.courseId) && !S.courses[0]) return ['un terrain (touchez « Demander un terrain »)'];
    if (idx.length < 2) d.players.forEach((p, i) => { if (i < 2 && !String(p.name || '').trim()) out.push(`le nom du joueur ${i + 1}`); });
    idx.forEach(i => { const p = d.players[i];
      const cc = S.courses.find(x => x.id === d.courseId) || S.courses[0], tees = cc ? (cc.tees || []).map(t => t.name) : [];
      if (tees.length && !tees.includes(p.tee)) out.push(`le tertre de ${p.name.trim()}`);
      if (!String(p.index).trim()) out.push(`l'index de ${p.name.trim()}`);
      else if (!validIndex(p.index)) out.push(`un index valide pour ${p.name.trim()} (ex. 12,4)`);
    });
    return out;
  }
  // Foursomes (partie préparée depuis Organiser) : d.groupes = [{ players, responsable }] ; d.players est le foursome ouvert (d.gi)
  const nomGroupe = d => ({ 2: 'Duo', 3: 'Trio' })[d.taille] || 'Foursome';
  // Refaire les groupes avec n joueurs chacun (2, 3 ou 4), en gardant l'ordre, l'index, le tertre et les responsables ;
  // les groupes sont équilibrés (7 joueurs en trios : 3, 2 et 2)
  // Les joueurs déjà placés dans les groupes
  const joueursPlaces = d => d.groupes.flatMap(g => g.players.filter(p => String(p.name || '').trim()));
  // Samuel propose un nombre de foursomes : 4 par foursome, jamais un joueur seul
  const foursomesProposes = nb => Math.max(1, Math.min(Math.ceil(nb / 4), Math.floor(nb / 2) || 1));
  // n : joueurs par groupe ; kForce : nombre de groupes choisi (bouton Foursomes)
  // ordre (facultatif) : les noms dans l'ordre voulu (aléatoire ou intelligent), coupés ensuite en foursomes
  function regrouper(d, n, kForce, ordre) {
    garderFoursome(d);
    const resp = new Set(d.groupes.map(g => L.norm((g.players[g.responsable || 0] || {}).name || '')).filter(Boolean));
    const tous = joueursPlaces(d);
    if (ordre) { const rang = new Map(ordre.map((x, i) => [L.norm(x), i])); tous.sort((a, b) => (rang.get(L.norm(a.name)) ?? 1e9) - (rang.get(L.norm(b.name)) ?? 1e9)); }
    let k = kForce ? Math.max(Math.ceil(tous.length / 4), kForce) : Math.max(1, Math.ceil(tous.length / n)); while (k > 1 && Math.floor(tous.length / k) < 2) k--;   // jamais un joueur seul : il rejoint un autre groupe
    const base = Math.floor(tous.length / k), plus = tous.length % k, tee = (tous[0] || d.players[0] || {}).tee || 'II';
    let at = 0;
    d.groupes = Array.from({ length: k }, (_, i) => { const t = base + (i < plus ? 1 : 0), pl = tous.slice(at, at + t); at += t;
      while (pl.length < 4) pl.push({ name: '', index: '', tee });
      return { players: pl, responsable: Math.max(0, pl.findIndex(p => resp.has(L.norm(p.name || '')))) }; });
    d.taille = n;
    const me = L.norm(ls.get('pelland.me', '') || '');
    d.gi = Math.max(0, d.groupes.findIndex(g => g.players.some(p => L.norm(p.name || '') === me)));
    d.players = d.groupes[d.gi].players; d.responsable = d.groupes[d.gi].responsable;
  }
  function garderFoursome(d) { if (d.groupes) { const g = d.groupes[d.gi || 0]; g.players = d.players; g.responsable = d.responsable; } }
  function lotsFoursomes(d) {
    if (!d.groupes) return [{ k: 0, dd: d }];
    garderFoursome(d);
    return d.groupes.map((g, k) => ({ k, dd: { ...d, players: g.players, responsable: g.responsable || 0, teams: k === (d.gi || 0) ? d.teams : null, teamMode: k === (d.gi || 0) || d.teamMode !== 'manual' ? d.teamMode : 'auto' } })).filter(x => filledIdx(x.dd).length);
  }
  function manqueTout(d) { return d.groupes ? lotsFoursomes(d).flatMap(({ k, dd }) => missingList(dd).map(m => `${m} (${nomGroupe(d).toLowerCase()} ${k + 1})`)) : missingList(d); }
  function draftPreview(d) {
    const c = S.courses.find(x => x.id === d.courseId);
    if (!c) return null;
    const ok = !missingList(d).length;
    if (!ok) return { c, ready: false };
    const ps = L.buildPlayers(c, filledIdx(d).map(i => d.players[i]).map(p => ({ name: p.name.trim(), index: parseFloat(String(p.index).replace(',', '.')), tee: p.tee })), d.mode);
    return { c, ready: true, ps };
  }
  // Conseil de handicap selon le jeu choisi (étape Handicap de Nouvelle partie)
  const pourJeu = f => { const n = fmtLabel(f) || ''; return 'Pour ' + (/^(La|Le|Les) /.test(n) ? n[0].toLowerCase() + n.slice(1) : 'le ' + n); };
  // Handicap (index) d'un joueur : celui de sa fiche, sinon celui de sa dernière partie sur cet appareil
  function hcpJoueur(p) {
    if (p && p.index != null && String(p.index).trim() !== '') return String(p.index);
    const x = (ls.get('pelland.lastPlayers', []) || []).find(q => q && L.norm(q.name || '') === L.norm((p && p.name) || ''));
    return x && x.index != null && String(x.index).trim() !== '' ? String(x.index) : '';
  }
  function hcpBouton(p) {
    const h = hcpJoueur(p), txt = h ? 'Index ' + esc(h.replace('.', ',')) : (canOrganize() ? '+ Index' : 'Index —');
    return canOrganize() ? `<button class="btn ghost small pl-hcp" data-hcp="${esc(p.id)}" type="button" aria-label="Index de ${esc(p.name)}">${txt}</button>` : `<span class="pl-hcp">${txt}</span>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-hcp]'); if (!b) return;
    const p = [...(S.players || []), ...(S.bank || [])].find(x => x.id === b.dataset.hcp); if (!p) return;
    openSheet(`<h3>Index de ${esc(p.name)}</h3>
      <label>Index<input id="hcIn" type="text" inputmode="decimal" placeholder="ex. 12,4" value="${esc(hcpJoueur(p).replace('.', ','))}"></label>
      <p class="note">Il se remplit tout seul en créant une partie. On peut le changer pour une partie.</p>
      <div class="row"><button class="btn small" id="hcSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#hcSave').onclick = async () => {
        const v = sh.querySelector('#hcIn').value.trim();
        if (v && !validIndex(v)) return toast('Entrez un index valide (ex. 12,4).');
        try { await Store.majJoueur(p.id, { index: v ? v.replace(',', '.') : '' }); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Index enregistré.'); render(); }
        catch (er) { toast('Impossible : ' + er.message); }
      };
      setTimeout(() => { const i = sh.querySelector('#hcIn'); if (i) { i.focus(); i.select(); } }, 50);
    });
  });
  // Tertre par défaut d'un joueur (le même que dans son Profil) : l'organisateur peut le choisir dans Joueurs
  function tertreBouton(p) {
    const t = p.tertreDefaut || '', txt = t ? 'Tertre ' + esc(t) : (canOrganize() ? '+ Tertre' : 'Tertre —');
    return canOrganize() ? `<button class="btn ghost small pl-hcp" data-ptertre="${esc(p.id)}" type="button" aria-label="Tertre de ${esc(p.name)}">${txt}</button>` : `<span class="pl-hcp">${txt}</span>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ptertre]'); if (!b) return;
    const p = [...(S.players || []), ...(S.bank || [])].find(x => x.id === b.dataset.ptertre); if (!p) return;
    const tees = tertresConnus(); if (p.tertreDefaut && !tees.includes(p.tertreDefaut)) tees.unshift(p.tertreDefaut);
    openSheet(`<h3>Tertre de ${esc(p.name)}</h3><p class="note">Son tertre habituel : il sert quand il n’en choisit pas en répondant Oui.</p>
      <div class="seg org-tees">${tees.map(t => `<button type="button" data-ptt="${esc(t)}" aria-pressed="${p.tertreDefaut === t}"><b>${esc(t)}</b></button>`).join('')}</div>
      <div class="row">${p.tertreDefaut ? '<button class="btn ghost small" data-ptt="" type="button">Aucun</button>' : ''}<button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-ptt]').forEach(x => x.onclick = async () => {
        try { await Store.majJoueur(p.id, { tertreDefaut: x.dataset.ptt }); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Tertre enregistré.'); render(); }
        catch (er) { toast('Impossible : ' + er.message); }
      });
    });
  });
  function hcpAdvice(d) {
    const f = d.format, n = d.count;
    if (f === 'match') return 'Pour le match play : en bas handicap, le meilleur joue à 0 et l’autre reçoit la différence de coups. C’est la façon habituelle.';
    if (f === 'nassau' && n === 2) return 'Pour le Nassau à deux : en bas handicap, le meilleur joue à 0 et l’autre reçoit la différence.';
    if (f === 'neuf') return 'Pour le 9 points : en bas handicap, le meilleur des trois joue à 0 et les deux autres reçoivent la différence.';
    if (f === 'skins') return 'Pour les skins : chacun joue contre tous ; le bas handicap garde les écarts de coups entre les joueurs.';
    if (f === 'wolf' || f === 'sixes') return `${pourJeu(f)} : les équipes changent en cours de partie ; le bas handicap garde les mêmes écarts de coups.`;
    if (teamGame(f, n)) return `${pourJeu(f)} : les coups se calculent par joueur, puis l’équipe compte ses scores nets.`;
    return 'Les coups de chacun se calculent à partir de son index et de son tertre.';
  }
  function vSetup() {
    $('#barTitle').textContent = 'Nouvelle partie';
    const d = S.draft || (S.draft = newDraft());
    while (d.players.length < 4) d.players.push({ name: '', index: '', tee: (d.players[0] || {}).tee || 'II' });
    syncCount(d);
    const games = gamesFor(d.count); if (!games.includes(d.format)) d.format = games[0];
    const teamsUsed = teamGame(d.format, d.count);
    // Le bas handicap selon le jeu : obligatoire (pas de choix), recommandé ou au choix
    const hcpR = hcpRegle(d.format); if (!d.sansJeu && hcpR === 'oblige') d.mode = 'bas';
    const od = d.offre ? offreDates().find(x => x.key === d.offre) : null;
    const fromOffre = od ? S.courses.find(x => x.name === od.course) : null;
    // Partie préparée depuis Organiser : en-tête « date » puis le terrain (on touche le terrain pour voir sa fiche)
    const dtOffre = d.offre ? +String(d.offre).split('|')[1] || 0 : 0;
    const jourOffre = ms => { const t = new Date(ms).toLocaleString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(' h 00', ' h').replace(/(\d+):(\d+)/, '$1 h $2'); return t.charAt(0).toUpperCase() + t.slice(1); };
    if (fromOffre) d.courseId = fromOffre.id;
    const c = S.courses.find(x => x.id === d.courseId) || S.courses[0];
    if (c && !c.tees.find(t => t.name === d.players[0].tee)) d.players.forEach(p => (p.tee = c.tees[0].name));
    // Tertres d'une partie préparée : ceux choisis par les joueurs en répondant Oui, ou ceux de l'organisateur
    const oPrep = d.offre ? (S.offres || []).find(x => x.id === String(d.offre).split('|')[0]) : null, teesC = c ? c.tees.map(t => t.name) : [];
    if (!d.offre) d.tertreMode = 'org'; else if (!d.tertreMode) d.tertreMode = oPrep && oPrep.tertreChoix === 'joueur' ? 'joueur' : 'org';
    const toutesLignes = () => d.groupes ? d.groupes.flatMap((g, k) => k === (d.gi || 0) ? d.players : g.players) : d.players;
    const tousJoueurs = () => toutesLignes().filter(p => String(p.name || '').trim());
    // Le tertre de tous (Je choisis pour eux) et celui de ceux qui n'ont pas choisi (Les joueurs choisissent)
    if (!teesC.includes(d.teeTous)) d.teeTous = oPrep && teesC.includes(oPrep.tertre) ? oPrep.tertre : teesC.includes(d.players[0].tee) ? d.players[0].tee : teesC[0];
    if (!teesC.includes(d.teeSans)) d.teeSans = d.teeTous;
    // Plus de carte Tertres (demande de Francois, 4 décembre 2026) : le tertre donné en répondant Oui, sinon le tertre par défaut du joueur (Profil ou Joueurs), sinon le premier du terrain
    if (teesC.length) toutesLignes().forEach(p => { const nm = String(p.name || '').trim(), man = nm && (d.teesManuels || {})[L.norm(nm)], t = nm && oPrep ? tertreDe(oPrep, nm) : '', fj = nm && (S.players || []).find(x => L.norm(x.name) === L.norm(nm)), td = fj && fj.tertreDefaut;
      if (man && teesC.includes(man)) p.tee = man; else if (t && teesC.includes(t)) p.tee = t; else if (td && teesC.includes(td)) p.tee = td; else p.tee = ''; });
    // L'index vient du profil du joueur
    tousJoueurs().forEach(p => { const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)), h = fj ? hcpJoueur(fj) : ''; if (h) p.index = h.replace('.', ','); });
    const duProfil = p => { const fj = String(p.name || '').trim() && (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)); return !!(fj && hcpJoueur(fj)); };
    const teeOpts = sel => (c ? c.tees : []).map(t => `<option value="${esc(t.name)}" ${t.name === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
    // Une ligne par joueur : le nom seulement. L'index vient du profil (une case seulement pour un invité sans profil),
    // le tertre de la carte Tertres, le responsable d'un menu sous les joueurs (demande de Francois, 3 décembre 2026)
    const lignesJoueurs = () => d.players.map((p, i) => `
          <div class="prow">
            <label>Joueur ${i + 1}${i === 2 ? ' <small class="opt">(vide : partie à 2, en match play)</small>' : i === 3 ? ' <small class="opt">(vide : partie à 3, le 9 points)</small>' : ''}${playerPicker(d, i)}</label>
          </div>`).join('') + (filledIdx(d).length ? `<label class="np-resp">Responsable de la partie<select id="respSel">${filledIdx(d).map(i => `<option value="${i}" ${d.responsable === i ? 'selected' : ''}>${esc(d.players[i].name)}</option>`).join('')}</select></label>` : '');
    return `
      ${d.players.map((_, i) => `<datalist id="playerList${i}">${listOptions(d, i)}</datalist>`).join('')}
      ${d.voyage ? `<section class="card np-tete"><h2>${esc(d.voyage.nom)} · jour ${d.voyage.jour + 1}</h2><p class="np-terrain">${esc(new Date(d.voyage.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}</p></section>` : ''}
      ${dtOffre ? `<section class="card np-tete"><h2>${esc(jourOffre(dtOffre))}</h2>${fromOffre ? `<button class="np-terrain" type="button" data-fiche-terrain="${esc(fromOffre.id)}">${esc(fromOffre.name)} <span aria-hidden="true">›</span></button>` : od ? `<p class="np-terrain">${esc(od.course)}</p>` : ''}</section>` : ''}
      ${fromOffre || (dtOffre && od) ? '' : `<section class="card">
        <div class="step">Terrain</div>
        ${!S.courses.length ? `<p class="note">Aucun terrain pour l’instant : l’équipe du Fanion les ajoute.</p><button class="btn" data-addcourse type="button">Demander un terrain</button>` : `<select id="course">${S.courses.map(x => `<option value="${esc(x.id)}" ${x.id === d.courseId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <p class="note">Le terrain n’est pas dans la liste ? <button class="linkbtn" data-addcourse type="button">Demander un terrain</button> : l’équipe du Fanion l’ajoute.</p>`}
      </section>`}
      ${d.offre ? '' : `<section class="card">
        <div class="step">On joue</div>
        <div class="seg holes-seg">${[['18', '18 trous', '1 à 18'], ['front', '9 trous aller', '1 à 9'], ['back', '9 trous retour', '10 à 18']].map(([k, t, r]) => `<button type="button" data-holes="${k}" aria-pressed="${(d.holes || '18') === k}"><b>${t}</b><small>Trous ${r}</small></button>`).join('')}</div>
      </section>`}
      <section class="card">
        <div class="step">${d.groupes ? nomGroupe(d) + 's' : 'Joueurs'}</div>
        ${dtOffre && oPrep ? `<div class="seg src-seg"><button type="button" data-np-vue="oui" aria-pressed="${d.vueNon !== true}"><b>Présents</b><small>Ont dit Oui</small></button><button type="button" data-np-vue="non" aria-pressed="${d.vueNon === true}"><b>Non présents</b><small>Ont dit Non ou pas répondu</small></button></div>` : offreDates().length ? `<div class="seg src-seg"><button type="button" data-src="offre" aria-pressed="${useOffres(d)}"><b>Présents</b><small>À une date offerte</small></button><button type="button" data-src="libre" aria-pressed="${!useOffres(d)}"><b>Tous les joueurs actifs</b><small>Partie libre</small></button></div>` : ''}
        ${useOffres(d) ? `${dtOffre ? '' : `<label>Choisir parmi ceux qui ont répondu pour cette partie<select id="offPick"><option value="">— La date de la partie —</option>${offreDates().map(x => `<option value="${x.key}" ${d.offre === x.key ? 'selected' : ''}>${esc(x.label)} (${x.names.length} dispo)</option>`).join('')}</select></label>`}
        ${d.offre ? (() => { const nm = (offreDates().find(x => x.key === d.offre) || { names: [] }).names; return `${nm.length >= 3 && !d.groupes ? `<div class="row grp-acts"><span class="note">Former les groupes :</span><button class="btn small" data-sgroups="varier" type="button">Varier les partenaires</button><button class="btn ghost small" data-sgroups="hasard" type="button">Au hasard</button><span class="note">ou choisissez les joueurs ci-dessous (manuel).</span></div>` : ''}`; })() : ''}` : ''}
        ${(S.quatuors || []).length && !d.groupes ? `<label>Quatuor<select id="quatPick"><option value="">— Choisir un quatuor (facultatif) —</option>${S.quatuors.map(x => `<option value="${esc(x.id)}">${esc(x.name || x.players.join(', '))}</option>`).join('')}</select></label>` : ''}
        ${d.groupes && (d.offre || d.voyage) ? (() => { const oui = d.voyage ? joueursPlaces(d).map(p => p.name) : (offreDates().find(x => x.key === d.offre) || { names: [] }).names;
          // Non présents : les invités qui ont dit Non à cette date, ou qui n'ont pas répondu
          const reps = oPrep ? offreReps(oPrep) : [], ouiN = oui.map(L.norm), nonL = d.vueNon && oPrep ? (oPrep.invites || reps.map(r => r.name)).filter(n => !ouiN.includes(L.norm(n))).map(n => { const r = reps.find(x => L.norm(x.name || '') === L.norm(n)); return esc(n) + (r ? ' (non)' : ' (pas répondu)'); }) : null;
          return `<div class="np-oui"><p class="np-oui-noms">${nonL ? (nonL.length ? nonL.join(', ') : 'Tout le monde a dit Oui') : oui.length ? oui.map(esc).join(', ') : 'Personne pour l’instant'}</p><button class="btn small" type="button" data-np-fs>Foursomes</button></div>`; })() : ''}
        ${d.groupes ? `<div class="np-fs-liste">${d.groupes.map((g, k) => {
          // Les foursomes formés se montrent seulement en liste : plus de menus Joueur 1 à 4 (demande de Francois, 4 décembre 2026).
          // Pour les changer : le bouton Foursomes (Manuel, Aléatoire ou Intelligent).
          const pl = k === (d.gi || 0) ? d.players : g.players, resp = k === (d.gi || 0) ? (d.responsable || 0) : (g.responsable || 0);
          return `<div class="np-fs"><h3>${nomGroupe(d)} ${k + 1}</h3><p class="np-fs-noms">${pl.filter(p => String(p.name || '').trim()).map(p => `${esc(p.name)}${String(p.index || '').trim() ? ' · ' + esc(String(p.index).replace('.', ',')) : ' · <span class="manque">index ?</span>'}${p.tee ? ' · ' + esc(p.tee) : ''}${resp === pl.indexOf(p) ? ' <i title="Responsable">★</i>' : ''}`).join('<br>') || 'Personne pour l’instant'}</p></div>`; }).join('')}</div>` : lignesJoueurs()}
      </section>
      ${tousJoueurs().length ? `<section class="card">
        <div class="step">Tertre et index</div>
        <p class="note">Le tertre et l’index viennent du compte de chaque joueur (ou de sa réponse). S’il manque quelque chose, remplissez-le avant de créer la carte.</p>
        <div class="np-ptees">${(d.groupes ? d.groupes.map((g, k) => [k, k === (d.gi || 0) ? d.players : g.players]) : [[-1, d.players]]).flatMap(([k, pl]) => pl.map((p, i) => [k, i, p])).filter(([, , p]) => String(p.name || '').trim()).map(([k, i, p]) => `<div class="np-ptee"><span>${esc(p.name)}</span>
          ${teesC.length ? `<select data-np-ptee="${k}|${i}" class="${teesC.includes(p.tee) ? '' : 'vide'}" aria-label="Tertre de ${esc(p.name)}">${teesC.includes(p.tee) ? '' : '<option value="" selected>Tertre ?</option>'}${teesC.map(t => `<option value="${esc(t)}" ${p.tee === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
          ${duProfil(p) ? `<span class="np-pidx">Index ${esc(String(p.index).replace('.', ','))}</span>` : `<input data-np-pidx="${k}|${i}" class="${String(p.index || '').trim() ? '' : 'vide'}" type="text" inputmode="decimal" placeholder="Index ?" value="${esc(p.index || '')}" aria-label="Index de ${esc(p.name)}">`}</div>`).join('')}</div>
      </section>` : ''}
      <section class="card">
        <div class="step">Jeu</div>
        <div class="seg np-jeu-choix"><button type="button" data-sansjeu="0" aria-pressed="${!d.sansJeu}"><b>Jeu</b><small>On joue pour des points</small></button><button type="button" data-sansjeu="1" aria-pressed="${!!d.sansJeu}"><b>Pas de jeu</b><small>Seulement les coups</small></button></div>
        ${d.sansJeu ? `<p class="note">Pas de jeu : on compte seulement les coups de chacun, au brut et au net.</p>` : `
        <div class="games">${games.map(x => `<button type="button" data-game="${x}" aria-pressed="${d.format === x}">${esc(fmtLabel(x))}<span class="info" role="button" data-info="jeu-${esc(x)}" aria-label="Explication et animation : ${esc(fmtLabel(x))}">i</span></button>`).join('')}</div>
        ${d.format === 'wolf' ? `<p class="note">Le loup tourne dans l’ordre des joueurs : joueur 1 au trou 1, joueur 2 au trou 2, etc.</p>` : ''}
        ${d.format === 'sixes' ? `<p class="note">Équipes : joueurs 1+2 contre 3+4 (trous 1 à 6), 1+3 contre 2+4 (7 à 12), 1+4 contre 2+3 (13 à 18) ; sur 9 trous, on change aux 3 trous.</p>` : ''}
        `}
      </section>
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Argent ${info(d.format === 'pelland' ? 'argent' : 'jeu-' + d.format)}</div>
        ${d.format !== 'pelland' ? `<div class="row" style="flex-wrap:nowrap"><label style="flex:1">${({ neuf: 'Par point', bestball: 'Par trou gagné', match: 'Pour la partie', nassau: 'Par pari', vegas: 'Par point', wolf: 'Par point', sixes: 'Par tranche gagnée', skins: 'Par skin' })[d.format] || 'Par point'}<span class="money-in"><input id="ppt" type="text" inputmode="decimal" placeholder="1" value="${esc(fmtIn(d.perPoint))}"><i>$</i></span></label><span style="flex:1"></span></div>
        <p class="note">${esc(ruleText(fakeG(d.format)))} ${esc(gainRule({ ...fakeG(d.format), perPoint: d.perPoint }))}.</p>` : `<div class="row" style="flex-wrap:nowrap">
          <label style="flex:1">La game commence à<span class="money-in"><input id="stake" type="text" inputmode="decimal" placeholder="0" value="${esc(fmtIn(d.stake))}"><i>$</i></span></label>
          <label style="flex:1">À chaque revirement<span class="money-in"><input id="lcv" type="text" inputmode="decimal" placeholder="0" value="${esc(fmtIn(d.leadChangeValue))}"><i>$</i></span></label>
        </div>
        <div class="row" style="flex-wrap:nowrap">
          <label style="flex:1">Par point net<span class="money-in"><input id="ppt" type="text" inputmode="decimal" placeholder="1" value="${esc(fmtIn(d.perPoint))}"><i>$</i></span></label>
          <label style="flex:1">Chaque normale 3<span class="money-in"><input id="p3v" type="text" inputmode="decimal" placeholder="5" value="${esc(fmtIn(d.par3Value))}"><i>$</i></span></label>
        </div>`}
      </section>`}
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Extras, en plus du jeu</div>
        <p class="note step-for">Facultatif : ils se jouent par-dessus le jeu choisi.</p>
        <div class="extras-choix">${[['snake', 'Snake', 'Celui qui fait 3 roulés prend le serpent ; à la fin, il paie chaque joueur.'], ['junk', 'Junk', 'Oiselet, sandy, greenie, chippy, poley, barkie : chacun reçoit le montant de chaque joueur.'], ['bbb', 'Bingo Bango Bongo', 'Trois points par trou : premier sur le vert, plus près du drapeau, premier dans le trou. Chaque point d’écart vaut le montant.']].map(([k, nom, txt]) => `<label class="extra-ligne"><input type="checkbox" data-extra-on="${k}" ${d['x' + k] ? 'checked' : ''}><span><b>${nom}</b><small>${txt}</small></span><span class="money-in"><input type="text" inputmode="decimal" data-extra-val="${k}" placeholder="1" value="${esc(fmtIn(d['x' + k + 'V'] || ''))}"><i>$</i></span></label>`).join('')}</div>
      </section>`}
      ${!teamsUsed || d.sansJeu ? '' : `<section class="card">
        <div class="step">Équipes ${info('equipes')}</div>
        <p class="note step-for">${esc(pourJeu(d.format))} : deux équipes de deux, pour toute la partie.</p>
        <div class="seg">
          <button type="button" data-tmode="auto" aria-pressed="${d.teamMode === 'auto'}"><b>Meilleur + Pire</b><small>Les deux du milieu ensemble</small></button>
          <button type="button" data-tmode="manual" aria-pressed="${d.teamMode === 'manual'}"><b>Je choisis</b><small>Qui joue avec qui</small></button>
        </div>
        ${d.teamMode === 'manual' ? `<label>Partenaire de ${esc(d.players[0].name || 'joueur 1')}<select id="partner">${[1, 2, 3].map(i => `<option value="${i}" ${d.teams && d.teams[0].includes(i) ? 'selected' : ''}>${esc(d.players[i].name || 'Joueur ' + (i + 1))}</option>`).join('')}</select></label>` : ''}
      </section>`}
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Handicap ${info('handicap')}</div>
        <p class="note step-for">${esc(hcpAdvice(d))}</p>
        ${hcpR === 'oblige' ? `<p class="note"><b>Bas handicap obligatoire pour ce jeu :</b> le plus bas joue à 0, les autres reçoivent la différence.</p>` : `<div class="seg">
          <button type="button" data-mode="bas" aria-pressed="${d.mode === 'bas'}"><b>Bas handicap${hcpR === 'recommande' ? ' <span class="reco">Recommandé</span>' : ''}</b><small>Le plus bas joue à 0, les autres reçoivent la différence</small></button>
          <button type="button" data-mode="full" aria-pressed="${d.mode === 'full'}"><b>Full handicap</b><small>Chacun reçoit son handicap de parcours</small></button>
        </div>`}
      </section>`}
      <section class="card">
        <div class="step">${teamsUsed && !d.sansJeu ? 'Coups et équipes' : 'Coups'}</div>
        <div id="pv" class="preview">${previewHtml(d)}</div>
        <p class="note" id="missingNote">${manqueTout(d).length ? 'Il manque ' + esc(manqueTout(d).join(', ')) + '.' : ''}</p>
        <button class="btn" id="create" type="button" ${manqueTout(d).length ? 'disabled' : ''}>${d.cartes ? (lotsFoursomes(d).length > 1 ? 'Enregistrer les cartes' : 'Enregistrer la carte') : d.groupes && lotsFoursomes(d).length > 1 ? `Créer les ${lotsFoursomes(d).length} cartes de pointage` : 'Créer la carte de pointage'}</button>
        ${d.offre && canOrganize() ? `<div class="row np-suite"><button class="btn ghost small" type="button" data-np-pause>Pause</button><button class="btn ghost small danger-txt" type="button" data-np-effacer>${S.confirmEffPrep ? 'Effacer pour de vrai ?' : 'Effacer'}</button></div>
        <p class="note">Sur pause : tu reprends plus tard avec « Reprendre » dans Organiser. Effacer : on oublie cette préparation (l’invitation et les réponses restent).</p>` : ''}
      </section>`;
  }
  // Noms de la bibliothèque pas encore choisis dans les autres cases
  // Menu déroulant des joueurs de la bibliothèque (sans ceux déjà choisis) + « Autre… » pour taper un nom
  // Nouvelle partie : à partir des réponses aux dates offertes, ou partie libre avec tous les joueurs
  const useOffres = d => offreDates().length > 0 && d.src !== 'libre';
  function playerPicker(d, i) {
    const p = d.players[i];
    const inLib = S.players.some(x => L.norm(x.name) === L.norm(p.name || ''));
    const needDate = useOffres(d), custom = !S.players.length;
    const taken = d.players.map((q, j) => j !== i ? L.norm(q.name || '') : '').filter(Boolean).concat(autresFoursomes(d));
    const dispo = d.offre ? ((offreDates().find(x => x.key === d.offre) || {}).names || []).map(L.norm) : null;
    if (needDate && !d.offre) return `<select id="ps${i}" disabled><option>— Choisissez d’abord la date —</option></select>`;
    const opts = S.players.filter(x => !taken.includes(L.norm(x.name)) && (!dispo || dispo.includes(L.norm(x.name))));
    void inLib;
    const sel = S.players.length ? `<select id="ps${i}"><option value="">— Choisir —</option>${opts.map(x => `<option value="${esc(x.name)}" ${!custom && L.norm(x.name) === L.norm(p.name || '') ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : '';
    const inp = custom ? `<input id="pn${i}" type="text" value="${esc(p.name)}" placeholder="Prénom et nom" autocapitalize="words" ${S.players.length ? 'style="margin-top:6px"' : ''}>` : '';
    return sel + inp;
  }
  const autresFoursomes = d => d.groupes ? d.groupes.filter((g, k) => k !== (d.gi || 0)).flatMap(g => g.players.map(p => L.norm(p.name || ''))).filter(Boolean) : [];
  function listOptions(d, i) {
    const taken = d.players.map((p, j) => j !== i ? L.norm(p.name || '') : '').filter(Boolean).concat(autresFoursomes(d));
    return S.players.filter(p => !taken.includes(L.norm(p.name))).map(p => `<option value="${esc(p.name)}"></option>`).join('');
  }
  function money(v) { const x = parseFloat(String(v || '').replace(',', '.').replace(/[^0-9.]/g, '')); return isNaN(x) ? 0 : x; }
  function fmtIn(v) { if (String(v || '').trim() === '') return ''; return money(v).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // 15 $ ; les cents seulement s'il y en a (2,50 $)
  const fmt$ = x => { const n = Number(x || 0); const d = Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2; return n.toLocaleString('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' $'; };
  // « 11 coups : 1 2 3 4 5 7 8 9 10 12 14 » (un chiffre en double = 2 coups sur ce trou)
  function strokeHoles(g, p) {
    if (!p.strokes) return 'Aucun coup';
    const list = [];
    for (let h = 1; h <= 18; h++) { const k = L.strokesOnHole(p.strokes, g.course.holes[h - 1].si); if (k > 0) list.push(k > 1 ? `${h}×${k}` : String(h)); else if (k < 0) list.push(`${h}(−)`); }
    return `<b>${Math.abs(p.strokes)} ${BALL}${p.strokes < 0 ? ' à redonner' : ''}</b> : ${list.join('\u00a0- ')}`;
  }
  function draftTeams(d, ps) { return d.teamMode === 'manual' && d.teams ? L.orderTeams(ps, d.teams) : L.makeTeams(ps); }
  function teamQuestion(d, ps) {
    const t = L.makeTeams(ps), n = i => ps[i].name;
    return `Pour les équipes, le meilleur avec le moins bon, donc ${n(t[0][0])} et ${n(t[0][1])} chez les Rouges, ${n(t[1][0])} et ${n(t[1][1])} chez les Bleus ? Dites oui, ou dites qui joue avec qui.`;
  }
  function previewHtml(d) {
    const pv = draftPreview(d);
    if (!pv || !pv.ready) return `<p class="note">Entrez au moins deux prénoms et leur index pour voir les coups${d.count === 4 ? ' et les équipes' : ''}.</p>`;
    return `<table><thead><tr><th>Joueur</th><th>Tertre</th><th style="text-align:right">Index</th><th style="text-align:right">Hcp</th><th style="text-align:right">Coups</th></tr></thead><tbody>
      ${pv.ps.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.tee)}</td><td class="n">${String(p.index).replace('.', ',')}</td><td class="n">${p.courseHandicap}</td><td class="n"><b>${p.strokes}</b></td></tr>`).join('')}
      </tbody></table>${!teamGame(d.format, d.count) ? '' : d.teamMode ? teamsHtml(pv.ps, draftTeams(d, pv.ps)) : '<p class="note">Choisissez la formation des équipes plus haut, à l\'étape Équipes.</p>'}<p class="note">${d.mode === 'full' ? '<b>Coups</b> : chaque joueur reçoit son handicap de parcours (Hcp).' : '<b>Coups</b> = Hcp du joueur − Hcp le plus bas du groupe. Le meilleur joue à 0.'}${coupsCalc(pv.ps, d.mode)} Les coups se placent d’abord sur les trous les plus difficiles : 7 coups, 1 par trou, pour des trous de difficulté 1 à 7. Au-delà de 18 coups, on recommence : un 2<sup>e</sup> coup sur les trous les plus difficiles.</p>`;
  }

  // « Claude : 12 − 7 = 5 coups (trous de difficulté 1 à 5) »
  function coupsCalc(ps, mode) {
    const lo = Math.min(...ps.map(p => p.courseHandicap));
    return '<span class="coups-calc">' + ps.map(p => `<span><b>${esc(p.name)}</b> : ${mode === 'full' ? `Hcp ${p.courseHandicap}` : `${p.courseHandicap} − ${lo}`} = <b>${p.strokes} coup${Math.abs(p.strokes) > 1 ? 's' : ''}</b></span>`).join('') + '</span>';
  }
  const teamOf = (g, i) => L.getTeams(g).findIndex(x => x.includes(i));
  // Résumé : Bleus à gauche, Rouges à droite ; nom, index, score ; points et argent de l'équipe.
  function summaryHtml(g, tots, p3) {
    const T = L.getTeams(g), pts = L.teamPoints(g).tot, money = p3.money;
    const fmt = n => n === 0 ? 'E' : (n > 0 ? '+' + n : '−' + (-n));
    const cell = pi => { const p = g.players[pi], t = tots[pi]; return `<div class="sm-p"><div class="sm-n">${esc(p.name)}${g.responsable === pi ? ' ★' : ''}</div><div class="sm-i">Index ${String(p.index).replace('.', ',')}</div><div class="sm-s">${t.played ? t.gross : '–'}</div><div class="sm-i">${t.played ? `net ${t.net} (${fmt(t.netToPar)})` : '&nbsp;'}</div></div>`; };
    return `<section class="summary">${[1, 0].map(k => `<div class="sm-team t${k}">
        <div class="sm-players">${T[k].map(cell).join('')}</div>
        <div class="sm-foot"><div><b>${pts[k]}</b> point${pts[k] > 1 ? 's' : ''}</div><div><b>${money[k]} $</b></div></div>
      </div>`).join('')}</section>`;
  }
  function teamsHtml(players, teams, pts, money) {
    const lead = pts && pts[0] !== pts[1] ? (pts[0] > pts[1] ? 0 : 1) : -1;
    return `<div class="teams">${teams.map((t, k) => `<div class="team t${k} ${lead === k ? 'lead' : ''}"><span class="step tn">${L.TEAMS[k]}</span><b>${t.map(i => esc(players[i].name)).join(' et ')}</b>${pts ? `<span class="tp num">${pts[k]} <small>pts</small>${money ? ` <small class="money">· ${money[k]} $</small>` : ''}</span>` : ''}<span class="note">index ${t.map(i => String(players[i].index).replace('.', ',')).join(' et ')}</span></div>`).join('')}</div>`;
  }

  // Créer une partie : d'abord le type, partie normale ou compétition
  function typePartieSheet() {
    openSheet(`<h3>Quel type de partie ?</h3>
      <div class="type-partie">
        <button class="type-choix" data-tp="normale" type="button"><span aria-hidden="true">⛳</span><span><b>Partie normale</b><small>Une partie entre amis : terrain, joueurs, jeu (Nassau, skins, Vegas, match…) et montants.</small></span></button>
        <button class="type-choix" data-tp="comp" type="button"><span aria-hidden="true">🏆</span><span><b>Compétition</b><small>Un tournoi avec classement : match play, Texas scramble, Stableford… avec équipes et handicaps.</small></span></button>
      </div>
      <button class="btn ghost" data-close type="button">Annuler</button>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { closeSheet(); if (b.dataset.tp === 'normale') go('setup'); else go('comps', { compLive: false }); });
    });
  }
  // ==== src/golf/rejoindre.js ====
  // ---------------- Rejoindre ----------------
  function vJoin() {
    $('#barTitle').textContent = 'Rejoindre';
    return `<section class="card"><h2>Code de la partie</h2>
      <p class="note">Le responsable voit le code en haut de sa carte (4 lettres).</p>
      <input id="code" type="text" autocapitalize="characters" maxlength="8" placeholder="ABCD" style="font-family:var(--display);font-size:28px;letter-spacing:.2em;text-transform:uppercase">
      <button class="btn" id="joinBtn" type="button">Ouvrir la partie</button>
      ${Store.mode === 'local' ? '<div class="warn">En mode local, seules les parties créées sur ce téléphone sont accessibles.</div>' : ''}</section>`;
  }
  // ==== src/golf/extras.js ====
  // =====================================================================
  // Extras pendant la partie (Snake, Junk et Bingo Bango Bongo) : sur le trou en cours, les roulés de chacun et les exploits à cocher ;
  // puis le bilan (qui a le serpent, les points, l'argent des extras). Les calculs sont dans logic.js (snakeState, junkCounts, bbbPoints, extrasGains).
  // =====================================================================
  function extrasHtml(g, h, owner) {
    const x = g.extras || {}; if (!x.snake && !x.junk && !x.bbb) return '';
    const e = (g.events || {})[h] || {}, par = L.holeInfo(g, h, 0).par, gains = L.extrasGains(g), s = L.snakeState(g), c = L.junkCounts(g), pts = L.bbbPoints(g), b3 = e.bbb || {};
    const lignes = g.players.map((pl, i) => {
      const pu = (e.putts || [])[i], j = (e.junk || {})[i] || [];
      return `<div class="ex-joueur"><b>${esc(pl.name.split(' ')[0])}${s.holder === i && x.snake ? ' <span class="ex-serpent" title="A le serpent">🐍</span>' : ''}</b>
        ${x.snake ? `<div class="ex-roules" aria-label="Roulés de ${esc(pl.name)}">${owner ? `<button type="button" data-ex-putt="${i}:-1" aria-label="Un roulé de moins">−</button>` : ''}<span>${pu == null ? '–' : pu} roulé${pu > 1 ? 's' : ''}</span>${owner ? `<button type="button" data-ex-putt="${i}:1" aria-label="Un roulé de plus">+</button>` : ''}</div>` : ''}
        ${x.junk ? `<div class="ex-junk">${Object.entries(L.JUNK).filter(([k]) => k !== 'greenie' || par === 3).map(([k, nom]) => `<button type="button" class="chip ${j.includes(k) ? '' : 'alt'}" ${owner ? `data-ex-junk="${i}:${k}"` : 'disabled'} aria-pressed="${j.includes(k)}">${nom}</button>`).join('')}</div>` : ''}
        ${x.bbb ? `<div class="ex-junk ex-bbb">${Object.entries(L.BBB).map(([k, nom]) => `<button type="button" class="chip ${b3[k] === i ? '' : 'alt'}" ${owner ? `data-ex-bbb="${i}:${k}"` : 'disabled'} aria-pressed="${b3[k] === i}">${nom}</button>`).join('')}</div>` : ''}</div>`;
    }).join('');
    const argent = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt$(Math.abs(v));
    return `<section class="card extras-carte"><h3>Extras · trou ${h}</h3>
      <p class="note">${x.snake ? `Snake : ${fmt$(x.snake)} par joueur.` : ''} ${x.junk ? `Junk : ${fmt$(x.junk)} par exploit, de chaque joueur. L’oiselet au brut se compte tout seul.` : ''} ${x.bbb ? `Bingo Bango Bongo : ${fmt$(x.bbb)} par point d’écart. Bingo : premier sur le vert ; Bango : le plus près du drapeau ; Bongo : premier dans le trou.` : ''}</p>
      <div class="ex-joueurs">${lignes}</div>
      <div class="ex-bilan">${x.snake ? `<p>${s.holder == null ? 'Personne n’a encore le serpent.' : `🐍 <b>${esc(g.players[s.holder].name)}</b> a le serpent (depuis le trou ${s.hole}). À la fin, qui a le serpent paie ${fmt$(x.snake)} à chacun.`}</p>` : ''}
        ${x.junk ? `<p>Junk : ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${c[i].total}`).join(' · ')}</p>` : ''}
        ${x.bbb ? `<p>Bingo Bango Bongo : ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${pts[i]} pt${pts[i] > 1 ? 's' : ''}`).join(' · ')}</p>` : ''}
        <p><b>Argent des extras :</b> ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${argent(gains[i].total)}`).join(' · ')}</p></div></section>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'game' || !S.game) return;
    const pb = e.target.closest('[data-ex-putt]'), jb = e.target.closest('[data-ex-junk]'), bb = e.target.closest('[data-ex-bbb]');
    if (!pb && !jb && !bb) return;
    const g = S.game, h = g.currentHole || 1;
    if (pb) { const [i, d] = pb.dataset.exPutt.split(':').map(Number), cur = ((g.events || {})[h] || {}).putts || []; const v = cur[i] == null ? (d > 0 ? 1 : 0) : cur[i] + d; commit([{ type: 'extra', hole: h, player: i, putts: Math.max(0, v) }], false); }
    if (jb) { const [i, k] = jb.dataset.exJunk.split(':'), on = jb.getAttribute('aria-pressed') !== 'true'; commit([{ type: 'extra', hole: h, player: +i, junk: k, on }], false); }
    if (bb) { const [i, k] = bb.dataset.exBbb.split(':'); commit([{ type: 'extra', hole: h, player: +i, bbb: k }], false); }
  });
  // ==== src/golf/partie.js ====
  // ---------------- Partie ----------------
  // Verges du trou pour les tertres joués dans la partie (cartes préparées dans la console depuis le 9 décembre 2026).
  // Rien si la carte du terrain n'a pas de verges.
  function vergesTrou(g, h) {
    const tees = ((g.course || {}).tees || []).filter(t => Array.isArray(t.yards) && t.yards[h - 1] > 0);
    if (!tees.length) return '';
    const joues = [...new Set((g.players || []).map(p => p.tee).filter(Boolean))];
    const l = (joues.length ? tees.filter(t => joues.includes(t.name)) : tees.slice(0, 1)).slice(0, 3);
    return l.map(t => `${t.yards[h - 1]} v${l.length > 1 || joues.length ? ' (' + esc(t.name) + ')' : ''}`).join(' · ');
  }
  // L'en-tête d'une partie, comme la page d'une ronde : le lieu et la date bien visibles (Francois, 8 décembre 2026)
  function partieTete(g) {
    if (!g || !g.course) return '';
    const fini = g.status === 'terminée', n = (g.players || []).length, d = g.createdAt ? new Date(g.createdAt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long' }) : '';
    return `<section class="ronde-tete partie-tete"><div><h2>Partie ${fini ? 'terminée' : 'en cours'}</h2>
      <p class="ronde-infos"><span>📍 ${esc(g.course.name)}</span>${d ? `<span>📅 ${esc(d)}</span>` : ''}<span>👥 ${n} joueur${n > 1 ? 's' : ''}</span><span class="org-prep ${fini ? 'fini' : ''}">${fini ? 'Terminée' : 'En cours'}</span></p></div></section>`;
  }
  // Le 19e trou (Francois, 8 décembre 2026) : en haut d'une partie terminée, le résultat, les beaux coups, qui doit quoi
  // et un mot de Samuel, avec « Partager le résumé » et « Proposer la revanche »
  function resumeFaits(g) {
    const ps = g.players || [], pre = i => String((ps[i] || {}).name || '').split(' ')[0], G = gainsPartie(g);
    const moi = [typeof monNomDans === 'function' ? monNomDans(g.groupId) : '', ls.get('pelland.me', '')].filter(Boolean).map(L.norm);
    const estMoi = i => moi.includes(L.norm((ps[i] || {}).name || ''));
    let gagnant = '', gagnantMoi = '';
    if (Array.isArray(g.teams) && ps.length === 4) { const eq = L.getTeams(g), s = eq.map(t => t.reduce((a, i) => a + (G[i] || 0), 0)), w = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1;
      if (w >= 0) { gagnant = `Les ${w === 0 ? 'Rouges' : 'Bleus'} gagnent : ${eq[w].map(pre).join(' et ')}`; if (eq[w].some(estMoi)) gagnantMoi = `Ton équipe gagne : ${eq[w].map(i => estMoi(i) ? 'toi' : pre(i)).join(' et ')}`; } }
    if (!gagnant) { const tt = ps.map((p, i) => ({ i, ...L.totals(g, i) })).filter(t => t.played).sort((a, b) => (G[b.i] || 0) - (G[a.i] || 0) || a.net - b.net);
      if (tt.length) { const fin = G[tt[0].i] ? '' : ` avec ${tt[0].net} net`; gagnant = `${pre(tt[0].i)} gagne${fin}`; if (estMoi(tt[0].i)) gagnantMoi = `Tu gagnes${fin}`; } }
    const beaux = [];
    for (let h = g.firstHole || 1; h <= (g.lastHole || 18); h++) { const par = ((g.course.holes || [])[h - 1] || {}).par; if (!par) continue;
      ((g.scores || {})[h] || []).forEach((v, i) => { if (v == null) return; if (v === 1) beaux.push(`Trou d’un coup de ${pre(i)} au ${h} !`); else if (v <= par - 2) beaux.push(`Aigle de ${pre(i)} au ${h}`); else if (v === par - 1) beaux.push(`Oiselet de ${pre(i)} au ${h}`); }); }
    const argent = ps.map((p, i) => ({ i, v: Math.round((G[i] || 0) * 100) / 100 })).filter(x => x.v).sort((a, b) => b.v - a.v);
    const perdant = argent.length ? argent[argent.length - 1] : null;
    const samuel = !argent.length ? 'Belle ronde. La prochaine, on met un petit enjeu?'
      : perdant && perdant.v <= -30 ? `${pre(perdant.i)}, la revanche s’impose.` : beaux.length ? `${beaux.length > 1 ? 'Des oiselets' : 'Un oiselet'} : ça se raconte au 19e.` : 'Serré jusqu’à la fin. Ça mérite une revanche.';
    if (S.historyList == null && !S.bilanCharge) { S.bilanCharge = true; Store.listGames().then(l => { if (S.historyList == null) S.historyList = l; S.bilanCharge = false; if (S.view === 'game') render(); }).catch(() => { }); }
    let perso = ''; try { perso = faitPersonnel(g, S.historyList || []); } catch (e) { }
    return { gagnant, gagnantMoi, beaux, argent, samuel, pre, estMoi, decisif: texteDecisif(g), perso };
  }
  // acc (Accueil) : la carte « Ta dernière partie », avec ses propres boutons (data-acc-…) et « Voir la carte »
  function resumePartie(g, acc) {
    if (!g || g.status !== 'terminée' || !g.course) return '';
    const r = resumeFaits(g), id = esc(g.id);
    const etiq = acc ? `Ta dernière partie · ${esc(String(g.course.name || '').replace(/^Club de golf /i, ''))} · ${esc(new Date(g.createdAt || g.finishedAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}` : 'Le 19e trou';
    const btns = acc ? `<button class="btn" data-acc-partager="${id}" type="button">Partager le résumé</button><button class="btn ghost" data-acc-revanche="${id}" type="button">Proposer la revanche</button><button class="btn ghost" data-liste-partie="${id}" type="button">Voir la carte</button>`
      : `<button class="btn" data-partager-resume type="button">Partager le résumé</button><button class="btn ghost" data-revanche type="button">Proposer la revanche</button>`;
    return `<section class="card resume-19${acc ? ' r19-acc' : ''}"><span class="r19-etiq">${etiq}</span>
      ${r.gagnant ? `<h2>🏆 ${esc(r.gagnantMoi || r.gagnant)}</h2>` : ''}
      ${r.decisif ? `<p class="r19-fait">🎯 ${esc(r.decisif)}</p>` : ''}${r.perso ? `<p class="r19-fait">⭐ ${esc(r.perso)}</p>` : ''}
      ${r.beaux.length ? `<ul class="r19-beaux">${r.beaux.slice(0, 3).map(x => `<li>⛳ ${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.argent.length ? `<div class="r19-argent">${r.argent.map(x => `<span class="${x.v > 0 ? 'plus' : 'moins'}"><b>${esc(r.estMoi(x.i) ? 'Toi' : r.pre(x.i))}</b> ${x.v > 0 ? '+' : '−'}${fmt$(Math.abs(x.v))}</span>`).join('')}</div>` : ''}
      <p class="r19-samuel"><b>Samuel :</b> « ${esc(r.samuel)} »</p>
      <div class="row r19-btns">${btns}</div></section>`;
  }
  function texteResume(g) {
    const r = resumeFaits(g), d = new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    return [`⛳ ${g.course.name.replace(/^Club de golf /i, '')}, ${d}`, r.gagnant ? `🏆 ${r.gagnant}` : '', r.decisif ? `🎯 ${texteDecisifPour(g)}` : '', ...r.beaux.slice(0, 3),
      r.argent.length ? '💰 ' + r.argent.map(x => `${r.pre(x.i)} ${x.v > 0 ? '+' : '−'}${fmt$(Math.abs(x.v))}`).join(', ') : '', `Samuel : « ${r.samuel} »`, 'Revanche?'].filter(Boolean).join('\n');
  }
  async function partagerResume(g) {
    const text = texteResume(g), url = inviteLink(g);
    if (navigator.share) { try { await navigator.share({ title: 'Le 19e trou', text: text + '\n', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    openSheet(`<h3>Partager le résumé</h3><textarea id="r19Txt" rows="8">${esc(text + '\n' + url)}</textarea>
      <div class="row"><button class="btn small" id="r19Copie" type="button">Copier</button><a class="btn ghost small" style="display:grid;place-items:center;text-decoration:none" href="sms:&body=${encodeURIComponent(text + '\n' + url)}">Texto</a><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('#r19Copie').onclick = async () => { try { await navigator.clipboard.writeText(sh.querySelector('#r19Txt').value); toast('Résumé copié.'); } catch (e) { sh.querySelector('#r19Txt').select(); toast('Texte sélectionné : copie-le.'); } };
      sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  function vGame() {
    const g = S.game;
    if (!g) { $('#barTitle').textContent = 'Chargement…'; return '<p class="note">Chargement de la partie…</p>'; }
    $('#barTitle').textContent = `${g.course.name.replace(/^Club de golf /i, '')} · ${g.id}`;
    if (isAlt(g)) return vGameNeuf(g);
    const h = g.currentHole || 1;
    const hi = L.holeInfo(g, h, 0);
    const ev = (g.events || {})[h] || {};
    const owner = isOwner();
    const tots = g.players.map((p, i) => L.totals(g, i));
    const played = tots.filter(t => t.played);
    const best = played.length ? Math.min(...played.map(t => t.netToPar)) : null;
    const fmt = n => n === 0 ? 'E' : (n > 0 ? '+' + n : '−' + (-n));
    const dots = k => k > 0 ? BALL.repeat(k) : k < 0 ? '○'.repeat(-k) : '';

    const holeChips = [];
    const meta = [];
    if ((ev.presses || []).length) meta.push(`Pressé${ev.presses.filter(x => x != null).length ? ' par ' + ev.presses.filter(x => x != null).map(x => esc(g.players[x].name)).join(', ') : ''}`);
    else if (ev.noPress) meta.push('Pas de press');
    if (ev.reroll) meta.push('Reroll');
    else if (ev.rerollSet && (ev.presses || []).length) meta.push('Pas de reroll');
    if (hi.par === 3) { const x = L.par3Results(g).results.find(r => r.hole === h); if (x && x.status === 'pending') meta.push(`${x.value} $ en jeu`); }
    { const st = L.skinTeam(g, h); if (st === 0 || st === 1) holeChips.push(`<span class="chip team t${st}">Skin · ${ev.skinPlayer != null ? esc(g.players[ev.skinPlayer].name) : L.TEAMS[st]}</span>`); else if (st === -1) holeChips.push('<span class="chip alt">Pas de skin</span>'); }

    const p3 = L.par3Results(g);
    const colOrder = [...L.getTeams(g)[1], ...L.getTeams(g)[0]]; // Bleus puis Rouges
    const row = hole => {
      const ih = L.holeInfo(g, hole, 0); const e = (g.events || {})[hole] || {};
      const cells = colOrder.map(pi => { const p = g.players[pi];
        const s = L.getScore(g, hole, pi); const k = L.strokesOnHole(p.strokes, ih.si);
        const par = L.holeInfo(g, hole, pi).par;
        const cls = s == null ? '' : (s - k < par ? 'birdie' : s - k > par ? 'bogey' : '');
        return `<td class="pc"><button class="cell ${cls}" data-cell="${hole}:${pi}" ${owner ? '' : 'disabled'} aria-label="Trou ${hole}, ${esc(p.name)}"><span>${s == null ? '' : s}</span>${k ? `<i class="d">${dots(k)}</i>` : ''}${s != null && k ? `<i class="nt">${s - k}</i>` : ''}</button></td>`;
      }).join('');
      // Statut : Normal, Press ou Reroll
      const played = ((g.scores || {})[hole] || []).some(v => v != null);
      const status = e.reroll ? 'Reroll' : (e.presses || []).length ? 'Press' : (played || e.noPress) ? 'Normal' : '';
      const st = status ? [`<i class="${status === 'Normal' ? '' : 'p'}">${status}</i>`] : [];
      let calc = L.calcText(g, hole);
      if (L.holePoints(g, hole) && L.skinTeam(g, hole) == null) calc += ' S?';
      if (ih.par === 3) { const x = p3.results.find(r => r.hole === hole); if (x && x.status === 'won') calc += ` $${x.amount}${x.team === 0 ? 'R' : 'B'}`; else if (x && x.status === 'carried') calc += ` $${x.value}→`; }
      const hp = L.holeTotal(g, hole);
      if (hp) { cum[0] += hp[0]; cum[1] += hp[1]; }
      const tot = hp ? leadHtml(cum) : '';
      const calcTxt = esc(calc.replace(/^ · /, '').trim());
      const sub = (status || calcTxt) ? `<tr class="calc-row ${hole === h ? 'cur' : ''}" data-detail="${hole}"><td colspan="3"></td><td colspan="6">${status ? `<i class="${status === 'Normal' ? '' : 'p'}">${status}</i> ` : ''}${calcTxt}</td></tr>` : '';
      return `<tr class="${hole === h ? 'cur' : ''} ${sub ? 'has-sub' : ''}"><th class="h"><button class="cell" data-hole="${hole}" style="font-size:19px">${hole}</button></th><td class="m">${ih.par}</td><td class="m">${ih.si}</td>${cells}<td class="stat col-wide"><div class="ev">${st.join('')}</div></td><td class="calc col-wide">${calcTxt}</td><td class="tp0">${hp ? hp[0] : ''}</td><td class="tp1">${hp ? hp[1] : ''}</td></tr>${sub}`;
    };
    const sumRow = (label, from, to, final) => {
      const cells = colOrder.map(pi => { const p = g.players[pi];
        let s = 0, any = false; for (let x = from; x <= to; x++) { const v = L.getScore(g, x, pi); if (v != null) { s += v; any = true; } }
        return `<td>${any ? s : ''}</td>`;
      }).join('');
      let par = 0, tb = [0, 0]; for (let x = from; x <= to; x++) { par += L.holeInfo(g, x, 0).par; const hp = L.holeTotal(g, x); if (hp) { tb[0] += hp[0]; tb[1] += hp[1]; } }
      return `<tr class="sum"><td colspan="2">${label}</td><td>${par}</td>${cells}<td class="col-wide"></td><td class="col-wide"></td><td class="tp0">${tb[0]}</td><td class="tp1">${tb[1]}</td></tr>`;
    };
    const cum = [0, 0];
    const ini = L.initials(g.players);
    function leadHtml(t) { return t[0] === t[1] ? '<span>Égal</span>' : t[0] > t[1] ? `<span class="tc0">R ${t[0]}</span>` : `<span class="tc1">B ${t[1]}</span>`; }

    return `
      ${presenceHtml(g)}${avantPartie(g)}${conflitsHtml(g)}
      <section class="hole-card" aria-live="polite">
        ${savedBand(g)}
        <div class="hole-top">
          <div class="hole-no">${h}</div>
          <div class="hole-meta">Normale <b>${hi.par}</b> · Handicap <b>${hi.si}</b>${vergesTrou(g, h) ? ` · <b>${vergesTrou(g, h)}</b>` : ''}${meta.map(m => ` · <b>${m}</b>`).join('')}</div>
          <div class="hole-nav"><button data-nav="-1" aria-label="Trou précédent">‹</button><button data-nav="1" aria-label="Trou suivant">›</button></div>
        </div>
        ${carnetTrou(g, h)}
        ${respActions(g, owner, true)}
        ${owner && g.status !== 'terminée' ? `<button class="btn btn-principal saisir-score" type="button" data-allscores="${h}">Saisir le score · Trou ${h} <span aria-hidden="true">→</span></button>` : ''}
        <div class="money-boxes${owner && g.status !== 'terminée' ? ' editable' : ''}"${owner && g.status !== 'terminée' ? ' data-editmoney role="button" tabindex="0" title="Toucher pour modifier les montants"' : ''}>
          <div class="mbox green"><span>La game commence à ${info('game')}</span><b>${g.stake ? fmt$(money(g.stake)) : '—'}</b></div>
          <div class="mbox green"><span>À chaque revirement ${info('revirement')}</span><b>${g.leadChangeValue ? fmt$(money(g.leadChangeValue)) : '—'}</b>${g.leadChangeValue ? (n => `<small class="mbox-sub">${n} revirement${n > 1 ? 's' : ''}${n ? ' = ' + fmt$(n * money(g.leadChangeValue)) : ''}</small>`)(L.leadChanges(g)) : ''}</div>
          ${(r => `<div class="mbox yellow"><span>Les pars 3 sont à ${info('par3now')}</span><b>${r.next ? fmt$(r.nextValue) : '—'}</b>${r.next ? `<small class="mbox-sub">au trou ${r.next}</small>` : ''}</div>`)(L.par3Results(g))}
        </div>
        <div class="team-blocks">${[1, 0].map(k => { const tm = L.getTeams(g)[k], teamPts = L.teamPoints(g).tot;
          const tt = L.trailingTeam(g, h), pt = L.pressTeamOf(g, h), started = ((g.scores || {})[h] || []).some(v => v != null);
          let btn = '';
          if (owner && g.status !== 'terminée' && (tt === k || (started && tt == null)) && !(ev.presses || []).length) btn = `<button type="button" class="tb-btn t${k}" data-press-team="${k}">Press</button>`;
          else if (owner && g.status !== 'terminée' && pt === k) btn = `<button type="button" class="tb-btn t${k} on" data-unpress="1">Pressé ✓</button>`;
          else if (owner && g.status !== 'terminée' && pt != null && pt !== k) btn = `<button type="button" class="tb-btn t${k} ${ev.reroll ? 'on' : ''}" data-reroll-team="${ev.reroll ? 0 : 1}">${ev.reroll ? 'Reroll ✓' : 'Reroll'}</button>`;
          else if (!owner && pt === k) btn = `<span class="tb-btn t${k} on">Pressé</span>`;
          else if (!owner && pt != null && ev.reroll) btn = `<span class="tb-btn t${k} on">Reroll</span>`;
          const ph = tm.map(pi => { const p = g.players[pi]; const k = L.strokesOnHole(p.strokes, hi.si); const s = L.getScore(g, h, pi); return `<${owner ? `button type="button" data-allscores="${h}"` : 'div'} class="hp"><div class="nm tc${teamOf(g, pi)}">${esc(p.name)}${g.responsable === pi ? ' ★' : ''}</div><div class="hp-idx">Index ${String(p.index).replace('.', ',')}</div><div class="hp-strk">${strokeHoles(g, p)}</div><div class="dots">${k ? dots(k) + (k < 0 ? ' redonne' : '') : ''}</div><div class="hp-tot">${tots[pi].played ? `<span>Brut <b>${tots[pi].gross}</b> · Net <b>${tots[pi].net}</b></span><span class="hp-n">${tots[pi].played} trou${tots[pi].played > 1 ? 's' : ''}</span>` : 'Aucun trou joué'}</div></${owner ? 'button' : 'div'}>`; });
          if (btn) btn += info('press');
          return `<div class="team-block t${k}"><div class="tb-name">${L.TEAMS[k]}</div><div class="tb-grid two">${ph[0]}${ph[1]}</div>${btn}</div>`; }).join('')}</div>
        ${holeChips.length ? `<div class="chips">${holeChips.join('')}</div>` : ''}
      </section>


      ${(() => { const t = L.teamPoints(g).tot, d = Math.abs(t[0] - t[1]), k = t[0] > t[1] ? 0 : 1, o = 1 - k;
        const pts = `<div class="lb-pts"><span class="tc1">Bleus <b>${t[1]}</b></span><span class="tc0">Rouges <b>${t[0]}</b></span></div>`;
        if (t[0] === t[1]) return `<div class="leader-box even"><span>Meneurs ${info('meneurs')}</span><div><b>Égalité</b><small>0 point net d’écart</small></div>${pts}</div>`;
        const { parts, tot } = leaderMoney(g);
        return `<div class="leader-box t${k}"><span>Meneurs ${info('meneurs')}</span><div><b class="tc${k}">${L.TEAMS[k]}</b><small>+${d} point${d > 1 ? 's' : ''} net${d > 1 ? 's' : ''}</small></div>${pts}
          <div class="lb-money"><span>Gain par joueur des ${L.TEAMS[k]} en ce moment</span><b class="tc${k}">${fmt$(tot)}</b></div>
          <div class="lb-detail">${parts.map(([v, l]) => `<span>${v < 0 ? '−' : '+'} ${fmt$(Math.abs(v))} <i>${l}</i></span>`).join('')}</div></div>`; })()}
      ${extrasHtml(g, h, owner)}
      ${handoffBtn(g, owner)}
      <div class="card-scroll"><table class="sc">
        <thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th>${colOrder.map(i => { const p = g.players[i]; return `<th class="pc tc${teamOf(g, i)}" title="${esc(p.name)}">${esc(ini[i])}</th>`; }).join('')}<th class="col-wide">Statut</th><th class="col-wide">Calcul</th><th class="tc0">Rouge</th><th class="tc1">Bleu</th></tr></thead>
        <tbody>${scoreRows(g, row, sumRow)}</tbody>
      </table></div>
      <button class="btn sms-btn" data-sms type="button">Texto aux joueurs</button>
      ${g.status === 'terminée' ? avisCard('game') + viralCard('game') : ''}
        ${owner ? `<div class="row game-actions bottom-actions">${g.status === 'terminée'
          ? '<span class="note">Partie terminée.</span><button class="btn ghost small" data-reopen type="button">Rouvrir</button>'
          : '<button class="btn small" data-finish type="button">Terminer la partie</button>'}
          ${S.confirmDelGame === g.id
            ? '<button class="btn small" data-delthis type="button" style="background:var(--red)">Confirmer l\'effacement</button><button class="btn ghost small" data-canceldelgame type="button">Annuler</button>'
            : '<button class="btn ghost small" data-askdelthis type="button">Effacer la partie</button>'}</div>` : ''}
      <div class="legend"><span>★ responsable de la partie (il entre les scores)</span><span>${BALL} coup reçu · petit chiffre = net</span><span>Calcul : ↓ plus bas net · ↑ plus haut net · R/B équipe qui reçoit · ×2 press · ×4 reroll · S skin · O oiselet · C cabane · $ normale 3 · = résultat net</span><span>Noms à la couleur de l'équipe : <b class="tc1">Bleus</b> · <b class="tc0">Rouges</b></span><span>${g.players.map((p, i) => `<b class="tc${teamOf(g, i)}">${esc(ini[i])}</b> ${esc(p.name)}`).join(' · ')}</span><span class="narrow-only">Sous chaque trou : statut (Normal, Press, Reroll) et calcul des points</span></div>`;
  }

  function respActions(g, owner, note) {
    if (owner) return '';
    if (!(Store.mode === 'cloud' && Store.email)) return '';
    const r = g.players[g.responsable];
    return S.confirmClaim === g.id
      ? `<div class="row game-actions"><button class="btn small" data-claim type="button">Oui, je deviens responsable</button><button class="btn ghost small" data-cancelclaim type="button">Annuler</button></div>`
      : `<div class="row game-actions"><button class="btn ghost small light" data-askclaim type="button">Devenir responsable de cette partie</button>${note ? `<span class="note light">${r ? 'Responsable : ' + esc(r.name) + '. ' : ''}pour entrer les scores, la terminer ou l'effacer</span>` : ''}</div>`;
  }
  // ==== src/golf/historique.js ====
  // ---------------- Historique ----------------
  let historyCache = null;
  function vHistory() {
    const live = S.view === 'live';
    // Comme la maquette : sur ordinateur, la barre du haut dit « Résultats · Parties » (au téléphone, seulement l'onglet)
    const nomTab = S.histTab === 'tout' ? '' : (S.histTab || 'parties') === 'comps' ? 'Compétition' : 'Parties';
    $('#barTitle').textContent = !nomTab ? 'Résultats' : nomTab === 'Compétition' ? nomTab : matchMedia('(min-width: 1100px)').matches ? 'Résultats · ' + nomTab : nomTab;
    if (S.compList == null && !S.compLoading) { S.compLoading = true; Store.listComps().then(l => { S.compList = l; S.compLoading = false; if (['history', 'live'].includes(S.view)) render(); }).catch(() => { S.compList = []; S.compLoading = false; }); }
    if (S.historyList == null) { Store.listGames().then(l => { S.historyList = l; Store.listPresence(l.map(g => g.id)).then(m => { S.presAll = m; if (S.view === 'live') render(); }); if (S.view === 'history' || S.view === 'live') render(); }).catch(e => toast(e.message)); return '<p class="note">Chargement…</p>'; }
    const choixType = `<div class="seg hist-seg hist-type">${[['tout', 'Tout'], ['parties', 'Parties'], ['comps', 'Compétition'], ['argent', 'Argent']].map(([k, t]) => `<button type="button" data-histtab="${k}" aria-pressed="${(S.histTab || 'parties') === k}"><b>${t}</b></button>`).join('')}</div>`;
    if (S.histTab === 'tout') return resultatsTout();
    if (S.histTab === 'comps') return competitionsPage();   // Compétitions, au design « Mes rondes » (7 décembre 2026)   // Résultats : tout sur la page, sans choix au-dessus (Francois)
    const list = S.historyList.filter(g => live ? g.status !== 'terminée' : g.status === 'terminée');
    // Parties et Compétitions sont dans le menu ; ici, les onglets En cours / Terminés (demande de Francois, 4 décembre 2026)
    // Téléphone et iPad (sans menu de gauche) : on garde le choix Parties / Compétitions au-dessus
    return choixType
      + `<div class="seg hist-seg">${[['live', 'En cours'], ['history', 'Terminés']].map(([k, t]) => `<button type="button" data-histvue="${k}" aria-pressed="${S.view === k}"><b>${t}</b></button>`).join('')}</div>`
      + ((S.histTab || 'parties') === 'comps' && canOrganize() ? '<div class="row res-org"><button class="btn small" type="button" data-go-comporg>＋ Créer une compétition</button></div>'
        : (S.histTab || 'parties') === 'comps' && boutonOrg('x') ? `<div class="row res-org">${boutonOrg('Créer une compétition')}</div>` : '')
      + ((S.histTab || 'parties') === 'comps' ? (live ? compsEnCours() : compsPlayed()) : gamesPlayed(list, live));
  }
  document.addEventListener('click', e => {
    if (!['history', 'live'].includes(S.view) || !e.target.closest) return;
    const ty = e.target.closest('[data-histtab]'); if (ty) { if (ty.dataset.histtab === 'argent') go('argent'); else { S.histTab = ty.dataset.histtab; render(); } return; }
    const t = e.target.closest('[data-histvue]'); if (t) { if (S.view !== t.dataset.histvue) go(t.dataset.histvue, { histTab: S.histTab || 'parties' }); return; }
    if (e.target.closest('[data-go-comporg]')) { nouvelleInvitation(true); window.scrollTo(0, 0); return; }   // on reste dans Compétition : le formulaire s'ouvre ici (Francois, 8 décembre 2026)   // le même formulaire que « Créer une ronde »   // sans sous-menu, on organise depuis la page
    const c = e.target.closest('[data-comp]'); if (c) openComp(c.dataset.comp);
  });
  // Résultats, la page d'ensemble (demande de Francois, 6 décembre 2026) : en haut les parties, en bas les compétitions,
  // chacune avec son statut « En cours » ou « Terminée ». Les choix Parties / Compétitions du menu restent pour filtrer.
  function competitionsPage() {
    $('#barTitle').textContent = 'Compétition';
    if (S.orgDraft && S.orgDraft.comp && canOrganize()) return mrTete('Compétition', 'Une nouvelle compétition : le format, le terrain, la date et qui inviter.', '') + formulaireHtml(S.orgDraft);   // le même formulaire que la ronde, sans quitter Compétition
    if (S.compList == null) return mrTete('Compétition', 'Chargement…', '');
    const l = S.compList.slice(), par = k => l.filter(c => etatComp(c) === k);
    const avenir = par('avenir').sort((a, b) => (a.date || '').localeCompare(b.date || '')), encours = par('encours'), finies = par('fini').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const proch = avenir[0] || encours[0], prep = mesComps().filter(r => !(r.o.cartes || {})[r.dt]);   // les compétitions en préparation (invitations), comme les rondes
    return mrTete('Compétition', !proch && prep[0] ? `En préparation : ${esc(titreOffre(prep[0].o))}, ${esc(fmtDate(prep[0].dt, prep[0].o))}.` : proch ? `Prochaine : ${esc(proch.name)}, ${esc(new Date(proch.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}.` : 'Aucune compétition à venir pour l’instant.', '<button class="btn ghost mr-creer" type="button" data-ligue-ouvrir>La ligue du club</button>' + (canOrganize() ? '<button class="btn mr-creer" type="button" data-go-comporg>＋ Créer une compétition</button>' : ''))
      // La bande sombre, comme Ronde, Pari et Résultats (Francois, 8 décembre 2026)
      + sectionMoi(mesInvitations().filter(x => x.o.comp), { sous: 'Mes invitations aux compétitions', vide: 'Aucune invitation à une compétition. Quand un organisateur vous invite, elle apparaît ici.' })   // les réponses aux compétitions restent ici (Francois, 8 décembre 2026)
      + mrCols([
        { k: 'avenir', titre: 'À venir', couleur: 'var(--orange)', n: prep.length + avenir.length, html: prep.map(r => carteRonde(r, 'orange')).join('') + avenir.map(c => carteComp(c, 'avenir')).join(''), vide: 'Aucune compétition à venir.' },
        { k: 'encours', titre: 'En cours', couleur: 'var(--marque)', n: encours.length, html: encours.map(c => carteComp(c, 'encours')).join(''), vide: 'Aucune compétition en cours.' },
        { k: 'finies', titre: 'Terminées', couleur: '#9aa69e', n: finies.length, html: finies.map(c => carteComp(c, 'fini')).join(''), vide: 'Aucune compétition terminée.' },
      ]);
  }
  // L'étiquette En cours / Terminée, collée au nom de la carte
  const etiqRes = (html, fini) => html.replace('</b>', `</b> <span class="org-prep res-etiq ${fini ? 'fini' : ''}">${fini ? 'Terminée' : 'En cours'}</span>`);
  function resultatsTout() {
    $('#barTitle').textContent = 'Résultats';
    const enCours = S.historyList.filter(g => g.status !== 'terminée').sort((a, b) => b.createdAt - a.createdAt);
    const finies = S.historyList.filter(g => g.status === 'terminée').sort((a, b) => b.createdAt - a.createdAt);
    const comps = S.compList == null ? null : S.compList.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const compsRes = (comps || []).filter(c => etatComp(c) !== 'avenir').sort((a, b) => (etatComp(a) === 'fini') - (etatComp(b) === 'fini'));
    // Mes chiffres : parties jouées, victoires (meilleur net), gains (jeu et extras)
    const moi = [monNomDans(), ls.get('pelland.me', '')].filter(Boolean).map(L.norm);
    let jouees = 0, victoires = 0, gains = 0;
    finies.forEach(g => { const k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || ''))); if (k < 0) return; jouees++;
      const tt = g.players.map((p, i) => ({ i, ...L.totals(g, i) })).filter(t => t.played), b = tt.slice().sort((a, c) => a.net - c.net)[0]; if (b && b.i === k) victoires++;
      gains += gainsPartie(g)[k] || 0; });
    gains = Math.round(gains * 100) / 100;
    return mrTete('Résultats', `${S.historyList.length} partie${S.historyList.length > 1 ? 's' : ''} · ${comps ? comps.length : '…'} compétition${comps && comps.length > 1 ? 's' : ''}`, '<button class="btn mr-creer" type="button" data-saison="ouvrir">🏆 La saison</button>')
      + mrMoi('Mes résultats', [[jouees, `partie${jouees > 1 ? 's' : ''} jouée${jouees > 1 ? 's' : ''}`], [victoires, `victoire${victoires > 1 ? 's' : ''}`], [(gains > 0 ? '+' : gains < 0 ? '−' : '') + fmt$(Math.abs(gains)), 'au total', gains > 0]], '')
      + mrCols([
        // Deux colonnes seulement, Parties et Compétitions ; chaque carte porte l'étiquette En cours ou Terminée (Francois, 8 décembre 2026).
        // Les compétitions à venir restent dans le menu Compétition.
        { k: 'parties', titre: 'Parties', couleur: 'var(--orange)', n: enCours.length + finies.length, html: enCours.map(g => etiqRes(carteEnCours(g), false)).join('') + finies.slice(0, 12).map(g => etiqRes(carteTerminee(g), true)).join(''), vide: 'Aucune partie.' },
        { k: 'comps', titre: 'Compétitions', couleur: 'var(--marque)', n: compsRes.length, html: compsRes.slice(0, 12).map(c => etiqRes(carteComp(c, etatComp(c)), etatComp(c) === 'fini')).join(''), vide: comps == null ? 'Chargement…' : 'Aucune compétition.' },
      ]);
  }

  // Compétitions jouées : celles dont la date est passée (avant hier ; hier et aujourd'hui restent « en cours »)
  function compsPlayed() {
    if (S.compList == null) return '<p class="note">Chargement…</p>';
    const from = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const l = S.compList.filter(c => c.date && c.date < from).sort((a, b) => b.date.localeCompare(a.date));
    if (!l.length) return '<section class="card"><h2>Aucune compétition jouée</h2><p class="note">Une compétition apparaît ici le surlendemain de sa date, avec son classement final.</p></section>';
    const fmtName = f => (COMP_INFO.find(x => x.f === (f || 'match')) || {}).name || '';
    return `<div class="list">${l.map(c => `<button class="item" data-comp="${esc(c.id)}"><b>${esc(c.name)}</b><span>${esc(new Date(c.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(fmtName(c.format))} · ${esc((c.course || {}).name || '')} · ${(c.teams || []).length} équipes</span></button>`).join('')}</div>`;
  }
  function gamesPlayed(list, live) {
    if (!list.length) return live
      ? '<section class="card"><h2>Aucune partie en cours</h2><p class="note">Les parties apparaissent ici dès leur création, jusqu’à ce que le responsable les termine.</p></section>'
      : '<section class="card"><h2>Aucune partie terminée</h2><p class="note">Une partie apparaît ici quand le responsable touche « Terminer la partie ».</p></section>';
    return `<div class="list">${list.map(g => {
      const d = new Date(g.createdAt);
      const played = Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
      let res;
      if (isAlt(g)) { const t = neufGains(g), mx = Math.max(...t); res = `${gameName(g)} · ${g.players.filter((p, i) => t[i] === mx).map(p => p.name.split(' ')[0]).join(', ')} ${mx > 0 ? '+' + fmt$(mx) : ''}`; }
      else { const t = L.teamPoints(g).tot; res = t[0] === t[1] ? 'égalité' : `${L.TEAMS[t[0] > t[1] ? 0 : 1]} +${Math.abs(t[0] - t[1])}`; }
      const mine = Store.mode !== 'cloud' || !!Store.email;
      const done = g.status === 'terminée';
      // Comme la maquette : ce que j'ai gagné ou perdu dans la partie, à côté (le jeu et les extras)
      const moi = [monNomDans(g.groupId), ls.get('pelland.me', '')].filter(Boolean).map(L.norm), k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || '')));
      const m = k < 0 || !played ? null : Math.round((gainsPartie(g)[k] || 0) * 100) / 100;
      const gain = m == null ? '' : `<b class="hist-gain ${m > 0 ? 'plus' : m < 0 ? 'moins' : ''}" title="${done ? 'Ce que vous avez gagné ou perdu' : 'Pour l’instant'}">${m > 0 ? '+' : m < 0 ? '−' : ''}${fmt$(Math.abs(m))}</b>`;
      return `<div class="item hist ${done ? 'done' : ''}"><button class="hist-open" data-open="${esc(g.id)}" type="button"><b>${d.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${esc(g.course.name.replace(/^Club de golf /i, ''))}</b>
        <span><span class="hist-st">${done ? 'Terminée' : 'En cours'}</span>${!done && S.presAll && S.presAll[g.id] ? ` ✓ ${Object.values(S.presAll[g.id]).filter(x => x && x.ok).length}/4 ·` : ''} ${g.players.map(p => esc(p.name)).join(', ')} · ${played}/18 trous · ${res}</span></button>${gain}
        ${mine ? (S.confirmDelGame === g.id
          ? `<span class="row"><button class="btn small" data-delgame="${esc(g.id)}" type="button" style="background:var(--red)">Effacer</button><button class="btn ghost small" data-canceldelgame type="button">Annuler</button></span>`
          : `<button class="btn ghost small" data-askdelgame="${esc(g.id)}" type="button">Effacer</button>`) : ''}</div>`;
    }).join('')}</div>`;
  }
  // ==== src/commun/connexion.js ====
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
        <p class="note">Ton compte : ton cellulaire et ton mot de passe. Philippe s’en occupe. Un seul compte pour toutes les apps de L’Établi.</p>
        <p class="note"><b>Invité par texto ?</b> Utilise le cellulaire où tu as reçu l’invitation : tu retrouveras ${SG() ? 'tes invitations' : 'ton groupe'}.</p>
        <button class="btn" id="haiGo" type="button">Continuer</button>
        <p class="note" id="loginMsg">${esc(S.loginMsg || Store.error || '')}</p></section>`;
    // Connecté, mais ce cellulaire n'est inscrit dans aucun groupe : invitation à demander, ou nouveau groupe
    const nom = Store.nom || '';
    return hero + `${refQ ? `<div class="ref-hello">${refGroup ? `Recommandé par <b>${esc(refGroup.name)}</b>. ` : ''}${SG() ? 'Organise tes parties' : 'Crée ton groupe'} : c’est gratuit pour ${SPORT.gratuitPour}, et tes joueurs reçoivent l’invitation par texto.</div>` : ''}
      <section class="card"><h2>${nom ? 'Bienvenue, ' + esc(nom.split(' ')[0]) + ' !' : 'Bienvenue !'}</h2>
        <p class="note">Ton cellulaire${Store.e164 ? ' (' + esc(fmtPhone(Store.e164.slice(2))) + ')' : ''} ${SG() ? 'n’a encore reçu aucune invitation.' : 'n’est inscrit dans aucun groupe pour l’instant.'}</p>
        <p class="note"><b>Invité par un organisateur ?</b> Demande-lui de vérifier ton cellulaire dans Joueurs, puis rouvre le lien de son texto.</p>
      </section>
      <section class="card"><h2>${SG() ? 'Organiser mes parties' : 'Créer un groupe'}</h2>
        ${SG() ? '' : '<label>Nom du groupe<input id="ngName" type="text" placeholder="ex. Les lève-tôt du samedi"></label>'}
        <label>Ton prénom et nom<input id="ngMe" type="text" autocapitalize="words" value="${esc(nom)}"></label>
        <button class="btn" id="ngCreate" type="button">${SG() ? 'Commencer' : 'Créer le groupe'}</button>
        <p class="note" id="acMsg"></p>
        <p class="note">${SG() ? 'Ajoute ensuite tes joueurs dans Mes joueurs' : 'Tu en seras le propriétaire. Ajoute ensuite tes joueurs dans Joueurs'} : ils reçoivent l’invitation par texto. ${SPORT.ouvert ? SPORT.ouvert.court : 'Gratuit jusqu’à 4 joueurs.'}</p>
      </section>
      <p class="note" style="text-align:center"><button class="linkbtn" id="haiOut" type="button">Changer de compte</button></p>`;
  }
  // ==== src/commun/banque.js ====
  // ---------- Import de joueurs depuis Excel (ou CSV) : nom + cellulaire ----------
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = () => ok(window.XLSX); sc.onerror = () => ko(new Error('Lecture Excel indisponible (réseau).')); document.head.appendChild(sc); });
  }
  const phoneDigits = v => { let d = String(v == null ? '' : v).replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d; };
  // Lignes du tableau → [{ name, phone }] ; trouve les colonnes par leur titre (Nom, Prénom, Cellulaire…) ou prend les deux premières
  function rowsToPlayers(rows) {
    rows = rows.filter(r => r && r.some(c => String(c ?? '').trim() !== ''));
    if (!rows.length) return [];
    const nrm = x => L.norm(String(x ?? ''));
    let hi = -1, cName = -1, cFirst = -1, cLast = -1, cPhone = -1;
    for (let i = 0; i < Math.min(5, rows.length) && hi < 0; i++) {
      const h = rows[i].map(nrm);
      const ph = h.findIndex(x => /cell|tel|phone|mobile|portable|numero/.test(x));
      const fi = h.findIndex(x => /prenom|first/.test(x));
      const la = h.findIndex((x, j) => j !== fi && /(^| )nom( |$)|famille|last|surname/.test(x));
      const nm = h.findIndex((x, j) => j !== fi && /nom|name|joueur/.test(x));
      if (ph >= 0 || nm >= 0 || fi >= 0) { hi = i; cPhone = ph; cFirst = fi; cLast = fi >= 0 ? la : -1; cName = fi >= 0 ? -1 : nm; }
    }
    const data = hi >= 0 ? rows.slice(hi + 1) : rows;
    if (hi < 0 || (cName < 0 && cFirst < 0)) { // pas de titres : la colonne avec des chiffres = téléphone, l'autre = nom
      const r0 = data[0] || [];
      cPhone = cPhone >= 0 ? cPhone : r0.findIndex(c => phoneDigits(c).length >= 7);
      cName = r0.findIndex((c, j) => j !== cPhone && String(c ?? '').trim() && phoneDigits(c).length < 7);
    }
    return data.map(r => {
      const name = (cFirst >= 0 ? [r[cFirst], cLast >= 0 ? r[cLast] : ''] : [r[cName]]).map(x => String(x ?? '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
      return { name, phone: cPhone >= 0 ? phoneDigits(r[cPhone]) : '' };
    }).filter(x => x.name);
  }
  async function importPlayersFile(file, actif) {
    let rows;
    try {
      if (/\.csv$/i.test(file.name)) { const t = await file.text(); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ','; rows = t.split(/\r?\n/).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, ''))); }
      else { const X = await loadXLSX(); const wb = X.read(await file.arrayBuffer(), { type: 'array' }); rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }); }
    } catch (e) { return toast('Fichier illisible : ' + e.message); }
    const list = rowsToPlayers(rows);
    if (!list.length) return toast('Aucun nom trouvé dans le fichier.');
    const seen = new Set(S.players.map(p => L.norm(p.name)));
    const items = list.map(x => { const dup = seen.has(L.norm(x.name)); seen.add(L.norm(x.name)); const bad = SG() ? (x.phone || '').length !== 10 : x.phone && x.phone.length !== 10; return { ...x, dup, bad, on: !dup && !bad }; });
    const draw = sh => {
      const n = items.filter(x => x.on).length, room = SG() && !actif ? BANQUE_MAX - (S.bank || S.players).length : roomLeft(), over = n > room;
      sh.innerHTML = `<h3>Importer des joueurs</h3><p class="note">${items.length} ligne${items.length > 1 ? 's' : ''} lue${items.length > 1 ? 's' : ''} dans « ${esc(file.name)} ». Décoche ceux à ne pas ajouter.</p>
        <div class="imp-list">${items.map((x, i) => `<label class="imp-row ${x.dup || x.bad ? 'warnrow' : ''}"><input type="checkbox" data-imp="${i}" ${x.on ? 'checked' : ''} ${x.dup || (SG() && x.bad) ? 'disabled' : ''}><span><b>${esc(x.name)}</b><small>${x.phone ? esc(fmtPhone(x.phone)) : 'Pas de numéro'}${x.dup ? (SG() ? ' · déjà dans ta liste' : ' · déjà dans le groupe') : x.bad ? (SG() && !x.phone ? ' · cellulaire obligatoire' : ' · numéro à vérifier') : ''}</small></span></label>`).join('')}</div>
        ${SG() ? `<p class="note">Ils iront dans les <b>${actif ? 'actifs' : 'inactifs'}</b>.</p>` : ''}
        ${over && SG() && !actif ? `<div class="warn">Ta liste est presque pleine : il reste ${Math.max(0, room)} place${room > 1 ? 's' : ''} sur ${BANQUE_MAX}. Décoches-en ${n - Math.max(0, room)}.</div>` : over ? `<div class="warn">Ton forfait ${planOf().name} permet ${planOf().max} joueurs : il reste ${Math.max(0, room)} place${room > 1 ? 's' : ''}. Décoches-en ${n - Math.max(0, room)} ou <button class="linkbtn" data-limit type="button">passe au forfait Groupe</button>.</div>` : ''}
        <p class="note">Les invitations par texto s’envoient ensuite depuis la liste, avec le bouton ☎ de chaque joueur.</p>
        <div class="row"><button class="btn small" id="impGo" type="button" ${n && !over ? '' : 'disabled'}>Importer (${n})</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`;
      sh.querySelectorAll('[data-imp]').forEach(c => c.onchange = () => { items[+c.dataset.imp].on = c.checked; draw(sh); });
      const lm = sh.querySelector('[data-limit]'); if (lm) lm.onclick = () => { closeSheet(); setTimeout(() => limitSheet(n), 50); };
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#impGo').onclick = async () => {
        const todo = items.filter(x => x.on); let ok = 0, phErr = 0;
        const btn = sh.querySelector('#impGo'); btn.disabled = true;
        for (const x of todo) {
          btn.textContent = `Ajout… ${ok + 1}/${todo.length}`;
          try { const np = await Store.savePlayer(x.name, S.players.length + ok, SG() && !!actif); ok++; if (x.phone && x.phone.length >= 10) { try { await Store.setPhone(np, x.phone); } catch (e) { phErr++; } } } catch (e) { }
        }
        S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render();
        toast(`${ok} joueur${ok > 1 ? 's' : ''} ajouté${ok > 1 ? 's' : ''}${phErr ? ` · ${phErr} numéro${phErr > 1 ? 's' : ''} à refaire` : ''}.`);
      };
    };
    openSheet('', sh => draw(sh));
  }
  // Le Fanion : ajouter un joueur (prénom, nom, cellulaire facultatif) dans les actifs ou les inactifs, ou importer un fichier Excel
  function ajoutJoueurSheet() {
    const room = roomLeft(), plein = (S.bank || S.players).length >= BANQUE_MAX;
    let actif = room > 0;
    if (plein) return toast(`Ta liste est pleine (${BANQUE_MAX}). Enlève un joueur inactif pour en ajouter un autre.`);
    openSheet(`<h3>Ajouter un joueur</h3>
      <div class="aj-rang"><label>Prénom<input id="ajPrenom" type="text" autocapitalize="words" autocomplete="off"></label><label>Nom<input id="ajNom" type="text" autocapitalize="words" autocomplete="off"></label></div>
      <label>Cellulaire<input id="ajTel" type="tel" inputmode="tel" autocomplete="off" placeholder="Pour lui envoyer l’invitation par texto"></label>
      <fieldset class="aj-ou"><legend>Il va dans</legend>
        <label><input type="radio" name="ajOu" value="actif" ${actif ? 'checked' : ''} ${room > 0 ? '' : 'disabled'}> Actifs <small>${S.players.length} / ${planOf().max}</small></label>
        <label><input type="radio" name="ajOu" value="inactif" ${actif ? '' : 'checked'}> Inactifs</label></fieldset>
      ${room > 0 ? '' : `<p class="note">Les actifs sont complets (forfait ${planOf().name}) : le joueur va dans les inactifs. Tu pourras l’échanger avec un actif.</p>`}
      <div class="row"><button class="btn small" id="ajGo" type="button">Ajouter</button><button class="btn ghost small" data-close type="button">Annuler</button></div>
      <div class="aj-import"><p class="note"><b>Plusieurs joueurs ?</b> Importe un fichier Excel : le nom (ou le prénom et le nom) et le cellulaire, obligatoire. Ils iront au même endroit.</p>
        <label class="btn ghost small" for="ajXls">Importer un fichier Excel</label><input id="ajXls" type="file" accept=".xlsx,.xls,.csv,.ods" hidden></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[name=ajOu]').forEach(r => r.onchange = () => { actif = r.value === 'actif' && r.checked; });
      q('#ajXls').onchange = () => { const f = q('#ajXls').files[0]; if (!f) return; closeSheet(); setTimeout(() => importPlayersFile(f, actif), 50); };
      const go = async () => {
        const n = [q('#ajPrenom').value, q('#ajNom').value].map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' ');
        if (!q('#ajPrenom').value.trim()) { q('#ajPrenom').focus(); return toast('Entre le prénom.'); }
        // Le cellulaire est obligatoire (demande de Francois) : 10 chiffres, avec ou sans le 1 devant
        const tel = q('#ajTel').value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
        if (tel.length !== 10) { q('#ajTel').focus(); return toast('Entre le cellulaire (10 chiffres).'); }
        const tous = S.bank || S.players;
        if (tous.some(p => L.norm(p.name) === L.norm(n))) return toast(`${n} est déjà dans ta liste.`);
        const near = duplicateMap(tous.concat([{ id: '__new', name: n }]))['__new'];
        if (near && S.confirmAdd !== n) { S.confirmAdd = n; return toast(`Ressemble à ${near.join(', ')}. Touche Ajouter de nouveau pour confirmer.`); }
        S.confirmAdd = null;
        if (actif && roomLeft() <= 0) { closeSheet(); return limitSheet(); }
        const b = q('#ajGo'); b.disabled = true;
        try {
          const np = await Store.savePlayer(n, tous.length, actif), ph = tel;
          if (ph) await Store.setPhone(np, ph);
          S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render();
          toast(`${n} est dans les ${actif ? 'actifs' : 'inactifs'}.`);
          if (ph) inviteText(n, ph, np.id);
        } catch (e) { b.disabled = false; toast('Ajout impossible : ' + e.message); }
      };
      q('#ajGo').onclick = go;
      sh.querySelectorAll('input[type=text], input[type=tel]').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      setTimeout(() => q('#ajPrenom').focus(), 50);
    });
  }
  // ---------- Étiquettes (Le Fanion) : « Samedi matin », « Ligue du mardi »… sur les joueurs ----------
  const etiquettes = () => (curGroup().etiquettes || []).filter(x => x && x.id && x.nom);
  const etiqDe = p => (p.etiquettes || []).filter(id => etiquettes().some(x => x.id === id));
  const aEtiq = (p, id) => (p.etiquettes || []).includes(id);
  // Le filtre de Mes joueurs : seulement les joueurs de l'étiquette choisie
  const filtreEtiq = l => S.filtreEtiq && etiquettes().some(x => x.id === S.filtreEtiq) ? l.filter(p => aEtiq(p, S.filtreEtiq)) : l;
  function etiqChips(p) {
    const ids = etiqDe(p); if (!SG() || !ids.length) return '';
    return ids.map(id => `<span class="etiq-tag">${esc(etiquettes().find(x => x.id === id).nom)}</span>`).join('');
  }
  function etiqBarre() {
    if (!SG()) return '';
    const l = etiquettes(), tous = (S.bank || S.players), proprio = isProprio();
    if (!l.length && !proprio) return '';
    const puce = (id, nom, n) => `<button type="button" class="etiq-filtre ${(S.filtreEtiq || '') === id ? 'on' : ''}" data-etiqfiltre="${esc(id)}" aria-pressed="${(S.filtreEtiq || '') === id}">${esc(nom)}${n != null ? ` <small>${n}</small>` : ''}</button>`;
    // Le bouton Étiquettes (créer, renommer), puis Tous, puis chaque étiquette avec un × pour l'effacer (demande de Francois, 4 décembre 2026)
    const avecX = x => `<span class="etiq-puce">${puce(x.id, x.nom, tous.filter(p => aEtiq(p, x.id)).length)}${proprio ? `<button type="button" class="etiq-x ${S.confirmEtiqX === x.id ? 'confirme' : ''}" data-etiqx="${esc(x.id)}" aria-label="Effacer l’étiquette ${esc(x.nom)}">${S.confirmEtiqX === x.id ? 'Effacer ?' : '×'}</button>` : ''}</span>`;
    return `<div class="etiq-barre" role="group" aria-label="Trier par étiquette">${proprio ? `<button type="button" class="btn small etiq-creer" data-etiqgerer>+ Étiquette</button>` : ''}${l.length ? puce('', 'Tous') + l.map(avecX).join('') : ''}</div>`;
  }
  async function enregistrerEtiquettes(l) {
    const gr = { ...curGroup(), etiquettes: l };
    await Store.saveGroup(gr); S.groups = await Store.listGroups();
  }
  // Créer, renommer ou enlever les étiquettes
  function etiqGererSheet() {
    const draw = sh => {
      const l = etiquettes();
      sh.innerHTML = `<h3>Étiquettes</h3><p class="note">Ex. : « Samedi matin », « Ligue du mardi ». Colle-les sur tes joueurs, puis trie la liste ou invite seulement une étiquette.</p>
        ${l.length ? `<div class="list">${l.map(x => `<div class="item etiq-ligne"><input type="text" data-etiqnom="${esc(x.id)}" value="${esc(x.nom)}" aria-label="Nom de l’étiquette"><button class="btn ghost small" type="button" data-etiqdel="${esc(x.id)}" aria-label="Enlever l’étiquette ${esc(x.nom)}">${S.confirmEtiqDel === x.id ? 'Enlever ?' : '✕'}</button></div>`).join('')}</div>` : ''}
        <div class="row" style="flex-wrap:nowrap"><input id="etNouv" type="text" placeholder="Nouvelle étiquette" style="flex:1;min-width:0" maxlength="30"><button class="btn small" id="etCreer" type="button">Créer</button></div>
        <div class="row"><button class="btn ghost small" data-close type="button">Terminé</button></div>`;
      sh.querySelector('[data-close]').onclick = async () => {
        // Les noms changés s'enregistrent en fermant
        const noms = {}; sh.querySelectorAll('[data-etiqnom]').forEach(i => { noms[i.dataset.etiqnom] = i.value.trim().replace(/\s+/g, ' '); });
        const l2 = etiquettes().map(x => noms[x.id] ? { ...x, nom: noms[x.id] } : x);
        if (JSON.stringify(l2) !== JSON.stringify(etiquettes())) { try { await enregistrerEtiquettes(l2); } catch (e) { return toast('Impossible : ' + e.message); } }
        S.confirmEtiqDel = null; closeSheet(); render();
      };
      const creer = async () => {
        const nom = sh.querySelector('#etNouv').value.trim().replace(/\s+/g, ' '); if (!nom) return sh.querySelector('#etNouv').focus();
        if (etiquettes().some(x => L.norm(x.nom) === L.norm(nom))) return toast('Cette étiquette existe déjà.');
        try { await enregistrerEtiquettes(etiquettes().concat([{ id: 'e' + Date.now().toString(36), nom }])); draw(sh); setTimeout(() => sh.querySelector('#etNouv').focus(), 30); }
        catch (e) { toast('Impossible : ' + e.message); }
      };
      sh.querySelector('#etCreer').onclick = creer;
      sh.querySelector('#etNouv').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); creer(); } };
      sh.querySelectorAll('[data-etiqdel]').forEach(b => b.onclick = async () => {
        const id = b.dataset.etiqdel; if (S.confirmEtiqDel !== id) { S.confirmEtiqDel = id; return draw(sh); }
        try { await enregistrerEtiquettes(etiquettes().filter(x => x.id !== id)); S.confirmEtiqDel = null; if (S.filtreEtiq === id) S.filtreEtiq = ''; draw(sh); }
        catch (e) { toast('Impossible : ' + e.message); }
      });
    };
    openSheet('', sh => { draw(sh); setTimeout(() => { const i = sh.querySelector('#etNouv'); if (i) i.focus(); }, 50); });
  }
  // Coller ou décoller des étiquettes sur un joueur (sans lien « Gérer les étiquettes » : demande de Francois, 6 décembre 2026)
  function etiqJoueurSheet(id) {
    const p = (S.bank || []).concat(S.players || []).find(x => x.id === id); if (!p) return;
    const l = etiquettes();
    // Ici, on colle seulement des étiquettes déjà créées (Francois, 7 décembre 2026) : on les crée avec « + Étiquette » en haut de la page
    if (!l.length) return openSheet(`<h3>Étiquettes de ${esc(p.name)}</h3><p class="note">Aucune étiquette pour l’instant. Crées-en d’abord avec « + Étiquette », en haut de la page.</p><div class="row"><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
    openSheet(`<h3>Étiquettes de ${esc(p.name)}</h3>
      <div class="etiq-choix">${l.map(x => `<label class="org-coche"><input type="checkbox" data-etiqpj="${esc(x.id)}" ${aEtiq(p, x.id) ? 'checked' : ''}> ${esc(x.nom)}</label>`).join('')}</div>
      <div class="row"><button class="btn small" id="etpSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#etpSave').onclick = async () => {
        const ids = [...sh.querySelectorAll('[data-etiqpj]')].filter(c => c.checked).map(c => c.dataset.etiqpj);
        try { await Store.majJoueur(p.id, { etiquettes: ids }); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render(); }
        catch (e) { toast('Impossible : ' + e.message); }
      };
    });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const f = e.target.closest('[data-etiqfiltre]'); if (f) { S.filtreEtiq = f.dataset.etiqfiltre; render(); return; }
    if (e.target.closest('[data-etiqgerer]')) { e.preventDefault(); etiqGererSheet(); return; }
    const x = e.target.closest('[data-etiqx]');
    if (x) { const id = x.dataset.etiqx; if (S.confirmEtiqX !== id) { S.confirmEtiqX = id; render(); return; }
      S.confirmEtiqX = null; enregistrerEtiquettes(etiquettes().filter(y => y.id !== id)).then(() => { if (S.filtreEtiq === id) S.filtreEtiq = ''; toast('Étiquette effacée.'); render(); }).catch(er => toast('Impossible : ' + er.message)); return; }
    const j = e.target.closest('[data-etiqj]'); if (j) { etiqJoueurSheet(j.dataset.etiqj); }
  });
  // ---------- Relances (Le Fanion) : un invité sans compte est relancé aux 7 jours, 3 fois au plus ----------
  const RELANCE_JOURS = 7, RELANCE_MAX = 3;
  const dernierEnvoi = p => Math.max(p.createdAt || 0, ...((p.relances || []).filter(Number.isFinite)));
  const sansCompte = () => ((S.bank || S.players) || []).filter(p => !hasAccepted(p) && p.id !== ownerId() && (p.phone || '').length >= 10);
  const aRelancer = () => sansCompte().filter(p => (p.relances || []).length < RELANCE_MAX && Date.now() - dernierEnvoi(p) >= RELANCE_JOURS * 864e5);
  const sansReponse = () => sansCompte().filter(p => (p.relances || []).length >= RELANCE_MAX && Date.now() - dernierEnvoi(p) >= RELANCE_JOURS * 864e5);
  function relancesHtml() {
    if (!SG() || !isProprio()) return '';
    const l = aRelancer(), fin = sansReponse(); if (!l.length && !fin.length) return '';
    const jour = ms => new Date(ms).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
    return `<h2 class="pl-sec">À relancer <small>${l.length}</small></h2>
      <p class="note">Invités depuis ${RELANCE_JOURS} jours ou plus, sans compte créé. On relance ${RELANCE_MAX} fois au plus, aux ${RELANCE_JOURS} jours.</p>
      ${l.length ? `<div class="list">${l.map(p => `<div class="item pl-row"><div><b>${esc(p.name)}</b><span>${(p.relances || []).length ? `Relance ${(p.relances || []).length} / ${RELANCE_MAX} le ${jour(dernierEnvoi(p))}` : p.createdAt ? `Invité le ${jour(p.createdAt)}` : 'Invité'} · ☎ ${esc(fmtPhone(p.phone))}</span></div><span class="row" style="flex-wrap:nowrap;flex:none"><button class="btn small" data-relancer="${esc(p.id)}" type="button">Relancer (${(p.relances || []).length + 1} / ${RELANCE_MAX})</button></span></div>`).join('')}</div>` : ''}
      ${fin.length ? `<p class="note"><b>Sans réponse après ${RELANCE_MAX} relances :</b> ${fin.map(p => esc(p.name)).join(', ')}. Appelle-les, ou enlève-les de tes inactifs.</p>` : ''}`;
  }
  function relancerSheet(id) {
    const p = (S.bank || []).concat(S.players || []).find(x => x.id === id); if (!p) return;
    const d = String(p.phone || '').replace(/\D/g, ''), n = (p.relances || []).length + 1;
    openSheet(`<h3>Relancer ${esc(p.name)}</h3><p class="note">Le texto d’invitation est prêt pour le ${esc(fmtPhone(d))}. C’est la relance ${n} sur ${RELANCE_MAX}.</p>
      <div class="row"><button class="btn sms-btn" data-relsms type="button">Envoyer le texto</button><button class="btn ghost small" data-close type="button">Plus tard</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-relsms]').onclick = async () => {
        closeSheet(); inviteSms(p.name, d, p.id);
        try { await Store.majJoueur(p.id, { relances: (p.relances || []).concat([Date.now()]) }); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); render(); } catch (e) { }
      };
    });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-relancer]'); if (b) relancerSheet(b.dataset.relancer); });
  // Peut être retiré en lot : ni le propriétaire, ni soi-même
  // Banque de joueurs hors du groupe : confirmés (compte créé) que l'organisateur peut ajouter au groupe, et en attente de confirmation
  function banqueHtml() {
    if (!canOrganize() || !S.bank) return '';
    const hors = filtreEtiq(S.bank.filter(p => p.membre === false)), conf = hors.filter(hasAccepted), att = hors.filter(p => !hasAccepted(p)), room = roomLeft();
    const ligne = (p, act) => `<div class="item pl-row bank-row"><div><b class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</b>${SG() ? forfaitPastille(p) : ''}${etiqChips(p)}<span>${SG() ? '' : hasAccepted(p) ? '<span class="pl-st ok">✓ Confirmé</span>' : '<span class="pl-st wait">En attente de confirmation</span>'}${p.phone ? ' · ☎ ' + esc(fmtPhone(p.phone)) : SG() ? ' · Pas de numéro' : ''}</span></div><span class="row" style="flex-wrap:nowrap;flex:none">${MODULE.joueurInfo ? MODULE.joueurInfo(p) : ''}${SG() && isProprio() ? `<button class="btn ghost small" data-etiqj="${esc(p.id)}" type="button" aria-label="Étiquettes de ${esc(p.name)}">Étiquettes</button>` : ''}${act}</span></div>`;
    const tete = SG() ? `<h2 class="pl-sec">Inactifs <small>${hors.length}</small></h2>` : `<h3 class="acct-h">Banque de joueurs : hors du groupe (${hors.length})</h3>
      <p class="note"><b>Banque : ${S.bank.length} / ${BANQUE_MAX} joueurs.</b> Le groupe compte ${S.players.length} / ${planOf().max} membres. ${room > 0 ? `Ajoute au groupe les joueurs confirmés (il reste ${room} place${room > 1 ? 's' : ''}).` : 'Le groupe est complet.'}</p>`;
    // Le Fanion : actif ou inactif, avec ou sans compte (demande de Francois, 4 décembre 2026) ; un seul tableau d'inactifs
    if (SG()) return `${tete}${hors.length ? `<div class="list">${hors.map(p => ligne(p, `<button class="btn small" data-membre="${esc(p.id)}" type="button">Rendre actif</button>${p.phone && !hasAccepted(p) && isProprio() ? `<button class="btn ghost small" data-reinv="${esc(p.id)}" type="button">Renvoyer l’invitation</button>` : ''}${isProprio() && p.id !== ownerId() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : '<p class="note">Aucun joueur inactif.</p>'}`;
    return `${tete}
      ${conf.length ? `<div class="list">${conf.map(p => ligne(p, `<button class="btn small" data-membre="${esc(p.id)}" type="button">${SG() ? 'Activer' : 'Ajouter au groupe'}</button>${isProprio() && p.id !== ownerId() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : (att.length && SG() ? '' : `<p class="note">${SG() ? 'Aucun joueur inactif.' : 'Aucun joueur confirmé hors du groupe.'}</p>`)}
      ${att.length ? `<h4 class="bank-h">En attente de confirmation (${att.length})</h4><p class="note">Ils doivent créer leur compte avec le texto d’invitation avant ${SG() ? 'd’être ajoutés à tes joueurs' : 'd’entrer dans le groupe'}.</p>
        <div class="list">${att.map(p => ligne(p, `${p.phone && isProprio() ? `<button class="btn ghost small" data-reinv="${esc(p.id)}" type="button">Renvoyer l’invitation</button>` : ''}${isProprio() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : ''}`;
  }
  const canRemove = p => canOrganize() && p.id !== ownerId() && p.id !== meId();
  function vPlayers() {
    const inviter = S.pMode === 'inviter';
    $('#barTitle').textContent = inviter ? 'Inviter des joueurs' : SG() ? 'Mes joueurs' : 'Banque de joueurs';
    // Seul le propriétaire du groupe ajoute des joueurs (nom, cellulaire, import Excel, remettre un retiré)
    const proprio = isProprio(), banque = (S.bank || S.players).length;
    return `${inviter ? `<p class="note"><b>${SG() ? 'Choisis tes joueurs parmi les joueurs confirmés de la réserve.' : 'Choisis les membres du groupe parmi les joueurs confirmés de la banque.'}</b> Un joueur est confirmé quand il a créé son compte avec le texto d’invitation.</p>` + banqueHtml() : ''}${!proprio ? `<p class="note">${SG() ? 'Seul l’organisateur' : 'Seul le propriétaire du groupe'}${(S.players.find(p => p.id === ownerId()) || {}).name ? ' (' + esc(S.players.find(p => p.id === ownerId()).name) + ')' : ''} peut ajouter des joueurs${SG() ? '' : ' à la banque'}.</p>` : SG() ? `${MODULE.joueursTete ? MODULE.joueursTete(banque) : `<section class="card banque-tete"><div><h2>Mes joueurs</h2><p class="note">${banque} joueur${banque > 1 ? 's' : ''} : ${S.players.length} actif${S.players.length > 1 ? 's' : ''} sur ${planOf().max} et ${Math.max(0, banque - S.players.length)} inactif${banque - S.players.length > 1 ? 's' : ''}. Seuls les actifs reçoivent tes invitations. <span class="sans-compte">En rouge</span> : le joueur n’a pas encore créé son compte.</p></div><button class="btn" data-ajoutj type="button" aria-label="Ajouter un joueur">Ajouter</button></section>`}${etiqBarre()}${inviter ? '' : relancesHtml()}` : `<section class="card"><h2>Ajouter un joueur à la banque</h2>
        ${banque >= BANQUE_MAX ? `<div class="full-box"><b>${SG() ? 'Ta liste est pleine' : 'La banque de joueurs est pleine'} : ${banque} / ${BANQUE_MAX}.</b><p>Enlève un joueur ${SG() ? 'de la réserve' : 'de la banque'} pour en ajouter un autre.</p></div>`
        : `<p class="note">Entre le nom et le cellulaire : un texto d’invitation est prêt à envoyer. Une fois son compte créé, le joueur est confirmé et peut être ajouté ${SG() ? 'à tes joueurs' : 'au groupe'}.</p>        <input id="newPlayer" type="text" placeholder="Prénom et nom" autocapitalize="words">
        <div class="row" style="flex-wrap:nowrap"><input id="newPhone" type="tel" inputmode="tel" placeholder="Cellulaire" style="flex:1;min-width:0"><button class="btn small" id="addPlayer" type="button">Ajouter</button></div>
        <div class="import-row"><label class="btn ghost small" for="xlsFile">Importer un fichier Excel</label><input id="xlsFile" type="file" accept=".xlsx,.xls,.csv,.ods" hidden><span class="note">Deux colonnes : le nom et le cellulaire.</span></div>`}
        </section>`}
      ${canOrganize() && S.notifs && !SG() ? (() => { const sans = S.players.filter(p => hasAccepted(p) && p.id !== meId() && (S.notifs[p.id] || 'a_activer') !== 'actif'); const bl = sans.filter(p => ['bloque', 'non_supporte'].includes(S.notifs[p.id]));
        return sans.length ? `<div class="warn notif-warn"><b>${sans.length} joueur${sans.length > 1 ? 's ne reçoivent' : ' ne reçoit'} pas les notifications :</b> ${sans.map(p => esc(p.name) + ' (' + NOTIF[S.notifs[p.id] || 'a_activer'][1].replace(/^🔕 /, '').toLowerCase() + ')').join(', ')}.
          ${bl.length ? 'Ils ne verront ni les dates, ni les rappels, ni les parties : parle-leur, ou retire-les ' + (SG() ? 'de tes joueurs.' : 'du groupe.') : 'Rappelle-leur d’ouvrir l’app et d’accepter les notifications.'}</div>` : ''; })() : ''}
      ${(() => { const dups = duplicateMap(S.players); const nd = Object.keys(dups).length; return nd ? `<div class="warn">${nd} joueurs semblent en double. Vérifie les noms marqués « Doublon ? » et retire celui de trop.</div>` : ''; })()}
      ${!SG() && !ownerId() && S.players.length ? `<div class="warn">Le groupe n’a pas encore de propriétaire (la personne qui l’administre et paie l’abonnement). <button class="linkbtn" id="claimOwner" type="button">C’est moi</button></div>` : ''}
      ${SG() && !inviter ? `<div class="row pl-head"><h2 class="pl-sec">Actifs <small>${S.players.length} / ${planOf().max}</small></h2>${canOrganize() && S.players.length ? `<button class="btn ghost small" data-selmode type="button">${S.selMode ? 'Terminer' : 'Sélectionner'}</button>` : ''}</div>` : ''}${S.players.length && !(SG() && !inviter) ? `<div class="row pl-head"><p class="pl-count"><b>${S.players.length}</b> joueur${S.players.length > 1 ? 's' : ''} ${SG() ? `actif${S.players.length > 1 ? 's' : ''} sur ${planOf().max}` : 'dans le groupe'}</p>${canOrganize() ? `<button class="btn ghost small" data-selmode type="button">${S.selMode ? 'Terminer' : 'Sélectionner'}</button>` : ''}</div>` : ''}
      ${S.selMode ? (() => { const sel = S.sel || [], removable = S.players.filter(p => canRemove(p)); return `<div class="sel-bar"><button class="linkbtn" data-selall type="button">${sel.length === removable.length && removable.length ? 'Tout désélectionner' : 'Tout sélectionner'}</button><span class="note">${sel.length} sélectionné${sel.length > 1 ? 's' : ''}</span>${sel.length ? (S.confirmBulk ? `<button class="btn small" data-bulkdel type="button" style="background:var(--red)">Confirmer : retirer ${sel.length}</button><button class="btn ghost small" data-bulkcancel type="button">Annuler</button>` : `<button class="btn small" data-bulkask type="button" style="background:var(--red)">Retirer (${sel.length})</button>`) : ''}</div>`; })() : ''}
      <div class="list">${filtreEtiq(S.players).length ? (() => { const dups = duplicateMap(S.players); return filtreEtiq(S.players).map((p, n) => S.selMode ? `<label class="item pl-row sel-row ${dups[p.id] ? 'dup' : ''}">${canRemove(p) ? `<input type="checkbox" data-selp="${esc(p.id)}" ${(S.sel || []).includes(p.id) ? 'checked' : ''}>` : '<span class="sel-lock" title="Ne peut pas être retiré">—</span>'}<b><span class="pl-n">${n + 1}.</span> <span class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</span>${p.id === ownerId() ? (SG() ? '' : ' <span class="owner-tag">Propriétaire</span>') : ''}${p.id === meId() ? ' <span class="note">(toi)</span>' : ''}</b></label>` : `<div class="item pl-row ${dups[p.id] ? 'dup' : ''}"><b><span class="pl-n">${n + 1}.</span> ${canOrganize() || p.id === meId() ? `<button class="name-btn${SG() && !hasAccepted(p) ? ' sans-compte' : ''}" data-rename="${esc(p.id)}" type="button">${esc(p.name)}</button>` : `<span class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</span>`}${p.id === ownerId() ? (SG() ? '' : ' <span class="owner-tag">Propriétaire</span>') : !ownerId() || SG() ? '' : meId() === ownerId() ? ` <button class="role-chip ${isOrganizer(p.id) ? 'on' : ''}" data-org="${esc(p.id)}" type="button" ${!isOrganizer(p.id) && !hasAccepted(p) ? 'disabled title="Invitation pas encore acceptée"' : ''}>${isOrganizer(p.id) ? (SG() ? 'Aide ✓' : 'Organisateur ✓') : (SG() ? '+ Aide' : '+ Organisateur')}</button>` : isOrganizer(p.id) ? (SG() ? ' <span class="org-tag">Aide</span>' : ' <span class="org-tag">Organisateur</span>') : ''}${dups[p.id] ? ` <span class="dup-flag" title="Ressemble à ${esc(dups[p.id].join(', '))}">Doublon ?</span>` : ''}${plStatus(p)}${etiqChips(p)}${MODULE.joueurDates ? MODULE.joueurDates(p) : ''}</b>${S.confirmDel === p.id
        ? `<span class="row"><button class="btn small" data-delp="${esc(p.id)}" type="button" style="background:var(--red)">Confirmer</button><button class="btn ghost small" data-canceldel type="button">Annuler</button></span>`
        : `<span class="row" style="flex-wrap:nowrap;flex:none"><button class="btn ghost small" data-phone="${esc(p.id)}" type="button">${p.phone ? '☎ ' + esc(fmtPhone(p.phone)) : p.authEmail ? '☎ ••' + esc(p.phoneHint || '') : '+ Téléphone'}</button>${MODULE.joueurInfo ? MODULE.joueurInfo(p) : ''}${SG() && isProprio() ? `<button class="btn ghost small" data-etiqj="${esc(p.id)}" type="button" aria-label="Étiquettes de ${esc(p.name)}">Étiquettes</button>` : ''}${!canOrganize() ? '' : p.id === ownerId() ? `<span class="btn ghost small moi-place"><i aria-hidden="true">${SG() ? 'Rendre inactif' : 'Retirer'}</i><span>C’est toi</span></span>` : `<button class="btn ghost small" data-askdel="${esc(p.id)}" type="button">${SG() ? 'Rendre inactif' : 'Retirer'}</button>`}</span>`}</div>`).join(''); })() : `<p class="note">${SG() ? (S.filtreEtiq && S.players.length ? 'Aucun joueur actif avec cette étiquette.' : 'Aucun joueur actif pour l’instant.') : 'Aucun joueur pour l\'instant.'}</p>`}</div>
      ${inviter ? '' : banqueHtml()}
      ${isProprio() && (S.retiredPl || []).length ? `<h3 class="acct-h">Anciens joueurs (${S.retiredPl.length})</h3><p class="note"><b>Banque : ${S.players.length + S.retiredPl.length} / ${BANQUE_MAX} joueurs</b> (${SG() ? 'tes joueurs et les retirés' : 'groupe et retirés'} ; au-delà, les plus anciens retirés sont oubliés). Ils ne font plus partie du groupe : plus de notifications ni d’accès. Leur nom et leur cellulaire restent ici pour les remettre en un geste.</p>
        <div class="list">${S.retiredPl.map((x, i) => `<div class="item pl-row retire-row"><div><b>${esc(x.name)}</b><span>${x.phone ? '☎ ' + esc(fmtPhone(x.phone)) + ' · ' : ''}retiré le ${new Date(x.retireLe).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</span></div>
          <span class="row" style="flex-wrap:nowrap;flex:none"><button class="btn small" data-remettre="${i}" type="button">Remettre</button><button class="btn ghost small" data-oublier="${i}" type="button" aria-label="Enlever ${esc(x.name)} de la banque">✕</button></span></div>`).join('')}</div>` : ''}`;
  }
  // Statut d'invitation d'un joueur : compte créé, invité en attente, ou sans cellulaire
  // Notifications de chaque joueur, pour l'organisateur (lu dans subs du groupe)

  // « 20 » → « 20,00 » ; vide reste vide
  function fmtPhone(d) { d = String(d || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6)}` : d; }
  // ==== src/commun/notifications.js ====
  const NOTIF = { actif: ['ok', '🔔 Notifications actives', SG() ? 'Il reçoit tes alertes.' : 'Il reçoit les alertes du groupe.'], bloque: ['bad', '🔕 Notifications bloquées', 'Il les a bloquées sur son téléphone : il ne reçoit rien. Parle-lui, ou retire-le ' + (SG() ? 'de tes joueurs.' : 'du groupe.')],
    a_activer: ['wait', '🔕 Notifications pas activées', 'Il n’a pas encore accepté les notifications sur son téléphone.'], a_installer: ['wait', '🔕 App pas sur l’écran d’accueil', 'Sur iPhone, il doit ajouter l’app à l’écran d’accueil pour recevoir les alertes.'],
    non_supporte: ['bad', '🔕 Téléphone sans notifications', 'Son navigateur ne reçoit pas les notifications.'] };
  async function chargerNotifs() {
    if (Store.mode !== 'cloud' || !canOrganize()) return;
    try {
      const subs = await Store.listPushSubs(), m = {};
      subs.forEach(x => { const e = x.sub ? 'actif' : (x.etat || 'a_activer'); if (!m[x.playerId] || (x.at || 0) > m[x.playerId].at) m[x.playerId] = { e, at: x.at || 0 }; });
      S.notifs = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.e]));
    } catch (e) { S.notifs = {}; }
    if (S.view === 'players') render();
  }
  // Le Fanion : les notifications sont obligatoires, on n'affiche plus leur statut (décision de Francois, 3 décembre 2026)
  function notifStatus(p) {
    if (SG() || !S.notifs || !hasAccepted(p)) return '';
    const n = NOTIF[S.notifs[p.id] || 'a_activer'];
    return ` <span class="pl-st notif-${n[0]}" title="${esc(n[2])}">${n[1]}</span>`;
  }
  function plStatus(p) {
    // Le Fanion : le forfait du joueur (forfait.js) ; le nom est en rouge quand le compte n'est pas créé (banque.js)
    if (SG()) return forfaitPastille(p);
    if (hasAccepted(p)) return ' <span class="pl-st ok" title="Invitation acceptée : compte créé">✓ Compte créé</span>' + notifStatus(p);
    // Le Fanion : le cellulaire est obligatoire pour ajouter un joueur et créer son compte, donc pas de « Sans cellulaire »
    if (p.phone || p.phoneHint || SG()) return ' <span class="pl-st wait" title="Le texto d’invitation a pu être envoyé ; le joueur n’a pas encore créé son compte">Invité · en attente</span>';
    return ' <span class="pl-st none" title="Ajoute son cellulaire pour l’inviter">Sans cellulaire</span>';
  }
  // ==== src/golf/terrains.js ====
  // ---------------- Terrains ----------------
  // La banque de terrains se gère dans la console de L'Établi, sous Le Fanion (demande de Francois, 6 décembre 2026) :
  // l'équipe y ajoute, corrige, approuve et retire les terrains. Dans l'app, on choisit un terrain dans Créer une partie,
  // on voit sa fiche, et l'organisateur peut demander un terrain qui manque (la demande arrive dans la console).
  // Demander un terrain : le nom, le site web du club et la carte de pointage (photos). La demande va dans la console de L'Établi ;
  // les photos sont gardées avec la demande pour que l'équipe crée le terrain.
  // « ＋ Ajouter terrain » dans l'invitation (demande de Francois, 6 décembre 2026) : samuel = true, seulement le nom et le
  // site ; la demande va à Samuel dans la console, qui prépare la carte, et l'équipe l'approuve (l'approbation reste).
  function demanderTerrainSheet(samuel) {
    let photos = [];
    openSheet(samuel ? `<h3>Ajouter un terrain</h3>
      <p class="note">Samuel prépare la carte de pointage à partir du site du terrain. L’équipe du Fanion la vérifie, puis le terrain apparaît dans la liste.</p>
      <label>Nom du terrain<input id="dtNom" type="text" maxlength="90" placeholder="ex. Reserva Conchal Golf Club" autocomplete="off"></label>
      <label>Site web du terrain<input id="dtSite" type="url" inputmode="url" maxlength="120" placeholder="ex. reservaconchal.com" autocomplete="off"></label>
      <div class="row"><button class="btn small" id="dtEnvoyer" type="button">Envoyer à Samuel</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`
      : `<h3>Demander l’ajout d’un nouveau terrain</h3>
      <p class="note">Le nom, le site web du club et la carte de pointage : l’équipe du Fanion ajoute le terrain à la banque.</p>
      <label>Nom du club et du parcours<input id="dtNom" type="text" placeholder="ex. Club de golf Royal Laval, parcours Rivière"></label>
      <label>Site web du club<input id="dtSite" type="url" inputmode="url" placeholder="ex. golfroyallaval.com"></label>
      <label class="dt-photo">Photos de la carte de pointage (recto et verso)<input id="dtPhotos" type="file" accept="image/*" capture="environment" multiple></label>
      <div class="dt-apercus" id="dtApercus"></div>
      <div class="row"><button class="btn small" id="dtEnvoyer" type="button">Envoyer la demande</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      if (samuel) setTimeout(() => q('#dtNom').focus(), 50);
      if (q('#dtPhotos')) q('#dtPhotos').onchange = e => { photos = [...e.target.files].slice(0, 3).map(f => URL.createObjectURL(f)); q('#dtApercus').innerHTML = photos.map(u => `<img src="${u}" alt="Carte de pointage">`).join(''); };
      q('#dtEnvoyer').onclick = async () => {
        const nom = q('#dtNom').value.trim(), site = q('#dtSite').value.trim();
        if (!nom) return toast('Donne le nom du terrain.');
        if (!/^\S+\.\S{2,}/.test(site.replace(/^https?:\/\//i, ''))) return toast('Donne le site web du club.');
        if (!samuel && !photos.length) return toast('Ajoute une photo de la carte de pointage.');
        const deja = samuel && S.courses.find(c => L.norm(c.name) === L.norm(nom));
        if (deja) { closeSheet(); if (S.orgDraft) S.orgDraft.course = deja.name; toast(`${deja.name} est déjà dans la liste.`); render(); return; }
        const b = q('#dtEnvoyer'); b.disabled = true; b.textContent = 'Envoi…';
        try {
          const ph = await photosPourVerif(photos), moi = (S.players.find(x => x.id === meId()) || {}).name || ls.get('pelland.me', '') || '';
          await Store.proposeCourse({ name: nom, site, holes: [], tees: [], demande: true }, { proposePar: moi, groupeNom: groupName(), photos: ph });
          await demanderAjout('Terrain', nom, `Site web : ${site}\nGroupe : ${groupName()}\nDemandé par : ${moi}\n${samuel ? 'À Samuel : préparer la carte de pointage à partir du site, puis l’approuver' : `Carte de pointage : ${ph.length} photo${ph.length > 1 ? 's' : ''}`}, dans la console de L’Établi (Le Fanion, Banque de terrains).`).catch(() => { });
          closeSheet(); toast(samuel ? `Envoyé à Samuel : il prépare la carte de « ${nom} », puis l’équipe du Fanion la vérifie.` : 'Demande envoyée à l’équipe du Fanion. Merci !');
        } catch (e) { b.disabled = false; b.textContent = 'Envoyer la demande'; toast('Envoi impossible : ' + e.message); }
      };
    });
  }
  // La fiche d'un terrain, ouverte d'un autre écran (ex. Nouvelle partie : on touche le nom du terrain)
  function ficheTerrainSheet(c) {
    const n = (c.holes || []).length, par = (c.holes || []).reduce((s, h) => s + (Number(h.par) || 0), 0), tees = (c.tees || []).filter(x => x && x.name);
    const lien = c.site ? (/^https?:/i.test(c.site) ? c.site : 'https://' + c.site) : '';
    openSheet(`${c.photo ? `<img class="terr-photo" src="${c.photo}" alt="${esc(c.name)}">` : ''}
      <h3>${esc(c.name)}</h3><p class="note">${esc([c.city, c.region].filter(Boolean).join(' · ') || 'Québec')}</p>
      ${c.descriptif ? `<p class="terr-desc">${esc(c.descriptif)}</p>` : ''}
      <div class="terr-chiffres"><span><b>${n || '–'}</b> trous</span><span><b>${par || '–'}</b> normale</span><span><b>${tees.length || '–'}</b> tertre${tees.length > 1 ? 's' : ''}</span></div>
      ${tees.length ? `<div class="terr-tertres">${tees.map(x => `<span class="chip alt">${esc(x.name)}${x.rating ? ` · ${esc(String(x.rating).replace('.', ','))}/${esc(x.slope || '')}` : ''}${Array.isArray(x.yards) && x.yards.every(y => y > 0) ? ` · ${x.yards.reduce((s, y) => s + y, 0).toLocaleString('fr-CA')} v` : ''}</span>`).join('')}</div>` : ''}
      <div class="row">${lien ? `<a class="btn small" href="${esc(lien)}" target="_blank" rel="noopener">Site du club</a>` : ''}<button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fiche-terrain]'); if (!b) return; const c = S.courses.find(x => x.id === b.dataset.ficheTerrain); if (c) ficheTerrainSheet(c); });
  // Photos de la carte jointes à la proposition (réduites pour tenir dans la fiche : 3 au plus, ~700 Ko en tout)
  async function photosPourVerif(urls) {
    const out = []; let total = 0;
    for (const u of urls.slice(0, 3)) {
      try {
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });
        const k = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        let d = cv.toDataURL('image/jpeg', .62); if (d.length > 330e3) d = cv.toDataURL('image/jpeg', .45);
        if (total + d.length > 700e3) break; total += d.length; out.push(d);
      } catch (e) { }
    }
    return out;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-addcourse]'); if (b) demanderTerrainSheet(); });
  // ==== src/commun/liaisons.js ====
  const bind = {
    compte(v) { bindCompte(v); },
    login(v) {
      const done = () => { const q = new URLSearchParams(location.search); q.delete('joueur'); q.delete('ref'); location.href = location.pathname + (q.toString() ? '?' + q : ''); };
      const say = t => { const m = $('#acMsg') || $('#loginMsg'); if (m) m.textContent = t; };
      const go = $('#haiGo'); if (go) go.onclick = async () => { go.disabled = true; say('Connexion…'); try { await HoldingAI.connecter(); } catch (e) { go.disabled = false; say(e.message); } };
      // Essai sans compte : « Créer mon groupe » (écran d'accueil sur téléphone, puis le compte)
      v.querySelectorAll('[data-act="commencer"], [data-act="samuel"]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        try { await commencer(b.dataset.act === 'samuel' ? 'samuel' : 'groupe'); } catch (e) { toast(e.message); }
        b.disabled = false;
      });
      const out = $('#haiOut'); if (out) out.onclick = () => Store.logout();
      const nc = $('#ngCreate'); if (nc) nc.onclick = async () => {
        nc.disabled = true; say('Création…');
        try { await Store.createGroup($('#ngName') ? $('#ngName').value : '', $('#ngMe').value); done(); } catch (e) { nc.disabled = false; say(e.message); }
      };
    },
    offre(v) {
      commonNav(v);
      v.querySelectorAll('[data-dispo]').forEach(b => b.onclick = () => { const dt = +b.dataset.dispo, a = S.offreSel; const i = a.indexOf(dt); if (i >= 0) a.splice(i, 1); else a.push(dt); render(); });
      const cn = $('#dispoCancel'); if (cn) cn.onclick = () => { history.replaceState(null, '', location.pathname); go('home'); };
      const sv = $('#dispoSave'); if (sv) sv.onclick = async () => {
        const me = ls.get('pelland.me', '') || ''; if (!me) return toast('Connecte-toi d’abord.');
        const rep = { name: me, dates: S.offreSel.slice().sort(), at: Date.now() };
        try { await Store.saveOffre({ id: S.offre.id, ['rep_' + presKey(me)]: rep }, true); S.offre['rep_' + presKey(me)] = rep; render(); }
        catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    },
    players(v) {
      if (!SG() && (!S.notifsAt || Date.now() - S.notifsAt > 60e3)) { S.notifsAt = Date.now(); chargerNotifs(); }
      if (S.pMode === 'inviter' && !S.pFocused && roomLeft() > 0) { S.pFocused = true; setTimeout(() => { const i = $('#newPlayer'); if (i) i.focus(); else if (SG() && isProprio()) ajoutJoueurSheet(); }, 80); }
      v.querySelectorAll('[data-org]').forEach(b => b.onclick = async () => {
        // un seul organisateur (en plus du propriétaire) : en nommer un nouveau remplace l'ancien
        const gr = { ...curGroup() }, id = b.dataset.org, cur = (gr.organizers || [])[0];
        if (cur !== id && !hasAccepted(S.players.find(p => p.id === id))) return toast('Ce joueur n’a pas encore accepté son invitation (compte pas créé).');
        gr.organizers = cur === id ? [] : [id];
        try { await Store.saveGroup(gr); S.groups = await Store.listGroups(); render(); } catch (e) { toast('Impossible : ' + e.message); }
      });
      const co = $('#claimOwner'); if (co) co.onclick = async () => {
        const me = S.players.find(p => L.norm(p.name) === L.norm(ls.get('pelland.me', '') || ''));
        if (!me) return toast('Connecte-toi d’abord.');
        const gr = { ...curGroup(), owner: me.id };
        try { await Store.saveGroup(gr); S.groups = await Store.listGroups(); render(); } catch (e) { toast('Impossible : ' + e.message); }
      };
      const add = async () => {
        const n = $('#newPlayer').value.trim(); if (!n) return;
        if (S.players.some(p => L.norm(p.name) === L.norm(n))) return toast(`${n} est déjà dans la liste.`);
        const near = duplicateMap(S.players.concat([{ id: '__new', name: n }]))['__new'];
        if (near && S.confirmAdd !== n) { S.confirmAdd = n; return toast(`Ressemble à ${near.join(', ')}. Touche Ajouter de nouveau pour confirmer.`); }
        S.confirmAdd = null;
        if (roomLeft() <= 0) return limitSheet();
        if ((S.bank || S.players).length >= BANQUE_MAX) return toast(SG() ? `Ta liste est pleine (${BANQUE_MAX}).` : `La banque de joueurs est pleine (${BANQUE_MAX}).`);
        try { const np = await Store.savePlayer(n, (S.bank || S.players).length); const ph = $('#newPhone').value.trim(); if (ph) await Store.setPhone(np, ph); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); render(); if (ph) inviteText(n, ph, np.id); else setTimeout(() => $('#newPlayer') && $('#newPlayer').focus(), 50); }
        catch (e) { toast('Ajout impossible : ' + e.message); }
      };
      if ($('#addPlayer')) $('#addPlayer').onclick = add;
      v.querySelectorAll('[data-ajoutj]').forEach(b => b.onclick = ajoutJoueurSheet);
      const xf = $('#xlsFile'); if (xf) xf.onchange = async () => { const f = xf.files[0]; xf.value = ''; if (f) importPlayersFile(f); };
      if ($('#newPlayer')) $('#newPlayer').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
      v.querySelectorAll('[data-askdel]').forEach(b => b.onclick = () => { S.confirmDel = b.dataset.askdel; render(); });
      if (canOrganize() && !S.bankAt) { S.bankAt = 1; Store.listBank().then(l => { S.bank = l; if (S.view === 'players') render(); }).catch(() => { }); }
      v.querySelectorAll('[data-membre]').forEach(b => b.onclick = async () => {
        if (roomLeft() <= 0) return limitSheet(S.players.length + 1);
        b.disabled = true; const p = (S.bank || []).find(x => x.id === b.dataset.membre);
        try { await Store.setMembre(b.dataset.membre, true); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast(`${p ? p.name : 'Le joueur'} ${SG() ? 'est dans tes joueurs' : 'est dans le groupe'}.`); render(); }
        catch (e) { b.disabled = false; toast('Impossible : ' + e.message); }
      });
      v.querySelectorAll('[data-bankdel]').forEach(b => b.onclick = async () => {
        const p = (S.bank || []).find(x => x.id === b.dataset.bankdel); if (!p) return;
        if (S.confirmBankDel !== p.id) { S.confirmBankDel = p.id; b.textContent = 'Enlever ?'; b.classList.add('danger-txt'); return; }
        b.disabled = true;
        try { await Store.deletePlayer(p.id, (S.bank || []).length); S.bank = await Store.listBank(); S.confirmBankDel = null; toast(`${p.name} est enlevé de la banque.`); render(); }
        catch (e) { b.disabled = false; toast('Impossible : ' + e.message); }
      });
      v.querySelectorAll('[data-reinv]').forEach(b => b.onclick = () => { const p = (S.bank || []).find(x => x.id === b.dataset.reinv); if (p) inviteText(p.name, p.phone, p.id); });
      if (canOrganize() && !S.retiredPlAt) { S.retiredPlAt = 1; Store.retiredPlayers().then(l => { S.retiredPl = l; if (l.length && S.view === 'players') render(); }).catch(() => { }); }
      v.querySelectorAll('[data-remettre]').forEach(b => b.onclick = async () => {
        const x = S.retiredPl[+b.dataset.remettre]; if (!x) return;
        if (roomLeft() <= 0) return toast(`${SG() ? 'Ta liste est complète' : 'Le groupe est complet'} (${S.players.length} / ${planOf().max}).`);
        b.disabled = true;
        try {
          const np = await Store.savePlayer(x.name, S.players.length);
          if (x.phone && x.phone.length >= 10) { try { await Store.setPhone(np, x.phone); } catch (e) { } }
          S.retiredPl = S.retiredPl.filter(y => y !== x); await Store.setRetiredPlayers(S.retiredPl);
          S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast(`${x.name} est de retour ${SG() ? 'dans tes joueurs' : 'dans le groupe'}.`); render();
          if (x.phone) inviteText(x.name, x.phone, np && np.id);
        } catch (e) { b.disabled = false; toast('Impossible : ' + e.message); }
      });
      v.querySelectorAll('[data-oublier]').forEach(b => b.onclick = async () => {
        const x = S.retiredPl[+b.dataset.oublier]; if (!x) return;
        S.retiredPl = S.retiredPl.filter(y => y !== x); try { await Store.setRetiredPlayers(S.retiredPl); } catch (e) { } toast(`${x.name} est enlevé de la banque.`); render();
      });
      v.querySelectorAll('[data-phone]').forEach(b => b.onclick = () => {
        const pl = S.players.find(x => x.id === b.dataset.phone);
        openSheet(`<h3>Téléphone de ${esc(pl.name)}</h3>
          <p class="note">${pl.phone ? `Numéro actuel : <b style="font-size:20px">${esc(fmtPhone(pl.phone))}</b>` : pl.authEmail ? `Numéro actuel : se termine par <b>${esc(pl.phoneHint || '')}</b>. Entre le numéro complet une fois ci-dessous et touche Enregistrer : il s’affichera ensuite.` : 'Aucun numéro pour l’instant.'}</p>
          <label>${pl.authEmail ? 'Nouveau numéro' : 'Numéro'}<input id="phIn" type="tel" inputmode="tel" placeholder="450 555-1234" value="${esc(pl.phone ? fmtPhone(pl.phone) : '')}"></label>
          <p class="note">Ce numéro sert à se connecter. Il est visible seulement par ${SG() ? 'les joueurs de l’organisateur' : 'les joueurs du groupe'}.</p>
          ${Store.phonesBlocked ? '<div class="warn">La base a refusé d’enregistrer ce numéro. Réessaie, ou écris à ' + MARQUE.courriel + '.</div>' : ''}
          <div class="row"><button class="btn small" id="phSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#phSave').onclick = async () => {
            try { const first = !pl.authEmail, ph = sh.querySelector('#phIn').value; await Store.setPhone(pl, ph); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Téléphone enregistré.'); render(); if (first) inviteText(pl.name, ph, pl.id); }
            catch (e) { toast(e.message); }
          };
          setTimeout(() => { const i = sh.querySelector('#phIn'); if (i) { i.focus(); i.select(); } }, 50);
        });
      });
      v.querySelectorAll('[data-rename]').forEach(b => b.onclick = () => {
        const pl = S.players.find(x => x.id === b.dataset.rename);
        openSheet(`<h3>Modifier le nom</h3>
          <label>Prénom et nom<input id="rnIn" type="text" autocapitalize="words" value="${esc(pl.name)}"></label>
          <p class="note">Les parties déjà jouées gardent l’ancien nom.</p>
          <div class="row"><button class="btn small" id="rnSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#rnSave').onclick = async () => {
            const nm = sh.querySelector('#rnIn').value.trim().replace(/\s+/g, ' ');
            if (!nm) return toast('Entre un nom.');
            if (S.players.some(x => x.id !== pl.id && L.norm(x.name) === L.norm(nm))) return toast(SG() ? 'Ce nom est déjà dans tes joueurs.' : 'Ce nom est déjà dans le groupe.');
            try { const self = pl.id === meId(); await Store.renamePlayer(pl.id, nm); if (self) ls.set('pelland.me', nm); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Nom modifié.'); render(); }
            catch (e) { toast('Impossible : ' + e.message); }
          };
          setTimeout(() => { const i = sh.querySelector('#rnIn'); if (i) { i.focus(); i.select(); } }, 50);
        });
      });
      const sm = v.querySelector('[data-selmode]'); if (sm) sm.onclick = () => { S.selMode = !S.selMode; S.sel = []; S.confirmBulk = false; render(); };
      v.querySelectorAll('[data-selp]').forEach(c => c.onchange = () => { const id = c.dataset.selp; S.sel = (S.sel || []).filter(x => x !== id); if (c.checked) S.sel.push(id); S.confirmBulk = false; render(); });
      const sa = v.querySelector('[data-selall]'); if (sa) sa.onclick = () => { const all = S.players.filter(canRemove).map(p => p.id); S.sel = (S.sel || []).length === all.length ? [] : all; S.confirmBulk = false; render(); };
      const ba = v.querySelector('[data-bulkask]'); if (ba) ba.onclick = () => { S.confirmBulk = true; render(); };
      const bc = v.querySelector('[data-bulkcancel]'); if (bc) bc.onclick = () => { S.confirmBulk = false; render(); };
      const bd = v.querySelector('[data-bulkdel]'); if (bd) bd.onclick = async () => {
        const ids = (S.sel || []).slice(); let ok = 0;
        // Un joueur invité à une partie pas encore jouée reste actif (MODULE.bloqueInactif, Le Fanion)
        const bloques = [];
        for (const id of ids) { const p = S.players.find(x => x.id === id); const raison = MODULE.bloqueInactif && p ? await MODULE.bloqueInactif(p) : '';
          if (raison) { bloques.push(p.name); continue; } try { await Store.setMembre(id, false); ok++; } catch (e) { } }
        if (bloques.length) { S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); S.sel = []; S.confirmBulk = false; S.selMode = false; render();
          return toast(`${ok} passé${ok > 1 ? 's' : ''} dans la réserve. Ne peuvent pas passer dans la réserve, car invités à une partie pas encore jouée : ${bloques.join(', ')}.`); }
        S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); S.sel = []; S.confirmBulk = false; S.selMode = false;
        toast(ok === ids.length ? `${ok} joueur${ok > 1 ? 's' : ''} retiré${ok > 1 ? 's' : ''}.` : `${ok} sur ${ids.length} retirés : réessaie pour les autres.`); render();
      };
      v.querySelectorAll('[data-canceldel]').forEach(b => b.onclick = () => { S.confirmDel = null; render(); });
      v.querySelectorAll('[data-delp]').forEach(b => b.onclick = async () => {
        const p = S.players.find(x => x.id === b.dataset.delp);
        const raison = MODULE.bloqueInactif && p ? await MODULE.bloqueInactif(p) : '';
        if (raison) { S.confirmDel = null; render(); return toast(`${p.name} ne peut pas passer dans la réserve : ${raison}.`); }
        try { await Store.setMembre(b.dataset.delp, false); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); S.confirmDel = null; toast(`${p ? p.name : 'Le joueur'} ${SG() ? 'passe dans la réserve des joueurs inactifs' : 'est retiré du groupe ; il reste dans la banque'}.`); render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
    },
  };

  function commonNav(v) {
    v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go, b.dataset.go === 'setup' ? { draft: null } : b.dataset.go === 'players' ? { pMode: b.dataset.pmode || 'banque' } : b.dataset.go === 'comps' ? { compLive: !!b.dataset.clive } : b.dataset.new ? { editCourse: null } : {}));
    v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => MODULE.ouvrir(b.dataset.open));
  }
  // ==== src/golf/liaisons.js ====
  // Interactions des écrans du golf
  Object.assign(bind, {
    jeux(v) {
      commonNav(v);
      const jn = v.querySelector('[data-jnew]'); if (jn) jn.onclick = () => askNewGame();
      v.querySelectorAll('[data-jedit]').forEach(b => b.onclick = () => go('jeuEdit', { editJeu: JSON.parse(JSON.stringify(S.jeux.find(j => j.id === b.dataset.jedit))) }));
      v.querySelectorAll('[data-jdel]').forEach(b => b.onclick = async () => {
        if (S.confirmDelJ !== b.dataset.jdel) { S.confirmDelJ = b.dataset.jdel; return render(); }
        const list = S.jeux.filter(j => j.id !== b.dataset.jdel);
        try { await Store.saveJeux(list); S.jeux = list; S.confirmDelJ = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
    },
    jeuEdit(v) {
      commonNav(v);
      const j = S.editJeu, sync = () => v.querySelectorAll('[data-jf]').forEach(i => { j[i.dataset.jf] = i.dataset.jf === 'name' || i.dataset.jf === 'ranks' ? i.value : i.value.replace(',', '.'); });
      v.querySelectorAll('[data-jf]').forEach(i => i.oninput = () => { sync(); const u = $('#jSum'); if (u) u.innerHTML = persoLines(j).map(r => `<li>${esc(r)}</li>`).join(''); });
      v.querySelectorAll('[data-jhcp]').forEach(b => b.onclick = () => { sync(); j.hcp = b.dataset.jhcp; render(); });
      v.querySelectorAll('[data-jmode]').forEach(b => b.onclick = () => { sync(); j.mode = b.dataset.jmode; render(); });
      $('#jSave').onclick = async () => {
        sync();
        if (!String(j.name).trim()) return toast('Donnez un nom au jeu.');
        ['low', 'high', 'team', 'birdie', 'stake', 'skin', 'pp'].forEach(k => { j[k] = Number(j[k]) || 0; });
        if (j.mode === 'equipes' ? !(j.low || j.high || j.team || j.birdie) : !(String(j.ranks).trim() || j.birdie || j.skin)) return toast('Choisissez au moins une façon de gagner des points.');
        const out = { ...j, name: String(j.name).trim(), id: j.id || 'j' + Date.now().toString(36) };
        const list = (S.jeux || []).filter(x => x.id !== out.id).concat([out]);
        try { await Store.saveJeux(list); S.jeux = list; S.editJeu = null; go('jeux'); } catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    },
    quatuors(v) {
      commonNav(v);
      const f = S.newOffre;
      const on = $('#oNew'); if (on) on.onclick = () => { const dl = new Date(Date.now() + 3 * 864e5); S.newOffre = { course: (S.courses[0] || {}).name || '', dates: [''], deadline: dl.toISOString().slice(0, 10) }; render(); };
      if (f) {
        const syncO = () => { f.place = $('#oPlace').value.trim(); f.course = $('#oCourse').value; f.deadline = $('#oDeadline').value; v.querySelectorAll('[data-od]').forEach(i => { f.dates[+i.dataset.od] = i.value; }); };
        $('#oAddDate').onclick = () => { syncO(); f.dates.push(''); render(); };
        v.querySelectorAll('[data-odx]').forEach(b => b.onclick = () => { syncO(); f.dates.splice(+b.dataset.odx, 1); if (!f.dates.length) f.dates.push(''); render(); });
        $('#oCancel').onclick = () => { S.newOffre = null; render(); };
        $('#oSend').onclick = async () => {
          syncO();
          const dates = f.dates.filter(Boolean).map(x => new Date(x).getTime()).filter(x => !isNaN(x)).sort((a, b) => a - b);
          if (!dates.length) return toast('Ajoutez au moins une date.');
          if (!f.deadline) return toast('Choisissez la date butoir.');
          const o = { id: Date.now().toString(36), course: f.course, place: f.place || '', dates, deadline: new Date(f.deadline + 'T23:59:59').getTime(), by: ls.get('pelland.me', '') || '', groupId: Store.gid, createdAt: Date.now() };
          try { await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); S.newOffre = null; markStep('offre'); render(); offreSms(o);
            Push.notify({ title: 'Nouvelles dates – ' + o.course.replace(/^Club de golf /i, ''), body: `Indiquez vos disponibilités avant le ${fmtDay(o.deadline)}.`, url: './?offre=' + o.id, tag: 'offre-' + o.id }); }
          catch (e) { toast('Enregistrement impossible : ' + e.message); }
        };
      }
      v.querySelectorAll('[data-osms]').forEach(b => b.onclick = () => offreSms(S.offres.find(o => o.id === b.dataset.osms)));
      v.querySelectorAll('[data-orem]').forEach(b => b.onclick = () => reminderSheet(S.offres.find(o => o.id === b.dataset.orem)));
      v.querySelectorAll('[data-odel]').forEach(b => b.onclick = async () => {
        if (S.confirmDelO !== b.dataset.odel) { S.confirmDelO = b.dataset.odel; return render(); }
        try { await Store.deleteOffre(b.dataset.odel); S.offres = S.offres.filter(o => o.id !== b.dataset.odel); S.confirmDelO = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
      v.querySelectorAll('[data-oauto]').forEach(b => b.onclick = () => { const [id, dt] = b.dataset.oauto.split('|'); autoQuatuorsSheet(S.offres.find(x => x.id === id), +dt); });
      v.querySelectorAll('[data-oquat]').forEach(b => b.onclick = () => {
        const key = b.dataset.oquat, x = offreDates().find(y => y.key === key), d = newDraft();
        d.offre = key; void x;
        go('setup', { draft: d });
      });
      const nq = S.newQuat;
      v.querySelectorAll('[data-qp]').forEach(sl => sl.onchange = e => { nq.players[+sl.dataset.qp] = e.target.value; render(); });
      const qs = $('#qsave'); if (qs) qs.onclick = async () => {
        if (nq.players.some(x => !x)) return toast('Choisissez les 4 joueurs.');
        const list = (S.quatuors || []).concat([{ id: 'q' + Date.now().toString(36), name: nq.name, players: nq.players.slice() }]);
        try { await Store.saveQuatuors(list); S.quatuors = list; S.newQuat = null; render(); } catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
      v.querySelectorAll('[data-qrem]').forEach(b => b.onclick = () => {
        const x = S.quatuors.find(q => q.id === b.dataset.qrem), me = L.norm(ls.get('pelland.me', '') || '');
        const ps = (S.players || []).filter(p => L.norm(p.name) !== me && x.players.some(n => L.norm(n) === L.norm(p.name)));
        const txt = `Rappel : ${x.name ? 'on joue à ' + x.name.replace(/ – groupe \d+$/, '') : x.date ? 'on joue ' + fmtDate(x.date) : 'partie à venir'}. Ton groupe : ${x.players.join(', ')}. À bientôt sur le terrain !`;
        openSheet(`<h3>Rappel au foursome</h3><p class="note">${esc(x.players.join(', '))}</p><label>Message<textarea id="qrMsg" rows="4">${esc(txt)}</textarea></label>
          ${ps.some(p => !p.phone) ? `<p class="warn" style="margin:6px 0">Pas de numéro pour ${esc(ps.filter(p => !p.phone).map(p => p.name).join(', '))}.</p>` : ''}
          <div class="row"><button class="btn small" id="qrGo" type="button" ${ps.some(p => p.phone) ? '' : 'disabled'}>Envoyer le texto (${ps.filter(p => p.phone).length})</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#qrGo').onclick = () => { const t = sh.querySelector('#qrMsg').value; closeSheet(); openSms(ps.filter(p => p.phone).map(p => p.phone), t); };
        });
      });
      v.querySelectorAll('[data-qplay]').forEach(b => b.onclick = () => { const x = S.quatuors.find(q => q.id === b.dataset.qplay); go('setup', { draft: draftFromQuatuor(x) }); });
      v.querySelectorAll('[data-qask]').forEach(b => b.onclick = () => { S.confirmDelQ = b.dataset.qask; render(); });
      v.querySelectorAll('[data-qcancel]').forEach(b => b.onclick = () => { S.confirmDelQ = null; render(); });
      v.querySelectorAll('[data-qdel]').forEach(b => b.onclick = async () => {
        const list = S.quatuors.filter(q => q.id !== b.dataset.qdel);
        try { await Store.saveQuatuors(list); S.quatuors = list; S.confirmDelQ = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
    },
    home(v) {
      commonNav(v); const lo = $('#logout'); if (lo) lo.onclick = () => Store.logout();
      // Le Fanion : la visite de Samuel (leo.js, SPORT.visiteJoueur) remplace l’ancien écran « Bienvenue dans la gang » (4 décembre 2026)
      rememberCurrent();
      const rg = $('#renameGroup'); if (rg) rg.onclick = () => openSheet(`<h3>Nom du groupe</h3>
          <label>Nom<input id="gnIn" type="text" autocapitalize="sentences" value="${esc(groupName())}"></label>
          <p class="note">Le nom paraît en haut de l’accueil et dans les textos envoyés aux joueurs.</p>
          <div class="row"><button class="btn small" id="gnSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelector('#gnSave').onclick = async () => {
          const nm = sh.querySelector('#gnIn').value.trim().replace(/\s+/g, ' ');
          if (!nm) return toast('Entrez un nom.');
          try { await Store.saveGroup({ ...curGroup(), name: nm }); S.groups = await Store.listGroups(); closeSheet(); toast('Nom du groupe modifié.'); render(); }
          catch (e) { toast('Impossible : ' + e.message); }
        };
        setTimeout(() => { const i = sh.querySelector('#gnIn'); if (i) { i.focus(); i.select(); } }, 50);
      });
    },
    join(v) {
      $('#joinBtn').onclick = () => { const code = $('#code').value.trim().toUpperCase(); if (code) openGame(code); };
      $('#code').onkeydown = e => { if (e.key === 'Enter') $('#joinBtn').click(); };
    },
    live(v) { bind.history(v); },
    history(v) {
      commonNav(v);
      v.querySelectorAll('[data-askdelgame]').forEach(b => b.onclick = () => { S.confirmDelGame = b.dataset.askdelgame; render(); });
      v.querySelectorAll('[data-canceldelgame]').forEach(b => b.onclick = () => { S.confirmDelGame = null; render(); });
      v.querySelectorAll('[data-delgame]').forEach(b => b.onclick = async () => {
        try { await removeGame(b.dataset.delgame, S.historyList.find(x => x.id === b.dataset.delgame)); S.historyList = S.historyList.filter(x => x.id !== b.dataset.delgame); S.confirmDelGame = null; render(); }
        catch (e) { toast('Effacement impossible : ' + e.message); }
      });
    },
    setup(v) {
      commonNav(v);
      const d = S.draft;
      const refresh = () => {
        $('#pv').innerHTML = previewHtml(d);
        const m = manqueTout(d);
        $('#missingNote').textContent = m.length ? 'Il manque ' + m.join(', ') + '.' : '';
        $('#create').disabled = m.length > 0;
      };
      if ($('#course')) $('#course').onchange = e => { d.courseId = e.target.value; render(); };
      v.querySelectorAll('[data-sgroups]').forEach(b => b.onclick = async () => {
        const [oid, dt] = d.offre.split('|'), o = (S.offres || []).find(x => x.id === oid); if (!o) return;
        await autoQuatuorsSheet(o, +dt, g => {
          d.players.forEach((p, i) => { p.name = g[i] || ''; p.custom = false; });
          const me = L.norm(ls.get('pelland.me', '') || ''), r = g.findIndex(n => L.norm(n) === me); if (r >= 0) d.responsable = r;
          render(); toast('Groupe choisi : entrez les index.');
        });
        if (b.dataset.sgroups === 'hasard') { const h = document.querySelector('#sheet [data-gmode="hasard"]'); if (h) h.click(); }
      });
      v.querySelectorAll('[data-np-vue]').forEach(b => b.onclick = () => { d.vueNon = b.dataset.npVue === 'non'; render(); });
      v.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { d.src = b.dataset.src; if (d.src === 'libre') d.offre = null; render(); });
      const op = $('#offPick'); if (op) op.onchange = e => { d.offre = e.target.value || null;
        if (d.offre) { const x = offreDates().find(y => y.key === d.offre), ok = (x ? x.names : []).map(L.norm); d.players.forEach(p => { if (p.name && !ok.includes(L.norm(p.name))) { p.name = ''; p.custom = false; } }); }
        render(); };
      const qp = $('#quatPick'); if (qp) qp.onchange = e => { const x = S.quatuors.find(q => q.id === e.target.value); if (!x) return;
        const nd = draftFromQuatuor(x); nd.courseId = d.courseId; nd.mode = d.mode; nd.stake = d.stake; nd.leadChangeValue = d.leadChangeValue; nd.perPoint = d.perPoint; nd.par3Value = d.par3Value; S.draft = nd; render(); };
      d.players.forEach((p, i) => {
        const ps = $('#ps' + i);
        if (ps) ps.onchange = e => {
          const v = e.target.value;
          if (v === '__other') { p.custom = true; p.name = ''; }
          else { p.custom = false; p.name = v; const fj = (S.players || []).find(x => x.name === v), h = fj ? hcpJoueur(fj) : ''; if (h) p.index = h.replace('.', ','); }   // l'index vient du profil du joueur
          render();
          if (v === '__other') setTimeout(() => $('#pn' + i) && $('#pn' + i).focus(), 50);
        };
        if (!$('#pn' + i)) { if ($('#pi' + i)) $('#pi' + i).oninput = e => { p.index = e.target.value; refresh(); }; return; }
        $('#pn' + i).oninput = e => { p.name = e.target.value; d.players.forEach((_, j) => { const dl = $('#playerList' + j); if (dl && j !== i) dl.innerHTML = listOptions(d, j); }); refresh(); };
        $('#pn' + i).onchange = e => {
          const n = L.norm(e.target.value);
          const fj = n ? (S.players || []).find(x => L.norm(x.name) === n) : null, h = fj ? hcpJoueur(fj) : ''; if (h) { p.index = h.replace('.', ','); if ($('#pi' + i)) $('#pi' + i).value = p.index; refresh(); }
          if (n && d.players.some((q, j) => j !== i && L.norm(q.name || '') === n)) {
            toast(`${e.target.value.trim()} est déjà choisi.`); p.name = ''; e.target.value = ''; refresh();
            d.players.forEach((_, j) => { const dl = $('#playerList' + j); if (dl) dl.innerHTML = listOptions(d, j); });
          }
        };
        if ($('#pi' + i)) $('#pi' + i).oninput = e => { p.index = e.target.value; refresh(); };
      });
      const rs = $('#respSel'); if (rs) { if (!filledIdx(d).includes(d.responsable)) d.responsable = +rs.value; rs.onchange = () => { d.responsable = +rs.value; if (d.groupes) d.groupes[d.gi || 0].responsable = d.responsable; refresh(); }; }
      // Foursomes : en modifier un autre (le foursome ouvert est gardé), en ajouter un
      v.querySelectorAll('[data-fs-actif]').forEach(b => b.onclick = () => { garderFoursome(d); d.gi = +b.dataset.fsActif; const g = d.groupes[d.gi]; d.players = g.players; d.responsable = g.responsable || 0; render(); });
      // Bouton Foursomes : Samuel propose le nombre de foursomes, on accepte ou on change
      // Puis on choisit comment les former (demande de Francois, 3 décembre 2026) : manuel, aléatoire ou intelligent
      // (intelligent : selon les parties jouées depuis le 1er janvier, pour que tout le monde joue avec tout le monde)
      if (v.querySelector('[data-np-fs]')) v.querySelector('[data-np-fs]').onclick = async () => {
        const nb = joueursPlaces(d).length, prop = foursomesProposes(nb), mini = Math.max(1, Math.ceil(nb / 4)), maxi = Math.max(1, Math.floor(nb / 2));
        let jeux = S.historyList || []; try { jeux = await Store.listGames(); } catch (e) { }
        const pc = pairAnnee(jeux), nJeux = jeux.filter(g => (g.createdAt || 0) >= new Date(new Date().getFullYear(), 0, 1).getTime()).length;
        let mode = '';
        const tailles = k => { const b = Math.floor(nb / k), p = nb % k; return Array.from({ length: k }, (_, i) => b + (i < p ? 1 : 0)).join(' + '); };
        const MODES = [['manuel', 'Manuel', 'Je place chaque joueur'], ['hasard', 'Aléatoire', 'Tirage au hasard'], ['intelligent', 'Intelligent', 'Tout le monde joue avec tout le monde']];
        const dessin = k => `<h3>Les foursomes</h3><div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose ${prop} foursome${prop > 1 ? 's' : ''}</b> : ${nb} joueur${nb > 1 ? 's ont' : ' a'} dit oui, ${nb ? tailles(prop) + ' joueurs' : 'personne pour l’instant'}.</p></div>
          <label>Nombre de foursomes<input id="npFsNb" type="number" inputmode="numeric" min="${mini}" max="${maxi}" value="${k}"></label>
          <p class="note" id="npFsTailles">${nb ? tailles(k) + ' joueurs' : ''}</p>
          <div class="lbl">Comment les former ?</div>
          <div class="seg fs-mode">${MODES.map(([m, t, st]) => `<button type="button" data-npfs-mode="${m}" aria-pressed="${mode === m}"><b>${t}</b><small>${st}</small></button>`).join('')}</div>
          ${mode === 'intelligent' ? `<p class="note">Samuel regarde les ${nJeux} partie${nJeux > 1 ? 's' : ''} jouée${nJeux > 1 ? 's' : ''} depuis le 1<sup>er</sup> janvier et réunit le moins possible ceux qui ont déjà joué ensemble.</p>` : mode === 'manuel' ? '<p class="note">Les foursomes sont créés dans l’ordre des joueurs ; vous changez ensuite les noms dans chaque foursome.</p>' : ''}
          <div class="row"><button class="btn" type="button" data-npfs-ok ${mode ? '' : 'disabled'}>Former ${k} foursome${k > 1 ? 's' : ''}</button><button class="btn ghost small" type="button" data-npfs-annuler>Annuler</button></div>`;
        const ouvrir = k => openSheet(dessin(k), sh => {
          const inp = sh.querySelector('#npFsNb'), lu = () => Math.max(mini, Math.min(maxi, parseInt(inp.value, 10) || prop));
          inp.onchange = () => ouvrir(lu());
          sh.querySelectorAll('[data-npfs-mode]').forEach(b => b.onclick = () => { mode = b.dataset.npfsMode; ouvrir(lu()); });
          sh.querySelector('[data-npfs-ok]').onclick = () => {
            if (!mode) return; const k2 = lu(), noms = joueursPlaces(d).map(p => p.name);
            const ordre = mode === 'manuel' ? null : groupesDeparts(noms, k2, mode === 'hasard' ? null : pc).groups.flat();
            regrouper(d, 4, k2, ordre); closeSheet(); render();
          };
          sh.querySelector('[data-npfs-annuler]').onclick = closeSheet;
        });
        ouvrir(prop);
      };
      v.querySelectorAll('[data-fs-taille]').forEach(b => b.onclick = () => { regrouper(d, +b.dataset.fsTaille); render(); });
      v.querySelectorAll('[data-fs-ajout]').forEach(b => b.onclick = () => { garderFoursome(d); const t = (d.players[0] || {}).tee || 'II'; d.groupes.push({ players: [0, 1, 2, 3].map(() => ({ name: '', index: '', tee: t })), responsable: 0 }); d.gi = d.groupes.length - 1; d.players = d.groupes[d.gi].players; d.responsable = 0; render(); });
      v.querySelectorAll('[data-tmode]').forEach(b => b.onclick = () => {
        d.teamMode = b.dataset.tmode;
        if (d.teamMode === 'manual' && !d.teams) d.teams = [[0, 1], [2, 3]];
        render();
      });
      const pt = $('#partner'); if (pt) pt.onchange = () => { const j = +pt.value; d.teams = [[0, j], [1, 2, 3].filter(i => i !== j)]; refresh(); };
      v.querySelectorAll('[data-game]').forEach(b => b.onclick = () => { const was = d.format; d.format = b.dataset.game; if (hcpRegle(d.format) !== 'choix') d.mode = 'bas'; const jj = jeuOf(d.format); if (jj && jj.pp) d.perPoint = String(jj.pp);
        // Vegas : les points montent vite, on propose 0,25 $ le point (sauf si un montant a déjà été choisi)
        if (d.format === 'vegas' && was !== 'vegas' && (d.perPoint === '1' || !d.perPoint)) d.perPoint = '0.25'; else if (was === 'vegas' && d.format !== 'vegas' && d.perPoint === '0.25') d.perPoint = '1';
        if (d.format === 'match' && was !== 'match' && (d.perPoint === '1' || !d.perPoint)) d.perPoint = '10'; else if (was === 'match' && d.format !== 'match' && d.perPoint === '10') d.perPoint = '1';
        render(); });
      // Tertres : les joueurs choisissent (en répondant Oui) ou l'organisateur choisit pour eux
      v.querySelectorAll('[data-np-tmode]').forEach(b => b.onclick = () => { d.tertreMode = b.dataset.npTmode; render(); });
      v.querySelectorAll('[data-np-tee]').forEach(b => b.onclick = () => { d.teeTous = b.dataset.npTee; garderFoursome(d); (d.groupes ? d.groupes.flatMap(g => g.players) : d.players).forEach(p => { p.tee = d.teeTous; }); render(); });
      // Un tertre par joueur
      // Index d'un joueur sans index dans son compte (carte Tertre et index)
      v.querySelectorAll('[data-np-pidx]').forEach(inp => { const [k, i] = inp.dataset.npPidx.split('|').map(Number), pl = () => k < 0 || k === (d.gi || 0) ? d.players : d.groupes[k].players;
        inp.oninput = () => { const p = pl()[i]; if (p) { p.index = inp.value; inp.classList.toggle('vide', !inp.value.trim()); refresh(); } }; });
      v.querySelectorAll('[data-np-ptee]').forEach(s => s.onchange = () => { const [k, i] = s.dataset.npPtee.split('|').map(Number), pl = k < 0 || k === (d.gi || 0) ? d.players : d.groupes[k].players; if (pl[i]) { pl[i].tee = s.value; (d.teesManuels = d.teesManuels || {})[L.norm(pl[i].name)] = s.value; } render(); });
      v.querySelectorAll('[data-np-teesans]').forEach(b => b.onclick = () => { d.teeSans = b.dataset.npTeesans; render(); });
      v.querySelectorAll('[data-sansjeu]').forEach(b => b.onclick = () => { d.sansJeu = b.dataset.sansjeu === '1'; d.mode = d.sansJeu ? 'full' : 'bas'; /* Pas de jeu : le net avec le handicap complet de chacun */ render(); });
      v.querySelectorAll('[data-holes]').forEach(b => b.onclick = () => { d.holes = b.dataset.holes; render(); });
      v.querySelectorAll('[data-count]').forEach(b => b.onclick = () => {
        const n = +b.dataset.count; if (n === (d.count || 4)) return;
        d.count = n;
        if (n === 3) d.players = d.players.slice(0, 3); else while (d.players.length < 4) d.players.push({ name: '', index: '', tee: d.players[0].tee });
        if (d.responsable >= n) d.responsable = 0; render();
      });
      v.querySelectorAll('[data-extra-on]').forEach(c => c.onchange = () => { d['x' + c.dataset.extraOn] = c.checked; });
      v.querySelectorAll('[data-extra-val]').forEach(i => { i.oninput = e => { d['x' + i.dataset.extraVal + 'V'] = e.target.value; }; i.onblur = e => { e.target.value = fmtIn(e.target.value); }; });
      ['stake', 'lcv', 'ppt', 'p3v'].forEach(id => { const el = $('#' + id), key = { stake: 'stake', lcv: 'leadChangeValue', ppt: 'perPoint', p3v: 'par3Value' }[id]; if (!el) return;
        el.oninput = e => { d[key] = e.target.value; };
        el.onblur = e => { e.target.value = fmtIn(e.target.value); d[key] = e.target.value; };
        el.onfocus = e => { e.target.select(); }; });
      v.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { d.mode = b.dataset.mode; v.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); refresh(); });
      // Une partie par foursome (partie préparée depuis Organiser : tous les foursomes de la date), sinon une seule
      // ancienId : la carte existe déjà (Modifier la carte) ; on la met à jour en gardant ses scores
      const creerUne = async (dd, ancienId) => {
        if (dd.sansJeu) dd.mode = 'full'; const pv = draftPreview(dd);
        syncCount(dd); const fmtG = gamesFor(dd.count).includes(dd.format) ? dd.format : gamesFor(dd.count)[0], rIdx = filledIdx(dd).indexOf(dd.responsable);
        // Pas de jeu : le pointage seulement (un jeu maison chacun pour soi, sans points ni argent)
        const jeu = dd.sansJeu ? { id: 'sansjeu', name: 'Pas de jeu', mode: 'solo', ranks: '', birdie: 0, skin: 0 } : jeuOf(fmtG), neuf = dd.sansJeu || !teamGame(fmtG, dd.count);
        if (dd.sansJeu) { dd.mode = 'full'; dd.stake = ''; dd.perPoint = '0'; dd.leadChangeValue = ''; dd.xsnake = dd.xjunk = dd.xbbb = false; }
        let ancien = null; if (ancienId) { try { ancien = await Store.getGame(ancienId); } catch (e) { } }
        const id = ancien ? ancien.id : await Store.newCode();
        const g = { id, createdAt: Date.now(), ownerUid: Store.uid, course: pv.c, courseId: pv.c.id, mode: dd.mode, responsable: rIdx >= 0 ? rIdx : 0,
          format: jeu ? 'perso' : fmtG, custom: jeu ? JSON.parse(JSON.stringify(jeu)) : null, players: pv.ps, teams: neuf ? null : draftTeams(dd, pv.ps), teamMode: neuf ? null : (dd.teamMode || 'auto'), stake: money(dd.stake), leadChangeValue: money(dd.leadChangeValue), perPoint: String(dd.perPoint || '').trim() === '' ? 1 : money(dd.perPoint), par3Value: String(dd.par3Value ?? '').trim() === '' ? 5 : money(dd.par3Value), currentHole: dd.holes === 'back' ? 10 : 1, firstHole: dd.holes === 'back' ? 10 : 1, lastHole: dd.holes === 'front' ? 9 : 18, scores: {}, events: {}, status: 'en cours', ...(dd.voyage ? { voyage: { id: dd.voyage.id, nom: dd.voyage.nom, jour: dd.voyage.jour } } : {}), extras: { snake: dd.xsnake ? (money(dd.xsnakeV) || 1) : 0, junk: dd.xjunk ? (money(dd.xjunkV) || 1) : 0, bbb: dd.xbbb ? (money(dd.xbbbV) || 1) : 0 } };
        if (ancien) {
          // Les scores suivent chaque joueur (par son nom), même si l'ordre change
          const pos = g.players.map(p => ancien.players.findIndex(x => L.norm(x.name) === L.norm(p.name)));
          Object.keys(ancien.scores || {}).forEach(h => { const row = ancien.scores[h] || [], r = pos.map(o => o >= 0 && row[o] != null ? row[o] : null); if (r.some(x => x != null)) g.scores[h] = r; });
          Object.assign(g, { createdAt: ancien.createdAt || g.createdAt, ownerUid: ancien.ownerUid, events: ancien.events || {}, status: ancien.status || g.status,
            currentHole: ancien.currentHole >= g.firstHole && ancien.currentHole <= g.lastHole ? ancien.currentHole : g.currentHole });
          await Store.saveGame(g); return g;
        }
        await Store.saveGame(g); markStep('partie');
        // Responsable choisi = un autre joueur que moi : la partie lui est confiée (il la prend en l'ouvrant)
        const mi = myIdx(g); if (Store.uid && g.responsable !== mi) { g.ownerUid = ''; await Store.saveGame(g); }
        const inGame = new Set(g.players.map(p => L.norm(p.name)));
        Push.notify({ title: 'La partie commence', body: `${g.course.name} : suivez-la en direct, trou par trou.`, url: './?partie=' + id, tag: 'partie-' + id, playerIds: (S.players || []).filter(p => inGame.has(L.norm(p.name))).map(p => p.id) });
        return g;
      };
      // Préparation sur pause (gardée sur l'invitation, pour reprendre plus tard) ou effacée (demande de Francois, 3 décembre 2026)
      const brouillon = async val => { const [oid, dt] = String(d.offre).split('|'), o = (S.offres || []).find(x => x.id === oid); if (!o) return;
        const b = { ...(o.brouillons || {}) }; if (val) b[dt] = val; else delete b[dt];
        await Store.saveOffre({ id: o.id, groupId: o.groupId, brouillons: b }, true); o.brouillons = b; };
      const pz = v.querySelector('[data-np-pause]'); if (pz) pz.onclick = async () => {
        garderFoursome(d);
        try { await brouillon(JSON.parse(JSON.stringify(d))); S.draft = null; S.confirmEffPrep = false; go('quatuors'); toast('Préparation sur pause. Touche « Reprendre » pour continuer.'); }
        catch (e) { toast('Impossible : ' + e.message); } };
      const ef = v.querySelector('[data-np-effacer]'); if (ef) ef.onclick = async () => { if (!canOrganize()) return toast('Seul l’organisateur peut effacer.');
        if (!S.confirmEffPrep) { S.confirmEffPrep = true; render(); return; }
        try { await brouillon(null); } catch (e) { }
        S.draft = null; S.confirmEffPrep = false; go('quatuors'); toast('Préparation effacée.'); };
      $('#create').onclick = async () => {
        const lots = lotsFoursomes(d);
        for (const { k, dd } of lots) { const m = missingList(dd); if (m.length) { const t = 'Il manque ' + m.slice(0, 2).join(' et ') + (d.groupes ? ` (${nomGroupe(d).toLowerCase()} ${k + 1})` : '') + '.'; toast(t); setReply(t); Voice.say(t); return; } }
        const act = lots.find(x => x.k === (d.gi || 0)) || lots[0]; syncCount(act.dd);
        const fmtA = gamesFor(act.dd.count).includes(act.dd.format) ? act.dd.format : gamesFor(act.dd.count)[0];
        if (!d.sansJeu && teamGame(fmtA, act.dd.count) && !d.teamMode) { toast('Choisissez la formation des équipes (étape Équipes).'); return; }
        const tous = lots.flatMap(x => filledIdx(x.dd).map(i => L.norm(x.dd.players[i].name)));
        if (new Set(tous).size < tous.length) return toast('Le même joueur est choisi deux fois.');
        ls.set('pelland.lastPlayers', lots.flatMap(x => filledIdx(x.dd).map(i => x.dd.players[i])));
        const b = $('#create'); b.disabled = true;
        const faites = [];
        const anciens = d.cartes || [];
        try { for (const [i, { dd }] of lots.entries()) faites.push(await creerUne(dd, anciens[i])); }
        catch (e) { b.disabled = false; return toast('Création impossible : ' + e.message + (faites.length ? ` (${faites.length} partie${faites.length > 1 ? 's' : ''} déjà créée${faites.length > 1 ? 's' : ''})` : '')); }
        // La préparation est terminée : on garde les cartes et ce qui a été choisi, pour pouvoir modifier la carte plus tard
        if (d.offre) { try { const [oid, dt] = String(d.offre).split('|'), o = (S.offres || []).find(x => x.id === oid);
          if (o) { garderFoursome(d); const b = { ...(o.brouillons || {}) }; delete b[dt];
            const prep = JSON.parse(JSON.stringify(d)); delete prep.cartes;
            const cartes = { ...(o.cartes || {}), [dt]: { ids: faites.map(g => g.id), prep, at: Date.now() } };
            await Store.saveOffre({ id: o.id, groupId: o.groupId, brouillons: b, cartes }, true); o.brouillons = b; o.cartes = cartes; } } catch (e) { } }
        const modif = !!d.cartes;
        S.draft = null; S.confirmEffPrep = false;
        const mienne = faites.find(g => myIdx(g) >= 0) || faites[0];
        openGame(mienne.id);
        toast(modif ? (faites.length > 1 ? 'Cartes modifiées.' : 'Carte modifiée.') : faites.length > 1 ? `${faites.length} parties créées, une par ${nomGroupe(d).toLowerCase()}.` : mienne.ownerUid ? 'Partie créée.' : `Partie créée : ${mienne.players[mienne.responsable].name} est le responsable.`);
      };
    },
    game(v) {
      if (!S.game) return;
      // Désigné responsable par l'ancien responsable : on prend la partie à son compte dès l'ouverture
      // Je suis responsable mais l'étoile est sur un autre joueur (parties créées avant la correction) : on la remet sur moi
      if (S.game.ownerUid === Store.uid && !S.claiming) { const mi = myIdx(S.game); if (mi >= 0 && mi !== S.game.responsable) { S.claiming = true; const ng = JSON.parse(JSON.stringify(S.game)); ng.responsable = mi; S.game = ng; Store.saveGame(ng).catch(() => { }).finally(() => { S.claiming = false; }); setTimeout(render, 0); } }
      if (S.game.ownerUid !== Store.uid && isOwner() && Store.uid && !S.claiming) { S.claiming = true; const ng = JSON.parse(JSON.stringify(S.game)); ng.ownerUid = Store.uid; S.game = ng; Store.saveGame(ng).catch(() => { }).finally(() => { S.claiming = false; }); }
      v.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
        const [h0, h1] = L.holeRange(S.game), h = Math.min(h1, Math.max(h0, (S.game.currentHole || 1) + +b.dataset.nav));
        if (isOwner()) commit([{ type: 'goto', hole: h }], false); else { S.game.currentHole = h; render(); }
      });
      v.querySelectorAll('[data-cell]').forEach(b => b.onclick = () => { const [h] = b.dataset.cell.split(':').map(Number); allScoresSheet(h); });
      v.querySelectorAll('[data-allscores]').forEach(b => b.onclick = () => allScoresSheet(+b.dataset.allscores));
      const ac = v.querySelector('[data-askclaim]'); if (ac) ac.onclick = () => { S.confirmClaim = S.game.id; render(); };
      const cc = v.querySelector('[data-cancelclaim]'); if (cc) cc.onclick = () => { S.confirmClaim = null; render(); };
      const cl = v.querySelector('[data-claim]'); if (cl) cl.onclick = async () => {
        const ng = JSON.parse(JSON.stringify(S.game)); ng.ownerUid = Store.uid; const mi = myIdx(ng); if (mi >= 0) ng.responsable = mi;
        try { await Store.saveGame(ng); S.game = ng; S.confirmClaim = null; toast('Vous êtes maintenant le responsable de cette partie.'); render(); }
        catch (e) { toast('Impossible pour l’instant. (' + e.message + ')'); }
      };
      v.querySelectorAll('[data-editmoney]').forEach(em => em.onclick = ev => {
        if (ev && ev.target.closest && ev.target.closest('[data-info]')) return;
        const g = S.game, f = L.formatOf(g), c = g.custom || {};
        const inp = (id, label, val, ph) => `<label style="flex:1">${label}<span class="money-in"><input id="${id}" type="text" inputmode="decimal" placeholder="${ph}" value="${esc(val == null || val === '' ? '' : fmtIn(val))}"><i>$</i></span></label>`;
        const ppLabel = f === 'pelland' ? 'Par point net' : (f === 'perso' ? 'Par point' : ({ neuf: 'Par point', bestball: 'Par trou gagné', match: 'Pour la partie', nassau: 'Par pari', vegas: 'Par point', wolf: 'Par point', sixes: 'Par tranche gagnée', skins: 'Par skin' })[f] || 'Par point');
        const fields = f === 'pelland'
          ? `<div class="row" style="flex-wrap:nowrap">${inp('emStake', 'La game commence à', g.stake, '0')}${inp('emLcv', 'À chaque revirement', g.leadChangeValue, '0')}</div><div class="row" style="flex-wrap:nowrap">${inp('emPp', ppLabel, g.perPoint, '1')}${inp('emP3', 'Chaque normale 3', g.par3Value == null ? 5 : g.par3Value, '5')}</div>`
          : `<div class="row" style="flex-wrap:nowrap">${inp('emPp', ppLabel, g.perPoint, '1')}${f === 'perso' && c.mode === 'equipes' ? inp('emCs', 'Mise à l’équipe qui mène', c.stake, '0') : '<span style="flex:1"></span>'}</div>`;
        openSheet(`<h3>Modifier les montants</h3>${fields}<p class="note">Tous les montants sont par joueur. Les gains sont recalculés pour toute la partie, y compris les trous déjà joués.</p>
          <div class="row"><button class="btn small" id="emSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#emSave').onclick = async () => {
            const val = (id, def) => { const el = sh.querySelector('#' + id); if (!el) return undefined; return String(el.value).trim() === '' ? def : money(el.value); };
            const ng = JSON.parse(JSON.stringify(S.game));
            if (f === 'pelland') { ng.stake = val('emStake', 0); ng.leadChangeValue = val('emLcv', 0); ng.par3Value = val('emP3', 5); }
            ng.perPoint = val('emPp', 1);
            if (sh.querySelector('#emCs')) { ng.custom = { ...(ng.custom || {}), stake: val('emCs', 0) }; }
            try { await Store.saveGame(ng); S.game = ng; closeSheet(); toast('Montants modifiés.'); render(); } catch (e) { toast('Impossible : ' + e.message); }
          };
        });
      });
      const ho = v.querySelector('[data-handoff]'); if (ho) ho.onclick = () => {
        const g = S.game, cur = g.responsable;
        openSheet(`<h3>Changer de responsable</h3><p class="note">Le responsable entre les scores, termine ou efface la partie. Choisissez qui prend la relève :</p>
          <div class="list">${g.players.map((p, i) => i === cur ? '' : `<button class="item" data-newresp="${i}" type="button"><b>${esc(p.name)}</b><span>Il ouvre la partie sur son téléphone et continue là où vous êtes.</span></button>`).join('')}</div>
          <div class="row"><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelectorAll('[data-newresp]').forEach(b => b.onclick = async () => {
            const i = +b.dataset.newresp, ng = JSON.parse(JSON.stringify(S.game)); ng.responsable = i; ng.ownerUid = '';
            try { await Store.saveGame(ng); S.game = ng; closeSheet(); toast(`${ng.players[i].name} est maintenant responsable de la partie.`); render(); }
            catch (e) { toast('Impossible : ' + e.message); }
          });
        });
      };
      const inv = v.querySelector('[data-invite]'); if (inv) inv.onclick = () => invitePlayers(S.game);
      const fin = v.querySelector('[data-finish]'); if (fin) fin.onclick = async () => {
        const ng = JSON.parse(JSON.stringify(S.game)); ng.status = 'terminée'; ng.finishedAt = Date.now();
        try {
          await Store.saveGame(ng); S.game = ng; toast('Partie terminée : elle est dans Parties jouées.'); ls.set('pelland.lastGame', null);
          Push.notify({ title: 'Résultats de la partie', body: `${ng.course.name} : voyez les points et qui doit quoi.`, url: './?partie=' + ng.id, tag: 'partie-' + ng.id });
          go('home');
        } catch (e) { toast('Impossible de terminer : ' + e.message); }
      };
      const prs = v.querySelector('[data-partager-resume]'); if (prs) prs.onclick = () => partagerResume(S.game);
      const rv = v.querySelector('[data-revanche]'); if (rv) rv.onclick = () => { go('setup', { draft: revancheDraft(S.game) }); toast('La revanche : mêmes joueurs, même jeu. Vérifiez, puis créez la carte.'); };
      const reo = v.querySelector('[data-reopen]'); if (reo) reo.onclick = async () => { const ng = JSON.parse(JSON.stringify(S.game)); ng.status = 'en cours'; delete ng.finishedAt; S.game = ng; render(); await Store.saveGame(ng); };
      const ask = v.querySelector('[data-askdelthis]'); if (ask) ask.onclick = () => { S.confirmDelGame = S.game.id; render(); };
      const can = v.querySelector('[data-canceldelgame]'); if (can) can.onclick = () => { S.confirmDelGame = null; render(); };
      const del = v.querySelector('[data-delthis]'); if (del) del.onclick = async () => {
        const id = S.game.id;
        try { if (S.unwatch) { S.unwatch(); S.unwatch = null; } await removeGame(id); S.confirmDelGame = null; go('home'); } catch (e) { toast('Effacement impossible : ' + e.message); }
      };
      const hh = S.game.currentHole || 1;
      v.querySelectorAll('[data-press-team]').forEach(b => b.onclick = () => commit([{ type: 'press', hole: hh, team: +b.dataset.pressTeam, player: null }]));
      v.querySelectorAll('[data-unpress]').forEach(b => b.onclick = () => commit([{ type: 'unpress', hole: hh }]));
      v.querySelectorAll('[data-reroll-team]').forEach(b => b.onclick = () => commit([{ type: 'reroll', hole: hh, on: b.dataset.rerollTeam === '1' }]));
      v.querySelectorAll('[data-detail]').forEach(r => r.onclick = () => holeDetail(+r.dataset.detail));
      const sm = v.querySelector('[data-sms]'); if (sm) sm.onclick = () => textPlayers(S.game);
      const cs = v.querySelector('[data-confirmsms]'); if (cs) cs.onclick = () => confirmText(S.game);
      v.querySelectorAll('[data-pres]').forEach(b => b.onclick = async () => {
        const g = S.game, mi = myIndex(g); if (mi < 0) return;
        const k = presKey(g.players[mi].name), ok = b.dataset.pres === '1';
        S.presence = { ...(S.presence || {}), [k]: { ok, at: Date.now() } }; render();
        try { await Store.setPresence(g.id, k, ok); toast(b.dataset.pres === '1' ? 'Présence confirmée.' : 'Absence notée.'); }
        catch (e) { S.presenceBlocked = true; render(); }
      });
      v.querySelectorAll('[data-hole]').forEach(b => b.onclick = () => { const h = +b.dataset.hole; if (isOwner() && isAlt(S.game)) commit([{ type: 'goto', hole: h }], false); else if (isOwner()) holeSheet(h); else { S.game.currentHole = h; render(); } });
    },
  });
  // ==== src/golf/actions-partie.js ====

  // Invitation : lien direct vers la partie, envoyé avec le menu Partager de l'iPhone
  function inviteLink(g) { return location.origin + location.pathname + '?partie=' + encodeURIComponent(g.id); } // sans « cadre »
  async function invitePlayers(g) {
    const url = inviteLink(g);
    const others = g.players.filter((p, i) => i !== g.responsable).map(p => p.name.split(' ')[0]).join(', ');
    const text = `Salut ${others} ! Suis la partie en direct (${g.course.name.replace(/^Club de golf /i, '')}) : `;
    if (navigator.share) {
      try { await navigator.share({ title: APP, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    openSheet(`<h3>Inviter les joueurs</h3>
      <p class="note">Envoyez ce lien aux autres joueurs. Il ouvre directement la partie sur leur iPhone.</p>
      <input id="invUrl" type="text" readonly value="${esc(url)}">
      <div class="row"><button class="btn small" id="invCopy" type="button">Copier le lien</button>
      <a class="btn ghost small" style="display:grid;place-items:center;text-decoration:none" href="sms:&body=${encodeURIComponent(text + url)}">Texto</a>
      <button class="btn ghost small" data-close type="button">Fermer</button></div>
      <p class="note">Code de la partie : <b class="num" style="font-size:20px;letter-spacing:.15em">${esc(g.id)}</b></p>`, sh => {
      sh.querySelector('#invCopy').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (e) { const i = sh.querySelector('#invUrl'); i.select(); toast('Lien sélectionné : copiez-le.'); } };
      sh.querySelector('[data-close]').onclick = closeSheet;
    });
  }
  async function removeGame(id, g) {
    // une partie créée par un autre membre (ou avant la connexion par téléphone) : on en devient responsable, puis on l'efface
    if (g && g.ownerUid !== Store.uid) { const ng = JSON.parse(JSON.stringify(g)); ng.ownerUid = Store.uid; await Store.saveGame(ng); }
    await Store.deleteGame(id);
    if (ls.get('pelland.lastGame', null) === id) { ls.set('pelland.lastGame', null); ls.set('pelland.lastGameInfo', null); }
  }
  function openGame(id) {
    if (S.unwatch) S.unwatch();
    S.undo = [];
    S.view = 'game'; S.game = null; S.presence = {}; render();
    if (S.unwatchPres) S.unwatchPres();
    S.unwatchPres = Store.watchPresence(id, p => { S.presenceBlocked = p === null; S.presence = p || {}; if (S.view === 'game' && S.game) render(); });
    let first = true;
    S.unwatch = Store.watchGame(id, g => {
      const keepHole = S.game && !isOwner() ? S.game.currentHole : null;
      S.game = g; if (keepHole && !first) { /* les joueurs suivent le trou du responsable */ }
      first = false; ls.set('pelland.lastGame', id); ls.set('pelland.lastGameInfo', { id, createdAt: g.createdAt, course: g.course.name, players: g.players.map(p => p.name), hole: g.currentHole || 1 }); render();
    });
    setTimeout(() => { if (S.view === 'game' && !S.game) { $('#view').innerHTML = `<section class="card"><h2>Partie ${esc(id)} introuvable</h2><p class="note">Vérifiez le code avec le responsable.</p></section>`; } }, 6000);
  }

  // Applique des actions (responsable seulement) et enregistre.
  async function commit(actions, speak = true) {
    if (!isOwner()) return;
    const undo = actions.find(a => a.type === 'undo');
    let next, say;
    if (undo) {
      if (!S.undo.length) { say = 'Rien à annuler.'; setReply(say); speak && Voice.say(say); return; }
      next = S.undo.pop(); say = 'Dernière action annulée.';
    } else {
      S.undo.push(JSON.parse(JSON.stringify(S.game))); if (S.undo.length > 40) S.undo.shift();
      const r = L.apply(S.game, actions); next = r.game; say = r.say;
    }
    S.game = next;
    // message court : affiché en haut de la carte du trou, sur le dernier trou enregistré (pas en bulle par-dessus)
    const sc = actions.find(a => a.type === 'scores' || a.type === 'skin');
    if (sc && !undo && isAlt(next)) {
      const r = L.altHoles(next)[sc.hole];
      say = r ? `Trou ${sc.hole} · ${r.desc}` : `Trou ${sc.hole} enregistré`;
    } else if (sc && !undo) {
      const hh = sc.hole, parts = [];
      const nt = L.holeNetText(next, hh); if (nt) parts.push(`Trou ${hh} · ${nt}`); else parts.push(`Trou ${hh} enregistré`);
      if (L.cabaneTeam(next, hh) != null) parts.push('Cabane !');
      const p3 = L.describePar3(next, hh); if (p3) parts.push(p3.replace(/\.$/, ''));
      parts.push(L.totalText(next).replace(/\.$/, ''));
      say = parts.join(' · ');
    }
    const pr = isAlt(next) ? null : L.nextPrompt(next);
    S.pending = pr;
    if (sc && !undo) S.lastSaved = { gid: next.id, hole: sc.hole, text: say };
    render();
    if (!(sc && !undo)) setReply(say);
    if (speak) Voice.say(say);
    try { await Store.saveGame(next); } catch (e) { toast('Non enregistré : ' + e.message); }
  }

  // Traite une phrase (voix ou texte)
  function levenshtein(a, b) {
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  function handleSetup(text) {
    const d = S.draft || (S.draft = newDraft());
    const c = S.courses.find(x => x.id === d.courseId) || S.courses[0];
    setHeard('« ' + text + ' »');
    // terrain : « on joue au Pinegrove », « terrain Pinegrove »
    const nt = L.norm(text);
    const GENERIC = /^(club|golf|country|de|du|des|la|le|les|et|centre|parcours|terrain)$/;
    const words = nt.split(' ');
    const compact = nt.replace(/ /g, '');
    const hit = x => L.norm(x.name).split(' ').filter(w => w.length > 3 && !GENERIC.test(w))
      .some(w => nt.includes(w) || (w.length >= 6 && compact.includes(w)) || words.some(v => v.length >= 5 && L.norm(v) !== '' && levenshtein(v, w) <= 1));
    const course = S.courses.find(hit);
    let extra = '';
    if (course) { if (course.id !== d.courseId) d.courseId = course.id; extra = `Terrain : ${course.name}. `; }
    else if (/\b(terrain|on joue (au|a)|golf)\b/.test(nt)) {
      const r0 = `Je ne trouve pas ce terrain. Terrains disponibles : ${S.courses.map(x => x.name).join(', ')}. Pour un nouveau terrain, demandez-le à l'équipe du Fanion : « Demander un terrain », dans Créer une partie.`;
      setReply(r0); Voice.say(r0); return;
    }
    let rest = text;
    if (course) {
      const cw = L.norm(course.name).split(' ').filter(w => w.length > 3 && !GENERIC.test(w));
      cw.forEach(w => { rest = rest.replace(new RegExp(w.split('').join('[\\s-]*'), 'ig'), ' '); });
      rest = rest.split(/\s+/).filter(tok => { const n = L.norm(tok); return !n || !cw.some(w => n === w || (n.length >= 5 && levenshtein(n, w) <= 1)); }).join(' ')
        .replace(/\b(on joue|terrain|au club|club de golf|au golf)\b/gi, ' ');
    }
    const r = L.parseSetup(rest, d, course || c, S.players.map(p => p.name));
    if (r.create) { $('#create').onclick(); return; }
    S.draft = Object.assign(d, r.draft);
    render();
    let reply = extra + (r.understood ? r.said : (extra ? '' : 'Je n\'ai pas compris. Exemple : « François 12,4, Marc 8,1 ».'));
    if (r.understood || extra) {
      if (r.missing.length) reply += ` Il manque ${r.missing.slice(0, 2).join(' et ')}.`;
      else if (!S.draft.teamMode && /qui joue avec qui/.test(r.said)) { /* on attend la réponse */ }
      else if (!S.draft.teamMode) { const pv = draftPreview(S.draft); reply += ' ' + teamQuestion(S.draft, pv.ps); }
      else reply += ' Tout est prêt. Dites « Créer la partie ».';
    }
    setReply(reply); Voice.say(reply);
  }

  // ---------- Pointage vocal, étape 1 (demande de Francois, 5 décembre 2026) : relecture avant d'enregistrer ----------
  // Les scores dictés (ou écrits dans la barre) vont dans un brouillon du trou : Le Fanion les relit à l'écran et
  // attend « Oui » (ou Confirmer). « Daniel, c'était quatre » corrige le brouillon ; « Annule » le ferme sans rien
  // enregistrer. La saisie à la main sur la carte ne change pas. Le brouillon passe ensuite par commit(), le même
  // chemin que la saisie manuelle ; il est vidé avant l'enregistrement, donc un deuxième « Oui » n'a aucun effet.
  function brouillonTrou(actions, text) {
    const g = S.game, sc = actions.find(a => a.type === 'scores'), autres = actions.filter(a => a !== sc);
    const b0 = S.brouillon && S.brouillon.gid === g.id ? S.brouillon : null;
    // Une correction sans « trou N » vise le trou du brouillon
    const hole = b0 && !/\btrou\b/.test(L.norm(text)) ? b0.hole : sc.hole;
    const b = b0 && b0.hole === hole ? b0 : { gid: g.id, hole, scores: {}, autres: [] };
    Object.assign(b.scores, sc.scores); b.autres = [...b.autres, ...autres];
    S.brouillon = b; montrerBrouillon();
  }
  function montrerBrouillon() {
    const b = S.brouillon, g = S.game; if (!b || !g) return;
    const manque = g.players.filter((p, i) => b.scores[i] == null).map(p => p.name), par = i => L.holeInfo(g, b.hole, i).par;
    const ecart = (v, i) => { const d = v - par(i); return d === 0 ? 'normale' : d === -1 ? 'oiselet' : d === 1 ? 'bogey' : d === 2 ? 'double' : d <= -2 ? (v === 1 ? 'trou d’un coup' : 'aigle') : '+' + d; };
    openSheet(`<span class="regle-n">Confirmation</span><h3>Trou ${b.hole} · normale ${par(0)}</h3>
      <ul class="br-liste">${g.players.map((p, i) => `<li class="${b.scores[i] == null ? 'manque' : ''}"><span>${esc(p.name)}</span><b>${b.scores[i] == null ? '?' : b.scores[i]}</b><small>${b.scores[i] == null ? 'à dire' : esc(ecart(b.scores[i], i))}</small></li>`).join('')}</ul>
      ${manque.length ? `<p class="note br-manque">Il manque : ${esc(manque.join(', '))}. Dites-le, ou confirmez seulement ceux-ci.</p>` : ''}
      <p class="note">Dites « Oui » pour enregistrer. Pour corriger : « Daniel, c’était quatre ». « Annule » ferme sans rien enregistrer.</p>
      <div class="row br-boutons"><button class="btn" type="button" id="brOk">Confirmer</button><button class="btn ghost" type="button" id="brMic">🎤 Parler</button><button class="btn ghost" type="button" id="brNon">Annuler</button></div>`, sh => {
      sh.querySelector('#brOk').onclick = confirmerBrouillon;
      sh.querySelector('#brNon').onclick = annulerBrouillon;
      sh.querySelector('#brMic').onclick = () => Voice.ptt();
    });
    setHeard(`Trou ${b.hole} : à confirmer.`);
    // Samuel relit à voix haute : les scores, qui manque, puis « C'est bon ? »
    const lu = g.players.map((p, i) => b.scores[i] == null ? null : `${p.name.split(' ')[0]} ${b.scores[i]}`).filter(Boolean).join(', ');
    Voice.parler(`Trou ${b.hole}. ${lu}.${manque.length ? ` Il manque ${manque.map(n => n.split(' ')[0]).join(' et ')}.` : ''} C’est bon ?`);
  }
  async function confirmerBrouillon() {
    const b = S.brouillon; if (!b || !S.game || b.gid !== S.game.id) return;
    S.brouillon = null; closeSheet();
    await commit([{ type: 'scores', hole: b.hole, scores: b.scores }, ...b.autres]);
    Voice.parler(`Trou ${b.hole} enregistré.`);
  }
  function annulerBrouillon() { S.brouillon = null; closeSheet(); setHeard('Saisie annulée : rien n’est enregistré.'); Voice.parler('Annulé.'); }

  function handle(text) {
    if (S.view === 'setup') return handleSetup(text);
    if (!S.game) return;
    setHeard('« ' + text + ' »');
    // Un brouillon attend : « oui » l'enregistre, « annule » le ferme ; le reste le complète ou le corrige (plus bas)
    if (S.brouillon && S.brouillon.gid === S.game.id && isOwner()) {
      const n = L.norm(text);
      if (/^(oui|ouais|ouai|ok|okay|c est bon|cest bon|confirme|confirmer|parfait|exact|enregistre|enregistrer|go)\b/.test(n)) return confirmerBrouillon();
      if (/^(annule|annuler|non annule|laisse faire|oublie)\b/.test(n)) return annulerBrouillon();
    }
    // Réponse « oui » / « non » à la question en attente (press, reroll, skin)
    // Pendant une relecture, la voix complète ou corrige le brouillon : les questions (press, reroll, skin) attendent
    const pend = isOwner() && !(S.brouillon && S.brouillon.gid === S.game.id) && L.nextPrompt(S.game);
    if (pend) {
      const n = L.norm(text);
      const yes = /^(oui|ouais|ouai|yes|ok|exact|oui oui|affirmatif)\b/.test(n);
      const no = /^(non|nan|no|pas|aucun|aucune|negatif)\b/.test(n) && !/\bpas de (skin|press|reroll)\b/.test(n) || /^non\b/.test(n);
      const who = n.split(' ').map(w => L.matchPlayer(w, S.game.players.map(p => p.name))).filter(i => i >= 0);
      // « équipe 2 » ou un prénom en réponse à la question de la skin
      if (pend.type === 'skin' && !yes && !no && !/\b(qui|combien|quel|quelle|ou en)\b/.test(n)) {
        const tt = /^(?:skin\s+)?(?:pour\s+)?(?:les\s+|l\s+)?(?:equipe\s+)?(1|un|une|2|deux|rouges?|bleu(?:e|s|es)?)$/.test(n) ? L.teamFromText(/^\D*(1|un|une|2|deux)$/.test(n) ? 'equipe ' + n.split(' ').pop() : n) : null;
        const team = tt != null ? tt : (who.length === 1 && !/\d/.test(n)) ? L.getTeams(S.game).findIndex(x => x.includes(who[0])) : null;
        if (team != null) return commit([{ type: 'skin', hole: pend.hole, team, player: tt == null && who.length === 1 ? who[0] : null }]);
      }
      if (yes || no) {
        if (pend.type === 'press') return commit(yes ? (who.length ? who : [null]).map(p => ({ type: 'press', hole: pend.hole, player: p })) : [{ type: 'nopress', hole: pend.hole }]);
        if (pend.type === 'reroll') return commit([{ type: 'reroll', hole: pend.hole, on: !!yes }]);
        if (pend.type === 'skin') {
          if (no) return commit([{ type: 'skin', hole: pend.hole, team: -1 }]);
          const tt = L.teamFromText(n);
          const team = tt != null ? tt : who.length ? L.getTeams(S.game).findIndex(x => x.includes(who[0])) : null;
          if (team == null) { const q = 'Quelle équipe ? Rouges ou Bleus ?'; setReply(q); Voice.say(q); return; }
          return commit([{ type: 'skin', hole: pend.hole, team }]);
        }
      }
    }
    const r = L.parse(text, S.game, { isResponsable: isOwner() });
    if (r.kind === 'command' && isOwner() && r.actions.some(a => a.type === 'scores') && !r.actions.some(a => a.type === 'undo')) return brouillonTrou(r.actions, text);
    if (r.kind === 'command') return commit(r.actions);
    let reply;
    if (r.kind === 'question') reply = L.answer(r.q, S.game);
    else reply = isOwner() ? 'Je n\'ai pas compris. Exemple : « Trou 3, Marc 4, Luc 5 ».' : 'Je n\'ai pas compris. Exemple : « Qui a des coups au 7 ? »';
    setReply(reply); Voice.say(reply);
  }
  // ==== src/commun/feuilles.js ====
  // ---------------- Feuilles (saisie manuelle) ----------------
  function openSheet(html, bindFn) {
    const w = $('#sheetWrap'), s = $('#sheet');
    s.innerHTML = html; w.hidden = false;
    w.onclick = e => { if (e.target === w) closeSheet(); };
    bindFn(s);
  }
  function closeSheet() { $('#sheetWrap').hidden = true; }
  // Texto d'invitation quand on ajoute un joueur avec son téléphone
  function inviteText(name, phone, id) {
    const d = String(phone || '').replace(/\D/g, ''); if (d.length < 10) return;
    openSheet(`<h3>Inviter ${esc(name)}</h3><p class="note">Un texto d’invitation est prêt pour le ${esc(fmtPhone(d))}.</p>
      <div class="row"><button class="btn sms-btn" data-go-sms type="button">Envoyer le texto</button><button class="btn ghost small" data-close type="button">Plus tard</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-go-sms]').onclick = () => { closeSheet(); inviteSms(name, d, id); };
    });
  }
  function inviteSms(name, d, id) {
    const url = location.origin + location.pathname + (id ? '?joueur=' + encodeURIComponent(id) : '');
    const body = `Salut ${name.split(' ')[0]} ! ${SG() ? `${(S.players.find(p => p.id === ownerId()) || {}).name || 'Ton organisateur'} t’invite à ses parties de golf` : `Tu as été invité à te joindre au groupe « ${groupName()} »`} sur ${APP}, ${MARQUE.description}. Ouvre l’app : ${url} — ton nom est déjà choisi. La première fois, crée ton compte avec ton cellulaire (${fmtPhone(d)}) : tu reçois un code par texto, puis tu choisis un mot de passe. Sur iPhone : bouton Partager, puis « Sur l’écran d’accueil ».`;
    openSms([d], body);
  }
  // ==== src/golf/neuf-points.js ====
  // ---------------- Le 9 points (3 joueurs) ----------------
  const isAlt = g => !!g && L.formatOf(g) !== 'pelland';
  const fmtPts = x => String(Math.round(x * 10) / 10).replace('.', ',').replace('-', '−');
  const neufPP = g => g.perPoint == null || g.perPoint === '' ? 1 : money(g.perPoint);
  // Gain de chacun : différence de points avec chaque autre joueur × $ par point
  function neufGains(g) { return L.altGains(g, neufPP(g)); }
  const ptsLabel = g => ({ neuf: 'pts', skins: 'skins', bestball: 'trous', match: 'trous', nassau: 'trous', sixes: 'trous', wolf: 'pts' })[L.formatOf(g)] || 'pts';
  function persoLines(c) {
    c = c || {}; const L2 = [];
    if (c.mode === 'equipes') {
      L2.push('Équipes de deux (Rouges et Bleus).');
      if (+c.low) L2.push(`Plus bas net : ${+c.low} point${+c.low > 1 ? 's' : ''} à son équipe.`);
      if (+c.high) L2.push(`Plus haut net : ${+c.high} point${+c.high > 1 ? 's' : ''} à l’équipe adverse.`);
      if (+c.team) L2.push(`Meilleur total des deux nets : ${+c.team} point${+c.team > 1 ? 's' : ''}.`);
      if (+c.birdie) L2.push(`Chaque oiselet (brut) : ${+c.birdie} point${+c.birdie > 1 ? 's' : ''} à l’équipe.`);
      L2.push('Par trou, seule la différence entre les équipes compte. Égalité : pas de points.');
    } else {
      L2.push('Chacun pour soi.');
      if (String(c.ranks || '').trim()) L2.push(`Points par rang au net (1er, 2e, 3e…) : ${c.ranks}. Égalités partagées.`);
      if (+c.birdie) L2.push(`Chaque oiselet (brut) : ${+c.birdie} point${+c.birdie > 1 ? 's' : ''}.`);
      if (+c.skin) L2.push(`Skin (seul meilleur net) : ${+c.skin} point${+c.skin > 1 ? 's' : ''}, reporté en cas d’égalité.`);
    }
    return L2;
  }
  function ruleText(g) {
    if (L.formatOf(g) === 'perso') return persoLines(g.custom).join(' ');
    return ({ neuf: 'Le 9 points : 5 points au meilleur net, 3 au 2e, 1 au 3e ; égalités partagées.',
      bestball: 'Best Ball : le meilleur net de chaque équipe ; le trou gagné vaut 1 point.',
      match: 'Match play : un contre un, au net ; le plus bas score gagne le trou. Le match finit dès que l’avance dépasse les trous qui restent (« gagne 3 et 2 »). Un seul pari, pour la partie.',
      vegas: 'Vegas : les deux nets de l’équipe forment un nombre, le plus bas d’abord (4 et 5 = 45) ; un oiselet renverse le nombre de l’autre équipe ; l’écart donne les points.',
      nassau: 'Nassau : trois paris en Best Ball, l’aller, le retour et le total ; l’équipe qui gagne le plus de trous gagne le pari.',
      sixes: 'Sixes : les équipes changent à chaque tiers de la partie (6 trous sur 18, 3 sur 9) ; meilleur net de l’équipe, 1 point par trou ; l’équipe qui gagne le plus de trous gagne la tranche.',
      wolf: 'Wolf : le loup tourne à chaque trou. Avec un partenaire : 1 point chacun au gagnant ; seul : 2 points par adversaire ; seul à l’aveugle : 3 points.',
      skins: 'Skins : le seul meilleur net gagne le skin ; à égalité, il est reporté au trou suivant.' })[L.formatOf(g)] || '';
  }
  function gainRule(g) {
    const pp = fmt$(neufPP(g));
    if (L.formatOf(g) === 'perso') { const c = g.custom || {}; return c.mode === 'equipes' ? `Gain par joueur = écart de points × ${pp}${+c.stake ? ` + ${fmt$(+c.stake)} à l’équipe qui mène` : ''}` : `Gain = différence de points avec chaque autre joueur × ${pp}`; }
    return ({ neuf: `Gain = différence de points avec chaque autre joueur × ${pp}`, bestball: `Gain = écart de trous gagnés × ${pp} par joueur`, match: `Gain = ${pp} pour le gagnant du match (match nul : rien)`, vegas: `Gain = écart de points × ${pp} par joueur`, nassau: `Gain = ${pp} par pari gagné (perdu : −${pp}), par joueur` + nassauText(g),
      sixes: `Gain = ${pp} par tranche gagnée (perdue : −${pp})`, wolf: `Gain = points × ${pp}`, skins: `Gain = skins gagnés × ${pp} payé par chaque autre joueur` })[L.formatOf(g)] || '';
  }
  // État des paris du Nassau : « L’aller : Rouges +2 · Le retour : égal »
  function nassauText(g) {
    if (!g.scores || !g.players || g.players.length !== 4) return '';
    const T = L.getTeams(g), b = L.nassauBets(g); if (!b.length) return '';
    return '. ' + b.map(x => { const v = x.pts[T[0][0]]; return `${x.name} : ${v === 0 ? 'égal' : `${L.TEAMS[v > 0 ? 0 : 1]} +${Math.abs(v)}`}${x.done ? (v ? ' (gagné)' : '') : ''}`; }).join(' · ');
  }
  // Texte court sous chaque trou de la carte
  function altShort(g, r, ini) {
    const f = L.formatOf(g);
    if (!r) return '';
    if (f === 'neuf' || (f === 'perso' && (g.custom || {}).mode !== 'equipes')) return g.players.map((p, i) => `${ini[i]} ${fmtPts(r.pts[i])}`).join(' · ');
    if (!r.pts) return 'Loup : décision ?';
    if (f === 'match') { const st = L.matchStatus(g); if (st.decidedAt && r.hole > st.decidedAt) return 'Match déjà fini'; }
    if (f === 'vegas' && r.vegas) return `${r.vegas[0]} – ${r.vegas[1]} · ` + (r.win.length ? `${r.win.map(i => ini[i]).join('+')} +${Math.abs(r.pts[r.win[0]])}` : 'Égalité');
    if (f === 'skins') return r.win.length ? `Skin ${ini[r.win[0]]}${r.units > 1 ? ' ×' + r.units : ''}` : `Report (${r.carry})`;
    const pre = f === 'wolf' && r.wolf ? `Loup ${ini[L.wolfOf(g, r.hole || 1)]}${r.wolf.partner == null ? (r.wolf.blind ? ' seul aveugle' : ' seul') : ''} · ` : '';
    return pre + (r.win.length ? `${r.win.map(i => ini[i]).join('+')} gagne${r.win.length > 1 ? 'nt' : ''}` : 'Égalité');
  }
  function smsSummaryNeuf(g) {
    const t = L.altTotals(g), gn = neufGains(g), done = g.status === 'terminée', f = L.formatOf(g);
    const played = Object.keys(g.scores || {}).filter(x => (g.scores[x] || []).some(v => v != null)).map(Number), last = played.length ? Math.max(...played) : 0;
    const date = new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const rank = g.players.map((p, i) => i).sort((a, b) => gn[b] - gn[a]);
    return [`${groupName()} – ${gameName(g)} – ${g.course.name.replace(/^Club de golf /i, '')}, ${date}`, done ? 'Résultat final :' : last ? `Après ${last} trou${last > 1 ? 's' : ''} :` : 'La partie commence.',
      ...(last ? rank.map((i, r) => `${r + 1}. ${g.players[i].name} : ${fmtPts(t[i])} ${ptsLabel(g)} (${gn[i] >= 0 ? '+' : '−'}${fmt$(Math.abs(gn[i]))})`) : g.players.map(p => p.name)), inviteLink(g)].join('\n');
  }
  // Bandeau « Score enregistré » : toujours en haut de la carte, pour le dernier trou terminé (tous les scores entrés)
  function lastDoneHole(g) {
    let last = 0; const [a, b] = [g.firstHole || 1, g.lastHole || 18];
    for (let x = a; x <= b; x++) if (g.players.every((p, pi) => L.getScore(g, x, pi) != null)) last = x;
    return last;
  }
  function savedBand(g) {
    if (g.status === 'terminée') return '';
    const ls0 = S.lastSaved && S.lastSaved.gid === g.id ? S.lastSaved : null;
    const h = ls0 && g.players.every((p, pi) => L.getScore(g, ls0.hole, pi) != null) ? ls0.hole : lastDoneHole(g);
    if (!h) return '';
    let t = ls0 && ls0.hole === h && L.formatOf(g) !== 'match' ? ls0.text : '';
    if (!t) {
      if (isAlt(g)) { const r = L.altHoles(g)[h]; t = r ? `Trou ${h} · ${r.desc}` : ''; if (L.formatOf(g) === 'match') { const st = L.matchStatus(g); t += ' · ' + (st.winner >= 0 ? g.players[st.winner].name.split(' ')[0] + ' ' : '') + st.text; } }
      else { const nt = L.holeNetText(g, h); t = [nt ? `Trou ${h} · ${nt}` : '', L.totalText(g).replace(/\.$/, '')].filter(Boolean).join(' · '); }
    }
    t = t.replace(new RegExp('^Trou ' + h + ' · '), '');
    return `<button type="button" class="saved-band" data-detail="${h}"><span class="sb-ok" aria-hidden="true">✓</span><span><b>Score enregistré · trou ${h}</b>${t ? `<small>${esc(t)}</small>` : ''}</span><span class="sb-go" aria-hidden="true">›</span></button>`;
  }
  function holeDetailNeuf(g, h) {
    const ih = L.holeInfo(g, h, 0), r = L.altHoles(g)[h], f = L.formatOf(g);
    const rows = g.players.map((p, i) => { const s = L.getScore(g, h, i), k = L.strokesOnHole(p.strokes, ih.si);
      return `<tr><td>${esc(p.name)}</td><td>${s == null ? '—' : s}</td><td>${k > 0 ? BALL.repeat(k) : '—'}</td><td><b>${s == null ? '—' : s - k}</b></td><td><b>${r && r.pts ? (r.pts[i] > 0 && f !== 'neuf' ? '+' : '') + fmtPts(r.pts[i]) : '—'}</b></td></tr>`; }).join('');
    openSheet(`<h3>Trou ${h}</h3><p class="note" style="margin-top:-8px">Normale ${ih.par} · Handicap ${ih.si} · ${esc(gameName(g))}</p>
      <table class="detail-t"><thead><tr><th>Joueur</th><th>Brut</th><th>Coups</th><th>Net</th><th>Points</th></tr></thead><tbody>${rows}</tbody></table>
      ${r ? `<p class="detail-desc">${esc(r.desc)}</p>` : ''}<p class="note">${esc(ruleText(g))}</p>
      <div class="sheet-actions"><button class="btn" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  function vGameNeuf(g) {
    const h = g.currentHole || 1, hi = L.holeInfo(g, h, 0), owner = isOwner();
    const f = L.formatOf(g), fname = gameName(g), AH = L.altHoles(g);
    const tots = g.players.map((p, i) => L.totals(g, i)), pts = L.altTotals(g), gn = neufGains(g), ini = L.initials(g.players);
    const sansJeu = g.custom && g.custom.id === 'sansjeu';
    const wolfNow = f === 'wolf' ? L.wolfOf(g, h) : -1;
    const sixT = f === 'sixes' ? L.sixesTeams(h, g) : (f === 'bestball' || f === 'match' || f === 'nassau' || f === 'vegas') ? L.getTeams(g) : null;
    const dots = k => k > 0 ? BALL.repeat(k) : '';
    const ph = g.players.map((p, pi) => { const k = L.strokesOnHole(p.strokes, hi.si);
      return `<${owner ? `button type="button" data-allscores="${h}"` : 'div'} class="hp"><div class="nm">${esc(p.name)}${g.responsable === pi ? ' ★' : ''}${pi === wolfNow ? ' <span class="wolf-tag">Loup</span>' : ''}</div><div class="hp-idx">Index ${String(p.index).replace('.', ',')}${sixT && g.players.length > 2 ? ` · <span class="pair">${sixT[0].includes(pi) ? 'Équipe A' : 'Équipe B'}</span>` : ''}</div><div class="dots">${k ? dots(k) : ''}</div><div class="hp-strk">${strokeHoles(g, p)}</div><div class="hp-tot">${tots[pi].played ? `<span>Brut <b>${tots[pi].gross}</b> · Net <b>${tots[pi].net}</b></span><span class="hp-n">${tots[pi].played} trou${tots[pi].played > 1 ? 's' : ''}</span>` : 'Aucun trou joué'}</div>${sansJeu ? '' : `<div class="hp-pts"><b>${(pts[pi] > 0 && f !== 'neuf' ? '+' : '') + fmtPts(pts[pi])}</b> ${ptsLabel(g)}</div>`}</${owner ? 'button' : 'div'}>`; });
    const rank = g.players.map((p, i) => i).sort((a, b) => gn[b] - gn[a] || pts[b] - pts[a]);
    // Pas de jeu : le classement se fait au net (puis au brut), sans points ni argent
    const rangNet = g.players.map((p, i) => i).filter(i => tots[i].played).sort((a, b) => tots[a].net - tots[b].net || tots[a].gross - tots[b].gross);
    const mst = f === 'match' ? L.matchStatus(g) : null;
    const leader = sansJeu ? `<div class="leader-box neuf"><span>Classement au net · Pas de jeu</span>${rangNet.length ? rangNet.map((i, r) => `<div class="nf-r"><b>${r + 1}. ${esc(g.players[i].name)}</b><small>Brut ${tots[i].gross} · Net ${tots[i].net}</small><em></em></div>`).join('') : '<div class="lb-detail"><span>Aucun trou joué.</span></div>'}</div>`
      : mst ? `<div class="leader-box neuf match-box"><span>Match play ${info('jeu-' + f)}</span>
        <div class="mp-status ${mst.decidedAt || mst.done ? 'fini' : ''}"><b>${mst.winner >= 0 && (mst.decidedAt || mst.done) ? esc(g.players[mst.winner].name) + ' ' : mst.winner >= 0 ? esc(g.players[mst.winner].name.split(' ')[0]) + ' : ' : ''}${esc(mst.text)}</b>
        ${(mst.decidedAt || mst.done) && mst.winner >= 0 ? `<small>Empoche ${fmt$(money(g.perPoint))}</small>` : (mst.decidedAt || mst.done) ? '<small>Personne ne paie.</small>' : `<small>Pari de la partie : ${fmt$(money(g.perPoint))}</small>`}</div>
        ${mst.decidedAt && mst.decidedAt < (g.lastHole || 18) && g.status !== 'terminée' && owner ? '<button class="btn small" data-finish type="button">Le match est fini : terminer la partie</button>' : ''}</div>`
      : `<div class="leader-box neuf"><span>Classement · ${esc(fname)} ${info('jeu-' + f)}</span>${rank.map((i, r) => `<div class="nf-r"><b>${r + 1}. ${esc(g.players[i].name)}</b><small>${(pts[i] > 0 && f !== 'neuf' ? '+' : '') + fmtPts(pts[i])} ${ptsLabel(g)}</small><em class="${gn[i] > 0 ? 'pos' : gn[i] < 0 ? 'neg' : ''}">${gn[i] > 0 ? '+' : gn[i] < 0 ? '−' : ''}${fmt$(Math.abs(gn[i]))}</em></div>`).join('')}<div class="lb-detail"><span>${esc(gainRule(g))}</span></div></div>`;
    const row = hole => { const ih = L.holeInfo(g, hole, 0), r = AH[hole] ? { ...AH[hole], hole } : null;
      const cells = g.players.map((p, pi) => { const s = L.getScore(g, hole, pi), k = L.strokesOnHole(p.strokes, ih.si), par = L.holeInfo(g, hole, pi).par;
        const cls = s == null ? '' : (s - k < par ? 'birdie' : s - k > par ? 'bogey' : '');
        return `<td class="pc"><button class="cell ${cls}" data-cell="${hole}:${pi}" ${owner ? '' : 'disabled'}><span>${s == null ? '' : s}</span>${k ? `<i class="d">${dots(k)}</i>` : ''}${s != null && k ? `<i class="nt">${s - k}</i>` : ''}</button></td>`; }).join('');
      const sub = r ? `<tr class="calc-row ${hole === h ? 'cur' : ''}" data-detail="${hole}"><td colspan="3"></td><td colspan="${g.players.length}">${esc(altShort(g, r, ini))}</td></tr>` : '';
      return `<tr class="${hole === h ? 'cur' : ''} ${sub ? 'has-sub' : ''}"><th class="h"><button class="cell" data-hole="${hole}" style="font-size:19px">${hole}</button></th><td class="m">${ih.par}</td><td class="m">${ih.si}</td>${cells}</tr>${sub}`; };
    const sumRow = (label, from, to) => { let par = 0; for (let x = from; x <= to; x++) par += L.holeInfo(g, x, 0).par;
      return `<tr class="sum"><td colspan="2">${label}</td><td>${par}</td>${g.players.map((p, pi) => { let s = 0, any = false; for (let x = from; x <= to; x++) { const v = L.getScore(g, x, pi); if (v != null) { s += v; any = true; } } return `<td>${any ? s : ''}</td>`; }).join('')}</tr>`; };
    return `${presenceHtml(g)}${avantPartie(g)}${conflitsHtml(g)}
      <section class="hole-card" aria-live="polite">
        ${savedBand(g)}
        <div class="hole-top"><div class="hole-no">${h}</div><div class="hole-meta">Normale <b>${hi.par}</b> · Handicap <b>${hi.si}</b>${vergesTrou(g, h) ? ` · <b>${vergesTrou(g, h)}</b>` : ''} · <b>${esc(fname)}</b>${f === 'wolf' ? ` · Loup : <b>${esc(g.players[wolfNow].name.split(' ')[0])}</b>` : ''}${f === 'sixes' ? ` · <b>${sixT[0].map(i => esc(g.players[i].name.split(' ')[0])).join(' + ')}</b> contre <b>${sixT[1].map(i => esc(g.players[i].name.split(' ')[0])).join(' + ')}</b>` : ''}</div>
          <div class="hole-nav"><button data-nav="-1" aria-label="Trou précédent">‹</button><button data-nav="1" aria-label="Trou suivant">›</button></div></div>
        ${carnetTrou(g, h)}
        ${respActions(g, owner, false)}
        ${owner && g.status !== 'terminée' ? `<button class="btn btn-principal saisir-score" type="button" data-allscores="${h}">Saisir le score · Trou ${h} <span aria-hidden="true">→</span></button>` : ''}
        <div class="team-blocks"><div class="team-block neuf"><div class="tb-grid two">${ph.join('')}</div></div></div>
      </section>
      ${leader}
      ${extrasHtml(g, h, owner)}
      ${handoffBtn(g, owner)}
      <div class="card-scroll"><table class="sc neuf">
        <thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th>${g.players.map((p, i) => `<th class="pc" title="${esc(p.name)}">${esc(ini[i])}</th>`).join('')}</tr></thead>
        <tbody>${scoreRows(g, row, sumRow)}
        <tr class="sum"><td colspan="3">${f === 'skins' ? 'Skins' : f === 'neuf' || f === 'wolf' || f === 'vegas' ? 'Points' : 'Trous'}</td>${pts.map(x => `<td>${(x > 0 && f !== 'neuf' ? '+' : '') + fmtPts(x)}</td>`).join('')}</tr></tbody>
      </table></div>
      <button class="btn sms-btn" data-sms type="button">Texto aux joueurs</button>
      ${g.status === 'terminée' ? avisCard('game') + viralCard('game') : ''}
      ${owner ? `<div class="row game-actions bottom-actions">${g.status === 'terminée'
        ? '<span class="note">Partie terminée.</span><button class="btn ghost small" data-reopen type="button">Rouvrir</button>'
        : '<button class="btn small" data-finish type="button">Terminer la partie</button>'}
        ${S.confirmDelGame === g.id
          ? '<button class="btn small" data-delthis type="button" style="background:var(--red)">Confirmer l\'effacement</button><button class="btn ghost small" data-canceldelgame type="button">Annuler</button>'
          : '<button class="btn ghost small" data-askdelthis type="button">Effacer la partie</button>'}</div>` : ''}
      <div class="legend"><span>★ responsable de la partie (il entre les scores)</span><span>${BALL} coup reçu · petit chiffre = net</span><span>${esc(ruleText(g))} Touchez la ligne sous un trou pour le détail.</span><span>${g.players.map((p, i) => `<b>${esc(ini[i])}</b> ${esc(p.name)}`).join(' · ')}</span></div>`;
  }
  // ==== src/golf/presences.js ====
  // ---------------- Présences ----------------
  function myIndex(g) { const me = L.norm(ls.get('pelland.me', '') || ''); return g.players.findIndex(p => L.norm(p.name) === me); }
  function presenceHtml(g) {
    const pr = S.presence || {}, started = Object.values(g.scores || {}).some(r => (r || []).some(v => v != null));
    if (started || g.status === 'terminée') return '';
    const mi = myIndex(g), mine = mi >= 0 ? pr[presKey(g.players[mi].name)] : null;
    const order = isAlt(g) ? g.players.map((_, i) => i) : [...L.getTeams(g)[1], ...L.getTeams(g)[0]];
    const n = order.filter(i => (pr[presKey(g.players[i].name)] || {}).ok === true).length;
    return `<section class="card presence"><h2>Présences <small>${n}/${g.players.length} confirmés</small></h2>
      <div class="pres-list">${order.map(i => { const x = pr[presKey(g.players[i].name)];
        const st = !x ? ['?', 'En attente', 'wait'] : x.ok ? ['✓', 'Présent', 'yes'] : ['✗', 'Absent', 'no'];
        return `<div class="pres ${st[2]}"><b>${st[0]}</b><span class="${isAlt(g) ? '' : 'tc' + teamOf(g, i)}">${esc(g.players[i].name)}</span><small>${st[1]}</small></div>`; }).join('')}</div>
      ${mi >= 0 ? `<div class="row pres-btns"><button class="btn ${mine && mine.ok ? '' : 'ghost'}" data-pres="1" type="button">Je serai là ✓</button><button class="btn ghost ${mine && mine.ok === false ? 'on-no' : ''}" data-pres="0" type="button">Je ne pourrai pas</button></div>` : ''}
      ${isOwner() ? `<button class="btn sms-btn" data-confirmsms type="button" style="margin-top:10px">Texto aux joueurs pour confirmer</button>` : ''}
      ${S.presenceBlocked ? '<div class="warn">Les présences ne peuvent pas être enregistrées : vérifiez votre connexion, puis réessayez.</div>' : ''}</section>`;
  }
  // À la création d'une partie : texto aux joueurs pour confirmer leur présence
  function confirmText(g) {
    const { nums, missing } = playerNumbers(g); if (!nums.length) return;
    const T = isAlt(g) ? null : L.getTeams(g);
    const date = new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const body = [`Tu es inscrit à une partie (${gameName(g)}) – ${g.course.name.replace(/^Club de golf /i, '')}, ${date}.`,
      ...(T ? [`Bleus : ${T[1].map(i => g.players[i].name).join(', ')}`, `Rouges : ${T[0].map(i => g.players[i].name).join(', ')}`] : [`Le 9 points : ${g.players.map(p => p.name).join(', ')}`]),
      !T ? '' : g.stake ? `La game commence à ${fmt$(money(g.stake))}.` : '',
      `Confirme ta présence : ouvre ${inviteLink(g)} et touche « Je serai là ».`].filter(Boolean).join('\n');
    if (missing.length) toast(`Pas de numéro pour ${missing.join(', ')}.`);
    openSms(nums, body);
  }
  function playerNumbers(g) {
    const me = L.norm(ls.get('pelland.me', '') || ''), nums = [], missing = [];
    g.players.forEach(p => { if (L.norm(p.name) === me) return;
      const lib = (S.players || []).find(x => L.norm(x.name) === L.norm(p.name));
      if (lib && lib.phone) nums.push(lib.phone); else missing.push(p.name); });
    return { nums, missing };
  }
  // Textos : par le service Fanion (Twilio, via fanion.ai) quand il est en place ; sinon, Messages s'ouvre sur le téléphone
  // =====================================================================
  // Compétitions (inspiré des tournois de Golf Genius) :
  //   membre-membre en match play, Stableford ou coups ; membre-invité ; Texas scramble ; scramble à 4 ;
  //   Coupe Ryder (deux camps, sessions de matchs) ; tableau à élimination (têtes de série, consolation) ;
  //   plusieurs rondes (cumul) ; équipes équilibrées A-B-C-D ou tirage ;
  //   classement plein écran (télé du chalet) ; cartes de pointage et affiches de voiturette à imprimer.
  // comps/<id> = { groupId, format, jeu?, name, date, courseId, course, tee, allowance, flights, teams:[{id, dep?, p:[{name,index}]}],
  //   rounds?:[{date, courseId, course, tee}], ryder?:{sides, sessions}, tableau?:{entrants, seeding, consolation, manual},
  //   scores:{ <équipe | équipe@ronde | match>: { <trou>: [scores] } } }
  // =====================================================================
  // ==== src/golf/competitions.js ====
  const CLASSES_LETTRES = ['A', 'B', 'C', 'D'];
  const toParTxt = x => x === 0 ? 'Par' : (x > 0 ? '+' : '−') + Math.abs(x);
  const parseIdx = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? null : n; };
  const uid6 = () => Math.random().toString(36).slice(2, 8);
  const prenom = n => esc(String(n || '?').split(' ')[0]);
  const dateLong = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  // Moteur de pointage réellement utilisé : le membre-invité suit le jeu choisi, le scramble à 4 suit le Texas scramble
  const eff = c => c.format === 'invite' ? (c.jeu || 'match') : c.format === 'scramble' ? 'texas' : (c.format || 'match');
  const isStroke = c => ['coups', 'stableford', 'texas'].includes(eff(c)) && !['ryder', 'tableau'].includes(c.format);
  const nRounds = c => isStroke(c) ? 1 + (c.rounds || []).length : 1;
  const roundOf = (c, r) => !r ? { date: c.date, course: c.course, tee: c.tee } : (c.rounds || [])[r - 1] || { date: c.date, course: c.course, tee: c.tee };
  const skey = (t, r) => r ? t.id + '@' + r : t.id;
  function compTee(c, r) { const R = roundOf(c, r); return (R.course.tees || []).find(t => t.name === R.tee) || (R.course.tees || [])[0]; }
  const chOf = (idx, course, tee) => { const i = parseIdx(idx); return i == null || !tee ? 0 : L.courseHandicap(i, tee, L.teePar(course, tee)); };
  // Handicap de jeu de chaque joueur : handicap de parcours × allocation (85 % en meilleure balle, selon le système mondial)
  function compPlayers(c, t, r) {
    const R = roundOf(c, r), tee = compTee(c, r);
    return t.p.map(p => { const ch = chOf(p.index, R.course, tee); return { ...p, ch, ph: Math.round(ch * (c.allowance || 85) / 100) }; });
  }
  // Texas scramble : handicap d'équipe selon le système mondial (4 joueurs : 25-20-15-10 % ; 3 : 30-20-10 % ; 2 : 35-15 %)
  const TX_W = { 2: [0.35, 0.15], 3: [0.30, 0.20, 0.10], 4: [0.25, 0.20, 0.15, 0.10] };
  function texasHcp(c, t, r) {
    const R = roundOf(c, r), tee = compTee(c, r);
    const chs = t.p.map(p => chOf(p.index, R.course, tee)).sort((a, b) => a - b);
    const w = TX_W[chs.length] || TX_W[4];
    return Math.round(chs.reduce((a, ch, k) => a + ch * (w[k] || 0), 0));
  }
  // Résultat d'une équipe pour une ronde : meilleure balle nette à chaque trou (ou score unique en scramble)
  function compTeamResult(c, t, r = 0) {
    const R = roundOf(c, r), tee = compTee(c, r), sc = (c.scores || {})[skey(t, r)] || {};
    if (eff(c) === 'texas') {
      const th = texasHcp(c, t, r), drives = t.p.map(() => 0);
      let toPar = 0, thru = 0, gross = 0, net = 0; const holes = [];
      for (let h = 1; h <= 18; h++) {
        const par = L.holePar(R.course, tee, h), si = R.course.holes[h - 1].si, s = sc[h] || [];
        const g = s[0] == null || s[0] === '' ? null : Number(s[0]), dv = s[1] == null ? null : Number(s[1]);
        const best = g == null ? null : g - L.strokesOnHole(th, si);
        if (dv != null && drives[dv] != null && g != null) drives[dv]++;
        holes.push({ h, par, si, best, s, g, dv });
        if (best != null) { thru++; toPar += best - par; gross += g; net += best; }
      }
      return { t, ps: t.p.map(p => ({ ...p, ph: 0 })), toPar, thru, net, gross, pts: 0, holes, ph: th, drives };
    }
    const ps = compPlayers(c, t, r);
    let toPar = 0, thru = 0, net = 0, pts = 0; const holes = [];
    for (let h = 1; h <= 18; h++) {
      const par = L.holePar(R.course, tee, h), si = R.course.holes[h - 1].si, s = sc[h] || [];
      const nets = ps.map((p, i) => s[i] == null || s[i] === '' ? null : Number(s[i]) - L.strokesOnHole(p.ph, si)).filter(x => x != null);
      const best = nets.length ? Math.min(...nets) : null;
      // Stableford : 2 points pour la normale nette, 1 de plus par coup sous la normale, 1 de moins par coup au-dessus (minimum 0)
      const sp = best == null ? null : Math.max(0, 2 + par - best);
      holes.push({ h, par, si, best, s, sp });
      if (best != null) { thru++; toPar += best - par; net += best; pts += sp; }
    }
    return { t, ps, toPar, thru, net, pts, holes, ph: ps.reduce((a, p) => a + p.ph, 0) };
  }
  // Cumul de toutes les rondes (une seule ronde : le résultat de cette ronde)
  function compTeamTotal(c, t) {
    const n = nRounds(c), rs = Array.from({ length: n }, (_, r) => compTeamResult(c, t, r));
    if (n === 1) return { ...rs[0], rounds: rs };
    const sum = k => rs.reduce((a, x) => a + (x[k] || 0), 0);
    return { t, ps: rs[0].ps, ph: rs[0].ph, drives: eff(c) === 'texas' ? t.p.map((_, i) => rs.reduce((a, x) => a + (x.drives[i] || 0), 0)) : null,
      toPar: sum('toPar'), thru: sum('thru'), net: sum('net'), gross: sum('gross'), pts: sum('pts'), holes: rs[0].holes, rounds: rs };
  }
  // Classes : les équipes sont classées par handicap d'équipe, puis réparties également ; classement par ronde ou cumulé
  function compFlights(c, r) {
    const res = (c.teams || []).map(t => r == null ? compTeamTotal(c, t) : compTeamResult(c, t, r)).sort((a, b) => a.ph - b.ph);
    const n = Math.max(1, Math.min(c.flights || 1, res.length || 1)), out = [];
    let k = 0; for (let f = 0; f < n; f++) { const size = Math.floor(res.length / n) + (f < res.length % n ? 1 : 0); out.push({ name: n > 1 ? 'Classe ' + CLASSES_LETTRES[f] : 'Classement', teams: res.slice(k, k + size) }); k += size; }
    out.forEach(fl => {
      const key = x => eff(c) === 'stableford' ? -x.pts : x.toPar;
      fl.teams.sort((a, b) => (a.thru ? 0 : 1) - (b.thru ? 0 : 1) || key(a) - key(b) || b.thru - a.thru);
      let pos = 0; fl.teams.forEach((x, i) => { if (i === 0 || key(x) !== key(fl.teams[i - 1]) || !x.thru) pos = i + 1; x.pos = x.thru ? pos : null; x.tie = x.thru && fl.teams.filter(y => y.thru && key(y) === key(x)).length > 1; });
    });
    return out;
  }
  const teamLabel = t => t.p.map(p => esc(p.name || '?')).join(' · ');
  // Match play générique : côtés A et B, allocation selon le type ; les coups se donnent à partir du plus bas handicap du match
  //   quatre (quatre balles) : 90 % chacun, meilleure balle nette ; alterne : 50 % de la somme par côté ; simple : 100 %
  function playMatch(course, tee, A, B, sc, type) {
    const par = L.teePar(course, tee), ch = p => chOf(p.index, course, tee);
    let ha, hb;
    if (type === 'alterne') { ha = [Math.round(A.reduce((s, p) => s + ch(p), 0) * 0.5)]; hb = [Math.round(B.reduce((s, p) => s + ch(p), 0) * 0.5)]; }
    else { const k = type === 'quatre' ? 0.9 : 1; ha = A.map(p => Math.round(ch(p) * k)); hb = B.map(p => Math.round(ch(p) * k)); }
    const base = Math.min(...ha, ...hb); ha = ha.map(x => x - base); hb = hb.map(x => x - base);
    const na = ha.length;
    const best = (hs, s, off, si) => { const n = hs.map((x, i) => s[off + i] == null || s[off + i] === '' ? null : Number(s[off + i]) - L.strokesOnHole(x, si)).filter(x => x != null); return n.length === hs.length || type === 'quatre' && n.length ? Math.min(...n) : null; };
    let d = 0, played = 0, last = 0, fini = false; const holes = [];
    for (let h = 1; h <= 18; h++) {
      const si = course.holes[h - 1].si, s = (sc || {})[h] || [], x = best(ha, s, 0, si), y = best(hb, s, na, si);
      holes.push({ h, si, par: L.holePar(course, tee, h), s, x, y });
      if (fini || x == null || y == null) continue;
      played++; last = h; if (x < y) d++; else if (y < x) d--;
      holes[h - 1].d = d;
      if (Math.abs(d) > 18 - h) fini = true;   // match décidé
    }
    const left = 18 - last, done = played > 0 && (Math.abs(d) > left || last === 18);
    const txt = !played ? 'À jouer' : d === 0 ? (done ? 'Match nul' : `Égal après ${last}`) : done && left > 0 ? `${Math.abs(d)} et ${left}` : done ? `${Math.abs(d)} UP` : `${Math.abs(d)} UP après ${last}`;
    return { d, played, last, done, txt, holes, ha, hb, pts: done ? (d > 0 ? [1, 0] : d < 0 ? [0, 1] : [0.5, 0.5]) : [0, 0] };
  }
  // Membre-membre en match play : chaque équipe affronte toutes celles de sa classe (meilleure balle nette)
  function compMatch(c, A, B) {
    const pa = compPlayers(c, A), pb = compPlayers(c, B), base = Math.min(...pa.concat(pb).map(p => p.ph));
    const sa = (c.scores || {})[A.id] || {}, sb = (c.scores || {})[B.id] || {};
    const best = (ps, s, si) => { const n = ps.map((p, i) => s[i] == null || s[i] === '' ? null : Number(s[i]) - L.strokesOnHole(p.ph - base, si)).filter(x => x != null); return n.length ? Math.min(...n) : null; };
    let d = 0, played = 0, last = 0;
    for (let h = 1; h <= 18; h++) {
      const si = c.course.holes[h - 1].si, x = best(pa, sa[h] || [], si), y = best(pb, sb[h] || [], si);
      if (x == null || y == null) continue;
      played++; last = h; if (x < y) d++; else if (y < x) d--;
      if (Math.abs(d) > 18 - h) break;
    }
    const left = 18 - last, done = played > 0 && (Math.abs(d) > left || (last === 18 && played === 18));
    const lead = d > 0 ? A : d < 0 ? B : null;
    const txt = !played ? 'À jouer' : d === 0 ? (done ? 'Match nul' : `Égal après ${last}`) : done && left > 0 ? `${Math.abs(d)} et ${left}` : done ? `${Math.abs(d)} UP` : `${Math.abs(d)} UP après ${last}`;
    return { A, B, d, played, last, done, lead, txt, pts: done ? (d > 0 ? [1, 0] : d < 0 ? [0, 1] : [0.5, 0.5]) : [0, 0] };
  }
  function compStandings(c, fl) {
    const T = fl.teams.map(r => ({ r, pts: 0, w: 0, h: 0, l: 0, diff: 0 })), M = [];
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const m = compMatch(c, T[i].r.t, T[j].r.t); M.push(m);
      T[i].pts += m.pts[0]; T[j].pts += m.pts[1];
      if (m.done) { if (m.d > 0) { T[i].w++; T[j].l++; } else if (m.d < 0) { T[j].w++; T[i].l++; } else { T[i].h++; T[j].h++; } }
      T[i].diff += m.d; T[j].diff -= m.d;
    }
    T.sort((a, b) => b.pts - a.pts || b.diff - a.diff);
    T.forEach((x, k) => { x.pos = k && x.pts === T[k - 1].pts && x.diff === T[k - 1].diff ? T[k - 1].pos : k + 1; });
    return { T, M };
  }
  const fmtPt = x => String(x).replace('.5', ',5');
  const drivesTxt = (c, r) => { const min = (c.minDrives || 0) * (r.rounds ? r.rounds.length : 1); return r.t.p.map((p, i) => `${prenom(p.name)} ${r.drives[i]}${min && r.drives[i] < min ? '⚠' : ''}`).join(' · '); };
  const sumHtml = (c, r) => `<span>${r.thru ? `Après ${r.thru} trou${r.thru > 1 ? 's' : ''}` : 'Aucun score'}</span><b class="${eff(c) !== 'stableford' && r.toPar < 0 ? 'under' : ''}">${!r.thru ? '' : eff(c) === 'stableford' ? r.pts + ' pts' : toParTxt(r.toPar)}</b>`;
  // ==== src/golf/ryder.js ====
  // ---------- Coupe Ryder : deux camps, sessions de matchs ----------
  const RY_TYPES = { quatre: 'Quatre balles (meilleure balle, 2 contre 2)', alterne: 'Coups alternés (une balle, 2 contre 2)', simple: 'Simples (1 contre 1)' };
  const RY_COURT = { quatre: 'Quatre balles', alterne: 'Coups alternés', simple: 'Simples' };
  const ryPlayer = (c, id) => { for (const s of c.ryder.sides) { const p = s.p.find(x => x.id === id); if (p) return p; } return { name: '?', index: '' }; };
  function ryMatch(c, m, type) {
    const A = m.a.map(id => ryPlayer(c, id)), B = m.b.map(id => ryPlayer(c, id));
    return { m, A, B, ...playMatch(c.course, compTee(c), A, B, (c.scores || {})[m.id], type) };
  }
  function ryTotals(c) {
    const tot = [0, 0], all = []; let n = 0;
    (c.ryder.sessions || []).forEach(s => s.matches.forEach(m => { const r = ryMatch(c, m, s.type); all.push({ s, r }); n++; tot[0] += r.pts[0]; tot[1] += r.pts[1]; }));
    return { tot, all, n, gagner: n / 2 + 0.5 };
  }
  // Paires par défaut d'une session : joueurs dans l'ordre (1-2 contre 1-2, 3-4 contre 3-4…), ou un contre un
  function ryAutoMatches(c, type) {
    const [A, B] = c.ryder.sides.map(s => s.p.map(p => p.id)), k = type === 'simple' ? 1 : 2, n = Math.floor(Math.min(A.length, B.length) / k);
    return Array.from({ length: n }, (_, i) => ({ id: uid6(), a: A.slice(i * k, i * k + k), b: B.slice(i * k, i * k + k) }));
  }
  // ==== src/golf/tableau.js ====
  // ---------- Tableau à élimination ----------
  // Ordre des têtes de série dans un tableau de taille 2^k (1 contre 16, 8 contre 9, …)
  function seedOrder(n) { let o = [1]; while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(x => [x, m - x]); } return o; }
  const ROUND_NAMES = n => n === 2 ? 'Finale' : n === 4 ? 'Demi-finales' : n === 8 ? 'Quarts de finale' : n === 16 ? 'Huitièmes de finale' : `Ronde de ${n}`;
  function tbSeeds(c) {
    const T = c.tableau, E = T.entrants.filter(e => e.name);
    if (T.seeding === 'index') return [...E].sort((a, b) => (parseIdx(a.index) ?? 99) - (parseIdx(b.index) ?? 99));
    if (T.seeding === 'tirage') { const ord = T.order || []; return [...E].sort((a, b) => (ord.indexOf(a.id) + 1 || 999) - (ord.indexOf(b.id) + 1 || 999)); }
    return E;
  }
  // Résultat d'un match du tableau : pointage trou par trou (match play net, 100 %) ou gagnant indiqué à la main
  function tbResult(c, key, a, b) {
    const man = ((c.tableau.manual || {})[key]) || null;
    const r = playMatch(c.course, compTee(c), [a], [b], (c.scores || {})[key], 'simple');
    if (man && man.w) return { ...r, winner: man.w === 'a' ? a : b, loser: man.w === 'a' ? b : a, txt: man.txt || 'Gagné', manual: true };
    if (r.done && r.d !== 0) return { ...r, winner: r.d > 0 ? a : b, loser: r.d > 0 ? b : a };
    return { ...r, winner: null, egal: r.done && r.d === 0 };
  }
  // Tableau à partir des places de la première ronde : joueur, null (exempté) ou PEND (pas encore connu)
  const PEND = { pend: true };
  function tbBuildSlots(c, slots, prefix) {
    const rounds = [];
    for (let n = slots.length, r = 0; n >= 2; n /= 2, r++) {
      const ms = [];
      for (let i = 0; i < slots.length; i += 2) {
        const key = `${prefix}${r}-${i / 2}`, a = slots[i], b = slots[i + 1];
        const res = a === PEND || b === PEND ? { pend: true, winner: null } : !a || !b ? { bye: true, winner: a || b || null } : tbResult(c, key, a, b);
        ms.push({ key, a: a === PEND ? null : a, b: b === PEND ? null : b, pendA: a === PEND, pendB: b === PEND, res });
      }
      rounds.push({ name: ROUND_NAMES(n), ms });
      slots = ms.map(m => m.res.bye ? m.res.winner : m.res.winner || PEND);
    }
    return { rounds, champion: rounds.length ? rounds[rounds.length - 1].ms[0].res.winner || null : null };
  }
  function tbBrackets(c) {
    const seeds = tbSeeds(c), size = Math.max(2, 2 ** Math.ceil(Math.log2(Math.max(2, seeds.length))));
    const main = tbBuildSlots(c, seedOrder(size).map(k => seeds[k - 1] || null), 'T');
    let conso = null;
    // Consolation : les perdants de la première ronde, chacun à la place de son match (un match d'exempté laisse une place vide)
    if (c.tableau.consolation && main.rounds[0].ms.length >= 2) {
      const sl = main.rounds[0].ms.filter(m => !m.res.bye).map(m => m.res.loser || PEND);
      if (sl.length >= 2) { while (sl.length & (sl.length - 1)) sl.push(null); conso = tbBuildSlots(c, sl, 'C'); }
    }
    return { seeds, main, conso };
  }
  const tbName = (c, p, pend) => { if (pend) return '<i class="tb-tbd">à déterminer</i>'; if (!p) return '<i class="tb-tbd">—</i>'; const s = tbSeeds(c).indexOf(p) + 1; return `${s ? `<small class="tb-seed">${s}</small>` : ''}${esc(p.name)}`; };
  // ==== src/golf/banque-competitions.js ====
  // ---------- Banque de compétitions : les formats, leurs règles et les compétitions du groupe ----------

  // Formats de compétition (comme la banque de jeux) ; ready = on peut la créer dans l'app ;
  // duree : 1 partie ou une période, selon le format (demande de Francois, 4 décembre 2026)
  const COMP_INFO = [
    { f: 'match', ready: true, duree: 'Une période : chaque équipe affronte toutes les autres de sa classe, un match par date (quelques semaines ou la saison).', name: 'Membre-membre en match play', who: 'Équipes de 2, réparties en classes selon le handicap d’équipe',
      rules: ['Dans chaque classe, chaque équipe affronte toutes les autres (ronde).', 'Chaque match se joue en meilleure balle nette sur 18 trous : l’équipe au meilleur score net gagne le trou.', 'Allocation recommandée : 90 % du handicap de parcours ; les coups se donnent à partir du plus bas des quatre joueurs.'],
      score: ['Match gagné : 1 point ; nul : ½ ; perdu : 0.', 'Égalité de points : on départage par les trous gagnés.', 'Le classement de chaque classe se met à jour en direct.'] },
    { f: 'stableford', ready: true, duree: '1 partie (ou quelques rondes, dont les points s’additionnent).', name: 'Membre-membre Stableford', who: 'Équipes de 2, réparties en classes selon le handicap d’équipe',
      rules: ['À chaque trou, le meilleur score net de l’équipe compte (meilleure balle).', 'Points : normale nette 2, oiselet net 3, aigle net 4, boguey net 1, double boguey ou pire 0.', 'Allocation recommandée : 85 % du handicap de parcours.', 'Possible sur plusieurs rondes : les points s’additionnent.'],
      score: ['Le plus de points gagne la classe.', 'Un mauvais trou ne coûte que 0 point : idéal pour les handicaps élevés.'] },
    { f: 'coups', ready: true, duree: '1 partie (ou quelques rondes, dont les totaux s’additionnent).', name: 'Membre-membre en coups', who: 'Équipes de 2, réparties en classes selon le handicap d’équipe',
      rules: ['À chaque trou, le meilleur score net de l’équipe compte (meilleure balle).', 'On additionne les trous ; le total se lit par rapport à la normale (−5, Par, +2).', 'Allocation recommandée : 85 % du handicap de parcours.', 'Possible sur plusieurs rondes : les totaux s’additionnent.'],
      score: ['Le plus bas total net gagne la classe.'] },
    { f: 'invite', ready: true, duree: '1 partie en Stableford ou en coups ; une période en match play (un match par date).', name: 'Membre-invité', who: 'Un membre et son invité, en équipe de 2',
      rules: ['Comme le membre-membre, mais chaque équipe compte un invité de l’extérieur.', 'Au choix : match play (chaque équipe contre toutes celles de sa classe), Stableford ou en coups, meilleure balle nette.', 'Classes selon le handicap d’équipe.'],
      score: ['Match play : 1 point par match gagné, ½ par nul.', 'Stableford ou coups : le meilleur total de la classe gagne.'] },
    { f: 'texas', ready: true, duree: '1 partie.', name: 'Texas scramble', who: 'Équipes de 4 (ou de 2 ou 3), avec ou sans classes',
      rules: ['Les joueurs de l’équipe frappent tous ; on choisit la meilleure balle et tout le monde rejoue de là, jusqu’au trou.', 'Chaque joueur doit fournir un nombre minimum de coups de départ (souvent 3 à 4 balles).', 'Handicap d’équipe : 25-20-15-10 % des handicaps de parcours, du plus bas au plus haut.'],
      score: ['Un seul score par équipe et par trou ; le plus bas total net gagne.', 'L’app compte les départs de chaque joueur et signale ceux qui manquent.'] },
    { f: 'scramble', ready: true, duree: '1 partie.', name: 'Scramble à 4', who: 'Équipes de 4',
      rules: ['Les 4 joueurs frappent ; l’équipe choisit la meilleure balle et tout le monde rejoue de là, jusqu’au trou.', 'Aucun minimum de départs par joueur.', 'Handicap d’équipe : 25 %, 20 %, 15 % et 10 % des handicaps de parcours, du plus bas au plus haut.'],
      score: ['Un seul score par équipe ; le plus bas total net gagne.'] },
    { f: 'ryder', ready: true, duree: 'Une période courte : quelques sessions de matchs, souvent sur une fin de semaine.', name: 'Coupe Ryder entre amis', who: 'Deux camps (Rouges contre Bleus)',
      rules: ['Plusieurs sessions de matchs : quatre balles (meilleure balle à 2 contre 2), coups alternés (une balle à 2 contre 2) et simples.', 'Chaque match se joue en match play net : 90 % du handicap en quatre balles, 50 % de la somme des deux joueurs en coups alternés, 100 % en simple, à partir du plus bas handicap du match.'],
      score: ['Match gagné : 1 point pour son camp ; nul : ½.', 'Le premier camp à dépasser la moitié des points gagne la coupe.'] },
    { f: 'tableau', ready: true, duree: 'Une période : une ronde à la fois (par exemple une par semaine), jusqu’à la finale.', name: 'Tableau à élimination', who: 'Joueurs en match play, un contre un',
      rules: ['Têtes de série selon l’index (le plus bas est no 1), par tirage au sort ou dans l’ordre entré ; les meilleures têtes de série sont exemptées s’il manque des joueurs.', 'Chaque match se joue en match play net, 100 % de l’écart des handicaps.', 'Le gagnant passe à la ronde suivante ; un tableau de consolation est possible pour les perdants de la première ronde.'],
      score: ['Le pointage trou par trou décide le match ; l’organisateur peut aussi indiquer le gagnant (trous supplémentaires, forfait).'] },
  ];
  const fmtName = f => (COMP_INFO.find(x => x.f === (f || 'match')) || {}).name || '';
  const compSub = c => c.format === 'ryder' ? `${c.ryder.sides[0].name} contre ${c.ryder.sides[1].name}` : c.format === 'tableau' ? `${c.tableau.entrants.filter(e => e.name).length} joueurs` : `${(c.teams || []).length} équipes${nRounds(c) > 1 ? ` · ${nRounds(c)} rondes` : ''}`;
  const compItem = c => `<button class="item" data-comp="${esc(c.id)}"><b>${esc(c.name)}</b><span>${esc(dateLong(c.date))} · ${esc(fmtName(c.format))} · ${esc(c.course.name)} · ${esc(compSub(c))}</span></button>`;

  // Compétitions en cours : même présentation que Parties en cours (onglet Compétitions de « En cours »)
  function compsEnCours() {
    if (S.compList == null) return '<p class="note">Chargement…</p>';
      // En cours : aujourd'hui et à venir (et la veille, pour finir d'entrer les scores) ; une compétition sur plusieurs rondes reste jusqu'à sa dernière
      const from = new Date(Date.now() - 864e5).toISOString().slice(0, 10), today = new Date().toISOString().slice(0, 10);
      const fin = c => [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
      const l = S.compList.filter(c => fin(c) >= from || c.format === 'tableau' && !(tbBrackets(c).main.champion)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      // Même présentation que Parties en cours (demande de Francois, 3 décembre 2026) : « date · terrain », puis l'état et le détail
      if (!l.length) return '<section class="card"><h2>Aucune compétition en cours</h2><p class="note">Les compétitions apparaissent ici dès leur création, jusqu’au lendemain de leur dernière ronde.</p></section>';
      const jourC = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '';
      return `<div class="list">${l.map(c => `<div class="item hist"><button class="hist-open" data-comp="${esc(c.id)}" type="button"><b>${esc(jourC(c.date))} · ${esc(((c.course || {}).name || '').replace(/^Club de golf /i, ''))}</b>
        <span><span class="hist-st">${c.date === today ? 'Aujourd’hui' : (c.date || '') > today ? 'À venir' : 'En cours'}</span> ${esc(c.name)} · ${esc(fmtName(c.format))} · ${esc(compSub(c))}</span></button></div>`).join('')}</div>`;
  }
  // Organiser > Compétitions (demande de Francois, 4 décembre 2026) : comme Organiser des parties. On invite ses joueurs
  // à une compétition (organiser.js, compInvitationsHtml) ; à la date butoir, on prépare la compétition avec les inscrits.
  function vCompOrg() {
    $('#barTitle').textContent = 'Compétition';
    if (S.offres == null) return '<p class="note">Chargement…</p>';
    return compInvitationsHtml();
  }
  function vComps() {
    $('#barTitle').textContent = S.compLive ? 'Compétitions en cours' : 'Compétition';
    if (S.compList == null) { Store.listComps().then(l => { S.compList = l; if (S.view === 'comps') render(); }); return '<p class="note">Chargement…</p>'; }
    if (S.compLive) return compsEnCours();
    return `<section class="card banque-tete"><div><h2>Les compétitions</h2><p class="note">${COMP_INFO.length} formats. Les formats de compétition, leurs règles et leur système de points. Tout se compte au brut ou au net, selon le handicap de chacun.</p></div>
        ${canOrganize() ? '<button class="btn" data-fmtnew type="button" aria-label="Ajouter un format">Ajouter</button>' : ''}</section>
      <div class="jeux jeux-grille">${COMP_INFO.map(x => `<details class="card jeu"><summary><b>${esc(x.name)}${x.ready ? '' : ' <span class="soon-tag">Bientôt</span>'}</b><span>${esc(x.who)}</span>${x.duree ? `<span class="jeu-duree"><b>Durée :</b> ${esc(x.duree)}</span>` : ''}<small class="jeu-bref">${esc(x.rules[0])}</small>${ANIMS_COMPS[x.f] ? `<button class="btn small jeu-anim" type="button" data-comp-anim="${x.f}"><span aria-hidden="true">▶</span> Regarder l’animation</button>` : ''}</summary>
        <h3>Règles</h3><ul>${x.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <h3>Le classement</h3><ul>${x.score.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        ${x.ready && isProprio() ? `<button class="btn small" data-compnew="${x.f}" type="button">Créer dans ce format</button>` : ''}</details>`).join('')}</div>
      ${S.compList.length ? `<h2 class="jeux-h">Mes compétitions</h2>
      <div class="list">${S.compList.map(compItem).join('')}</div>` : ''}`;
  }
  // Nouveau format de compétition : une demande, approuvée par l'équipe du Fanion dans la console de L'Établi
  function demanderFormat() {
    openSheet(`<h3>Ajouter un format</h3>
      <label>Nom du format<input id="nfName" type="text" placeholder="ex. Chapman, Shamble, Cayenne"></label>
      <label>Site web avec les règles (facultatif)<input id="nfSite" type="url" inputmode="url" placeholder="https://…"></label>
      <label>Comment ça se joue et comment on compte<textarea id="nfTxt" rows="6" placeholder="Équipes de combien ? Qui frappe, quelle balle compte ? Comment on classe ?"></textarea></label>
      <p class="note">L’équipe du Fanion ajoute le format ; la réponse s’affiche dans l’app.</p>
      <div class="row"><button class="btn small" id="nfSend" type="button">Envoyer la demande</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#nfSend').onclick = async () => {
        const n = sh.querySelector('#nfName').value.trim(), t = sh.querySelector('#nfTxt').value.trim(), site = sh.querySelector('#nfSite').value.trim();
        if (!n) return toast('Donne le nom du format.'); if (t.length < 20) return toast('Explique le format en quelques phrases.');
        if (site && !/^\S+\.\S{2,}/.test(site.replace(/^https?:\/\//i, ''))) return toast('Vérifie l’adresse du site.');
        try { await demanderAjout('Format de compétition', n, `Groupe : ${groupName()}` + (site ? `\nSite web : ${site}` : '') + `\nExplication :\n${t}`); } catch (e) { return toast('Envoi impossible : ' + e.message); }
        closeSheet(); toast('Demande envoyée à l’équipe du Fanion. La réponse s’affichera dans l’app.');
      };
    });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-fmtnew]'); if (t) { e.preventDefault(); demanderFormat(); } });
  // ==== src/golf/competition-edition.js ====
  // ---------- Création et modification ----------
  const blankTeam = n => ({ id: uid6(), dep: '', p: Array.from({ length: n }, () => ({ name: '', index: '' })) });
  const teamSizeOf = d => ['texas', 'scramble'].includes(d.format) ? (d.format === 'scramble' ? 4 : d.teamSize || 4) : 2;
  function newCompDraft(format) {
    const c0 = S.courses[0] || { id: '', tees: [] }, y = new Date().getFullYear();
    const d = { format, jeu: 'match', name: '', date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), courseId: c0.id, tee: (c0.tees[0] || {}).name, allowance: 90, flights: 2, rounds: [], teams: [] };
    d.name = { match: 'Membre-membre', stableford: 'Membre-membre Stableford', coups: 'Membre-membre en coups', invite: 'Membre-invité', texas: 'Texas scramble', scramble: 'Scramble à 4', ryder: 'Coupe Ryder', tableau: 'Championnat maison' }[format] + ' ' + y;
    d.allowance = format === 'match' || format === 'invite' ? 90 : ['texas', 'scramble'].includes(format) ? 100 : 85;
    if (format === 'texas') { d.teamSize = 4; d.minDrives = 3; d.flights = 1; }
    if (format === 'scramble') { d.teamSize = 4; d.minDrives = 0; d.flights = 1; }
    if (format === 'ryder') { d.flights = 1; d.ryder = { sides: [{ name: 'Rouges', p: [] }, { name: 'Bleus', p: [] }], sessions: [] }; for (let i = 0; i < 4; i++) d.ryder.sides.forEach(s => s.p.push({ id: uid6(), name: '', index: '' })); }
    else if (format === 'tableau') { d.flights = 1; d.tableau = { entrants: Array.from({ length: 8 }, () => ({ id: uid6(), name: '', index: '' })), seeding: 'index', consolation: false, manual: {} }; }
    else d.teams = [0, 1, 2, 3].map(() => blankTeam(teamSizeOf(d)));
    return d;
  }
  const courseOpts = id => S.courses.map(x => `<option value="${esc(x.id)}" ${x.id === id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  const teeOpts = (cid, tee) => ((S.courses.find(x => x.id === cid) || S.courses[0] || {}).tees || []).map(t => `<option ${t.name === tee ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const pRow = (pre, id, p, ph) => `<div class="cm-p"><input data-${pre}n="${id}" type="text" list="cmNames" placeholder="${esc(ph)}" value="${esc(p.name)}" autocapitalize="words"><input data-${pre}i="${id}" type="text" inputmode="decimal" placeholder="Index" value="${esc(p.index)}"></div>`;
  function vCompEdit() {
    const d = S.compDraft; $('#barTitle').textContent = d.id ? 'Modifier la compétition' : 'Nouvelle compétition';
    if (!canOrganize()) return '<section class="card"><p class="note">Seul l’organisateur organise les compétitions.</p></section>';
    if (!S.courses.length) return `<p class="note">Aucun terrain pour l’instant : l’équipe du Fanion les ajoute.</p><button class="btn" data-addcourse type="button">Demander un terrain</button>`;
    const f = d.format, stroke = ['coups', 'stableford', 'texas', 'scramble'].includes(f) || f === 'invite' && d.jeu !== 'match';
    const fmtSel = `<select id="cmFmt">${COMP_INFO.map(x => `<option value="${x.f}" ${x.f === f ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
    const base = `<section class="card"><h2>La compétition</h2>
        <label>Format${fmtSel}</label>
        ${f === 'invite' ? `<label>Jeu<select id="cmJeu">${[['match', 'Match play (chaque équipe contre toutes celles de sa classe)'], ['stableford', 'Stableford, meilleure balle'], ['coups', 'En coups, meilleure balle']].map(([k, l]) => `<option value="${k}" ${k === (d.jeu || 'match') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
        <label>Nom<input id="cmName" type="text" value="${esc(d.name)}"></label>
        <div class="row"><label style="flex:1">${stroke && (d.rounds || []).length ? 'Ronde 1 : date' : 'Date'}<input id="cmDate" type="date" value="${esc(d.date)}"></label></div>
        <label>Terrain<select id="cmCourse">${courseOpts(d.courseId)}</select></label>
        <label>Tertre<select id="cmTee">${teeOpts(d.courseId, d.tee)}</select></label>
        ${stroke ? `${(d.rounds || []).map((r, i) => `<div class="cm-round"><b>Ronde ${i + 2}</b><button class="linkbtn" data-rdel="${i}" type="button">Retirer</button>
          <div class="row"><label style="flex:1">Date<input data-rdate="${i}" type="date" value="${esc(r.date || '')}"></label></div>
          <div class="row"><label style="flex:1">Terrain<select data-rcourse="${i}">${courseOpts(r.courseId)}</select></label><label style="flex:1">Tertre<select data-rtee="${i}">${teeOpts(r.courseId, r.tee)}</select></label></div></div>`).join('')}
          ${(d.rounds || []).length < 3 ? '<button class="btn ghost small" id="cmRoundAdd" type="button">+ Ajouter une ronde</button>' : ''}
          ${(d.rounds || []).length ? '<p class="note">Plusieurs rondes : le classement additionne les rondes, et chaque ronde a aussi le sien.</p>' : ''}` : ''}
        ${['texas', 'scramble'].includes(f) ? `<div class="row">${f === 'texas' ? `<label style="flex:1">Joueurs par équipe<select id="cmSize">${[2, 3, 4].map(n => `<option ${n === (d.teamSize || 4) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label style="flex:1">Départs minimums par joueur<select id="cmMinDr">${[0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === (d.minDrives == null ? 3 : d.minDrives) ? 'selected' : ''}>${n || 'Aucun'}</option>`).join('')}</select></label>` : ''}
          <label style="flex:1">Nombre de classes<select id="cmFl">${[1, 2, 3, 4].map(n => `<option ${n === d.flights ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><input type="hidden" id="cmAllow" value="100">`
        : ['ryder', 'tableau'].includes(f) ? '' : `<div class="row"><label style="flex:1">Allocation du handicap<select id="cmAllow">${[85, 90, 100].map(a => `<option value="${a}" ${a === d.allowance ? 'selected' : ''}>${a} %${a === (eff(d) === 'match' ? 90 : 85) ? ' (recommandé)' : ''}</option>`).join('')}</select></label>
          <label style="flex:1">Nombre de classes<select id="cmFl">${[1, 2, 3, 4].map(n => `<option ${n === d.flights ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>`}
        <p class="note">${esc((COMP_INFO.find(x => x.f === f) || COMP_INFO[0]).rules.join(' '))}</p></section>
      <datalist id="cmNames">${(S.players || []).map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>`;
    let body = '';
    if (f === 'ryder') {
      const R = d.ryder;
      body = `<section class="card"><h2>Les camps</h2><div class="ry-sides">${R.sides.map((s, k) => `<div class="ry-side ry-${k}"><input class="ry-name" data-ryname="${k}" type="text" value="${esc(s.name)}" aria-label="Nom du camp ${k + 1}">
          ${s.p.map((p, j) => pRow('ry', k + '.' + j, p, 'Joueur ' + (j + 1))).join('')}
          <div class="row"><button class="linkbtn" data-ryadd="${k}" type="button">+ Joueur</button>${s.p.length > 1 ? `<button class="linkbtn" data-rypop="${k}" type="button">− Retirer le dernier</button>` : ''}</div></div>`).join('')}</div>
          <button class="btn ghost small" data-balance="ryder" type="button">⚖ Répartir des joueurs en deux camps équilibrés</button></section>
        <section class="card"><h2>Les sessions (${R.sessions.length})</h2>
          ${R.sessions.map((s, si) => `<div class="ry-sess"><div class="cm-th"><b>${esc(s.name || RY_COURT[s.type])}</b><button class="linkbtn" data-sdel="${si}" type="button">Retirer</button></div>
            ${s.matches.map((m, mi) => `<div class="ry-m"><span>${m.a.map((id, q) => `<select data-msel="${si}.${mi}.a.${q}">${R.sides[0].p.filter(p => p.name).map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`).join('')}</span><i>contre</i>
              <span>${m.b.map((id, q) => `<select data-msel="${si}.${mi}.b.${q}">${R.sides[1].p.filter(p => p.name).map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`).join('')}</span></div>`).join('') || '<p class="note">Pas assez de joueurs nommés dans chaque camp.</p>'}
            <button class="linkbtn" data-sregen="${si}" type="button">Refaire les paires dans l’ordre des camps</button></div>`).join('')}
          <div class="row"><select id="rySessType">${Object.entries(RY_TYPES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><button class="btn ghost small" id="rySessAdd" type="button">+ Ajouter la session</button></div>
          <p class="note">Les paires suivent l’ordre des joueurs dans chaque camp ; changez-les dans les listes. Nommez les joueurs avant d’ajouter les sessions.</p></section>`;
    } else if (f === 'tableau') {
      const T = d.tableau;
      body = `<section class="card"><h2>Les joueurs (${T.entrants.filter(e => e.name).length})</h2>
          <div class="cm-team">${T.entrants.map((p, j) => pRow('tb', j, p, 'Joueur ' + (j + 1))).join('')}</div>
          <div class="row"><button class="btn ghost small" id="tbAdd" type="button">+ 4 joueurs</button><button class="btn ghost small" data-balance="tableau" type="button">Prendre mes joueurs</button></div>
          <label>Têtes de série<select id="tbSeed"><option value="index" ${T.seeding === 'index' ? 'selected' : ''}>Selon l’index (le plus bas est no 1)</option><option value="tirage" ${T.seeding === 'tirage' ? 'selected' : ''}>Tirage au sort</option><option value="ordre" ${T.seeding === 'ordre' ? 'selected' : ''}>Dans l’ordre de la liste</option></select></label>
          <label class="chk"><input id="tbConso" type="checkbox" ${T.consolation ? 'checked' : ''}> Tableau de consolation pour les perdants de la première ronde</label>
          <p class="note">Il faut au moins 3 joueurs. S’il en manque pour remplir le tableau (8, 16, 32), les meilleures têtes de série sont exemptées de la première ronde.</p></section>`;
    } else {
      const n = teamSizeOf(d), ph = j => f === 'invite' ? (j === 0 ? 'Membre' : 'Invité') : 'Joueur ' + (j + 1);
      body = `<section class="card"><h2>Les équipes (${d.teams.length})</h2>
        <button class="btn ghost small" data-balance="teams" type="button">⚖ Former les équipes : équilibrées (A-B-C-D) ou tirage au sort</button>
        <div class="cm-teams">${d.teams.map((t, i) => `<div class="cm-team"><div class="cm-th"><b>Équipe ${i + 1}</b><button class="linkbtn" data-cmdel="${i}" type="button">Retirer</button></div>
          ${t.p.slice(0, n).map((p, j) => pRow('cm', i + '.' + j, p, ph(j))).join('')}
          <input class="cm-dep" data-cmdep="${i}" type="text" placeholder="Départ (ex. 8 h 10 ou trou 5)" value="${esc(t.dep || '')}"></div>`).join('')}</div></section>`;   // plus de « + Ajouter une équipe » (demande de Francois, 4 décembre 2026) : les équipes se forment avec le bouton du haut
    }
    return base + body + `<div class="row"><button class="btn" id="cmSave" type="button">${d.id ? 'Enregistrer' : 'Créer la compétition'}</button><button class="btn ghost" id="cmCancel" type="button">Annuler</button></div>`;
  }

  // Former les équipes : joueurs du groupe cochés, avec leur index ; équilibrées (A-B-C-D en serpentin) ou tirage au sort
  function balanceSheet(kind) {
    const d = S.compDraft, last = ls.get('pelland.lastPlayers', []) || [];
    const idxOf = n => { const x = last.find(p => p && L.norm(p.name || '') === L.norm(n)); return x && x.index != null ? String(x.index) : ''; };
    const size = kind === 'teams' ? teamSizeOf(d) : 1;
    openSheet(`<h3>${kind === 'ryder' ? 'Deux camps équilibrés' : kind === 'tableau' ? 'Joueurs du tableau' : 'Former les équipes'}</h3>
      <p class="note">${kind === 'teams' ? `Cochez les joueurs (équipes de ${size}). Équilibrées : les joueurs sont classés par index et répartis en groupes A, B, C, D ; chaque équipe reçoit un joueur de chaque groupe, en serpentin, pour des handicaps d’équipe semblables.` : kind === 'ryder' ? 'Cochez les joueurs : ils sont classés par index et répartis en serpentin entre les deux camps.' : 'Cochez les joueurs du tableau.'}</p>
      <div class="bal-list">${(S.players || []).map((p, i) => `<label class="bal-row"><input type="checkbox" data-bk="${i}" ${!d.inscrits || d.inscrits.some(n => L.norm(n) === L.norm(p.name)) ? 'checked' : ''}><span>${esc(p.name)}</span><input data-bi="${i}" type="text" inputmode="decimal" placeholder="Index" value="${esc(idxOf(p.name))}"></label>`).join('') || '<p class="note">Aucun joueur pour l’instant.</p>'}</div>
      ${kind === 'teams' ? '<div class="seg bal-mode"><button class="on" data-bm="eq" type="button">Équilibrées</button><button data-bm="tirage" type="button">Tirage au sort</button></div>' : ''}
      <div class="sheet-actions"><button class="btn" id="balGo" type="button">${kind === 'teams' ? 'Former les équipes' : kind === 'ryder' ? 'Répartir' : 'Ajouter au tableau'}</button><button class="btn ghost" data-close type="button">Annuler</button></div>`, sh => {
      let mode = 'eq';
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => { mode = b.dataset.bm; sh.querySelectorAll('[data-bm]').forEach(x => x.classList.toggle('on', x === b)); });
      sh.querySelector('#balGo').onclick = () => {
        const chosen = (S.players || []).map((p, i) => ({ name: p.name, index: sh.querySelector(`[data-bi="${i}"]`).value.trim(), on: sh.querySelector(`[data-bk="${i}"]`).checked })).filter(x => x.on);
        if (chosen.length < 2) return toast('Cochez au moins deux joueurs.');
        const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
        const byIdx = l => [...l].sort((a, b) => (parseIdx(a.index) ?? 54) - (parseIdx(b.index) ?? 54));
        if (kind === 'tableau') { d.tableau.entrants = [...d.tableau.entrants.filter(e => e.name), ...chosen.map(p => ({ id: uid6(), name: p.name, index: p.index }))]; closeSheet(); return render(); }
        if (kind === 'ryder') { const s = byIdx(chosen); d.ryder.sides.forEach(x => { x.p = []; }); s.forEach((p, i) => d.ryder.sides[[0, 1, 1, 0][i % 4]].p.push({ id: uid6(), name: p.name, index: p.index })); d.ryder.sessions = []; closeSheet(); toast('Camps formés : ajoutez maintenant les sessions.'); return render(); }
        const nT = Math.floor(chosen.length / size); if (!nT) return toast(`Il faut au moins ${size} joueurs.`);
        let teams = Array.from({ length: nT }, () => []);
        if (mode === 'tirage') { shuffle(chosen).slice(0, nT * size).forEach((p, i) => teams[i % nT].push(p)); }
        else {
          const s = byIdx(chosen).slice(0, nT * size);
          for (let k = 0; k < size; k++) { const pot = shuffle(s.slice(k * nT, (k + 1) * nT)).sort((a, b) => (parseIdx(a.index) ?? 54) - (parseIdx(b.index) ?? 54)); (k % 2 ? pot.reverse() : pot).forEach((p, i) => teams[i].push(p)); }
        }
        const out = chosen.length - nT * size;
        d.teams = teams.map(ps => ({ id: uid6(), dep: '', p: ps.map(p => ({ name: p.name, index: p.index })) }));
        closeSheet(); toast(`${nT} équipes formées${out ? ` ; ${out} joueur${out > 1 ? 's' : ''} sans équipe` : ''}.`); render();
      };
    });
  }
  // ==== src/golf/competition-affichage.js ====
  // ---------- Affichage d'une compétition ----------
  function compHead(c) {
    const info = c.format === 'ryder' ? 'Coupe Ryder · match play net' : c.format === 'tableau' ? `Tableau à élimination · match play net, 100 % de l’écart` : eff(c) === 'texas' ? `${c.format === 'scramble' ? 'Scramble à 4' : 'Texas scramble'} · équipes de ${c.teamSize || 4}${c.minDrives ? ` · ${c.minDrives} départ(s) minimum par joueur` : ''}` : `${c.format === 'invite' ? 'Membre-invité · ' : ''}${eff(c) === 'coups' ? 'Meilleure balle nette en coups' : eff(c) === 'stableford' ? 'Stableford, meilleure balle nette' : 'Match play, meilleure balle nette'} · ${c.allowance} % du handicap`;
    const rounds = nRounds(c) > 1 ? ` · ${nRounds(c)} rondes` : '';
    // Comme la page d'une ronde (Francois, 8 décembre 2026) : le nom, puis le lieu et la date bien visibles
    const et = etatComp(c), mot = { avenir: 'À venir', encours: 'En cours', fini: 'Terminée' }[et] || '';
    return `<section class="ronde-tete"><div><h2>${esc(c.name)}</h2>
      <p class="ronde-infos"><span>📍 ${esc(c.course.name)}</span><span>📅 ${esc(c.periode ? fmtPeriode(c.periode).replace(/^./, x => x.toUpperCase()) : dateLong(c.date))}</span><span>🏆 ${esc(info + rounds)} · tertre ${esc(c.tee)}</span>${mot ? `<span class="org-prep ${et === 'fini' ? 'fini' : ''}">${mot}</span>` : ''}</p></div></section>`;
  }
  const tabsHtml = (tab, list) => `<div class="seg cm-tabs">${list.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-ctab="${k}" type="button">${l}</button>`).join('')}</div>`;
  const outilsHtml = () => `<div class="row cm-outils"><button class="btn ghost small" data-tv type="button">📺 Écran télé</button><button class="btn ghost small" data-print="cartes" type="button">🖨 Cartes de pointage</button><button class="btn ghost small" data-print="affiches" type="button">🖨 Affiches de voiturette</button></div>`;
  const orgHtml = () => canOrganize() ? `<div class="row"><button class="btn ghost small" data-cedit type="button">Modifier</button>${!isProprio() ? '' : S.confirmDelComp ? '<button class="btn small" data-cdelok type="button" style="background:var(--red)">Confirmer l’effacement</button>' : '<button class="btn ghost small" data-cdel type="button">Effacer la compétition</button>'}</div>` : '';
  function boardHtml(c, r) {
    const fl = compFlights(c, r), stb = eff(c) === 'stableford', multi = nRounds(c) > 1 && r == null;
    return fl.map(f => `<section class="card cm-board"><h3>${esc(f.name)}</h3>
        <table class="cm-lb"><thead><tr><th>Pos.</th><th>Équipe</th>${multi ? Array.from({ length: nRounds(c) }, (_, i) => `<th>R${i + 1}</th>`).join('') : ''}<th>Trous</th><th>${stb ? 'Pts' : 'Total'}</th></tr></thead>
        <tbody>${f.teams.map(x => `<tr class="${x.pos === 1 ? 'lead' : ''}"><td>${x.pos ? (x.tie ? 'É' : '') + x.pos : '—'}</td><td>${teamLabel(x.t)}<small>Hcp d’équipe ${x.ph}${stb && x.thru ? ' · ' + toParTxt(x.toPar) : ''}${eff(c) === 'texas' ? (x.thru ? ' · brut ' + x.gross : '') + ' · départs : ' + drivesTxt(c, x) : ''}</small></td>
          ${multi ? x.rounds.map(y => `<td class="rd">${!y.thru ? '—' : stb ? y.pts : toParTxt(y.toPar)}</td>`).join('') : ''}<td>${x.thru === 18 * (multi ? nRounds(c) : 1) ? 'F' : x.thru || '—'}</td><td class="tp ${!stb && x.toPar < 0 ? 'under' : ''}">${!x.thru ? '—' : stb ? x.pts : toParTxt(x.toPar)}</td></tr>`).join('')}</tbody></table></section>`).join('');
  }
  function matchBoardHtml(c) {
    return compFlights(c, 0).map(f => { const st = compStandings(c, f); return `<section class="card cm-board"><h3>${esc(f.name)}</h3>
        <table class="cm-lb"><thead><tr><th>Pos.</th><th>Équipe</th><th>G-N-P</th><th>Pts</th></tr></thead>
        <tbody>${st.T.map(x => `<tr class="${x.pos === 1 && x.pts ? 'lead' : ''}"><td>${x.pos}</td><td>${teamLabel(x.r.t)}<small>Hcp d’équipe ${x.r.ph} · trous ${x.diff > 0 ? '+' : x.diff < 0 ? '−' : ''}${Math.abs(x.diff)}</small></td><td>${x.w}-${x.h}-${x.l}</td><td class="tp">${fmtPt(x.pts)}</td></tr>`).join('')}</tbody></table>
        <h4 class="cm-mh">Les matchs</h4><ul class="cm-matches">${st.M.map(m => `<li class="${m.done ? 'done' : ''}"><span>${teamLabel(m.A)} <i>contre</i> ${teamLabel(m.B)}</span><b>${m.lead ? `${esc(m.lead.p.map(p => (p.name || '?').split(' ')[0]).join(' et '))} : ` : ''}${esc(m.txt)}</b></li>`).join('')}</ul></section>`; }).join('');
  }
  function ryderBoardHtml(c, big) {
    const T = ryTotals(c), S0 = c.ryder.sides, gagne = T.tot[0] >= T.gagner ? 0 : T.tot[1] >= T.gagner ? 1 : -1;
    return `<section class="card ry-score${big ? ' big' : ''}"><div class="ry-tot"><div class="ry-0"><span>${esc(S0[0].name)}</span><b>${fmtPt(T.tot[0])}</b></div><div class="ry-1"><span>${esc(S0[1].name)}</span><b>${fmtPt(T.tot[1])}</b></div></div>
        <p class="note">${T.n ? (gagne >= 0 ? `<b>${esc(S0[gagne].name)} remportent la coupe.</b>` : `${fmtPt(T.gagner)} points pour gagner, sur ${T.n} matchs.`) : 'Ajoutez des sessions de matchs.'}</p></section>
      ${(c.ryder.sessions || []).map(s => `<section class="card cm-board"><h3>${esc(s.name || RY_COURT[s.type])}</h3><ul class="cm-matches ry-list">${s.matches.map(m => { const r = ryMatch(c, m, s.type), side = r.d > 0 ? 0 : r.d < 0 ? 1 : -1;
        return `<li class="${r.done ? 'done' : ''}"><span><b class="ry-c0">${r.A.map(p => esc(p.name)).join(' et ')}</b> <i>contre</i> <b class="ry-c1">${r.B.map(p => esc(p.name)).join(' et ')}</b></span><b class="${side >= 0 ? 'ry-c' + side : ''}">${side >= 0 ? esc(S0[side].name) + ' : ' : ''}${esc(r.txt)}</b>${big ? '' : `<button class="linkbtn" data-mscore="${m.id}" type="button">Pointage</button>`}</li>`; }).join('')}</ul></section>`).join('')}`;
  }
  function bracketHtml(c, B, title, big) {
    return `<section class="card cm-board tb"><h3>${esc(title)}</h3><div class="tb-rounds">${B.rounds.map(rd => `<div class="tb-round"><h4>${esc(rd.name)}</h4>${rd.ms.map(m => `<div class="tb-m ${m.res.winner ? 'done' : ''}">
        <div class="${m.res.winner && m.res.winner === m.a ? 'win' : ''}">${tbName(c, m.a, m.pendA)}</div><div class="${m.res.winner && m.res.winner === m.b ? 'win' : ''}">${tbName(c, m.b, m.pendB)}</div>
        <small>${m.res.bye ? (m.a || m.b ? 'Exempté' : '') : m.res.pend ? 'En attente' : m.res.winner ? esc(m.res.txt) : m.res.egal ? 'Égalité : indiquez le gagnant' : m.res.played ? esc(m.res.txt) : 'À jouer'}</small>
        ${!big && m.a && m.b && !m.res.bye && !m.res.pend ? `<div class="tb-act"><button class="linkbtn" data-mscore="${m.key}" type="button">Pointage</button>${canOrganize() ? `<select data-tbw="${m.key}" aria-label="Gagnant"><option value="">Gagnant…</option><option value="a" ${((c.tableau.manual || {})[m.key] || {}).w === 'a' ? 'selected' : ''}>${esc(m.a.name)}</option><option value="b" ${((c.tableau.manual || {})[m.key] || {}).w === 'b' ? 'selected' : ''}>${esc(m.b.name)}</option></select>` : ''}</div>` : ''}</div>`).join('')}</div>`).join('')}</div>
      ${B.champion ? `<p class="tb-champ">🏆 ${esc(B.champion.name)}</p>` : ''}</section>`;
  }
  // Pointage d'un match (Coupe Ryder ou tableau) : scores bruts de chaque joueur, coups reçus en points
  function matchScoreHtml(c, key) {
    let A, B, type, title;
    if (c.format === 'ryder') { for (const s of c.ryder.sessions) { const m = s.matches.find(x => x.id === key); if (m) { A = m.a.map(id => ryPlayer(c, id)); B = m.b.map(id => ryPlayer(c, id)); type = s.type; title = s.name || RY_COURT[s.type]; } } }
    else { const { main, conso } = tbBrackets(c); for (const Bk of [main, conso].filter(Boolean)) for (const rd of Bk.rounds) for (const m of rd.ms) if (m.key === key) { A = [m.a]; B = [m.b]; type = 'simple'; title = rd.name; } }
    if (!A || !B || !A[0] || !B[0]) return '<p class="note">Match introuvable.</p>';
    const r = playMatch(c.course, compTee(c), A, B, (c.scores || {})[key], type);
    const cols = type === 'alterne' ? [{ n: A.map(p => p.name.split(' ')[0]).join('-'), k: r.ha[0], side: 0 }, { n: B.map(p => p.name.split(' ')[0]).join('-'), k: r.hb[0], side: 1 }]
      : [...A.map((p, i) => ({ n: p.name.split(' ')[0], k: r.ha[i], side: 0 })), ...B.map((p, i) => ({ n: p.name.split(' ')[0], k: r.hb[i], side: 1 }))];
    return `<button class="linkbtn" data-mback type="button">‹ Retour</button>
      <h3 class="ms-t">${esc(title)} : ${A.map(p => esc(p.name)).join(' et ')} <i>contre</i> ${B.map(p => esc(p.name)).join(' et ')}</h3>
      <div class="cm-sum"><span>${esc(RY_COURT[type])}</span><b class="${r.d > 0 ? 'ry-c0' : r.d < 0 ? 'ry-c1' : ''}">${r.d ? esc((r.d > 0 ? A : B).map(p => p.name.split(' ')[0]).join(' et ')) + ' : ' : ''}${esc(r.txt)}</b></div>
      <div class="card-scroll"><table class="sc cm-sc"><thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th>${cols.map(x => `<th class="ry-c${x.side}">${esc(x.n)}<small>${x.k}</small></th>`).join('')}<th>Match</th></tr></thead>
      <tbody>${r.holes.map(hh => `<tr><td>${hh.h}</td><td>${hh.par}</td><td>${hh.si}</td>${cols.map((x, i) => { const k = L.strokesOnHole(x.k, hh.si); return `<td class="cm-in">${k > 0 ? `<i class="dots">${'•'.repeat(Math.min(k, 3))}</i>` : ''}<input data-ms="${key}.${hh.h}.${i}" type="text" inputmode="numeric" maxlength="2" value="${hh.s[i] == null ? '' : esc(hh.s[i])}" aria-label="Trou ${hh.h}, ${esc(x.n)}"></td>`; }).join('')}<td class="cm-best ${hh.d > 0 ? 'ry-c0' : hh.d < 0 ? 'ry-c1' : ''}">${hh.d == null ? '' : hh.d === 0 ? 'É' : Math.abs(hh.d) + ' UP'}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Entrez les scores bruts. Les points (•) sont les coups reçus dans ce match${type === 'alterne' ? ' (50 % de la somme des deux joueurs)' : type === 'quatre' ? ' (90 % du handicap)' : ''}, à partir du plus bas handicap.</p>`;
  }

  function vComp() {
    const c = S.comp; if (!c) return '<p class="note">Chargement…</p>';
    $('#barTitle').textContent = c.name;
    const head = compHead(c);
    if (c.format === 'ryder' || c.format === 'tableau') {
      if (S.compMatch) return head + matchScoreHtml(c, S.compMatch);
      const tab = ['class', 'teams'].includes(S.compTab) ? S.compTab : 'class';
      const t = tabsHtml(tab, [['class', c.format === 'ryder' ? 'Pointage de la coupe' : 'Tableau'], ['teams', c.format === 'ryder' ? 'Camps' : 'Joueurs']]);
      if (tab === 'class') {
        if (c.format === 'ryder') return head + t + ryderBoardHtml(c) + outilsHtml();
        const { main, conso } = tbBrackets(c);
        return head + t + bracketHtml(c, main, 'Tableau principal') + (conso ? bracketHtml(c, conso, 'Consolation') : '') + '<p class="note">Touchez « Pointage » pour entrer un match trou par trou ; l’organisateur peut aussi choisir le gagnant (trous supplémentaires, forfait).</p>' + outilsHtml();
      }
      if (c.format === 'ryder') return head + t + `<div class="ry-sides">${c.ryder.sides.map((s, k) => `<div class="card ry-side ry-${k}"><h3>${esc(s.name)}</h3>${s.p.filter(p => p.name).map(p => `<div>${esc(p.name)} <small>index ${String(p.index).replace('.', ',')}</small></div>`).join('')}</div>`).join('')}</div>` + orgHtml();
      return head + t + `<div class="list">${tbSeeds(c).map((p, i) => `<div class="item"><b>${i + 1}. ${esc(p.name)}</b><span>index ${String(p.index).replace('.', ',')}</span></div>`).join('')}</div>` + orgHtml();
    }
    const tab = S.compTab || 'class', R = Math.min(S.compRound || 0, nRounds(c) - 1);
    const rsel = nRounds(c) > 1 ? `<div class="seg cm-rounds">${tab === 'class' ? `<button class="${S.compRound == null || S.compRound === 'total' ? 'on' : ''}" data-cround="total" type="button">Cumul</button>` : ''}${Array.from({ length: nRounds(c) }, (_, i) => `<button class="${(tab === 'class' ? S.compRound === i : R === i) ? 'on' : ''}" data-cround="${i}" type="button">Ronde ${i + 1}</button>`).join('')}</div>` : '';
    const t = tabsHtml(tab, [['class', 'Classement'], ['score', 'Pointage'], ['teams', 'Équipes']]);
    if (tab === 'class' && eff(c) === 'match') return head + t + matchBoardHtml(c) +
      '<p class="note">Chaque équipe affronte toutes les équipes de sa classe en match play, meilleure balle nette. Match gagné : 1 point ; nul : ½. G-N-P = gagnés, nuls, perdus. Égalité de points : on départage par les trous gagnés. Les coups se donnent à partir du plus bas handicap de jeu des quatre joueurs du match.</p>' + outilsHtml();
    if (tab === 'class') return head + t + rsel + boardHtml(c, typeof S.compRound === 'number' ? Math.min(S.compRound, nRounds(c) - 1) : null) +
      `<p class="note">${eff(c) === 'stableford' ? 'Stableford, meilleure balle nette : à chaque trou, le meilleur joueur de l’équipe compte. Normale nette 2 points, oiselet net 3, aigle net 4, boguey net 1, double boguey ou pire 0. Le plus de points gagne. ' : ''}É = égalité. F = parcours terminé. Le classement se met à jour en direct pendant que les équipes entrent leurs scores.</p>` + outilsHtml();
    const fl = compFlights(c, R);
    if (tab === 'teams') return head + t + `<div class="list">${fl.map(f => f.teams.map(x => `<div class="item"><b>${teamLabel(x.t)}</b><span>${esc(f.name)}${x.t.dep ? ' · départ ' + esc(x.t.dep) : ''} · ${eff(c) === 'texas' ? `hcp d’équipe ${x.ph} · ` + x.t.p.map(p => `${esc(p.name)} : index ${String(p.index).replace('.', ',')}`).join(' · ') : x.ps.map(p => `${esc(p.name)} : index ${String(p.index).replace('.', ',')}, hcp de jeu ${p.ph}`).join(' · ')}</span></div>`).join('')).join('')}</div>` + orgHtml();
    // Pointage d'une équipe, pour la ronde choisie
    const teams = (c.teams || []), tid = S.compTeam && teams.find(x => x.id === S.compTeam) ? S.compTeam : (teams[0] || {}).id, tm = teams.find(x => x.id === tid);
    if (!tm) return head + t + '<p class="note">Aucune équipe.</p>';
    const r = compTeamResult(c, tm, R), sel = `<label>Équipe<select id="cmTeamSel">${teams.map(x => `<option value="${esc(x.id)}" ${x.id === tid ? 'selected' : ''}>${teamLabel(x)}</option>`).join('')}</select></label>`;
    if (eff(c) === 'texas') return head + t + rsel + sel + `<div class="cm-sum">${sumHtml(c, r)}</div>
      <p class="note tx-drv">Départs : ${drivesTxt(c, r)}${c.minDrives ? ` (minimum ${c.minDrives} chacun)` : ''}</p>
      <div class="card-scroll"><table class="sc cm-sc tx"><thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th><th>Score de l’équipe</th><th>Départ de</th><th>Net</th></tr></thead>
      <tbody>${r.holes.map(hh => { const k = L.strokesOnHole(r.ph, hh.si); return `<tr><td>${hh.h}</td><td>${hh.par}</td><td>${hh.si}</td>
        <td class="cm-in">${k > 0 ? `<i class="dots">${'•'.repeat(Math.min(k, 3))}</i>` : ''}<input data-tx="${hh.h}" type="text" inputmode="numeric" maxlength="2" value="${hh.g == null ? '' : hh.g}" aria-label="Trou ${hh.h}, score de l’équipe"></td>
        <td><select data-td="${hh.h}" aria-label="Trou ${hh.h}, départ de"><option value="">—</option>${tm.p.map((p, i) => `<option value="${i}" ${hh.dv === i ? 'selected' : ''}>${prenom(p.name)}</option>`).join('')}</select></td>
        <td class="cm-best ${hh.best != null && hh.best < hh.par ? 'under' : ''}">${hh.best == null ? '' : hh.best}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="note">Entrez le score de l’équipe (une seule balle) et le joueur dont le départ a été choisi. Les points (•) sont les coups reçus par l’équipe.</p>`;
    return head + t + rsel + sel + `<div class="cm-sum">${sumHtml(c, r)}</div>
      <div class="card-scroll"><table class="sc cm-sc"><thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th>${r.ps.map(p => `<th>${prenom(p.name)}<small>${p.ph}</small></th>`).join('')}<th>Équipe</th></tr></thead>
      <tbody>${r.holes.map(hh => `<tr><td>${hh.h}</td><td>${hh.par}</td><td>${hh.si}</td>${r.ps.map((p, i) => { const k = L.strokesOnHole(p.ph, hh.si); return `<td class="cm-in">${k > 0 ? `<i class="dots">${'•'.repeat(Math.min(k, 3))}</i>` : ''}<input data-cms="${hh.h}.${i}" type="text" inputmode="numeric" maxlength="2" value="${hh.s[i] == null ? '' : esc(hh.s[i])}" aria-label="Trou ${hh.h}, ${esc(p.name)}"></td>`; }).join('')}<td class="cm-best ${hh.best != null && hh.best < hh.par ? 'under' : ''}">${hh.best == null ? '' : hh.best}${eff(c) === 'stableford' && hh.sp != null ? `<small>${hh.sp} pt${hh.sp > 1 ? 's' : ''}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">Entrez les scores bruts. Les points (•) sont les coups reçus avec le plein handicap de jeu ; la colonne Équipe montre le meilleur score net du trou.${eff(c) !== 'match' ? '' : ' En match play, l’app recalcule les coups de chaque match à partir du plus bas handicap des quatre joueurs.'}</p>`;
  }
  // ==== src/golf/ecran-tele.js ====
  // ---------- Écran télé : classement plein écran, en direct, les classes défilent ----------
  function vCompTv() {
    const c = S.comp; if (!c) return '<p class="note">Chargement…</p>';
    $('#barTitle').textContent = c.name;
    let inner;
    if (c.format === 'ryder') inner = ryderBoardHtml(c, true);
    else if (c.format === 'tableau') { const { main, conso } = tbBrackets(c); inner = bracketHtml(c, main, 'Tableau principal', true) + (conso ? bracketHtml(c, conso, 'Consolation', true) : ''); }
    else if (eff(c) === 'match') inner = matchBoardHtml(c);
    else inner = boardHtml(c, null);
    return `<div class="tv"><div class="tv-top"><h1>${esc(c.name)}</h1><span>${esc(c.course.name)} · ${esc(dateLong(c.date))}</span><span class="tv-live">● En direct</span><button class="btn ghost small" data-tvquit type="button">Fermer</button></div><div class="tv-body">${inner}</div></div>`;
  }
  // ==== src/golf/impressions.js ====
  // ---------- Impressions : cartes de pointage et affiches de voiturette ----------
  function imprimer(c, kind) {
    const tee = compTee(c), holes = c.course.holes, par = h => L.holePar(c.course, tee, h);
    const units = c.format === 'ryder' ? c.ryder.sessions.flatMap(s => s.matches.map(m => ({ titre: `${s.name || RY_COURT[s.type]}`, ps: [...m.a.map(id => ({ ...ryPlayer(c, id), camp: c.ryder.sides[0].name })), ...m.b.map(id => ({ ...ryPlayer(c, id), camp: c.ryder.sides[1].name }))], ph: null, dep: '' })))
      : c.format === 'tableau' ? (() => { const { main } = tbBrackets(c); const rd = main.rounds.find(r => r.ms.some(m => m.a && m.b && !m.res.winner)) || main.rounds[0]; return rd.ms.filter(m => m.a && m.b).map(m => ({ titre: rd.name, ps: [m.a, m.b], dep: '' })); })()
      : (c.teams || []).map((t, i) => { const r = compTeamResult(c, t, 0); return { titre: 'Équipe ' + (i + 1), ps: eff(c) === 'texas' ? t.p.map(p => ({ ...p, ph: null })) : r.ps, teamPh: eff(c) === 'texas' ? r.ph : null, dep: t.dep || '' }; });
    const fmt = esc(fmtName(c.format)) + (c.format === 'invite' ? ' · ' + ({ match: 'match play', stableford: 'Stableford', coups: 'en coups' })[c.jeu || 'match'] : '');
    const carte = u => {
      const row = (lab, f) => `<tr><th>${lab}</th>${holes.slice(0, 9).map((_, i) => `<td>${f(i + 1)}</td>`).join('')}<td class="s">${''}</td>${holes.slice(9).map((_, i) => `<td>${f(i + 10)}</td>`).join('')}<td class="s"></td><td class="s"></td></tr>`;
      const pts = (ph, h) => { const k = ph == null ? 0 : L.strokesOnHole(ph, holes[h - 1].si); return k ? '•'.repeat(Math.min(k, 3)) : ''; };
      return `<section class="carte"><header><b>${esc(c.name)}</b><span>${esc(u.titre)}${u.dep ? ' · départ ' + esc(u.dep) : ''}</span><span>${esc(c.course.name)} · tertre ${esc(c.tee)} · ${esc(dateLong(c.date))}</span><span>${fmt}${u.teamPh != null ? ' · hcp d’équipe ' + u.teamPh : ''}</span></header>
        <table><thead><tr><th>Trou</th>${holes.slice(0, 9).map((_, i) => `<th>${i + 1}</th>`).join('')}<th class="s">Aller</th>${holes.slice(9).map((_, i) => `<th>${i + 10}</th>`).join('')}<th class="s">Ret.</th><th class="s">Total</th></tr></thead><tbody>
        ${row('Normale', par)}${row('Hcp', h => holes[h - 1].si)}
        ${u.ps.map(p => row(`${esc(p.name)}${p.camp ? ` <small>${esc(p.camp)}</small>` : ''}${p.ph != null ? ` <small>(${p.ph})</small>` : ''}`, h => `<i>${pts(p.ph, h)}</i>`)).join('')}
        ${eff(c) === 'texas' && c.format !== 'ryder' && c.format !== 'tableau' ? row('Équipe', h => `<i>${pts(u.teamPh, h)}</i>`) + row('Départ de', () => '') : ''}
        </tbody></table><footer>Marqueur : ____________________ Joueur : ____________________ · Les points (•) sont les coups reçus.</footer></section>`;
    };
    const affiche = u => `<section class="affiche"><small>${esc(c.name)}</small><h1>${u.ps.map(p => esc(p.name)).join('<br>')}</h1><p>${esc(u.titre)}${u.dep ? ' · départ ' + esc(u.dep) : ''}</p><small>${esc(c.course.name)} · ${esc(dateLong(c.date))}</small></section>`;
    const css = `@page{size:${kind === 'affiches' ? 'letter landscape' : 'letter'};margin:12mm}body{font-family:Inter,Arial,sans-serif;color:#111;margin:0}
      .carte{page-break-inside:avoid;border:1.5px solid #222;border-radius:6px;padding:8px;margin:0 0 10mm}.carte header{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;margin-bottom:6px}.carte header b{font-size:14px;width:100%}
      .carte table{width:100%;border-collapse:collapse;font-size:11px;table-layout:fixed}.carte thead th:first-child,.carte tbody th{width:24%}.carte th,.carte td{border:1px solid #999;text-align:center;height:22px;padding:0 2px}.carte tbody th{text-align:left;white-space:nowrap;padding:0 4px;max-width:120px}.carte .s{background:#eee;width:30px}.carte i{font-style:normal;font-size:9px;vertical-align:top;float:right}.carte small{font-weight:400;color:#555}.carte footer{font-size:10px;margin-top:6px;color:#444}
      .affiche{page-break-after:always;height:170mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;border:3px solid #2D562B;border-radius:14px}.affiche h1{font-size:44px;line-height:1.15;margin:12px 0}.affiche p{font-size:22px;margin:0 0 10px}.affiche small{font-size:16px;color:#333}`;
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(c.name)} · ${kind === 'affiches' ? 'Affiches' : 'Cartes de pointage'}</title><style>${css}</style></head><body>${units.map(kind === 'affiches' ? affiche : carte).join('')}<script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`;
    const w = window.open('', '_blank'); if (!w) return toast('Permettez les fenêtres surgissantes pour imprimer.');
    w.document.open(); w.document.write(html); w.document.close();
  }

  function openComp(id) {
    if (S.unwatchComp) { S.unwatchComp(); S.unwatchComp = null; }
    S.comp = null; S.compTab = S.compTab || 'class'; S.confirmDelComp = false; S.compMatch = null; S.compRound = null;
    go('comp');
    // Pendant qu'on entre des scores, l'écran ne se redessine pas (on garderait la case active) ; le classement, lui, suit en direct
    S.unwatchComp = Store.watchComp(id, c => { const first = !S.comp; S.comp = c; if (!['comp', 'compTv'].includes(S.view)) return; if (!first && S.view === 'comp' && ((S.compTab || 'class') === 'score' || S.compMatch)) return; render(); });
  }
  const draftOf = c => ({ id: c.id, format: c.format || 'match', jeu: c.jeu || 'match', teamSize: c.teamSize, minDrives: c.minDrives, name: c.name, date: c.date, courseId: c.courseId, tee: c.tee, allowance: c.allowance, flights: c.flights,
    teams: JSON.parse(JSON.stringify(c.teams || [])), rounds: (c.rounds || []).map(r => ({ date: r.date, courseId: r.courseId, tee: r.tee })), ryder: c.ryder ? JSON.parse(JSON.stringify(c.ryder)) : undefined, tableau: c.tableau ? JSON.parse(JSON.stringify(c.tableau)) : undefined });

  Object.assign(bind, {
    compOrg(v) { bind.comps(v); },
    comps(v) {
      v.querySelectorAll('[data-comp]').forEach(b => b.onclick = () => openComp(b.dataset.comp));
      v.querySelectorAll('[data-go="comps"]').forEach(b => b.onclick = () => go('comps', { compLive: false }));
      v.querySelectorAll('[data-compnew]').forEach(n => n.onclick = () => go('compEdit', { compDraft: newCompDraft(n.dataset.compnew || 'match') }));
    },
    compEdit(v) {
      const d = S.compDraft; if (!d || !$('#cmFmt')) return;
      const val = s => { const e = $(s); return e ? e.value : null; };
      const sync = () => {
        d.name = val('#cmName'); d.date = val('#cmDate'); d.tee = val('#cmTee');
        if ($('#cmJeu')) d.jeu = val('#cmJeu');
        if ($('#cmSize')) d.teamSize = +val('#cmSize'); if ($('#cmMinDr')) d.minDrives = +val('#cmMinDr');
        if ($('#cmAllow')) d.allowance = +val('#cmAllow'); if ($('#cmFl')) d.flights = +val('#cmFl');
        v.querySelectorAll('[data-rdate]').forEach(i => { d.rounds[+i.dataset.rdate].date = i.value; });
        v.querySelectorAll('[data-rtee]').forEach(i => { d.rounds[+i.dataset.rtee].tee = i.value; });
        v.querySelectorAll('[data-cmn]').forEach(i => { const [a, b] = i.dataset.cmn.split('.'); d.teams[a].p[b].name = i.value.trim(); });
        v.querySelectorAll('[data-cmi]').forEach(i => { const [a, b] = i.dataset.cmi.split('.'); d.teams[a].p[b].index = i.value.trim(); });
        v.querySelectorAll('[data-cmdep]').forEach(i => { d.teams[+i.dataset.cmdep].dep = i.value.trim(); });
        v.querySelectorAll('[data-ryname]').forEach(i => { d.ryder.sides[+i.dataset.ryname].name = i.value.trim() || ['Rouges', 'Bleus'][+i.dataset.ryname]; });
        v.querySelectorAll('[data-ryn]').forEach(i => { const [k, j] = i.dataset.ryn.split('.'); d.ryder.sides[k].p[j].name = i.value.trim(); });
        v.querySelectorAll('[data-ryi]').forEach(i => { const [k, j] = i.dataset.ryi.split('.'); d.ryder.sides[k].p[j].index = i.value.trim(); });
        v.querySelectorAll('[data-msel]').forEach(i => { const [si, mi, side, q] = i.dataset.msel.split('.'); d.ryder.sessions[si].matches[mi][side][q] = i.value; });
        v.querySelectorAll('[data-tbn]').forEach(i => { d.tableau.entrants[+i.dataset.tbn].name = i.value.trim(); });
        v.querySelectorAll('[data-tbi]').forEach(i => { d.tableau.entrants[+i.dataset.tbi].index = i.value.trim(); });
        if ($('#tbSeed')) d.tableau.seeding = val('#tbSeed'); if ($('#tbConso')) d.tableau.consolation = $('#tbConso').checked;
      };
      // Nom choisi dans la liste du groupe : on reprend le dernier index connu de ce joueur
      v.querySelectorAll('[data-cmn],[data-ryn],[data-tbn]').forEach(i => i.addEventListener('change', () => { const last = (ls.get('pelland.lastPlayers', []) || []).find(p => p && L.norm(p.name || '') === L.norm(i.value)); const ix = i.nextElementSibling; if (last && last.index && ix && !ix.value) ix.value = last.index; }));
      $('#cmFmt').onchange = () => { sync(); const keep = { id: d.id, name: d.name, date: d.date, courseId: d.courseId, tee: d.tee }; const n = newCompDraft($('#cmFmt').value);
        const people = [...(d.teams || []).flatMap(t => t.p), ...((d.ryder || {}).sides || []).flatMap(s => s.p), ...((d.tableau || {}).entrants || [])].filter(p => p.name);
        Object.assign(d, n, keep, { name: n.name }); if (keep.id) d.name = keep.name;
        if (people.length && !['ryder', 'tableau'].includes(d.format)) { const k = teamSizeOf(d); d.teams = []; for (let i = 0; i < people.length; i += k) d.teams.push({ id: uid6(), dep: '', p: Array.from({ length: k }, (_, j) => people[i + j] ? { name: people[i + j].name, index: people[i + j].index } : { name: '', index: '' }) }); }
        if (people.length && d.format === 'tableau') d.tableau.entrants = people.map(p => ({ id: uid6(), name: p.name, index: p.index }));
        render(); };
      if ($('#cmJeu')) $('#cmJeu').onchange = () => { sync(); d.allowance = d.jeu === 'match' ? 90 : 85; if (d.jeu === 'match') d.rounds = []; render(); };
      $('#cmCourse').onchange = e => { sync(); d.courseId = e.target.value; const cc = S.courses.find(x => x.id === d.courseId); d.tee = ((cc && cc.tees[0]) || {}).name; render(); };
      v.querySelectorAll('[data-rcourse]').forEach(s => s.onchange = () => { sync(); const r = d.rounds[+s.dataset.rcourse]; r.courseId = s.value; const cc = S.courses.find(x => x.id === r.courseId); r.tee = ((cc && cc.tees[0]) || {}).name; render(); });
      if ($('#cmRoundAdd')) $('#cmRoundAdd').onclick = () => { sync(); const prev = d.rounds.length ? d.rounds[d.rounds.length - 1] : { date: d.date, courseId: d.courseId, tee: d.tee }; const nd = prev.date ? new Date(new Date(prev.date + 'T12:00').getTime() + 864e5).toISOString().slice(0, 10) : ''; d.rounds.push({ date: nd, courseId: prev.courseId, tee: prev.tee }); render(); };
      v.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => { sync(); d.rounds.splice(+b.dataset.rdel, 1); render(); });
      if ($('#cmAllow')) $('#cmAllow').onchange = () => { sync(); render(); };
      const resize = n => d.teams.forEach(t => { while (t.p.length < n) t.p.push({ name: '', index: '' }); t.p.length = n; });
      if ($('#cmSize')) $('#cmSize').onchange = () => { sync(); resize(d.teamSize); render(); };
      if ($('#cmAdd')) $('#cmAdd').onclick = () => { sync(); d.teams.push(blankTeam(teamSizeOf(d))); render(); };
      v.querySelectorAll('[data-cmdel]').forEach(b => b.onclick = () => { sync(); d.teams.splice(+b.dataset.cmdel, 1); render(); });
      v.querySelectorAll('[data-balance]').forEach(b => b.onclick = () => { sync(); balanceSheet(b.dataset.balance); });
      // Coupe Ryder
      v.querySelectorAll('[data-ryadd]').forEach(b => b.onclick = () => { sync(); d.ryder.sides[+b.dataset.ryadd].p.push({ id: uid6(), name: '', index: '' }); render(); });
      v.querySelectorAll('[data-rypop]').forEach(b => b.onclick = () => { sync(); const s = d.ryder.sides[+b.dataset.rypop], gone = s.p.pop(); d.ryder.sessions.forEach(x => x.matches = x.matches.filter(m => ![...m.a, ...m.b].includes(gone.id))); render(); });
      if ($('#rySessAdd')) $('#rySessAdd').onclick = () => { sync(); const type = val('#rySessType'), named = { ...d, ryder: { ...d.ryder, sides: d.ryder.sides.map(s => ({ ...s, p: s.p.filter(p => p.name) })) } };
        const ms = ryAutoMatches(named, type); if (!ms.length) return toast(type === 'simple' ? 'Nommez au moins un joueur dans chaque camp.' : 'Nommez au moins deux joueurs dans chaque camp.');
        const nType = d.ryder.sessions.filter(s => s.type === type).length; d.ryder.sessions.push({ id: uid6(), type, name: RY_COURT[type] + (nType ? ' ' + (nType + 1) : ''), matches: ms }); render(); };
      v.querySelectorAll('[data-sdel]').forEach(b => b.onclick = () => { sync(); d.ryder.sessions.splice(+b.dataset.sdel, 1); render(); });
      v.querySelectorAll('[data-sregen]').forEach(b => b.onclick = () => { sync(); const s = d.ryder.sessions[+b.dataset.sregen]; s.matches = ryAutoMatches({ ...d, ryder: { ...d.ryder, sides: d.ryder.sides.map(x => ({ ...x, p: x.p.filter(p => p.name) })) } }, s.type); render(); });
      // Tableau
      if ($('#tbAdd')) $('#tbAdd').onclick = () => { sync(); for (let i = 0; i < 4; i++) d.tableau.entrants.push({ id: uid6(), name: '', index: '' }); render(); };
      $('#cmCancel').onclick = () => d.id ? openComp(d.id) : go('comps', { compList: null });
      $('#cmSave').onclick = async () => {
        sync();
        if (!d.name.trim()) return toast('Donnez un nom à la compétition.');
        const course = S.courses.find(x => x.id === d.courseId) || S.courses[0];
        if (!course) return toast('Aucun terrain pour l’instant : demandez-en un dans Créer une partie.');
        const needIdx = p => parseIdx(p.index) == null ? toast(`Entrez l’index de ${p.name} (ex. 12,4).`) || true : false;
        let extra = {};
        if (d.format === 'ryder') {
          const sides = d.ryder.sides.map(s => ({ name: s.name, p: s.p.filter(p => p.name) }));
          if (sides.some(s => !s.p.length)) return toast('Chaque camp a besoin d’au moins un joueur.');
          for (const s of sides) for (const p of s.p) if (needIdx(p)) return;
          extra = { ryder: { sides, sessions: d.ryder.sessions.map(s => ({ ...s, matches: s.matches.filter(m => [...m.a, ...m.b].every(id => sides.some(x => x.p.some(p => p.id === id)))) })) }, teams: [] };
        } else if (d.format === 'tableau') {
          const E = d.tableau.entrants.filter(e => e.name);
          if (E.length < 3) return toast('Il faut au moins 3 joueurs dans le tableau.');
          for (const p of E) if (needIdx(p)) return;
          const old = S.comp && d.id ? S.comp.tableau || {} : {};
          const order = d.tableau.seeding === 'tirage' ? ((old.order || []).length && E.every(e => (old.order || []).includes(e.id)) ? old.order : E.map(e => e.id).sort(() => Math.random() - 0.5)) : null;
          extra = { tableau: { entrants: E, seeding: d.tableau.seeding, consolation: !!d.tableau.consolation, manual: old.manual || {}, ...(order ? { order } : {}) }, teams: [] };
        } else {
          const teams = d.teams.filter(t => t.p.some(p => p.name));
          for (const t of teams) for (const p of t.p) { if (!p.name) return toast(`Chaque équipe a besoin de ${t.p.length} joueurs.`); if (needIdx(p)) return; }
          if (teams.length < 2) return toast('Il faut au moins deux équipes.');
          const rounds = (['coups', 'stableford', 'texas', 'scramble'].includes(d.format) || d.format === 'invite' && d.jeu !== 'match') ? d.rounds.map(r => { const cc = S.courses.find(x => x.id === r.courseId) || course; return { date: r.date || d.date, courseId: cc.id, course: JSON.parse(JSON.stringify(cc)), tee: r.tee || (cc.tees[0] || {}).name }; }) : [];
          extra = { teams, rounds };
        }
        const c = { ...(d.id ? S.comp : {}), id: d.id || Date.now().toString(36), groupId: Store.gid, kind: d.format === 'invite' ? 'membre-invite' : d.format === 'ryder' ? 'ryder' : d.format === 'tableau' ? 'tableau' : 'membre-membre', format: d.format || 'match',
          jeu: d.format === 'invite' ? (d.jeu || 'match') : null, name: d.name.trim(), date: d.date, ...(d.periode ? { periode: d.periode } : {}), courseId: course.id, course: JSON.parse(JSON.stringify(course)), tee: d.tee, allowance: d.allowance, flights: d.flights,
          teamSize: ['texas', 'scramble'].includes(d.format) ? (d.format === 'scramble' ? 4 : d.teamSize || 4) : 2, minDrives: d.format === 'texas' ? (d.minDrives == null ? 3 : d.minDrives) : d.format === 'scramble' ? 0 : null,
          by: ls.get('pelland.me', '') || '', createdAt: (S.comp && d.id && S.comp.createdAt) || Date.now(), ...extra };
        try { await Store.saveComp(c); S.compList = null;
          // Préparée depuis une invitation : la date montre « Voir la compétition »
          if (!d.id && d.offre) { const o = (S.offres || []).find(x => x.id === d.offre.id), cartes = { ...((o || {}).cartes || {}), [d.offre.dt]: c.id };
            Store.saveOffre({ id: d.offre.id, groupId: d.offre.groupId, cartes }, true).then(() => { if (o) o.cartes = cartes; }).catch(() => { }); }
          openComp(c.id); toast(d.id ? 'Compétition modifiée.' : 'Compétition créée.');
          if (!d.id) Push.notify({ title: 'Nouvelle compétition : ' + c.name, body: `${c.course.name}, ${dateLong(c.date)}. Suivez le classement en direct.`, url: './', tag: 'comp-' + c.id }); } catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    },
    comp(v) {
      v.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => { S.compTab = b.dataset.ctab; S.compMatch = null; render(); });
      v.querySelectorAll('[data-cround]').forEach(b => b.onclick = () => { S.compRound = b.dataset.cround === 'total' ? null : +b.dataset.cround; render(); });
      const sel = v.querySelector('#cmTeamSel'); if (sel) sel.onchange = () => { S.compTeam = sel.value; render(); };
      const ed = v.querySelector('[data-cedit]'); if (ed) ed.onclick = () => go('compEdit', { compDraft: draftOf(S.comp) });
      const dl = v.querySelector('[data-cdel]'); if (dl) dl.onclick = () => { S.confirmDelComp = true; render(); };
      const dok = v.querySelector('[data-cdelok]'); if (dok) dok.onclick = async () => { if (!canOrganize() || !isProprio()) return toast('Seul l’organisateur peut effacer une compétition.'); try { await Store.deleteComp(S.comp.id); if (S.unwatchComp) { S.unwatchComp(); S.unwatchComp = null; } go('comps', { compList: null }); toast('Compétition effacée.'); } catch (e) { toast('Impossible : ' + e.message); } };
      const tv = v.querySelector('[data-tv]'); if (tv) tv.onclick = () => { go('compTv'); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } };
      v.querySelectorAll('[data-print]').forEach(b => b.onclick = () => imprimer(S.comp, b.dataset.print));
      v.querySelectorAll('[data-mscore]').forEach(b => b.onclick = () => { S.compMatch = b.dataset.mscore; render(); window.scrollTo(0, 0); });
      const mb = v.querySelector('[data-mback]'); if (mb) mb.onclick = () => { S.compMatch = null; render(); };
      // Gagnant d'un match du tableau indiqué par l'organisateur
      v.querySelectorAll('[data-tbw]').forEach(s => s.onchange = async () => {
        const c = S.comp, k = s.dataset.tbw, man = { ...(c.tableau.manual || {}) };
        if (s.value) man[k] = { w: s.value, txt: 'Gagné' }; else delete man[k];
        c.tableau = { ...c.tableau, manual: man }; render();
        try { await Store.setCompField(c.id, 'tableau.manual', man); } catch (e) { toast('Non enregistré : ' + e.message); }
      });
      // Pointage d'un match (Coupe Ryder, tableau) : [scores des joueurs], mis à jour sur place
      const msAll = [...v.querySelectorAll('[data-ms]')];
      msAll.forEach((inp, k) => inp.addEventListener('input', () => { const x = inp.value.trim(); if ((x.length === 1 && x !== '1') || x.length === 2) { const nx = msAll[k + 1]; if (nx) nx.focus(); } }));
      msAll.forEach(inp => inp.onchange = async () => {
        const [key, h, i] = inp.dataset.ms.split('.'), c = S.comp, raw = inp.value.trim(), val = raw === '' ? null : parseInt(raw, 10);
        if (raw !== '' && !(val >= 1 && val <= 15)) { toast('Score invalide.'); inp.value = ''; return; }
        const n = v.querySelectorAll(`[data-ms^="${key}.${h}."]`).length, cur = ((c.scores || {})[key] || {})[h] || [], arr = Array.from({ length: n }, (_, j) => cur[j] == null ? null : cur[j]); arr[+i] = val;
        c.scores = c.scores || {}; c.scores[key] = c.scores[key] || {}; c.scores[key][h] = arr;
        const sm = v.querySelector('.cm-sum b'); const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.ms : null;
        try { await Store.setCompScore(c.id, key, +h, arr); } catch (e) { toast('Score non enregistré : ' + e.message); }
        render(); if (keep) { const el = document.querySelector(`[data-ms="${keep}"]`); if (el) el.focus(); }
        void sm;
      });
      // Texas scramble : score de l'équipe et départ choisi, enregistrés ensemble [score, joueur]
      const R = () => Math.min(S.compRound || 0, nRounds(S.comp) - 1);
      const tidOf = c => S.compTeam && c.teams.find(t => t.id === S.compTeam) ? S.compTeam : c.teams[0].id;
      const txSave = async h => {
        const c = S.comp, tid = tidOf(c), t = c.teams.find(x => x.id === tid), key = skey(t, R());
        const gi = v.querySelector(`[data-tx="${h}"]`), di = v.querySelector(`[data-td="${h}"]`), raw = gi.value.trim(), g = raw === '' ? null : parseInt(raw, 10);
        if (raw !== '' && !(g >= 1 && g <= 15)) { toast('Score invalide.'); gi.value = ''; return; }
        const arr = [g, di.value === '' ? null : +di.value];
        c.scores = c.scores || {}; c.scores[key] = c.scores[key] || {}; c.scores[key][h] = arr;
        const r = compTeamResult(c, t, R()), hh = r.holes[h - 1];
        const cell = gi.closest('tr').querySelector('.cm-best'); cell.textContent = hh.best == null ? '' : hh.best; cell.classList.toggle('under', hh.best != null && hh.best < hh.par);
        const sm = v.querySelector('.cm-sum'); if (sm) sm.innerHTML = sumHtml(c, r);
        const dr = v.querySelector('.tx-drv'); if (dr) dr.innerHTML = 'Départs : ' + drivesTxt(c, r) + (c.minDrives ? ` (minimum ${c.minDrives} chacun)` : '');
        try { await Store.setCompScore(c.id, key, h, arr); } catch (e) { toast('Score non enregistré : ' + e.message); }
      };
      v.querySelectorAll('[data-tx]').forEach(i => { i.onchange = () => txSave(+i.dataset.tx); i.addEventListener('input', () => { const x = i.value.trim(); if ((x.length === 1 && x !== '1') || x.length === 2) { const s2 = v.querySelector(`[data-td="${i.dataset.tx}"]`); if (s2) s2.focus(); } }); });
      v.querySelectorAll('[data-td]').forEach(s2 => s2.onchange = () => { txSave(+s2.dataset.td); const nx = v.querySelector(`[data-tx="${+s2.dataset.td + 1}"]`); if (nx) nx.focus(); });
      const all = [...v.querySelectorAll('[data-cms]')];
      all.forEach((inp, k) => inp.addEventListener('input', () => { const x = inp.value.trim(); if ((x.length === 1 && x !== '1') || x.length === 2) { const nx = all[k + 1]; if (nx) nx.focus(); } }));
      all.forEach(inp => {
        inp.onchange = async () => {
          const [h, i] = inp.dataset.cms.split('.').map(Number), c = S.comp, tid = tidOf(c), t = c.teams.find(x => x.id === tid), key = skey(t, R());
          const raw = inp.value.trim(), val = raw === '' ? null : parseInt(raw, 10);
          if (raw !== '' && !(val >= 1 && val <= 15)) { toast('Score invalide.'); inp.value = ''; return; }
          const cur = ((c.scores || {})[key] || {})[h] || [null, null], arr = [cur[0] == null ? null : cur[0], cur[1] == null ? null : cur[1]]; arr[i] = val;
          c.scores = c.scores || {}; c.scores[key] = c.scores[key] || {}; c.scores[key][h] = arr;
          // Mise à jour sur place (sans redessiner l'écran, pour ne pas perdre la case où l'on tape)
          const r = compTeamResult(c, t, R()), hh = r.holes[h - 1];
          const cell = inp.closest('tr').querySelector('.cm-best'); cell.textContent = hh.best == null ? '' : hh.best; cell.classList.toggle('under', hh.best != null && hh.best < hh.par);
          if (eff(c) === 'stableford') cell.innerHTML = hh.best == null ? '' : `${hh.best}<small>${hh.sp} pt${hh.sp > 1 ? 's' : ''}</small>`;
          const sm = v.querySelector('.cm-sum'); if (sm) sm.innerHTML = sumHtml(c, r);
          try { await Store.setCompScore(c.id, key, h, arr); } catch (e) { toast('Score non enregistré : ' + e.message); }
        };
      });
    },
    compTv(v) {
      const q = v.querySelector('[data-tvquit]'); if (q) q.onclick = () => { try { document.fullscreenElement && document.exitFullscreen(); } catch (e) { } go('comp'); };
      // Les classes défilent toutes les 12 secondes si elles dépassent l'écran
      clearInterval(S.tvTimer); const body = v.querySelector('.tv-body');
      S.tvTimer = setInterval(() => { if (S.view !== 'compTv') return clearInterval(S.tvTimer); if (!body || body.scrollHeight <= body.clientHeight + 4) return; body.scrollTop = body.scrollTop + body.clientHeight >= body.scrollHeight - 4 ? 0 : body.scrollTop + body.clientHeight * 0.85; }, 12000);
    }
  });
  // ==== src/commun/textos-push.js ====
  const SMS_API = MARQUE.api + '/api/sms';
  // Bêta (beta.lefanion.ai, demande de Francois, 7 décembre 2026) : rien ne part pour vrai. Textos, notifications et
  // partages sont simulés ; l'app dit ce qui serait parti. Les données (réponses, pointages…) restent les vraies.
  const BETA = /^beta\./.test(location.hostname);
  const simule = (quoi) => toast('Bêta : ' + quoi + ' simulé, rien n’est parti.');
  // Comptes gratuits (demande de Francois, 7 décembre 2026) : chaque texto ou notification qu'un joueur au compte gratuit reçoit
  // l'invite à prendre le forfait Participant. On envoie deux versions : la normale, et celle avec la ligne du forfait.
  function lignePayant() { const l = !SPORT.ouvert && SPORT.offre && SPORT.offre.lignes.find(x => x.nom === NF('participant')); return l ? `Ton compte est gratuit. Profil, résultats, gains et enjeux : forfait ${NF('participant')}, ${l.prix}.` : ''; }
  function joueursGratuits() {
    if (typeof forfaitJoueur !== 'function') return [];
    const vus = new Set(), tous = [...(S.bank || []), ...(S.players || [])].filter(p => p && !vus.has(p.id) && vus.add(p.id));
    return tous.filter(p => p.id !== meId() && forfaitJoueur(p) === 'gratuit');
  }
  const dix = n => String(n || '').replace(/\D/g, '').slice(-10);
  // =====================================================================
  // Notifications de l'app (Web Push) : gratuites, envoyées par le serveur Fanion aux membres abonnés du groupe
  // =====================================================================
  const PUSH_API = MARQUE.api + '/api/push', PUSH_KEY = 'BOTntJP973w0RiGfVtYr4Lh2Edy0_GwQeqtkp4tLXHez-BEiVKdv0DiBHlKY-0WgPi6zOGeKhdbbBmrH6s_JXzU';
  const Push = {
    supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
    // iPhone : les notifications n'existent que pour l'app ajoutée à l'écran d'accueil
    needsInstall() { return /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || (matchMedia && matchMedia('(display-mode: standalone)').matches)); },
    perm() { return 'Notification' in window ? Notification.permission : 'unsupported'; },
    async sub() { try { const r = await navigator.serviceWorker.ready; return await r.pushManager.getSubscription(); } catch (e) { return null; } },
    key() { const s = PUSH_KEY.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); },
    // Abonnement du téléphone avec la clé actuelle (un ancien abonnement fait avec une autre clé est refait)
    async abonner(reg) {
      let sub = await reg.pushManager.getSubscription();
      if (sub) {
        try { const k = sub.options && sub.options.applicationServerKey; const a = k ? new Uint8Array(k) : null, b = this.key(); if (!a || a.length !== b.length || a.some((x, i) => x !== b[i])) { await sub.unsubscribe(); sub = null; } } catch (e) { }
      }
      return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.key() });
    },
    // Abonne ce téléphone ; un document par groupe du compte (subs/<uid>_<groupe>)
    async enable() {
      if (!this.supported()) throw new Error(this.needsInstall() ? 'Ajoute d’abord l’app à ton écran d’accueil.' : 'Ce navigateur ne reçoit pas les notifications.');
      const p = await Notification.requestPermission();
      if (p !== 'granted') throw new Error('Notifications refusées. Tu peux les permettre dans les réglages du téléphone.');
      const reg = await navigator.serviceWorker.ready;
      const sub = await this.abonner(reg);
      await this.save(sub);
      ls.set('pelland.push', 1);
    },
    async save(sub) {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      let mine = []; try { mine = await Store.myPlayers(); } catch (e) { }
      if (!mine.length && meId()) mine = [{ id: meId(), groupId: Store.gid }];
      const js = sub ? JSON.stringify(sub) : '';
      // Groupes quittés : leur abonnement est retiré (on ne reçoit plus rien d'un groupe dont on n'est plus membre)
      const avant = ls.get('pelland.push.groupes', []), maintenant = mine.map(p => p.groupId || 'pelland');
      for (const g of avant.filter(g => !maintenant.includes(g))) { try { await Store.deletePushSub(g); } catch (e) { } }
      ls.set('pelland.push.groupes', maintenant);
      for (const p of mine) { const g = p.groupId || 'pelland'; try { await Store.savePushSub(g, p.id, js, js ? 'actif' : (this.etatAct || 'a_activer')); } catch (e) { console.warn('abonnement', g, e.message); } }
    },
    async disable() {
      const sub = await this.sub(); if (sub) { try { await sub.unsubscribe(); } catch (e) { } }
      ls.set('pelland.push', 0);
      if (Store.mode !== 'cloud' || !Store.uid) return;
      let mine = []; try { mine = await Store.myPlayers(); } catch (e) { }
      const gs = new Set(mine.map(p => p.groupId || 'pelland').concat([Store.gid]));
      for (const g of gs) { try { await Store.deletePushSub(g); } catch (e) { } }
    },
    // Garde l'abonnement à jour (nouveau groupe, abonnement renouvelé par le navigateur)
    // Membre d'un groupe = notifications actives : dès que le téléphone les permet, l'abonnement est (re)fait sans rien demander
    // État vu par l'organisateur (Joueurs) : actif, bloque, a_activer, a_installer, non_supporte
    etat() { return !this.supported() ? (this.needsInstall() ? 'a_installer' : 'non_supporte') : this.perm() === 'denied' ? 'bloque' : this.perm() === 'granted' ? 'actif' : 'a_activer'; },
    async signaler() {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      const e = this.etat(); if (e === 'actif' || ls.get('pelland.push.etat', '') === e + ':' + Store.gid) return;
      this.etatAct = e; try { await this.save(null); ls.set('pelland.push.etat', e + ':' + Store.gid); } catch (x) { }
    },
    async refresh() {
      if (this.perm() !== 'granted' || !this.supported()) return this.signaler();
      if (Store.mode !== 'cloud' || !Store.uid) return;
      try {
        const reg = await navigator.serviceWorker.ready;
        const s = await this.abonner(reg);
        await this.save(s); ls.set('pelland.push', 1); ls.set('pelland.push.etat', '');
      } catch (e) { this.etatAct = 'a_activer'; }
    },
    on() { return this.perm() === 'granted' && !!ls.get('pelland.push', 0); },
    // Avertit les membres du groupe (sauf soi) ; playerIds = seulement ces joueurs
    async notify(data) {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      const ligne = lignePayant(), gr = ligne && !data.sauf ? joueursGratuits().map(p => p.id).filter(id => !data.playerIds || data.playerIds.includes(id)) : [];
      if (gr.length) {
        const autres = data.playerIds ? data.playerIds.filter(id => !gr.includes(id)) : null;
        if (!autres || autres.length) await this.notify({ ...data, sauf: gr });
        return this.notify({ ...data, playerIds: gr, sauf: [], body: ((data.body || '') + ' ' + ligne).trim() });
      }
      if (BETA) return simule(data.sauf && !data.sauf.length ? 'avis avec le forfait Participant aux comptes gratuits' : 'avis aux membres');
      try { const tok = await Store.token(); await fetch(PUSH_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ groupId: Store.gid, ...data }) }); } catch (e) { console.warn('notification', e.message); }
    }
  };
  function pushCard() {
    if (Store.needLogin || Store.mode !== 'cloud') return '';
    if (Push.on()) return '';
    const bloque = Push.perm() === 'denied';
    const install = Push.needsInstall();
    if (!install && !Push.supported()) return '';
    return `<section class="card push-card"><span class="push-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.4A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.6L18 12.6V9a6 6 0 0 0-6-6z" fill="currentColor"/><path d="M9.5 19a2.5 2.5 0 0 0 5 0" fill="currentColor"/></svg></span>
      <div><h3>Active les notifications du groupe</h3><p>Elles sont obligatoires pour les membres : nouvelles dates, rappels, début des parties et résultats. Elles restent actives tant que tu es dans le groupe.</p>
      ${bloque ? '<p class="note"><b>Elles sont bloquées sur ce téléphone.</b> Permets-les dans les réglages : iPhone, Réglages → Notifications → ' + APP + ' ; Android, appui long sur l’icône ' + MARQUE.duNom + ' → Infos sur l’appli → Notifications. Puis rouvre l’app.</p>'
        : `<div class="row">${install ? '<button class="btn small" data-onbact="ecran" type="button">Ajouter l’app à l’écran d’accueil</button>' : '<button class="btn small" data-pushon type="button">Activer les notifications</button>'}</div>`}
      ${install ? '<p class="note">Sur iPhone, les notifications fonctionnent une fois l’app ajoutée à l’écran d’accueil. Ouvre-la ensuite par son icône.</p>' : ''}</div></section>`;
  }
  document.addEventListener('click', async e => {
    const t = e.target.closest && e.target.closest('[data-pushon]'); if (!t) return;
    e.preventDefault();
    t.disabled = true;
    try { await Push.enable(); toast('Notifications activées.'); } catch (x) { toast(x.message); Push.signaler(); }
    render();
  });

  async function smsService() {
    if (S.smsReady != null) return S.smsReady;
    try { const r = await fetch(SMS_API + '/status'); S.smsReady = r.ok && !!(await r.json()).ready; } catch (e) { S.smsReady = false; }
    return S.smsReady;
  }
  async function openSms(nums, text, version) {
    nums = (nums || []).filter(Boolean);
    // Comptes gratuits : leur texto porte la ligne du forfait Participant (envoi automatique seulement : Messages n'ouvre qu'un texto)
    const ligne = !version && lignePayant(), gr = ligne ? new Set(joueursGratuits().map(p => dix(p.phone)).filter(Boolean)) : new Set();
    const aGr = nums.filter(n => gr.has(dix(n)));
    if (aGr.length && (BETA || (Store.mode === 'cloud' && await smsService()))) {
      const autres = nums.filter(n => !gr.has(dix(n)));
      if (autres.length) await openSms(autres, text, 'normal');
      return openSms(aGr, text + '\n\n' + ligne, 'gratuit');
    }
    if (BETA && version === 'gratuit') return simule(`texto avec le forfait Participant à ${nums.length} compte${nums.length > 1 ? 's' : ''} gratuit${nums.length > 1 ? 's' : ''}`);
    if (BETA) return simule(`texto à ${nums.length || 'aucun'} joueur${nums.length > 1 ? 's' : ''}`);
    if (Store.mode === 'cloud' && nums.length && await smsService()) {
      try {
        const tok = await Store.token();
        const r = await fetch(SMS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ to: nums, text }) });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.sent) { toast(`Texto envoyé à ${d.sent} joueur${d.sent > 1 ? 's' : ''}${(d.failed || []).length ? ` · ${d.failed.length} non envoyé${d.failed.length > 1 ? 's' : ''}` : ''}.`); return; }
        toast('Envoi automatique impossible' + (d.error ? ' : ' + d.error : '') + '. Messages s’ouvre à la place.');
      } catch (e) { }
    }
    openSmsApp(nums, text);
  }
  function openSmsApp(nums, text) {
    if (BETA) return simule('texto');
    const body = encodeURIComponent(text), ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
    const url = ios ? `sms:/open?addresses=${nums.join(',')}&body=${body}` : `sms:${nums.join(',')}?body=${body}`;
    window.__lastSms = url; (window.top || window).location.href = url;
  }
  // ==== src/commun/caddie.js ====
  // ---------------- Le Caddie : l'agent qui répond aux questions (API Claude, par le serveur Fanion) ----------------
  const CADDIE_API = MARQUE.api + '/api/caddie';
  const SCREENS = SPORT.ecrans;
  let caddieReady = null;
  async function caddieStatus() {
    if (caddieReady !== null) return caddieReady;
    try { const r = await fetch(CADDIE_API + '/status'); caddieReady = !!(await r.json()).ready; } catch (e) { caddieReady = false; }
    return caddieReady;
  }
  function caddieMsg(m) {
    let t = String(m.content || ''), go = null;
    t = t.replace(/\[\[ecran:([a-z]+)\]\]/g, (x, k) => { if (SCREENS[k]) go = k; return ''; }).trim();
    const html = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    return `<div class="cad-msg ${m.role === 'assistant' ? 'bot' : 'me'}">${html}${go && m.role === 'assistant' ? `<button class="btn small cad-go" data-cadgo="${go}" type="button">Aller à : ${SCREENS[go]}</button>` : ''}</div>`;
  }
  // q (facultatif) : une question envoyée tout de suite (ex. l’écran Règles)
  async function openCaddie(q) {
    S.caddie = S.caddie || [{ role: 'assistant', content: `Bonjour${firstName(ls.get('pelland.me', '')) ? ' ' + firstName(ls.get('pelland.me', '')) : ''} ! Moi, c’est ${MARQUE.personnage}, ${MARQUE.role}. ${SPORT.leoAccueil}` }];
    const ready = Store.mode === 'cloud' && await caddieStatus();
    const draw = sh => {
      sh.innerHTML = `<div class="cad-id"><span class="cad-av" aria-hidden="true">${window.CaddieGuide ? CaddieGuide.avatar() : ''}</span><div><h3>${MARQUE.personnage}</h3><p class="note">${MARQUE.roleMaj}. Pose ta question sur l’app.</p></div></div>
        <div class="cad-log" id="cadLog">${S.caddie.map(caddieMsg).join('')}${S.caddieBusy ? '<div class="cad-msg bot busy">…</div>' : ''}</div>
        ${ready ? `<form class="cad-form" id="cadForm"><input id="cadIn" type="text" placeholder="Ta question" autocomplete="off" ${S.caddieBusy ? 'disabled' : ''}><button class="btn small" type="submit" ${S.caddieBusy ? 'disabled' : ''}>Envoyer</button></form>
          ${S.caddie.length < 2 ? `<div class="cad-sugg">${SPORT.questionsLeo.map(q => `<button class="chip" data-cadq="${esc(q)}" type="button">${esc(q)}</button>`).join('')}</div>` : ''}`
        : '<p class="note">' + MARQUE.personnage + ' arrive bientôt. En attendant, écris-nous : nous répondons rapidement.</p>'}
        ${window.CaddieGuide && !Store.needLogin ? '<p class="note cad-visite"><button class="linkbtn" data-leovisite type="button">Revoir la visite avec ' + MARQUE.personnage + '</button> · <button class="linkbtn" data-idee type="button">Proposer une idée à l’équipe</button></p>' : ''}
        <div class="sheet-actions"><a class="btn ghost" href="${caddieMail()}">Écrire à l’équipe</a><button class="btn ghost" data-close type="button">Fermer</button></div>`;
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-cadgo]').forEach(b => b.onclick = () => { closeSheet(); go(b.dataset.cadgo); });
      sh.querySelectorAll('[data-cadq]').forEach(b => b.onclick = () => ask(b.dataset.cadq, sh));
      const vis = sh.querySelector('[data-leovisite]'); if (vis) vis.onclick = () => { closeSheet(); setTimeout(leoVisite, 200); };
      const f = sh.querySelector('#cadForm'); if (f) f.onsubmit = e => { e.preventDefault(); const v = sh.querySelector('#cadIn').value.trim(); if (v) ask(v, sh); };
      const log = sh.querySelector('#cadLog'); if (log) log.scrollTop = log.scrollHeight;
      const i = sh.querySelector('#cadIn'); if (i && !S.caddieBusy) setTimeout(() => i.focus(), 50);
    };
    const ask = async (q, sh) => {
      S.caddie.push({ role: 'user', content: q }); S.caddieBusy = true; draw(sh);
      try {
        const tok = await Store.token();
        const r = await fetch(CADDIE_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ messages: S.caddie.slice(1) }) });
        const d = await r.json().catch(() => ({}));
        S.caddie.push({ role: 'assistant', content: r.ok && d.text ? d.text : (d.error || 'Je n’ai pas pu répondre.') + ' Tu peux écrire à l’équipe avec le bouton ci-dessous.' });
      } catch (e) { S.caddie.push({ role: 'assistant', content: 'Pas de réseau pour l’instant. Réessaie dans un moment.' }); }
      S.caddieBusy = false; if (!$('#sheetWrap').hidden) draw(sh);
    };
    openSheet('', sh => { draw(sh); if (q && ready && !S.caddieBusy) ask(String(q).slice(0, 400), sh); });
  }
  function caddieMail() {
    const conv = (S.caddie || []).slice(1).map(m => (m.role === 'user' ? 'Moi : ' : MARQUE.personnage + ' : ') + m.content.replace(/\[\[ecran:[a-z]+\]\]/g, '')).join('\n\n');
    const body = `${SG() ? 'Organisateur' : 'Groupe'} : ${groupName()}\nJoueur : ${ls.get('pelland.me', '') || ''}\n\n${conv ? 'Ma conversation avec ' + MARQUE.personnage + ', ' + MARQUE.leRole + ' :\n\n' + conv + '\n\n' : ''}Ma question :\n`;
    return 'mailto:' + MARQUE.courriel + '?subject=' + encodeURIComponent(APP + ' – question') + '&body=' + encodeURIComponent(body.slice(0, 1800));
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-caddie]'); if (t) { e.preventDefault(); openCaddie(); } });
  // ==== src/commun/leo.js ====
  // ---------------- Samuel, le caddie en personne : visage dans le coin, salut à l'arrivée, visite guidée ----------------
  let leo = null;
  const LEO_CACHE = ['game', 'setup', 'compEdit', 'comp', 'compTv', 'offre', 'login', 'join', 'jeuEdit', 'course'];   // écrans de saisie : on ne cache rien
  const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssSet = k => { try { sessionStorage.setItem(k, '1'); } catch (e) { } };
  const visiteKey = () => 'fanion.leo.visite.' + (Store.uid || meId() || '');
  function leoApres() {
    if (!window.CaddieGuide) return;
    const off = Store.needLogin || !meId() || LEO_CACHE.includes(S.view) || !aParticipant();   // Samuel vient avec le forfait Participant
    if (off) { if (leo) leo.cacher(true); return; }
    if (!leo) leo = CaddieGuide.presence({ surFace: () => openCaddie(), label: 'Parler à ' + MARQUE.personnage + ', ' + MARQUE.role });
    leo.cacher(false);
    document.body.classList.add('avec-leo');
    if (S.view !== 'home' || document.getElementById('welcome') || document.querySelector('.cd-fond')) return;
    // Première fois : la visite (propriétaire et organisateurs ; les participants ont leur accueil) ; sinon un mot à chaque ouverture
    if (canOrganize() && !ls.get(visiteKey(), 0)) { ls.set(visiteKey(), Date.now()); setTimeout(leoVisite, 600); return; }
    // Un compte joueur (si le sport a sa visite) : le concept et ce qu'il peut faire, puis bâtir son profil
    if (!canOrganize() && SPORT.visiteJoueur && !ls.get(visiteKey(), 0)) { ls.set(visiteKey(), Date.now()); setTimeout(leoVisiteJoueur, 600); return; }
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
  // ==== src/golf/pointage.js ====
  async function textPlayers(g) {
    const me = L.norm(ls.get('pelland.me', '') || '');
    const inGame = new Set(g.players.map(p => L.norm(p.name)));
    let others = [];
    try { others = (await Store.listGames()).filter(x => x.id !== g.id && x.status !== 'terminée' && Math.abs((x.createdAt || 0) - Date.now()) < 36 * 3600e3); } catch (e) { }
    const whereOf = n => { const o = others.find(x => x.players.some(p => L.norm(p.name) === n)); return o ? `Joue avec ${o.players.filter(p => L.norm(p.name) !== n).map(p => p.name.split(' ')[0]).join(', ')}` : ''; };
    const lib = (S.players || []).filter(p => L.norm(p.name) !== me);
    const rows = lib.map(p => ({ p, n: L.norm(p.name), on: inGame.has(L.norm(p.name)), where: inGame.has(L.norm(p.name)) ? '' : whereOf(L.norm(p.name)) }));
    rows.sort((a, b) => (b.on - a.on) || ((!!b.where) - (!!a.where)) || a.p.name.localeCompare(b.p.name, 'fr'));
    const msg = { text: smsSummary(g) };
    const draw = sh => {
      const sel = rows.filter(r => r.on), noPh = sel.filter(r => !r.p.phone);
      const item = (r, k) => `<label class="imp-row"><input type="checkbox" data-tp="${k}" ${r.on ? 'checked' : ''}><span><b>${esc(r.p.name)}</b><small>${r.p.phone ? esc(fmtPhone(r.p.phone)) : 'Pas de numéro complet'}${r.where ? ' · ' + esc(r.where) : ''}</small></span></label>`;
      const idx = r => rows.indexOf(r);
      const mine = rows.filter(r => inGame.has(r.n)), rest = rows.filter(r => !inGame.has(r.n));
      sh.innerHTML = `<h3>Texto</h3>
        <p class="note" style="margin:0 0 4px">Joueurs de cette partie</p><div class="imp-list">${mine.map(r => item(r, idx(r))).join('') || '<p class="note" style="padding:10px">—</p>'}</div>
        ${rest.length ? `<details class="tp-more" ${rest.some(r => r.on) ? 'open' : ''}><summary>Ajouter un joueur d’une autre partie</summary><div class="imp-list">${rest.map(r => item(r, idx(r))).join('')}</div></details>` : ''}
        <label>Message<textarea id="tpMsg" rows="5">${esc(msg.text)}</textarea></label>
        ${noPh.length ? `<p class="warn" style="margin:6px 0">Pas de numéro complet pour ${esc(noPh.map(r => r.p.name).join(', '))} : ajoutez-le dans Joueurs.</p>` : ''}
        <div class="row"><button class="btn small" id="tpGo" type="button" ${sel.some(r => r.p.phone) ? '' : 'disabled'}>Envoyer le texto (${sel.filter(r => r.p.phone).length})</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`;
      sh.querySelector('#tpMsg').oninput = e => { msg.text = e.target.value; };
      sh.querySelectorAll('[data-tp]').forEach(c => c.onchange = () => { rows[+c.dataset.tp].on = c.checked; draw(sh); });
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#tpGo').onclick = () => {
        const nums = rows.filter(r => r.on && r.p.phone).map(r => r.p.phone);
        closeSheet(); openSms(nums, msg.text);
      };
    };
    openSheet('', sh => draw(sh));
  }
  // Détail d'un trou (en touchant la ligne de calcul sous le trou)
  function holeDetail(h) {
    const g = S.game; if (!g) return;
    if (isAlt(g)) return holeDetailNeuf(g, h);
    const ih = L.holeInfo(g, h, 0), e = (g.events || {})[h] || {}, mult = L.holeMultiplier(g, h);
    const order = [...L.getTeams(g)[1], ...L.getTeams(g)[0]];
    const rows = order.map(pi => { const p = g.players[pi], s = L.getScore(g, h, pi), k = L.strokesOnHole(p.strokes, ih.si);
      return `<tr><td class="tc${teamOf(g, pi)}">${esc(p.name)}</td><td>${s == null ? '—' : s}</td><td>${k > 0 ? BALL.repeat(k) : k < 0 ? '○'.repeat(-k) : '—'}</td><td><b>${s == null ? '—' : s - k}</b></td></tr>`; }).join('');
    const lines = [];
    lines.push(`<b>Statut :</b> ${e.reroll ? 'Reroll (points ×4)' : (e.presses || []).length ? 'Press (points ×2)' : 'Normal'}`);
    const r = L.holePoints(g, h);
    if (r) {
      const v = 2 * r.mult, nm = a => a.map(i => esc(g.players[i].name)).join(' et '), tm = k => `<span class="tc${k}">les ${L.TEAMS[k]}</span>`;
      lines.push(`<b>Point plus bas :</b> ${r.low.team != null ? `${nm(r.low.players)}, net ${r.low.net} : ${v} points pour ${tm(r.low.team)}.` : `égalité au plus bas net (${r.low.net}), pas de points.`}`);
      lines.push(`<b>Point plus haut :</b> ${r.high.team != null ? `${nm(r.high.players)}, net ${r.high.net} : ${v} points pour ${tm(1 - r.high.team)}.` : `égalité au plus haut net (${r.high.net}), pas de points.`}`);
      if (mult > 1) lines.push(`<b>Multiplicateur :</b> ${mult === 4 ? 'reroll, points ×4' : 'press, points ×2'} (déjà compté ci-dessus).`);
    }
    const sk = L.describeSkin(g, h); if (sk) lines.push(`<b>Skin :</b> ${esc(sk)}`);
    const p3 = L.describePar3(g, h); if (p3) lines.push(`<b>Normale 3 :</b> ${esc(p3)}`);
    const hp = L.holeTotal(g, h); if (hp) lines.push(`<b>Résultat du trou :</b> <span class="tc0">Rouges ${hp[0]}</span> · <span class="tc1">Bleus ${hp[1]}</span>`);
    const cum = [0, 0]; for (let x = 1; x <= h; x++) { const t = L.holeTotal(g, x); if (t) { cum[0] += t[0]; cum[1] += t[1]; } }
    if (hp) lines.push(`<b>Après ce trou :</b> ${cum[0] === cum[1] ? 'égalité' : cum[0] > cum[1] ? `<span class="tc0">Rouges ${cum[0]}</span> · Bleus ${cum[1]}` : `<span class="tc1">Bleus ${cum[1]}</span> · Rouges ${cum[0]}`}`);
    openSheet(`<h3>Trou ${h}</h3><p class="note" style="margin-top:-8px">Normale ${ih.par} · Handicap ${ih.si}</p>
      <table class="detail-t"><thead><tr><th>Joueur</th><th>Brut</th><th>Coups</th><th>Net</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="detail-lines">${lines.map(l => `<p>${l}</p>`).join('')}</div>
      <p class="note">Calcul abrégé : ${esc(L.calcText(g, h).replace(/^ · /, ''))}</p>
      <div class="sheet-actions">${isOwner() ? '<button class="btn ghost" data-edithole type="button">Modifier le trou (press, reroll, skin)</button>' : ''}<button class="btn" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; const eh = sh.querySelector('[data-edithole]'); if (eh) eh.onclick = () => { closeSheet(); setTimeout(() => holeSheet(h), 50); }; });
  }
  function allScoresSheet(h) {
    const g = S.game, P = g.players;
    const vals = P.map((p, pi) => L.getScore(g, h, pi));
    const st0 = L.skinTeam(g, h);
    let skin = st0 == null ? undefined : st0; // undefined = pas encore dit ; -1 = pas de skin ; 0/1 = équipe
    let skinPlayer = ((g.events || {})[h] || {}).skinPlayer; if (skinPlayer === undefined) skinPlayer = null;
    const neuf = isAlt(g), T = neuf ? null : L.getTeams(g), order = neuf ? g.players.map((_, i) => i) : [...T[1], ...T[0]]; // Bleus puis Rouges
    const isWolf = L.formatOf(g) === 'wolf', wf = isWolf ? L.wolfOf(g, h) : -1;
    let wolf = isWolf ? (((g.events || {})[h] || {}).wolf || null) : null;
    const draw = () => {
      const sheet = $('#sheet');
      // tout joueur peut avoir la skin ; s'il ne fait pas la normale (brut), le point va à l'autre équipe
      const eligible = order.filter(pi => vals[pi] != null);
      if (skinPlayer != null && !eligible.includes(skinPlayer)) { skinPlayer = null; if (skin !== -1) skin = st0 == null ? undefined : st0; }
      const needSkin = (!neuf && vals.some(v => v != null) && skin === undefined) || (isWolf && vals.some(v => v != null) && !wolf);
      sheet.innerHTML = `<h3>Trou ${h} · normale ${L.holeInfo(g, h, 0).par}</h3>
        <div class="allscores">${order.map(pi => { const p = P[pi];
          const par = L.holeInfo(g, h, pi).par, k = L.strokesOnHole(p.strokes, g.course.holes[h - 1].si);
          const lo = Math.max(1, par - 2), hi = lo + 5;
          const opts = []; for (let n = lo; n <= hi; n++) opts.push(n);
          if (vals[pi] != null && !opts.includes(vals[pi])) opts.push(vals[pi]);
          return `<div class="as-row ${vals[pi] != null ? 'done' : ''}"><div class="as-name ${neuf ? '' : 'tc' + teamOf(g, pi)}">${esc(p.name)}${k ? ` <small class="as-k">${BALL.repeat(Math.max(0, k))}</small>` : ''}</div>
            <div class="as-opts">${opts.map(n => `<button type="button" class="as-n ${n === par ? 'par' : ''}" data-p="${pi}" data-n="${n}" aria-pressed="${vals[pi] === n}">${n}</button>`).join('')}<button type="button" class="as-n more" data-p="${pi}" data-plus="1" aria-label="Plus">+</button></div></div>`;
        }).join('')}</div>
        ${isWolf ? `<div class="toggles"><div class="tg"><span>Le loup ${esc(P[wf].name)} joue avec…</span>${P.map((p, i) => i === wf ? '' : `<button type="button" class="pill" data-wolfp="${i}" aria-pressed="${!!wolf && wolf.partner === i}">${esc(p.name)}</button>`).join('')}<button type="button" class="pill" data-wolfp="lone" aria-pressed="${!!wolf && wolf.partner == null && !wolf.blind}">Seul (×2)</button><button type="button" class="pill" data-wolfp="blind" aria-pressed="${!!wolf && !!wolf.blind}">Seul à l’aveugle (×3)</button></div></div>` : ''}
        ${neuf ? '' : `<div class="toggles"><div class="tg"><span>Skin à… (sans la normale, le point va à l’autre équipe)</span>${eligible.length ? eligible.map(pi => `<button type="button" class="pill team-pill t${teamOf(g, pi)}" data-skinp="${pi}" aria-pressed="${skinPlayer === pi}">${esc(P[pi].name)}</button>`).join('') : `<span class="note" style="width:auto">${vals.every(v => v == null) ? 'Entrez les scores d\'abord.' : 'Personne n\'a fait la normale.'}</span>`}<button type="button" class="pill" data-skinp="-1" aria-pressed="${skin === -1}">Pas de skin</button></div>
        <p class="note">${skin === 0 || skin === 1 ? (skinPlayer != null ? (vals[skinPlayer] != null && vals[skinPlayer] > L.holeInfo(g, h, skinPlayer).par ? `Skin à ${esc(P[skinPlayer].name)}, sans la normale : le point va aux ${L.TEAMS[1 - skin]}.` : `Skin à ${esc(P[skinPlayer].name)} (${L.TEAMS[skin]}).`) : `Skin pour les ${L.TEAMS[skin]}.`) : skin === -1 ? 'Pas de skin.' : 'Skin pas encore indiquée.'}</p></div>`}
        ${needSkin ? `<p class="warn" style="margin:0">${isWolf ? 'Indiquez le choix du loup avant d’enregistrer.' : 'Choisissez la skin (un joueur) ou « Pas de skin » avant d’enregistrer.'}</p>` : ''}
        <div class="sheet-foot"><button type="button" class="btn ghost small" data-close>Annuler</button><button type="button" class="btn" data-save ${needSkin ? 'disabled' : ''}>Enregistrer</button></div>`;
      sheet.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const pi = +b.dataset.p, n = +b.dataset.n; vals[pi] = vals[pi] === n ? null : n; draw(); });
      sheet.querySelectorAll('[data-plus]').forEach(b => b.onclick = () => { const pi = +b.dataset.p; vals[pi] = (vals[pi] || Math.max(1, L.holeInfo(g, h, pi).par - 2) + 5) + 1; draw(); });
      sheet.querySelectorAll('[data-wolfp]').forEach(b => b.onclick = () => { const v = b.dataset.wolfp; wolf = v === 'lone' ? { lone: true } : v === 'blind' ? { lone: true, blind: true } : { partner: +v }; draw(); });
      sheet.querySelectorAll('[data-skinp]').forEach(b => b.onclick = () => {
        const v = +b.dataset.skinp;
        if (v === -1) { skin = -1; skinPlayer = null; } else { skinPlayer = v; skin = teamOf(g, v); }
        draw();
      });
      sheet.querySelector('[data-close]').onclick = closeSheet;
      sheet.querySelector('[data-save]').onclick = () => {
        if (needSkin) return toast(isWolf ? 'Indiquez le choix du loup.' : 'Choisissez la skin ou « Pas de skin ».');
        const scores = {}; vals.forEach((v, pi) => { if (v != null && v !== L.getScore(g, h, pi)) scores[pi] = v; });
        const acts = [];
        if (isWolf && wolf) acts.unshift({ type: 'wolf', hole: h, wolf });
        if (Object.keys(scores).length) acts.push({ type: 'scores', hole: h, scores });
        if (!neuf && skin !== undefined && (skin !== st0 || skinPlayer != null)) acts.push({ type: 'skin', hole: h, team: skin, player: skin >= 0 ? skinPlayer : null });
        closeSheet();
        if (acts.length) commit(acts, true);
      };
    };
    openSheet('', () => draw());
  }
  function scoreSheet(h, pi) {
    const g = S.game, p = g.players[pi], par = L.holeInfo(g, h, pi).par;
    openSheet(`<h3>Trou ${h} · ${esc(p.name)}</h3><p class="note">Normale ${par}${L.strokesOnHole(p.strokes, g.course.holes[h - 1].si) ? ' · reçoit un coup' : ''}</p>
      <div class="pad">${Array.from({ length: 10 }, (_, i) => i + 1).map(n => `<button data-n="${n}" class="${n === par ? 'par' : ''}">${n}</button>`).join('')}</div>
      <div class="row"><button class="btn ghost small" data-n="">Effacer</button><button class="btn ghost small" data-close>Fermer</button></div>`, s => {
      s.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        closeSheet();
        if (b.dataset.n === '') {
          S.undo.push(JSON.parse(JSON.stringify(g)));
          const ng = JSON.parse(JSON.stringify(g)); if (ng.scores[h]) ng.scores[h][pi] = null; S.game = ng; render(); Store.saveGame(ng);
        } else commit([{ type: 'scores', hole: h, scores: { [pi]: +b.dataset.n } }], false);
      });
      s.querySelector('[data-close]').onclick = closeSheet;
    });
  }
  function holeSheet(h) {
    const g = S.game, e = (g.events || {})[h] || {}, isPar3 = L.holeInfo(g, h, 0).par === 3;
    const P = g.players;
    openSheet(`<h3>Trou ${h}</h3>
      <div class="toggles">
        <div class="tg"><span>Aller à ce trou</span><button class="pill" data-goto>Trou courant</button></div>
        <div class="tg"><span>Statut du trou</span>${(() => { const pt = L.pressTeamOf(g, h), st = e.reroll ? 'reroll' : (e.presses || []).length ? 'press' + (pt != null ? pt : '') : 'normal';
          return `<button class="pill" data-status="normal" aria-pressed="${st === 'normal'}">Normal</button>` + [0, 1].map(k => `<button class="pill team-pill t${k}" data-status="press${k}" aria-pressed="${st === 'press' + k}">Pressé par les ${L.TEAMS[k]} (×2)</button>`).join('') + `<button class="pill" data-status="reroll" aria-pressed="${st === 'reroll'}" ${(e.presses || []).length ? '' : 'disabled'}>Reroll (×4)</button>`; })()}
          <span class="note" style="width:auto">Le reroll se choisit après la press.</span></div>
        ${isPar3 ? `<div class="tg"><span>Normale 3</span><span class="note" style="width:auto">Calculée automatiquement : l'équipe qui a la skin et fait la normale gagne l'argent.</span></div>` : ''}
        <div class="tg"><span>Skin à… (1 point, multiplié par la press ; sans la normale, le point va à l’autre équipe)</span>${(() => { const sp = e.skinPlayer, stt = L.skinTeam(g, h), el = P.map((p, i) => i).filter(i => L.getScore(g, h, i) != null);
          return (el.length ? el.map(i => `<button class="pill team-pill t${teamOf(g, i)}" data-skinpl="${i}" aria-pressed="${sp === i}">${esc(P[i].name)}</button>`).join('') : [0, 1].map(k => `<button class="pill team-pill t${k}" data-skin="${k}" aria-pressed="${stt === k}">${L.TEAMS[k]}</button>`).join('')) + `<button class="pill" data-skin="-1" aria-pressed="${stt === -1}">Pas de skin</button>`; })()}</div>
      </div>
      <button class="btn ghost small" data-close>Fermer</button>`, s => {
      const done = acts => { closeSheet(); commit(acts, false); };
      s.querySelector('[data-goto]').onclick = () => done([{ type: 'goto', hole: h }]);
      s.querySelectorAll('[data-status]').forEach(b => b.onclick = () => {
        const v = b.dataset.status;
        if (v === 'normal') return done([{ type: 'unpress', hole: h }]);
        if (v === 'reroll') return done([{ type: 'reroll', hole: h, on: true }]);
        const k = +v.slice(5); // press0 / press1 : on remplace la press existante
        done([{ type: 'unpress', hole: h }, { type: 'press', hole: h, team: k, player: null, force: true }]);
      });
      s.querySelectorAll('[data-skinpl]').forEach(b => b.onclick = () => { const pi = +b.dataset.skinpl; done([{ type: 'skin', hole: h, team: teamOf(g, pi), player: pi }]); });
      s.querySelectorAll('[data-skin]').forEach(b => b.onclick = () => {
        done([{ type: 'skin', hole: h, team: +b.dataset.skin }]);
      });
      s.querySelector('[data-close]').onclick = closeSheet;
    });
  }

  // Saisie manuelle : les 4 scores du trou et la skin, en une seule fois.
  // Gain par joueur de l'équipe qui mène : game + revirements + normales 3 (net) + points × $/point
  function leaderMoney(g) {
    const t = L.teamPoints(g).tot, d = Math.abs(t[0] - t[1]), k = t[0] > t[1] ? 0 : 1, o = 1 - k, p3 = L.par3Results(g);
    const stake = money(g.stake), lc = L.leadChanges(g), lcv = money(g.leadChangeValue), pp = g.perPoint == null || g.perPoint === '' ? 1 : money(g.perPoint);
    const parts = [[stake, 'game'], [lc * lcv, `${lc} revirement${lc > 1 ? 's' : ''}`], [p3.money[k] - p3.money[o], 'normales 3'], [d * pp, `${d} pt${d > 1 ? 's' : ''} × ${fmt$(pp)}`]];
    return { t, d, k, tie: t[0] === t[1], parts, tot: parts.reduce((a, x) => a + x[0], 0) };
  }
  // Texto aux joueurs : ouvre Messages avec les numéros et le résumé de la partie
  function smsSummary(g) {
    if (isAlt(g)) return smsSummaryNeuf(g);
    const m = leaderMoney(g), T = L.getTeams(g);
    const played = Object.keys(g.scores || {}).filter(x => (g.scores[x] || []).some(v => v != null)).map(Number);
    const last = played.length ? Math.max(...played) : 0, done = g.status === 'terminée';
    const date = new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const lines = [`${groupName()} – ${gameName(g)} – ${g.course.name.replace(/^Club de golf /i, '')}, ${date}`];
    lines.push(done ? 'Résultat final :' : last ? `Après ${last} trou${last > 1 ? 's' : ''} :` : 'La partie commence.');
    if (last) {
      if (m.tie) lines.push(`Égalité, ${m.t[0]} points chacun.`);
      else lines.push(`${L.TEAMS[m.k]} ${done ? 'gagnent' : 'mènent'} par ${m.d} point${m.d > 1 ? 's' : ''} nets (Bleus ${m.t[1]} · Rouges ${m.t[0]}).`, `${done ? 'Gain' : 'Gain en ce moment'} : ${fmt$(m.tot)} par joueur pour les ${L.TEAMS[m.k]}.`);
    }
    lines.push(`Bleus : ${T[1].map(i => g.players[i].name).join(', ')}`, `Rouges : ${T[0].map(i => g.players[i].name).join(', ')}`);
    lines.push(inviteLink(g));
    return lines.join('\n');
  }
  // Lignes de la carte selon les trous joués (18, aller ou retour)
  function scoreRows(g, row, sumRow) {
    const [h0, h1] = L.holeRange(g), rows = a => Array.from({ length: 9 }, (_, i) => row(a + i)).join('');
    if (h0 === 1 && h1 === 18) return rows(1) + sumRow('Aller', 1, 9) + rows(10) + sumRow('Retour', 10, 18) + sumRow('Total', 1, 18, true);
    return rows(h0) + sumRow('Total', h0, h1, true);
  }
  // ==== src/golf/essai.js ====
  // =====================================================================
  // Essai sans compte (« résultat d'abord », règle de L'Établi du 29 novembre 2026) :
  // la première visite montre tout de suite un vrai exemple : une phrase devient une partie, des invitations
  // et une carte de pointage. Le compte se demande seulement quand on crée son groupe (commencer(), src/commun/connexion.js).
  // =====================================================================
  const ESSAI_GOLF = {
    phrase: 'Samedi 7 h 30 au Versant avec Marc, Julie et Simon. On joue un Nassau à 2 $.',
    terrain: 'Centre de golf Le Versant – Versant 2', ville: 'Terrebonne',
    pars: [5, 4, 4, 3, 4, 3, 4, 4, 5],
    joueurs: [
      { nom: 'Toi', coups: [6, 4, 5, 3, 5, 4, 4, 5, 5], rep: 'Organisateur' },
      { nom: 'Marc', coups: [5, 5, 4, 4, 5, 3, 5, 4, 6], rep: '✓ « J’y serai »' },
      { nom: 'Julie', coups: [5, 4, 4, 3, 5, 2, 4, 5, 5], rep: '✓ « J’y serai »' },
      { nom: 'Simon', coups: [7, 5, 4, 4, 6, 3, 5, 4, 6], rep: 'Texto envoyé, pas encore répondu' },
    ],
  };
  function essaiGolf() {
    const E = ESSAI_GOLF, som = a => a.reduce((s, x) => s + x, 0), par = som(E.pars);
    const visage = '<img class="essai-av" src="samuel.webp" alt="" width="56" height="56">';
    const coup = (c, p) => `<td class="${c < p ? 'essai-moins' : c > p + 1 ? 'essai-plus' : ''}">${c}</td>`;
    const tot = E.joueurs.map(j => som(j.coups)), meilleur = Math.min(...tot), chef = E.joueurs[tot.indexOf(meilleur)].nom;
    // « Le Versant » → « au Versant » (pas « au Le Versant »); « La Vallée » → « à la Vallée »; « Les Cèdres » → « aux Cèdres ».
    const lieu = E.terrain.replace(/^Centre de golf /, '').replace(/^Le /, 'au ').replace(/^La /, 'à la ').replace(/^Les /, 'aux ').replace(/^(?!au |à la |aux )/, 'au ');
    const invitation = `Samedi 7 h 30 ${lieu}, à ${E.ville}. On joue un Nassau à 2 $. Tu es là ? Réponds ici : app.lefanion.ai`;
    return essaiHaut({ bouton: 'Créer une partie', carteTitre: 'Une invitation prête à partager', carteLignes: ['Samedi 7 h 30 · Le Versant', 'Marc, Julie et Simon, par texto'] }) + `
      <section class="essai-fiche" aria-labelledby="essai-fiche-titre">
        <h2 id="essai-fiche-titre">Le golf en une minute</h2>
        <iframe class="fiche-golf" src="explication-golf.html" title="Le golf en une minute : la fiche d’explication" data-fiche-auto></iframe>
        <div class="essai-samuel"><img src="samuel.webp" alt="" width="48" height="48"><p><b>Une question sur les règles ?</b> Demande à ${esc(MARQUE.personnage)} : il t’explique un coup, un mot ou un jeu.</p>
          <button class="btn small" type="button" data-act="samuel">Demander à ${esc(MARQUE.personnage)}</button></div>
        <p class="note">Tu créeras ton compte pour lui écrire : c’est gratuit.</p>
      </section>
      <div class="essai-exemple" id="essai-exemple">
      <div class="essai-sam">${visage}<p><b>Salut, c’est ${esc(MARQUE.personnage)}, ton caddie.</b> Écris-moi une phrase, je m’occupe du reste. Regarde ce que donne celle-ci :</p></div>
      <p class="essai-phrase">« ${esc(E.phrase)} »</p>
      <h2 class="essai-h">Ça devient… <span class="chip">Exemple</span></h2>
      <section class="card essai-carte"><span class="essai-k">1 · La partie</span>
        <h2>Samedi, 7 h 30</h2>
        <p class="essai-sous">${esc(E.terrain)} · ${esc(E.ville)}</p>
        <div class="chips"><span class="chip">Nassau · 2 $</span><span class="chip alt">Quatuor : ${E.joueurs.map(j => esc(j.nom)).join(', ')}</span></div>
      </section>
      <section class="card essai-carte essai-invitation"><span class="essai-k">2 · L’invitation, prête à partager</span>
        <p class="essai-texto">${esc(invitation)}</p>
        <p class="note">Tu la vois avant qu’elle parte : rien n’est envoyé sans toi.</p>
      </section>
      <section class="card essai-carte"><span class="essai-k">3 · Les réponses</span>
        <ul class="essai-liste">${E.joueurs.slice(1).map(j => `<li><b>${esc(j.nom)}</b><span class="${j.rep.startsWith('✓') ? 'essai-ok' : 'note'}">${esc(j.rep)}</span></li>`).join('')}</ul>
        <p class="note">Chacun reçoit un texto avec le lien de la partie et répond d’un toucher.</p>
      </section>
      <section class="card essai-carte"><span class="essai-k">4 · La carte de pointage</span>
        <div class="card-scroll"><table class="sc essai-sc"><thead><tr><th>Trou</th><th>Par</th>${E.joueurs.map(j => `<th>${esc(j.nom)}</th>`).join('')}</tr></thead><tbody>
          ${E.pars.map((p, i) => `<tr><th class="h">${i + 1}</th><td class="m">${p}</td>${E.joueurs.map(j => coup(j.coups[i], p)).join('')}</tr>`).join('')}
          <tr class="sum"><td>Aller</td><td>${par}</td>${tot.map(t => `<td>${t}</td>`).join('')}</tr></tbody></table></div>
        <p class="note">Nassau : ${esc(chef)} gagne l’aller avec ${meilleur} (${meilleur - par > 0 ? '+' : ''}${meilleur - par}). Le retour commence au trou 10.</p>
      </section>
      <section class="card essai-fin">
        <p><b>À ton tour.</b> Écris ta première partie et invite ta gang par texto.</p>
        <button class="btn" data-act="commencer" type="button">Commencer</button>
        <p class="note">${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre.court} Un seul compte pour toutes les apps de L’Établi.</p>
        <p class="note"><button class="linkbtn" data-act="commencer" type="button">J’ai déjà un compte</button></p>
      </section>
      </div>`;
  }
  // ==== src/golf/regles.js ====
  // =====================================================================
  // Règles (demande de Francois, 1er décembre 2026) : les Règles de golf en vigueur au Canada, résumées dans nos mots,
  // avec les liens officiels. Samuel demande quelle règle pose problème, puis l'explique selon la structure de la fiche
  // visuelle (l'idée, le but, étape par étape, les pièges, « Et si… ? », une question pour vérifier) : voir worker.js.
  // On ne recopie pas le livre des règles (texte protégé) : un résumé et le numéro de la règle.
  // =====================================================================
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Une règle : { n, titre, texte, perso?, cle?, aApprouver?, anim? }
  const REGLES_CANADA = [];
  const QUESTIONS_REGLES = ['Ma balle est dans l’eau', 'Balle perdue : que faire ?', 'Quand jouer une balle provisoire ?', 'Ma balle est injouable', 'Ce qui est permis dans le sable'];
  function vRegles() {
    $('#barTitle').textContent = 'Règles de golf';
    chargerApprobations();
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Je prépare du nouveau contenu.</b> En attendant, une question sur une règle ? Écris-la-moi.</p>
        <form class="regles-q" id="reglesQ"><label class="sr-only" for="reglesQIn">Le numéro de la règle (ou ta question)</label>
          <input id="reglesQIn" type="text" autocomplete="off" placeholder="Numéro de la règle, ex. : 8.1" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${QUESTIONS_REGLES.map(q => `<button class="chip alt" type="button" data-regleq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <div class="row sans-menu-gauche"><button class="btn ghost small" type="button" data-apprendre="etiquette">L’étiquette : la bienséance au golf</button></div>`;
  }
  // La question part à Samuel, dans sa fenêtre (src/commun/caddie.js)
  const demanderRegle = q => { q = String(q || '').trim(); if (q) openCaddie('Règle de golf : ' + q); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); demanderRegle(b.dataset.regleq); } });
  // Un numéro de règle : Samuel l'explique tout de suite ; s'il n'est pas dans la liste, la demande d'ajout part aussi
  // dans la console de L'Établi (décision de Francois). Une phrase : c'est une question à Samuel, comme avant.
  function envoyerRegle(v) {
    v = String(v || '').trim(); if (!v) return;
    const m = v.match(/^(?:r[eè]gles*)?(d{1,2}(?:.d{1,2})?[a-z]?)$/i);
    if (!m) { demanderRegle(v); return; }
    const n = m[1], principal = n.split('.')[0];
    const connue = REGLES_CANADA.filter(leconVue).some(r => r.n === n || (!n.includes('.') && r.n.split('.')[0] === principal));
    openCaddie('Règle de golf : explique-moi la règle ' + n);
    if (!connue && Store.mode === 'cloud' && Store.uid) demanderAjout('Règle de golf', 'Règle ' + n, `Groupe : ${groupName()}
À ajouter aux règles les plus utilisées (résumé et animation).`)
      .then(() => toast(`C’est noté : je fais ajouter la règle ${n} à la liste.`)).catch(() => { });
  }
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); envoyerRegle(i.value); i.value = ''; } });

  // ---------- Animations pas à pas (dans l'esprit de la fiche visuelle : le schéma se construit étape par étape) ----------
  // Chaque animation : un décor (fond) et une couche par étape ; l'étape en cours est pleine, les précédentes restent pâles.
  // Les couleurs viennent des classes an-* (styles.css). Clé : la position de la règle dans REGLES_CANADA.
  // Plus d'animations pour les règles (demande de Francois, 4 décembre 2026 : seules les animations faites avec ChatGPT
  // restent, et elles passent par son approbation dans la console de L'Établi). Le bouton n'apparaît que si une règle en a une.
  const ANIMS_REGLES = {};
  // Décors communs des animations : le trou vu d'en haut, le vert de près, une vue de côté
  // Décors illustrés (style choisi par Francois le 8 décembre 2026, en attendant les dessins d'un illustrateur) :
  // vrai gazon (bandes de tonte, frange, herbe longue), lumière, balle avec ombre, drapeau qui flotte. Mêmes coordonnées
  // qu'avant (vue 400 × 230, trou du vert à 290,96) : les animations existantes restent bien placées.
  const AN_DEFS = `<defs>
    <pattern id="an-rough" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="14" height="14" fill="#6f9a52"/><rect width="7" height="14" fill="#77a35a"/></pattern>
    <radialGradient id="an-vert-g" cx="42%" cy="35%" r="75%"><stop offset="0" stop-color="#a6d07a"/><stop offset=".6" stop-color="#8fc066"/><stop offset="1" stop-color="#78aa52"/></radialGradient>
    <linearGradient id="an-pente-g" x1="0" y1="0" x2="1" y2=".45"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0c2416" stop-opacity=".18"/></linearGradient>
    <radialGradient id="an-balle-g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f1f1ea"/><stop offset="1" stop-color="#c3c6b9"/></radialGradient>
    <radialGradient id="an-trou-g" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="#050b07"/><stop offset="1" stop-color="#1b2a20"/></radialGradient>
    <linearGradient id="an-ciel-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0f0"/><stop offset="1" stop-color="#eef6f0"/></linearGradient>
    <radialGradient id="an-arbre-g" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#5f9a48"/><stop offset="1" stop-color="#2f5f2c"/></radialGradient>
    <clipPath id="an-clip-vert"><ellipse cx="200" cy="120" rx="178" ry="94"/></clipPath>
    <filter id="an-flou" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter></defs>`;
  // Le drapeau qui flotte, planté au trou (x, y), mât de hauteur h
  const AN_DRAPEAU = (x, y, h, w = 20) => `<line x1="${x}" y1="${y}" x2="${x + h * .42}" y2="${y + h * .14}" stroke="#0c2416" stroke-opacity=".22" stroke-width="3" stroke-linecap="round" filter="url(#an-flou)"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - h}" stroke="#f4f1e6" stroke-width="2.4" stroke-linecap="round"/><path class="an-drapeau" d="M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z"><animate attributeName="d" dur="1.8s" repeatCount="indefinite" values="M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z;M${x + 1} ${y - h} c${w * .35} 4 ${w * .65} -4 ${w} 2 v${w * .5} c-${w * .35} -5 -${w * .65} 5 -${w} -2z;M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z"/></path>`;
  const AN_COUPE = (x, y, rx = 7) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx / 2}" fill="url(#an-trou-g)"/><path d="M${x - rx + .5} ${y} a${rx - .5} ${rx / 2 - .5} 0 0 0 ${2 * rx - 1} 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`;
  const AN_HERBE = `${AN_DEFS}<rect x="0" y="0" width="400" height="230" rx="16" fill="url(#an-rough)"/>`;
  const AN_TROU = (extra = '') => `${AN_HERBE}<path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" fill="none" stroke="#86b85f" stroke-width="48" stroke-linecap="round"/><path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" fill="none" stroke="#9ccb72" stroke-width="44" stroke-linecap="round" stroke-dasharray="22 22"/>${extra}<ellipse cx="366" cy="48" rx="20" ry="15" fill="#5f8f45"/><ellipse cx="366" cy="46" rx="17" ry="13" fill="url(#an-vert-g)"/>${AN_COUPE(366, 46, 4)}${AN_DRAPEAU(366, 46, 30, 14)}<rect x="26" y="198" width="22" height="10" rx="3" class="an-depart"/><text class="an-lab petit" x="37" y="224" text-anchor="middle">Départ</text>`;
  const AN_VERT = (extra = '') => `${AN_HERBE}<ellipse cx="203" cy="127" rx="190" ry="102" fill="#0c2416" opacity=".18" filter="url(#an-flou)"/><ellipse cx="200" cy="120" rx="188" ry="102" fill="#5f8f45"/><ellipse cx="200" cy="120" rx="178" ry="94" fill="url(#an-vert-g)"/><g clip-path="url(#an-clip-vert)" opacity=".5"><g transform="skewX(-28)">${[0, 1, 2, 3, 4, 5, 6].map(k => `<rect x="${40 + k * 64}" y="0" width="32" height="230" fill="#b4da8a"/>`).join('')}</g></g><ellipse cx="200" cy="120" rx="178" ry="94" fill="url(#an-pente-g)"/>${extra}${AN_COUPE(290, 96)}${AN_DRAPEAU(290, 96, 58)}`;
  const AN_COTE = (extra = '') => `${AN_DEFS}<rect x="0" y="0" width="400" height="230" rx="16" fill="url(#an-ciel-g)"/><rect x="0" y="150" width="400" height="80" fill="url(#an-rough)"/><rect x="0" y="150" width="400" height="6" fill="#5f8f45"/>${extra}`;
  const AN_ARBRES = [[215, 178, 16], [240, 190, 18], [262, 172, 15]].map(([x, y, r]) => `<ellipse cx="${x + 4}" cy="${y + r * .8}" rx="${r}" ry="${r * .35}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`).join('') + '<text class="an-lab petit" x="240" y="222" text-anchor="middle">Bois</text>';
  // Le fer droit qui s'élance puis frappe (x, y : la balle) ; force : la longueur de l'élan
  const AN_PUTTER = (x, y, force = 1, debut = 0) => `<g transform="translate(${x - 11} ${y + 1})"><g><animateTransform attributeName="transform" type="rotate" begin="${debut}s" dur="0.9s" fill="freeze" calcMode="spline" keyTimes="0;0.7;1" keySplines="0.4 0 0.2 1;0.6 0 1 1" values="0 0 -92;${-22 * force} 0 -92;6 0 -92"/><line x1="0" y1="0" x2="0" y2="-72" stroke="#3b3f3c" stroke-width="2.2" stroke-linecap="round"/><rect x="-4" y="-94" width="8" height="24" rx="3.5" fill="#16211b"/><rect x="-10" y="-2" width="20" height="6" rx="2" fill="#5d6661"/><rect x="-10" y="-2" width="20" height="2" rx="1" fill="#8a948e"/></g></g>`;
  // Flèches qui glissent vers le bas de la pente (où l'eau s'écoulerait)
  const AN_EAU = (pts, dx = 22, dy = 10) => pts.map(([x, y], i) => `<path d="M-5 -5 L0 0 L-5 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(24)"><animateMotion dur="1.8s" begin="${(i * .17).toFixed(2)}s" repeatCount="indefinite" path="M${x} ${y} l${dx} ${dy}"/><animate attributeName="opacity" dur="1.8s" begin="${(i * .17).toFixed(2)}s" repeatCount="indefinite" values="0;1;0"/></path>`).join('');
  // Une zone cible qui pulse
  const AN_ZONE = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="an-zone"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#D9662F" stroke-width="1.5"><animate attributeName="rx" dur="1.8s" repeatCount="indefinite" values="${rx};${rx * 1.35}"/><animate attributeName="ry" dur="1.8s" repeatCount="indefinite" values="${ry};${ry * 1.35}"/><animate attributeName="opacity" dur="1.8s" repeatCount="indefinite" values="1;0"/></ellipse>`;
  const AN_PIQUETS = '<line x1="250" y1="230" x2="400" y2="160" class="an-ligne-blanche"/>' + [0, 1, 2, 3, 4].map(k => `<rect x="${262 + k * 30}" y="${213 - k * 14}" width="6" height="14" rx="2" class="an-piquet"/>`).join('') + '<text class="an-lab petit" x="352" y="222" text-anchor="middle">Hors limites</text>';

  // L'animation joue toute seule, comme une vidéo (demande de Francois) : chaque étape reste à l'écran le temps de lire
  // son texte, puis la suivante arrive. Un seul bouton : Pause / Lecture, et « Revoir » à la fin.
  const animRegle = i => { if (ANIMS_REGLES[i]) animer(ANIMS_REGLES[i]); };
  // Le lecteur : une animation { titre, vue, fond, etapes } jouée toute seule (règles, jeux, formats de compétition)
  // apres : du HTML montré sous l'animation (ex. l'explication d'un jeu, demande de Francois, 3 décembre 2026)
  // Samuel est DANS l'image et fait l'action (décision de Francois, 10 décembre 2026) : chaque étape le place dans son dessin
  // (AS_GESTE, apprendre.js). Plus de vignette à côté du texte. Les poses : personnages/samuel-<pose>.webp.
  // Les règles montrent aussi Samuel en image fixe (r.perso dans REGLES_CANADA).
  function animer(a, apres) {
    if (!a) return;
    let k = 0, lecture = true, minuterie = null;
    // Les poses de Samuel se chargent tout de suite, pour qu'il ne clignote pas en changeant de geste
    new Set(a.etapes.flatMap(e => e.svg.match(/personnages\/[\w-]+\.webp/g) || [])).forEach(u => { new Image().src = u; });
    const duree = j => Math.max(3500, 1800 + a.etapes[j].texte.length * 45);   // le temps de lire l'étape
    const arreter = () => { clearTimeout(minuterie); minuterie = null; };
    const programmer = sh => {
      arreter(); if (!lecture || k >= a.etapes.length - 1) return;
      minuterie = setTimeout(() => { if (!document.body.contains(sh) || $('#sheetWrap').hidden) return arreter(); k++; draw(sh); }, duree(k));
    };
    const draw = sh => {
      const fin = k >= a.etapes.length - 1;
      if (fin) lecture = false;
      sh.innerHTML = `<h3>${esc(a.titre)}</h3>
        <figure class="an-cadre${a.seul ? ' an-seul' : ''}"><svg viewBox="${a.vue}" role="img" aria-label="${esc(a.titre)} : étape ${k + 1} sur ${a.etapes.length}">${a.fond}${(a.seul ? [a.etapes[k]] : a.etapes.slice(0, k + 1)).map((e, j, l) => `<g class="an-couche${j === l.length - 1 ? ' an-active' : ''}">${e.svg}</g>`).join('')}</svg>
          <div class="an-progres" aria-hidden="true">${a.etapes.map((e, j) => `<span class="${j < k ? 'fait' : j === k ? (lecture ? 'en-cours' : 'fait') : ''}" style="--d:${duree(j)}ms"></span>`).join('')}</div></figure>
        <p class="an-texte" aria-live="polite"><b>${k + 1}.</b> ${esc(a.etapes[k].texte)}</p>
        <div class="row an-boutons">${fin ? '<button class="btn small" type="button" data-an="revoir">↺ Revoir</button>' : `<button class="btn small" type="button" data-an="pause">${lecture ? '❚❚ Pause' : '▶ Lecture'}</button>`}<button class="btn ghost small" type="button" data-close>Fermer</button></div>${apres || ''}`;
      const bt = sh.querySelector('[data-an]');
      bt.onclick = () => { if (bt.dataset.an === 'revoir') { k = 0; lecture = true; } else lecture = !lecture; draw(sh); };
      sh.querySelector('[data-close]').onclick = () => { arreter(); closeSheet(); };
      programmer(sh);
    };
    openSheet('', sh => draw(sh));
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regle-anim]'); if (b) { e.preventDefault(); animRegle(+b.dataset.regleAnim); } });

  // =====================================================================
  // Animations des jeux et des formats de compétition (demande de Francois, 1er décembre 2026) : comme pour les règles,
  // une petite vidéo qui se construit toute seule, étape par étape. Exemples de calcul faits à la main, fidèles aux
  // règles du jeu (les vrais calculs restent dans logic.js).
  // =====================================================================
  const AJ_FOND = '<rect x="0" y="0" width="400" height="230" rx="16" class="an-herbe"/>';
  // Un joueur : nom et score net (eq : 0 rouges, 1 bleus, 2 neutre)
  const AJ = (x, y, nom, val, eq = 2) => `<g><rect x="${x - 38}" y="${y - 24}" width="76" height="48" rx="10" class="aj-j aj-e${eq}"/><text class="an-lab petit" x="${x}" y="${y - 7}" text-anchor="middle">${nom}</text><text class="aj-val" x="${x}" y="${y + 16}" text-anchor="middle">${val}</text></g>`;
  const AT = (x, y, t, cls = '') => `<text class="an-lab ${cls}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const ABOX = (x, y, w, h, t, cls = 'aj-boite') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" class="${cls}"/><text class="an-lab" x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${t}</text>`;
  const ACERC = (x, y, r = 30) => `<circle cx="${x}" cy="${y}" r="${r}" class="an-repere"/>`;
  const AEQ = `${AT(100, 30, 'Rouges', 'aj-rouges')}${AT(300, 30, 'Bleus', 'aj-bleus')}`;
  const ANIMS_JEUX = {
    pelland: { titre: 'La game à Pelland', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AEQ + AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1),
      etapes: [
        { texte: 'Quatre joueurs, deux équipes de deux : les Rouges et les Bleus. Sur chaque trou, on regarde le score net de chacun (avec ses coups de handicap).', svg: AT(200, 150, 'Le score net de chacun') },
        { texte: 'Le plus bas net du trou rapporte 2 points à son équipe. Ici, c’est toi avec 3 : +2 pour les Bleus.', svg: ACERC(260, 80) + AT(300, 140, '+2 Bleus', 'gros') },
        { texte: 'Le plus haut net du trou donne 2 points à l’équipe adverse. Simon a 6 : +2 pour les Rouges.', svg: ACERC(340, 80) + AT(100, 140, '+2 Rouges', 'gros') },
        { texte: 'Égalité entre deux équipes : pas de points. Si les deux joueurs d’une même équipe sont à égalité, les 2 points ne comptent qu’une fois.', svg: ABOX(90, 140, 220, 40, 'Égalité : on compte une fois') },
        { texte: 'Le skin : 1 point à l’équipe du joueur qui l’obtient. Mais s’il ne fait pas la normale au brut, le point va à l’autre équipe.', svg: ABOX(120, 126, 160, 36, 'Skin : +1') + AT(200, 190, 'Sans la normale au brut : à l’autre équipe') },
        { texte: 'Chaque oiselet au brut donne 1 point de plus à l’équipe du joueur.', svg: ABOX(120, 140, 160, 40, 'Oiselet : +1') },
        { texte: 'La cabane : oiselet brut + skin + plus haut net chez l’adversaire sur le même trou. Le trou vaut alors 12 points !', svg: ABOX(100, 140, 200, 40, 'Cabane = 12 points') },
        { texte: 'Le press : l’équipe en retard peut doubler les points du trou (skin et oiselets compris). L’autre équipe peut répondre par un reroll : ×4.', svg: ABOX(40, 140, 140, 40, 'Press ×2') + ABOX(220, 140, 140, 40, 'Reroll ×4') },
        { texte: 'L’argent, par joueur : la game (montant de départ) va à l’équipe qui mène à la fin, chaque revirement ajoute un montant, les normales 3 ont leur pot (reporté s’il n’est pas gagné), et chaque point d’écart vaut le montant par point.', svg: ABOX(40, 140, 320, 40, 'Game + revirements + normales 3 + points') },
      ] },
    neuf: { titre: 'Le 9 points', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Trois joueurs, chacun pour soi. Sur chaque trou, 9 points se partagent.', svg: AJ(80, 70, 'Marc', 4) + AJ(200, 70, 'Julie', 5) + AJ(320, 70, 'Toi', 6) },
        { texte: 'Meilleur net : 5 points. Deuxième : 3. Troisième : 1.', svg: AT(80, 130, '5 pts', 'gros') + AT(200, 130, '3 pts', 'gros') + AT(320, 130, '1 pt', 'gros') },
        { texte: 'Égalité : on partage. Deux premiers à égalité : 4 et 4, le troisième 1.', svg: AT(200, 172, 'Égalité en tête : 4 – 4 – 1') },
        { texte: 'À la fin, chacun gagne ou paie la différence de points avec chaque autre joueur, fois le montant par point.', svg: ABOX(90, 186, 220, 36, 'Écart de points × montant') },
      ] },
    bestball: { titre: 'Best Ball', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux équipes de deux. Chacun joue sa balle.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Seul le meilleur net de chaque équipe compte : 4 pour les Rouges, 3 pour les Bleus.', svg: ACERC(60, 80) + ACERC(260, 80) },
        { texte: 'Le plus bas gagne le trou : les Bleus. Égalité : trou partagé.', svg: AT(300, 150, 'Trou aux Bleus', 'gros') },
        { texte: 'À la fin : l’écart de trous gagnés, fois le montant par trou, pour chaque joueur.', svg: ABOX(110, 178, 180, 38, 'Écart de trous × montant') },
      ] },
    match: { titre: 'Match play', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Un contre un, au net. On compte les trous gagnés, pas les coups.', svg: AJ(120, 70, 'Toi', 4, 1) + AJ(280, 70, 'Marc', 5, 0) },
        { texte: 'Le plus bas score gagne le trou : tu prends « 1 d’avance ».', svg: ACERC(120, 70) + AT(200, 140, '1 d’avance', 'gros') },
        { texte: 'Égalité : le trou est partagé, l’avance ne bouge pas.', svg: AT(200, 172, 'Trou partagé') },
        { texte: 'Dès que ton avance dépasse le nombre de trous qui restent, c’est gagné : « 3 et 2 ».', svg: ABOX(120, 186, 160, 36, '3 et 2 : gagné') },
      ] },
    vegas: { titre: 'Vegas', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux équipes de deux, au net.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Les deux scores forment un nombre, le plus bas d’abord : Rouges 45, Bleus 36.', svg: ABOX(60, 120, 80, 40, '45', 'aj-boite aj-e0') + ABOX(260, 120, 80, 40, '36', 'aj-boite aj-e1') },
        { texte: 'L’écart (45 − 36 = 9 points) va aux Bleus.', svg: AT(200, 196, '9 points aux Bleus', 'gros') },
        { texte: 'Un oiselet (au brut) renverse le nombre de l’autre équipe : 45 devient 54. Les points montent vite : on joue souvent à quelques sous le point.', svg: AT(100, 178, '45 → 54') },
      ] },
    nassau: { titre: 'Nassau', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Quatre joueurs, deux équipes de deux. On joue en Best Ball : sur chaque trou, seul le meilleur net de chaque équipe compte.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Le meilleur des deux gagne le trou : ici, les Bleus (3 contre 4). Égalité : trou partagé.', svg: ACERC(60, 80) + ACERC(260, 80) + AT(200, 128, 'Trou aux Bleus', 'gros') },
        { texte: 'Sur 18 trous, il y a trois paris en même temps : l’aller (trous 1 à 9), le retour (10 à 18) et le total des 18 trous.', svg: ABOX(20, 160, 110, 44, 'Aller 1-9') + ABOX(145, 160, 110, 44, 'Retour 10-18') + ABOX(270, 160, 110, 44, 'Total 18') },
        { texte: 'Pour chaque pari, l’équipe qui a gagné le plus de trous gagne le pari. Exemple : les Bleus gagnent l’aller 4 trous à 3.', svg: AT(75, 150, 'Bleus 4 – 3') },
        { texte: 'Égalité dans un pari : personne ne le gagne. Exemple : le retour finit 3 à 3.', svg: AT(200, 150, 'Égal 3 – 3') },
        { texte: 'Le total compte les 18 trous : ici, les Bleus mènent 7 à 6, ils gagnent aussi le total.', svg: AT(325, 150, 'Bleus 7 – 6') },
        { texte: 'L’argent, par joueur : chaque pari gagné vaut la mise, chaque pari perdu coûte la mise. Ici, les Bleus gagnent 2 mises, les Rouges en perdent 2. Au maximum : 3 mises.', svg: AT(200, 222, 'Bleus +2 mises · Rouges −2 mises', 'gros') },
        { texte: 'Sur 9 trous seulement, il n’y a qu’un seul pari.', svg: '' },
      ] },
    wolf: { titre: 'Wolf (le loup)', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 60, 'Toi', 'Loup') + AJ(160, 60, 'Julie', '2') + AJ(250, 60, 'Simon', '3') + AJ(340, 60, 'Marc', '4'),
      etapes: [
        { texte: 'Quatre joueurs, dans l’ordre de la carte. Le loup change à chaque trou : joueur 1 au trou 1, joueur 2 au trou 2, et ainsi de suite.', svg: AT(200, 150, 'Trou 1 : joueur 1 · trou 2 : joueur 2…') },
        { texte: 'Le loup regarde les coups de départ des autres et décide : il prend un partenaire, ou il joue seul.', svg: AT(200, 150, 'Un partenaire… ou seul ?', 'gros') },
        { texte: 'Avec un partenaire : deux contre deux, et seul le meilleur net de chaque côté compte. Toi et Julie, 4 ; Simon et Marc, 5.', svg: ABOX(30, 130, 150, 40, 'Toi + Julie : 4') + ABOX(220, 130, 150, 40, 'Simon + Marc : 5') },
        { texte: 'Le côté gagnant fait +1 point par joueur, le côté perdant −1. Égalité : personne ne marque.', svg: ABOX(30, 130, 150, 40, 'Toi + Julie : 4') + ABOX(220, 130, 150, 40, 'Simon + Marc : 5') + AT(105, 205, '+1 chacun', 'gros') + AT(295, 205, '−1 chacun', 'gros') },
        { texte: 'Seul contre les trois : ton net contre le meilleur net des trois. Gagné, tu prends 2 points à chacun (+6) ; perdu, tu donnes 2 points à chacun (−6).', svg: ABOX(100, 140, 200, 40, 'Seul : ±2 par adversaire') },
        { texte: 'Seul « à l’aveugle », annoncé avant les coups de départ : c’est 3 points par adversaire (±9).', svg: ABOX(100, 140, 200, 40, 'À l’aveugle : ±3 chacun') },
        { texte: 'À la fin, on additionne les points de chacun, fois le montant par point.', svg: AT(200, 160, 'Points × montant', 'gros') },
      ] },
    sixes: { titre: 'Sixes', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Quatre joueurs, numérotés dans l’ordre de la carte : 1, 2, 3 et 4. Les équipes changent trois fois pendant la partie.', svg: AJ(60, 50, '1 · Toi', '') + AJ(160, 50, '2 · Julie', '') + AJ(250, 50, '3 · Simon', '') + AJ(340, 50, '4 · Marc', '') },
        { texte: 'Trous 1 à 6 : 1 et 2 contre 3 et 4.', svg: ABOX(20, 100, 110, 40, '1+2 / 3+4') },
        { texte: 'Sur chaque trou, Best Ball : le meilleur net de chaque équipe compte, et le meilleur gagne 1 point. Égalité : personne.', svg: AT(75, 166, '4 contre 5 : +1') },
        { texte: 'Trous 7 à 12 : 1 et 3 contre 2 et 4. Trous 13 à 18 : 1 et 4 contre 2 et 3. (Sur 9 trous : 3 trous par tranche.)', svg: ABOX(145, 100, 110, 40, '1+3 / 2+4') + ABOX(270, 100, 110, 40, '1+4 / 2+3') },
        { texte: 'Chaque tranche de 6 trous est un pari : l’équipe qui a le plus de points gagne la mise, chaque joueur ; l’autre la perd. Égalité : rien.', svg: AT(200, 186, 'Tranche gagnée : + la mise', 'gros') },
        { texte: 'À la fin, on additionne les trois tranches. Par exemple, deux tranches gagnées et une perdue : + 1 mise.', svg: ABOX(110, 196, 180, 30, '+1 +1 −1 = +1 mise') },
      ] },
    skins: { titre: 'Skins', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Chacun pour soi. Chaque trou met un skin en jeu.', svg: AJ(70, 70, 'Marc', 4) + AJ(160, 70, 'Julie', 4) + AJ(250, 70, 'Toi', 5) + AJ(340, 70, 'Simon', 6) },
        { texte: 'Le seul meilleur net gagne le skin. Ici, Marc et Julie sont à égalité à 4 : personne ne le gagne.', svg: ACERC(70, 70) + ACERC(160, 70) },
        { texte: 'Le skin est reporté : le trou suivant en vaut deux.', svg: ABOX(130, 120, 140, 40, 'Prochain trou : 2 skins') },
        { texte: 'Le gagnant d’un skin reçoit le montant de chaque autre joueur.', svg: AT(200, 196, 'Chacun paie le gagnant', 'gros') },
      ] },
  };
  // Snake et Junk : joués en plus du jeu principal
  Object.assign(ANIMS_JEUX, {
    snake: { titre: 'Snake', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 60, 'Marc', '') + AJ(160, 60, 'Julie', '') + AJ(250, 60, 'Toi', '') + AJ(340, 60, 'Simon', ''),
      etapes: [
        { texte: 'Le Snake se joue en plus du jeu choisi. Sur chaque vert, on compte les roulés de chacun.', svg: AT(200, 150, 'On compte les roulés') },
        { texte: 'Trou 3 : Julie fait 3 roulés. Elle prend le serpent.', svg: ACERC(160, 60) + ABOX(110, 130, 180, 40, 'Julie : 3 roulés 🐍') },
        { texte: 'Elle le garde jusqu’à ce qu’un autre fasse 3 roulés. Trou 8 : Simon en fait 3, le serpent passe à Simon.', svg: ACERC(340, 60) + ABOX(110, 130, 180, 40, 'Simon : 3 roulés 🐍') },
        { texte: 'Si deux joueurs font 3 roulés sur le même trou, celui qui en a fait le plus prend le serpent.', svg: ABOX(60, 130, 280, 40, '4 roulés bat 3 roulés') },
        { texte: 'À la fin de la partie, celui qui a le serpent paie le montant à chaque autre joueur. Simon l’a : à 2 $, il paie 6 $.', svg: AT(200, 150, 'Simon paie 2 $ à chacun', 'gros') + AT(200, 190, 'Simon −6 $ · les autres +2 $') },
      ] },
    junk: { titre: 'Junk (les extras)', vue: '0 0 400 230', seul: true, fond: AJ_FOND,
      etapes: [
        { texte: 'Le Junk se joue en plus du jeu choisi : chaque exploit rapporte le montant, payé par chaque autre joueur.', svg: AT(200, 110, 'Un exploit = le montant de chacun', 'gros') },
        { texte: 'Oiselet (ou mieux) au brut : l’app le compte toute seule.', svg: ABOX(120, 90, 160, 44, 'Oiselet') },
        { texte: 'Sandy : la normale après être passé par une fosse de sable. Chippy : la balle entre d’à côté du vert.', svg: ABOX(40, 90, 150, 44, 'Sandy') + ABOX(210, 90, 150, 44, 'Chippy') },
        { texte: 'Greenie : sur une normale 3, le plus près du drapeau sur le vert, et la normale. Poley : un roulé réussi plus long que le drapeau.', svg: ABOX(40, 90, 150, 44, 'Greenie') + ABOX(210, 90, 150, 44, 'Poley') },
        { texte: 'Barkie : la balle touche un arbre, et on fait quand même la normale.', svg: ABOX(120, 90, 160, 44, 'Barkie') },
        { texte: 'Exemple à 1 $, à quatre : tu as 3 exploits, les autres 1 chacun. Tu reçois 3 × 3 $ = 9 $, et tu paies 3 $ : +6 $.', svg: AJ(60, 170, 'Toi', 3) + AJ(160, 170, 'Julie', 1) + AJ(250, 170, 'Simon', 1) + AJ(340, 170, 'Marc', 1) + AT(200, 90, 'Toi : +6 $', 'gros') },
      ] },
    bbb: { titre: 'Bingo Bango Bongo', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 50, 'Marc', '') + AJ(160, 50, 'Julie', '') + AJ(250, 50, 'Toi', '') + AJ(340, 50, 'Simon', ''),
      etapes: [
        { texte: 'Chacun pour soi, en plus du jeu choisi. Sur chaque trou, il y a trois points à gagner, au brut. Le plus loin du trou joue toujours en premier.', svg: AT(200, 140, '3 points par trou', 'gros') },
        { texte: 'Bingo : le premier dont la balle arrive sur le vert. Ici, Julie.', svg: ACERC(160, 50) + ABOX(110, 120, 180, 40, 'Bingo : Julie') },
        { texte: 'Bango : quand toutes les balles sont sur le vert, la plus près du drapeau. Ici, toi.', svg: ACERC(250, 50) + ABOX(110, 120, 180, 40, 'Bango : Toi') },
        { texte: 'Bongo : le premier à entrer sa balle. Ici, Simon.', svg: ACERC(340, 50) + ABOX(110, 120, 180, 40, 'Bongo : Simon') },
        { texte: 'Dans l’app, sur le trou en cours, tu donnes chaque point au bon joueur. L’app fait le compte.', svg: ABOX(60, 120, 280, 40, 'Julie 1 · Toi 1 · Simon 1') },
        { texte: 'À la fin, chaque point d’écart entre deux joueurs vaut le montant. À 1 $ : toi 20 points, Marc 14. Marc te doit 6 $.', svg: AT(200, 130, 'Toi 20 − Marc 14 = 6 $', 'gros') + AT(200, 180, 'Marc te paie 6 $') },
      ] },
  });
  const ANIMS_COMPS = {
    match: { titre: 'Membre-membre en match play', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Des équipes de deux, réparties en classes selon le handicap d’équipe.', svg: ABOX(20, 30, 170, 40, 'Classe A') + ABOX(210, 30, 170, 40, 'Classe B') },
        { texte: 'Dans sa classe, chaque équipe affronte toutes les autres, en meilleure balle nette sur 18 trous.', svg: AT(105, 100, 'Éq. 1 contre 2, 3, 4…') },
        { texte: 'Match gagné : 1 point ; nul : ½ ; perdu : 0.', svg: AT(200, 140, '1 · ½ · 0', 'gros') },
        { texte: 'Le classement de chaque classe se met à jour en direct ; égalité : on départage aux trous gagnés.', svg: ABOX(110, 172, 180, 40, 'Classement en direct') },
      ] },
    stableford: { titre: 'Membre-membre Stableford', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'À chaque trou, le meilleur score net de l’équipe compte.', svg: AJ(120, 60, 'Toi', 4, 1) + AJ(280, 60, 'Julie', 5, 1) + ACERC(120, 60) },
        { texte: 'Il rapporte des points : normale nette 2, oiselet 3, aigle 4, boguey 1, double boguey ou plus 0.', svg: ABOX(10, 110, 70, 36, 'Aigle 4') + ABOX(88, 110, 70, 36, 'Oiselet 3') + ABOX(166, 110, 70, 36, 'Norm. 2') + ABOX(244, 110, 70, 36, 'Bog. 1') + ABOX(322, 110, 70, 36, '2+ : 0') },
        { texte: 'Un mauvais trou ne coûte que 0 point : idéal pour les handicaps élevés.', svg: AT(200, 176, 'Mauvais trou = 0, pas de dégât') },
        { texte: 'Le plus de points gagne la classe.', svg: AT(200, 210, 'Le plus de points gagne', 'gros') },
      ] },
    coups: { titre: 'Membre-membre en coups', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'À chaque trou, le meilleur score net de l’équipe compte.', svg: AJ(120, 60, 'Toi', 4, 1) + AJ(280, 60, 'Julie', 5, 1) + ACERC(120, 60) },
        { texte: 'On additionne les trous.', svg: ABOX(110, 110, 180, 40, '4 + 3 + 5 + …') },
        { texte: 'Le total se lit par rapport à la normale : −5, Par, +2.', svg: AT(200, 182, '−5 · Par · +2', 'gros') },
        { texte: 'Le plus bas total net gagne la classe.', svg: AT(200, 214, 'Le plus bas gagne') },
      ] },
    invite: { titre: 'Membre-invité', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Chaque équipe : un membre et son invité.', svg: AJ(140, 60, 'Membre', '') + AJ(260, 60, 'Invité', '') },
        { texte: 'Comme le membre-membre, en classes selon le handicap d’équipe.', svg: ABOX(110, 104, 180, 36, 'Classes') },
        { texte: 'Au choix : match play, Stableford ou en coups.', svg: AT(200, 172, 'Match · Stableford · Coups', 'gros') },
        { texte: 'Le classement de chaque classe désigne le gagnant.', svg: AT(200, 210, 'Classement en direct') },
      ] },
    texas: { titre: 'Texas scramble', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'L’équipe (souvent 4) frappe ; chacun joue son coup de départ.', svg: [50, 130, 210, 290].map((x, k) => `<circle cx="${x + 30}" cy="${70 + (k % 2) * 30}" r="6" class="an-balle"/>`).join('') },
        { texte: 'On choisit la meilleure balle…', svg: ACERC(160, 70, 16) },
        { texte: '… et tout le monde rejoue de là, jusqu’au trou. Un seul score par équipe.', svg: `<path d="M160 76 C 220 150, 300 160, 350 130" class="an-vol"/>` + AT(260, 200, 'Un score par équipe') },
        { texte: 'Chaque joueur doit fournir un nombre minimum de coups de départ ; le plus bas total net gagne.', svg: ABOX(30, 180, 150, 36, 'Départs minimums') },
      ] },
    scramble: { titre: 'Scramble à 4', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Les quatre joueurs frappent.', svg: [50, 130, 210, 290].map((x, k) => `<circle cx="${x + 30}" cy="${70 + (k % 2) * 30}" r="6" class="an-balle"/>`).join('') },
        { texte: 'L’équipe choisit la meilleure balle, et tout le monde rejoue de là.', svg: ACERC(160, 70, 16) + `<path d="M160 76 C 220 150, 300 160, 350 130" class="an-vol"/>` },
        { texte: 'Aucun minimum de coups de départ par joueur.', svg: AT(200, 180, 'Pas de minimum') },
        { texte: 'Un seul score par équipe ; le plus bas total net gagne.', svg: AT(200, 212, 'Le plus bas gagne', 'gros') },
      ] },
    ryder: { titre: 'Coupe Ryder entre amis', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux camps : les Rouges contre les Bleus.', svg: ABOX(40, 50, 120, 44, 'Rouges', 'aj-boite aj-e0') + ABOX(240, 50, 120, 44, 'Bleus', 'aj-boite aj-e1') },
        { texte: 'Plusieurs sessions de matchs : quatre balles, coups alternés, puis simples.', svg: AT(200, 130, '4 balles · Coups alternés · Simples') },
        { texte: 'Chaque match se joue en match play : gagné, 1 point pour son camp ; nul, ½.', svg: AT(200, 166, '1 point par match', 'gros') },
        { texte: 'Le premier camp à dépasser la moitié des points gagne la coupe.', svg: ABOX(100, 182, 200, 38, 'Plus de la moitié = la coupe') },
      ] },
    tableau: { titre: 'Tableau à élimination', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Des matchs un contre un, en match play. Les têtes de série sont placées selon l’index.', svg: ABOX(10, 30, 90, 30, 'No 1') + ABOX(10, 70, 90, 30, 'No 8') + ABOX(10, 130, 90, 30, 'No 4') + ABOX(10, 170, 90, 30, 'No 5') },
        { texte: 'Le gagnant de chaque match passe au tour suivant.', svg: `<path d="M100 45 H130 V85 H100 M130 65 H160" class="an-trait-epais"/><path d="M100 145 H130 V185 H100 M130 165 H160" class="an-trait-epais"/>` + ABOX(160, 50, 90, 30, 'No 1') + ABOX(160, 150, 90, 30, 'No 5') },
        { texte: 'Le perdant est éliminé (un tableau de consolation est possible).', svg: AT(205, 120, 'Perdant : éliminé') },
        { texte: 'Le dernier debout est champion.', svg: `<path d="M250 65 H280 V165 H250 M280 115 H300" class="an-trait-epais"/>` + ABOX(300, 98, 90, 34, 'Champion') },
      ] },
  };
  const animJeu = f => { if (ANIMS_JEUX[f]) animer(ANIMS_JEUX[f]); };
  const animComp = f => { if (ANIMS_COMPS[f]) animer(ANIMS_COMPS[f]); };
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const j = e.target.closest('[data-jeu-anim]'); if (j) { e.preventDefault(); e.stopPropagation(); animJeu(j.dataset.jeuAnim); return; }
    const c = e.target.closest('[data-comp-anim]'); if (c) { e.preventDefault(); e.stopPropagation(); animComp(c.dataset.compAnim); }
  }, true);
  // ==== src/golf/apprendre.js ====
  // =====================================================================
  // Apprendre (demande de Francois, 2 décembre 2026) : trois écrans du menu de gauche, en bas, à côté des Règles.
  //  - Étiquette : la bienséance au golf (plus d'animations depuis le 4 décembre 2026 : seules celles faites avec ChatGPT, approuvées par Francois) ;
  //  - Académie : des leçons courtes (l'idée, les points clés, un exercice), une animation, et Samuel répond aux questions ;
  //  - Laboratoire : l'analyse des parties d'un joueur (par normale, par trou, tendance), et quoi travailler.
  // Les animations utilisent le lecteur et les dessins de regles.js (animer, AN_TROU, AN_VERT, AN_COTE, ABOX, AT, ACERC).
  // =====================================================================
  Object.assign(ICONES, {
    histoire: '<path d="M6 3h12M6 21h12M7.5 3v3.5c0 3 4.5 3.7 4.5 5.5s-4.5 2.5-4.5 5.5V21M16.5 3v3.5c0 3-4.5 3.7-4.5 5.5s4.5 2.5 4.5 5.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    etiquette: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    academie: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 11v4.5c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3V11M21.5 9v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    labo: '<path d="M9 3.5h6M10 3.5v5.5L4.8 18.2A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.8L14 9V3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 15h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  });
  // Petits dessins communs
  const BAL = (x, y) => `<circle cx="${x}" cy="${y}" r="6" class="an-balle"/>`;
  const GOLFEUR = (x, y, nom = '') => `<g><circle cx="${x}" cy="${y - 34}" r="9" class="an-bulle"/><line x1="${x}" y1="${y - 25}" x2="${x}" y2="${y}" class="an-jambe"/>${nom ? `<text class="an-lab petit" x="${x}" y="${y + 18}" text-anchor="middle">${nom}</text>` : ''}</g>`;
  const OUI = (x, y) => `<text class="an-lab gros" x="${x}" y="${y}" text-anchor="middle">✓</text>`;
  const NON = (x, y) => `<path d="M${x - 12} ${y - 12}l24 24M${x + 12} ${y - 12}l-24 24" class="an-x"/>`;
  const FLECHE = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="an-fleche"/>`;
  const VOL = (x1, y1, cx, cy, x2, y2, cls = 'an-vol') => `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" class="${cls}"/>`;
  // Une balle qui roule le long d'un chemin et ralentit avant de s'arrêter (d : le chemin SVG, dur : en secondes)
  const ROULE = (d, dur = 2.6, cls = 'an-vol2') => `<path d="${d}" class="${cls}"/><circle r="6" class="an-balle"><animateMotion dur="${dur}s" fill="freeze" path="${d}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.2 0.7 0.35 1"/></circle>`;
  // Une rangée de brins d'herbe vue de côté : couchés vers la droite, ou debout
  const APPARAIT = (debut, svg) => `<g opacity="0"><set attributeName="opacity" to="1" begin="${debut}s"/>${svg}</g>`;
  // ---------- Samuel dans le décor (10 décembre 2026) ----------
  const AS_SOL = 214;   // où se posent les pieds
  // Une pose de Samuel : x = le bord gauche de l'image (2/3 aussi large que haute), h = sa hauteur, sol = la ligne des pieds.
  // Toutes les poses d'un même geste ont le même cadre : mêmes x, h et sol, et il ne saute pas d'une image à l'autre.
  const AS_PERSO = (pose, x, debut = 0, fin = null, h = 176, sol = AS_SOL) => { const y = sol - h * .97;
    // « sable-fin » a déjà une balle peinte : on la cache, celle du dessin part du même endroit
    const masque = pose === 'sable-fin' ? `<mask id="as-sable" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${h}" height="${h}"><rect x="${x}" y="${y}" width="${h}" height="${h}" fill="#fff"/><circle cx="${x + h * .533}" cy="${y + h * .747}" r="${h * .027}" fill="#000"/></mask>` : '';
    return `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${fin ? `<set attributeName="opacity" to="0" begin="${fin}s"/>` : ''}${masque}<ellipse cx="${x + h / 3}" cy="${sol - 3}" rx="${h * .205}" ry="${h * .034}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><image href="personnages/samuel-${pose}.webp" x="${x}" y="${y}" width="${h * 2 / 3}" height="${h}"${masque ? ' mask="url(#as-sable)"' : ''}/></g>`; };
  // Un geste : [[pose, début en secondes], …], chaque pose remplace la précédente
  const AS_GESTE = (suite, x, h = 184, sol = AS_SOL) => suite.map(([pose, d], i) => AS_PERSO(pose, x, d || 0, (suite[i + 1] || [])[1] || null, h, sol)).join('');
  // La balle de ces scènes, de la taille de celle des poses (à ses pieds : x + h × 0,347, sur la ligne du sol)
  const AS_PETITE = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#22402a" stroke-width="1"/>`;
  // Elle part à « debut » (au moment où Samuel la frappe) et suit le chemin d ; roule : elle ralentit avant de s'arrêter
  const AS_TIR = (d, debut, dur, roule = false, cls = 'an-vol2') => `<g opacity="0"><set attributeName="opacity" to="1" begin="${debut}s"/><path d="${d}" class="${cls}"/><circle r="4.6" fill="#fff" stroke="#22402a" stroke-width="1"><animateMotion begin="${debut}s" dur="${dur}s" fill="freeze" path="${d}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="${roule ? '0.2 0.7 0.35 1' : '0.3 0.3 0.5 1'}"/></circle></g>`;
  const AS_MOT = (x, y, t, coul = '#22402a', debut = 0, taille = 17) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="var(--body)" font-size="${taille}" font-weight="800" fill="${coul}" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke" opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${t}</text>`;
  // Un vert vu de côté, au premier plan, avec le trou et le drapeau
  const AS_VERT = `<ellipse cx="300" cy="192" rx="122" ry="24" fill="#5f8f45"/><ellipse cx="300" cy="190" rx="116" ry="21" fill="url(#an-vert-g)"/>` + AN_COUPE(318, 187, 7) + AN_DRAPEAU(318, 187, 72, 22);
  const BRINS = (y, debout = false) => `<path d="${Array.from({ length: 18 }, (_, k) => `M${40 + k * 19} ${y}${debout ? 'l0 -13' : 'q6 -3 11 -12'}`).join('')}" class="an-brin"/>`;

  // ---------- Étiquette ----------
  function vEtiquette() {
    $('#barTitle').textContent = 'Étiquette';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Je prépare du nouveau contenu.</b> En attendant, pose-moi ta question.</p>
        <div class="chips regles-chips"><button class="chip alt" type="button" data-apprq="${esc('Étiquette : qu’est-ce qui se fait au golf quand on joue avec des inconnus ?')}">Jouer avec des inconnus</button><button class="chip alt" type="button" data-apprq="${esc('Étiquette : comment demander à un groupe lent de nous laisser passer ?')}">Un groupe lent devant</button></div>
      </div></div>`;
  }

  // ---------- Académie ----------
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Une leçon : { cle?, titre, idee, points, exercice, sources?, anim?, aApprouver? }
  const ACADEMIE = [];
  // ---------- Animations à approuver (demande de Francois, 4 décembre 2026) ----------
  // Une leçon nouvelle porte une clé (cle) et aApprouver: true. Elle reste cachée tant que Francois ne l'a pas
  // approuvée dans la console de L'Établi (table « animations » du compte commun). La console montre l'aperçu :
  // app.lefanion.ai/?apercu=<cle> ouvre l'animation directement, même pas encore approuvée.
  // Les leçons sans aApprouver (dont toutes celles d'avant) s'affichent toujours.
  const COMPTE_URL = 'https://wwakxuzuhmdmweluafiz.supabase.co', COMPTE_CLE = 'sb_publishable_OyU2dc38EwE-kS8qdbkqpg_w2g-rTYd';   // projet « HoldingAI Compte », clé publique
  const APPROB = { statuts: ls.get('fanion.animations', {}) || {}, demande: false };
  function chargerApprobations() {
    if (APPROB.demande || ![...ACADEMIE, ...REGLES_CANADA].some(x => x.aApprouver)) return; APPROB.demande = true;
    fetch(COMPTE_URL + '/rest/v1/rpc/animations_statut', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: COMPTE_CLE, Authorization: 'Bearer ' + COMPTE_CLE }, body: JSON.stringify({ p_app: 'fanion' }) })
      .then(r => r.ok ? r.json() : null).then(d => {
        if (!d || typeof d !== 'object') return;
        const avant = JSON.stringify(APPROB.statuts); APPROB.statuts = d; ls.set('fanion.animations', d);
        if (avant !== JSON.stringify(d) && ['academie', 'regles'].includes(S.view)) render();
      }).catch(() => { });
  }
  const leconVue = x => !x.aApprouver || APPROB.statuts[x.cle] === 'approuvee';
  // Aperçu pour la console : ?apercu=<cle> montre seulement l'animation (sans connexion)
  function apercuAnimation(params) {
    const cle = params.get('apercu'); if (!cle) return false;
    const x = ACADEMIE.find(l => l.cle === cle) || REGLES_CANADA.find(r => r.cle === cle);
    $('#view').innerHTML = x ? `<section class="card"><span class="regle-n">Aperçu · ${x.n ? 'Règle ' + esc(x.n) : 'Académie'}</span><h3>${esc(x.titre)}</h3><p><b>${esc(x.idee || x.texte)}</b></p><button class="btn small regle-anim" type="button" data-apercu-rejouer><span aria-hidden="true">▶</span> Revoir l’animation</button></section>`
      : `<section class="card"><h3>Aperçu</h3><p class="note">Aucune animation ne porte la clé « ${esc(cle)} » dans cette version de l’app.</p></section>`;
    if (x) { const voir = () => animApprendre(x.anim, x.titre); $('[data-apercu-rejouer]').onclick = voir; voir(); }
    return true;
  }
  function vAcademie() {
    $('#barTitle').textContent = 'Académie';
    chargerApprobations();
    const vues = ACADEMIE.map((x, i) => [x, i]).filter(([x]) => leconVue(x));
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Je prépare du nouveau contenu.</b> En attendant, une question sur ton jeu ? Écris-la-moi.</p>
        <form class="regles-q" id="acadQ"><label class="sr-only" for="acadQIn">Ta question à ${esc(MARQUE.personnage)}</label>
          <input id="acadQIn" type="text" autocomplete="off" placeholder="Ex. : je tranche mes coups de départ" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${['Je tranche mes coups de départ', 'Je fais trop de 3 roulés', 'Je frappe le sol avant la balle'].map(q => `<button class="chip alt" type="button" data-apprq="${esc('Académie : ' + q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <div class="regles-liste">${vues.map(([x, i], n) => `<section class="card regle lecon" data-lecon="${i}"><span class="regle-n">Leçon ${n + 1}</span><h3>${esc(x.titre)}</h3><p><b>${esc(x.idee)}</b></p>
        <ul class="lecon-points">${x.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="lecon-ex"><b>Exercice.</b> ${esc(x.exercice)}</p>
        ${x.sources ? `<p class="note">Source : ${x.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}</p>` : ''}
        ${x.anim ? `<button class="btn small regle-anim" type="button" data-acad-anim="${i}"><span aria-hidden="true">▶</span> Regarder l’animation</button>` : ''}
        <div class="regle-liens"><button class="linkbtn" type="button" data-apprq="${esc('Académie, leçon « ' + x.titre + ' » : ')}">Demander à ${esc(MARQUE.personnage)}</button></div></section>`).join('')}</div>`;
  }

  // ---------- Laboratoire : l'analyse des parties d'un joueur ----------
  const TYPES_SCORE = [['Aigle ou mieux', d => d <= -2], ['Oiselet', d => d === -1], ['Normale', d => d === 0], ['Boguey', d => d === 1], ['Double ou pire', d => d >= 2]];
  function analyseJoueur(parties, nom) {
    const n = L.norm(nom), a = { trous: 0, parType: { 3: [], 4: [], 5: [] }, types: TYPES_SCORE.map(() => 0), aller: [], retour: [], parTrou: {}, rondes: [], roules: [] };
    parties.slice().sort((x, y) => x.createdAt - y.createdAt).forEach(g => {
      const i = g.players.findIndex(p => L.norm(p.name) === n); if (i < 0) return;
      const [h0, h1] = L.holeRange(g); let tot = 0, joues = 0;
      for (let h = h0; h <= h1; h++) {
        const s = ((g.scores || {})[h] || [])[i]; if (s == null) continue;
        const par = L.holeInfo(g, h, i).par, d = s - par;
        a.trous++; joues++; tot += d;
        (a.parType[par] || (a.parType[par] = [])).push(d);
        a.types[TYPES_SCORE.findIndex(([, f]) => f(d))]++;
        (h <= 9 ? a.aller : a.retour).push(d);
        const k = (g.course.name || '') + ' · trou ' + h; (a.parTrou[k] = a.parTrou[k] || []).push(d);
        const pu = (((g.events || {})[h] || {}).putts || [])[i]; if (pu != null) a.roules.push(pu);
      }
      if (joues === h1 - h0 + 1) a.rondes.push({ date: g.createdAt, trous: joues, ecart: tot, sur18: tot * 18 / joues });
    });
    return a;
  }
  const moy = l => l.length ? l.reduce((t, v) => t + v, 0) / l.length : null;
  const ecartTxt = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',');
  // Ce que Samuel conseille, à partir des chiffres (renvoie le texte et la leçon de l'Académie qui va avec)
  const LECON = t => ACADEMIE.findIndex(x => x.titre === t);
  function conseils(a) {
    const out = [], par = k => moy(a.parType[k] || []);
    const pires = [3, 4, 5].filter(k => (a.parType[k] || []).length >= 3).sort((x, y) => par(y) - par(x));
    if (pires.length >= 2 && par(pires[0]) - par(pires[pires.length - 1]) >= 0.3) {
      const k = pires[0];
      out.push(k === 3 ? ['Tes normales 3 te coûtent le plus : c’est le coup de fer vers le vert et le petit jeu autour.', LECON('Les coups d’approche')]
        : k === 5 ? ['Tes normales 5 te coûtent le plus : souvent un coup risqué de trop. Joue-les en trois bons coups.', LECON('Jouer intelligemment')]
        : ['Tes normales 4 te coûtent le plus : le coup de départ en jeu, puis viser le centre du vert.', LECON('Jouer intelligemment')]);
    }
    const doubles = a.types[4] / (a.trous || 1);
    if (doubles >= 0.2) out.push([`${Math.round(doubles * 100)} % de tes trous finissent en double boguey ou pire. Éviter ces gros scores, c’est la façon la plus rapide de baisser ton handicap.`, LECON('Jouer intelligemment')]);
    const r = moy(a.roules); if (r != null && a.roules.length >= 9 && r > 1.9) out.push([`Tu fais ${r.toFixed(1).replace('.', ',')} roulés par trou en moyenne. Travaille la vitesse des longs roulés pour éviter les 3 roulés.`, LECON('Les roulés : la vitesse d’abord')]);
    const al = moy(a.aller), re = moy(a.retour);
    if (a.aller.length >= 9 && a.retour.length >= 9 && Math.abs(al - re) >= 0.3) out.push([re > al ? 'Ton retour est moins bon que ton aller : la fatigue ou la concentration. Une routine stable aide à rester régulier jusqu’au bout.' : 'Ton aller est moins bon que ton retour : tu commences à froid. Quelques coups de pratique et des roulés avant de partir, ça aide.', LECON('La routine et la tête')]);
    if (!out.length) out.push(['Ton jeu est régulier d’une normale à l’autre. Continue de travailler ton petit jeu : c’est là qu’on gagne le plus de coups.', LECON('Les coups d’approche')]);
    return out;
  }
  // L'onglet « Mes parties » du Laboratoire (laboratoire.js)
  function laboParties() {
    if (S.laboList == null) {
      if (!S.laboChargement) { S.laboChargement = true; Store.listGames().then(l => { S.laboList = l; S.laboChargement = false; if (S.view === 'labo') render(); }).catch(() => { S.laboList = []; S.laboChargement = false; if (S.view === 'labo') render(); }); }
      return '<p class="note">Chargement des parties…</p>';
    }
    const parties = S.laboList.filter(g => g.course && g.players && Object.keys(g.scores || {}).length);
    const noms = [...new Map(parties.flatMap(g => g.players.map(p => [L.norm(p.name), p.name]))).values()].sort((x, y) => x.localeCompare(y, 'fr'));
    const moi = ls.get('pelland.me', '') || '';
    if (!S.laboNom || !noms.some(x => L.norm(x) === L.norm(S.laboNom))) S.laboNom = noms.find(x => L.norm(x) === L.norm(moi)) || noms[0] || '';
    const intro = `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Le Laboratoire analyse tes parties.</b> Là où tu perds des coups, par normale et par trou, et ce qui vaut la peine d’être travaillé. Plus tu joues de parties dans l’app, plus l’analyse est juste.</p></div></div>`;
    if (!noms.length) return intro + '<section class="card"><h2>Pas encore de parties</h2><p class="note">Joue une partie avec l’app (la carte de pointage) : son analyse apparaîtra ici.</p></section>';
    const a = analyseJoueur(parties, S.laboNom);
    const par = k => moy(a.parType[k] || []), rondes = a.rondes, der = rondes.slice(-5), avant = rondes.slice(0, -5);
    const pires = Object.entries(a.parTrou).filter(([, l]) => l.length >= 2).map(([k, l]) => [k, moy(l), l.length]).sort((x, y) => y[1] - x[1]).slice(0, 3);
    const maxType = Math.max(1, ...a.types);
    const tendance = der.length && avant.length ? moy(der.map(r => r.sur18)) - moy(avant.map(r => r.sur18)) : null;
    return intro + `<section class="card labo-choix"><label>Le joueur<select id="laboNom">${noms.map(x => `<option ${x === S.laboNom ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <p class="note">${a.trous} trous joués dans l’app · ${rondes.length} partie${rondes.length > 1 ? 's' : ''} complète${rondes.length > 1 ? 's' : ''}.</p></section>
      ${a.trous < 9 ? '<section class="card"><p class="note">Encore quelques trous à jouer avant une vraie analyse (au moins 9).</p></section>' : `
      <section class="card"><h2>Par normale</h2><p class="note">Coups au-dessus de la normale, en moyenne, sur chaque trou (au brut).</p>
        <div class="labo-chiffres">${[3, 4, 5].map(k => `<div><span>Normales ${k}</span><b>${ecartTxt(par(k))}</b><small>${(a.parType[k] || []).length} trous</small></div>`).join('')}</div></section>
      <section class="card"><h2>Tes scores</h2><div class="labo-barres">${TYPES_SCORE.map(([nom], j) => `<div class="labo-barre"><span>${nom}</span><i style="--p:${Math.round(100 * a.types[j] / maxType)}%"></i><b>${Math.round(100 * a.types[j] / a.trous)} %</b></div>`).join('')}</div></section>
      <section class="card"><h2>Aller et retour</h2><div class="labo-chiffres"><div><span>Trous 1 à 9</span><b>${ecartTxt(moy(a.aller))}</b><small>par trou</small></div><div><span>Trous 10 à 18</span><b>${ecartTxt(moy(a.retour))}</b><small>par trou</small></div>${a.roules.length ? `<div><span>Roulés</span><b>${moy(a.roules).toFixed(1).replace('.', ',')}</b><small>par trou (Snake)</small></div>` : ''}</div></section>
      ${rondes.length ? `<section class="card"><h2>Tendance</h2><p>${rondes.length} partie${rondes.length > 1 ? 's' : ''} complète${rondes.length > 1 ? 's' : ''}, en moyenne ${(m => `${Math.abs(m).toFixed(1).replace('.', ',')} coup${Math.abs(m) >= 2 ? 's' : ''} ${m >= 0 ? 'au-dessus' : 'sous'} de la normale`)(moy(rondes.map(r => r.sur18)))} sur 18 trous.${tendance != null ? ` Tes 5 dernières : ${tendance < 0 ? `<b>${Math.abs(tendance).toFixed(1).replace('.', ',')} coup${Math.abs(tendance) >= 2 ? 's' : ''} de mieux</b> qu’avant. Bravo !` : tendance > 0 ? `${tendance.toFixed(1).replace('.', ',')} coup${tendance >= 2 ? 's' : ''} de plus qu’avant.` : 'pareil qu’avant.'}` : ''}</p></section>` : ''}
      ${pires.length ? `<section class="card"><h2>Les trous qui te coûtent le plus</h2><ul class="labo-trous">${pires.map(([k, m, c]) => `<li><b>${esc(k.replace(/^Club de golf /i, ''))}</b> : ${ecartTxt(m)} en moyenne (${c} fois)</li>`).join('')}</ul></section>` : ''}
      <section class="card labo-conseils"><h2>Ce que ${esc(MARQUE.personnage)} te conseille</h2>
        ${conseils(a).map(([t, l]) => `<div class="labo-conseil"><p>${esc(t)}</p>${ACADEMIE[l] ? `<button class="linkbtn" type="button" data-acad-lecon="${l}">Leçon : ${esc(ACADEMIE[l].titre)}</button>` : ''}</div>`).join('')}
        <button class="btn small" type="button" data-labo-samuel>Demander à ${esc(MARQUE.personnage)} d’analyser mon jeu</button></section>`}`;
  }
  // Le résumé envoyé à Samuel pour une analyse plus poussée
  function resumeLabo() {
    const parties = (S.laboList || []).filter(g => g.course && g.players), a = analyseJoueur(parties, S.laboNom), par = k => ecartTxt(moy(a.parType[k] || []));
    return `Laboratoire : analyse mon jeu. ${a.trous} trous joués. Au-dessus de la normale par trou : normales 3 ${par(3)}, normales 4 ${par(4)}, normales 5 ${par(5)}. `
      + TYPES_SCORE.map(([nom], j) => `${nom} ${Math.round(100 * a.types[j] / (a.trous || 1))} %`).join(', ') + `. Aller ${ecartTxt(moy(a.aller))}, retour ${ecartTxt(moy(a.retour))} par trou.`
      + (a.roules.length ? ` ${moy(a.roules).toFixed(1)} roulés par trou.` : '') + ' Que devrais-je travailler en premier ?';
  }

  // ---------- Les clics et les questions ----------
  const animApprendre = (x, titre) => x && animer({ titre, vue: '0 0 400 230', fond: x.fond, etapes: x.etapes, seul: x.seul });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const q = e.target.closest('[data-apprq]'); if (q) { e.preventDefault(); openCaddie(q.dataset.apprq); return; }
    const aa = e.target.closest('[data-acad-anim]'); if (aa) { const x = ACADEMIE[+aa.dataset.acadAnim]; animApprendre(x.anim, x.titre); return; }
    const le = e.target.closest('[data-acad-lecon]'); if (le) { const i = +le.dataset.acadLecon; go('academie'); setTimeout(() => { const c = document.querySelector(`.lecon[data-lecon="${i}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('lecon-vue'); } }, 60); return; }
    if (e.target.closest('[data-labo-samuel]')) openCaddie(resumeLabo());
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'laboNom') { S.laboNom = e.target.value; render(); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'acadQ') { e.preventDefault(); const i = $('#acadQIn'), v = i.value.trim(); if (v) openCaddie('Académie : ' + v); i.value = ''; } });

  // ---------- Apprendre : l'onglet du téléphone et de l'iPad, qui mène aux quatre écrans ----------
  // Apprendre (Francois, 8 décembre 2026) : Académie, Règles et L’univers du golf, dans cet ordre. Le Laboratoire est une section à lui (9 décembre 2026).
  // L'Étiquette reste dans le code, mais n'est pas affichée ici.
  const APPRENDRE = [
    { vue: 'academie', icone: 'academie', titre: 'Académie', texte: 'Bientôt du nouveau contenu. Pose tes questions sur ton jeu à ' + MARQUE.personnage + '.' },
    { vue: 'regles', icone: 'regles', titre: 'Règles', texte: 'Bientôt du nouveau contenu. Pose tes questions sur les règles à ' + MARQUE.personnage + '.' },
    { vue: 'histoire', icone: 'histoire', titre: 'L’univers du golf', texte: 'Bientôt du nouveau contenu.' },
  ];
  function vApprendre() {
    $('#barTitle').textContent = 'Apprendre';
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, puis une carte par écran, la tuile porte l'icône
    return mrTete('Apprendre', 'Pour mieux connaître le golf.', '')
      + `<div class="mr-grille-app">${APPRENDRE.map(x => `<button type="button" class="mr-carte" data-apprendre="${x.vue}"><span class="mr-date mr-tuile-ico">${icone(x.icone)}</span><span class="mr-corps"><b>${esc(x.titre)}</b><span class="mr-h">${esc(x.texte)}</span></span></button>`).join('')}</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-apprendre]'); if (b) go(b.dataset.apprendre); });
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  function vHistoire() {
    $('#barTitle').textContent = 'L’univers du golf';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div><p><b>Je prépare du nouveau contenu.</b> Reviens bientôt.</p></div></div>`;
  }
  // ==== src/golf/animations-samuel.js ====
  // =====================================================================
  // Animations dont Samuel est le personnage, en grand dans le décor (demande de Francois, 10 décembre 2026).
  // Cachées tant que Francois ne les a pas acceptées dans la console : voir aApprouver et leconVue (apprendre.js).
  // Aperçu : ?apercu=regle-balle-eraflee et ?apercu=regle-quel-fer
  // =====================================================================
  // L'autre joueur : le golfeur au polo orange de l'image de groupe, seul
  const AS_AUTRE = (x, h = 170) => `<ellipse cx="${x + h * .21}" cy="${AS_SOL - 3}" rx="34" ry="6" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><svg x="${x}" y="${AS_SOL - h * .97}" width="${h * 225 / 580}" height="${h}" viewBox="625 20 225 580"><clipPath id="as-autre"><path d="M673 20H850V600H625V520L662 335Z"/></clipPath><g clip-path="url(#as-autre)"><image href="personnages/samuel-quatuor.webp" width="900" height="600"/></g></svg>`;
  const AS_FOND = AN_COTE(`<path d="M0 150 C60 118 120 140 180 128 S310 112 400 138 V152 H0Z" fill="#8bb46c" opacity=".8"/>${[[18, 134, 15], [44, 140, 12], [372, 130, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`).join('')}<ellipse cx="205" cy="160" rx="52" ry="6" fill="#9ccb72"/>${AN_DRAPEAU(205, 159, 34, 15)}`);
  // La balle vue de près, dans une loupe ; etat : 'eraflee' ou 'fendue'
  const AS_BALLE = (etat, r = 34, debut = 0) => `<circle r="${r}" fill="url(#an-balle-g)" stroke="#8d9488" stroke-width="1.5"/>${[[-.5, -.35], [0, -.55], [.5, -.35], [-.65, .1], [-.2, -.1], [.25, -.1], [.65, .1], [-.4, .45], [.05, .35], [.45, .5]].map(([x, y]) => `<circle cx="${x * r}" cy="${y * r}" r="${r * .09}" fill="#d3d6ca"/>`).join('')}<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${etat === 'fendue'
    ? `<path d="M${-r * .25} ${-r * .95} L${r * .08} ${-r * .4} L${-r * .16} ${-r * .05} L${r * .16} ${r * .4} L0 ${r * .97}" fill="none" stroke="#1b211d" stroke-width="${r * .13}" stroke-linejoin="round"/>`
    : etat === 'eraflee' ? `<g stroke="#8b8f86" stroke-width="${r * .07}" stroke-linecap="round"><path d="M${-r * .15} ${-r * .3}L${r * .5} ${-r * .55}M${-r * .05} ${-r * .12}L${r * .6} ${-r * .33}M${r * .1} ${r * .02}L${r * .55} ${-r * .12}"/></g>` : ''}</g>`;
  const AS_LOUPE = (x, y, r, svg, coul = '#fff') => `<circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#9ccb72" stroke="${coul}" stroke-width="5"/><g transform="translate(${x} ${y})">${svg}</g>`;
  const AS_OK = (x, y, debut = 0) => `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}<circle cx="${x}" cy="${y}" r="13" fill="#2D562B" stroke="#fff" stroke-width="2"/><path d="M${x - 6} ${y}l4 5 8-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const AS_BULLE = (x, y, l, t, pointe) => `<path d="M${pointe} ${y + 30}l8 20 14-20z" fill="#fff" stroke="#22402a" stroke-width="2"/><rect x="${x}" y="${y}" width="${l}" height="34" rx="14" fill="#fff" stroke="#22402a" stroke-width="2"/><path d="M${pointe + 2} ${y + 33}h18" stroke="#fff" stroke-width="5"/><text x="${x + l / 2}" y="${y + 23}" text-anchor="middle" font-family="var(--body)" font-size="16" font-weight="700" fill="#22402a">${t}</text>`;
  const AS_X = (x, y, t, debut) => `<g opacity="0" stroke="#c8372d" stroke-width="6" stroke-linecap="round"><set attributeName="opacity" to="1" begin="${debut}s"/><path d="M${x - t} ${y - t * .6}L${x + t} ${y + t * .6}M${x + t} ${y - t * .6}L${x - t} ${y + t * .6}"/></g>`;

  // Le trait entre la vraie balle, aux pieds de Samuel, et la loupe qui la montre de près
  const AS_LIEN = (x, y) => `<path d="M${x} ${y} L238 156" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".9"/>`;

  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Les règles qui ont une animation
  REGLES_CANADA.forEach((r, i) => { if (r.anim) ANIMS_REGLES[i] = { titre: r.titre, vue: '0 0 400 230', ...r.anim }; });
  // ==== src/golf/laboratoire.js ====
  // =====================================================================
  // Laboratoire (demande de Francois, 9 décembre 2026) : une section à lui, avec trois onglets.
  //  - Mes parties : l'analyse des parties (laboParties, apprendre.js).
  //  - Mon élan : on filme son élan (ou on choisit une vidéo), on le regarde au ralenti ou image par image, on trace des
  //    lignes dessus, puis on choisit 4 images clés (adresse, sommet, impact, fin) que Samuel commente (/api/elan, worker.js).
  //    La vidéo reste sur le téléphone : seules les images clés, réduites, partent vers Samuel, et rien n'est gardé là-bas.
  //  - Mes notes : des notes privées, avec des étiquettes (table notes_labo : chacun ne voit que les siennes).
  // =====================================================================
  const LABO_ONGLETS = [['parties', 'Mes parties'], ['elan', 'Mon élan'], ['notes', 'Mes notes']];
  function vLabo() {
    $('#barTitle').textContent = 'Laboratoire';
    const t = LABO_ONGLETS.some(x => x[0] === S.laboTab) ? S.laboTab : 'parties';
    return mrTete('Laboratoire', 'Tes parties, ton élan et tes notes.', '')
      + `<div class="labo-onglets" role="tablist">${LABO_ONGLETS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === t}" class="${k === t ? 'actif' : ''}" data-labo-tab="${k}">${esc(n)}</button>`).join('')}</div>`
      + (t === 'elan' ? laboElan() : t === 'notes' ? laboNotes() : laboParties());
  }

  // ---------------- Mon élan ----------------
  // L'état de la vidéo reste ici (pas dans S) : l'adresse locale de la vidéo, la position, les lignes et les images clés.
  // temps : le moment de chaque image clé dans la vidéo, pour le tempo. b : le deuxième élan, pour comparer côte à côte.
  const ELAN_CLES = ['Adresse', 'Sommet', 'Impact', 'Fin'];
  const ELAN_AIDE = ['juste avant que le bâton parte', 'le haut de la montée', 'le bâton touche la balle', 'la fin de l’élan'];
  const ELAN_SAMUEL = ['samuel-adresse', 'samuel-haut-elan', 'samuel-impact', 'samuel-fin-elan'];   // les poses de l'Académie
  const elan = { url: '', t: 0, vitesse: 0.5, trace: false, lignes: [], cles: [null, null, null, null], temps: [null, null, null, null], note: '', reponse: '', occupe: false, erreur: '', comp: '', b: { url: '', t: 0 } };
  const IMAGE = 1 / 30;   // une image, à 30 images par seconde
  const sec = x => x.toFixed(2).replace('.', ',') + ' s';
  // Le tempo (demande de Francois, 9 décembre 2026) : le temps de la montée (adresse → sommet) sur celui de la descente
  // (sommet → impact). Chez les bons joueurs, autour de 3 pour 1. Le rapport reste juste même si la vidéo est au ralenti.
  function tempoElan() {
    const [a, s, i] = elan.temps;
    if (a == null || s == null || i == null || !(s > a && i > s)) return null;
    const montee = s - a, descente = i - s;
    return { montee, descente, rapport: montee / descente };
  }
  function tempoHtml() {
    const t = tempoElan();
    if (!t) return elan.temps.filter(x => x != null).length >= 2 && elan.temps[0] != null && elan.temps[1] != null && elan.temps[2] != null
      ? '<p class="warn">Pour le tempo, les images Adresse, Sommet et Impact doivent être dans l’ordre de la vidéo.</p>'
      : '<p class="note">Prends l’adresse, le sommet et l’impact : je mesure ton tempo.</p>';
    const r = t.rapport, txt = r.toFixed(1).replace('.', ',');
    const avis = r < 2.3 ? 'Ta montée est rapide par rapport à ta descente. Essaie de monter plus calmement : compte « un, deux, trois » en montant et « quatre » à l’impact.'
      : r > 3.8 ? 'Ta montée est lente par rapport à ta descente. Ce n’est pas grave en soi, mais garde le même rythme d’un coup à l’autre, et laisse le bâton descendre sans ralentir.'
      : 'Tu es dans la zone des bons joueurs (autour de 3 pour 1). Garde ce rythme-là!';
    return `<div class="elan-tempo"><div class="labo-chiffres"><div><span>Montée</span><b>${sec(t.montee)}</b></div><div><span>Descente</span><b>${sec(t.descente)}</b></div><div><span>Tempo</span><b>${txt} pour 1</b><small>les pros : environ 3 pour 1</small></div></div>
      <p>${avis}</p><p class="note">Si ta vidéo est au ralenti, les secondes sont étirées, mais le tempo (le rapport) reste juste.</p></div>`;
  }
  function laboElan() {
    setTimeout(brancherElan, 0);
    const pret = elan.cles.filter(Boolean).length, deux = elan.comp === 'video' && elan.b.url;
    const cadreA = `<div class="elan-un">${deux ? '<b class="elan-qui">Élan 1</b>' : ''}<div class="elan-cadre"><video id="elanVid" src="${elan.url}" playsinline muted preload="auto"></video><canvas id="elanTrait" class="${elan.trace ? 'actif' : ''}"></canvas></div>
        <input id="elanPos" class="elan-pos" type="range" min="0" max="1000" value="0" aria-label="Position dans la vidéo"></div>`;
    const cadreB = deux ? `<div class="elan-un"><b class="elan-qui">Élan 2 <label class="linkbtn">changer<input id="elanFichierB" type="file" accept="video/*" hidden></label></b><div class="elan-cadre"><video id="elanVidB" src="${elan.b.url}" playsinline muted preload="auto"></video></div>
        <input id="elanPosB" class="elan-pos" type="range" min="0" max="1000" value="0" aria-label="Position dans la deuxième vidéo"></div>` : '';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Filme ton élan, je te dis quoi travailler.</b> Filme de côté ou de face, à hauteur des mains, avec tout ton corps et le bâton dans l’image. Choisis ensuite les 4 images clés : je mesure ton tempo, je te montre mes poses à côté des tiennes, et je te dis quoi travailler.</p>
        <p class="note">Ta vidéo reste sur ton téléphone. Seules les images clés me sont envoyées, et je ne les garde pas.</p></div></div>
      <section class="card elan">
        <label class="btn elan-choisir"><span aria-hidden="true">🎥</span> ${elan.url ? 'Choisir une autre vidéo' : 'Filmer ou choisir une vidéo'}<input id="elanFichier" type="file" accept="video/*" hidden></label>
        ${elan.url ? `<div class="${deux ? 'elan-duo' : ''}">${cadreA}${cadreB}</div>
        <div class="elan-ctrl">
          <button class="btn ghost small" type="button" data-elan="recule" aria-label="Une image en arrière">‹ 1 image</button>
          <button class="btn small" type="button" data-elan="jouer">▶ ${deux ? 'Jouer les deux' : 'Jouer'}</button>
          <button class="btn ghost small" type="button" data-elan="avance" aria-label="Une image en avant">1 image ›</button>
          <label class="elan-vitesse">Vitesse <select id="elanVitesse">${[0.1, 0.25, 0.5, 1].map(v => `<option value="${v}" ${v === elan.vitesse ? 'selected' : ''}>${v === 1 ? 'normale' : String(v).replace('.', ',') + ' ×'}</option>`).join('')}</select></label>
        </div>
        ${deux ? '<p class="note">Place chaque vidéo au même moment avec sa barre (par exemple à l’adresse), puis joue ou avance : les deux élans avancent ensemble.</p>' : ''}
        <div class="elan-ctrl">
          <button class="btn ghost small${elan.trace ? ' actif' : ''}" type="button" data-elan="trace">✏️ ${elan.trace ? 'Tracer : en marche' : 'Tracer une ligne'}</button>
          ${elan.lignes.length ? '<button class="btn ghost small" type="button" data-elan="effacer">Effacer les lignes</button>' : ''}
        </div>
        <p class="note">${elan.trace ? 'Glisse le doigt sur la vidéo pour tracer une ligne (le plan du bâton, la ligne des épaules, la position de la tête).' : 'Avance image par image jusqu’au bon moment, puis touche l’image clé qui correspond.'}</p>
        <h3>Les images clés</h3>
        <div class="elan-cles">${ELAN_CLES.map((n, i) => `<button type="button" class="elan-cle${elan.cles[i] ? ' prise' : ''}" data-elan-cle="${i}">${elan.cles[i] ? `<img src="data:image/jpeg;base64,${elan.cles[i]}" alt="">` : '<span class="elan-vide" aria-hidden="true">＋</span>'}<b>${n}</b><small>${elan.cles[i] ? 'Reprendre' : esc(ELAN_AIDE[i])}</small></button>`).join('')}</div>
        <h3>Ton tempo</h3>
        ${tempoHtml()}
        <h3>Comparer</h3>
        <div class="elan-ctrl elan-comp">
          <button class="btn ghost small${elan.comp === 'samuel' ? ' actif' : ''}" type="button" data-elan="comp-samuel">À côté de ${esc(MARQUE.personnage)}</button>
          <button class="btn ghost small${elan.comp === 'video' ? ' actif' : ''}" type="button" data-elan="comp-video">Avec un autre de mes élans</button>
        </div>
        ${elan.comp === 'samuel' ? `<div class="elan-paires">${ELAN_CLES.map((n, i) => `<figure><div>${elan.cles[i] ? `<img src="data:image/jpeg;base64,${elan.cles[i]}" alt="Toi : ${n}">` : `<span class="elan-vide">Prends l’image « ${n} »</span>`}<img src="personnages/${ELAN_SAMUEL[i]}.webp" alt="${esc(MARQUE.personnage)} : ${n}"></div><figcaption>${n} : toi · ${esc(MARQUE.personnage)}</figcaption></figure>`).join('')}</div>` : ''}
        ${elan.comp === 'video' && !elan.b.url ? `<label class="btn ghost elan-choisir"><span aria-hidden="true">🎥</span> Choisir le deuxième élan<input id="elanFichierB" type="file" accept="video/*" hidden></label><p class="note">Par exemple ton élan du mois dernier, ou celui d’un ami. Les deux vidéos restent sur ton téléphone.</p>` : ''}
        <label class="elan-note">Ce que tu sens ou ce que tu travailles (facultatif)<textarea id="elanNote" rows="2" maxlength="500" placeholder="Ex. : je tranche avec le driver">${esc(elan.note)}</textarea></label>
        <button class="btn" type="button" data-elan="samuel" ${pret < 2 || elan.occupe ? 'disabled' : ''}>${elan.occupe ? 'Samuel regarde ton élan…' : `Demander à ${esc(MARQUE.personnage)} d’analyser mon élan`}</button>
        ${pret < 2 ? '<p class="note">Choisis au moins deux images clés (les quatre, c’est mieux).</p>' : ''}` : ''}
        ${elan.erreur ? `<p class="warn">${esc(elan.erreur)}</p>` : ''}
      </section>
      ${elan.reponse ? `<section class="card elan-reponse"><h2>Ce que ${esc(MARQUE.personnage)} voit</h2><div class="elan-texte">${esc(elan.reponse).replace(/\n/g, '<br>')}</div>
        <div class="row"><button class="btn small" type="button" data-elan="garder">Garder dans mes notes</button></div></section>` : ''}`;
  }
  const vidsElan = () => [$('#elanVid'), elan.comp === 'video' ? $('#elanVidB') : null].filter(Boolean);
  // Branché après chaque affichage : les vidéos, les curseurs de position et le dessin des lignes
  function brancherElan() {
    const f = $('#elanFichier'); if (f && !f._b) { f._b = 1; f.onchange = () => { const x = f.files && f.files[0]; if (!x) return;
      if (elan.url) URL.revokeObjectURL(elan.url);
      Object.assign(elan, { url: URL.createObjectURL(x), t: 0, lignes: [], cles: [null, null, null, null], temps: [null, null, null, null], reponse: '', erreur: '' }); render(); }; }
    const fb = $('#elanFichierB'); if (fb && !fb._b) { fb._b = 1; fb.onchange = () => { const x = fb.files && fb.files[0]; if (!x) return;
      if (elan.b.url) URL.revokeObjectURL(elan.b.url);
      elan.b = { url: URL.createObjectURL(x), t: 0 }; render(); }; }
    const vb = $('#elanVidB'), posB = $('#elanPosB');
    if (vb && !vb._b) { vb._b = 1;
      vb.onloadedmetadata = () => { vb.playbackRate = elan.vitesse; if (elan.b.t) vb.currentTime = Math.min(elan.b.t, vb.duration || 0); };
      vb.ontimeupdate = () => { elan.b.t = vb.currentTime; if (posB && vb.duration) posB.value = Math.round(1000 * vb.currentTime / vb.duration); };
      if (posB) posB.oninput = () => { if (vb.duration) { vb.pause(); vb.currentTime = vb.duration * posB.value / 1000; } }; }
    const v = $('#elanVid'), c = $('#elanTrait'), pos = $('#elanPos'); if (!v || v._b) return; v._b = 1;
    const bJouer = document.querySelector('[data-elan="jouer"]'), deux = !!vb;
    const ajuster = () => { c.width = v.clientWidth; c.height = v.clientHeight; dessiner(); };
    const dessiner = (enCours) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#ffd23f';
      [...elan.lignes, ...(enCours ? [enCours] : [])].forEach(l => { g.beginPath(); g.moveTo(l[0] * c.width, l[1] * c.height); g.lineTo(l[2] * c.width, l[3] * c.height); g.stroke(); }); };
    v.onloadedmetadata = () => { v.playbackRate = elan.vitesse; if (elan.t) v.currentTime = Math.min(elan.t, v.duration || 0); ajuster(); };
    v.onloadeddata = ajuster;
    v.ontimeupdate = () => { elan.t = v.currentTime; if (pos && v.duration) pos.value = Math.round(1000 * v.currentTime / v.duration); };
    v.onplay = () => { if (bJouer) bJouer.textContent = '⏸ Pause'; };
    v.onpause = v.onended = () => { if (bJouer) bJouer.textContent = deux ? '▶ Jouer les deux' : '▶ Jouer'; };
    if (pos) pos.oninput = () => { if (v.duration) { v.pause(); v.currentTime = v.duration * pos.value / 1000; } };
    window.addEventListener('resize', ajuster, { once: true });
    let dep = null;
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    c.onpointerdown = e => { if (!elan.trace) return; e.preventDefault(); c.setPointerCapture(e.pointerId); dep = pt(e); };
    c.onpointermove = e => { if (dep) dessiner([...dep, ...pt(e)]); };
    c.onpointerup = e => { if (!dep) return; const l = [...dep, ...pt(e)]; dep = null; if (Math.hypot(l[2] - l[0], l[3] - l[1]) > 0.02) { elan.lignes.push(l); render(); } else dessiner(); };
    const note = $('#elanNote'); if (note) note.oninput = () => { elan.note = note.value; };
  }
  // L'image affichée, réduite (768 px de large au plus), en JPEG : sans les lignes tracées
  function imageElan(v) {
    const k = Math.min(1, 768 / (v.videoWidth || 768)), c = document.createElement('canvas');
    c.width = Math.round((v.videoWidth || 640) * k); c.height = Math.round((v.videoHeight || 360) * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8).split(',')[1];
  }
  async function analyserElan() {
    const images = elan.cles.filter(Boolean);
    if (images.length < 2 || elan.occupe) return;
    if (Store.mode !== 'cloud' || Store.needLogin) { elan.erreur = 'Connecte-toi pour demander à Samuel.'; render(); return; }
    elan.occupe = true; elan.erreur = ''; render();
    const t = tempoElan();
    const note = [elan.note.trim(), t ? `Tempo mesuré dans la vidéo : montée ${sec(t.montee)}, descente ${sec(t.descente)}, ${t.rapport.toFixed(1)} pour 1.` : ''].filter(Boolean).join(' ');
    try {
      const tok = await Store.token();
      const r = await fetch(MARQUE.api + '/api/elan', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ images, note }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Samuel n’a pas pu répondre.');
      elan.reponse = d.text || '';
    } catch (e) { elan.erreur = e.message || 'Samuel n’a pas pu répondre. Réessaie dans un instant.'; }
    elan.occupe = false; if (S.view === 'labo') render();
    setTimeout(() => { const x = document.querySelector('.elan-reponse'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }

  // ---------------- Mes notes ----------------
  // Dans le compte (table notes_labo, privée) ; en mode local, sur l'appareil
  const NOTES_LOCAL = 'fanion.notesLabo';
  const etiquettesDe = txt => { const vu = new Set(), out = [];
    String(txt || '').split(/[,#\n]/).map(x => x.trim().slice(0, 30)).filter(Boolean).forEach(x => { const k = L.norm(x); if (!vu.has(k) && out.length < 12) { vu.add(k); out.push(x); } }); return out; };
  async function chargerNotes() {
    if (S.notesChargement) return; S.notesChargement = true;
    try {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('notes_labo').select('*').order('modifie_le', { ascending: false }); if (r.error) throw r.error; S.notesLabo = r.data || []; }
      else S.notesLabo = ls.get(NOTES_LOCAL, []) || [];
      S.notesErreur = '';
    } catch (e) { S.notesLabo = S.notesLabo || []; S.notesErreur = 'Les notes n’ont pas pu être chargées. ' + (e.message || ''); }
    S.notesChargement = false; if (S.view === 'labo' || S.view === 'game') render();
  }
  async function enregistrerNote(texte, etiquettes, id, terrain = '', trou = null) {
    terrain = String(terrain || '').trim().slice(0, 120); trou = terrain && +trou >= 1 && +trou <= 27 ? +trou : null;
    texte = String(texte || '').trim().slice(0, 5000); if (!texte) { toast('Écris d’abord ta note.'); return false; }
    try {
      if (Store.mode === 'cloud') {
        const q = id ? Store.sb.from('notes_labo').update({ texte, etiquettes, terrain, trou, modifie_le: new Date().toISOString() }).eq('id', id) : Store.sb.from('notes_labo').insert({ texte, etiquettes, terrain, trou });
        const r = await q.select().single(); if (r.error) throw r.error;
        S.notesLabo = [r.data, ...(S.notesLabo || []).filter(n => n.id !== r.data.id)];
      } else {
        const now = new Date().toISOString(), l = (S.notesLabo || []).filter(n => n.id !== id), avant = (S.notesLabo || []).find(n => n.id === id);
        S.notesLabo = [{ id: id || 'n' + Date.now().toString(36), texte, etiquettes, terrain, trou, cree_le: avant ? avant.cree_le : now, modifie_le: now }, ...l];
        ls.set(NOTES_LOCAL, S.notesLabo);
      }
      return true;
    } catch (e) { toast('La note n’a pas pu être enregistrée : ' + (e.message || e)); return false; }
  }
  async function effacerNote(id) {
    try {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('notes_labo').delete().eq('id', id); if (r.error) throw r.error; }
      S.notesLabo = (S.notesLabo || []).filter(n => n.id !== id);
      if (Store.mode !== 'cloud') ls.set(NOTES_LOCAL, S.notesLabo);
      toast('Note effacée.');
    } catch (e) { toast('La note n’a pas pu être effacée : ' + (e.message || e)); }
    S.noteEfface = null; render();
  }
  function laboNotes() {
    if (S.notesLabo == null) { setTimeout(chargerNotes, 0); return '<p class="note">Chargement de tes notes…</p>'; }
    const toutes = S.notesLabo, compte = new Map();
    toutes.forEach(n => (n.etiquettes || []).forEach(e => { const k = L.norm(e); const x = compte.get(k) || { nom: e, n: 0 }; x.n++; compte.set(k, x); }));
    const etiq = [...compte.values()].sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, 'fr'));
    const filtre = S.notesFiltre && compte.has(L.norm(S.notesFiltre)) ? S.notesFiltre : '', cherche = L.norm(S.notesCherche || '');
    const carnet = S.notesFiltre === '⛳';
    const liste = toutes.filter(n => (carnet ? n.terrain : !filtre || (n.etiquettes || []).some(e => L.norm(e) === L.norm(filtre))) && (!cherche || L.norm(n.texte + ' ' + (n.etiquettes || []).join(' ')).includes(cherche)));
    const ed = S.noteEdit ? toutes.find(n => n.id === S.noteEdit) : null;
    const quand = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${S.notesErreur ? `<p class="warn">${esc(S.notesErreur)}</p>` : ''}
      <section class="card notes-form"><h2>${ed ? 'Modifier la note' : 'Nouvelle note'}</h2>
        <textarea id="noteTexte" rows="4" maxlength="5000" placeholder="Ce que tu as appris, ce que tu travailles, un conseil reçu…">${esc(ed ? ed.texte : S.noteBrouillon || '')}</textarea>
        <label class="notes-etiq">Étiquettes <small>(séparées par des virgules)</small><input id="noteEtiq" type="text" maxlength="300" placeholder="driver, tempo, petit jeu" value="${esc(ed ? (ed.etiquettes || []).join(', ') : S.noteEtiqBrouillon || '')}"></label>
        <div class="notes-lieu"><label>Terrain <small>(facultatif : pour ton carnet de terrain)</small><input id="noteTerrain" type="text" maxlength="120" list="noteTerrains" placeholder="Ex. : Club de golf Pelland" value="${esc(ed ? ed.terrain || '' : S.noteTerrainBrouillon || '')}"></label>
          <label>Trou<select id="noteTrou"><option value="">Tout le terrain</option>${Array.from({ length: 18 }, (_, i) => i + 1).map(n => `<option value="${n}" ${String(ed ? ed.trou || '' : S.noteTrouBrouillon || '') === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <datalist id="noteTerrains">${terrainsConnus().map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
        ${etiq.length ? `<div class="notes-sugg">${etiq.slice(0, 12).map(x => `<button type="button" class="chip" data-note-ajout-etiq="${esc(x.nom)}">+ ${esc(x.nom)}</button>`).join('')}</div>` : ''}
        <div class="row"><button class="btn" type="button" data-note="enregistrer">${ed ? 'Enregistrer' : 'Ajouter la note'}</button>${ed ? '<button class="btn ghost" type="button" data-note="annuler">Annuler</button>' : ''}</div>
        <p class="note">Avec un terrain et un trou, ta note apparaît sur la carte de pointage quand tu joues ce trou.</p>
        <p class="note">${Store.mode === 'cloud' ? 'Tes notes sont privées : toi seul les vois, sur tous tes appareils.' : 'En mode local, tes notes restent sur cet appareil.'}</p></section>
      <section class="card notes-liste"><div class="notes-tete"><h2>Mes notes <small>${toutes.length}</small></h2>
          <input id="noteCherche" type="search" placeholder="Chercher" value="${esc(S.notesCherche || '')}" aria-label="Chercher dans mes notes"></div>
        ${etiq.length || toutes.some(n => n.terrain) ? `<div class="notes-filtre"><button type="button" class="chip${filtre || carnet ? '' : ' actif'}" data-note-filtre="">Toutes</button>${toutes.some(n => n.terrain) ? `<button type="button" class="chip${carnet ? ' actif' : ''}" data-note-filtre="⛳">⛳ Carnet de terrain</button>` : ''}${etiq.map(x => `<button type="button" class="chip${L.norm(filtre) === L.norm(x.nom) ? ' actif' : ''}" data-note-filtre="${esc(x.nom)}">${esc(x.nom)} <small>${x.n}</small></button>`).join('')}</div>` : ''}
        ${liste.length ? liste.map(n => `<article class="note-carte"><div class="note-quand">${esc(quand(n.modifie_le || n.cree_le))}${n.terrain ? ` · <span class="note-lieu">⛳ ${esc(n.terrain.replace(/^Club de golf /i, ''))}${n.trou ? ` · trou ${n.trou}` : ''}</span>` : ''}</div><p class="note-texte">${esc(n.texte).replace(/\n/g, '<br>')}</p>
            ${(n.etiquettes || []).length ? `<div class="note-etiqs">${n.etiquettes.map(e => `<button type="button" class="chip" data-note-filtre="${esc(e)}">${esc(e)}</button>`).join('')}</div>` : ''}
            <div class="row note-actions">${S.noteEfface === n.id ? `<span>Effacer cette note?</span><button class="btn small danger" type="button" data-note-effacer-oui="${esc(n.id)}">Oui, effacer</button><button class="btn ghost small" type="button" data-note="annuler-effacer">Non</button>`
              : `<button class="linkbtn" type="button" data-note-modifier="${esc(n.id)}">Modifier</button><button class="linkbtn" type="button" data-note-effacer="${esc(n.id)}">Effacer</button>`}</div></article>`).join('')
          : `<p class="note">${toutes.length ? 'Aucune note ne correspond.' : 'Pas encore de note. Écris la première ci-dessus.'}</p>`}</section>`;
  }

  // ---------------- Le carnet de terrain (demande de Francois, 9 décembre 2026) ----------------
  // Les terrains déjà joués (et le catalogue du Québec s'il est chargé), pour remplir le champ « Terrain »
  function terrainsConnus() {
    const m = new Map();
    [S.game, ...(S.laboList || []), ...(S.historyList || [])].forEach(g => { const n = g && g.course && g.course.name; if (n) m.set(L.norm(n), n); });
    if (m.size < 400) (window.QC_COURSES || []).forEach(c => { if (c.name && !m.has(L.norm(c.name))) m.set(L.norm(c.name), c.name); });
    return [...m.values()].slice(0, 400);
  }
  const memeTerrain = (a, b) => !!a && !!b && L.norm(a).replace(/^club de golf /, '') === L.norm(b).replace(/^club de golf /, '');
  // Sur la carte de pointage : mes notes pour ce trou (et, au trou 1, celles de tout le terrain). Privées : seulement les miennes.
  function carnetTrou(g, h) {
    if (!g || !g.course || vueFermee('labo')) return '';
    if (S.notesLabo == null) { if (Store.mode !== 'cloud' || !Store.needLogin) setTimeout(chargerNotes, 0); return ''; }
    const l = S.notesLabo.filter(n => memeTerrain(n.terrain, g.course.name) && (n.trou === h || (!n.trou && h === (L.holeRange(g)[0] || 1))));
    const ajout = `<button class="linkbtn" type="button" data-carnet-ajout="${h}">+ Note pour ce trou</button>`;
    if (!l.length) return `<div class="carnet-trou vide">${ajout}</div>`;
    return `<div class="carnet-trou"><b>📝 Ton carnet${l.some(n => !n.trou) ? '' : ` · trou ${h}`}</b>${l.map(n => `<p>${n.trou ? '' : '<small>Tout le terrain : </small>'}${esc(n.texte).replace(/\n/g, '<br>')}</p>`).join('')}${ajout}</div>`;
  }

  // ---------------- Les clics ----------------
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('[data-carnet-ajout]'); if (!c || !S.game) return;
    Object.assign(S, { laboTab: 'notes', noteEdit: null, noteTerrainBrouillon: S.game.course.name, noteTrouBrouillon: c.dataset.carnetAjout, notesFiltre: '' });
    go('labo'); setTimeout(() => { const x = $('#noteTexte'); if (x) { x.focus(); x.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 60);
  });
  document.addEventListener('click', async e => {
    if (S.view !== 'labo' || !e.target.closest) return;
    const tab = e.target.closest('[data-labo-tab]'); if (tab) { S.laboTab = tab.dataset.laboTab; render(); return; }
    // Mon élan
    const a = e.target.closest('[data-elan]'), v = $('#elanVid');
    if (a) {
      const k = a.dataset.elan;
      const vs = vidsElan();
      if (k === 'jouer' && v) { if (v.paused) vs.forEach(x => { x.playbackRate = elan.vitesse; x.play().catch(() => { }); }); else vs.forEach(x => x.pause()); }
      else if ((k === 'avance' || k === 'recule') && v) vs.forEach(x => { x.pause(); x.currentTime = Math.max(0, Math.min(x.duration || 0, x.currentTime + (k === 'avance' ? IMAGE : -IMAGE))); });
      else if (k === 'comp-samuel' || k === 'comp-video') { const c = k === 'comp-samuel' ? 'samuel' : 'video'; elan.comp = elan.comp === c ? '' : c; render(); }
      else if (k === 'trace') { elan.trace = !elan.trace; render(); }
      else if (k === 'effacer') { elan.lignes = []; render(); }
      else if (k === 'samuel') analyserElan();
      else if (k === 'garder') { if (await enregistrerNote(`Mon élan, selon ${MARQUE.personnage} :\n${elan.reponse}`, ['élan', MARQUE.personnage])) { toast('Gardé dans tes notes.'); S.laboTab = 'notes'; S.notesFiltre = 'élan'; render(); } }
      return;
    }
    const cle = e.target.closest('[data-elan-cle]');
    if (cle && v) { if (v.readyState < 2) { toast('La vidéo se charge encore.'); return; } v.pause(); elan.cles[+cle.dataset.elanCle] = imageElan(v); elan.temps[+cle.dataset.elanCle] = v.currentTime; render(); return; }
    // Mes notes
    const n = e.target.closest('[data-note]');
    if (n) {
      const k = n.dataset.note;
      if (k === 'enregistrer') { const t = $('#noteTexte').value, et = etiquettesDe($('#noteEtiq').value);
        if (await enregistrerNote(t, et, S.noteEdit, $('#noteTerrain').value, $('#noteTrou').value)) { toast(S.noteEdit ? 'Note enregistrée.' : 'Note ajoutée.'); S.noteEdit = null; S.noteBrouillon = ''; S.noteEtiqBrouillon = ''; S.noteTerrainBrouillon = ''; S.noteTrouBrouillon = ''; render(); } }
      else if (k === 'annuler') { S.noteEdit = null; render(); }
      else if (k === 'annuler-effacer') { S.noteEfface = null; render(); }
      return;
    }
    const aj = e.target.closest('[data-note-ajout-etiq]');
    if (aj) { const i = $('#noteEtiq'), l = etiquettesDe(i.value); if (!l.some(x => L.norm(x) === L.norm(aj.dataset.noteAjoutEtiq))) l.push(aj.dataset.noteAjoutEtiq); i.value = l.join(', '); S.noteEtiqBrouillon = i.value; return; }
    const fi = e.target.closest('[data-note-filtre]'); if (fi) { S.notesFiltre = fi.dataset.noteFiltre; render(); return; }
    const mo = e.target.closest('[data-note-modifier]'); if (mo) { S.noteEdit = mo.dataset.noteModifier; render(); setTimeout(() => { const x = $('#noteTexte'); if (x) { x.focus(); x.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 40); return; }
    const ef = e.target.closest('[data-note-effacer]'); if (ef) { S.noteEfface = ef.dataset.noteEffacer; render(); return; }
    const oui = e.target.closest('[data-note-effacer-oui]'); if (oui) effacerNote(oui.dataset.noteEffacerOui);
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'elanVitesse') { elan.vitesse = +e.target.value; vidsElan().forEach(v => { v.playbackRate = elan.vitesse; }); } });
  document.addEventListener('input', e => {
    if (!e.target) return;
    if (e.target.id === 'noteTexte' && !S.noteEdit) S.noteBrouillon = e.target.value;
    else if (e.target.id === 'noteEtiq' && !S.noteEdit) S.noteEtiqBrouillon = e.target.value;
    else if (e.target.id === 'noteTerrain' && !S.noteEdit) S.noteTerrainBrouillon = e.target.value;
    else if (e.target.id === 'noteTrou' && !S.noteEdit) S.noteTrouBrouillon = e.target.value;
    else if (e.target.id === 'noteCherche') { S.notesCherche = e.target.value; clearTimeout(S._ncT); S._ncT = setTimeout(() => { render(); const x = $('#noteCherche'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); }
  });
  // ==== src/golf/organiser.js ====
  // =====================================================================
  // Organiser des parties (demande de Francois, 2 décembre 2026). Le déroulement :
  //  1. L'organisateur propose un terrain et une ou plusieurs dates (chaque date = une partie), le nombre de foursomes
  //     réservés par date, une date butoir, des rappels et le délai de relance.
  //  2. Les joueurs de l'organisateur (« Mes joueurs ») sont invités (notification et texto) et répondent Oui ou Non à chaque date ; tout le monde voit en direct
  //     qui vient (l'écran se met à jour tout seul).
  //  3. À la date butoir, si une date n'a pas des foursomes complets (ex. 11 inscrits), les joueurs sont relancés : ils ont le
  //     délai choisi par l'organisateur pour s'ajouter. Ensuite, on peut encore s'ajouter à la dernière minute s'il reste
  //     de la place.
  //  4. L'organisateur forme les foursomes, nomme un responsable par foursome, choisit le jeu, les montants et, s'il le
  //     veut, un jeu de plus (Snake, Junk, Bingo Bango Bongo). Les joueurs sont prévenus.
  //  5. Le jour venu, le responsable touche « Commencer la partie » : la carte de pointage est déjà remplie.
  // Les rappels et la relance automatiques partent du serveur (minuterie de worker.js) ; ici, l'organisateur peut aussi
  // les envoyer lui-même. Les données restent dans la table « offres » (champ data), avec les anciens champs.
  // =====================================================================
  const RAPPELS = [
    { k: 'j3', nom: '3 jours avant la date butoir', quand: o => o.deadline - 3 * 864e5 },
    { k: 'veille', nom: 'La veille de la date butoir', quand: o => o.deadline - 864e5 },
    { k: 'matin', nom: 'Le matin de la date butoir (8 h)', quand: o => { const d = new Date(o.deadline); d.setHours(8, 0, 0, 0); return d.getTime(); } },
  ];
  const RELANCES = [[0, 'Ne pas relancer'], [6, '6 heures'], [12, '12 heures'], [24, '24 heures'], [48, '48 heures']];
  const court = n => String(n || '').replace(/^Club de golf /i, '');
  // Une invitation de mon propre coin (je l'organise) ou d'un autre organisateur (j'y réponds seulement)
  const monCoin = o => !o.groupId || o.groupId === Store.gid;
  // Mon nom chez cet organisateur (chacun a pu l'écrire à sa façon)
  function monNomDans(gid) { if (S.sansCompte) return S.inviteNom || ''; const x = (S.myPlayers || []).find(y => y.gid === (gid || Store.gid)); return (x && x.playerName) || ls.get('pelland.me', '') || ''; }
  function offreVisible(o) {
    if (o.type === 'liste') return false;   // les listes du trou d'un coup (listes.js) ne sont pas des invitations
    if (!o.etiquette || !o.invites || monCoin(o)) return true;
    const moi = L.norm(monNomDans(o.groupId)); return o.invites.some(n => L.norm(n) === moi);
  }
  // Les joueurs invités (actifs) : tous, ou ceux d'une étiquette
  const invitesDe = etId => (S.players || []).filter(p => !etId || (p.etiquettes || []).includes(etId));
  // Les notifications d'une invitation qui vise une étiquette ne vont qu'aux invités
  const idsInvites = o => o.etiquette && o.invites ? (S.players || []).filter(p => o.invites.some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) : undefined;
  const inscrits = (o, dt) => offreReps(o).filter(r => (r.dates || []).includes(dt)).sort((a, b) => (a.at || 0) - (b.at || 0)).map(r => r.name);
  const placesDe = o => (+o.departs || 0) * 4;   // 0 : pas de limite (anciennes offres)
  function etatOffre(o, now = Date.now()) {
    const relance = o.relance && now < o.relance.fin;
    const phase = now < o.deadline ? 'ouvert' : relance ? 'relance' : 'ferme';
    return { phase, ouvert: phase !== 'ferme', relance };
  }
  // Places encore libres pour une date : jusqu'au nombre de foursomes réservés ; sans limite, de quoi compléter le dernier foursome
  function placesLibres(o, dt) { const n = inscrits(o, dt).length, p = placesDe(o); return p ? Math.max(0, p - n) : (4 - n % 4) % 4; }
  const incomplet = (o, dt) => { const n = inscrits(o, dt).length; return n > 0 && n % 4 !== 0 && (!placesDe(o) || n < placesDe(o)); };
  const fmtHeure = ms => new Date(ms).toLocaleString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(' h 00', ' h').replace(/(\d+):(\d+)/, '$1 h $2');
  const lienOffre = o => `${location.origin + location.pathname}?offre=${o.id}`;

  // Les tertres : l'organisateur choisit le même pour tous, ou chaque joueur choisit le sien en répondant Oui (demande de Francois, 3 décembre 2026)
  const teesDu = nom => ((S.courses.find(x => x.name === nom) || {}).tees || []).map(t => t.name);
  const tertreDe = (o, nom) => { if (o.tertreChoix !== 'joueur') return o.tertre || ''; const r = offreReps(o).find(x => L.norm(x.name || '') === L.norm(nom || '')); return (r && r.tertre) || ''; };
  const tertreTexte = o => o.tertreChoix === 'joueur' ? 'chaque joueur choisit son tertre' : o.tertre ? 'tertre ' + o.tertre : '';
  // Le joueur dit Oui : on lui demande son tertre
  function choisirTertre(o, dt) {
    const me = monNomDans(o.groupId), moiJ = (S.players || []).find(x => L.norm(x.name) === L.norm(me)), avant = (o['rep_' + presKey(me)] || {}).tertre || (moiJ && moiJ.tertreDefaut), tees = (o.tertres && o.tertres.length) ? o.tertres : teesDu(o.course);
    if (!tees.length) return enregistrerReponse(dt, true);
    openSheet(`<h3>Quel tertre ?</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))}. Choisis ton tertre pour dire Oui.</p>
      <div class="seg org-tees">${tees.map(t => `<button type="button" data-ttee="${esc(t)}" aria-pressed="${t === avant}"><b>${esc(t)}</b></button>`).join('')}</div>
      <div class="row"><button class="btn ghost small" type="button" data-tannuler>Annuler</button></div>`, sh => {
      sh.querySelectorAll('[data-ttee]').forEach(b => b.onclick = () => { closeSheet(); enregistrerReponse(dt, true, b.dataset.ttee); });
      sh.querySelector('[data-tannuler]').onclick = closeSheet;
    });
  }

  // ---------- Le formulaire de l'organisateur ----------
  // Le terrain principal (demande de Francois, 3 décembre 2026) : celui qu'on utilise tout le temps, choisi d'avance
  // dans chaque nouvelle invitation ; on peut en prendre un autre en tout temps. Gardé dans la fiche de l'organisateur
  // (table joueurs, champ data) pour le retrouver sur tous ses appareils, et sur cet appareil.
  // Depuis le 6 décembre 2026, il se choisit seulement dans le Profil (décision de Francois) ; l'ancien choix gardé sur
  // l'appareil sert encore à qui n'a pas de fiche de joueur.
  const terrainPrincipal = () => { const moi = (S.players || []).find(p => p.id === meId()), t = (moi ? moi.terrainPrincipal : ls.get('pelland.terrainPrincipal.' + Store.gid, '')) || '';
    return S.courses.some(c => c.name === t) ? t : ''; };
  // Invitation pour une compétition (demande de Francois, 4 décembre 2026) : le même déroulement que pour une partie
  // (terrain, dates, date butoir, réponses Oui / Non en direct), avec le format de la compétition (comp). À la date butoir,
  // « Préparer la compétition » ouvre la compétition avec les inscrits, pour former les équipes.
  const FMT_COMP = () => COMP_INFO.filter(x => x.ready);
  function nouvelleInvitation(comp) {
    const dl = new Date(Date.now() + 3 * 864e5);
    S.orgDraft = { ...(comp ? { comp: FMT_COMP()[0].f } : {}), etiquette: '', course: terrainPrincipal() || (S.courses[0] || {}).name || '', place: '', dates: [''], du: '', au: '', departs: 2, deadline: dl.toISOString().slice(0, 10), heure: '18:00', rappels: ['veille', 'matin'], relanceH: 24, trous: '18', tchoix: 'org', tee: '' };
    render();
  }
  function formulaireHtml(f) {
    return `<section class="card org-form"><h2>Nouvelle invitation</h2>${f.comp ? '' : '<button class="btn ghost small" type="button" data-resa>Coller le courriel de réservation</button>'}
      ${f.comp ? `<label>Format<select id="ofFmt">${FMT_COMP().map(x => `<option value="${x.f}" ${x.f === f.comp ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      ${etiquettes().length ? `<label>Qui inviter<select id="ofEtiq"><option value="">Tous mes joueurs actifs (${invitesDe('').length})</option>${etiquettes().map(x => `<option value="${esc(x.id)}" ${f.etiquette === x.id ? 'selected' : ''}>${esc(x.nom)} (${invitesDe(x.id).length})</option>`).join('')}</select></label>` : ''}
      <label>Terrain<span class="org-terrain-l"><select id="ofCourse">${(() => { const pr = terrainPrincipal(); return [...S.courses].sort((a, b) => (b.name === pr) - (a.name === pr)).map(c => `<option value="${esc(c.name)}" ${c.name === f.course ? 'selected' : ''}>${esc(c.name)}${c.name === pr ? ' ★ principal' : ''}</option>`).join(''); })()}</select>
        <button type="button" class="btn ghost small" data-ofajoutterrain>＋ Ajouter des terrains</button></span></label>
      <div class="lbl">On joue</div>
      <div class="seg holes-seg">${[['18', '18 trous', '1 à 18'], ['front', '9 trous aller', '1 à 9'], ['back', '9 trous retour', '10 à 18']].map(([k, t, r]) => `<button type="button" data-oftrous="${k}" aria-pressed="${(f.trous || '18') === k}"><b>${t}</b><small>Trous ${r}</small></button>`).join('')}</div>
      ${f.comp ? `<div class="lbl">Période de la compétition</div>
      <div class="org-2"><label>Du<input type="date" id="ofDu" value="${esc(f.du || '')}"></label><label>Au<input type="date" id="ofAu" value="${esc(f.au || '')}"></label></div>
      <p class="note">Les joueurs jouent leurs matchs quand ils veulent pendant la période.</p>` : `<div class="lbl">Les parties (une par date)</div>
      ${f.dates.map((d, i) => `<div class="org-dt"><div class="row" style="flex-wrap:nowrap"><input type="date" data-ofd="${i}" value="${esc(String(d || '').slice(0, 10))}" aria-label="Date" style="flex:1;min-width:0"><button class="x" type="button" data-ofdx="${i}" aria-label="Retirer cette date">×</button></div><label class="org-fin"><span>Premier départ</span><input type="time" data-ofdeb="${i}" value="${esc(String(d || '').slice(11, 16))}"></label><label class="org-fin"><span>Dernier départ</span><input type="time" data-offin="${i}" value="${esc((f.fins || [])[i] || '')}"></label>${d ? dispoTexte(new Date(String(d).length > 11 ? d : String(d).slice(0, 10) + 'T00:00').getTime()) : ''}</div>`).join('')}
      ${f.prix || f.annule ? `<p class="note">${esc(infosResa({ prix: f.prix, annule: f.annule ? new Date(f.annule).getTime() : 0 }).join(' · '))}</p>` : ''}
      <p class="note">« Dernier départ » (facultatif) donne la plage horaire des départs.</p>
      <button class="btn ghost small" type="button" data-of="date">+ Ajouter une date</button>`}
      <label>Foursomes réservés${f.comp ? '' : ' par date'}<input id="ofDeparts" type="number" inputmode="numeric" min="1" max="20" value="${esc(f.departs)}"></label>
      <p class="note">${f.departs > 0 ? `${f.departs * 4} places${f.comp ? '' : ' par date'}.` : ''}</p>
      <div class="org-2"><label>Date butoir<input type="date" id="ofDeadline" value="${esc(f.deadline)}"></label><label>Heure<input type="time" id="ofHeure" value="${esc(f.heure)}"></label></div>
      <div class="lbl">Rappels à ceux qui n’ont pas répondu</div>
      ${RAPPELS.map(r => `<label class="org-coche"><input type="checkbox" data-ofr="${r.k}" ${f.rappels.includes(r.k) ? 'checked' : ''}> ${r.nom}</label>`).join('')}
      <label>S’il manque des joueurs à la date butoir, tes joueurs sont relancés et ont :<select id="ofRelance">${RELANCES.map(([h, t]) => `<option value="${h}" ${+f.relanceH === h ? 'selected' : ''}>${t}${h ? ' pour répondre' : ''}</option>`).join('')}</select></label>
      <div class="row"><button class="btn sms-btn" type="button" data-of="envoyer">Envoyer l’invitation à mes joueurs</button><button class="btn ghost small" type="button" data-of="annuler">Annuler</button></div></section>`;
  }
  function lireFormulaire() {
    const f = S.orgDraft; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : ''; };
    f.course = v('#ofCourse') || f.course; f.departs = Math.max(1, Math.min(20, parseInt(v('#ofDeparts'), 10) || f.departs || 1));
    if ($('#ofEtiq')) f.etiquette = v('#ofEtiq');
    if ($('#ofFmt')) f.comp = v('#ofFmt');
    if ($('#ofDu')) { f.du = v('#ofDu'); f.au = v('#ofAu'); }
    f.deadline = v('#ofDeadline') || f.deadline; f.heure = v('#ofHeure') || f.heure; f.relanceH = +v('#ofRelance');
    // La date, puis le premier départ en dessous (demande de Francois, 3 décembre 2026) : gardés ensemble (« AAAA-MM-JJTHH:MM »)
    document.querySelectorAll('[data-ofd]').forEach(i => { const k = +i.dataset.ofd, deb = document.querySelector(`[data-ofdeb="${k}"]`); f.dates[k] = i.value ? i.value + 'T' + (deb ? deb.value : '') : ''; });
    f.fins = f.fins || []; document.querySelectorAll('[data-offin]').forEach(i => { f.fins[+i.dataset.offin] = i.value; });
    f.rappels = [...document.querySelectorAll('[data-ofr]')].filter(c => c.checked).map(c => c.dataset.ofr);
  }
  async function envoyerInvitation() {
    lireFormulaire(); const f = S.orgDraft;
    // Une compétition se joue sur une période (du … au …) : une seule « date », le début de la période, garde les réponses
    if (f.comp) { if (!f.du || !f.au) return toast('Choisis le début et la fin de la période.'); if (f.au < f.du) return toast('La fin de la période doit être après le début.'); }
    const dates = f.comp ? [new Date(f.du + 'T00:00').getTime()] : f.dates.filter(Boolean).map(x => new Date(x).getTime()).filter(x => !isNaN(x)).sort((a, b) => a - b);
    // Plage horaire : l'heure du dernier départ de chaque date (après le premier départ)
    const plages = {}; f.dates.forEach((x, i) => { const dt = new Date(x).getTime(), fin = (f.fins || [])[i]; if (!x || isNaN(dt) || !fin) return; const debut = new Date(dt).toTimeString().slice(0, 5); if (fin > debut) plages[dt] = fin; });
    if (!f.comp && f.dates.some(x => x && !/T\d\d:\d\d/.test(x))) return toast('Indique le premier départ de chaque date.');
    if (!dates.length) return toast('Ajoute au moins une date.');
    const deadline = new Date(f.deadline + 'T' + (f.heure || '18:00')).getTime();
    if (isNaN(deadline)) return toast('Choisis la date butoir.');
    if (deadline > dates[0]) return toast(f.comp ? 'La date butoir doit être avant le début de la période.' : 'La date butoir doit être avant la première partie.');
    const et = etiquettes().find(x => x.id === f.etiquette), liste = invitesDe(et ? et.id : '');
    if (et && !liste.length) return toast(`Aucun joueur actif n’a l’étiquette « ${et.nom} ».`);
    const o = { id: Date.now().toString(36), course: f.course, place: '', dates, deadline, departs: f.departs, rappels: RAPPELS.filter(r => f.rappels.includes(r.k)).map(r => r.k), relanceH: f.relanceH, trous: f.trous || '18', ...(!f.comp && Object.keys(plages).length ? { plages } : {}), tertreChoix: 'joueur', tertres: teesDu(f.course),   // chaque joueur donne son tertre en répondant Oui ; l'organisateur décide dans Préparer
      by: ls.get('pelland.me', '') || '', groupId: Store.gid, createdAt: Date.now(), invites: liste.map(p => p.name), ...(et ? { etiquette: { id: et.id, nom: et.nom } } : {}), ...(!f.comp && f.prix ? { prix: f.prix } : {}), ...(!f.comp && f.annule ? { annule: new Date(f.annule).getTime() } : {}), ...(f.comp ? { comp: { format: f.comp }, periode: { du: f.du, au: f.au } } : {}) };
    try {
      await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); S.orgDraft = null; markStep('offre'); render();
      Push.notify({ title: (o.comp ? 'Nouvelle compétition – ' : 'Nouvelles parties – ') + court(o.course), body: `${o.dates.length > 1 ? o.dates.length + ' dates' : fmtDate(o.dates[0], o)}. Inscris-toi avant le ${fmtHeure(o.deadline)}.`, url: './?offre=' + o.id, tag: 'offre-' + o.id, playerIds: idsInvites(o) });
      offreSms(o, liste, o.comp ? 'compétition ' + fmtName(o.comp.format) + ' offerte' : '');
    } catch (e) { toast('Enregistrement impossible : ' + e.message); }
  }

  // ---------- La liste des invitations (organisateur) ----------
  function etatTexte(o) {
    const e = etatOffre(o);
    return e.phase === 'ouvert' ? `Date butoir : ${fmtHeure(o.deadline)}`
      : e.phase === 'relance' ? `Date butoir passée (${fmtHeure(o.deadline)}). Relance : on peut s’ajouter jusqu’au ${fmtHeure(o.relance.fin)}`
      : `Date butoir passée (${fmtHeure(o.deadline)}) : inscriptions fermées`;
  }
  // Les invités et leur réponse pour une date (demande de Francois, 3 décembre 2026) : Oui, Non ou pas encore répondu.
  // Les invités : la liste gardée à l'envoi ; pour les anciennes invitations, mes joueurs d'aujourd'hui. Ceux qui ont
  // répondu sans être sur la liste (ajout de dernière minute) s'ajoutent.
  function invitesHtml(o, dt) {
    const reps = offreReps(o), base = o.invites || (monCoin(o) ? (S.players || []).map(p => p.name) : []);
    const noms = [...base]; reps.forEach(r => { if (r.name && !noms.some(n => L.norm(n) === L.norm(r.name))) noms.push(r.name); });
    if (!noms.length) return '';
    const etat = n => { const r = reps.find(x => L.norm(x.name || '') === L.norm(n)); return !r ? 'attente' : (r.dates || []).includes(dt) ? 'oui' : (r.non || []).includes(dt) ? 'non' : r.non ? 'attente' : 'non'; };   // anciennes réponses (cases à cocher) : date non cochée = non
    const l = noms.map(n => ({ n, e: etat(n) })), ordre = { oui: 0, non: 1, attente: 2 };
    l.sort((a, b) => ordre[a.e] - ordre[b.e] || a.n.localeCompare(b.n, 'fr'));
    const nb = k => l.filter(x => x.e === k).length, mot = { oui: 'Oui', non: 'Non', attente: 'Pas encore répondu' };
    return `<details class="org-invites" open><summary>Invités (${l.length}) : ${nb('oui')} oui · ${nb('non')} non · ${nb('attente')} sans réponse</summary>
      <ul>${l.map(x => `<li class="org-inv-${x.e}"><b>${esc(x.n)}</b><span class="pl-st ${{ oui: 'ok', non: 'notif-bad', attente: 'wait' }[x.e]}">${mot[x.e]}</span></li>`).join('')}</ul></details>`;
  }
  // Les départs : même présentation que Mes joueurs (panneau beige, une carte blanche par départ ; demande de Francois, 8 décembre 2026)
  function departsHtml(l, mot) {
    return `<div class="org-fs">${l.map((g, i) => `<div class="org-f"><b>${mot} ${i + 1}</b><ul>${g.joueurs.map(n => `<li><span>${esc(n)}</span>${n === g.responsable ? '<span class="pl-st ok" title="Il tient la carte de son foursome">★ Responsable</span>' : ''}</li>`).join('')}</ul></div>`).join('')}</div>`;
  }
  function dateHtml(o, dt, orga) {
    const noms = inscrits(o, dt), p = placesDe(o), dans = p ? noms.slice(0, p) : noms, attente = p ? noms.slice(p) : [];
    const fs = (o.foursomes || {})[dt], jeu = (o.jeux || {})[dt], libres = placesLibres(o, dt);
    return `<div class="org-date"><div class="org-date-h"><b>${esc(fmtDate(dt, o))}</b>${orga ? `<span class="org-prep ${(o.cartes || {})[dt] ? 'fini' : ''}">${(o.cartes || {})[dt] ? 'Terminé' : 'En cours'}</span>` : ''}</div>
      ${p ? `<div class="org-barre" aria-hidden="true"><span style="width:${Math.min(100, Math.round(100 * noms.length / p))}%"></span></div>` : ''}
      <p class="org-noms">${dans.length ? esc(dans.join(', ')) : 'Personne pour l’instant'}</p>
      ${attente.length ? `<p class="note">En attente : ${esc(attente.join(', '))}</p>` : ''}
      ${invitesHtml(o, dt)}
      <p class="note">${[noms.length ? groupsText(Math.min(noms.length, p || noms.length)).replace(/quatuor/g, 'foursome') : '', libres && !fs ? `${libres} place${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}` : ''].filter(Boolean).map(esc).join(' · ')}</p>
      ${fs ? `${departsHtml(fs, 'Foursome')}
        ${jeu ? `<p class="note">${esc(jeuTexte(jeu))}</p>` : ''}` : ''}
      ${orga && o.comp ? `<div class="row"><button class="btn small org-preparer" type="button" data-org-comp="${esc(o.id)}|${dt}">${(o.cartes || {})[dt] ? 'Voir la compétition' : 'Préparer la compétition'}</button></div>`
      : orga ? `<div class="row">${noms.length >= 2 && !(o.cartes || {})[dt] ? `<button class="btn small" type="button" data-org-former="${esc(o.id)}|${dt}">${fs ? 'Modifier les foursomes' : 'Former les foursomes'}</button>` : ''}<button class="btn small org-preparer" type="button" data-org-preparer="${esc(o.id)}|${dt}">${(o.brouillons || {})[dt] ? 'Reprendre' : (o.cartes || {})[dt] ? 'Modifier la carte' : 'Préparer'}</button></div>` : ''}</div>`;
  }
  function jeuTexte(j) {
    const x = j.extras || {}, plus = [x.snake && 'Snake ' + fmt$(x.snake), x.junk && 'Junk ' + fmt$(x.junk), x.bbb && 'Bingo Bango Bongo ' + fmt$(x.bbb)].filter(Boolean);
    return `Jeu : ${fmtLabel(j.format)}${j.stake ? ' · ' + fmt$(money(j.stake)) + ' la game' : ''}${j.perPoint ? ' · ' + fmt$(money(j.perPoint)) + ' par point' : ''}${plus.length ? ' · en plus : ' + plus.join(', ') : ''}`;
  }
  // Le titre d'une fiche : la date (ou les dates), le terrain en dessous (demande de Francois, 3 décembre 2026)
  function titreDates(o) {
    const j = ms => new Date(ms).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    if (o.periode) { const t = fmtPeriode(o.periode); return t.charAt(0).toUpperCase() + t.slice(1); }
    const l = (o.dates || []).slice().sort((x, y) => x - y).map(j);
    return l.length ? l[0].charAt(0).toUpperCase() + l[0].slice(1) + (l.length > 1 ? ` + ${l.length - 1} autre${l.length > 2 ? 's' : ''} date${l.length > 2 ? 's' : ''}` : '') : court(o.course);
  }
  function invitationHtml(o) {
    const e = etatOffre(o), orga = canOrganize() && monCoin(o);
    const prochains = (o.rappels || []).map(k => RAPPELS.find(r => r.k === k)).filter(r => r && r.quand(o) > Date.now() && !(o.rappelsEnvoyes || {})[r.k]);
    const aRelancer = !e.ouvert && !o.relance && +o.relanceH > 0 && o.dates.some(dt => incomplet(o, dt));
    return `<section class="card org-inv"><div class="org-inv-h"><div><h2>${esc(titreDates(o))}</h2><p class="org-terrain">${o.comp ? esc('Compétition · ' + fmtName(o.comp.format)) + ' · ' : ''}${esc(court(o.course))}${o.trous === 'front' ? ' · 9 trous aller' : o.trous === 'back' ? ' · 9 trous retour' : ' · 18 trous'}${tertreTexte(o) ? ' · ' + esc(tertreTexte(o)) : ''}</p><p class="org-etat org-${e.phase}">${esc(etatTexte(o))}</p></div>
        <div class="row org-inv-act"><button class="btn ghost small" type="button" data-accueil-offre="${esc(o.id)}">Ma réponse</button></div></div>
      ${o.dates.map(dt => dateHtml(o, dt, orga)).join('')}
      ${orga && (prochains.length || +o.relanceH || aRelancer) ? `<div class="org-suivi">
        ${prochains.length ? `<p class="note">Prochain rappel : ${esc(fmtHeure(prochains[0].quand(o)))}.</p>` : ''}
        ${+o.relanceH ? `<p class="note">${o.relance ? `Relance envoyée le ${esc(fmtHeure(o.relance.at))}.` : `Si des foursomes sont incomplets à la date butoir, tes joueurs auront ${o.relanceH} h pour s’ajouter.`}</p>` : ''}
        ${aRelancer ? `<button class="btn small" type="button" data-org-relancer="${esc(o.id)}">Relancer mes joueurs maintenant</button>` : ''}</div>` : ''}</section>`;
  }
  const offresActives = comp => (S.offres || []).filter(o => !!o.comp === comp && o.dates.some(dt => dt > Date.now() - 864e5));
  function compInvitationsHtml() {
    const actives = offresActives(true);
    return `${S.orgDraft && S.orgDraft.comp ? formulaireHtml(S.orgDraft) : canOrganize() ? `<section class="card banque-tete"><div><h2>Créer une compétition</h2><p class="note">${actives.length} compétition${actives.length > 1 ? 's' : ''} en préparation. Propose un terrain et des dates : tes joueurs voient les inscriptions en direct. À la date butoir, tu formes les équipes.</p></div>
        <button class="btn" type="button" data-of="nouvelle-comp" aria-label="Ajouter une compétition">Ajouter</button></section>` : ''}
      ${actives.length ? actives.map(invitationHtml).join('') : S.orgDraft ? '' : '<section class="card"><p class="note">Aucune compétition en préparation.</p></section>'}`;
  }
  // Préparer la compétition d'une date : le format, le terrain et la date de l'invitation ; les inscrits sont cochés pour former les équipes
  function preparerComp(o, dt) {
    const deja = (o.cartes || {})[dt]; if (deja && typeof deja === 'string') return openComp(deja);
    const d = newCompDraft((o.comp || {}).format || 'match'), j = new Date(dt), c = S.courses.find(x => x.name === o.course);
    d.date = `${j.getFullYear()}-${String(j.getMonth() + 1).padStart(2, '0')}-${String(j.getDate()).padStart(2, '0')}`;
    if (c) { d.courseId = c.id; d.tee = (c.tees[0] || {}).name; }
    if (o.periode) d.periode = o.periode;
    d.inscrits = inscrits(o, dt); d.offre = { id: o.id, groupId: o.groupId, dt };
    go('compEdit', { compDraft: d });
  }
  function organiserHtml() {
    const actives = offresActives(false);
    return `${S.orgDraft && !S.orgDraft.comp ? formulaireHtml(S.orgDraft) : canOrganize() ? `<section class="card banque-tete"><div><h2>Organiser des parties</h2><p class="note">${actives.length} partie${actives.length > 1 ? 's' : ''} en préparation. Propose un terrain et des dates : tes joueurs voient les inscriptions en direct. À la date butoir, tu formes les foursomes.</p></div>
        <button class="btn" type="button" data-of="nouvelle" aria-label="Ajouter une invitation">Ajouter</button></section>` : ''}
      ${actives.length ? actives.map(invitationHtml).join('') : S.orgDraft ? '' : `<section class="card"><p class="note">Aucune partie en préparation.${canOrganize() ? '' : ' L’organisateur envoie les invitations.'}</p></section>`}`;
  }

  // ---------- Relancer les joueurs ----------
  async function relancer(o) {
    const at = Date.now(), relance = { at, fin: at + (+o.relanceH || 24) * 3600e3, par: 'organisateur' };
    try { await Store.saveOffre({ id: o.id, groupId: o.groupId, relance }, true); o.relance = relance; render(); } catch (e) { return toast('Relance impossible : ' + e.message); }
    const manque = o.dates.filter(dt => incomplet(o, dt)).map(dt => `${fmtDate(dt, o)} : ${placesLibres(o, dt)} place${placesLibres(o, dt) > 1 ? 's' : ''}`).join(' ; ');
    const txt = `Il reste de la place à ${court(o.course)} (${manque}). Tu as jusqu’au ${fmtHeure(relance.fin)} pour t’ajouter : ${lienOffre(o)}`;
    Push.notify({ title: 'Il reste de la place – ' + court(o.course), body: `Tu as jusqu’au ${fmtHeure(relance.fin)} pour t’ajouter.`, url: './?offre=' + o.id, tag: 'relance-' + o.id, playerIds: idsInvites(o) });
    const me = L.norm(ls.get('pelland.me', '') || ''), nums = (S.players || []).filter(p => p.phone && L.norm(p.name) !== me).map(p => p.phone);
    openSms(nums, txt);
  }

  // Les liens vers l'explication des jeux, dans le choix du jeu (demande de Francois, 8 décembre 2026).
  // L'explication s'ouvre par-dessus ; en la fermant, on revient à la fenêtre du jeu telle qu'on l'avait laissée.
  const liensJeux = formats => `<p class="note jeu-liens">Comment ça se joue : ${formats.map(k => `<button type="button" class="linkbtn" data-fjinfo="jeu-${esc(k)}">${esc(fmtLabel(k))}</button>`).join(' · ')}</p>`;
  function lierInfosJeux(sh, lire, draw) {
    sh.querySelectorAll('[data-fjinfo]').forEach(b => b.onclick = e => { e.preventDefault(); lire(); showInfo(b.dataset.fjinfo);
      if (!$('#sheet .info-i')) return;   // pas d'explication pour ce jeu : on reste ici
      const t = setInterval(() => { if ($('#sheetWrap').hidden) { clearInterval(t); draw(); } }, 200); });
  }
  // ---------- Décider du jeu seulement (Francois, 7 décembre 2026) : le jeu, les montants et les extras, sans former
  // les foursomes. Rangé dans o.jeux[dt], comme le fait la feuille des foursomes, qui le reprend ensuite tel quel.
  function deciderJeu(o, dt) {
    const j0 = (o.jeux || {})[dt] || {};
    const jeu = { format: j0.format || 'pelland', stake: j0.stake || '', perPoint: j0.perPoint || '1', leadChangeValue: j0.leadChangeValue || '', par3Value: j0.par3Value || '5', extras: { ...(j0.extras || {}) } };
    const formats = gamesFor(4);
    const draw = () => openSheet(`<h3>Décider du jeu</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))}</p>
      <label>Le jeu<select id="fJeu">${formats.map(k => `<option value="${esc(k)}" ${k === jeu.format ? 'selected' : ''}>${esc(fmtLabel(k))}</option>`).join('')}</select></label>
      ${liensJeux(formats)}
      <div class="org-2"><label>La game (mise)<span class="money-in"><input id="fStake" type="text" inputmode="decimal" value="${esc(jeu.stake)}" placeholder="0"><i>$</i></span></label>
        <label>Par point<span class="money-in"><input id="fPoint" type="text" inputmode="decimal" value="${esc(jeu.perPoint)}" placeholder="1"><i>$</i></span></label></div>
      ${jeu.format === 'pelland' ? `<div class="org-2"><label>Par revirement<span class="money-in"><input id="fLead" type="text" inputmode="decimal" value="${esc(jeu.leadChangeValue)}" placeholder="0"><i>$</i></span></label>
        <label>Normales 3<span class="money-in"><input id="fPar3" type="text" inputmode="decimal" value="${esc(jeu.par3Value)}" placeholder="5"><i>$</i></span></label></div>` : ''}
      <div class="lbl">Un jeu de plus (facultatif)</div>
      ${[['snake', 'Snake'], ['junk', 'Junk'], ['bbb', 'Bingo Bango Bongo']].map(([k, nom]) => `<label class="extra-ligne"><input type="checkbox" data-fx="${k}" ${jeu.extras[k] ? 'checked' : ''}><span><b>${nom}</b> <button type="button" class="linkbtn" data-fjinfo="jeu-${k}">Comment ça se joue</button></span><span class="money-in"><input type="text" inputmode="decimal" data-fxv="${k}" value="${esc(jeu.extras[k] ? String(jeu.extras[k]) : '')}" placeholder="1"><i>$</i></span></label>`).join('')}
      <p class="note">Vous pourrez encore le changer en formant les quatuors.</p>
      <div class="row"><button class="btn" type="button" data-jsave>Enregistrer le jeu</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const q = sel => sh.querySelector(sel);
      const lire = () => {
        jeu.format = q('#fJeu').value; jeu.stake = q('#fStake').value; jeu.perPoint = q('#fPoint').value;
        if (q('#fLead')) { jeu.leadChangeValue = q('#fLead').value; jeu.par3Value = q('#fPar3').value; }
        sh.querySelectorAll('[data-fx]').forEach(c => { const k = c.dataset.fx, v = money(sh.querySelector(`[data-fxv="${k}"]`).value); jeu.extras[k] = c.checked ? (v || 1) : 0; });
      };
      q('[data-close]').onclick = closeSheet;
      q('#fJeu').onchange = () => { lire(); draw(); };
      lierInfosJeux(sh, lire, draw);
      q('[data-jsave]').onclick = async () => {
        lire(); const jeux = { ...(o.jeux || {}), [dt]: { ...jeu } };
        try { await Store.saveOffre({ id: o.id, groupId: o.groupId, jeux }, true); o.jeux = jeux; closeSheet(); render(); toast('Le jeu est choisi.'); }
        catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    });
    draw();
  }

  // ---------- Former les foursomes, le responsable, le jeu et les montants ----------
  async function formerFoursomes(o, dt) {
    const noms = inscrits(o, dt), p = placesDe(o), dans = p ? noms.slice(0, p) : noms, ins = noms;
    // Samuel propose un nombre de départs selon ceux qui ont dit oui : 4 par départ, jamais un joueur seul
    const departsProposes = () => Math.max(1, Math.min(Math.ceil(dans.length / 4), Math.floor(dans.length / 2) || 1));
    let games = []; try { games = await Store.listGames(); } catch (e) { }
    const pc = pairAnnee(games), nJeux = games.filter(g => (g.createdAt || 0) >= new Date(new Date().getFullYear(), 0, 1).getTime()).length;
    const deja = (o.foursomes || {})[dt];
    // Le nombre de départs (heures de départ) : celui déjà formé, sinon les foursomes réservés, sinon de quoi placer tout le monde
    let departs = deja ? deja.length : departsProposes();
    let mode = deja ? 'manuel' : 'intelligent', attente = [];
    const avecResp = (gs, ancien) => gs.map(g => { const a = (ancien || []).find(x => x.joueurs.includes(x.responsable) && g.includes(x.responsable)); return { joueurs: g, responsable: a ? a.responsable : g[0] }; });
    const former = () => { const r = groupesDeparts(dans, departs, mode === 'hasard' ? null : pc); attente = r.waiting; groupes = avecResp(r.groups); };
    let groupes = deja ? deja.map(g => ({ joueurs: g.joueurs.slice(), responsable: g.responsable })) : [];
    if (!deja) former(); else attente = dans.filter(n => !deja.some(g => g.joueurs.includes(n)));
    const j0 = (o.jeux || {})[dt] || {};
    const jeu = { format: j0.format || 'pelland', stake: j0.stake || '', perPoint: j0.perPoint || '1', leadChangeValue: j0.leadChangeValue || '', par3Value: j0.par3Value || '5', extras: { ...(j0.extras || {}) } };
    // Samuel ne propose que les jeux qui se jouent avec le nombre de joueurs de chaque départ (demande de Francois, 8 décembre 2026) :
    // à 4, à 3 ou à 2, et seulement ceux qui marchent pour tous les départs quand ils n'ont pas tous le même nombre.
    const tailles = () => [...new Set(groupes.map(g => g.joueurs.length).filter(n => n >= 2))].sort((a, b) => b - a);
    const jeuxPossibles = () => { const t = tailles(); if (!t.length) return gamesFor(4); return gamesFor(t[0]).filter(k => t.every(n => gamesFor(n).includes(k))); };
    let jeuChange = '';
    const ajusterJeu = () => { const f = jeuxPossibles(); jeuChange = ''; if (!f.includes(jeu.format)) { jeuChange = jeu.format; jeu.format = f[0]; } };
    const tailleTexte = () => { const t = tailles(); return t.length ? t.map(String).join(' et ') + ' joueurs' : ''; };
    const draw = () => { ajusterJeu(); const formats = jeuxPossibles(); return openSheet(`<h3>Les foursomes</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))} · ${dans.length} joueurs</p>
      ${(() => { const prop = departsProposes(); return `<div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose ${prop} départ${prop > 1 ? 's' : ''}</b> : ${dans.length} joueur${dans.length > 1 ? 's ont' : ' a'} dit oui${placesDe(o) && ins.length > dans.length ? ` (${ins.length - dans.length} de plus que les places réservées)` : ''}, ${dans.length ? groupesDeparts(dans, prop, null).groups.map(g => g.length).join(' + ') + ' joueurs' : 'personne pour l’instant'}.${prop !== departs ? ` <button class="linkbtn" type="button" data-fprop>Prendre ${prop}</button>` : ''}</p></div>`; })()}
      <label>Nombre de départs<input id="fDeparts" type="number" inputmode="numeric" min="1" max="${Math.max(1, Math.floor(dans.length / 2))}" value="${departs}"></label>
      <p class="note">${dans.length} inscrits sur ${departs} départ${departs > 1 ? 's' : ''} : 4 joueurs au plus par départ${attente.length ? `, ${attente.length} en attente` : ''}.</p>
      <div class="seg fs-mode">${[['manuel', 'Manuellement', 'Je place chaque joueur'], ['hasard', 'Au hasard', 'Tirage aléatoire'], ['intelligent', 'Intelligemment', 'Tout le monde joue avec tout le monde']].map(([k, t, s]) => `<button type="button" data-fmode="${k}" aria-pressed="${mode === k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      ${mode === 'intelligent' ? `<p class="note">L’app regarde les ${nJeux} partie${nJeux > 1 ? 's' : ''} jouée${nJeux > 1 ? 's' : ''} depuis le 1<sup>er</sup> janvier dans ce groupe et réunit le moins possible ceux qui ont déjà joué ensemble.</p>` : ''}
      <div class="org-fs-edit">${groupes.map((g, i) => `<div class="auto-g"><b>Départ ${i + 1}${g.joueurs.length !== 4 ? ` (${g.joueurs.length} joueur${g.joueurs.length > 1 ? 's' : ''})` : ''}</b>
        ${mode === 'manuel' ? `<div class="fs-manuel">${g.joueurs.map(n => `<label class="fs-j"><span>${esc(n)}</span><select data-fplace="${esc(n)}">${groupes.map((_, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>Départ ${k + 1}</option>`).join('')}<option value="-1">En attente</option></select></label>`).join('')}</div>` : `<span>${g.joueurs.map(esc).join(', ')}</span>`}
        ${g.joueurs.length ? `<label>Responsable<select data-fresp="${i}">${g.joueurs.map(n => `<option ${n === g.responsable ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '<span class="note">Personne pour l’instant</span>'}</div>`).join('')}
        ${attente.length ? `<div class="auto-g wait"><b>En attente</b>${mode === 'manuel' ? `<div class="fs-manuel">${attente.map(n => `<label class="fs-j"><span>${esc(n)}</span><select data-fplace="${esc(n)}">${groupes.map((_, k) => `<option value="${k}">Départ ${k + 1}</option>`).join('')}<option value="-1" selected>En attente</option></select></label>`).join('')}</div>` : `<span>${attente.map(esc).join(', ')}</span>`}</div>` : ''}</div>
      ${mode !== 'manuel' ? '<div class="row"><button class="btn small" type="button" data-fredo>Refaire</button></div>' : ''}
      ${o.comp ? '' : `      <div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose les jeux qui se jouent à ${tailleTexte() || '4 joueurs'}</b>${tailles().length > 1 ? ' : les départs n’ont pas tous le même nombre de joueurs, alors seulement les jeux qui marchent pour chacun.' : '.'}${jeuChange ? ` ${esc(fmtLabel(jeuChange))} ne se joue pas ainsi : il passe à ${esc(fmtLabel(jeu.format))}.` : ''}</p></div>
      <label>Le jeu<select id="fJeu">${formats.map(k => `<option value="${esc(k)}" ${k === jeu.format ? 'selected' : ''}>${esc(fmtLabel(k))}</option>`).join('')}</select></label>
      ${liensJeux(formats)}
      <div class="org-2"><label>La game (mise)<span class="money-in"><input id="fStake" type="text" inputmode="decimal" value="${esc(jeu.stake)}" placeholder="0"><i>$</i></span></label>
        <label>Par point<span class="money-in"><input id="fPoint" type="text" inputmode="decimal" value="${esc(jeu.perPoint)}" placeholder="1"><i>$</i></span></label></div>
      ${jeu.format === 'pelland' ? `<div class="org-2"><label>Par revirement<span class="money-in"><input id="fLead" type="text" inputmode="decimal" value="${esc(jeu.leadChangeValue)}" placeholder="0"><i>$</i></span></label>
        <label>Normales 3<span class="money-in"><input id="fPar3" type="text" inputmode="decimal" value="${esc(jeu.par3Value)}" placeholder="5"><i>$</i></span></label></div>` : ''}
      <div class="lbl">Un jeu de plus (facultatif)</div>
      ${[['snake', 'Snake'], ['junk', 'Junk'], ['bbb', 'Bingo Bango Bongo']].map(([k, nom]) => `<label class="extra-ligne"><input type="checkbox" data-fx="${k}" ${jeu.extras[k] ? 'checked' : ''}><span><b>${nom}</b> <button type="button" class="linkbtn" data-fjinfo="jeu-${k}">Comment ça se joue</button></span><span class="money-in"><input type="text" inputmode="decimal" data-fxv="${k}" value="${esc(jeu.extras[k] ? String(jeu.extras[k]) : '')}" placeholder="1"><i>$</i></span></label>`).join('')}`}
      <p class="note">Chaque responsable verra « Commencer la partie » : la carte de pointage sera déjà remplie avec son foursome, le jeu et les montants.</p>
      <div class="row"><button class="btn" type="button" data-fsave>Enregistrer et prévenir les joueurs</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      const lire = () => {
        sh.querySelectorAll('[data-fresp]').forEach(s => { groupes[+s.dataset.fresp].responsable = s.value; });
        if (q('#fJeu')) { jeu.format = q('#fJeu').value; jeu.stake = q('#fStake').value; jeu.perPoint = q('#fPoint').value; }
        if (q('#fLead')) { jeu.leadChangeValue = q('#fLead').value; jeu.par3Value = q('#fPar3').value; }
        sh.querySelectorAll('[data-fx]').forEach(c => { const k = c.dataset.fx, v = money(sh.querySelector(`[data-fxv="${k}"]`).value); jeu.extras[k] = c.checked ? (v || 1) : 0; });
      };
      q('[data-close]').onclick = closeSheet;
      if (q('#fJeu')) q('#fJeu').onchange = () => { lire(); draw(); };
      lierInfosJeux(sh, lire, draw);
      if (q('[data-fredo]')) q('[data-fredo]').onclick = () => { lire(); former(); draw(); };
      if (q('[data-fprop]')) q('[data-fprop]').onclick = () => { lire(); departs = departsProposes();
        if (mode === 'manuel') { while (groupes.length > departs) attente = attente.concat(groupes.pop().joueurs); while (groupes.length < departs) groupes.push({ joueurs: [], responsable: '' }); } else former(); draw(); };
      sh.querySelectorAll('[data-fmode]').forEach(b => b.onclick = () => { lire(); mode = b.dataset.fmode; if (mode !== 'manuel') former(); draw(); });
      // Le nombre de départs : on refait les groupes (manuellement : les départs en trop vont en attente, les nouveaux sont vides)
      q('#fDeparts').onchange = () => { lire(); departs = Math.max(1, Math.min(Math.floor(dans.length / 2) || 1, parseInt(q('#fDeparts').value, 10) || 1));
        if (mode === 'manuel') { while (groupes.length > departs) attente = attente.concat(groupes.pop().joueurs); while (groupes.length < departs) groupes.push({ joueurs: [], responsable: '' }); } else former(); draw(); };
      // Manuellement : chaque joueur va au départ choisi (4 au plus)
      sh.querySelectorAll('[data-fplace]').forEach(s => s.onchange = () => { lire(); const n = s.dataset.fplace, k = +s.value;
        if (k >= 0 && groupes[k].joueurs.length >= 4) { toast(`Le départ ${k + 1} a déjà 4 joueurs.`); return draw(); }
        groupes.forEach(g => { g.joueurs = g.joueurs.filter(x => x !== n); if (g.responsable === n) g.responsable = g.joueurs[0] || ''; }); attente = attente.filter(x => x !== n);
        if (k >= 0) { groupes[k].joueurs.push(n); if (!groupes[k].responsable) groupes[k].responsable = n; } else attente.push(n);
        draw(); });
      q('[data-fsave]').onclick = async () => {
        lire();
        if (groupes.some(g => g.joueurs.length === 1)) return toast('Un départ n’a qu’un joueur : ajoutez-en un, ou mettez-le avec un autre départ.');
        groupes = groupes.filter(g => g.joueurs.length);
        const foursomes = { ...(o.foursomes || {}), [dt]: groupes }, jeux = o.comp ? (o.jeux || {}) : { ...(o.jeux || {}), [dt]: jeu };   // une compétition a son format : pas de jeu ici
        try { await Store.saveOffre({ id: o.id, groupId: o.groupId, foursomes, jeux }, true); o.foursomes = foursomes; o.jeux = jeux; closeSheet(); render(); }
        catch (e) { return toast('Enregistrement impossible : ' + e.message); }
        Push.notify({ title: 'Les foursomes sont prêts – ' + court(o.course), body: `${fmtDate(dt, o)}. Regarde ton foursome et ton responsable.`, url: './?offre=' + o.id, tag: 'foursomes-' + o.id, playerIds: idsInvites(o) });
        toast('Foursomes enregistrés. Les joueurs sont prévenus.');
      };
    }); };
    draw();
  }

  // ---------- L'écran du joueur (lien de l'invitation) ----------
  function vOffreGolf() {
    $('#barTitle').textContent = 'Invitation';
    const o = S.offre;
    if (o === undefined) { (S.sansCompte ? Store.offrePublique(S.offreId) : Store.getOffre(S.offreId)).then(x => { S.offre = x; if (S.view === 'offre') render(); }); return '<p class="note">Chargement…</p>'; }
    if (!o) return '<section class="card"><h2>Invitation introuvable</h2><p class="note">Elle a peut-être été retirée.</p></section>';
    // Sans compte : l'invité choisit d'abord son nom dans la liste des invités (le texto part en groupe, le lien est le même pour tous)
    if (S.sansCompte) {
      const noms = o.invitesNoms || [], garde = ls.get('fanion.inviteNom', '');
      if (!S.inviteNom && garde && noms.some(n => L.norm(n) === L.norm(garde))) S.inviteNom = noms.find(n => L.norm(n) === L.norm(garde));
      if (!S.inviteNom) return `<section class="card">${o.comp ? `<span class="regle-n">Compétition · ${esc(fmtName(o.comp.format))}</span>` : ''}<h2>${esc(court(o.course))}</h2>
        <p class="note">Qui es-tu ? Touche ton nom pour répondre. Pas besoin de compte.</p>
        ${noms.length ? `<div class="list org-qui">${noms.map(n => `<button class="item" type="button" data-oqui="${esc(n)}"><b>${esc(n)}</b></button>`).join('')}</div>` : '<p class="note">Aucun invité pour l’instant.</p>'}</section>`;
    }
    // Réponse par date : Oui ou Non, rien d'autre (décision de Francois, 2 décembre 2026). Un toucher enregistre tout de suite.
    const me = monNomDans(o.groupId), key = 'rep_' + presKey(me), rep = o[key] || {}, mine = rep.dates || [], non = rep.non || [], e = etatOffre(o);
    const ligne = dt => {
      const noms = inscrits(o, dt), coche = mine.includes(dt), ditNon = non.includes(dt), libres = placesLibres(o, dt), passe = dt < Date.now();
      const absents = offreReps(o).filter(r => (r.non || []).includes(dt)).map(r => r.name);
      const fs = (o.foursomes || {})[dt], monF = fs ? fs.find(g => g.joueurs.some(n => L.norm(n) === L.norm(me))) : null;
      // Oui : pendant les inscriptions et la relance ; après, seulement s'il reste de la place. Non : toujours possible.
      const peutOui = !passe && (e.ouvert || coche || libres > 0), peutNon = !passe;
      const monT = o.tertreChoix === 'joueur' && coche ? rep.tertre : '';
      return `<div class="org-dispo"><div class="org-ouinon"><span class="org-quand">${esc(fmtDate(dt, o))}</span>
          <button type="button" class="org-rep oui" data-orep="${dt}|1" aria-pressed="${coche}" ${peutOui ? '' : 'disabled'}>Oui</button><button type="button" class="org-rep non" data-orep="${dt}|0" aria-pressed="${ditNon}" ${peutNon ? '' : 'disabled'}>Non</button></div>
        ${o.tertreChoix === 'joueur' && coche ? `<p class="note org-montee">${monT ? `Ton tertre : <b>${esc(monT)}</b>` : '<b>Choisis ton tertre.</b>'} ${passe ? '' : `<button class="linkbtn" type="button" data-otee="${dt}">${monT ? 'Changer' : 'Choisir'}</button>`}</p>` : ''}
        <p class="note">${noms.length} inscrit${noms.length > 1 ? 's' : ''}${placesDe(o) ? ' sur ' + placesDe(o) : ''}${noms.length ? ' : ' + esc(noms.join(', ')) : ''}</p>
        ${absents.length ? `<p class="note">Ne viennent pas : ${esc(absents.join(', '))}</p>` : ''}
        ${!e.ouvert && !coche && libres > 0 && !passe ? `<p class="note org-tard">Il reste ${libres} place${libres > 1 ? 's' : ''} : tu peux encore t’ajouter.</p>` : ''}
        ${monF ? `<div class="org-monf"><b>Ton foursome</b><span>${monF.joueurs.map(n => esc(n) + (n === monF.responsable ? ' ★' : '')).join(', ')}</span><small>Responsable : ${esc(monF.responsable)}</small>
          ${(o.jeux || {})[dt] ? `<small>${esc(jeuTexte(o.jeux[dt]))}</small>` : ''}
          ${L.norm(monF.responsable) === L.norm(me) && !S.sansCompte ? `<button class="btn small" type="button" data-org-commencer="${dt}">Commencer la partie</button>` : ''}</div>` : ''}</div>`;
    };
    return `<section class="card">${o.comp ? `<span class="regle-n">Compétition · ${esc(fmtName(o.comp.format))}</span>` : ''}<h2>${esc(court(o.course))}</h2>${infosResa(o).length ? `<p class="note">${esc(infosResa(o).join(' · '))}</p>` : ''}<p class="org-etat org-${e.phase}">${esc(etatTexte(o))}</p>
      ${o.tertreChoix !== 'joueur' && o.tertre ? `<p class="note">On joue du tertre <b>${esc(o.tertre)}</b>.</p>` : ''}
      ${S.sansCompte ? `<p class="note org-moi">Tu réponds comme <b>${esc(me)}</b>. <button class="linkbtn" type="button" data-oqui-changer>Ce n’est pas toi ?</button></p>` : ''}
      <p class="note">${e.ouvert ? 'Tu viens ? Réponds Oui ou Non pour chaque date. Tout le monde voit la liste en direct.' : 'Les inscriptions sont fermées. S’il reste de la place, tu peux encore répondre Oui.'}</p>
      <div class="dispo">${o.dates.map(ligne).join('')}</div>
      ${S.sansCompte ? '' : '<div class="row dispo-btns"><button class="btn ghost" type="button" data-org-retour>Retour</button></div>'}</section>
      ${incitationPayant()}
      ${S.sansCompte ? `<section class="card org-continuer"><h2>Ton compte</h2><p class="note">${mine.length || non.length ? 'Ta réponse est enregistrée. ' : ''}Avec ton compte, tu vois tes résultats et tes gains, et tu réponds aux prochaines invitations en un geste.</p>
        <button class="btn" type="button" data-ocontinuer>Continuer</button><p class="note" style="font-size:13px">Un seul compte pour toutes les apps de L’Établi.</p></section>` : ''}`;
  }
  // Oui ou Non pour une date, enregistré tout de suite
  async function enregistrerReponse(dt, oui, tertre) {
    const o = S.offre, me = monNomDans(o.groupId); if (!me) return toast('Connecte-toi d’abord.');
    const e = etatOffre(o), key = 'rep_' + presKey(me), avant = o[key] || {}, dates = (avant.dates || []).filter(x => x !== dt), non = (avant.non || []).filter(x => x !== dt);
    const ajout = oui && !(avant.dates || []).includes(dt), retrait = !oui && (avant.dates || []).includes(dt);
    // Après la fermeture : on ne peut dire Oui que s'il reste de la place
    if (ajout && !e.ouvert && placesLibres(o, dt) <= 0) return toast('Désolé, il n’y a plus de place à cette date.');
    (oui ? dates : non).push(dt);
    const rep = { name: me, dates: dates.sort(), non: non.sort(), at: avant.at || Date.now(), maj: Date.now(), ...(tertre || avant.tertre ? { tertre: tertre || avant.tertre } : {}), ...(avant.tard || (!e.ouvert && ajout) ? { tard: true } : {}) };
    const patch = { id: o.id, groupId: o.groupId, [key]: rep }, fs0 = (o.foursomes || {})[dt];
    // Sans compte : seulement sa réponse ; une fois les foursomes formés, le changement passe par le compte
    if (S.sansCompte) {
      if (fs0 && (ajout || retrait)) return toast('Les foursomes sont formés : touche « Continuer » pour changer ta réponse avec ton compte.');
      try { await Store.repondreSansCompte(o.id, me, key, rep); S.offre[key] = rep; render(); toast(oui ? 'C’est noté : tu viens.' : 'C’est noté : tu ne viens pas.'); }
      catch (x) { toast('Enregistrement impossible : ' + x.message); }
      return;
    }
    // Une place à prendre (foursomes formés, ou inscriptions fermées) : la base tranche, le premier arrivé l'a (remplacants.js)
    if (ajout && (fs0 || !e.ouvert)) {
      let x; try { x = await prendrePlace(o, dt, key, rep); } catch (err) { return toast('Enregistrement impossible : ' + err.message); }
      if (!x) { toast('Désolé, quelqu’un a pris la place juste avant toi : c’est complet.'); Store.getOffre(o.id).then(y => { if (y) { S.offre = y; render(); } }).catch(() => { }); return; }
      S.offre = x; S.offres = (S.offres || []).map(y => y.id === x.id ? x : y); render(); toast('C’est noté : tu as la place.');
      remplacerDansCarte(x, dt, me).catch(() => { });
      Push.notify({ title: `${me} s’ajoute – ${court(o.course)}`, body: fmtDate(dt, o), url: './?offre=' + o.id, tag: 'tard-' + o.id });
      return;
    }
    // Foursomes déjà formés : un Oui de dernière minute entre dans le premier foursome incomplet (ou un nouveau) ;
    // un Non retire le joueur de son foursome (s'il était responsable, le suivant le devient)
    if (fs0 && (ajout || retrait)) {
      let l = fs0.map(g => ({ ...g, joueurs: g.joueurs.slice() }));
      if (ajout) { const g = l.find(x => x.joueurs.length < 4); if (g) g.joueurs.push(me); else l.push({ joueurs: [me], responsable: me }); }
      else { l.forEach(g => { g.joueurs = g.joueurs.filter(n => L.norm(n) !== L.norm(me)); if (L.norm(g.responsable || '') === L.norm(me)) g.responsable = g.joueurs[0] || ''; }); l = l.filter(g => g.joueurs.length); }
      patch.foursomes = { ...o.foursomes, [dt]: l };
      if (retrait) { const r0 = (o.remplace || {})[dt] || {}; patch.remplace = { ...(o.remplace || {}), [dt]: { ...r0, partants: [...new Set([...(r0.partants || []), me])] } }; }
    }
    try { await Store.saveOffre(patch, true); Object.assign(S.offre, patch); render(); toast(ajout && !e.ouvert ? 'Tu es ajouté. L’organisateur est prévenu.' : oui ? 'C’est noté : tu viens.' : 'C’est noté : tu ne viens pas.'); }
    catch (x) { return toast('Enregistrement impossible : ' + x.message); }
    if ((!e.ouvert || fs0) && (ajout || retrait)) Push.notify({ title: `${me} ${ajout ? 's’ajoute' : 'ne vient plus'} – ${court(o.course)}`, body: fmtDate(dt, o), url: './?offre=' + o.id, tag: 'tard-' + o.id });
  }
  // Le responsable commence la partie : Nouvelle partie déjà remplie (terrain, foursome, responsable, jeu, montants, jeux de plus)
  function commencerPartie(o, dt) {
    const me = monNomDans(o.groupId), g = ((o.foursomes || {})[dt] || []).find(x => x.joueurs.some(n => L.norm(n) === L.norm(me))); if (!g) return;
    partieRemplie(o, dt, g);
  }
  // L'organisateur prépare la partie d'une date (bouton « Préparer », demande de Francois, 3 décembre 2026) : Nouvelle partie
  // remplie avec le terrain, le jeu, les montants et un foursome (le sien, sinon le premier ; sans foursome, les 4 premiers inscrits)
  function preparerPartie(o, dt) {
    if (!o) return;
    S.confirmEffPrep = false;
    // Une préparation sur pause : on la reprend telle quelle
    // Cartes déjà créées : on rouvre ce qui avait été choisi, et on enregistre sur les mêmes cartes
    const ca = (o.cartes || {})[dt];
    if (ca && !(o.brouillons || {})[dt]) { const d = JSON.parse(JSON.stringify(ca.prep)); d.cartes = ca.ids; if (d.groupes) d.players = d.groupes[d.gi || 0].players; go('setup', { draft: d }); return; }
    const br = (o.brouillons || {})[dt]; if (br) { const d = JSON.parse(JSON.stringify(br)); if (d.groupes) d.players = d.groupes[d.gi || 0].players; go('setup', { draft: d }); return; }
    const me = monNomDans(o.groupId), l = (o.foursomes || {})[dt] || [];
    // Tous les foursomes de la date (ceux formés, sinon les inscrits par groupes de 4) ; le mien est ouvert
    const p = placesDe(o), ins = inscrits(o, dt), dans = p ? ins.slice(0, p) : ins;
    const fs = l.length ? l : Array.from({ length: Math.max(1, Math.ceil(dans.length / 4)) }, (_, k) => ({ joueurs: dans.slice(k * 4, k * 4 + 4), responsable: '' }));
    const gi = Math.max(0, fs.findIndex(x => x.joueurs.some(n => L.norm(n) === L.norm(me))));
    const d = partieRemplie(o, dt, fs[gi], true);
    const tee = (d.players[0] || {}).tee || 'II';
    d.groupes = fs.map((g, k) => {
      if (k === gi) return { players: d.players, responsable: d.responsable };
      const pl = [0, 1, 2, 3].map(i => ({ name: g.joueurs[i] || '', index: '', tee: tertreDe(o, g.joueurs[i]) || tee, custom: false }));
      pl.forEach(x => { const fj = (S.players || []).find(y => L.norm(y.name) === L.norm(x.name)), h = fj ? hcpJoueur(fj) : ''; if (h) x.index = h.replace('.', ','); });
      return { players: pl, responsable: Math.max(0, g.joueurs.indexOf(g.responsable)) };
    });
    d.gi = gi;
    go('setup', { draft: d });
  }
  function partieRemplie(o, dt, g, sansAller) {
    const j = (o.jeux || {})[dt] || {}, d = newDraft(), c = S.courses.find(x => x.name === o.course);
    if (c) d.courseId = c.id;
    d.offre = o.id + '|' + dt;
    g.joueurs.slice(0, 4).forEach((n, i) => { d.players[i].name = n; d.players[i].custom = false; if (tertreDe(o, n)) d.players[i].tee = tertreDe(o, n); const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(n)), h = fj ? hcpJoueur(fj) : ''; if (h && !String(d.players[i].index || '').trim()) d.players[i].index = h.replace('.', ','); });
    d.responsable = Math.max(0, g.joueurs.indexOf(g.responsable));
    if (j.format) { d.format = j.format; d.sansJeu = false; d.mode = 'bas'; }
    if (o.trous) d.holes = o.trous;
    ['stake', 'perPoint', 'leadChangeValue', 'par3Value'].forEach(k => { if (j[k] != null && j[k] !== '') d[k] = String(j[k]); });
    const x = j.extras || {}; ['snake', 'junk', 'bbb'].forEach(k => { if (x[k]) { d['x' + k] = true; d['x' + k + 'V'] = String(x[k]); } });
    if (sansAller) return d;
    go('setup', { draft: d });
  }

  // ---------- En direct : on relit les invitations toutes les 15 secondes sur ces écrans ----------
  setInterval(async () => {
    if (document.hidden || !['quatuors', 'compOrg', 'offre'].includes(S.view) || !$('#sheetWrap').hidden || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return;
    try {
      if (S.view === 'offre' && S.offre) { const x = await Store.getOffre(S.offre.id); if (x && JSON.stringify(x) !== JSON.stringify(S.offre)) { S.offre = x; render(); } }
      if (['quatuors', 'compOrg'].includes(S.view)) { const l = await Store.listOffres(); if (JSON.stringify(l) !== JSON.stringify(S.offres)) { S.offres = l; render(); } }
    } catch (e) { }
  }, 15000);

  // ---------- Les clics ----------
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-ofajoutterrain]') && S.orgDraft) { e.preventDefault(); lireFormulaire(); demanderTerrainSheet(true); return; }
    const of = e.target.closest('[data-of]');
    if (of) {
      const a = of.dataset.of;
      if (a === 'nouvelle') nouvelleInvitation();
      else if (a === 'nouvelle-comp') nouvelleInvitation(true);
      else if (a === 'annuler') { S.orgDraft = null; render(); }
      else if (a === 'date') { lireFormulaire(); S.orgDraft.dates.push(''); render(); }
      else if (a === 'envoyer') envoyerInvitation();
      return;
    }
    const tr = e.target.closest('[data-oftrous]'); if (tr && S.orgDraft) { lireFormulaire(); S.orgDraft.trous = tr.dataset.oftrous; render(); return; }
    const dx = e.target.closest('[data-ofdx]'); if (dx) { lireFormulaire(); S.orgDraft.dates.splice(+dx.dataset.ofdx, 1); (S.orgDraft.fins || []).splice(+dx.dataset.ofdx, 1); if (!S.orgDraft.dates.length) S.orgDraft.dates.push(''); render(); return; }
    const fo = e.target.closest('[data-org-former]'); if (fo) { const [id, dt] = fo.dataset.orgFormer.split('|'); formerFoursomes(S.offres.find(x => x.id === id), +dt); return; }
    const pc = e.target.closest('[data-org-comp]'); if (pc) { const [id, dt] = pc.dataset.orgComp.split('|'); preparerComp(S.offres.find(x => x.id === id), +dt); return; }
    const pr = e.target.closest('[data-org-preparer]'); if (pr) { const [id, dt] = pr.dataset.orgPreparer.split('|'); preparerPartie(S.offres.find(x => x.id === id), +dt); return; }
    const re = e.target.closest('[data-org-relancer]'); if (re) { relancer(S.offres.find(x => x.id === re.dataset.orgRelancer)); return; }
    if (S.view !== 'offre') return;
    const oq = e.target.closest('[data-oqui]'); if (oq) { S.inviteNom = oq.dataset.oqui; ls.set('fanion.inviteNom', S.inviteNom); render(); return; }
    if (e.target.closest('[data-oqui-changer]')) { S.inviteNom = ''; ls.set('fanion.inviteNom', ''); render(); return; }
    if (e.target.closest('[data-ocontinuer]')) { commencer(); return; }
    const rp = e.target.closest('[data-orep]'); if (rp) { const [dt, oui] = rp.dataset.orep.split('|');
      // Chaque joueur choisit son tertre : un Oui demande d'abord le tertre
      if (oui === '1' && S.offre.tertreChoix === 'joueur' && rp.getAttribute('aria-pressed') !== 'true') choisirTertre(S.offre, +dt); else enregistrerReponse(+dt, oui === '1'); return; }
    const ot = e.target.closest('[data-otee]'); if (ot) { choisirTertre(S.offre, +ot.dataset.otee); return; }
    if (e.target.closest('[data-org-retour]')) { history.replaceState(null, '', location.pathname); go('home'); return; }
    const co = e.target.closest('[data-org-commencer]'); if (co) commencerPartie(S.offre, +co.dataset.orgCommencer);
  });
  document.addEventListener('change', e => { if (e.target && ['ofDeparts', 'ofCourse'].includes(e.target.id) && S.orgDraft) { lireFormulaire(); render(); } });
  // ==== src/golf/ronde.js ====
  // =====================================================================
  // Le dossier de la ronde (brief UI v2, décisions de Francois, 6 décembre 2026).
  // Une ronde = une date d'une invitation (table « offres »). En haut, la barre « Mes rondes » avec « Créer une ronde » ;
  // en dessous, la ronde choisie et ses 5 onglets : Invités, Lieu et date, Jeu et conditions, Quatuors et départs, Pointage.
  // Les écrans existants restent : former les foursomes (feuille), préparer les cartes (Nouvelle partie), la carte (partie).
  // Pas de bouton « Inviter » dans l'en-tête : on invite et on relance dans l'onglet Invités.
  // =====================================================================
  // « Lieu et date » et « Pointage » ne sont plus dans les onglets (Francois, 7 décembre 2026) ; « Pointage » reste ouvert
  // par les boutons de l'accueil (« Ouvrir les cartes », « Démarrer la ronde »).
  const ONGLETS_CACHES = ['lieu', 'pointage'];
  const ONGLETS_RONDE = [['invites', 'Invités'], ['lieu', 'Lieu et date'], ['jeu', 'Jeu et conditions'], ['quatuors', 'Quatuors et départs'], ['pointage', 'Pointage']];
  // Les rondes à venir (et celles d'hier, pour finir le pointage), de la plus proche à la plus lointaine
  const mesRondes = () => offresActives(false).flatMap(o => (o.dates || []).filter(dt => dt > Date.now() - 864e5).map(dt => ({ o, dt, cle: o.id + '|' + dt }))).sort((a, b) => a.dt - b.dt);
  // Les compétitions en préparation suivent le même déroulement que les rondes (Francois, 7 décembre 2026) : même formulaire,
  // même page (Invités, puis « La compétition » au lieu du jeu et des quatuors). Elles s'affichent dans la page Compétition.
  const mesComps = () => offresActives(true).flatMap(o => (o.dates || []).filter(dt => dt > Date.now() - 864e5).map(dt => ({ o, dt, cle: o.id + '|' + dt }))).sort((a, b) => a.dt - b.dt);
  function rondeChoisie(l) { return l.find(r => r.cle === S.rondeSel) || mesComps().find(r => r.cle === S.rondeSel) || l[0] || null; }
  // L'état de la préparation, écrit (jamais seulement une couleur)
  function etatRonde(o, dt) {
    if ((o.cartes || {})[dt]) return { k: 'fini', t: 'Ronde démarrée' };
    if ((o.brouillons || {})[dt]) return { k: 'pause', t: 'Préparation sur pause' };
    return { k: '', t: 'Préparation en cours' };
  }
  const jourCourt = dt => { const t = new Date(dt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const astuceIdee = texte => `<p class="astuce-idee"><span>${esc(texte)}</span><button class="linkbtn" type="button" data-idee>Demandez-le par l’ampoule 💡</button></p>`;

  function barreRondes(l, sel) {
    return `<div class="rondes-barre"><button class="linkbtn rb-titre" type="button" data-ronde-accueil>‹ Mes rondes</button>
      <div class="rb-liste">${l.map(r => `<button class="rb-ronde" type="button" data-ronde-sel="${esc(r.cle)}" aria-current="${!!sel && sel.cle === r.cle && !S.orgDraft}"><b>${esc(jourCourt(r.dt))}</b><small>${esc(court(r.o.course))}</small></button>`).join('') || '<span class="note">Aucune ronde à venir</span>'}</div>
      ${canOrganize() ? `<button class="btn small rb-creer" type="button" data-of="nouvelle">＋ Créer une ronde</button>` : boutonOrg('Créer une ronde', 'small rb-creer')}</div>`;
  }

  function ongletInvites(o, dt, orga) {
    const e = etatOffre(o), aRelancer = orga && !e.ouvert && !o.relance && +o.relanceH > 0 && incomplet(o, dt);
    return `<section class="card"><h2>Invités</h2>
      <p class="note">${esc(etatTexte(o))}</p>
      ${invitesHtml(o, dt) || '<p class="note">Personne n’est invité pour l’instant.</p>'}
      ${aRelancer ? `<div class="row"><button class="btn small" type="button" data-ronde-relancer="${esc(o.id)}">Relancer mes joueurs maintenant</button></div>` : ''}
      ${orga ? `<p class="note">${+o.relanceH ? `Si des foursomes sont incomplets à la date butoir, vos joueurs sont relancés (notification et texto) et ont ${o.relanceH} h pour s’ajouter.` : 'Pas de relance prévue pour cette ronde.'} Pour ajouter quelqu’un à vos joueurs : Groupe.</p>` : ''}</section>`;
  }
  function ongletLieu(o, dt) {
    const c = S.courses.find(x => x.name === o.course), p = placesDe(o);
    const lignes = [
      ['Terrain', c ? `<button class="linkbtn" type="button" data-fiche-terrain="${esc(c.id)}">${esc(c.name)}</button>` : esc(o.course || '—')],
      ['Date', esc(fmtDate(dt, o))],
      ['Trous', o.trous === 'front' ? '9 trous aller (1 à 9)' : o.trous === 'back' ? '9 trous retour (10 à 18)' : '18 trous'],
      ['Tertre', esc((t => t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Au choix de chacun')(tertreTexte(o)))],
      ['Départs', p ? `${+o.departs} départ${+o.departs > 1 ? 's' : ''} · ${p} places` : 'Sans limite'],
      ['Date butoir', esc(fmtHeure(o.deadline))],
    ];
    return `<section class="card"><h2>Lieu et date</h2>
      <dl class="ronde-fiche">${lignes.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${(o.dates || []).length > 1 ? `<p class="note">Cette invitation a ${o.dates.length} dates : chacune est une ronde dans « Mes rondes ».</p>` : ''}
      ${astuceIdee('Le terrain n’est pas dans la liste?')}</section>`;
  }
  function ongletJeu(o, dt, orga) {
    if (o.comp) return `<section class="card"><h2>La compétition</h2><p>Format : ${esc(fmtName(o.comp.format))}</p>
      <p class="note">${orga ? 'Quand les réponses sont entrées, préparez la compétition : les inscrits sont cochés, vous formez les équipes et les cartes.' : 'L’organisateur forme les équipes à la date butoir.'}</p>
      ${orga ? `<div class="row"><button class="btn small" type="button" data-org-comp="${esc(o.id)}|${dt}">${(o.cartes || {})[dt] ? 'Voir la compétition' : 'Préparer la compétition'}</button></div>` : ''}</section>`;
    const j = (o.jeux || {})[dt], ca = (o.cartes || {})[dt], prep = ca && ca.prep;
    const texte = j ? jeuTexte(j) : prep ? (prep.sansJeu ? 'Pas de jeu : on compte les coups, au brut et au net.' : jeuTexte(prep)) : '';
    return `<section class="card"><h2>Jeu et conditions</h2>
      <p>${texte ? esc(texte) : 'Le jeu n’est pas encore choisi.'}</p>
      <p class="note">${orga ? 'Décidez du jeu, des montants et des extras tout de suite, ou en formant les quatuors. Tout se vérifie en préparant les cartes.' : 'L’organisateur choisit le jeu et les montants.'}</p>
      ${orga ? `<div class="row"><button class="btn small" type="button" data-ronde-decider="${esc(o.id)}|${dt}">Décider du jeu</button><button class="btn small" type="button" data-ronde-tab="quatuors">Faire les quatuors</button><button class="btn ghost small" type="button" data-ronde-jeux>Mes jeux maison</button></div>` : ''}
      ${astuceIdee('Un jeu n’est pas dans la liste?')}</section>
`;   // la carte « Les enjeux » est retirée (Francois, 7 décembre 2026)
  }
  function ongletQuatuors(o, dt, orga) {
    const noms = inscrits(o, dt), p = placesDe(o), attente = p ? noms.slice(p) : [], fs = (o.foursomes || {})[dt], ca = (o.cartes || {})[dt];
    const deCartes = !fs && ca && ca.prep && ca.prep.groupes ? ca.prep.groupes.map(g => ({ joueurs: g.players.map(x => x.name).filter(Boolean), responsable: (g.players[g.responsable || 0] || {}).name })) : null;
    const l = fs || deCartes;
    return `<section class="card"><h2>Quatuors et départs</h2>
      <p class="note">${noms.length} inscrit${noms.length > 1 ? 's' : ''}${p ? ' sur ' + p : ''}${noms.length ? ' · ' + esc(groupsText(Math.min(noms.length, p || noms.length)).replace(/quatuor/g, 'foursome')) : ''}</p>
      ${l ? `${departsHtml(l, 'Départ')}<p class="note">★ Responsable : il tient la carte de son foursome.</p>`
        : `<p class="note">${noms.length >= 2 ? 'Les foursomes ne sont pas encore formés.' : 'Il faut au moins deux inscrits pour former un foursome.'}</p>`}
      ${attente.length ? `<p class="note">En attente : ${esc(attente.join(', '))}</p>` : ''}
      ${!o.comp && (o.jeux || {})[dt] ? `<p class="note">${esc(jeuTexte((o.jeux || {})[dt]))}</p>` : ''}
      ${orga && noms.length >= 2 && !ca ? `<div class="row"><button class="btn small" type="button" data-org-former="${esc(o.id)}|${dt}">${fs ? 'Modifier les quatuors' : 'Former les quatuors'}</button></div>` : ''}</section>
      ${o.comp ? ongletJeu(o, dt, orga) : l || ca ? ongletPointage(o, dt, orga) : ''}`;   // l'onglet Pointage n'est plus affiché : démarrer la ronde et ouvrir les cartes se font ici
  }
  function ongletPointage(o, dt, orga) {
    const ca = (o.cartes || {})[dt], ids = ca ? [].concat(ca.ids || []) : [], br = (o.brouillons || {})[dt];
    const me = L.norm(monNomDans(o.groupId)), monF = ((o.foursomes || {})[dt] || []).find(g => g.joueurs.some(n => L.norm(n) === me));
    const groupes = ca && ca.prep && ca.prep.groupes ? ca.prep.groupes : null;
    const nomCarte = k => groupes && groupes[k] ? groupes[k].players.map(x => String(x.name || '').split(' ')[0]).filter(Boolean).join(', ') : `Carte ${k + 1}`;
    if (ids.length) return `<section class="card"><h2>Pointage</h2>
      <p class="note">La ronde est démarrée : ${ids.length} carte${ids.length > 1 ? 's' : ''}. Le résultat, l’argent et le 19e trou s’affichent dans chaque carte, sous le pointage.</p>
      <div class="list">${ids.map((id, k) => `<button class="item" type="button" data-ronde-carte="${esc(id)}"><div><b>Départ ${k + 1}</b><span>${esc(nomCarte(k))}</span></div><span aria-hidden="true">›</span></button>`).join('')}</div>
      ${orga ? `<div class="row"><button class="btn ghost small" type="button" data-org-preparer="${esc(o.id)}|${dt}">Modifier les cartes</button></div>` : ''}</section>`;
    return `<section class="card"><h2>Pointage</h2>
      ${orga ? `<p class="note">${br ? 'La préparation est sur pause : reprenez-la pour créer les cartes.' : 'Démarrer la ronde : Samuel remplit les cartes avec les foursomes, les tertres, l’index et le jeu. Vous vérifiez, puis vous créez les cartes.'}</p>
        <button class="btn" type="button" data-org-preparer="${esc(o.id)}|${dt}">${br ? 'Reprendre la préparation' : 'Démarrer la ronde'}</button>`
      : monF && L.norm(monF.responsable || '') === me ? `<p class="note">Vous êtes responsable de votre foursome : la carte est déjà remplie.</p><button class="btn" type="button" data-ronde-commencer="${esc(o.id)}|${dt}">Commencer la partie</button>`
      : '<p class="note">Les cartes ne sont pas encore créées. Le responsable de chaque foursome commence la partie le jour venu.</p>'}</section>`;
  }

  // L'écran Ronde : la barre « Mes rondes », puis la ronde choisie (ou le formulaire de création)
  // ===== Mes rondes (maquette acceptée par Francois, 7 décembre 2026) =====
  // En haut, ma prochaine ronde et « Créer une ronde » ; puis une section à mon nom (mes invitations comme joueur, Oui / Non
  // en un geste) ; puis trois colonnes : En préparation, En attente de la partie, Terminées.
  const MR_COULEURS = ['#2D562B', '#1f5fbf', '#8a5a12', '#c62828', '#5b6b62', '#6a4c93', '#0f766e'];
  const mrInitiales = n => String(n || '').trim().split(/\s+/).map(x => x[0] || '').slice(0, 2).join('').toUpperCase() || '?';
  const couleurDe = n => MR_COULEURS[[...String(n || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % MR_COULEURS.length];
  const dansJours = dt => { const j = Math.round((new Date(dt).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return j <= 0 ? 'Aujourd’hui' : j === 1 ? 'Demain' : `Dans ${j} jours`; };
  const tuileDate = (ms, ton) => { const d = new Date(ms); return `<div class="mr-date ${ton}"><span class="j">${d.getDate()}</span><span class="m">${esc(d.toLocaleDateString('fr-CA', { month: 'short' }))}</span></div>`; };
  const heure = (dt, o) => { const t = fmtDate(dt, o); const m = t.match(/à (.+)$/); return m ? m[1] : ''; };
  // Titre d'une invitation : le terrain ; une compétition sans terrain prend le nom de sa formule
  function titreOffre(o) {
    const t = String((o && o.course) || '').replace(/^Club de golf /i, '');
    if (!o || !o.comp) return t;
    return ['Compétition', t || (COMP_INFO.find(x => x.f === (o.comp.format || 'match')) || {}).name || ''].filter(Boolean).join(' · ');
  }
  const jourSemaine = ms => { const t = new Date(ms).toLocaleDateString('fr-CA', { weekday: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };

  // Briques du design « Mes rondes », réutilisées par Résultats, Compétitions, Enjeux et Apprendre (Francois, 7 décembre 2026)
  const mrTete = (titre, sous, boutons) => `<div class="mr-tete"><div><h1>${esc(titre)}</h1>${sous ? `<p>${sous}</p>` : ''}</div>${boutons ? `<div class="mr-tete-btns">${boutons}</div>` : ''}</div>`;
  const mrBande = (nom, sous, cpts, corps) => `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(sous)}</small></div>
      <div class="mr-cpts">${cpts.map(([n, t, chaud]) => `<span class="mr-cpt ${chaud ? 'chaud' : ''}"><b>${n}</b> ${esc(t)}</span>`).join('')}</div></div>${corps || ''}</section>`;
  const mrMoi = (sous, cpts, corps) => { const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi';
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(sous)}</small></div>
      <div class="mr-cpts">${cpts.map(([n, t, chaud]) => `<span class="mr-cpt ${chaud ? 'chaud' : ''}"><b>${n}</b> ${esc(t)}</span>`).join('')}</div></div>${corps || ''}</section>`; };
  const mrCols = cols => `<nav class="mr-sauts">${cols.map(c => `<button type="button" data-mr-saut="${c.k}">${esc(c.titre)} <b>${c.n}</b></button>`).join('')}</nav>
    <div class="mr-cols mr-cols-${cols.length}">${cols.map(c => `<div class="mr-col" id="mr-${c.k}"><h3><span class="mr-point" style="background:${c.couleur}"></span>${esc(c.titre)} <span class="mr-pastille">${c.n}</span></h3>${c.html || `<p class="mr-note mr-col-vide">${c.vide}</p>`}</div>`).join('')}</div>`;
  const mrAvs = noms => noms.slice(0, 4).map(n => `<i style="background:${couleurDe(n)}" title="${esc(n)}">${esc(mrInitiales(n))}</i>`).join('') + (noms.length > 4 ? `<i style="background:#5b6b62">+${noms.length - 4}</i>` : '');
  // Partie en cours, en carte
  function carteEnCours(g) {
    const trous = Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length, noms = (g.players || []).map(p => p.name);
    return `<div class="mr-carte" role="button" tabindex="0" data-open="${esc(g.id)}">${tuileDate(g.createdAt, 'orange')}<span class="mr-corps"><b>${esc(court(g.course.name))}</b><span class="mr-h">${esc(jourSemaine(g.createdAt))} · ${noms.length} joueurs</span>
      <span class="mr-rang"><span class="mr-avs">${mrAvs(noms)}</span><span class="mr-jauge"><span style="width:${Math.round(trous / 18 * 100)}%"></span></span><small>${trous} / 18</small></span>
      <span class="mr-bas"><span class="mr-compte">● En cours</span></span></span></div>`;
  }
  // Compétition, en carte : la tuile dit sa date ; orange à venir, verte en cours, grise terminée
  function carteComp(c, etat) {
    const nom = (COMP_INFO.find(x => x.f === (c.format || 'match')) || {}).name || '';
    return `<div class="mr-carte" role="button" tabindex="0" data-comp="${esc(c.id)}">${tuileDate(new Date((c.date || '') + 'T12:00').getTime() || Date.now(), etat === 'avenir' ? 'orange' : etat === 'encours' ? '' : 'gris')}<span class="mr-corps"><b>${esc(c.name || 'Compétition')}</b><span class="mr-h">${esc(court((c.course || {}).name || ''))}${nom ? ' · ' + esc(nom) : ''}</span>
      <span class="mr-bas"><span class="mr-note">${esc(compSub(c))}</span><span class="mr-compte ${etat === 'fini' ? 'plus' : ''}">${etat === 'avenir' ? esc(dansJours(new Date(c.date + 'T12:00'))) : etat === 'encours' ? '● En cours' : '✓ Terminée'}</span></span></span></div>`;
  }
  function etatComp(c) {
    const today = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const fin = [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    if ((c.date || '') > today) return 'avenir';
    return fin >= from || (c.format === 'tableau' && !(tbBrackets(c).main.champion)) ? 'encours' : 'fini';
  }

  function mesInvitations() {
    return (S.offres || []).filter(o => o.type !== 'liste' && offreVisible(o)).flatMap(o => {
      const me = L.norm(monNomDans(o.groupId)), r = offreReps(o).find(x => L.norm(x.name || '') === me) || {};
      return (o.dates || []).filter(dt => dt > Date.now() - 6 * 3600e3).map(dt => ({ o, dt, rep: (r.dates || []).includes(dt) ? 'oui' : (r.non || []).includes(dt) ? 'non' : '' }));
    }).filter(x => x.rep || etatOffre(x.o).phase !== 'ferme').sort((a, b) => (!!a.rep - !!b.rep) || a.dt - b.dt);
  }
  // Chaque section garde ses réponses (Francois, 8 décembre 2026) : les rondes dans Ronde, les compétitions dans Compétition
  function sectionMoi(inv, t = {}) {
    const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi', n = k => inv.filter(x => x.rep === k).length;
    const carte = x => { const me = L.norm(monNomDans(x.o.groupId)), oui = inscrits(x.o, x.dt).filter(m => L.norm(m) !== me);
      const quand = `${jourSemaine(x.dt).slice(0, 3)}. ${new Date(x.dt).getDate()} ${new Date(x.dt).toLocaleDateString('fr-CA', { month: 'short' })} ${heure(x.dt, x.o)}`;
      if (!x.rep) return `<div class="mr-inv urgent"><button type="button" class="mr-inv-txt" data-accueil-offre="${esc(x.o.id)}"><span class="q">Réponds avant le ${esc(new Date(x.o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }))} · ${esc(quand)}</span><b>${esc(titreOffre(x.o))}</b><small>${oui.length ? `${oui.length} ${oui.length > 1 ? 'ont' : 'a'} dit Oui` : 'Personne n’a encore répondu'}</small></button>
        <span class="mr-act"><button class="btn small mr-oui" type="button" data-mr-rep="${esc(x.o.id)}|${x.dt}|1">Oui</button><button class="btn ghost small" type="button" data-mr-rep="${esc(x.o.id)}|${x.dt}|0">Non</button></span></div>`;
      return `<button type="button" class="mr-inv" data-accueil-offre="${esc(x.o.id)}"><span class="mr-inv-txt"><span class="q">${esc(quand)}</span><b>${esc(titreOffre(x.o))}</b><small>${x.rep === 'oui' ? (oui.length ? 'Avec ' + esc(oui.slice(0, 3).map(m => m.split(' ')[0]).join(', ')) + (oui.length > 3 ? '…' : '') : 'Vous êtes le premier') : 'Vous avez dit Non'}</small></span><span class="mr-etiq ${x.rep}">${x.rep === 'oui' ? 'J’y vais' : 'Je passe'}</span></button>`; };
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(t.sous || 'Mes invitations aux rondes')}</small></div>
      <div class="mr-cpts"><span class="mr-cpt ${n('') ? 'chaud' : ''}"><b>${n('')}</b> à répondre</span><span class="mr-cpt"><b>${n('oui')}</b> j’y vais</span><span class="mr-cpt"><b>${n('non')}</b> je passe</span></div></div>
      ${inv.length ? `<div class="mr-moi-grille">${inv.slice(0, 6).map(carte).join('')}</div>` : `<p class="mr-vide">${esc(t.vide || 'Aucune invitation à une ronde. Quand un organisateur vous invite, elle apparaît ici.')}</p>`}</section>`;
  }
  function carteRonde(r, ton) {
    const { o, dt } = r, noms = inscrits(o, dt), places = placesDe(o), base = o.invites || (S.players || []).map(p => p.name);
    const sansRep = base.filter(n => !offreReps(o).some(x => L.norm(x.name || '') === L.norm(n) && ((x.dates || []).includes(dt) || (x.non || []).includes(dt)))).length;
    const avs = noms.slice(0, 4).map(n => `<i style="background:${couleurDe(n)}" title="${esc(n)}">${esc(mrInitiales(n))}</i>`).join('') + (noms.length > 4 ? `<i style="background:#5b6b62">+${noms.length - 4}</i>` : '');
    const pct = places ? Math.min(100, Math.round(noms.length / places * 100)) : Math.min(100, noms.length * 25);
    const fs = (o.foursomes || {})[dt], jeu = (S.jeux || []).find(j => j.id === o.jeu);
    const bas = ton === 'orange'
      ? `<span class="mr-compte">⏱ ${etatOffre(o).ouvert ? 'Réponses jusqu’au ' + esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })) : 'Réponses fermées'}</span><span class="mr-fin">${sansRep ? `<span class="mr-note">${sansRep} sans réponse</span>` : ''}<span class="mr-poursuivre" aria-hidden="true">Poursuivre ›</span></span>`   // « Poursuivre » : ouvre la ronde, comme toute la carte (Francois, 7 décembre 2026)
      : `<span class="mr-note">${fs ? '✓ Quatuors formés' : 'Quatuors à former'}${jeu ? ' · ' + esc(jeu.name || jeu.nom || '') : ''}</span><span class="mr-compte">${esc(dansJours(dt))}</span>`;
    return `<button type="button" class="mr-carte" data-ronde-sel="${esc(r.cle)}">${tuileDate(dt, ton)}<span class="mr-corps"><b>${esc(titreOffre(o))}</b><span class="mr-h">${esc(jourSemaine(dt))}${heure(dt, o) ? ' · ' + esc(heure(dt, o)) : ''}${+o.departs ? ` · ${+o.departs} départ${+o.departs > 1 ? 's' : ''}` : ''}</span>
      <span class="mr-rang">${noms.length ? `<span class="mr-avs">${avs}</span>` : ''}<span class="mr-jauge"><span style="width:${pct}%"></span></span><small>${places ? (noms.length >= places ? 'Complet' : `${noms.length} / ${places}`) : `${noms.length} oui`}</small></span>
      <span class="mr-bas">${bas}</span></span></button>`;
  }
  function carteTerminee(g) {
    const tt = (g.players || []).map((p, i) => ({ p, ...L.totals(g, i) })).filter(t => t.played);
    const b = tt.slice().sort((a, c) => a.net - c.net)[0];
    const moi = [monNomDans(g.groupId), ls.get('pelland.me', '')].filter(Boolean).map(L.norm), k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || '')));
    const m = k < 0 ? null : Math.round((gainsPartie(g)[k] || 0) * 100) / 100;
    // Partie d'équipes (2 contre 2) : le trophée va à l'équipe qui gagne l'argent, pas au meilleur score net
    const eqG = (() => { if (!Array.isArray(g.teams) || (g.players || []).length !== 4) return null; const G = gainsPartie(g), eq = L.getTeams(g), s = eq.map(t => t.reduce((a, i) => a + (G[i] || 0), 0));
      const w = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1; if (w < 0) return null;
      return { nom: w === 0 ? 'Rouges' : 'Bleus', qui: eq[w].map(i => moi.includes(L.norm(g.players[i].name || '')) ? 'vous' : String(g.players[i].name || '').split(' ')[0]).join(' et ') }; })();
    return `<div class="mr-carte" role="button" tabindex="0" data-open="${esc(g.id)}">${tuileDate(g.createdAt, 'gris')}<span class="mr-corps"><b>${esc(court(g.course.name))}</b><span class="mr-h">${esc(jourSemaine(g.createdAt))} · ${(g.players || []).length} joueurs</span>
      <span class="mr-bas">${eqG ? `<span class="mr-gagnant">🏆 <b>${eqG.nom}</b> · ${esc(eqG.qui)}</span>` : b ? `<span class="mr-gagnant">🏆 <b>${moi.includes(L.norm(b.p.name || '')) ? 'Vous' : esc(b.p.name)}</b> · net ${b.net}</span>` : '<span class="mr-note">Aucun score</span>'}${m ? `<span class="mr-compte ${m > 0 ? 'plus' : 'moins'}">${m > 0 ? '+' : '−'}${fmt$(Math.abs(m))}</span>` : ''}</span></span></div>`;
  }
  function accueilRonde(l) {
    $('#barTitle').textContent = 'Mes rondes';
    const prete = r => !!((r.o.cartes || {})[r.dt] || (r.o.foursomes || {})[r.dt]) || !etatOffre(r.o).ouvert;
    const prep = l.filter(r => !prete(r)), attente = l.filter(prete);
    const finies = (S.historyList || []).filter(g => g.status === 'terminée').sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    const inv = mesInvitations().filter(x => !x.o.comp), miens = inv.filter(x => x.rep === 'oui').map(x => ({ o: x.o, dt: x.dt }));
    const proch = miens.concat(l).sort((a, b) => a.dt - b.dt).find(x => x.dt > Date.now() - 6 * 3600e3);
    const col = (titre, couleur, xs, html, vide, k) => `<div class="mr-col" id="mr-${k}"><h3><span class="mr-point" style="background:${couleur}"></span>${titre} <span class="mr-pastille">${xs.length}</span></h3>${xs.length ? xs.map(html).join('') : `<p class="mr-note mr-col-vide">${vide}</p>`}</div>`;
    return `<div class="mr-tete"><div><h1>Mes rondes</h1><p>${proch ? `Prochaine : ${esc(fmtDate(proch.dt, proch.o))}, ${esc(court(proch.o.course))}. ${esc(dansJours(proch.dt))}.` : 'Aucune ronde à venir pour l’instant.'}</p></div>${canOrganize() ? '<button class="btn mr-creer" type="button" data-of="nouvelle">＋ Créer une ronde</button>' : ''}</div>
      ${sectionMoi(inv)}
      <nav class="mr-sauts">${[['prep', 'En préparation', prep.length], ['attente', 'En attente de la partie', attente.length], ['finies', 'Terminées', finies.length]].map(([k, t, n]) => `<button type="button" data-mr-saut="${k}">${t} <b>${n}</b></button>`).join('')}</nav>
      <div class="mr-cols">${col('En préparation', 'var(--orange)', prep, r => carteRonde(r, 'orange'), canOrganize() ? 'Aucune ronde en préparation. Touchez « Créer une ronde ».' : 'Aucune ronde en préparation.', 'prep')}
        ${col('En attente de la partie', 'var(--marque)', attente, r => carteRonde(r, ''), 'Aucune ronde prête pour l’instant.', 'attente')}
        ${col('Terminées', '#9aa69e', finies, carteTerminee, S.historyList == null ? 'Chargement…' : 'Aucune partie terminée.', 'finies')}</div>`;
  }

  function rondeHtml() {
    const l = mesRondes(), r = rondeChoisie(l);
    if (S.orgDraft) return barreRondes(l, null) + formulaireHtml(S.orgDraft);   // une ronde ou une compétition : le même formulaire
    if (!S.rondeSel && !S.rondeTab) return accueilRonde(l);
    if (!r) return barreRondes(l, null) + `<section class="card"><h2>Aucune ronde à venir</h2><p class="note">${canOrganize() ? 'Touchez « Créer une ronde » : un terrain, une ou plusieurs dates, et vos joueurs répondent Oui ou Non.' : 'L’organisateur envoie les invitations : elles apparaîtront ici.'}</p></section>`;
    const { o, dt } = r, orga = canOrganize() && monCoin(o), et = etatRonde(o, dt);
    const nOui = inscrits(o, dt).length;
    $('#barTitle').textContent = o.comp ? 'Compétition' : 'Ronde';
    // Plus d'onglets : une seule page, les invités puis les quatuors (avec le bouton « Former les quatuors », dont la fenêtre choisit aussi le jeu) ;
    // pour une compétition, les invités puis la compétition (Francois, 8 décembre 2026)
    const corps = remplacantHtml(o, dt, orga) + ongletInvites(o, dt, orga) + ongletQuatuors(o, dt, orga);   // la compétition a la même page que la ronde (Francois, 8 décembre 2026)
    // La barre des rondes (Mes rondes, les dates, Créer une ronde) est retirée ; le titre dit où en est la ronde (Francois, 7 décembre 2026)
    const titre = (o.comp ? 'Compétition ' : 'Ronde ') + (et.k === 'fini' ? 'démarrée' : 'en préparation');
    return `<section class="ronde-tete"><div><h2>${titre}</h2>
        <p class="ronde-infos">${infosResa(o).map(x => `<span>💵 ${esc(x)}</span>`).join('').replace('💵 Annulation', '⏱ Annulation')}<span>📍 ${esc(court(o.course))}</span><span>📅 ${esc(fmtDate(dt, o))}</span><span>👥 ${nOui} confirmé${nOui > 1 ? 's' : ''}</span><span class="org-prep ${et.k === 'fini' ? 'fini' : ''}">${esc(et.t)}</span></p></div></section>
      ${corps}`;
  }

  // Cartes du design « Mes rondes » (toutes les vues) : sauter à une section, ouvrir une partie ou une compétition
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const sa = e.target.closest('[data-mr-saut]'); if (sa) { const c = document.getElementById('mr-' + sa.dataset.mrSaut); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (e.target.closest('.mr-carte button, .mr-carte a')) return;
    const op = e.target.closest('.mr-carte[data-open]'); if (op) { openGame(op.dataset.open); return; }
    const cp = e.target.closest('.mr-carte[data-comp]'); if (cp) { openComp(cp.dataset.comp); return; }
    // Une compétition en préparation (page Compétition) : elle s'ouvre comme une ronde
    const rs = e.target.closest('[data-ronde-sel]'); if (rs && S.view !== 'quatuors') { go('quatuors', { rondeSel: rs.dataset.rondeSel, rondeTab: null, orgDraft: null }); return; }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.mr-carte[role=button]')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const mr = e.target.closest('[data-mr-rep]'); if (mr) { const [id, dt, oui] = mr.dataset.mrRep.split('|'), o = (S.offres || []).find(x => x.id === id); if (!o) return;
      const avant = S.offre; S.offre = o; mr.disabled = true; enregistrerReponse(+dt, oui === '1').finally(() => { S.offre = avant; render(); }); return; }   // Oui / Non en un geste
    if (S.view !== 'quatuors') return;   // le Oui / Non ci-dessus sert aussi dans Compétition
    if (e.target.closest('[data-ronde-accueil]')) { S.rondeSel = null; S.rondeTab = null; S.orgDraft = null; render(); window.scrollTo(0, 0); return; }
    const s = e.target.closest('[data-ronde-sel]'); if (s) { S.rondeSel = s.dataset.rondeSel; S.orgDraft = null; render(); return; }
    const t = e.target.closest('[data-ronde-tab]'); if (t) { S.rondeTab = t.dataset.rondeTab; render(); window.scrollTo(0, 0); return; }
    const rl = e.target.closest('[data-ronde-relancer]'); if (rl) { relancer(S.offres.find(x => x.id === rl.dataset.rondeRelancer)); return; }
    const ca = e.target.closest('[data-ronde-carte]'); if (ca) { openGame(ca.dataset.rondeCarte); return; }
    const co = e.target.closest('[data-ronde-commencer]'); if (co) { const [id, dt] = co.dataset.rondeCommencer.split('|'); commencerPartie(S.offres.find(x => x.id === id), +dt); return; }
    const dj = e.target.closest('[data-ronde-decider]'); if (dj) { const [id, dt] = dj.dataset.rondeDecider.split('|'); const o = (S.offres || []).find(x => x.id === id); if (o) deciderJeu(o, +dt); return; }
    if (e.target.closest('[data-ronde-jeux]')) { go('jeux'); return; }
    if (e.target.closest('[data-ronde-enjeux]')) { go('listes'); return; }
  });
  // ==== src/golf/voyages.js ====
  // =====================================================================
  // Voyages (Organiser > Voyages, recommandations 2027, première version, 3 décembre 2026)
  // Un voyage : un nom, des joueurs, des jours (date et terrain). Chaque jour se prépare comme une partie
  // (foursomes, tertres, jeu) ; les cartes créées portent { voyage: { id, nom, jour } }.
  // Classement du voyage : l'addition des rondes, au net par rapport à la normale (puis au brut).
  // Rangé dans les données privées du groupe (champ « voyages ») : pas de nouvelle table.
  // =====================================================================
  const nouveauVoyage = () => ({ nom: '', joueurs: [], jours: [{ date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), courseId: (S.courses[0] || {}).id || '' }] });
  const dateVoyage = d => { const t = new Date(d + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const nomTerrain = id => ((S.courses.find(c => c.id === id) || {}).name || 'Terrain à choisir').replace(/^Club de golf /i, '');
  const cartesDuJour = (v, j) => (S.historyList || []).filter(g => g.voyage && g.voyage.id === v.id && g.voyage.jour === j);
  const signe = n => n === 0 ? 'E' : n > 0 ? '+' + n : '−' + -n;
  // Le classement : chaque joueur du voyage, toutes ses rondes additionnées
  function classementVoyage(v) {
    const lignes = v.joueurs.map(nom => ({ nom, rondes: 0, trous: 0, brut: 0, net: 0, aNorm: 0 }));
    (S.historyList || []).filter(g => g.voyage && g.voyage.id === v.id).forEach(g => g.players.forEach((p, i) => {
      const l = lignes.find(x => L.norm(x.nom) === L.norm(p.name)); if (!l) return;
      const t = L.totals(g, i); if (!t.played) return;
      l.rondes++; l.trous += t.played; l.brut += t.gross; l.net += t.net; l.aNorm += t.netToPar;
    }));
    return lignes.sort((a, b) => (b.trous > 0) - (a.trous > 0) || a.aNorm - b.aNorm || a.brut - b.brut);
  }

  function vVoyages() {
    $('#barTitle').textContent = 'Voyages';
    return '<section class="card"><h2>Ça s’en vient</h2><p class="note">Bientôt : un voyage de golf sur plusieurs jours, un terrain par jour et un classement qui additionne les rondes.</p></section>';
    if (S.voyages == null) { Store.listVoyages().then(l => { S.voyages = l; if (S.view === 'voyages') render(); }).catch(() => { S.voyages = []; render(); }); return '<p class="note">Chargement…</p>'; }
    if (S.historyList == null && !S.voyCharge) { S.voyCharge = true; Store.listGames().then(l => { S.historyList = l; S.voyCharge = false; if (S.view === 'voyages') render(); }).catch(() => { S.voyCharge = false; }); }
    if (S.voyageEdit) return formVoyage(S.voyageEdit);
    const orga = canOrganize(), l = S.voyages;
    return `${orga ? `<section class="card banque-tete"><div><h2>Voyages</h2><p class="note">Un voyage de golf sur plusieurs jours : les joueurs, un terrain par jour, et un classement qui additionne les rondes.</p></div>
        <button class="btn" type="button" data-voy="nouveau" aria-label="Ajouter un voyage">Ajouter</button></section>` : ''}
      ${l.length ? l.slice().sort((a, b) => ((a.jours[0] || {}).date || '').localeCompare((b.jours[0] || {}).date || '')).map(v => ficheVoyage(v, orga)).join('')
        : `<section class="card"><p class="note">Aucun voyage pour l’instant.${orga ? ' Touchez « Ajouter » pour en créer un.' : ''}</p></section>`}`;
  }
  function ficheVoyage(v, orga) {
    const cl = classementVoyage(v), joue = cl.some(x => x.trous);
    const du = (v.jours[0] || {}).date, au = (v.jours[v.jours.length - 1] || {}).date;
    return `<section class="card voy"><div class="org-inv-h"><div><h2>${esc(v.nom)}</h2><p class="org-terrain">${du ? esc(dateVoyage(du)) + (au && au !== du ? ' au ' + esc(dateVoyage(au).toLowerCase()) : '') : ''} · ${v.joueurs.length} joueur${v.joueurs.length > 1 ? 's' : ''}</p></div>
        ${orga ? `<div class="row org-inv-act"><button class="btn ghost small" type="button" data-voy="modifier" data-voy-id="${esc(v.id)}">Modifier</button></div>` : ''}</div>
      <p class="org-noms">${esc(v.joueurs.join(', ') || 'Aucun joueur')}</p>
      ${v.jours.map((j, i) => { const cartes = cartesDuJour(v, i);
        return `<div class="org-date"><div class="org-date-h"><b>Jour ${i + 1} · ${esc(dateVoyage(j.date))}</b>${orga ? `<span class="org-prep ${cartes.length ? 'fini' : ''}">${cartes.length ? 'Terminé' : 'En cours'}</span>` : ''}</div>
          <p class="note">${esc(nomTerrain(j.courseId))}</p>
          ${cartes.length ? `<div class="mp-liste">${cartes.map(g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><b>${esc(g.players.map(p => p.name.split(' ')[0]).join(', '))}</b><small>${g.status === 'terminée' ? 'Partie terminée' : 'Carte de pointage'}</small><span class="mp-aller" aria-hidden="true">›</span></button>`).join('')}</div>` : ''}
          ${orga && !cartes.length ? `<div class="row"><button class="btn small org-preparer" type="button" data-voy="preparer" data-voy-id="${esc(v.id)}" data-voy-jour="${i}">Préparer</button></div>` : ''}</div>`; }).join('')}
      <div class="voy-classe"><div class="lbl">Classement du voyage</div>
        ${joue ? `<table class="voy-table"><thead><tr><th></th><th>Joueur</th><th class="n">Rondes</th><th class="n">Brut</th><th class="n">Net</th></tr></thead><tbody>
          ${cl.map((x, r) => `<tr><td>${x.trous ? r + 1 : ''}</td><td>${esc(x.nom)}</td><td class="n">${x.rondes || '–'}</td><td class="n">${x.trous ? x.brut : '–'}</td><td class="n"><b>${x.trous ? signe(x.aNorm) : '–'}</b></td></tr>`).join('')}</tbody></table>
          <p class="note">Toutes les rondes additionnées ; le net est compté par rapport à la normale.</p>`
          : '<p class="note">Le classement apparaît dès les premiers scores.</p>'}</div></section>`;
  }
  function formVoyage(f) {
    const actifs = (S.players || []).filter(p => p.membre !== false && !p.archived);
    return `<section class="card org-form"><h2>${f.id ? 'Modifier le voyage' : 'Nouveau voyage'}</h2>
      <label>Nom du voyage<input id="voyNom" type="text" value="${esc(f.nom)}" placeholder="ex. Coupe d’Écosse 2027" autocapitalize="sentences"></label>
      <div class="lbl">Les joueurs (${f.joueurs.length})</div>
      <div class="voy-joueurs">${actifs.map(p => `<label class="org-coche"><input type="checkbox" data-voy-j="${esc(p.name)}" ${f.joueurs.some(n => L.norm(n) === L.norm(p.name)) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<p class="note">Aucun joueur dans votre banque.</p>'}</div>
      <div class="lbl">Les jours</div>
      ${f.jours.map((j, i) => `<div class="cm-round"><b>Jour ${i + 1}</b>${f.jours.length > 1 ? `<button class="linkbtn" type="button" data-voy-jx="${i}">Retirer</button>` : ''}
        <div class="row"><label style="flex:1">Date<input type="date" data-voy-d="${i}" value="${esc(j.date)}"></label><label style="flex:2">Terrain<select data-voy-c="${i}">${S.courses.map(c => `<option value="${esc(c.id)}" ${c.id === j.courseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div></div>`).join('')}
      <button class="btn ghost small" type="button" data-voy="jour">+ Ajouter un jour</button>
      <div class="row"><button class="btn" type="button" data-voy="enregistrer">Enregistrer le voyage</button><button class="btn ghost small" type="button" data-voy="annuler">Annuler</button></div>
      ${f.id && canOrganize() ? `<div class="row"><button class="btn ghost small danger-txt" type="button" data-voy="effacer">${S.confirmEffVoy ? 'Effacer pour de vrai ?' : 'Effacer ce voyage'}</button></div>` : ''}</section>`;
  }
  function lireVoyage() {
    const f = S.voyageEdit; if (!f) return;
    const n = $('#voyNom'); if (n) f.nom = n.value;
    document.querySelectorAll('[data-voy-j]').forEach(c => { const nom = c.dataset.voyJ, dedans = f.joueurs.some(x => L.norm(x) === L.norm(nom));
      if (c.checked && !dedans) f.joueurs.push(nom); if (!c.checked && dedans) f.joueurs = f.joueurs.filter(x => L.norm(x) !== L.norm(nom)); });
    document.querySelectorAll('[data-voy-d]').forEach(i => { f.jours[+i.dataset.voyD].date = i.value; });
    document.querySelectorAll('[data-voy-c]').forEach(s => { f.jours[+s.dataset.voyC].courseId = s.value; });
  }
  async function enregistrerVoyage() {
    lireVoyage(); const f = S.voyageEdit;
    if (!f.nom.trim()) return toast('Donne un nom au voyage.');
    if (f.joueurs.length < 2) return toast('Choisis au moins deux joueurs.');
    const jours = f.jours.filter(j => j.date && j.courseId).sort((a, b) => a.date.localeCompare(b.date));
    if (!jours.length) return toast('Ajoute au moins un jour, avec sa date et son terrain.');
    const v = { ...f, nom: f.nom.trim(), jours, id: f.id || 'v' + Date.now().toString(36), createdAt: f.createdAt || Date.now(), par: f.par || ls.get('pelland.me', '') || '' };
    const liste = (S.voyages || []).filter(x => x.id !== v.id).concat([v]);
    try { await Store.saveVoyages(liste); S.voyages = liste; S.voyageEdit = null; render(); toast('Voyage enregistré.'); }
    catch (e) { toast('Enregistrement impossible : ' + e.message); }
  }
  // Préparer un jour : Nouvelle partie avec les joueurs du voyage en foursomes (proposés par Samuel), le terrain du jour
  function preparerJour(v, j) {
    const jour = v.jours[j]; if (!jour) return;
    const d = newDraft(); d.src = 'libre'; d.courseId = jour.courseId;
    d.voyage = { id: v.id, nom: v.nom, jour: j, date: jour.date };
    const pl = v.joueurs.map(name => ({ name, index: '', tee: 'II', custom: !(S.players || []).some(p => L.norm(p.name) === L.norm(name)) }));
    d.groupes = [{ players: pl, responsable: 0 }]; d.gi = 0; d.players = pl;
    regrouper(d, 4, foursomesProposes(pl.length));
    go('setup', { draft: d });
  }

  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'voyages') return;
    const b = e.target.closest('[data-voy]'); if (b) {
      const a = b.dataset.voy, v = (S.voyages || []).find(x => x.id === b.dataset.voyId);
      if (a === 'nouveau') { S.voyageEdit = nouveauVoyage(); S.confirmEffVoy = false; render(); }
      else if (a === 'modifier' && v) { S.voyageEdit = JSON.parse(JSON.stringify(v)); S.confirmEffVoy = false; render(); }
      else if (a === 'annuler') { S.voyageEdit = null; render(); }
      else if (a === 'jour') { lireVoyage(); const f = S.voyageEdit, der = f.jours[f.jours.length - 1] || {}; const nd = der.date ? new Date(new Date(der.date + 'T12:00').getTime() + 864e5).toISOString().slice(0, 10) : '';
        f.jours.push({ date: nd, courseId: der.courseId || (S.courses[0] || {}).id || '' }); render(); }
      else if (a === 'enregistrer') enregistrerVoyage();
      else if (a === 'effacer') { if (!canOrganize()) return toast('Seul l’organisateur peut effacer un voyage.'); if (!S.confirmEffVoy) { S.confirmEffVoy = true; render(); return; }
        const id = S.voyageEdit.id, liste = (S.voyages || []).filter(x => x.id !== id);
        Store.saveVoyages(liste).then(() => { S.voyages = liste; S.voyageEdit = null; S.confirmEffVoy = false; render(); toast('Voyage effacé. Les cartes de pointage restent dans les résultats.'); }).catch(x => toast('Impossible : ' + x.message)); }
      else if (a === 'preparer' && v) preparerJour(v, +b.dataset.voyJour);
      return;
    }
    const jx = e.target.closest('[data-voy-jx]'); if (jx) { lireVoyage(); S.voyageEdit.jours.splice(+jx.dataset.voyJx, 1); render(); }
  });
  document.addEventListener('change', e => { if (S.view === 'voyages' && e.target && e.target.matches && e.target.matches('[data-voy-j]')) { lireVoyage(); render(); } });
  // ==== src/golf/profil.js ====
  // =====================================================================
  // Profil du joueur (demande de Francois, 4 décembre 2026) : nom, photo, index, tertre par défaut,
  // (l'argent des parties est passé sous Résultats > Argent le 4 décembre 2026 : vArgent, plus bas).
  // Rangé dans la fiche du joueur chez chacun de ses organisateurs (table joueurs, champ data :
  // name, photo, index, tertreDefaut, regles, anciensNoms). Pas de nouvelle table.
  // =====================================================================

  // Ce que chaque joueur gagne (+) ou paie (−) dans une partie : le jeu et les extras
  function gainsPartie(g) {
    const n = (g.players || []).length, t = Array(n).fill(0);
    if (!n || (g.custom && g.custom.id === 'sansjeu')) return t;
    try {
      if (isAlt(g)) neufGains(g).forEach((v, i) => { t[i] += +v || 0; });
      else { const m = leaderMoney(g); if (!m.tie && m.tot) g.players.forEach((p, i) => { const e = teamOf(g, i); if (e >= 0) t[i] += e === m.k ? m.tot : -m.tot; }); }
      if (g.extras) L.extrasGains(g).forEach((x, i) => { t[i] += +x.total || 0; });
    } catch (e) { }
    return t;
  }
  // Qui doit à qui dans une partie : chaque perdant paie les gagnants, au prorata de leurs gains
  function dettesPartie(g) {
    const t = gainsPartie(g), pos = t.reduce((a, v) => a + Math.max(0, v), 0), out = [];
    if (!pos) return out;
    t.forEach((v, i) => { if (v < 0) t.forEach((w, j) => { if (w > 0) out.push({ de: g.players[i].name, a: g.players[j].name, m: -v * w / pos }); }); });
    return out;
  }
  // Mes soldes avec chaque joueur (+ : il me doit ; − : je lui dois), depuis le dernier « Réglé » avec lui
  // (et la cagnotte du trou d'un coup : chacun des autres joueurs de la liste doit le montant au gagnant, listes.js)
  function soldesProfil(games, noms, regles, listes) {
    const moi = noms.filter(Boolean).map(L.norm), b = {};
    const ajoute = (x, quand) => {
      const d = moi.includes(L.norm(x.de)), a = moi.includes(L.norm(x.a)); if (d === a) return;
      const autre = d ? x.a : x.de, k = L.norm(autre); if ((regles[k] || 0) >= quand) return;
      b[k] = b[k] || { k, nom: autre, m: 0 }; b[k].m += a ? x.m : -x.m;
    };
    (games || []).filter(g => g.status === 'terminée').forEach(g => {
      const quand = g.finishedAt || g.updatedAt || g.createdAt || 0;
      dettesPartie(g).forEach(x => ajoute(x, quand));
    });
    dettesListes(listes).forEach(x => ajoute(x, x.quand));
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).filter(x => Math.abs(x.m) >= 0.01).sort((x, y) => y.m - x.m);
  }

  async function chargerProfil() {
    const P = { recs: [], jeux: [] };
    try {
      if (Store.mode === 'cloud') P.recs = await Store.myPlayers();
      else { const me = L.norm(ls.get('pelland.me', '') || ''); P.recs = me ? (await Store.listPlayers(true, true)).filter(p => L.norm(p.name) === me) : []; }
    } catch (e) { }
    try { P.jeux = await Store.listGames(); } catch (e) { }
    try { P.listes = await chargerListes(P.jeux); } catch (e) { P.listes = []; }
    S.profil = P; S.profilForm = null; if (['profil', 'argent', 'compte', 'listes'].includes(S.view)) render();   // « listes » : Qui doit quoi au bas de Pari (sinon « Chargement… » restait)
  }
  const premier = (recs, k) => (recs.map(x => x[k]).find(v => v != null && String(v).trim() !== '') || '');
  const reglesProfil = recs => { const r = {}; recs.forEach(x => Object.entries(x.regles || {}).forEach(([k, t]) => { r[k] = Math.max(r[k] || 0, t); })); return r; };
  const tertresConnus = () => [...new Set((S.courses || []).flatMap(c => (c.tees || []).map(t => t.name)).filter(Boolean))];

  // Testeur bêta (demande de Francois, 4 décembre 2026) : un code reçu de Francois, entré une fois, puis le mode
  // qu'il veut essayer (gratuit, payant, organisateur), changeable en tout temps. Les codes sont dans la console de L'Établi.
  // Mode bêta : chaque carte dit ce que donne le forfait, avec les mots du bloc « Joueurs actifs et forfaits » (SPORT.offre),
  // sans prix (Francois, 7 décembre 2026). Première phrase seulement.
  const quoiForfait = (nom) => (((SPORT.offre || {}).lignes || []).find(l => l.nom === nom) || {}).quoi || '';
  const MODES_BETA = [['gratuit', NF('gratuit')], ['payant', NF('participant')], ['organisateur', NF('organisateur')]]
    .map(([k, t]) => [k, t, (quoiForfait(t).match(/^.*?\.(?=\s|$)/) || [quoiForfait(t)])[0]]);
  function carteTesteur() {
    if (Store.mode !== 'cloud' || !window.HoldingAI || !HoldingAI.testeur) return '';
    const t = Store.testeur;
    if (!t || !t.testeur) return `<section class="card pf-beta"><h2>Testeur bêta</h2>
        ${S.pfCodeOuvert ? `<div class="row pf-code"><input id="pfCode" type="text" autocapitalize="characters" autocomplete="off" placeholder="ex. BETA-7K2Q" aria-label="Code de testeur"><button class="btn small" type="button" data-pf-code>Activer</button></div>
          <p class="note">Le code reçu de l’équipe du Fanion. Il s’entre une seule fois.</p>` : '<button class="linkbtn" type="button" data-pf-codeouvrir>J’ai un code de testeur</button>'}</section>`;
    const m = t.mode() || 'organisateur';
    return `<section class="card pf-beta"><h2>Mode bêta</h2><p class="note">Vous êtes testeur : essayez l’app comme chaque type de compte. Changez quand vous voulez.</p>
      <div class="seg fs-mode">${MODES_BETA.map(([k, tt, st]) => `<button type="button" data-pf-mode="${k}" aria-pressed="${m === k}"><b>${tt}</b><small>${st}</small></button>`).join('')}</div>
      ${m === 'payant' ? '<p class="note">Le compte payant est en préparation : pour l’instant, il donne la même chose que le gratuit.</p>' : ''}
      ${m === 'organisateur' && ownerId() && meId() !== ownerId() ? '<p class="note">Pour organiser, il vous faut votre propre groupe.</p><button class="btn small" type="button" data-pf-groupe>Créer mon groupe</button>' : ''}</section>`;
  }
  async function activerCode() {
    const c = ($('#pfCode') || {}).value || ''; if (!c.trim()) return toast('Entrez votre code.');
    try { Store.testeur = await HoldingAI.activerTesteur(c); S.pfCodeOuvert = false; toast('Bienvenue parmi les testeurs !'); render(); }
    catch (e) { toast(e.message || 'Ce code ne fonctionne pas.'); }
  }
  async function choisirModeBeta(m) {
    try { Store.testeur = await HoldingAI.modeTesteur(null, m); toast({ gratuit: 'Mode gratuit.', payant: 'Mode payant.', organisateur: 'Mode organisateur.' }[m]); render(); }
    catch (e) { toast(e.message || 'Impossible de changer de mode.'); }
  }
  function vProfil() {
    $('#barTitle').textContent = 'Profil';
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil;
    if (!P.recs.length) return `<section class="card"><h2>Pas encore de profil</h2><p class="note">Votre profil apparaît quand un organisateur vous a ajouté à ses joueurs et que vous êtes connecté à votre compte avec ce cellulaire.</p></section>`;
    const f = S.profilForm || (S.profilForm = { nom: P.recs[0].name || '', photo: premier(P.recs, 'photo'), index: String(premier(P.recs, 'index')).replace('.', ','), tertre: premier(P.recs, 'tertreDefaut'), terrain: premier(P.recs, 'terrainPrincipal'), golfCanada: premier(P.recs, 'golfCanada') });
    // Les tertres du terrain principal (sinon de tous les terrains connus)
    const tp = (S.courses || []).find(c => c.name === f.terrain), tees = tp && (tp.tees || []).length ? tp.tees.map(t => t.name) : tertresConnus(); if (f.tertre && !tees.includes(f.tertre)) tees.unshift(f.tertre);
    const noms = [f.nom, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
    // Réglages > Profil = le profil de golfeur seulement (Francois, 7 décembre 2026) : le nom et la photo viennent du compte,
    // la carte de membre est remplacée par le numéro de membre Golf Canada.
    return `<section class="card pf-form"><h2>Mon profil de golfeur</h2>
        <div class="pf-ligne"><label>Index<input id="pfIndex" type="text" inputmode="decimal" placeholder="ex. 12,4" value="${esc(f.index)}"></label>
        <label>N° Golf Canada<input id="pfGolfCanada" type="text" inputmode="numeric" autocomplete="off" placeholder="Numéro de membre" aria-label="Numéro de membre Golf Canada" value="${esc(f.golfCanada)}"></label></div>
        <div class="pf-ligne"><label>Terrain principal<select id="pfTerrain"><option value="">— Aucun —</option>${(S.courses || []).map(c => `<option value="${esc(c.name)}" ${f.terrain === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label>Tertre<select id="pfTertre"><option value="">— Aucun —</option>${tees.map(t => `<option value="${esc(t)}" ${f.tertre === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
        <p class="note">Vos organisateurs voient ces infos. Votre tertre par défaut sert quand vous n’en choisissez pas en répondant Oui.${P.recs.length > 1 ? ` Le profil est le même chez vos ${P.recs.length} organisateurs.` : ''}</p>
        <button class="btn" type="button" data-pf-enreg>Enregistrer</button>
      </section>`;
  }
  // Mon forfait, Factures et paiements et le mode bêta sont passés dans Réglages (6 décembre 2026, etabli-reglages) :
  // le forfait réel vient du compte commun (forfait_actif). Les prix (6 décembre 2026 : gratuit, participant 5 $ / mois,
  // organisateur 10 $ / mois + 1 $ par joueur actif) sont dans SPORT.offre et s'affichent sous « Joueurs actifs et forfaits ».
  // Carte de membre du club (demande de Francois, 4 décembre 2026) : une photo de la carte, rangée dans la fiche
  // du joueur comme la photo (champ data.carteMembre), enregistrée tout de suite chez chacun de ses organisateurs.
  function carteMembreHtml(c) {
    const choisir = t => `<label class="btn${c ? ' ghost' : ''} pf-carte-btn">${t}<input type="file" id="pfCarte" accept="image/*" hidden></label>`;
    return `<section class="card pf-carte"><h2>Carte de membre</h2>
      ${c ? `<img class="pf-carte-img" src="${esc(c)}" alt="Ma carte de membre">
        <div class="pf-carte-actions">${choisir('Remplacer')}<button class="btn ghost" type="button" data-pf-cartex>${S.pfCarteX ? 'Confirmer ?' : 'Enlever'}</button></div>`
      : `<p class="note">Ajoutez une photo de votre carte de membre : prenez-la avec le téléphone ou choisissez une image.</p>${choisir('Téléverser ma carte')}`}
    </section>`;
  }

  function lireProfil() {
    const f = S.profilForm; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#pfGolfCanada') != null) f.golfCanada = v('#pfGolfCanada'); if (v('#pfIndex') != null) f.index = v('#pfIndex'); if (v('#pfTertre') != null) f.tertre = v('#pfTertre'); if (v('#pfTerrain') != null) f.terrain = v('#pfTerrain');
  }
  // Photo : un carré de 200 px, en JPEG (une quinzaine de Ko)
  function photoProfil(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const c = document.createElement('canvas'), n = 200, s = Math.min(img.width, img.height); c.width = c.height = n;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  // Carte de membre : au plus 1000 px de côté, en JPEG (une centaine de Ko)
  function imageCarte(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  async function enregistrerCarte(c) {
    const P = S.profil; if (!P) return;
    try { for (const r of P.recs) { await Store.majJoueur(r.id, { carteMembre: c }); r.carteMembre = c; } toast(c ? 'Carte de membre enregistrée.' : 'Carte de membre enlevée.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  async function enregistrerProfil() {
    lireProfil(); const f = S.profilForm, P = S.profil; if (!f || !P) return;
    const gc = String(f.golfCanada || '').trim();
    if (gc && !/^[0-9 -]{4,15}$/.test(gc)) return toast('Le numéro de membre Golf Canada ne contient que des chiffres.');
    const idx = String(f.index || '').trim().replace(',', '.');
    if (idx && (isNaN(+idx) || +idx < -10 || +idx > 54)) return toast('L’index doit être entre -10 et 54.');
    const patch = { index: idx, tertreDefaut: f.tertre || '', terrainPrincipal: f.terrain || '', photo: f.photo || '', golfCanada: gc.replace(/[ -]/g, '') };
    try {
      for (const r of P.recs) {
        const p2 = { ...patch };   // le nom vient du compte : on n'y touche plus ici
        await Store.majJoueur(r.id, p2); Object.assign(r, p2);
      }
      S.myPlayers = null; try { S.players = await Store.listPlayers(); } catch (e) { }
      toast('Profil enregistré.'); render();
    } catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  // ---------- Résultats > Argent (demande de Francois, 4 décembre 2026) ----------
  // L'argent des parties quitte le Profil. D'abord les joueurs en ordre de gain (toutes les parties terminées où il y
  // avait de l'argent en jeu), ensuite mes comptes : qui me doit, à qui je dois, avec « Réglé ».
  function gainsJoueurs(games) {
    const b = {};
    (games || []).filter(g => g.status === 'terminée').forEach(g => {
      const t = gainsPartie(g); if (!t.some(v => Math.abs(v) >= 0.01)) return;
      (g.players || []).forEach((p, i) => { const k = L.norm(p.name || ''); if (!k) return; b[k] = b[k] || { nom: p.name, m: 0, n: 0 }; b[k].m += t[i] || 0; b[k].n++; });
    });
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).sort((x, y) => y.m - x.m || x.nom.localeCompare(y.nom, 'fr'));
  }
  function vArgent() {
    $('#barTitle').textContent = 'Qui doit quoi';
    // Argent est dans Enjeux (Francois, 6 décembre 2026) : les mêmes choix que la page Enjeux
    const haut = mrTete('Qui doit quoi', 'Les gains de chacun et qui doit quoi à qui.', '<button class="btn ghost mr-creer" type="button" data-ar-li="encours">‹ Pari</button>');   // design « Mes rondes »
    return haut + argentSections();
  }
  // L'ancien Argent, affiché aussi au bas de la page Paris (Francois, 7 décembre 2026) : les gains de chacun et mes comptes
  function argentSections() {
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil, gj = gainsJoueurs(P.jeux);
    const signe = m => (m > 0 ? '+' : m < 0 ? '−' : '') + fmt$(Math.abs(m));
    const classement = `<section class="card ar-gains"><h2>Les gains</h2>
      ${gj.length ? `<ol class="ar-liste">${gj.map((x, i) => `<li><span class="ar-rang">${i + 1}</span><span class="ar-nom">${esc(x.nom)}<small>${x.n} partie${x.n > 1 ? 's' : ''}</small></span><b class="${x.m > 0 ? 'plus' : x.m < 0 ? 'moins' : ''}">${signe(x.m)}</b></li>`).join('')}</ol>
        <p class="note">Le total de chaque joueur, pour toutes les parties terminées où il y avait de l’argent en jeu (le jeu et les extras).</p>`
      : '<p class="note">Aucune partie terminée avec de l’argent en jeu pour l’instant.</p>'}</section>`;
    let comptes = '';
    if (P.recs.length) {
      const noms = [P.recs[0].name, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
      const so = soldesProfil(P.jeux, noms, reglesProfil(P.recs), P.listes), doivent = so.filter(x => x.m > 0), dois = so.filter(x => x.m < 0);
      const ligne = x => `<li class="pf-solde"><span>${esc(x.nom)}</span><b class="${x.m > 0 ? 'plus' : 'moins'}">${fmt$(Math.abs(x.m))}</b><button class="btn ghost small" type="button" data-pf-regle="${esc(x.k)}">${S.pfConfirme === x.k ? 'Confirmer ?' : 'Réglé'}</button></li>`;
      comptes = `<section class="card pf-argent"><h2>Mes comptes</h2>
        ${so.length ? `${doivent.length ? `<div class="lbl">Ils vous doivent</div><ul class="pf-soldes">${doivent.map(ligne).join('')}</ul>` : ''}
          ${dois.length ? `<div class="lbl">Vous leur devez</div><ul class="pf-soldes">${dois.map(ligne).join('')}</ul>` : ''}
          ${(P.listes || []).filter(x => x.gagnant && joueursPari(x).some(n => noms.some(m => L.norm(m) === L.norm(n)))).map(x => `<p class="note">⛳ Comprend la cagnotte « ${esc(x.nom)} » : ${esc(x.gagnant.nom)} a réussi un trou d’un coup ; chacun des autres lui doit ${fmt$(+x.montant || 0)}.</p>`).join('')}
          <p class="note">Qui vous doit et à qui vous devez, selon les parties terminées : chaque perdant paie les gagnants, au prorata. « Réglé » remet le compte à zéro avec ce joueur.</p>`
        : '<p class="note">Personne ne vous doit rien et vous ne devez rien à personne.</p>'}</section>`;
    }
    return classement + comptes;
  }
  async function reglerProfil(k) {
    const P = S.profil; if (!P) return;
    if (S.pfConfirme !== k) { S.pfConfirme = k; render(); return; }
    S.pfConfirme = null; const regles = { ...reglesProfil(P.recs), [k]: Date.now() };
    try { for (const r of P.recs) { await Store.majJoueur(r.id, { regles }); r.regles = regles; } toast('C’est réglé.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  document.addEventListener('click', e => {
    if (['argent', 'listes'].includes(S.view) && e.target.closest) {
      const r = e.target.closest('[data-pf-regle]'); if (r) { reglerProfil(r.dataset.pfRegle); return; }
      const li = e.target.closest('[data-ar-li]'); if (li && li.dataset.arLi !== 'argent') { go('listes', { liTab: li.dataset.arLi }); return; }
      if (S.view === 'argent') return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target.closest) return;
    if (e.target.closest('[data-pf-codeouvrir]')) { lireProfil(); S.pfCodeOuvert = true; render(); setTimeout(() => { const i = $('#pfCode'); if (i) i.focus(); }, 50); return; }
    if (e.target.closest('[data-pf-code]')) { lireProfil(); activerCode(); return; }
    const pm = e.target.closest('[data-pf-mode]'); if (pm) { lireProfil(); choisirModeBeta(pm.dataset.pfMode); return; }
    if (e.target.closest('[data-pf-groupe]')) { newGroupSheet(); return; }
    if (e.target.closest('[data-pf-enreg]')) { enregistrerProfil(); return; }
    if (e.target.closest('[data-pf-cartex]')) { lireProfil(); if (!S.pfCarteX) { S.pfCarteX = true; render(); return; } S.pfCarteX = false; enregistrerCarte(''); return; }
    if (e.target.closest('[data-pf-photox]')) { lireProfil(); S.profilForm.photo = ''; render(); return; }
    const r = e.target.closest('[data-pf-regle]'); if (r) { lireProfil(); reglerProfil(r.dataset.pfRegle); }
  });
  document.addEventListener('change', async e => {
    // Un autre terrain principal : la liste des tertres suit
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfTerrain') { lireProfil(); render(); return; }
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfCarte') {
      const fc = e.target.files && e.target.files[0]; if (!fc) return;
      lireProfil(); const c = await imageCarte(fc); if (!c) return toast('Cette image ne s’ouvre pas.');
      S.pfCarteX = false; enregistrerCarte(c); return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target || e.target.id !== 'pfPhoto') return;
    const fi = e.target.files && e.target.files[0]; if (!fi) return;
    lireProfil(); const ph = await photoProfil(fi); if (!ph) return toast('Cette image ne s’ouvre pas.');
    S.profilForm.photo = ph; render();
  });
  // ==== src/golf/listes.js ====
  // =====================================================================
  // Enjeux (anciennement Organiser > Listes ; nouveau nom et quatre sortes : décisions de Francois, 6 décembre 2026).
  // Un enjeu : chaque joueur s'engage pour un montant ; le gagnant prend la cagnotte : chacun des autres lui doit le montant
  // (dans « Mes comptes »). Quatre sortes (data.sorte) : 'saison', 'trou' (trou d'un coup, la sorte d'origine : une ancienne
  // liste sans sorte en est une), 'competition' (data.competition : { id, nom }), 'partie' (data.partie : { id, nom }).
  // Seul le trou d'un coup est trouvé tout seul dans les cartes ; les autres gagnants sont déclarés par l'organisateur.
  // Onglets En cours / Terminés : un enjeu est terminé quand son gagnant est déclaré (ou trouvé).
  // ---------------------------------------------------------------------
  // À l'origine (4 décembre 2026) : la cagnotte du trou d'un coup.
  // Au début de l'année, chaque joueur de la liste s'engage pour un montant (50 $). Le premier de la liste qui réussit
  // un trou d'un coup gagne : chacun des autres lui doit le montant, et ça s'ajoute à « Mes comptes » (Interac, puis Réglé).
  // On paie seulement s'il y a un trou d'un coup : sans trou d'un coup dans l'année, personne ne doit rien.
  // Rangée dans la table offres (type: 'liste') : les joueurs du groupe la lisent comme une invitation ; offreVisible
  // (organiser.js) la garde hors des listes d'invitations.
  // Le trou d'un coup est trouvé dans les cartes de pointage (un 1 sur un trou) ou déclaré par l'organisateur.
  // =====================================================================
  const anneeCourante = () => new Date().getFullYear();
  const SORTES_ENJEU = {
    saison: { nom: 'La saison', etiquette: 'Saison', regle: 'Chaque joueur met le montant. Le gagnant de la saison (ex. meilleur net) prend la cagnotte à la fin de l’année.', attente: 'Se règle à la fin de la saison.', declarer: 'Déclarer le gagnant de la saison' },
    trou: { nom: 'Trou d’un coup', etiquette: 'Trou d’un coup', regle: 'Chaque joueur s’engage pour le montant ; le premier qui réussit un trou d’un coup dans l’année gagne : chacun des autres lui doit le montant. Sans trou d’un coup, personne ne doit rien.', attente: 'Personne encore. Le premier trou d’un coup inscrit sur une carte de pointage est trouvé tout seul.', declarer: 'Déclarer un trou d’un coup' },
    competition: { nom: 'Une compétition', etiquette: 'Compétition', regle: 'Chaque joueur met le montant. Le gagnant de la compétition choisie prend la cagnotte quand elle se termine.', attente: 'Se règle à la fin de la compétition.', declarer: 'Déclarer le gagnant' },
    partie: { nom: 'Une partie', etiquette: 'Partie', regle: 'Chaque joueur met le montant. Le gagnant de la partie choisie prend la cagnotte.', attente: 'Se règle à la fin de la partie.', declarer: 'Déclarer le gagnant' },
  };
  const sorteDe = x => SORTES_ENJEU[x.sorte] ? x.sorte : 'trou';
  // Ce que vise l'enjeu, en petites capitales au-dessus du nom
  const porteeEnjeu = x => { const k = sorteDe(x);
    return k === 'competition' ? `Compétition · ${(x.competition || {}).nom || ''}` : k === 'partie' ? `Partie · ${(x.partie || {}).nom || ''}` : `${SORTES_ENJEU[k].etiquette} · ${x.annee || ''}`; };
  // Les parties qu'un enjeu peut viser : celles qui ne sont pas terminées
  const libellePartie = g => `${new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })} · ${court((g.course || {}).name || '')}`;
  async function listerListes() {
    if (Store.mode === 'cloud') {
      try {
        let q = Store.sb.from('offres').select('id, group_id, data').eq('data->>type', 'liste'); if (!SG()) q = q.eq('group_id', Store.gid);
        const r = await q; if (r.error) throw r.error;
        return (r.data || []).map(x => ({ ...(x.data || {}), id: x.id, groupId: x.group_id }));
      } catch (e) { return []; }
    }
    return Object.values(ls.get('pelland.offres', {})).filter(o => o.type === 'liste');
  }
  // Le premier trou d'un coup d'un joueur de la liste, dans les parties de l'année
  function trouDunCoup(liste, games) {
    const debut = new Date(liste.annee, 0, 1).getTime(), fin = new Date(liste.annee + 1, 0, 1).getTime(), noms = joueursPari(liste).map(L.norm);
    let best = null;
    (games || []).forEach(g => {
      const t = g.createdAt || 0; if (t < debut || t >= fin) return;
      let h0, h1; try { [h0, h1] = L.holeRange(g); } catch (e) { return; }
      (g.players || []).forEach((p, i) => {
        if (!noms.includes(L.norm(p.name || ''))) return;
        for (let h = h0; h <= h1; h++) if (L.getScore(g, h, i) === 1 && (!best || t < best.quand))
          best = { nom: p.name, quand: t, ou: `${court((g.course || {}).name)}, trou ${h}`, partie: g.id };
      });
    });
    return best;
  }
  // Un pari est une invitation (Francois, 8 décembre 2026) : chaque joueur reçoit l'invitation et accepte (ou refuse) ;
  // seuls ceux qui ont accepté sont dans la cagnotte. Les paris d'avant (sans « invitation ») : tout le monde est dedans.
  const repPari = (x, n) => Object.keys(x).filter(k => k.startsWith('acc_')).map(k => x[k]).find(r => r && L.norm(r.name || '') === L.norm(n));
  const etatPari = (x, n) => { if (!x.invitation) return 'oui'; const r = repPari(x, n); return !r ? 'attente' : r.oui ? 'oui' : 'non'; };
  const joueursPari = x => (x.joueurs || []).filter(n => etatPari(x, n) === 'oui');
  const cagnotte = x => joueursPari(x).length * (+x.montant || 0);
  // Charge les listes ; un trou d'un coup trouvé dans les cartes est gardé tout de suite dans la liste (le premier trouvé reste)
  async function chargerListes(games) {
    const [l, g] = await Promise.all([listerListes(), games ? Promise.resolve(games) : Store.listGames().catch(() => [])]);
    for (const x of l) {
      if (x.gagnant || sorteDe(x) !== 'trou') continue;
      const t = trouDunCoup(x, g); if (!t) continue;
      x.gagnant = t;
      try {
        await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: t }, true);
        Push.notify({ title: `Trou d’un coup de ${t.nom} !`, body: `${t.ou}. ${t.nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
          playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
      } catch (e) { }
    }
    return l.sort((a, b) => (b.annee - a.annee) || ((b.createdAt || 0) - (a.createdAt || 0)));
  }
  // Les dettes des cagnottes gagnées : chacun des autres joueurs de la liste doit le montant au gagnant
  function dettesListes(listes) {
    const out = [];
    (listes || []).filter(x => x.gagnant).forEach(x => joueursPari(x).filter(n => L.norm(n) !== L.norm(x.gagnant.nom))
      .forEach(n => out.push({ de: n, a: x.gagnant.nom, m: +x.montant || 0, quand: x.gagnant.quand || 0 })));
    return out;
  }

  // ---------- L'écran Enjeux (organisateur : créer, déclarer ; participant : ceux dont il fait partie) ----------
  function vListes() {
    const org = canOrganize();
    // Comme la maquette : sur ordinateur, la barre du haut dit l'onglet ouvert (au téléphone, les onglets sont dans la page)
    $('#barTitle').textContent = matchMedia('(min-width: 1100px)').matches ? 'Pari · ' + ((S.liTab || 'encours') === 'termines' ? 'Terminés' : 'En cours') : 'Pari';
    if (S.listes == null) { if (!S.listesCharge) { S.listesCharge = true; chargerListes().then(l => { S.listes = l; S.listesCharge = false; if (S.view === 'listes') render(); }); } return '<p class="note">Chargement…</p>'; }
    const f = S.listeDraft, tab = S.liTab || 'encours';
    // L'organisateur voit ceux de son coin ; un participant, ceux dont il fait partie
    const vus = S.listes.filter(x => org ? (!x.groupId || x.groupId === Store.gid) : (x.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(x.groupId))));
    const n = k => vus.filter(x => k === 'termines' ? !!x.gagnant : !x.gagnant).length;
    const form = !f || !org ? '' : formEnjeu(f);
    // Comme la ronde (Francois, 8 décembre 2026) : un pari s'ouvre sur sa propre page
    if (!form && S.liSel) { const x = vus.find(y => y.id === S.liSel); if (x) return pariHtml(x, org); S.liSel = null; }
    const carte = x => {
      const conf = S.liConfirme === x.id, k = sorteDe(x), so = SORTES_ENJEU[k];
      const gagne = x.gagnant ? (k === 'trou'
        ? `⛳ <b>${esc(x.gagnant.nom)}</b> a réussi un trou d’un coup${x.gagnant.ou ? ` (${esc(x.gagnant.ou)})` : ''}, ${esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }))}.`
        : `🏆 <b>${esc(x.gagnant.nom)}</b> gagne${x.gagnant.quand ? `, ${esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }))}` : ''}.`) + ` Cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)} (dans « Mes comptes »).` : '';
      return `<section class="card li-carte"><span class="regle-n">${esc(porteeEnjeu(x))}</span><h2>${esc(x.nom)}</h2>
        <p class="li-pot"><b>${fmt$(cagnotte(x))}</b> · ${(x.joueurs || []).length} joueur${(x.joueurs || []).length > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}</p>
        ${x.gagnant ? `<div class="li-gagnant">${gagne}</div>` : `<p class="note">${so.attente}</p>`}
        <p class="note">${esc((x.joueurs || []).join(', '))}</p>
        ${!org ? '' : `<div class="row li-actions">${x.gagnant ? `<button class="btn ghost small" type="button" data-li-annulerg="${esc(x.id)}">${S.liAnnG === x.id ? 'Confirmer ?' : 'Annuler le gagnant'}</button>`
          : `<button class="btn small" type="button" data-li-declarer="${esc(x.id)}">${so.declarer}</button>`}
          <button class="btn ghost small" type="button" data-li-modifier="${esc(x.id)}">Modifier</button>
          <button class="btn ghost small" type="button" data-li-effacer="${esc(x.id)}">${conf ? 'Confirmer ?' : 'Effacer'}</button></div>`}</section>`;
    };
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, ma bande, puis En cours et Terminés en colonnes
    $('#barTitle').textContent = 'Pari';
    const enCours = vus.filter(x => !x.gagnant), finis = vus.filter(x => !!x.gagnant);
    const moi = L.norm(monNomDans() || ls.get('pelland.me', '') || ''), miens = enCours.filter(x => (x.joueurs || []).some(n => L.norm(n) === moi));
    const enJeu = enCours.reduce((t, x) => t + cagnotte(x), 0), gagnes = finis.filter(x => L.norm(x.gagnant.nom || '') === moi).length;
    const carteMr = x => { const k = sorteDe(x), so = SORTES_ENJEU[k], conf = S.liConfirme === x.id, j = joueursPari(x), att = (x.joueurs || []).filter(n => etatPari(x, n) === 'attente'), monEtat = etatPari(x, monNomDans(x.groupId) || '');
      return `<div class="mr-carte mr-enjeu" role="button" tabindex="0" data-li-ouvrir="${esc(x.id)}"><div class="mr-date ${x.gagnant ? 'gris' : 'orange'} mr-tuile-montant"><span class="j">${esc(fmt$(cagnotte(x)).replace(/\s?\$$/, ''))}</span><span class="m">$ en jeu</span></div><span class="mr-corps"><b>${esc(x.nom)}</b><span class="mr-h">${esc(porteeEnjeu(x))} · ${j.length} joueur${j.length > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}${att.length ? ` · ${att.length} sans réponse` : ''}</span>
        <span class="mr-rang"><span class="mr-avs">${mrAvs(j)}</span></span>
        <span class="mr-bas">${x.gagnant ? `<span class="mr-gagnant">${k === 'trou' ? '⛳' : '🏆'} <b>${esc(x.gagnant.nom)}</b>${x.gagnant.quand ? ' · ' + esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })) : ''}</span>` : `<span class="mr-note">${so.attente}</span>`}</span>
        <span class="mr-fin">${!x.gagnant && monEtat === 'attente' ? boutonsPari(x) : '<span class="mr-poursuivre">Voir le pari ›</span>'}</span></span></div>`; };
    return mrTete('Pari', 'La saison, un trou d’un coup, une compétition ou une partie : chacun met le montant, le gagnant prend la cagnotte.' + (org ? '' : ' Seul l’organisateur crée un pari.'),
        `${f ? '' : org ? '<button class="btn mr-creer" type="button" data-li-nouvelle>＋ Créer un pari</button>' : boutonOrg('Créer un pari', 'mr-creer')}`)
      + (form ? form + '' : '')
      + (form ? '' : sectionParis(enCours, enJeu, gagnes)   // les invitations au pari restent dans Pari, avec J’accepte / Non merci (Francois, 8 décembre 2026)
      + mrCols([
        { k: 'encours', titre: 'En cours', couleur: 'var(--orange)', n: enCours.length, html: enCours.map(carteMr).join(''), vide: org ? 'Aucun pari en cours. Touchez « Créer un pari ».' : 'Aucun pari en cours pour vous.' },
        { k: 'termines', titre: 'Terminés', couleur: '#9aa69e', n: finis.length, html: finis.map(carteMr).join(''), vide: 'Un pari passe ici quand son gagnant est déclaré.' },
      ])
      // L'ancien Argent est maintenant dans Paris (Francois, 7 décembre 2026) : les gains de chacun et qui doit quoi à qui
      + `<h2 class="li-argent-titre">Qui doit quoi</h2><div class="li-argent">${argentSections()}</div>`);
  }
  // Mes invitations au pari : la même bande que Ronde et Compétition, une carte par pari en cours dont je fais partie
  function sectionParis(enCours, enJeu, gagnes) {
    const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi', moiDans = x => L.norm(monNomDans(x.groupId) || '');
    const inv = enCours.filter(x => (x.joueurs || []).some(n => L.norm(n) === moiDans(x)))
      .map(x => ({ x, rep: etatPari(x, monNomDans(x.groupId) || '') })).sort((a, b) => (a.rep !== 'attente') - (b.rep !== 'attente'));
    const n = k => inv.filter(y => y.rep === k).length;
    const carte = ({ x, rep }) => { const autres = joueursPari(x).filter(m => L.norm(m) !== moiDans(x)), mise = fmt$(+x.montant || 0);
      const txt = `<div class="mr-inv-txt" role="button" tabindex="0" data-li-ouvrir="${esc(x.id)}"><span class="q">${rep === 'attente' ? 'À répondre · ' : ''}${esc(porteeEnjeu(x))} · ${mise} chacun</span><b>${esc(x.nom)}</b><small>${autres.length ? `${autres.length} ${autres.length > 1 ? 'sont' : 'est'} dans le pari · ${fmt$(cagnotte(x))} en jeu` : 'Personne n’a encore accepté'}</small></div>`;
      if (rep === 'attente') return `<div class="mr-inv urgent">${txt}${boutonsPari(x)}</div>`;
      return `<div class="mr-inv">${txt}<span class="mr-etiq ${rep === 'oui' ? 'oui' : 'non'}">${rep === 'oui' ? 'J’y suis' : 'Je passe'}</span></div>`; };
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>Mes invitations aux paris</small></div>
      <div class="mr-cpts"><span class="mr-cpt ${n('attente') ? 'chaud' : ''}"><b>${n('attente')}</b> à répondre</span><span class="mr-cpt"><b>${n('oui')}</b> j’y suis</span><span class="mr-cpt"><b>${esc(fmt$(enJeu))}</b> en jeu</span><span class="mr-cpt"><b>${gagnes}</b> gagné${gagnes > 1 ? 's' : ''}</span></div></div>
      ${inv.length ? `<div class="mr-moi-grille">${inv.slice(0, 6).map(carte).join('')}</div>` : '<p class="mr-vide">Aucune invitation à un pari. Quand un organisateur vous invite, elle apparaît ici.</p>'}</section>`;
  }
  const boutonsPari = x => `<span class="row pari-rep"><button class="btn small" type="button" data-pari-rep="${esc(x.id)}|1">J’accepte</button><button class="btn ghost small" type="button" data-pari-rep="${esc(x.id)}|0">Non merci</button></span>`;
  // Le joueur accepte ou refuse le pari : sa réponse est rangée dans le pari (acc_<joueur>), comme les réponses aux rondes
  async function repondrePari(x, oui) {
    const me = monNomDans(x.groupId); if (!me) return toast('Connectez-vous d’abord.');
    const key = 'acc_' + presKey(me), r = { name: me, oui, at: Date.now() };
    try { await Store.saveOffre({ id: x.id, groupId: x.groupId, [key]: r }, true); x[key] = r; toast(oui ? 'C’est noté : vous êtes dans le pari.' : 'C’est noté : vous n’êtes pas dans ce pari.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pari-rep]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const [id, oui] = b.dataset.pariRep.split('|'), x = [...(S.listes || []), ...(S.listesAccueil || [])].find(y => y.id === id);
    if (x) { b.disabled = true; repondrePari(x, oui === '1'); }
  }, true);
  // La page d'un pari : même présentation que la page d'une ronde (en-tête, puis les joueurs au style de Mes joueurs, puis les actions)
  // Pari en cours : qui a dit oui, qui a dit non, qui n'a pas répondu (trois listes, avec le compte)
  function reponsesPari(x) {
    const j = x.joueurs || [], par = e => j.filter(n => etatPari(x, n) === e);
    const bloc = (e, titre, pas) => { const l = par(e); return `<div class="pari-rep pari-rep-${e}"><h3>${titre} <span>${l.length}</span></h3>${l.length
      ? `<ul>${l.map(n => `<li><b>${esc(n)}</b>${pas}</li>`).join('')}</ul>` : '<p class="note">Personne.</p>'}</div>`; };
    return `<div class="org-invites pari-reps">${bloc('oui', '✅ Ont dit oui', '<span class="pl-st ok">Oui</span>')}${bloc('non', '❌ Ont dit non', '<span class="pl-st notif-bad">Non</span>')}${bloc('attente', '⏳ Pas encore répondu', '<span class="pl-st wait">En attente</span>')}</div>`;
  }
  function pariHtml(x, org) {
    const k = sorteDe(x), so = SORTES_ENJEU[k], j = x.joueurs || [], conf = S.liConfirme === x.id, g = x.gagnant, gn = g ? L.norm(g.nom || '') : '', nP = joueursPari(x).length, monEtat = etatPari(x, monNomDans(x.groupId) || '');
    const quand = q => esc(new Date(q).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }));
    const pastille = n => etatPari(x, n) === 'attente' ? '<span class="pl-st wait">Invitation envoyée</span>' : etatPari(x, n) === 'non' ? '<span class="pl-st notif-bad">Refusé</span>' : g ? (L.norm(n) === gn ? `<span class="pl-st ok">${k === 'trou' ? '⛳' : '🏆'} Gagnant</span>` : `<span class="pl-st wait">Doit ${fmt$(+x.montant || 0)}</span>`) : `<span class="pl-st none">${fmt$(+x.montant || 0)}</span>`;
    $('#barTitle').textContent = 'Pari ' + (g ? 'terminé' : 'en cours');   // le même mot que le titre de la page : pas de titre en double
    return `<section class="ronde-tete"><div><h2>Pari ${g ? 'terminé' : 'en cours'}</h2>
        <p class="ronde-infos"><span>🎯 ${esc(x.nom)} · ${esc(porteeEnjeu(x))}</span><span>💰 ${fmt$(cagnotte(x))} en jeu</span><span>👥 ${nP} joueur${nP > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}</span><span class="org-prep ${g ? 'fini' : ''}">${g ? 'Terminé' : 'En cours'}</span></p></div></section>
      <section class="card"><h2>Joueurs</h2>
        <p class="note">${g ? `${k === 'trou' ? '⛳' : '🏆'} <b>${esc(g.nom)}</b> ${k === 'trou' ? 'a réussi un trou d’un coup' : 'gagne'}${g.ou ? ` (${esc(g.ou)})` : ''}${g.quand ? ', ' + quand(g.quand) : ''}. Chacun des autres lui doit ${fmt$(+x.montant || 0)} (dans « Mes comptes », plus bas dans Pari).` : so.attente}</p>
        ${!g && monEtat === 'attente' ? `<div class="pari-invit"><p><b>Vous êtes invité à ce pari</b> : ${fmt$(+x.montant || 0)} chacun, le gagnant prend la cagnotte. Acceptez-vous?</p>${boutonsPari(x)}</div>` : ''}
        ${x.invitation ? `<p class="note">Chaque joueur reçoit une invitation et accepte le pari : seuls ceux qui acceptent sont dans la cagnotte.</p>` : ''}
        ${!g && x.invitation ? reponsesPari(x) : `<div class="org-invites"><ul>${j.map(n => `<li><b>${esc(n)}</b>${pastille(n)}</li>`).join('')}</ul></div>`}
        ${!org ? '' : `<div class="row">${g ? `<button class="btn ghost small" type="button" data-li-annulerg="${esc(x.id)}">${S.liAnnG === x.id ? 'Confirmer ?' : 'Annuler le gagnant'}</button>`
          : `<button class="btn small" type="button" data-li-declarer="${esc(x.id)}">${so.declarer}</button>`}<button class="btn ghost small" type="button" data-li-modifier="${esc(x.id)}">Modifier</button><button class="btn ghost small" type="button" data-li-effacer="${esc(x.id)}">${conf ? 'Confirmer ?' : 'Effacer'}</button></div>`}</section>`;
  }
  // Le formulaire « Créer un enjeu » (ou le modifier)
  function formEnjeu(f) {
    const k = SORTES_ENJEU[f.sorte] ? f.sorte : 'trou', so = SORTES_ENJEU[k];
    const comps = (S.compList || []).filter(c => c.name), parties = (S.historyList || []).filter(g => g.status !== 'terminée');
    if (k === 'competition' && S.compList == null && !S.liCompCharge) { S.liCompCharge = true; Store.listComps().then(l => { S.compList = l; S.liCompCharge = false; if (S.view === 'listes') render(); }).catch(() => { S.liCompCharge = false; }); }
    if (k === 'partie' && S.historyList == null && !S.liPartiesCharge) { S.liPartiesCharge = true; Store.listGames().then(l => { S.historyList = l; S.liPartiesCharge = false; if (S.view === 'listes') render(); }).catch(() => { S.liPartiesCharge = false; }); }
    const vise = k === 'competition'
      ? `<label>La compétition<select id="liComp">${comps.length ? comps.map(c => `<option value="${esc(c.id)}" ${(f.competition || {}).id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('') : '<option value="">— Aucune compétition —</option>'}</select></label>`
      : k === 'partie'
        ? `<label>La partie<select id="liPartie">${parties.length ? parties.map(g => `<option value="${esc(g.id)}" ${(f.partie || {}).id === g.id ? 'selected' : ''}>${esc(libellePartie(g))}</option>`).join('') : '<option value="">— Aucune partie en cours —</option>'}</select></label>`
        : `<label>Année<input id="liAnnee" type="text" inputmode="numeric" value="${esc(String(f.annee))}"></label>`;
    // Même allure que « Nouvelle invitation » de la ronde (demande de Francois, 8 décembre 2026)
    const sous = { saison: 'Gagnant de l’année', trou: 'Le premier qui le réussit', competition: 'Le gagnant de la compétition', partie: 'Le gagnant de la partie' };
    const tous = f.joueurs.length === (S.players || []).length;
    return `<section class="card org-form li-form"><h2>${f.id ? 'Modifier le pari' : 'Nouveau pari'}</h2>
      <div class="lbl">On parie sur</div>
      <div class="seg holes-seg li-sortes">${Object.entries(SORTES_ENJEU).map(([c, x]) => `<button type="button" aria-pressed="${k === c}" data-li-sorte="${c}"><b>${x.nom}</b><small>${sous[c] || ''}</small></button>`).join('')}</div>
      <p class="note">${so.regle}</p>
      <label>Nom du pari<input id="liNom" type="text" value="${esc(f.nom)}"></label>
      <div class="org-2">${vise}<label>Montant par joueur ($)<input id="liMontant" type="text" inputmode="decimal" value="${esc(String(f.montant))}"></label></div>
      ${k === 'competition' && !comps.length && S.compList != null ? '<p class="note">Aucune compétition pour l’instant : créez-la d’abord (Compétition › Créer une compétition).</p>' : ''}
      ${k === 'partie' && !parties.length && S.historyList != null ? '<p class="note">Aucune partie en cours : le pari d’une partie se crée une fois la partie commencée.</p>' : ''}
      <div class="lbl">Qui inviter (${f.joueurs.length}) · <button class="linkbtn" type="button" data-li-tous>${tous ? 'Tout décocher' : 'Tout cocher'}</button></div>
      <div class="org-invites li-invites"><ul>${(S.players || []).map(p => { const on = f.joueurs.some(n => L.norm(n) === L.norm(p.name)); return `<li><label class="li-j"><input type="checkbox" data-li-j="${esc(p.name)}" ${on ? 'checked' : ''}> <b>${esc(p.name)}</b></label>${on ? '<span class="pl-st ok">Invité</span>' : ''}</li>`; }).join('') || '<li class="note">Aucun joueur pour l’instant.</li>'}</ul></div>
      <p class="note">Chacun reçoit une invitation et accepte (ou refuse) le pari. Cagnotte si tous acceptent : <b>${fmt$(f.joueurs.length * (+String(f.montant).replace(',', '.') || 0))}</b>.</p>
      <div class="row"><button class="btn sms-btn" type="button" data-li-enreg>${f.id ? 'Enregistrer' : 'Envoyer l’invitation du pari'}</button><button class="btn ghost small" type="button" data-li-annuler>Annuler</button></div></section>`;
  }
  function lireListe() {
    const f = S.listeDraft; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#liNom') != null) f.nom = v('#liNom'); if (v('#liMontant') != null) f.montant = v('#liMontant'); if (v('#liAnnee') != null) f.annee = v('#liAnnee');
    const c = $('#liComp'); if (c && c.value) { const x = (S.compList || []).find(y => y.id === c.value); if (x) f.competition = { id: x.id, nom: x.name }; }
    const pa = $('#liPartie'); if (pa && pa.value) { const g = (S.historyList || []).find(y => y.id === pa.value); if (g) f.partie = { id: g.id, nom: libellePartie(g) }; }
  }
  async function enregistrerListe() {
    lireListe(); const f = S.listeDraft; if (!f) return;
    const k = SORTES_ENJEU[f.sorte] ? f.sorte : 'trou', montant = +String(f.montant).replace(',', '.'), anneeSaisie = parseInt(f.annee, 10) || anneeCourante(), anNom = +((String(f.nom || '').match(/(20\d\d)/) || [])[1] || 0);
    // « Trou d’un coup 2027 » avec l’année laissée à celle de cette année : l’année du nom l’emporte
    const annee = anNom && anNom !== anneeSaisie && anneeSaisie === anneeCourante() ? anNom : anneeSaisie;
    if (!f.nom.trim()) return toast('Écris un nom.'); if (!(montant > 0)) return toast('Le montant doit être plus grand que 0.');
    if ((k === 'trou' || k === 'saison') && !(annee >= 2020 && annee <= 2100)) return toast('L’année n’est pas bonne.');
    if (k === 'competition' && !(f.competition || {}).id) return toast('Choisis la compétition.');
    if (k === 'partie' && !(f.partie || {}).id) return toast('Choisis la partie.');
    if (f.joueurs.length < 2) return toast('Coche au moins 2 joueurs.');
    const x = { id: f.id || 'li' + Date.now().toString(36), groupId: Store.gid, type: 'liste', sorte: k, ...(k === 'trou' ? { defi: 'trou-d-un-coup' } : {}), nom: f.nom.trim(), montant, annee,
      competition: k === 'competition' ? f.competition : null, partie: k === 'partie' ? f.partie : null, joueurs: f.joueurs, by: Store.nom || '', createdAt: f.createdAt || Date.now() };
    // Un nouveau pari est une invitation : celui qui le crée y est d'office (s'il joue), les autres reçoivent l'invitation
    const avant = f.id ? (S.listes || []).find(y => y.id === f.id) : null, me = monNomDans() || '';
    if (!avant) { x.invitation = true; if (me && f.joueurs.some(n => L.norm(n) === L.norm(me))) x['acc_' + presKey(me)] = { name: me, oui: true, at: Date.now() }; }
    const nouveaux = (avant && !avant.invitation) ? [] : f.joueurs.filter(n => L.norm(n) !== L.norm(me) && !(avant && (avant.joueurs || []).some(m => L.norm(m) === L.norm(n))));
    try { await Store.saveOffre(x, true); S.listeDraft = null; S.listes = null; S.liTab = 'encours'; toast(nouveaux.length ? `Pari enregistré : ${nouveaux.length} invitation${nouveaux.length > 1 ? 's' : ''} envoyée${nouveaux.length > 1 ? 's' : ''}.` : 'Pari enregistré.'); render();
      // L'invitation (sur le bêta, Push ne part pas pour vrai : voir textos-push.js)
      if (nouveaux.length) Push.notify({ title: `Invitation : pari « ${x.nom} »`, body: `${fmt$(montant)} chacun, le gagnant prend la cagnotte. Ouvrez Pari pour accepter.`, url: './', tag: 'pari-' + x.id,
        playerIds: (S.players || []).filter(p => nouveaux.some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) }); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  function declarerGagnant(x) {
    if (sorteDe(x) === 'trou') return declarerTrou(x);
    openSheet(`<h3>Déclarer le gagnant</h3><p class="note">${esc(x.nom)} · le gagnant prend la cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)}.</p>
      <label>Qui<select id="ltQui">${joueursPari(x).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
      <div class="row"><button class="btn small" type="button" id="ltGo">Déclarer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#ltGo').onclick = async () => {
        const nom = sh.querySelector('#ltQui').value, g = { nom, quand: Date.now(), declare: true }; closeSheet();
        try { await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: g }, true); x.gagnant = g; S.liTab = 'termines'; toast(`Bravo ${nom} !`);
          Push.notify({ title: `${nom} gagne le pari « ${x.nom} »`, body: `Cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)}.`, url: './', tag: 'enjeu-' + x.id,
            playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
          render(); }
        catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
      };
    });
  }
  function declarerTrou(x) {
    const auj = new Date().toISOString().slice(0, 10);
    openSheet(`<h3>Déclarer un trou d’un coup</h3><p class="note">${esc(x.nom)} · le premier de la liste remporte la cagnotte de ${fmt$(cagnotte(x))}.</p>
      <label>Qui<select id="ltQui">${joueursPari(x).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
      <label>Quand<input id="ltQuand" type="date" value="${auj}"></label>
      <label>Où (terrain et trou)<input id="ltOu" type="text" placeholder="ex. Reserva Conchal, trou 7"></label>
      <div class="row"><button class="btn small" type="button" id="ltGo">Déclarer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#ltGo').onclick = async () => {
        const nom = sh.querySelector('#ltQui').value, q = sh.querySelector('#ltQuand').value, ou = sh.querySelector('#ltOu').value.trim();
        const quand = q ? new Date(q + 'T12:00').getTime() : Date.now();
        if (new Date(quand).getFullYear() !== +x.annee) return toast(`La date doit être en ${x.annee}.`);
        const g = { nom, quand, ou, declare: true }; closeSheet();
        try { await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: g }, true); x.gagnant = g; S.liTab = 'termines'; toast(`Bravo ${nom} !`);
          Push.notify({ title: `Trou d’un coup de ${nom} !`, body: `${ou ? ou + '. ' : ''}${nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
            playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
          render(); }
        catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
      };
    });
  }
  // Sur l'Accueil : mes enjeux (je suis dans la liste ou je l'organise)
  function listesAccueil() {
    if (Store.needLogin || !S.listesAccueil || !S.listesAccueil.length) return '';
    const moi = x => (x.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(x.groupId)));
    const l = S.listesAccueil.filter(x => (moi(x) || monCoin(x)) && (+x.annee >= anneeCourante() - 1));
    if (!l.length) return '';
    return `<section class="mp-bloc"><h2>Mes paris</h2><div class="mp-liste">${l.map(x => `<div class="li-accueil"><b>${esc(x.nom)}</b>
      <span>${x.gagnant ? (sorteDe(x) === 'trou' ? `⛳ ${esc(x.gagnant.nom)} a réussi un trou d’un coup et remporte la cagnotte de ${fmt$(cagnotte(x))}.` : `🏆 ${esc(x.gagnant.nom)} remporte la cagnotte de ${fmt$(cagnotte(x))}.`)
        : etatPari(x, monNomDans(x.groupId) || '') === 'attente' ? `Invitation : ${fmt$(+x.montant || 0)} chacun, le gagnant prend la cagnotte. Acceptez-vous?` : `Cagnotte : ${fmt$(cagnotte(x))} · ${joueursPari(x).length} joueur${joueursPari(x).length > 1 ? 's' : ''}. ${SORTES_ENJEU[sorteDe(x)].attente.replace(/^Personne encore\. /, '')}`}</span>${!x.gagnant && etatPari(x, monNomDans(x.groupId) || '') === 'attente' ? boutonsPari(x) : ''}</div>`).join('')}</div></section>`;
  }

  document.addEventListener('click', e => {
    if (S.view !== 'listes' || !e.target.closest) return;
    const t = s => e.target.closest(s);
    if (t('[data-li-nouvelle]')) { const a = anneeCourante(); S.listeDraft = { sorte: 'trou', nom: `Trou d’un coup ${a}`, montant: 50, annee: a, joueurs: [] }; render(); return; }
    if (t('[data-go-argent]')) { go('argent'); return; }   // le bilan des gains, dans Paris
    const ou = t('[data-li-ouvrir]'); if (ou && !t('button')) { S.liSel = ou.dataset.liOuvrir; S.liConfirme = null; S.liAnnG = null; render(); window.scrollTo(0, 0); return; }
    const tb = t('[data-li-tab]'); if (tb) { S.liTab = tb.dataset.liTab; render(); return; }
    const so = t('[data-li-sorte]'); if (so) { lireListe(); const f = S.listeDraft, k = so.dataset.liSorte, a = parseInt(f.annee, 10) || anneeCourante();
      const ancien = { saison: `Saison ${a}`, trou: `Trou d’un coup ${a}`, competition: '', partie: '' };
      if (!f.nom || Object.values(ancien).includes(f.nom) || /^(Saison|Trou d’un coup) \d{4}$/.test(f.nom)) f.nom = ancien[k] || ''; f.sorte = k; render(); return; }
    if (t('[data-li-annuler]')) { S.listeDraft = null; render(); return; }
    if (t('[data-li-enreg]')) { enregistrerListe(); return; }
    if (t('[data-li-tous]')) { lireListe(); const f = S.listeDraft; f.joueurs = f.joueurs.length === (S.players || []).length ? [] : (S.players || []).map(p => p.name); render(); return; }
    const m = t('[data-li-modifier]'); if (m) { const x = S.listes.find(y => y.id === m.dataset.liModifier); if (x) { S.listeDraft = { id: x.id, sorte: sorteDe(x), competition: x.competition || null, partie: x.partie || null, nom: x.nom, montant: x.montant, annee: x.annee, joueurs: (x.joueurs || []).slice(), createdAt: x.createdAt }; render(); window.scrollTo(0, 0); } return; }
    const d = t('[data-li-declarer]'); if (d) { const x = S.listes.find(y => y.id === d.dataset.liDeclarer); if (x) declarerGagnant(x); return; }
    const ag = t('[data-li-annulerg]'); if (ag) { const id = ag.dataset.liAnnulerg; if (S.liAnnG !== id) { S.liAnnG = id; render(); return; }
      S.liAnnG = null; const x = S.listes.find(y => y.id === id); if (!x) return;
      Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: null }, true).then(() => { x.gagnant = null; toast('Le gagnant est enlevé.'); render(); }).catch(er => toast(er.message)); return; }
    const ef = t('[data-li-effacer]'); if (ef) { const id = ef.dataset.liEffacer; if (S.liConfirme !== id) { S.liConfirme = id; render(); return; }
      S.liConfirme = null; Store.deleteOffre(id).then(() => { S.listes = null; S.liSel = null; toast('Pari effacé.'); render(); }).catch(er => toast(er.message)); }
  });
  document.addEventListener('change', e => {
    if (S.view !== 'listes' || !e.target || !e.target.dataset || e.target.dataset.liJ == null) return;
    lireListe(); const f = S.listeDraft, n = e.target.dataset.liJ;
    f.joueurs = e.target.checked ? [...f.joueurs.filter(x => L.norm(x) !== L.norm(n)), n] : f.joueurs.filter(x => L.norm(x) !== L.norm(n)); render();
  });
  // ==== src/golf/bilan.js ====
  // =====================================================================
  // Le bilan d'une partie (Francois, 10 décembre 2026) : le trou décisif et un fait personnel dans « Le 19e trou »,
  // et, avant le premier trou, Samuel qui explique le jeu et les coups reçus. Rien n'est enregistré : tout se calcule.
  // =====================================================================
  const normGang = n => L.norm(String(n || ''));
  const prenomDe = n => String(n || '').trim().split(/\s+/)[0] || '';
  const mesNoms = gid => [typeof monNomDans === 'function' ? monNomDans(gid) : '', ls.get('pelland.me', '')].filter(Boolean).map(normGang);
  const moiDans = g => { const m = mesNoms(g.groupId); return (g.players || []).findIndex(p => m.includes(normGang(p.name))); };
  const listeFr = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];

  // Les deux (ou plusieurs) camps d'une partie et leurs points, trou par trou. Pas de jeu : le net, moins il y en a mieux c'est.
  function campsPartie(g) {
    const n = (g.players || []).length, f = L.formatOf(g), sansJeu = g.custom && g.custom.id === 'sansjeu', [h0, h1] = L.holeRange(g);
    const solo = g.players.map((_, i) => [i]), trous = [];
    if (sansJeu || n < 2) {
      for (let h = h0; h <= h1; h++) { const v = g.players.map((p, i) => { const s = L.getScore(g, h, i), x = L.holeInfo(g, h, i); return s == null ? null : -(s - L.strokesOnHole(p.strokes, x.si)); }); if (v.every(x => x != null)) trous.push({ h, v }); }
      return { camps: solo, trous };
    }
    if (f === 'pelland' && n === 4) { for (let h = h0; h <= h1; h++) { const t = L.holeTotal(g, h); if (t) trous.push({ h, v: t.slice() }); } return { camps: L.getTeams(g), trous }; }
    const equipes = (['bestball', 'match', 'nassau', 'vegas'].includes(f) || (f === 'perso' && (g.custom || {}).mode === 'equipes')) && (n === 4 || n === 2);
    const camps = equipes ? L.getTeams(g) : solo, r = L.altHoles(g), fin = f === 'match' ? L.matchStatus(g).decidedAt : 0;
    for (let h = h0; h <= h1 && !(fin && h > fin); h++) if (r[h] && r[h].pts) trous.push({ h, v: camps.map(c => r[h].pts[c[0]] || 0) });
    return { camps, trous };
  }
  // Le camp gagnant et son avance après chaque trou (sur le meilleur des autres) ; null s'il n'y a pas de gagnant
  function coursePartie(g) {
    const { camps, trous } = campsPartie(g); if (trous.length < 3 || camps.length < 2) return null;
    const cum = camps.map(() => 0), suite = trous.map(t => { t.v.forEach((x, i) => { cum[i] += x; }); return { h: t.h, cum: cum.slice() }; });
    const max = Math.max(...cum), w = cum.indexOf(max); if (cum.filter(x => x === max).length > 1) return null;
    return { camp: camps[w], suite: suite.map(x => ({ h: x.h, avance: x.cum[w] - Math.max(...x.cum.filter((_, i) => i !== w)) })) };
  }
  // Le trou décisif : celui où le gagnant prend les devants pour de bon ; mené du début à la fin : celui où il creuse le plus l'écart
  function trouDecisif(g) {
    const c = coursePartie(g); if (!c) return null;
    let k = 0; c.suite.forEach((x, i) => { if (x.avance <= 0) k = i + 1; });
    if (k > 0 && k < c.suite.length) return { h: c.suite[k].h, camp: c.camp, quoi: 'devant' };
    let m = 0, gain = 0; c.suite.forEach((x, i) => { const d = x.avance - (i ? c.suite[i - 1].avance : 0); if (d > gain) { gain = d; m = i; } });
    return gain > 0 ? { h: c.suite[m].h, camp: c.camp, quoi: 'ecart' } : null;
  }
  function texteDecisif(g, neutre) {
    let d = null; try { d = trouDecisif(g); } catch (e) { } if (!d) return '';
    const moi = neutre ? -1 : moiDans(g), noms = d.camp.map(i => i === moi ? 'toi' : prenomDe(g.players[i].name)), seulMoi = d.camp.length === 1 && d.camp[0] === moi;
    const qui = seulMoi ? 'tu' : listeFr(noms), pl = d.camp.length > 1, avecMoi = pl && d.camp.includes(moi);
    if (d.quoi === 'devant') return `Le trou décisif : le ${d.h}. ${seulMoi ? 'Tu prends' : avecMoi ? qui[0].toUpperCase() + qui.slice(1) + ' prenez' : qui + (pl ? ' prennent' : ' prend')} les devants pour de bon.`;
    return `Le trou décisif : le ${d.h}. ${seulMoi ? 'Tu creuses' : avecMoi ? qui[0].toUpperCase() + qui.slice(1) + ' creusez' : qui + (pl ? ' creusent' : ' creuse')} l’écart.`;
  }
  const texteDecisifPour = g => texteDecisif(g, true);   // pour le texto : sans « toi »
  // La somme des coups d'un joueur du trou a au trou b (null s'il manque un trou)
  function sommeTrous(g, i, a, b) { let s = 0; for (let h = a; h <= b; h++) { const v = L.getScore(g, h, i); if (v == null) return null; s += v; } return s; }
  function oiseletsDe(g, i) { let n = 0; const [a, b] = L.holeRange(g); for (let h = a; h <= b; h++) { const v = L.getScore(g, h, i); if (v != null && v < L.holeInfo(g, h, i).par) n++; } return n; }
  const anneeDe = g => new Date(g.createdAt || g.finishedAt || 0).getFullYear();
  // Le duel entre deux joueurs, au net, dans les parties où les deux ont joué les mêmes trous
  function duel(parties, a, b) {
    const d = { a: 0, b: 0, egal: 0, n: 0 };
    parties.forEach(g => { const i = g.players.findIndex(p => normGang(p.name) === normGang(a)), j = g.players.findIndex(p => normGang(p.name) === normGang(b)); if (i < 0 || j < 0) return;
      const x = L.totals(g, i), y = L.totals(g, j); if (x.played < 9 || x.played !== y.played) return; d.n++; if (x.net < y.net) d.a++; else if (y.net < x.net) d.b++; else d.egal++; });
    return d;
  }
  // Un fait sur moi dans cette partie, comparé à mes parties de la même année
  function faitPersonnel(g, parties) {
    const i = moiDans(g); if (i < 0) return '';
    const avant = (parties || []).filter(x => x.id !== g.id && x.status === 'terminée' && x.course && anneeDe(x) === anneeDe(g) && (x.createdAt || 0) < (g.createdAt || 0)).map(x => ({ g: x, i: moiDans(x) })).filter(x => x.i >= 0);
    const t = L.totals(g, i), comp = avant.filter(x => L.totals(x.g, x.i).played === t.played);
    const record = (val, f, sens = -1) => { if (val == null) return false; const l = avant.map(x => f(x.g, x.i)).filter(v => v != null); return l.length >= 2 && l.every(v => sens < 0 ? val < v : val > v); };
    if (t.played >= 9 && comp.length >= 2 && comp.every(x => L.totals(x.g, x.i).netToPar > t.netToPar)) return `Ta meilleure ronde de la saison : ${t.gross} coups (${signeNet(t.netToPar)} au net).`;
    const ret = sommeTrous(g, i, 10, 18), all = sommeTrous(g, i, 1, 9);
    if (record(ret, (x, k) => sommeTrous(x, k, 10, 18))) return `Ton meilleur neuf de retour de la saison : ${ret}.`;
    if (record(all, (x, k) => sommeTrous(x, k, 1, 9))) return `Ton meilleur neuf d’aller de la saison : ${all}.`;
    const o = oiseletsDe(g, i); if (o && record(o, oiseletsDe, 1)) return `${o} oiselet${o > 1 ? 's' : ''} : ta meilleure récolte de la saison.`;
    const saison = avant.map(x => x.g).concat([g]);
    const r = g.players.map((p, j) => j).filter(j => j !== i).map(j => ({ nom: g.players[j].name, d: duel(saison, g.players[i].name, g.players[j].name) })).filter(x => x.d.n >= 2).sort((x, y) => y.d.n - x.d.n || Math.abs(x.d.a - x.d.b) - Math.abs(y.d.a - y.d.b))[0];
    if (r) return r.d.a === r.d.b ? `Contre ${prenomDe(r.nom)} cette saison : vous êtes à ${r.d.a}–${r.d.b}.` : r.d.a > r.d.b ? `Contre ${prenomDe(r.nom)} cette saison, tu mènes ${r.d.a}–${r.d.b}.` : `Contre ${prenomDe(r.nom)} cette saison, tu tires de l’arrière ${r.d.a}–${r.d.b}.`;
    return o ? `Tu as fait ${o} oiselet${o > 1 ? 's' : ''}.` : '';
  }
  const signeNet = n => n === 0 ? 'la normale' : (n > 0 ? '+' : '−') + Math.abs(n);

  // ---------- Avant le premier trou : Samuel explique ----------
  const BUT_JEU = {
    pelland: 'Deux contre deux. À chaque trou, le plus bas score net donne 2 points à son équipe, et le plus haut en donne 2 aux autres.',
    neuf: 'Chaque trou vaut 9 points, au net : 5 au meilleur, 3 au deuxième, 1 au troisième. Les égalités se partagent.',
    bestball: 'Deux contre deux. À chaque trou, seul le meilleur score net de chaque équipe compte.',
    match: 'Un trou à la fois : le plus bas score net gagne le trou. Celui qui gagne le plus de trous gagne le match.',
    nassau: 'Trois paris en un : l’aller, le retour et le total. Le plus bas score net de chaque camp gagne le trou.',
    vegas: 'Deux contre deux. Les deux scores nets de l’équipe forment un nombre (4 et 5 font 45) : le plus petit gagne l’écart. Un oiselet renverse le nombre des autres.',
    wolf: 'À tour de rôle, un joueur est le loup : il choisit un partenaire, ou joue seul contre tous pour plus de points.',
    sixes: 'Deux contre deux, mais on change de partenaire à chaque tiers de la partie.',
    skins: 'À chaque trou, le meilleur score net, s’il est seul, gagne le skin. Une égalité le reporte au trou suivant.',
  };
  function coupsDe(g, i) { const [a, b] = L.holeRange(g), l = []; for (let h = a; h <= b; h++) { const k = L.strokesOnHole(g.players[i].strokes, g.course.holes[h - 1].si); if (k) l.push({ h, k }); } return l; }
  function expliqueCoups(g, i, toi) {
    const l = coupsDe(g, i), [a, b] = L.holeRange(g), n = b - a + 1, S1 = toi ? 'Tu' : prenomDe(g.players[i].name), r = toi ? 'reçois' : 'reçoit', rd = toi ? 'redonnes' : 'redonne';
    if (!l.length) return `${S1} ne ${r} aucun coup : ${toi ? 'ton' : 'son'} score compte tel quel.`;
    const plus = l.filter(x => x.k > 0), moins = l.filter(x => x.k < 0), p = [];
    if (plus.length) {
      const base = Math.min(...plus.map(x => x.k)), forts = plus.filter(x => x.k > base), c = k => k > 1 ? `${k} coups` : 'un coup';
      const ou = plus.length === n ? 'à tous les trous' : plus.length > 9 ? `partout sauf ${listeFr(Array.from({ length: n }, (_, k) => a + k).filter(h => !plus.some(x => x.h === h)).map(h => 'au ' + h))}` : plus.length === 1 ? `au trou ${plus[0].h}` : `aux trous ${listeFr(plus.map(x => x.h))}`;
      p.push(`${S1} ${r} ${c(base)} ${ou}${forts.length ? ` (${c(forts[0].k)} ${forts.length > 1 ? 'aux trous ' + listeFr(forts.map(x => x.h)) : 'au ' + forts[0].h})` : ''}.`);
      const x = plus[0], brut = L.holeInfo(g, x.h, i).par + 1;
      if (toi) p.push(`Par exemple, au ${x.h}, un ${brut} pour toi compte comme un ${brut - x.k}.`);
    }
    if (moins.length) p.push(`${S1} ${rd} un coup ${moins.length > 1 ? 'aux trous ' + listeFr(moins.map(x => x.h)) : 'au trou ' + moins[0].h}.`);
    return p.join(' ');
  }
  // Ce que ça change : les trous où je reçois un coup et aucun adversaire
  function avantageDe(g, i) {
    const { camps } = campsPartie(g), mien = camps.find(c => c.includes(i)) || [i], autres = g.players.map((_, j) => j).filter(j => !mien.includes(j));
    const bons = coupsDe(g, i).filter(x => x.k > 0 && autres.every(j => L.strokesOnHole(g.players[j].strokes, g.course.holes[x.h - 1].si) < x.k)).map(x => x.h);
    return bons.length && bons.length <= 9 ? `Ta chance : ${bons.length > 1 ? 'les trous ' + listeFr(bons) : 'le trou ' + bons[0]}, où tu reçois un coup de plus que tes adversaires.` : '';
  }
  function avantPartie(g) {
    if (!g || !g.course || g.status === 'terminée' || Object.values(g.scores || {}).some(r => (r || []).some(v => v != null))) return '';
    if ((ls.get('fanion.compris', []) || []).includes(g.id)) return '';
    const i = moiDans(g), f = L.formatOf(g), sansJeu = g.custom && g.custom.id === 'sansjeu';
    let equipe = ''; if (i >= 0 && !sansJeu) { const { camps } = campsPartie(g), m = camps.find(c => c.includes(i)); if (m && m.length > 1) equipe = `Tu joues avec ${listeFr(m.filter(j => j !== i).map(j => prenomDe(g.players[j].name)))}, contre ${listeFr(g.players.map((_, j) => j).filter(j => !m.includes(j)).map(j => prenomDe(g.players[j].name)))}.`; }
    const but = sansJeu ? 'Pas de jeu aujourd’hui : on compte les coups, au brut et au net.' : f === 'perso' ? persoLines(g.custom).join(' ') : BUT_JEU[f] || '';
    const autres = g.players.map((_, j) => j).filter(j => j !== i);
    return `<section class="card avant-partie"><div class="avp-tete"><img src="samuel.webp" alt="" width="44" height="44"><div><span class="r19-etiq">Avant le premier trou</span><h2>${esc(sansJeu ? 'On compte les coups' : gameName(g))}</h2></div></div>
      <p>${esc(but)} ${esc(equipe)}</p>
      ${i >= 0 ? `<p><b>Pour toi.</b> ${esc(expliqueCoups(g, i, true))} ${esc(avantageDe(g, i))}</p>` : ''}
      <details${i < 0 ? ' open' : ''}><summary>Les coups de chacun</summary><ul class="avp-coups">${autres.map(j => `<li>${esc(expliqueCoups(g, j, false))}</li>`).join('')}</ul></details>
      <div class="row"><button class="btn small" type="button" data-compris="${esc(g.id)}">Compris</button></div></section>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-compris]'); if (!b) return; ls.set('fanion.compris', [b.dataset.compris].concat(ls.get('fanion.compris', []) || []).slice(0, 60)); render(); });
  // ==== src/golf/corrections.js ====
  // =====================================================================
  // Deux personnes corrigent la même carte (Francois, 10 décembre 2026). Rien n'est remplacé en silence :
  // - chaque score changé laisse une trace (g.corrections : qui, quand, avant, après), visible au bas de la carte ;
  // - avant d'envoyer la carte, on vérifie que personne d'autre ne l'a changée depuis notre copie (donnees.js, flush).
  //   Sinon les deux versions sont fusionnées trou par trou ; si les deux ont touché au même score, on demande lequel est bon.
  // =====================================================================
  const APPAREIL_ID = () => { let x = ls.get('fanion.appareil', ''); if (!x) { x = Math.random().toString(36).slice(2, 10); ls.set('fanion.appareil', x); } return x; };
  const memesJoueurs = (a, b) => JSON.stringify((a.players || []).map(p => L.norm(p.name))) === JSON.stringify((b.players || []).map(p => L.norm(p.name)));
  const cellulesDe = (...gs) => { const s = new Set(); gs.forEach(g => Object.keys((g && g.scores) || {}).forEach(h => ((g.scores[h]) || []).forEach((_, i) => s.add(h + ':' + i)))); return [...s].map(k => k.split(':').map(Number)); };
  const caseDe = (g, h, i) => { const v = ((g.scores || {})[h] || [])[i]; return v == null ? null : v; };
  // Les scores déjà inscrits qui viennent de changer : ajoutés à l'historique de la carte
  function noterCorrections(avant, g) {
    if (!avant || !memesJoueurs(avant, g)) return;
    const qui = monNomDans(g.groupId) || '', at = Date.now();
    const l = cellulesDe(avant, g).map(([h, i]) => ({ h, i, de: caseDe(avant, h, i), a: caseDe(g, h, i) })).filter(x => x.de != null && x.de !== x.a);
    if (l.length) g.corrections = (g.corrections || []).concat(l.map(x => ({ at, qui, h: x.h, nom: g.players[x.i].name, de: x.de, a: x.a }))).slice(-80);
  }
  // Fusion : base (notre point de départ), leur version (dans la base de données), la nôtre. Rend { g, conflits }
  function fusionnerCartes(base, eux, moi) {
    const J = x => JSON.stringify(x === undefined ? null : x), copie = x => JSON.parse(JSON.stringify(x)), g = copie(eux), conflits = [];
    Object.keys(moi).forEach(k => { if (!['scores', 'events', 'corrections', 'updatedAt', 'appareil'].includes(k) && J(moi[k]) !== J(base[k])) g[k] = copie(moi[k]); });
    if (!memesJoueurs(eux, moi)) { g.players = copie(eux.players); g.teams = copie(eux.teams || null); return { g, conflits, joueurs: true }; }
    g.scores = copie(eux.scores || {});
    cellulesDe(base, eux, moi).forEach(([h, i]) => {
      const b = caseDe(base, h, i), e = caseDe(eux, h, i), m = caseDe(moi, h, i); if (m === b || m === e) return;
      if (e === b) { const r = g.scores[h] = (g.scores[h] || []).slice(); while (r.length < g.players.length) r.push(null); r[i] = m; }
      else conflits.push({ h, i, eux: e, moi: m, qui: ((eux.corrections || []).slice().reverse().find(x => x.h === h) || {}).qui || '' });
    });
    g.events = copie(eux.events || {});
    Object.keys(moi.events || {}).forEach(h => { const b = (base.events || {})[h] || {}, m = moi.events[h] || {}; Object.keys(m).forEach(k => { if (J(m[k]) !== J(b[k])) (g.events[h] = g.events[h] || {})[k] = copie(m[k]); }); });
    const vus = new Set(); g.corrections = (eux.corrections || []).concat(moi.corrections || []).filter(x => { const k = [x.at, x.h, x.nom, x.a].join('|'); return !vus.has(k) && vus.add(k); }).sort((a, b) => a.at - b.at).slice(-80);
    if (!g.corrections.length) delete g.corrections;
    return { g, conflits };
  }
  // Quand les deux ont touché au même score : une question, et les deux réponses
  function conflitsHtml(g) {
    const l = (ls.get('fanion.conflits', {}) || {})[g.id] || []; if (!l.length) return '';
    return `<section class="card conflit"><h2>Deux scores différents</h2><p class="note">Quelqu’un d’autre a corrigé la carte en même temps que toi. Lequel est le bon?</p>
      ${l.map((c, k) => `<div class="conflit-l"><span><b>Trou ${c.h}</b> · ${esc((g.players[c.i] || {}).name || '')}</span><span class="row"><button class="btn small" type="button" data-conflit="${k}|moi">${c.moi == null ? 'Rien' : c.moi} (le tien)</button><button class="btn ghost small" type="button" data-conflit="${k}|eux">${c.eux == null ? 'Rien' : c.eux} (${esc(prenomDe(c.qui) || 'l’autre')})</button></span></div>`).join('')}</section>`;
  }
  function correctionsHtml(g) {
    const l = (g.corrections || []).slice().reverse(); if (!l.length) return '';
    return `<details class="card corrections"><summary>Historique des corrections (${l.length})</summary><ul>${l.map(c => `<li><b>Trou ${c.h}, ${esc(c.nom)}</b> : ${c.de} → ${c.a == null ? 'effacé' : c.a}<small>${esc(prenomDe(c.qui) || 'Quelqu’un')}, ${esc(new Date(c.at).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</small></li>`).join('')}</ul></details>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-conflit]'); if (!b || !S.game) return;
    const [k, quoi] = b.dataset.conflit.split('|'), t = ls.get('fanion.conflits', {}) || {}, l = t[S.game.id] || [], c = l[+k]; if (!c) return;
    l.splice(+k, 1); if (l.length) t[S.game.id] = l; else delete t[S.game.id]; ls.set('fanion.conflits', t);
    if (quoi === 'moi') { const ng = JSON.parse(JSON.stringify(S.game)), r = ng.scores[c.h] = (ng.scores[c.h] || []).slice(); while (r.length < ng.players.length) r.push(null); r[c.i] = c.moi; S.game = ng; Store.saveGame(ng); }
    render();
  });
  // ==== src/golf/saison.js ====
  // =====================================================================
  // La saison de la gang (Francois, 10 décembre 2026) : une mini-coupe. Le classement additionne les meilleures rondes de
  // 18 trous de chacun (cinq au départ, l'organisateur peut changer), au net par rapport à la normale. Plus les duels, les
  // records et le bilan de fin de saison. Tout est calculé avec les parties ; seul le réglage est gardé (données du groupe).
  // =====================================================================
  Object.assign(Store, {
    async lireGroupe(k, defaut) { if (this.mode === 'cloud') { const g = await this.gdata(); return g && g[k] != null ? g[k] : defaut; } return ls.get('fanion.groupe.' + k + '.' + this.gid, defaut); },
    async ecrireGroupe(k, v) { if (this.mode === 'cloud') return this.setGdata(k, v); ls.set('fanion.groupe.' + k + '.' + this.gid, v); },
  });
  const partiesSaison = an => (S.historyList || []).filter(g => g.status === 'terminée' && g.course && (g.players || []).length && anneeDe(g) === an);
  const deNom = n => { const p = prenomDe(n); return (/^[aeiouyhàâéèêëîïôùû]/i.test(p) ? "d’" : "de ") + p; };
  const signeClass = n => n === 0 ? 'E' : (n > 0 ? '+' : '−') + Math.abs(n);
  function classementSaison(parties, n) {
    const b = {};
    parties.forEach(g => g.players.forEach((p, i) => { const k = normGang(p.name); if (!k) return; const t = L.totals(g, i); if (t.played !== 18) return;
      (b[k] = b[k] || { k, nom: p.name, r: [] }).r.push(t.netToPar); }));
    return Object.values(b).map(x => { const m = x.r.slice().sort((p, q) => p - q).slice(0, n); return { ...x, compte: m.length, rondes: x.r.length, total: m.reduce((a, v) => a + v, 0), meilleures: m }; })
      .sort((x, y) => y.compte - x.compte || x.total - y.total || y.rondes - x.rondes || x.nom.localeCompare(y.nom, 'fr'));
  }
  function duelsSaison(parties) {
    const noms = {}, paires = {};
    parties.forEach(g => g.players.forEach((p, i) => { noms[normGang(p.name)] = p.name; g.players.slice(i + 1).forEach(q => { const k = [normGang(p.name), normGang(q.name)].sort(); if (k[0] && k[1] && k[0] !== k[1]) paires[k.join('|')] = k; }); }));
    return Object.values(paires).map(([a, b]) => ({ a: noms[a], b: noms[b], ka: a, kb: b, d: duel(parties, a, b) })).filter(x => x.d.n >= 2)
      .map(x => x.d.b > x.d.a ? { a: x.b, b: x.a, ka: x.kb, kb: x.ka, d: { ...x.d, a: x.d.b, b: x.d.a } } : x).sort((x, y) => y.d.n - x.d.n || (x.d.a - x.d.b) - (y.d.a - y.d.b));
  }
  // Les records : le meilleur de toute la gang, et le mien à côté
  function recordsSaison(parties) {
    const R = [['Meilleure ronde (brut)', -1, (g, i) => { const t = L.totals(g, i); return t.played === 18 ? t.gross : null; }, v => v + ' coups'],
      ['Meilleure ronde (net)', -1, (g, i) => { const t = L.totals(g, i); return t.played === 18 ? t.netToPar : null; }, signeClass],
      ['Meilleur neuf d’aller', -1, (g, i) => sommeTrous(g, i, 1, 9), v => v + ' coups'], ['Meilleur neuf de retour', -1, (g, i) => sommeTrous(g, i, 10, 18), v => v + ' coups'],
      ['Le plus d’oiselets en une ronde', 1, (g, i) => oiseletsDe(g, i) || null, v => v], ['Le plus gros gain', 1, (g, i) => { const v = Math.round(gainsPartie(g)[i] * 100) / 100; return v > 0 ? v : null; }, v => fmt$(v)]];
    return R.map(([titre, sens, f, txt]) => { let m = null, moi = null;
      parties.forEach(g => { const k = moiDans(g); g.players.forEach((p, i) => { const v = f(g, i); if (v == null) return; const mieux = x => !x || (sens < 0 ? v < x.v : v > x.v); if (mieux(m)) m = { v, nom: p.name }; if (i === k && mieux(moi)) moi = { v }; }); });
      return m ? { titre, nom: m.nom, v: txt(m.v), moi: moi ? txt(moi.v) : '' } : null; }).filter(Boolean);
  }
  // Le bilan : la remontée de l'année, les beaux coups, la rivalité, le plus assidu
  function bilanSaison(parties, n) {
    const out = [], cl = classementSaison(parties, n); if (!parties.length) return out;
    if (cl[0] && cl[0].compte) out.push(['🏆', 'En tête', `${cl[0].nom}, ${signeClass(cl[0].total)} au net sur ${cl[0].compte} ronde${cl[0].compte > 1 ? 's' : ''}.`]);
    let rem = null;
    parties.forEach(g => { if (g.custom && g.custom.id === 'sansjeu') return; let c = null; try { c = coursePartie(g); } catch (e) { } if (!c) return;
      const pire = c.suite.reduce((a, x) => x.avance < a.avance ? x : a, c.suite[0]), val = pire.avance; if (val < 0 && (!rem || val < rem.p)) rem = { p: val, h: pire.h, qui: listeFr(c.camp.map(i => prenomDe(g.players[i].name))), g }; });
    if (rem) out.push(['🚀', 'La plus grande remontée', `${rem.qui} : en arrière de ${String(Math.abs(Math.round(rem.p * 10) / 10)).replace('.', ',')} après le ${rem.h}, et la victoire à la fin (${court(rem.g.course.name)}).`]);
    const coups = [];
    parties.forEach(g => { const [a, b] = L.holeRange(g); for (let h = a; h <= b; h++) g.players.forEach((p, i) => { const v = L.getScore(g, h, i); if (v == null) return; const d = v - L.holeInfo(g, h, i).par; if (v === 1) coups.push([9, `Trou d’un coup ${deNom(p.name)} au ${h}, ${court(g.course.name)}`]); else if (d <= -2) coups.push([-d, `Aigle ${deNom(p.name)} au ${h}, ${court(g.course.name)}`]); }); });
    coups.sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(c => out.push(['⛳', 'Coup de l’année', c[1] + '.']));
    const d = duelsSaison(parties).filter(x => x.d.n >= 3 && Math.abs(x.d.a - x.d.b) <= 1)[0]; if (d) out.push(['⚔️', 'La rivalité', `${prenomDe(d.a)} contre ${prenomDe(d.b)} : ${d.d.a}–${d.d.b} en ${d.d.n} parties.`]);
    const pres = {}; parties.forEach(g => g.players.forEach(p => { if (p.name) pres[p.name] = (pres[p.name] || 0) + 1; }));
    const as = Object.entries(pres).sort((a, b) => b[1] - a[1])[0]; if (as && as[1] > 1) out.push(['📅', 'Toujours là', `${as[0]}, ${as[1]} parties.`]);
    return out;
  }
  function anneeSaison() {
    const ans = [...new Set((S.historyList || []).filter(g => g.status === 'terminée').map(anneeDe))].filter(a => a > 2000).sort((a, b) => b - a);
    return { ans, an: S.saisonAn && ans.includes(S.saisonAn) ? S.saisonAn : ans[0] || new Date().getFullYear() };
  }
  const ligneAr = (rang, nom, petit, val) => `<li>${rang ? `<span class="ar-rang">${rang}</span>` : ''}<span class="ar-nom">${nom}${petit ? `<small>${petit}</small>` : ''}</span><b>${val}</b></li>`;
  const blocCarte = (t, corps) => `<section class="card"><h2>${t}</h2>${corps}</section>`;
  function vSaison() {
    $('#barTitle').textContent = 'La saison';
    if (S.historyList == null) { Store.listGames().then(l => { S.historyList = l; if (S.view === 'saison') render(); }).catch(() => { S.historyList = []; render(); }); return '<p class="note">Chargement…</p>'; }
    if (S.saison == null) { Store.lireGroupe('saison', {}).then(x => { S.saison = x || {}; if (S.view === 'saison') render(); }).catch(() => { S.saison = {}; render(); }); return '<p class="note">Chargement…</p>'; }
    const { ans, an } = anneeSaison(), n = +S.saison.n || 5, nom = S.saison.nom || 'La Coupe de la gang', parties = partiesSaison(an), cl = classementSaison(parties, n), moi = mesNoms(Store.gid);
    const du = duelsSaison(parties), miens = du.filter(x => moi.includes(x.ka) || moi.includes(x.kb)), rec = recordsSaison(parties), bi = bilanSaison(parties, n), monRang = cl.findIndex(x => moi.includes(x.k));
    const ligneDuel = x => { const inv = moi.includes(x.kb), a = inv ? x.b : x.a, b = inv ? x.a : x.b, va = inv ? x.d.b : x.d.a, vb = inv ? x.d.a : x.d.b;
      return ligneAr('', `${moi.includes(normGang(a)) ? 'Toi' : esc(a)} contre ${esc(b)}`, `${x.d.n} parties${x.d.egal ? `, ${x.d.egal} égalité${x.d.egal > 1 ? 's' : ''}` : ''}`, `${va}–${vb}`); };
    return mrTete(nom, `Saison ${an} : les ${n} meilleures rondes de chacun, au net.`, `${ans.length > 1 ? `<select id="saisonAn" aria-label="Saison">${ans.map(a => `<option ${a === an ? 'selected' : ''}>${a}</option>`).join('')}</select>` : ''}<button class="btn ghost mr-creer" type="button" data-saison="resultats">‹ Résultats</button>${parties.length ? '<button class="btn mr-creer" type="button" data-saison="partager">Partager</button>' : ''}`)
      + mrMoi('Ma saison', [[monRang >= 0 ? (monRang + 1) + (monRang ? 'e' : 'er') : '–', 'au classement', monRang === 0], [monRang >= 0 ? cl[monRang].rondes : 0, 'rondes de 18 trous']], '')
      + blocCarte('Le classement', cl.length ? `<ol class="ar-liste">${cl.map((x, i) => ligneAr(i + 1, esc(x.nom), `${x.compte} / ${n} ronde${x.compte > 1 ? 's' : ''} : ${x.meilleures.map(signeClass).join(', ')}`, signeClass(x.total))).join('')}</ol><p class="note">Seules les rondes de 18 trous complètes comptent. D’abord ceux qui ont le plus de rondes comptées, puis le plus petit total net.</p>` : '<p class="note">Le classement commence à la première ronde de 18 trous terminée.</p>')
      + `<div class="saison-2">${blocCarte('Les duels', du.length ? `<ul class="ar-liste">${(miens.length ? miens : du).slice(0, 6).map(ligneDuel).join('')}</ul><p class="note">Au net, quand les deux ont joué la même partie.</p>` : '<p class="note">Un duel commence quand deux joueurs ont fait deux parties ensemble.</p>')}
        ${blocCarte('Les records', rec.length ? `<ul class="ar-liste">${rec.map(r => ligneAr('', esc(r.titre), esc(r.nom) + (r.moi !== '' ? ` · toi : ${esc(String(r.moi))}` : ''), esc(String(r.v)))).join('')}</ul>` : '<p class="note">Les records arrivent avec les premières rondes.</p>')}</div>`
      + (bi.length ? blocCarte(an < new Date().getFullYear() || new Date().getMonth() >= 9 ? 'Le bilan de la saison' : 'La saison jusqu’ici', `<ul class="saison-bilan">${bi.map(([ic, t, x]) => `<li><span aria-hidden="true">${ic}</span><span><b>${esc(t)}</b>${esc(x)}</span></li>`).join('')}</ul>`) : '')
      + (canOrganize() ? `<section class="card org-form"><h2>Réglages de la coupe</h2><div class="org-2"><label>Nom<input id="saisonNom" type="text" maxlength="40" value="${esc(nom)}"></label><label>Rondes comptées<input id="saisonN" type="number" min="1" max="20" inputmode="numeric" value="${n}"></label></div><div class="row"><button class="btn small" type="button" data-saison="regler">Enregistrer</button></div></section>` : '');
  }
  async function partagerTexte(titre, text) {
    if (navigator.share) { try { await navigator.share({ title: titre, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    openSheet(`<h3>${esc(titre)}</h3><textarea id="ptTxt" rows="9">${esc(text)}</textarea><div class="row"><button class="btn small" id="ptCopie" type="button">Copier</button><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('#ptCopie').onclick = async () => { try { await navigator.clipboard.writeText(sh.querySelector('#ptTxt').value); toast('Copié.'); } catch (e) { sh.querySelector('#ptTxt').select(); } };
      sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-saison]'); if (!b) return; const a = b.dataset.saison;
    if (a === 'ouvrir') { go('saison', { saison: null }); return; }
    if (a === 'resultats') { go('live', { histTab: 'tout' }); return; }
    if (a === 'partager') { const n = +S.saison.n || 5, { an } = anneeSaison(), p = partiesSaison(an), cl = classementSaison(p, n), nom = S.saison.nom || 'La Coupe de la gang';
      partagerTexte(nom, [`🏆 ${nom}, saison ${an}`, ...cl.slice(0, 8).map((x, i) => `${i + 1}. ${x.nom} : ${signeClass(x.total)} (${x.compte}/${n})`), '', ...bilanSaison(p, n).slice(1).map(([ic, t, x]) => `${ic} ${t} : ${x}`)].join('\n')); return; }
    if (a === 'regler') { const v = { nom: ($('#saisonNom').value || '').trim().slice(0, 40), n: Math.max(1, Math.min(20, parseInt($('#saisonN').value, 10) || 5)) }; Store.ecrireGroupe('saison', v).then(() => { S.saison = v; render(); toast('C’est enregistré.'); }).catch(x => toast('Impossible : ' + x.message)); }
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'saisonAn') { S.saisonAn = +e.target.value; render(); } });
  // ==== src/golf/dispos.js ====
  // =====================================================================
  // Disponibilités habituelles et « J'ai le goût de jouer » (Francois, 10 décembre 2026)
  // Rangés dans la fiche du joueur chez chacun de ses organisateurs (table joueurs, champ data) :
  //   dispo : { sem: { '6m': 1, … } (jour 0 à 6, m ou a), absences: [{ du, au }] }
  //   envie : { at, date: 'AAAA-MM-JJ', moment: 'm' | 'a' | 'j', min, max }
  // Trois joueurs le même jour et au même moment : Le Fanion propose une partie. Chacun peut la lancer, pas seulement l'organisateur.
  // =====================================================================
  const JOURS_DISPO = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']];
  const isoJour = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const motMoment = { m: 'le matin', a: 'l’après-midi', j: 'toute la journée' };
  // Ce qu'on sait d'un joueur pour un moment : 'absent', 'oui' (libre d'habitude), 'non' (pas libre d'habitude), '' (rien dit)
  function dispoLe(p, ms) {
    const d = p && p.dispo; if (!d) return ''; const j = isoJour(ms), t = new Date(ms), s = d.sem || {};
    if ((d.absences || []).some(a => a.du <= j && j <= (a.au || a.du))) return 'absent';
    if (!Object.keys(s).length) return '';
    if (!t.getHours()) return s[t.getDay() + 'm'] || s[t.getDay() + 'a'] ? 'oui' : 'non';
    return s[t.getDay() + (t.getHours() < 12 ? 'm' : 'a')] ? 'oui' : 'non';
  }
  const nomsDispo = (ms, quoi) => (S.players || []).filter(p => p.membre !== false && dispoLe(p, ms) === quoi).map(p => p.name);
  // Dans « Nouvelle invitation », sous chaque date : qui est libre d'habitude, qui est absent
  function dispoTexte(ms) {
    if (!(ms > 0)) return ''; const o = nomsDispo(ms, 'oui'), a = nomsDispo(ms, 'absent'); if (!o.length && !a.length) return '';
    return `<p class="note dispo-note">${o.length ? `Libres d’habitude : ${esc(listeFr(o.map(prenomDe)))}.` : ''} ${a.length ? `Absents : ${esc(listeFr(a.map(prenomDe)))}.` : ''}</p>`;
  }
  const envieActive = p => p && p.envie && p.envie.date >= isoJour(Date.now()) ? p.envie : null;
  const memeMoment = (a, b) => a.date === b.date && (a.moment === b.moment || a.moment === 'j' || b.moment === 'j');
  // Les joueurs qui ont le goût de jouer en même temps que moi (sans moi)
  function enviesCompatibles(mienne) { const me = meId(); return (S.players || []).filter(p => p.id !== me && p.membre !== false && envieActive(p) && memeMoment(envieActive(p), mienne)); }
  const monEnvie = () => envieActive((S.players || []).find(p => p.id === meId())) || envieActive(((S.profil || {}).recs || [])[0]);
  const jourTxt = x => new Date(x + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  const debutEnvie = v => new Date(`${v.date}T${v.moment === 'a' ? '13:00' : '08:00'}`).getTime();

  function vDispos() {
    $('#barTitle').textContent = 'J’ai le goût de jouer';
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; if (S.view === 'dispos') render(); }); } return '<p class="note">Chargement…</p>'; }
    const rec = (S.profil.recs || [])[0]; if (!rec) return mrTete('J’ai le goût de jouer', 'Cette page s’ouvre quand un organisateur t’a ajouté à ses joueurs.', '');
    const env = monEnvie(), d = rec.dispo || {}, sem = S.dispoSem || (S.dispoSem = { ...(d.sem || {}) }), abs = (d.absences || []).filter(a => (a.au || a.du) >= isoJour(Date.now()));
    const sam = new Date(); sam.setDate(sam.getDate() + ((6 - sam.getDay() + 7) % 7 || 7));
    const mots = v => `${jourTxt(v.date)}, ${motMoment[v.moment]}${v.min ? `, à ${v.min} minutes au plus` : ''}${v.max ? `, jusqu’à ${fmt$(v.max)}` : ''}`;
    let match = '';
    if (env) { const l = enviesCompatibles(env), tous = [env, ...l.map(envieActive)], min = Math.min(...tous.map(v => v.min || 999)), max = Math.min(...tous.map(v => v.max || 9999)), ms = debutEnvie(env);
      const aussi = (S.players || []).filter(p => p.id !== meId() && p.membre !== false && !l.includes(p) && dispoLe(p, ms) === 'oui');
      match = `<section class="card dispo-match"><h2>${l.length >= 2 ? `${l.length + 1} joueurs ont le goût de jouer` : l.length ? `${esc(prenomDe(l[0].name))} aussi a le goût de jouer` : 'Ton goût est annoncé'}</h2><p>${esc(mots(env))}</p>
        ${l.length ? `<p class="org-noms">${esc(listeFr(['Toi', ...l.map(p => p.name)]))}</p>` : '<p class="note">Dès que deux amis ont le goût de jouer en même temps que toi, Le Fanion te propose une partie.</p>'}
        ${l.length >= 2 ? `<p class="note">Pour tout le monde : ${[min < 999 ? `à ${min} minutes au plus` : '', max < 9999 ? `jusqu’à ${fmt$(max)}` : ''].filter(Boolean).join(', ') || 'aucune limite de route ni de prix'}.</p>` : ''}
        ${aussi.length ? `<p class="note">Libres d’habitude à ce moment : ${esc(listeFr(aussi.map(p => prenomDe(p.name))))}.</p>` : ''}
        <div class="row"><button class="btn${l.length >= 2 ? '' : ' ghost'}" type="button" data-envie="proposer">Proposer la partie</button><button class="btn ghost small" type="button" data-envie="retirer">Je n’ai plus le goût</button></div></section>`; }
    const autres = (S.players || []).filter(p => p.id !== meId() && envieActive(p));
    return mrTete('J’ai le goût de jouer', 'Dis quand : si vous êtes trois, Le Fanion propose la partie.', '<button class="btn ghost mr-creer" type="button" data-envie-retour>‹ Accueil</button>') + match
      + `<section class="card org-form"><h2>${env ? 'Changer mon moment' : 'Quand as-tu le goût?'}</h2>
        <div class="org-2"><label>Jour<input type="date" id="enDate" min="${isoJour(Date.now())}" value="${env ? env.date : isoJour(sam)}"></label><label>Moment<select id="enMoment">${[['m', 'Le matin'], ['a', 'L’après-midi'], ['j', 'Toute la journée']].map(([k, t]) => `<option value="${k}" ${env && env.moment === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <div class="org-2"><label>Minutes de route, au plus<input type="number" id="enMin" inputmode="numeric" min="0" max="240" placeholder="ex. 40" value="${(env && env.min) || ''}"></label><label>Budget, au plus ($)<input type="number" id="enMax" inputmode="numeric" min="0" max="1000" placeholder="ex. 100" value="${(env && env.max) || ''}"></label></div>
        <div class="row"><button class="btn" type="button" data-envie="dire">${env ? 'Enregistrer' : 'J’ai le goût de jouer'}</button></div></section>
      ${autres.length ? `<section class="card"><h2>Ils ont le goût de jouer</h2><ul class="ar-liste">${autres.map(p => `<li><span class="ar-nom">${esc(p.name)}<small>${esc(mots(envieActive(p)))}</small></span>${env && memeMoment(env, envieActive(p)) ? '' : `<button class="btn ghost small" type="button" data-envie-avec="${esc(p.id)}">Moi aussi</button>`}</li>`).join('')}</ul></section>` : ''}
      <section class="card org-form"><h2>Mes disponibilités habituelles</h2><p class="note">Ton organisateur les voit quand il prépare une ronde. Touche les moments où tu es libre d’habitude.</p>
        <div class="dispo-grille">${JOURS_DISPO.map(([j, t]) => `<span>${t}</span>${['m', 'a'].map(k => `<button type="button" data-dispo="${j}${k}" aria-pressed="${!!sem[j + k]}" aria-label="${t}, ${motMoment[k]}">${k === 'm' ? 'Matin' : 'Après-midi'}</button>`).join('')}`).join('')}</div>
        <div class="lbl">Mes absences</div>${abs.map(a => `<div class="dispo-abs"><span>Du ${esc(jourTxt(a.du))} au ${esc(jourTxt(a.au || a.du))}</span><button class="linkbtn" type="button" data-dispo-x="${esc(a.du)}|${esc(a.au || a.du)}">Retirer</button></div>`).join('')}
        <div class="org-2"><label>Du<input type="date" id="abDu"></label><label>Au<input type="date" id="abAu"></label></div><div class="row"><button class="btn ghost small" type="button" data-envie="absence">Ajouter l’absence</button></div></section>`;
  }
  async function majMaFiche(patch) {
    const recs = (S.profil || {}).recs || [];
    for (const r of recs) { await Store.majJoueur(r.id, patch); Object.assign(r, patch); }
    (S.players || []).forEach(p => { if (recs.some(r => r.id === p.id)) Object.assign(p, patch); });
  }
  async function direEnvie(env) {
    await majMaFiche({ envie: env });
    try { S.players = await Store.listPlayers(); } catch (e) { }
    const l = enviesCompatibles(env);
    if (l.length >= 2) Push.notify({ title: `${l.length + 1} joueurs ont le goût de jouer`, body: `${jourTxt(env.date)}, ${motMoment[env.moment]}. Propose la partie!`, url: './', tag: 'envie-' + env.date, playerIds: l.map(p => p.id) });
    render(); window.scrollTo(0, 0); toast(l.length >= 2 ? `Vous êtes ${l.length + 1} : propose la partie!` : 'C’est annoncé.');
  }
  // Proposer la partie : une invitation de quatre places, pour les joueurs choisis seulement ; les premiers à dire Oui jouent
  function proposerEnvie() {
    const env = monEnvie(); if (!env) return; const l = enviesCompatibles(env), ms = debutEnvie(env);
    const autres = (S.players || []).filter(p => p.id !== meId() && p.membre !== false && !l.includes(p) && dispoLe(p, ms) !== 'absent').sort((a, b) => (dispoLe(b, ms) === 'oui') - (dispoLe(a, ms) === 'oui') || a.name.localeCompare(b.name, 'fr'));
    if (!(S.courses || []).length) return toast('Aucun terrain pour l’instant : demandes-en un par l’ampoule 💡.');
    openSheet(`<h3>Proposer la partie</h3><label>Terrain<select id="epT">${S.courses.map(c => `<option value="${esc(c.name)}" ${c.name === terrainPrincipal() ? 'selected' : ''}>${esc(c.name)}${c.city ? ' · ' + esc(c.city) : ''}</option>`).join('')}</select></label>
      <label>Heure<input type="time" id="epH" value="${env.moment === 'a' ? '13:00' : '08:00'}"></label><div class="lbl">Qui inviter</div>
      <div class="choix-noms">${[...l.map(p => [p, true]), ...autres.map(p => [p, l.length < 3 && dispoLe(p, ms) === 'oui'])].map(([p, c]) => `<label class="org-coche"><input type="checkbox" data-ep="${esc(p.id)}" ${c ? 'checked' : ''}> ${esc(p.name)}${l.includes(p) ? ' · a le goût de jouer' : dispoLe(p, ms) === 'oui' ? ' · libre d’habitude' : ''}</label>`).join('')}</div>
      <p class="note">Quatre places : les premiers à dire Oui jouent.</p><div class="row"><button class="btn" type="button" data-ok>Envoyer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async ev => {
        const ch = [...sh.querySelectorAll('[data-ep]')].filter(x => x.checked).map(x => (S.players || []).find(p => p.id === x.dataset.ep)).filter(Boolean); if (!ch.length) return toast('Choisis au moins un joueur.');
        const me = monNomDans(Store.gid), dt = new Date(`${env.date}T${sh.querySelector('#epH').value || '08:00'}`).getTime(); if (!(dt > Date.now())) return toast('Choisis une heure à venir.');
        const course = sh.querySelector('#epT').value, veille = dt - 14 * 3600e3;
        const o = { id: 'e' + Date.now().toString(36), course, place: '', dates: [dt], deadline: veille > Date.now() ? veille : dt, departs: 1, rappels: [], relanceH: 0, trous: '18', by: me, groupId: Store.gid, createdAt: Date.now(), initiative: meId() || true,
          invites: [me, ...ch.map(p => p.name)], etiquette: { id: 'envie', nom: 'J’ai le goût de jouer' }, foursomes: { [dt]: [{ joueurs: [me], responsable: me }] }, ['rep_' + presKey(me)]: { name: me, dates: [dt], non: [], at: Date.now() } };
        ev.target.disabled = true;
        try { await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); closeSheet(); await majMaFiche({ envie: null });
          Push.notify({ title: `${prenomDe(me)} a le goût de jouer`, body: `${court(course)}, ${fmtDate(dt, o)}. Les premiers à dire Oui jouent.`, url: './?offre=' + o.id, tag: 'offre-' + o.id, playerIds: ch.map(p => p.id) });
          const nums = ch.map(p => p.phone).filter(Boolean); if (nums.length) openSms(nums, `J’ai le goût de jouer : ${court(course)}, ${fmtDate(dt, o)}. Quatre places, les premiers à dire Oui jouent : ${lienOffre(o)}`);
          go('offre', { offreId: o.id });
        } catch (x) { ev.target.disabled = false; toast('Impossible : ' + x.message); }
      };
    });
  }
  // Sur l'Accueil
  function carteEnvie() {
    if (Store.needLogin || S.sansCompte || !meId()) return ''; const l = (S.players || []).filter(p => p.id !== meId() && envieActive(p));
    return `<section class="card acc-carte acc-envie"><h2>J’ai le goût de jouer</h2><p class="note">${l.length ? `${esc(listeFr(l.slice(0, 4).map(p => prenomDe(p.name))))} ${l.length > 1 ? 'ont' : 'a'} le goût de jouer.` : 'Dis quand tu veux jouer : à trois, Le Fanion propose la partie.'}</p><button class="btn ghost small" type="button" data-envie-ouvrir>${l.length ? 'Voir' : 'Dire quand'}</button></section>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-envie-ouvrir]')) { go('dispos', { profil: null, dispoSem: null }); return; }
    if (S.view !== 'dispos') return; const err = x => toast('Impossible d’enregistrer : ' + (x.message || x));
    if (e.target.closest('[data-envie-retour]')) { go('home'); return; }
    const b = e.target.closest('[data-envie]'); if (b) { const a = b.dataset.envie;
      if (a === 'dire') { const date = $('#enDate').value; if (!date || date < isoJour(Date.now())) return toast('Choisis un jour à venir.'); direEnvie({ at: Date.now(), date, moment: $('#enMoment').value, min: Math.max(0, +$('#enMin').value || 0), max: Math.max(0, +$('#enMax').value || 0) }).catch(err); }
      else if (a === 'retirer') majMaFiche({ envie: null }).then(render).catch(err);
      else if (a === 'proposer') proposerEnvie();
      else if (a === 'absence') { const du = $('#abDu').value, au = $('#abAu').value || du; if (!du || au < du) return toast('Choisis le début et la fin de l’absence.'); const d = S.profil.recs[0].dispo || {}; majMaFiche({ dispo: { sem: { ...(S.dispoSem || d.sem || {}) }, absences: [...(d.absences || []), { du, au }].filter(x => (x.au || x.du) >= isoJour(Date.now())) } }).then(() => { render(); toast('Absence notée.'); }).catch(err); }
      return; }
    const av = e.target.closest('[data-envie-avec]'); if (av) { const v = envieActive((S.players || []).find(p => p.id === av.dataset.envieAvec)); if (v) direEnvie({ at: Date.now(), date: v.date, moment: v.moment, min: 0, max: 0 }).catch(err); return; }
    const di = e.target.closest('[data-dispo]'); if (di) { const k = di.dataset.dispo, s = S.dispoSem; if (s[k]) delete s[k]; else s[k] = 1; di.setAttribute('aria-pressed', String(!!s[k])); clearTimeout(vDispos.t);
      const r = S.profil.recs[0]; vDispos.t = setTimeout(() => majMaFiche({ dispo: { ...(r.dispo || {}), sem: { ...s } } }).then(() => toast('Disponibilités enregistrées.')).catch(err), 800); return; }
    const x = e.target.closest('[data-dispo-x]'); if (x) { const [du, au] = x.dataset.dispoX.split('|'), d = S.profil.recs[0].dispo || {}; majMaFiche({ dispo: { ...d, absences: (d.absences || []).filter(y => !(y.du === du && (y.au || y.du) === au)) } }).then(render).catch(err); }
  });
  // ==== src/golf/remplacants.js ====
  // =====================================================================
  // Remplacer un joueur (Francois, 10 décembre 2026) : la place est offerte aux remplaçants ; le premier qui confirme l'a.
  // La base tranche (fonction offre_prendre_place, une réponse à la fois) : si deux répondent en même temps, un seul est
  // confirmé et l'autre voit que c'est complet. Le foursome se met à jour, et la carte aussi si elle est déjà créée.
  // o.remplace[dt] = { at, partants: [noms], noms: [remplaçants avisés] }
  // =====================================================================
  const placesFoursomes = (o, dt) => ((o.foursomes || {})[dt] || []).reduce((t, g) => t + Math.max(0, 4 - g.joueurs.length), 0);
  // Rend l'invitation à jour si la place est à moi, ou null si c'est complet
  async function prendrePlace(o, dt, cle, rep) {
    if (Store.mode === 'cloud') {
      const r = await Store.sb.rpc('offre_prendre_place', { p_id: o.id, p_dt: String(dt), p_cle: cle, p_rep: rep });
      if (r.error) throw r.error;
      return r.data && r.data.ok ? { ...r.data.offre, id: o.id, groupId: o.groupId } : null;
    }
    const x = (await Store.getOffre(o.id)) || o, fs = ((x.foursomes || {})[dt] || []).map(g => ({ ...g, joueurs: g.joueurs.slice() }));
    if (fs.length) { const g = fs.find(y => y.joueurs.length < 4); if (!g) return null; g.joueurs.push(rep.name); if (!g.responsable) g.responsable = rep.name; }
    else if (placesLibres(x, dt) <= 0) return null;
    const patch = { id: x.id, groupId: x.groupId, [cle]: rep, ...(fs.length ? { foursomes: { ...x.foursomes, [dt]: fs } } : {}) };
    await Store.saveOffre(patch, true); return { ...x, ...patch };
  }
  // La carte déjà créée (aucun score encore) : le remplaçant prend la place d'un partant
  async function remplacerDansCarte(o, dt, nom) {
    const ids = [].concat(((o.cartes || {})[dt] || {}).ids || []), partants = (((o.remplace || {})[dt] || {}).partants || []).map(x => L.norm(x)); if (!ids.length || !partants.length) return;
    for (const id of ids) {
      const g = await Store.getGame(id).catch(() => null); if (!g || g.status === 'terminée' || Object.values(g.scores || {}).some(r => (r || []).some(v => v != null))) continue;
      if (g.players.some(p => L.norm(p.name) === L.norm(nom))) return;
      const i = g.players.findIndex(p => partants.includes(L.norm(p.name))); if (i < 0) continue;
      const fj = (S.players || []).find(p => L.norm(p.name) === L.norm(nom)), h = fj ? hcpJoueur(fj) : '', idx = h ? parseFloat(String(h).replace(',', '.')) : g.players[i].index;
      const voulu = tertreDe(o, nom), tee = voulu && (g.course.tees || []).some(t => t.name === voulu) ? voulu : g.players[i].tee;
      g.players = L.buildPlayers(g.course, g.players.map((p, k) => ({ name: k === i ? nom : p.name, index: k === i ? idx : p.index, tee: k === i ? tee : p.tee })), g.mode);
      await Store.saveGame(g); return;
    }
  }
  // Les remplaçants habituels : l'étiquette « Remplaçants » et ceux choisis la dernière fois, puis ceux qui sont libres d'habitude
  function trouverRemplacant(o, dt) {
    const oui = new Set(inscrits(o, dt).map(x => L.norm(x))), hab = ls.get('fanion.remplacants.' + Store.gid, []) || [], partants = new Set((((o.remplace || {})[dt] || {}).partants || []).map(x => L.norm(x)));
    const ids = etiquettes().filter(x => /rempla/i.test(x.nom)).map(x => x.id), habituel = p => hab.includes(p.id) || (p.etiquettes || []).some(x => ids.includes(x));
    const l = (S.players || []).filter(p => p.membre !== false && !oui.has(L.norm(p.name)) && !partants.has(L.norm(p.name)) && L.norm(p.name) !== L.norm(monNomDans(o.groupId)))
      .sort((a, b) => habituel(b) - habituel(a) || (dispoLe(b, dt) === 'oui') - (dispoLe(a, dt) === 'oui') || a.name.localeCompare(b.name, 'fr'));
    if (!l.length) return toast('Tous tes joueurs jouent déjà ce jour-là.');
    const n = placesFoursomes(o, dt) || placesLibres(o, dt);
    openSheet(`<h3>Trouver un remplaçant</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))} · ${n} place${n > 1 ? 's' : ''}. Le premier qui dit Oui a la place.</p>
      <div class="choix-noms">${l.map(p => `<label class="org-coche"><input type="checkbox" data-rp="${esc(p.id)}" ${habituel(p) && dispoLe(p, dt) !== 'absent' ? 'checked' : ''}> ${esc(p.name)}${dispoLe(p, dt) === 'absent' ? ' · absent' : dispoLe(p, dt) === 'oui' ? ' · libre d’habitude' : ''}</label>`).join('')}</div>
      <p class="note">Le Fanion garde tes choix pour la prochaine fois.</p><div class="row"><button class="btn" type="button" data-ok>Offrir la place</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async () => {
        const ch = [...sh.querySelectorAll('[data-rp]')].filter(x => x.checked).map(x => l.find(p => p.id === x.dataset.rp)); if (!ch.length) return toast('Choisis au moins un joueur.');
        const av = (o.remplace || {})[dt] || {}, remplace = { ...(o.remplace || {}), [dt]: { ...av, at: Date.now(), noms: [...new Set([...(av.noms || []), ...ch.map(p => p.name)])] } };
        // Une invitation envoyée à une étiquette doit s'ouvrir aussi aux remplaçants
        const patch = { id: o.id, groupId: o.groupId, remplace, ...(o.etiquette && o.invites ? { invites: [...new Set([...o.invites, ...ch.map(p => p.name)])] } : {}) };
        try { await Store.saveOffre(patch, true); Object.assign(o, patch); } catch (e) { return toast('Impossible : ' + e.message); }
        ls.set('fanion.remplacants.' + Store.gid, ch.map(p => p.id)); closeSheet(); render();
        Push.notify({ title: 'Une place se libère – ' + court(o.course), body: `${fmtDate(dt, o)}. Le premier qui dit Oui l’a.`, url: './?offre=' + o.id, tag: 'place-' + o.id, playerIds: ch.map(p => p.id) });
        openSms(ch.map(p => p.phone).filter(Boolean), `Une place se libère : ${court(o.course)}, ${fmtDate(dt, o)}. Le premier qui dit Oui l’a : ${lienOffre(o)}`);
      };
    });
  }
  // Sur la page de la ronde : la place à combler
  function remplacantHtml(o, dt, orga) {
    if (o.comp || dt < Date.now() || !(o.foursomes || {})[dt] || !orga) return ''; const n = placesFoursomes(o, dt); if (!n) return '';
    const r = (o.remplace || {})[dt] || {}, pa = r.partants || [], no = r.noms || [];
    return `<section class="card remplace"><h2>${n === 1 ? 'Une place à combler' : `${n} places à combler`}</h2><p class="note">${pa.length ? `${esc(listeFr(pa))} ne ${pa.length > 1 ? 'viennent' : 'vient'} plus. ` : ''}${no.length ? `Place offerte à ${esc(listeFr(no.map(prenomDe)))} : le premier qui dit Oui l’a.` : 'Offre la place à tes remplaçants : le premier qui dit Oui l’a.'}</p>
      <div class="row"><button class="btn small" type="button" data-remplacer="${esc(o.id)}|${dt}">${no.length ? 'Offrir à d’autres' : 'Trouver un remplaçant'}</button></div></section>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-remplacer]'); if (!b) return; const [id, dt] = b.dataset.remplacer.split('|'), o = (S.offres || []).find(x => x.id === id); if (o) trouverRemplacant(o, +dt); });
  // ==== src/golf/reservation.js ====
  // =====================================================================
  // Coller le courriel de réservation (Francois, 10 décembre 2026) : on colle la confirmation du club ; l'app en tire le terrain,
  // la date, les heures de départ, le prix et la limite d'annulation. L'organisateur vérifie, puis l'invitation est remplie.
  // Tout se lit dans l'app : le courriel n'est envoyé nulle part.
  // =====================================================================
  const MOIS_LUS = { janv: 1, jan: 1, fevr: 2, fev: 2, feb: 2, mars: 3, mar: 3, avril: 4, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aout: 8, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12 };
  const sansAccent = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[  ]/g, ' ').toLowerCase().replace(/[’`]/g, "'");
  // Toutes les dates d'un texte : [{ iso, pos }]. Sans année : la prochaine fois que ce jour arrive.
  function datesLues(texte, auj) {
    const t = sansAccent(texte), out = [], a0 = new Date(auj), mois = 'janvier|janv|january|jan|fevrier|fevr|fev|february|feb|mars|march|mar|avril|avr|april|apr|mai|may|juin|june|jun|juillet|juil|july|jul|aout|august|aug|septembre|september|sept|sep|octobre|october|oct|novembre|november|nov|decembre|december|dec';
    const noMois = m => MOIS_LUS[Object.keys(MOIS_LUS).filter(x => m.startsWith(x)).sort((x, y) => y.length - x.length)[0]];
    const ajout = (a, m, j, pos) => {
      if (!(m >= 1 && m <= 12 && j >= 1 && j <= 31)) return; let an = a;
      if (!an) { an = a0.getFullYear(); if (new Date(an, m - 1, j, 23, 59) < a0) an++; }
      if (new Date(an, m - 1, j).getMonth() !== m - 1) return; out.push({ iso: `${an}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`, pos });
    };
    [
      [/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})\b/g, x => [+x[1], +x[2], +x[3]]],
      [/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d\d)\b/g, x => +x[2] > 12 ? [+x[3], +x[1], +x[2]] : [+x[3], +x[2], +x[1]]],   // jour/mois/année, sauf si c'est impossible
      [new RegExp(`\\b(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(?:de\\s+)?(${mois})\\b\\.?,?(?:\\s+(20\\d\\d))?`, 'g'), x => [+x[3] || 0, noMois(x[2]), +x[1]]],
      [new RegExp(`\\b(${mois})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d|\\s*[:h])(?:,?\\s+(20\\d\\d))?`, 'g'), x => [+x[3] || 0, noMois(x[1]), +x[2]]],
    ].forEach(([e, f]) => { let r; while ((r = e.exec(t))) ajout(...f(r), r.index); });
    return out.sort((x, y) => x.pos - y.pos);
  }
  // Toutes les heures : « 8 h 12 », « 8h », « 13:40 », « 8:12 AM »
  function heuresLues(texte) {
    const t = sansAccent(texte), out = [], e = /(?:^|[^\d:.,$-])(\d{1,2})(?:\s*:\s*(\d\d)(?::\d\d)?\s*(a\.?m\b|p\.?m\b)?|\s*h(?:eures?)?\s*(\d\d)?(?![a-z\d])|\s?(a\.?m\b|p\.?m\b))/g; let r;
    while ((r = e.exec(t))) {
      let h = +r[1]; const m = +(r[2] || r[4] || 0), ap = (r[3] || r[5] || '')[0]; if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
      if (h <= 23 && m <= 59) out.push({ h: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, pos: r.index });
    }
    return out;
  }
  function lireReservation(texte, courses, maintenant) {
    const auj = maintenant || Date.now(), t = sansAccent(texte);
    // Le bout de phrase qui parle d'annulation ne sert qu'à l'annulation ; celui qui dit quand le courriel est parti ne sert à rien
    const bouts = String(texte || '').split(/\n|(?<=[.;!?])\s+(?=[A-ZÉÀ])/), dAnn = b => /annul|cancel|rembours|refund/.test(sansAccent(b)), dEnvoi = b => /^\s*(envoye|sent|received|recu le|reserve le|booked on|commande le|date de reservation|booking date)\b/.test(sansAccent(b));
    const ann = bouts.filter(dAnn).join(' '), corps = bouts.filter(b => !dAnn(b) && !dEnvoi(b)).join('\n'), c0 = sansAccent(corps);
    const dates = datesLues(corps, auj), date = (dates.find(d => d.iso >= isoJour(auj)) || dates[0] || {}).iso || '';
    let hs = heuresLues(corps).filter(x => x.h >= '05:00' && x.h <= '20:30');
    const pres = hs.filter(x => /depart|tee|start|heure/.test(c0.slice(Math.max(0, x.pos - 45), x.pos + 1)) && !/arriv/.test(c0.slice(Math.max(0, x.pos - 30), x.pos + 1))); if (pres.length) hs = pres;
    const heures = [...new Set(hs.map(x => x.h))].sort();
    // Terrain : celui de la liste dont les mots propres sont dans le courriel
    const vides = ['club', 'golf', 'les', 'des', 'centre', 'activites', 'footgolf', 'course'];
    const note = c => { const m = sansAccent(c.name).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !vides.includes(x)), ok = m.filter(x => t.includes(x)).length; return m.length && ok / m.length >= .6 ? ok / m.length + m.length / 100 : 0; };
    const ter = (courses || []).map(c => ({ c, n: note(c) })).filter(x => x.n).sort((a, b) => b.n - a.n)[0];
    const nomLu = ter ? '' : (String(texte).match(/(?:[Cc]lub de golf|[Gg]olf [Cc]lub|[Gg]olf)\s+[A-ZÉÈÀ][\wÀ-ÿ'’-]*(?:[ -][A-ZÉÈÀ0-9][\wÀ-ÿ'’-]*){0,3}/) || String(texte).match(/(?:[A-ZÉÈÀ][\wÀ-ÿ'’-]* ){1,3}Golf(?: Club| Course)?/) || [''])[0];
    const prix = [], ep = /(\d{1,4}(?:[.,]\d{2})?)[ \t]*\$|\$[ \t]*(\d{1,4}(?:[.,]\d{2})?)/g; let r;
    while ((r = ep.exec(t))) { const v = parseFloat(String(r[1] || r[2]).replace(',', '.')); if (v > 0) prix.push({ v, par: /^[^\d$]{0,12}(par (joueur|personne|golfeur)|chacun|\/\s*(joueur|pers|player)|per (player|person|golfer)|each)/.test(t.slice(r.index + r[0].length).split('\n')[0]) || /(par|per) (joueur|personne|player|person)[^\n$]{0,6}$/.test(t.slice(Math.max(0, r.index - 24), r.index)) }); }
    const nj = t.match(/\b(\d{1,2})\s*(?:joueurs?|golfeurs?|players?|golfers?|personnes?)\b/) || t.match(/(?:joueurs|golfeurs|players|golfers|personnes)\s*:?\s*(\d{1,2})\b/);
    const n = nj ? +nj[1] : 0, pp = prix.find(p => p.par), tot = prix.length ? Math.max(...prix.map(p => p.v)) : 0;
    // Annulation : « 24 heures avant », ou une date
    let annule = ''; const av = sansAccent(ann).match(/(\d{1,3})\s*(h\b|heures?|hours?|jours?|days?)/);
    if (av && date) { const ms = new Date(`${date}T${heures[0] || '08:00'}`).getTime() - +av[1] * (/^(j|d)/.test(av[2]) ? 864e5 : 3600e3); annule = isoJour(ms) + 'T' + new Date(ms).toTimeString().slice(0, 5); }
    else if (ann) { const d = datesLues(ann, auj)[0], h = heuresLues(ann)[0]; if (d) annule = `${d.iso}T${h ? h.h : '17:00'}`; }
    return { course: ter ? ter.c.name : '', nomLu, date, heure: heures[0] || '', fin: heures.length > 1 ? heures[heures.length - 1] : '', departs: Math.max(1, heures.length > 1 ? heures.length : Math.ceil((n || 4) / 4)),
      prix: pp ? pp.v : tot && n > 1 && tot > 150 ? Math.round(tot / n * 100) / 100 : tot || '', annule };
  }
  function reservationSheet() {
    lireFormulaire();
    openSheet(`<h3>Coller le courriel de réservation</h3><p class="note">Copie le courriel de confirmation du club et colle-le ici. Il reste dans ton appareil.</p><textarea id="resaTxt" rows="9" aria-label="Le courriel du club"></textarea><div class="row"><button class="btn" type="button" data-lire>Lire le courriel</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-lire]').onclick = () => { const txt = sh.querySelector('#resaTxt').value; if (txt.trim().length < 10) return toast('Colle d’abord le courriel.'); verifierReservation(lireReservation(txt, S.courses)); };
    });
  }
  function verifierReservation(r) {
    const manque = [!r.course && 'le terrain', !r.date && 'la date', !r.heure && 'l’heure'].filter(Boolean);
    openSheet(`<h3>Vérifie avant de continuer</h3>${manque.length ? `<p class="note"><b>Je n’ai pas trouvé ${esc(listeFr(manque))}.</b>${!r.course && r.nomLu ? ` Le courriel parle de « ${esc(r.nomLu)} », qui n’est pas dans ta liste.` : ''}</p>` : '<p class="note">Voici ce que j’ai trouvé.</p>'}
      <div class="org-form"><label>Terrain<select id="rvT"><option value="">Choisir</option>${(S.courses || []).map(c => `<option value="${esc(c.name)}" ${c.name === r.course ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>Date<input type="date" id="rvD" value="${esc(r.date)}"></label><div class="org-2"><label>Premier départ<input type="time" id="rvH" value="${esc(r.heure)}"></label><label>Dernier départ<input type="time" id="rvF" value="${esc(r.fin)}"></label></div>
      <div class="org-2"><label>Foursomes réservés<input type="number" id="rvN" min="1" max="20" inputmode="numeric" value="${r.departs}"></label><label>Prix par joueur ($)<input type="number" id="rvP" min="0" step="0.01" inputmode="decimal" value="${esc(String(r.prix))}"></label></div>
      <label>Annulation possible jusqu’au<input type="datetime-local" id="rvA" value="${esc(r.annule)}"></label></div>
      <div class="row"><button class="btn" type="button" data-ok>Remplir l’invitation</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const v = s => sh.querySelector(s).value; sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = () => {
        const f = S.orgDraft; if (!f) return closeSheet(); if (!v('#rvT') || !v('#rvD') || !v('#rvH')) return toast('Il faut le terrain, la date et l’heure.');
        Object.assign(f, { course: v('#rvT'), dates: [v('#rvD') + 'T' + v('#rvH')], fins: [v('#rvF') > v('#rvH') ? v('#rvF') : ''], departs: Math.max(1, Math.min(20, +v('#rvN') || 1)), prix: Math.max(0, parseFloat(v('#rvP')) || 0), annule: v('#rvA') });
        // La date butoir : avant la limite d'annulation s'il y en a une, sinon avant la partie
        const jeu = new Date(f.dates[0]).getTime(), lim = f.annule ? Math.min(jeu, new Date(f.annule).getTime()) : jeu, dl = new Date(f.deadline + 'T' + f.heure).getTime();
        if (!(dl < lim)) { const b = Math.max(lim - 12 * 3600e3, Math.min(Date.now() + 3600e3, jeu - 3600e3)); f.deadline = isoJour(b); f.heure = new Date(b).toTimeString().slice(0, 5); }
        closeSheet(); render(); toast('L’invitation est remplie. Vérifie, puis envoie-la.');
      };
    });
  }
  // Le prix et la limite d'annulation, sur l'invitation et sur la page de la ronde
  const infosResa = o => [o.prix ? `${fmt$(o.prix)} par joueur` : '', o.annule > Date.now() ? `Annulation jusqu’au ${new Date(o.annule).toLocaleString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}` : ''].filter(Boolean);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-resa]') && S.orgDraft) { e.preventDefault(); reservationSheet(); } });
  // ==== src/golf/ligue.js ====
  // =====================================================================
  // La ligue du club (Francois, 10 décembre 2026) : pour un pro de club. Une page aux couleurs du club, des joueurs importés
  // d'une liste, des soirées avec leurs départs, un absent remplacé même après la publication, et le classement validé à la
  // fin de la soirée. Quatre soirées d'essai. Rangé dans les données du groupe (clé « ligue ») :
  //   { nom, club, coul1, coul2, jeton, net, joueurs: [{ id, nom, h, remp }], soirees: [{ id, date, etat, departs: [{ h, j: [ids] }], scores: { id: n } }], public }
  // etat : 'prevu' → 'publie' → 'valide'. `public` : ce que montre la page du club (ligue.html), sans handicap, avec le prénom
  // et l'initiale seulement ; lue par la fonction ligue_publique(jeton).
  // =====================================================================
  const SOIREES_ESSAI = 4, pointsRang = i => Math.max(1, 10 - i);   // 10 au premier, 9, 8… et 1 point de présence
  const couleurOk = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
  const encreSur = c => { const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return r * .299 + g * .587 + b * .114 > 150 ? '#1c241c' : '#ffffff'; };
  const jLigue = id => (S.ligue.joueurs || []).find(j => j.id === id) || { nom: '?' };
  const idsSoiree = s => s.departs.flatMap(d => d.j);
  const netLigue = (l, so, id) => { const b = +so.scores[id]; return l.net ? b - Math.round((+jLigue(id).h || 0) / 2) : b; };
  // Les points d'une soirée, au score (net ou brut) : les égalités se partagent ; les remplaçants n'en reçoivent pas
  function pointsSoiree(l, so) {
    const reg = idsSoiree(so).filter(id => +(so.scores || {})[id] > 0 && !jLigue(id).remp).map(id => ({ id, n: netLigue(l, so, id) })).sort((a, b) => a.n - b.n), pts = {};
    for (let i = 0; i < reg.length;) {
      let k = i, s = 0; while (k + 1 < reg.length && reg[k + 1].n === reg[i].n) k++;
      for (let x = i; x <= k; x++) s += pointsRang(x);
      for (let x = i; x <= k; x++) pts[reg[x].id] = Math.round(s / (k - i + 1) * 10) / 10;
      i = k + 1;
    }
    return pts;
  }
  function classementLigue(l) {
    const t = {}; (l.joueurs || []).filter(j => !j.remp).forEach(j => { t[j.id] = { id: j.id, nom: j.nom, pts: 0, n: 0 }; });
    (l.soirees || []).filter(s => s.etat === 'valide').forEach(s => Object.entries(pointsSoiree(l, s)).forEach(([id, p]) => { if (t[id]) { t[id].pts = Math.round((t[id].pts + p) * 10) / 10; t[id].n++; } }));
    return Object.values(t).sort((a, b) => b.pts - a.pts || b.n - a.n || a.nom.localeCompare(b.nom, 'fr'));
  }
  const nomCourt = n => { const m = String(n || '').trim().split(/\s+/); return m.length > 1 ? `${m[0]} ${m[m.length - 1][0].toUpperCase()}.` : m[0] || ''; };
  const ptsLigue = p => String(p).replace('.', ',');
  function publicLigue(l) {
    return { nom: l.nom, club: l.club, coul1: l.coul1, coul2: l.coul2, classement: classementLigue(l).map(x => ({ nom: nomCourt(x.nom), pts: x.pts, n: x.n })),
      soirees: (l.soirees || []).filter(s => s.etat !== 'prevu').map(s => ({ date: s.date, etat: s.etat, departs: s.departs.map(d => ({ h: d.h, noms: d.j.map(id => nomCourt(jLigue(id).nom)) })),
        resultats: s.etat !== 'valide' ? [] : Object.entries(pointsSoiree(l, s)).sort((a, b) => b[1] - a[1]).map(([id, x]) => ({ nom: nomCourt(jLigue(id).nom), score: netLigue(l, s, id), pts: x })) })) };
  }
  async function sauverLigue(msg) {
    const l = S.ligue; l.public = publicLigue(l); render();
    try { await Store.ecrireGroupe('ligue', l); if (msg) toast(msg); } catch (e) { toast('Impossible d’enregistrer : ' + e.message); }
  }
  // Une ligne par joueur : « Jean Tremblay, 14,2 » ou « Jean Tremblay;14.2 » (copié d'un tableur)
  function joueursColles(txt) {
    return String(txt || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)(?:[\t;,]+\s*|\s+)(\d{1,2}(?:[.,]\d)?)\s*$/); return m ? { nom: m[1], h: +m[2].replace(',', '.') } : { nom: x.replace(/[\t;,].*$/, ''), h: 0 }; })
      .map(j => ({ nom: j.nom.replace(/[\t;,]+/g, ' ').trim().slice(0, 50), h: Math.min(54, j.h) })).filter(j => j.nom && !/^(nom|name|joueur)/i.test(j.nom));
  }
  const idLigue = () => Math.random().toString(36).slice(2, 9);
  const heurePlus = (h, m) => { const [a, b] = h.split(':').map(Number), t = a * 60 + b + m; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  // Des groupes de quatre ; le reste réparti en groupes de trois plutôt qu'un joueur seul
  function departsLigue(ids, h, pas) {
    const nb = Math.ceil(ids.length / 4), base = Math.floor(ids.length / nb), plus = ids.length % nb; let k = 0;
    return Array.from({ length: nb }, (_, i) => { const t = base + (i < plus ? 1 : 0), j = ids.slice(k, k + t); k += t; return { h: heurePlus(h, i * pas), j }; });
  }
  function vLigue() {
    $('#barTitle').textContent = 'La ligue du club';
    if (S.ligue === undefined) { Store.lireGroupe('ligue', null).then(l => { S.ligue = l; if (S.view === 'ligue') render(); }).catch(() => { S.ligue = null; render(); }); return '<p class="note">Chargement…</p>'; }
    const l = S.ligue, org = canOrganize(), retour = '<button class="btn ghost mr-creer" type="button" data-ligue="retour">‹ Compétition</button>';
    if (!l) return mrTete('La ligue du club', 'Une ligue du soir aux couleurs de ton club : les départs, les remplaçants et le classement.', retour)
      + (org ? `<section class="card org-form"><h2>Créer la ligue</h2><p class="note">L’essai comprend ${SOIREES_ESSAI} soirées.</p><label>Nom de la ligue<input id="lgNom" type="text" maxlength="50" placeholder="ex. Ligue du mardi"></label><label>Nom du club<input id="lgClub" type="text" maxlength="60" placeholder="ex. Club de golf Saint-Césaire"></label>
        <div class="org-2"><label>Couleur principale<input id="lgC1" type="color" value="#14503c"></label><label>Couleur d’accent<input id="lgC2" type="color" value="#e0a030"></label></div><label class="org-coche"><input type="checkbox" id="lgNet" checked> Classement au net (la moitié du handicap, pour 9 trous)</label>
        <div class="row"><button class="btn" type="button" data-ligue="creer">Créer la ligue</button></div></section>` : '<section class="card"><p class="note">Ton organisateur n’a pas de ligue pour l’instant.</p></section>');
    const c1 = couleurOk(l.coul1, '#14503c'), c2 = couleurOk(l.coul2, '#e0a030'), cl = classementLigue(l), so = l.soirees || [], sel = so.find(x => x.id === S.ligueSoir), moi = mesNoms(Store.gid), reg = l.joueurs.filter(j => !j.remp);
    const tete = `<section class="ligue-tete" style="background:${c1};color:${encreSur(c1)};border-color:${c2}"><small>${esc(l.club)}</small><h2>${esc(l.nom)}</h2><p>${so.filter(x => x.etat === 'valide').length} / ${SOIREES_ESSAI} soirées jouées · ${reg.length} joueurs</p></section>`;
    if (sel && (org || sel.etat !== 'prevu')) return mrTete('La ligue du club', '', '<button class="btn ghost mr-creer" type="button" data-ligue="liste">‹ La ligue</button>') + tete + soireeHtml(l, sel, org);
    return mrTete('La ligue du club', '', retour + (org ? '<button class="btn mr-creer" type="button" data-ligue="partager">Partager la page</button>' : '')) + tete
      + blocCarte('Les soirées', (so.length ? `<ul class="ar-liste">${so.map(s => `<li><span class="ar-nom">${esc(jourTxt(s.date))}<small>${s.etat === 'valide' ? 'Classement validé' : s.etat === 'publie' ? 'Départs publiés' : 'En préparation'} · ${idsSoiree(s).length} joueurs</small></span>${org || s.etat !== 'prevu' ? `<button class="btn ghost small" type="button" data-ligue-soir="${s.id}">Ouvrir</button>` : ''}</li>`).join('')}</ul>` : '<p class="note">Aucune soirée pour l’instant.</p>')
        + (!org ? '' : so.length >= SOIREES_ESSAI ? `<p class="note"><b>Les ${SOIREES_ESSAI} soirées d’essai sont créées.</b> Pour continuer la saison, écris-nous avec l’ampoule 💡.</p>` : reg.length < 2 ? '<p class="note">Importe d’abord tes joueurs, plus bas.</p>'
          : `<div class="org-form"><div class="org-2"><label>Date<input id="lgDate" type="date" min="${isoJour(Date.now())}"></label><label>Premier départ<input id="lgH" type="time" value="17:00"></label></div><div class="org-2"><label>Minutes entre les départs<input id="lgInt" type="number" min="5" max="20" inputmode="numeric" value="9"></label><label>Former les groupes<select id="lgTri"><option value="hasard">Au hasard</option><option value="rang">Selon le classement</option></select></label></div><div class="row"><button class="btn small" type="button" data-ligue="soiree">Préparer la soirée</button></div></div>`))
      + blocCarte('Le classement', cl.length ? `<ol class="ar-liste">${cl.map((x, i) => ligneAr(i + 1, esc(x.nom) + (moi.includes(normGang(x.nom)) ? ' (toi)' : ''), `${x.n} soirée${x.n > 1 ? 's' : ''}`, ptsLigue(x.pts))).join('')}</ol><p class="note">Chaque soirée : 10 points au premier, 9 au deuxième, jusqu’à 1 point. Les égalités se partagent.</p>` : '<p class="note">Aucun joueur pour l’instant.</p>')
      + (org ? `<section class="card org-form"><h2>Les joueurs</h2><p class="note">Colle ta liste, un joueur par ligne : le nom, puis son handicap. Tu peux la copier d’un tableur.</p><textarea id="lgListe" rows="6" aria-label="Liste des joueurs" placeholder="Jean Tremblay, 14&#10;Luc Gagnon, 9,5"></textarea><div class="row"><button class="btn small" type="button" data-ligue="importer">Importer</button></div>
        ${l.joueurs.length ? `<details><summary>${l.joueurs.length} joueur${l.joueurs.length > 1 ? 's' : ''} dans la liste</summary><ul class="ar-liste">${l.joueurs.map(j => `<li><span class="ar-nom">${esc(j.nom)}<small>${j.remp ? 'Remplaçant · ' : ''}handicap ${ptsLigue(j.h)}</small></span><button class="linkbtn" type="button" data-ligue-joueur="${j.id}">Retirer</button></li>`).join('')}</ul></details>` : ''}</section>` : '');
  }
  function soireeHtml(l, s, org) {
    const pts = s.etat === 'valide' ? pointsSoiree(l, s) : {}, sc = s.scores || {}, tous = idsSoiree(s), saisie = org && s.etat === 'publie';
    const joueur = id => { const j = jLigue(id); return `<li><span>${esc(j.nom)}${j.remp ? ' <small>remplaçant</small>' : ''}</span>${saisie ? `<input type="number" inputmode="numeric" min="18" max="120" data-ligue-score="${id}" value="${sc[id] || ''}" aria-label="Score de ${esc(j.nom)}">` : s.etat === 'valide' && sc[id] ? `<b>${sc[id]}${l.net ? ` (${netLigue(l, s, id)} net)` : ''}${pts[id] ? ` · ${ptsLigue(pts[id])} pts` : ''}</b>` : ''}${org && s.etat !== 'valide' ? `<button class="linkbtn" type="button" data-ligue-absent="${id}">Absent</button>` : ''}</li>`; };
    return `<section class="card"><h2>${esc(jourTxt(s.date))}</h2><p class="note">${s.etat === 'prevu' ? 'En préparation : les joueurs ne voient pas encore les départs.' : s.etat === 'publie' ? (org ? 'Les départs sont publiés. Entre les scores (9 trous, au brut), puis valide le classement.' : 'Les départs sont publiés.') : 'Le classement de cette soirée est validé.'}</p>
      <div class="ligue-departs">${s.departs.map(d => `<div class="ligue-dep"><b>${esc(d.h)}</b><ul>${d.j.map(joueur).join('')}</ul></div>`).join('')}</div>
      ${!org ? '' : `<div class="row">${s.etat === 'prevu' ? '<button class="btn" type="button" data-ligue="publier">Publier les départs</button><button class="btn ghost small" type="button" data-ligue="supprimer">Supprimer</button>' : s.etat === 'publie' ? `<button class="btn" type="button" data-ligue="valider">Valider le classement (${tous.filter(id => sc[id] > 0).length} / ${tous.length})</button>` : '<button class="btn ghost small" type="button" data-ligue="rouvrir">Corriger les scores</button>'}</div>`}</section>`;
  }
  // Un absent : un autre joueur de la ligue, un remplaçant (nouveau nom), ou personne
  function absentSheet(s, id) {
    const l = S.ligue, pris = new Set(idsSoiree(s)), libres = l.joueurs.filter(j => !pris.has(j.id));
    openSheet(`<h3>${esc(jLigue(id).nom)} est absent</h3><p class="note">Qui prend sa place?</p>${libres.length ? `<div class="row">${libres.map(j => `<button class="btn ghost small" type="button" data-rempl="${j.id}">${esc(j.nom)}</button>`).join('')}</div>` : ''}
      <div class="org-form"><div class="org-2"><label>Un autre remplaçant<input id="lgR" type="text" maxlength="50" placeholder="Son nom"></label><label>Handicap<input id="lgRh" type="number" min="0" max="54" step="0.1" inputmode="decimal"></label></div></div>
      <div class="row"><button class="btn small" type="button" data-nouveau>Remplacer</button><button class="btn ghost small" type="button" data-personne>Laisser la place vide</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const mettre = n => { s.departs.forEach(d => { d.j = d.j.flatMap(x => x === id ? (n ? [n] : []) : [x]); }); s.departs = s.departs.filter(d => d.j.length); if (s.scores) delete s.scores[id]; closeSheet(); sauverLigue(s.etat === 'publie' ? 'C’est changé, et la page de la ligue aussi.' : 'C’est changé.'); };
      sh.querySelectorAll('[data-rempl]').forEach(b => { b.onclick = () => mettre(b.dataset.rempl); });
      sh.querySelector('[data-nouveau]').onclick = () => { const nom = sh.querySelector('#lgR').value.trim(); if (!nom) return toast('Écris le nom du remplaçant.'); const j = { id: idLigue(), nom, h: Math.max(0, +sh.querySelector('#lgRh').value || 0), remp: true }; l.joueurs.push(j); mettre(j.id); };
      sh.querySelector('[data-personne]').onclick = () => mettre(''); sh.querySelector('[data-close]').onclick = closeSheet;
    });
  }
  function lireScoresLigue(s) { s.scores = s.scores || {}; document.querySelectorAll('[data-ligue-score]').forEach(i => { const v = parseInt(i.value, 10); if (v > 0) s.scores[i.dataset.ligueScore] = v; else delete s.scores[i.dataset.ligueScore]; }); }
  document.addEventListener('change', e => {
    if (S.view !== 'ligue' || !e.target.dataset || !e.target.dataset.ligueScore) return; const s = S.ligue.soirees.find(x => x.id === S.ligueSoir); if (!s) return; lireScoresLigue(s);
    const b = document.querySelector('[data-ligue="valider"]'), t = idsSoiree(s); if (b) b.textContent = `Valider le classement (${t.filter(id => s.scores[id] > 0).length} / ${t.length})`;
    clearTimeout(vLigue.t); vLigue.t = setTimeout(() => Store.ecrireGroupe('ligue', S.ligue).catch(() => toast('Score pas enregistré : vérifie ta connexion.')), 700);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-ligue-ouvrir]')) { go('ligue', { ligue: undefined, ligueSoir: null }); return; }
    if (S.view !== 'ligue') return;
    const l = S.ligue, s = l && (l.soirees || []).find(x => x.id === S.ligueSoir);
    const so = e.target.closest('[data-ligue-soir]'); if (so) { S.ligueSoir = so.dataset.ligueSoir; render(); window.scrollTo(0, 0); return; }
    const ab = e.target.closest('[data-ligue-absent]'); if (ab && s) { lireScoresLigue(s); absentSheet(s, ab.dataset.ligueAbsent); return; }
    const jo = e.target.closest('[data-ligue-joueur]'); if (jo) { const id = jo.dataset.ligueJoueur; if (l.soirees.some(x => idsSoiree(x).includes(id))) return toast('Ce joueur est dans une soirée : marque-le absent plutôt.'); l.joueurs = l.joueurs.filter(j => j.id !== id); sauverLigue('Joueur retiré.'); return; }
    const b = e.target.closest('[data-ligue]'); if (!b) return; const a = b.dataset.ligue;
    if (a === 'retour') { go('live', { histTab: 'comps' }); return; }
    if (a === 'liste') { S.ligueSoir = null; render(); return; }
    if (!canOrganize()) return;
    if (a === 'creer') {
      const nom = $('#lgNom').value.trim(), club = $('#lgClub').value.trim(); if (!nom || !club) return toast('Écris le nom de la ligue et du club.');
      const h = crypto.getRandomValues(new Uint8Array(12));
      S.ligue = { nom, club, coul1: couleurOk($('#lgC1').value, '#14503c'), coul2: couleurOk($('#lgC2').value, '#e0a030'), net: $('#lgNet').checked, jeton: [...h].map(x => x.toString(16).padStart(2, '0')).join(''), joueurs: [], soirees: [], creeLe: Date.now() }; sauverLigue('La ligue est créée. Importe tes joueurs.');
    } else if (a === 'importer') {
      const n = joueursColles($('#lgListe').value); if (!n.length) return toast('Colle d’abord ta liste de joueurs.'); let aj = 0, maj = 0;
      n.forEach(x => { const d = l.joueurs.find(j => normGang(j.nom) === normGang(x.nom)); if (d) { d.h = x.h; d.remp = false; maj++; } else { l.joueurs.push({ id: idLigue(), ...x }); aj++; } });
      sauverLigue(`${aj} joueur${aj > 1 ? 's' : ''} ajouté${aj > 1 ? 's' : ''}${maj ? `, ${maj} mis à jour` : ''}.`);
    } else if (a === 'soiree') {
      const date = $('#lgDate').value; if (!date) return toast('Choisis la date.'); if (l.soirees.length >= SOIREES_ESSAI) return;
      const cl = classementLigue(l).map(x => x.id), ids = $('#lgTri').value === 'rang' ? cl : cl.map(id => [Math.random(), id]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
      const x = { id: idLigue(), date, etat: 'prevu', departs: departsLigue(ids, $('#lgH').value || '17:00', Math.max(5, Math.min(20, +$('#lgInt').value || 9))), scores: {} };
      l.soirees.push(x); l.soirees.sort((p, q) => p.date.localeCompare(q.date)); S.ligueSoir = x.id; sauverLigue('La soirée est prête. Vérifie, puis publie.');
    } else if (a === 'publier' && s) { s.etat = 'publie'; sauverLigue('Les départs sont publiés.'); Push.notify({ title: l.nom, body: `Les départs du ${jourTxt(s.date)} sont publiés.`, url: './', tag: 'ligue-' + s.id }); }
    else if (a === 'supprimer' && s) { l.soirees = l.soirees.filter(x => x !== s); S.ligueSoir = null; sauverLigue('Soirée supprimée.'); }
    else if (a === 'valider' && s) {
      lireScoresLigue(s); const t = idsSoiree(s), n = t.filter(id => s.scores[id] > 0).length; if (!n) return toast('Entre au moins un score.');
      const f = () => { s.etat = 'valide'; sauverLigue('Le classement est validé.'); };
      if (n === t.length) return f();
      openSheet(`<h3>Il manque ${t.length - n} score${t.length - n > 1 ? 's' : ''}</h3><p class="note">Ceux qui n’ont pas de score ne reçoivent pas de points ce soir.</p><div class="row"><button class="btn" data-ok type="button">Valider quand même</button><button class="btn ghost small" data-close type="button">Revenir</button></div>`, sh => { sh.querySelector('[data-ok]').onclick = () => { closeSheet(); f(); }; sh.querySelector('[data-close]').onclick = closeSheet; });
    } else if (a === 'rouvrir' && s) { s.etat = 'publie'; sauverLigue(); }
    else if (a === 'partager') partagerTexte(l.nom, `${l.nom} – ${l.club}\nLes départs, les résultats et le classement : ${new URL('ligue.html?l=' + l.jeton, location.href).href}`);
  });
  // ==== src/golf/souvenirs.js ====
  // =====================================================================
  // Photos et notes d'une partie (demande de Francois, 5 décembre 2026) : pendant la partie, une photo avec sa légende
  // (ex. un trou d'un coup) ou une note. Tous les joueurs du groupe les voient ; elles restent avec la partie (Résultats).
  // Table souvenirs (à part de la carte de pointage, pour que les photos n'alourdissent pas l'enregistrement des scores) :
  // { id, group_id, partie_id, auteur_uid, data: { type: 'photo'|'note', image, texte, auteur, trou, at } }.
  // Lire et ajouter : les membres du groupe ; effacer : l'auteur ou l'organisateur.
  // =====================================================================
  const Souvenirs = {
    async lister(pid) {
      if (Store.mode === 'cloud') {
        const r = await Store.sb.from('souvenirs').select('id, auteur_uid, data').eq('partie_id', pid).order('created_at', { ascending: false });
        if (r.error) throw r.error; return (r.data || []).map(x => ({ ...(x.data || {}), id: x.id, auteurUid: x.auteur_uid }));
      }
      return (ls.get('fanion.souvenirs', {})[pid] || []).slice().reverse();
    },
    async ajouter(g, data) {
      const id = 'sv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      if (Store.mode === 'cloud') { const r = await Store.sb.from('souvenirs').insert({ id, group_id: g.groupId || Store.gid, partie_id: g.id, data }); if (r.error) throw r.error; return; }
      const all = ls.get('fanion.souvenirs', {}); (all[g.id] = all[g.id] || []).push({ ...data, id, auteurUid: Store.uid }); ls.set('fanion.souvenirs', all);
    },
    async effacer(pid, id) {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('souvenirs').delete().eq('id', id); if (r.error) throw r.error; return; }
      const all = ls.get('fanion.souvenirs', {}); all[pid] = (all[pid] || []).filter(x => x.id !== id); ls.set('fanion.souvenirs', all);
    },
  };
  // Photo : au plus 1200 px de côté, en JPEG (une centaine de Ko)
  function imageSouvenir(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  // Chargées à l'ouverture de la partie, puis au plus aux 30 secondes (les autres joueurs en ajoutent aussi)
  function chargerSouvenirs(g, force) {
    const sv = S.souv;
    if (sv && sv.pid === g.id && (sv.charge || (!force && Date.now() - sv.t < 30000))) return;
    S.souv = { pid: g.id, list: sv && sv.pid === g.id ? sv.list : null, t: Date.now(), charge: true };
    Souvenirs.lister(g.id).then(l => { if (S.souv.pid !== g.id) return; S.souv.list = l; S.souv.t = Date.now(); S.souv.charge = false; if (S.view === 'game') render(); })
      .catch(() => { if (S.souv.pid !== g.id) return; S.souv.list = S.souv.list || []; S.souv.charge = false; S.souv.erreur = true; if (S.view === 'game') render(); });
  }
  const peutAjouterSouvenir = () => !Store.needLogin && (Store.mode !== 'cloud' || !!Store.uid);
  function souvenirsHtml(g) {
    if (!g || !g.id) return '';
    chargerSouvenirs(g);
    const l = S.souv && S.souv.pid === g.id ? S.souv.list : null;
    const heure = t => new Date(t).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/(\d+):(\d+)/, '$1 h $2');
    const peutEffacer = x => x.auteurUid === Store.uid || canOrganize();
    const item = x => `<div class="sv-item">
        ${x.type === 'photo' && x.image ? `<button class="sv-photo" type="button" data-sv-voir="${esc(x.id)}"><img src="${esc(x.image)}" alt="${esc(x.texte || 'Photo de la partie')}" loading="lazy"></button>` : ''}
        ${x.texte ? `<p class="sv-texte">${esc(x.texte)}</p>` : ''}
        <p class="sv-qui">${esc(x.auteur || '')}${x.trou ? ` · trou ${esc(String(x.trou))}` : ''} · ${esc(heure(x.at || Date.now()))}
          ${peutEffacer(x) ? ` · <button class="linkbtn" type="button" data-sv-effacer="${esc(x.id)}">${S.svConfirme === x.id ? 'Confirmer ?' : 'Effacer'}</button>` : ''}</p></div>`;
    return `<section class="card sv-bloc"><h2>Photos et notes</h2>
      ${peutAjouterSouvenir() ? `<div class="row sv-boutons"><label class="btn small sv-btn">📷 Photo<input type="file" id="svPhoto" accept="image/*" hidden></label><button class="btn ghost small" type="button" data-sv-note>✏️ Note</button></div>` : ''}
      ${l == null ? '<p class="note">Chargement…</p>' : l.length ? `<div class="sv-liste">${l.map(item).join('')}</div>` : '<p class="note">Un trou d’un coup, une belle vue, un fou rire ? Ajoute une photo avec sa légende, ou une note. Tous les joueurs la voient.</p>'}
    </section>`;
  }
  function auteurSouvenir(g) { return Store.nom || monNomDans(g.groupId) || ls.get('pelland.me', '') || ''; }
  // La feuille pour la légende (photo) ou le texte (note), avec le trou en cours déjà choisi
  function feuilleSouvenir(g, image) {
    const n = (g.course && g.course.holes || []).length || 18, h = g.currentHole || '';
    openSheet(`<h3>${image ? 'Ajouter la photo' : 'Ajouter une note'}</h3>
      ${image ? `<img class="sv-apercu" src="${esc(image)}" alt="">` : ''}
      <label>${image ? 'Légende' : 'Note'}<textarea id="svTexte" rows="${image ? 2 : 4}" placeholder="${image ? 'ex. Trou d’un coup de Daniel !' : 'ex. Vent fort de face au 12.'}"></textarea></label>
      <label>Trou<select id="svTrou"><option value="">—</option>${Array.from({ length: n }, (_, i) => i + 1).map(k => `<option value="${k}" ${k === h ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <div class="row"><button class="btn small" type="button" id="svGo">Ajouter</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      const go = sh.querySelector('#svGo');
      go.onclick = async () => {
        const texte = sh.querySelector('#svTexte').value.trim(), trou = +sh.querySelector('#svTrou').value || null;
        if (!image && !texte) return toast('Écris la note.');
        go.disabled = true;
        try { await Souvenirs.ajouter(g, { type: image ? 'photo' : 'note', ...(image ? { image } : {}), texte, trou, auteur: auteurSouvenir(g), at: Date.now() });
          closeSheet(); toast(image ? 'Photo ajoutée.' : 'Note ajoutée.'); chargerSouvenirs(g, true); }
        catch (e) { go.disabled = false; toast('Impossible d’ajouter : ' + (e.message || e)); }
      };
      setTimeout(() => { const t = sh.querySelector('#svTexte'); if (t) t.focus(); }, 50);
    });
  }
  document.addEventListener('click', e => {
    if (S.view !== 'game' || !e.target.closest || !S.game) return;
    const g = S.game;
    if (e.target.closest('[data-sv-note]')) { feuilleSouvenir(g, ''); return; }
    const v = e.target.closest('[data-sv-voir]'); if (v) { const x = ((S.souv || {}).list || []).find(y => y.id === v.dataset.svVoir); if (x) openSheet(`<img class="sv-grande" src="${esc(x.image)}" alt="">${x.texte ? `<p>${esc(x.texte)}</p>` : ''}<div class="row"><button class="btn ghost small" type="button" data-close>Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; }); return; }
    const ef = e.target.closest('[data-sv-effacer]'); if (ef) { const id = ef.dataset.svEffacer;
      if (S.svConfirme !== id) { S.svConfirme = id; render(); return; }
      S.svConfirme = null; Souvenirs.effacer(g.id, id).then(() => { toast('Effacé.'); chargerSouvenirs(g, true); }).catch(er => toast('Impossible d’effacer : ' + (er.message || er))); }
  });
  document.addEventListener('change', async e => {
    if (S.view !== 'game' || !e.target || e.target.id !== 'svPhoto' || !S.game) return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const image = await imageSouvenir(f); e.target.value = '';
    if (!image) return toast('Cette image ne s’ouvre pas.');
    feuilleSouvenir(S.game, image);
  });
  // ==== src/golf/faire-connaitre.js ====
  // =====================================================================
  // Faire connaître Le Fanion à la fin d'une ronde (brief UI v2, décision de Francois, 6 décembre 2026 : choix A).
  // Remplace le bouton général « Inviter » : quand une partie où je joue est terminée, une fenêtre demande les noms ;
  // Samuel prépare un texto pour chacun (prénom, une phrase, le lien), que la personne envoie elle-même de son téléphone :
  // « Ouvrir Messages » au téléphone, « Copier le texto » sur ordinateur et iPad. L'app n'envoie rien elle-même.
  // Une fois par partie, au plus une fois par semaine ; « Pas maintenant » attend aussi une semaine.
  // =====================================================================
  const LIEN_CONNAITRE = 'https://lefanion.ai';
  const texteConnaitre = (nom, moi) => `Salut ${String(nom).trim().split(' ')[0]}! Je joue au golf avec Le Fanion : Samuel tient le pointage et calcule qui doit quoi au 19e. Essaie-le : ${LIEN_CONNAITRE}${moi ? '\n— ' + moi : ''}`;
  const auTelephone = () => /iPhone|iPod|Android/i.test(navigator.userAgent);

  // Appelé à l'affichage d'une partie : montre la fenêtre si c'est le bon moment
  function faireConnaitreAuBesoin(g) {
    if (!g || g.status !== 'terminée' || Store.needLogin || S.sansCompte) return '';
    const moi = L.norm(ls.get('pelland.me', '') || ''); if (!moi || !(g.players || []).some(p => L.norm(p.name || '') === moi)) return '';
    if (Date.now() - (g.finishedAt || g.createdAt || 0) > 3 * 864e5) return '';
    const vus = ls.get('fanion.connaitre.vus', []) || [];
    if (vus.includes(g.id) || (+ls.get('fanion.connaitre.pause', 0) || 0) > Date.now() || S.connaitreOuvert) return '';
    S.connaitreOuvert = true;
    setTimeout(() => { if (S.view === 'game' && S.game && S.game.id === g.id && $('#sheetWrap').hidden) fenetreConnaitre(g, []); else S.connaitreOuvert = false; }, 1200);
    return '';
  }
  function finConnaitre(g) {
    ls.set('fanion.connaitre.vus', [g.id, ...(ls.get('fanion.connaitre.vus', []) || [])].slice(0, 50));
    ls.set('fanion.connaitre.pause', Date.now() + 7 * 864e5);
    S.connaitreOuvert = false; closeSheet();
  }
  function fenetreConnaitre(g, noms) {
    openSheet(`<div class="samuel-dit"><img src="samuel.webp" alt="" width="44" height="44" onerror="this.remove()"><p>Belle ronde! Vous voulez faire connaître Le Fanion ? Dites-moi le nom des personnes à qui vous aimeriez le faire découvrir.</p></div>
      <div class="row" style="flex-wrap:nowrap"><input id="fcNom" type="text" autocapitalize="words" placeholder="Nom (ex. Julie Tremblay)" style="flex:1"><button class="btn small" id="fcAjout" type="button">Ajouter</button></div>
      ${noms.length ? `<div class="chips">${noms.map((n, k) => `<button class="chip alt" type="button" data-fc-retirer="${k}" aria-label="Retirer ${esc(n)}">${esc(n)} ×</button>`).join('')}</div>` : ''}
      <div class="row"><button class="btn" id="fcSuite" type="button" ${noms.length ? '' : 'disabled'}>Continuer</button><button class="btn ghost small" id="fcPlusTard" type="button">Pas maintenant</button></div>`, sh => {
      const lire = () => { const i = sh.querySelector('#fcNom'), v = i.value.trim(); if (v) noms = noms.concat(v); return noms; };
      sh.querySelector('#fcAjout').onclick = () => fenetreConnaitre(g, lire());
      sh.querySelector('#fcNom').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fenetreConnaitre(g, lire()); } };
      sh.querySelectorAll('[data-fc-retirer]').forEach(b => b.onclick = () => fenetreConnaitre(g, noms.filter((x, k) => k !== +b.dataset.fcRetirer)));
      sh.querySelector('#fcSuite').onclick = () => { lire(); if (noms.length) textosConnaitre(g, noms, []); };
      sh.querySelector('#fcPlusTard').onclick = () => finConnaitre(g);
      setTimeout(() => { const i = sh.querySelector('#fcNom'); if (i && !auTelephone()) i.focus(); }, 50);
    });
  }
  function textosConnaitre(g, noms, faits) {
    const tel = auTelephone(), moi = ls.get('pelland.me', '') || Store.nom || '';
    openSheet(`<div class="samuel-dit"><img src="samuel.webp" alt="" width="44" height="44" onerror="this.remove()"><p>Voici ${noms.length > 1 ? 'les textos' : 'le texto'}. ${tel ? 'Touchez « Ouvrir Messages » : le texte est déjà écrit, vous choisissez la personne et vous envoyez.' : 'Copiez-le et envoyez-le de votre téléphone.'}</p></div>
      ${noms.map((n, k) => `<div class="fc-texto"><div class="fc-texto-h"><b>${esc(n)}</b>${faits.includes(k) ? `<span class="org-prep">${tel ? 'Ouvert dans Messages' : 'Copié'}</span>` : ''}</div>
        <p>${esc(texteConnaitre(n, moi))}</p><button class="btn small" type="button" data-fc-texto="${k}">${tel ? 'Ouvrir Messages' : 'Copier le texto'}</button></div>`).join('')}
      <p class="note">Le Fanion n’envoie rien lui-même : c’est vous qui envoyez, de votre numéro.</p>
      <div class="row"><button class="btn" id="fcFini" type="button">Terminé</button></div>`, sh => {
      sh.querySelector('#fcFini').onclick = () => finConnaitre(g);
      sh.querySelectorAll('[data-fc-texto]').forEach(b => b.onclick = async () => {
        const k = +b.dataset.fcTexto, txt = texteConnaitre(noms[k], moi);
        if (tel) openSmsApp([], txt);
        else { try { await navigator.clipboard.writeText(txt); toast('Texto copié.'); } catch (e) { toast('Copie impossible : sélectionnez le texte à la main.'); } }
        textosConnaitre(g, noms, faits.includes(k) ? faits : faits.concat(k));
      });
    });
  }
  // ==== src/golf/appareil.js ====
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
  // ==== src/golf/module.js ====
  // =====================================================================
  // Le module golf, vu du tronc commun : écrans, navigation, données au démarrage, liens d'ouverture
  // =====================================================================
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
  const MODULE = {
    offreSansCompte: true,
    // Réglages du Fanion : le profil de golfeur (index, tertre, terrain principal, photo, carte de membre), qui
    // s'ouvrait par le bouton « Profil » de l'en-tête avant le menu commun (brief UI v2, 6 décembre 2026)
    // Profil = mon profil de golfeur, directement dans Réglages (Francois, 7 décembre 2026) ; la carte commune « Mon profil » est cachée (styles.css)
    reglagesPropres: () => { const b = $('#barTitle'), t = b && b.textContent, h = vProfil(); if (b) b.textContent = t; return `<div class="pf-reglages">${h}</div>`; },
    vues: { home: vHome, jeux: vJeux, jeuEdit: vJeuEdit, quatuors: vQuatuors, setup: vSetup, game: () => (S.game && S.game.status === 'terminée' ? partieTete(S.game) + resumePartie(S.game) : '') + vGame() + (S.game ? correctionsHtml(S.game) : '') + souvenirsHtml(S.game) + faireConnaitreAuBesoin(S.game), join: vJoin, history: vHistory, live: vHistory, comps: vComps, compOrg: vCompOrg, compEdit: vCompEdit, comp: vComp, compTv: vCompTv, regles: vRegles, etiquette: vEtiquette, academie: vAcademie, labo: vLabo, apprendre: vApprendre, histoire: vHistoire, offre: vOffreGolf, voyages: vVoyages, saison: vSaison, dispos: vDispos, ligue: vLigue, profil: vProfil, argent: vArgent, listes: vListes, vitrineOrg: vVitrineOrg, vitrinePlus: vVitrinePlus, forfaits: vForfaits },
    // Première visite sans compte : une phrase devient une partie, des invitations et une carte de pointage (essai.js)
    essai: essaiGolf,
    // L'app selon l'appareil (appareil.js) : onglets, liste des parties (iPad paysage), détails de la partie (ordinateur)
    onglets: ONGLETS_GOLF, liste: listeGolf, detail: detailGolf, menu: menuGolf,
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
      if (view === 'players') Promise.all([Store.listGames().catch(() => S.historyList || []), Store.listOffres().catch(() => S.offres || [])]).then(([l, o]) => { S.historyList = l; S.offres = o; if (S.view === 'players') render(); });
      if (view === 'labo') S.laboList = null;
      if (view === 'listes') { S.profil = null; S.pfConfirme = null; S.listes = null; S.listeDraft = null; S.liConfirme = null; S.liAnnG = null; S.liSel = null; S.liTab = S.liTab || 'encours'; }
      if (view === 'profil' || view === 'compte') { S.profil = null; S.profilForm = null; S.pfConfirme = null; }   // le profil de golfeur est aussi dans Réglages
      if (view === 'voyages') { S.voyages = null; S.historyList = null; S.voyageEdit = null; }
      if (view === 'setup') { setHeard('Touchez le micro et dites les joueurs et leurs index.'); setReply(''); }
      if (view === 'game') { setHeard('Appuyez sur le micro et parlez.'); setReply(''); }
    },
    // Bouton retour : vrai si le module s'en occupe (sinon : accueil)
    retour() {
      // Sur ordinateur, ces écrans sont dans le menu de gauche : le retour va à l'accueil ; ailleurs, à la page Apprendre (l'étiquette : aux Règles)
      if (['regles', 'etiquette', 'academie', 'labo', 'histoire'].includes(S.view) && !matchMedia('(min-width: 1100px)').matches) go(S.view === 'etiquette' ? 'regles' : 'apprendre');
      else if (S.view === 'quatuors' && (S.rondeSel || S.rondeTab || (S.orgDraft && !S.orgDraft.comp))) { S.rondeSel = null; S.rondeTab = null; S.orgDraft = null; render(); }   // dossier d'une ronde → accueil de Ronde
      else if (S.view === 'listes' && (S.liSel || S.listeDraft)) { if (S.listeDraft) S.listeDraft = null; else S.liSel = null; render(); }   // page d'un pari → la liste des paris
      else if (S.view === 'compTv') go('comp');
      else if (S.view === 'comp' && S.compMatch) { S.compMatch = null; render(); }
      else if (S.view === 'comp') go('comps');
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
    reglagesTete: () => { const g = (S.acctGroups || []).filter(x => !x.archived).length, f = modeBeta() || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
      return mrTete('Réglages', 'Votre profil de golfeur, votre forfait, vos factures et vos données.', '')
        + mrMoi('Mon compte Le Fanion', [[SPORT.ouvert ? 'Gratuit' : NF(f) || NF('gratuit'), 'forfait', f !== 'gratuit'], [g, `groupe${g > 1 ? 's' : ''}`]], ''); },
    joueursTete: banque => { const n = S.players.length, sans = S.players.filter(p => !hasAccepted(p)).length, nom = (curGroup() || {}).name || 'Mon groupe';
      return mrTete('Mes joueurs', 'Seuls les actifs reçoivent vos invitations. <span class="sans-compte">En rouge</span> : le joueur n’a pas encore créé son compte.', '<button class="btn mr-creer" data-ajoutj type="button" aria-label="Ajouter un joueur">＋ Ajouter un joueur</button>')
        + mrBande(nom, 'Mon groupe', [[`${n} / ${planOf().max}`, `actif${n > 1 ? 's' : ''}`], [Math.max(0, banque - n), `inactif${banque - n > 1 ? 's' : ''}`], [sans, 'sans compte', sans > 0]]); },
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
  // ==== src/commun/demarrage.js ====

  // =====================================================================
  // Démarrage
  // =====================================================================
  $('#back').onclick = () => { if (!MODULE.retour()) go('home'); };

  $('#acctBtn').onclick = () => { if (S.view !== 'compte') go('compte'); };
  $('#micBtn').onclick = () => Voice.ptt();
  $('#wakeBtn').onclick = () => Voice.setWake(!Voice.wake);
  $('#typeForm').onsubmit = e => { e.preventDefault(); const t = $('#typeInput').value.trim(); if (t) { $('#typeInput').value = ''; MODULE.phrase(t); } };
  $('#typeInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#typeForm').requestSubmit(); } });
  Voice.onText = text => MODULE.phrase(text);
  if ('speechSynthesis' in window) speechSynthesis.getVoices();

  // Réseau perdu / retrouvé : on l'indique ; les scores en attente partent au retour du réseau (Store.flush)
  window.addEventListener('offline', () => { render(); toast('Hors ligne : les scores sont gardés et seront envoyés au retour du réseau.'); });
  window.addEventListener('online', () => { render(); toast('Réseau retrouvé : scores envoyés.'); });
  (function captureRef() {
    const r = new URLSearchParams(location.search).get('ref');
    if (r && /^[a-z0-9_-]{2,60}$/i.test(r)) ls.set('pelland.ref', { code: r, until: Date.now() + 90 * 864e5 });
  })();
  (async function start() {
    $('#view').innerHTML = '<p class="note">Démarrage…</p>';
    gabaritMenus();   // menu latéral et onglets remplis tout de suite, avant que le compte réponde
    // Aperçu demandé par une console (ex. une animation à approuver) : le module l'affiche seul, sans connexion
    if (MODULE.apercu && MODULE.apercu(new URLSearchParams(location.search))) return;
    // Retour de connexion (compte.letabli.ai) : à noter avant Store.init, qui enlève le code de l'adresse
    const retour = !!(window.HoldingAI && HoldingAI.estRetour && HoldingAI.estRetour());
    await Store.init();
    if (Store.redirecting) { $('#view').innerHTML = '<p class="note">Philippe te reconnaît…</p>'; return; }
    // Avec un compte, sur téléphone, l'app s'utilise depuis l'écran d'accueil (règle de L'Établi, installer.js).
    // Exceptions : le retour de connexion et les liens reçus par des invités (partie, invitation, dates, soirée).
    if (Store.mode === 'cloud' && Store.uid && window.Installer && !Installer.verifier({ ...reglagesInstaller(), exception: retour || lienInvite() })) {
      $('#view').innerHTML = ''; return;
    }
    // Question à Samuel demandée avant d'avoir un compte (essai) : sa fenêtre s'ouvre dès que la personne est connectée
    if (Store.uid && Store.mode === 'cloud' && ls.get('etabli.apresConnexion', '') === 'samuel') { ls.set('etabli.apresConnexion', ''); setTimeout(() => openCaddie(), 1200); }
    // Menu de Philippe (compte HoldingAI), en haut à droite, comme dans toutes les apps HoldingAI
    if (Store.mode === 'cloud') {
      // Sans compte : pas de barrière, l'essai reste visible (le menu offre seulement de se connecter)
      window.HOLDINGAI_PORTE = Store.uid
        ? { app: MARQUE.id, nomApp: MARQUE.nomApp, personnage: MARQUE.personnage, prenom: Store.nom || '', connecte: true,
            liens: Store.noGroup ? [] : [{ texte: 'Réglages', action: () => go('compte') }], surDeconnexion: () => Store.logout() }
        : { app: MARQUE.id, nomApp: MARQUE.nomApp, personnage: MARQUE.personnage, connecte: false };
    }
    // Lien d'invitation sans compte (décision de Francois, 4 décembre 2026) : on répond Oui / Non, le compte vient ensuite
    const offreLibre = new URLSearchParams(location.search).get('offre');
    if (Store.needLogin && Store.mode === 'cloud' && offreLibre && MODULE.offreSansCompte) { S.sansCompte = true; go('offre', { offreId: offreLibre }); return; }
    if (Store.needLogin) {
      [S.players, S.groups] = await Promise.all([Store.listPlayers(true).catch(() => []), Store.listGroups().catch(() => [])]);
      S.view = 'login'; render(); return;
    }
    // Lien d'invitation (?joueur=…) : le compte y a déjà été relié s'il a le bon cellulaire (Store.ensureMember)
    if (new URLSearchParams(location.search).get('joueur')) history.replaceState(null, '', location.pathname);
    // Ouverture rapide : on affiche tout de suite la dernière copie du groupe gardée sur l'appareil,
    // puis on charge la version à jour (toutes les lectures en même temps) et on rafraîchit l'écran.
    const params0 = new URLSearchParams(location.search), snapK = 'fanion.snap.' + Store.gid + '.' + (Store.uid || '');
    const plain = !['partie', 'code', 'offre', 'compte', 'ecoute', 'pelland', 'joueur'].some(k => params0.has(k));
    const snap = plain ? ls.get(snapK, null) : null;
    if (snap && snap.players && snap.players.length) {
      Object.assign(S, { players: snap.players, groups: snap.groups || [] }); MODULE.depuisCopie(snap);
      render();
    }
    const [donnees, players, groups] = await Promise.all([MODULE.charger(), Store.listPlayers().catch(() => []), Store.listGroups().catch(() => [])]);
    // Hors ligne : la base ne répond pas ; on garde la copie de l'appareil plutôt que des listes vides
    const garde = (v, old) => (v && v.length) || navigator.onLine !== false || !old ? v : old;
    Object.assign(S, { players: garde(players, S.players), groups: garde(groups, S.groups) }); MODULE.garder(donnees, garde);
    setTimeout(chargerRetour, 800);
    MODULE.ensuite();
    if (navigator.onLine !== false) try { ls.set(snapK, { players, groups, ...MODULE.copie(donnees), at: Date.now() }); } catch (e) { }
    // Groupes créés avant le compteur : on l'initialise une fois avec le nombre de joueurs
    // (le compteur de joueurs est tenu par la base)
    Push.refresh().catch(() => { });
    // Groupes du joueur (sans les groupes supprimés ni archivés pour le lien « Changer de groupe »)
    Store.myGroupList().then(l => { S.myPlayers = l;
      // Sans groupe : celui qui organise ouvre l'app dans son propre coin (ses joueurs, ses terrains, ses jeux)
      if (SG()) { const cur = l.find(x => x.gid === Store.gid), mien = l.find(x => x.owner && !x.archived) || l.find(x => x.organizer && !x.archived);
        if (mien && mien.gid !== Store.gid && !(cur && cur.organizer)) { Store.switchGroup(mien).then(() => { location.href = location.pathname + location.search; }).catch(() => { }); return; } }
      if (S.view === 'home' && l.some(x => !x.archived && x.gid !== Store.gid)) render(); }).catch(() => { });
    const params = new URLSearchParams(location.search);
    const offreId = params.get('offre');
    if (params.get('compte')) { history.replaceState(null, '', location.pathname); go('compte', { fromLogin: true }); return; }
    if (curGroup().deleted) { toast(SG() ? 'Cet organisateur a tout effacé.' : 'Ce groupe a été supprimé par son propriétaire. Choisis un autre groupe.'); go('compte', { fromLogin: true }); return; }
    if (offreId) go('offre', { offreId });
    else if (MODULE.lien(params)) { }
    else if (!snap || (S.view === 'home' && !document.querySelector('#sheetWrap:not([hidden]), #welcome'))) render();
  })();
})();
