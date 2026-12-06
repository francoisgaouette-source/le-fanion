/* Le Fanion — prototypes UI cliquables.
   Un seul dossier de ronde (la « ronde de référence ») sert aux trois appareils : il est gardé dans le navigateur,
   donc ce qu'on fait sur l'ordinateur se retrouve sur l'iPad et le téléphone.
   Les points et le règlement viennent du vrai moteur (logic.js, PellandLogic). */
(function () {
  'use strict';
  const L = window.PellandLogic;
  const CLE = 'fanion-proto-v2';
  const RACINE = '../../../';

  // ---------------- Ronde de référence ----------------
  // Terrain d'exemple (planches du Fanion) : normales, difficulté et verges des tertres blancs.
  const RIVIERE = {
    id: 'riviere', name: 'Club de golf de la Rivière', city: 'Exemple pour les maquettes',
    holes: [[4, 7, 372], [5, 3, 512], [3, 15, 168], [4, 11, 395], [4, 1, 410], [5, 13, 528], [4, 5, 384], [3, 17, 152], [4, 9, 401],
      [4, 8, 365], [3, 16, 178], [5, 4, 540], [4, 2, 420], [4, 12, 388], [3, 18, 145], [4, 10, 402], [5, 6, 498], [4, 14, 415]]
      .map(([par, si, verges]) => ({ par, si, verges })),
    tees: [{ name: 'Blancs', rating: 70.6, slope: 126 }]
  };
  const JOUEURS = [
    { id: 'f', nom: 'François', index: 12.4 }, { id: 'm', nom: 'Marc', index: 6.1 }, { id: 'd', nom: 'Daniel', index: 18.0 },
    { id: 'l', nom: 'Luc', index: 22.5 }, { id: 'j', nom: 'Julie', index: 9.8 }, { id: 'e', nom: 'Éric', index: 14.2 },
    { id: 'p', nom: 'Paul', index: 16.9 }, { id: 'a', nom: 'Ana', index: 20.3 }, { id: 'b', nom: 'Bob', index: 11.0 }, { id: 's', nom: 'Sylvie', index: 25.1 }
  ];
  const J = id => JOUEURS.find(x => x.id === id) || (S.crmNouveaux || []).find(x => x.id === id);
  // Groupe (mini CRM de l'organisateur) : coordonnées, étiquettes, présence, notes. Données d'exemple (numéros 555 fictifs).
  const CRM = {
    f: { tel: '514 555-0101', tertre: 'Blancs', tags: ['Habitué'], rondes: 6, derniere: '29 mai', presence: 100, note: '' },
    m: { tel: '514 555-0102', tertre: 'Bleus', tags: ['Habitué'], rondes: 6, derniere: '29 mai', presence: 100, note: 'Tient la carte du quatuor 1.' },
    d: { tel: '450 555-0103', tertre: 'Blancs', tags: ['Habitué'], rondes: 5, derniere: '29 mai', presence: 83, note: '' },
    l: { tel: '514 555-0104', tertre: 'Rouges', tags: ['Habitué'], rondes: 5, derniere: '15 mai', presence: 83, note: 'Préfère les départs après 8 h.' },
    j: { tel: '438 555-0105', tertre: 'Rouges', tags: ['Habitué'], rondes: 4, derniere: '29 mai', presence: 67, note: '' },
    e: { tel: '514 555-0106', tertre: 'Blancs', tags: ['Remplaçant'], rondes: 3, derniere: '15 mai', presence: 50, note: '' },
    p: { tel: '450 555-0107', tertre: 'Blancs', tags: ['Habitué'], rondes: 4, derniere: '1er mai', presence: 67, note: '' },
    a: { tel: '514 555-0108', tertre: 'Rouges', tags: ['Nouveau'], rondes: 1, derniere: '29 mai', presence: 100, note: 'Amie de Julie, première saison.' },
    b: { tel: '514 555-0109', tertre: 'Blancs', tags: ['Remplaçant', 'À relancer'], rondes: 2, derniere: '1er mai', presence: 33, note: 'Répond tard aux textos.' },
    s: { tel: '438 555-0110', tertre: 'Rouges', tags: ['Remplaçant'], rondes: 1, derniere: '1er mai', presence: 17, note: '' }
  };
  const crm = id => ({ tel: '—', tertre: 'Blancs', tags: ['Nouveau'], rondes: 0, derniere: '—', presence: 0, note: '', ...(CRM[id] || {}), ...((S.crmNotes || {})[id] != null ? { note: S.crmNotes[id] } : {}) });
  const ETIQUETTES = ['Habitué', 'Remplaçant', 'Nouveau', 'À relancer'];
  const PARTIE = ['f', 'm', 'd', 'l']; // le quatuor 1 joue la game à Pelland ; ordre fixe d'un trou à l'autre
  const SCRIPT = { 1: [5, 4, 5, 6], 2: [6, 5, 7, 6], 3: [3, 3, 4, 4], 4: [5, 4, 4, 6], 5: [5, 5, 6, 5], 6: [5, 6, 6, 7], 7: [4, 5, 4, 6], 8: [3, 3, 4, 3], 9: [5, 4, 6, 5],
    10: [4, 4, 5, 6], 11: [4, 2, 4, 4], 12: [6, 5, 6, 7], 13: [5, 4, 5, 5], 14: [4, 5, 6, 5], 15: [3, 3, 3, 4], 16: [5, 4, 5, 6], 17: [5, 5, 7, 6], 18: [4, 4, 5, 5] };
  const SKINS = { 3: 0, 8: 3, 11: 1, 15: 2 }; // trou : joueur qui a la skin
  const ROLES = {
    // Plus de rôle « propriétaire » (décision de Francois, 6 déc. 2026) : l'organisateur et les participants
    orga: { moi: 'f', nom: 'Organisateur', configurer: true, corriger: true, confirmer: true },
    participant: { moi: 'l', nom: 'Participant', configurer: false, corriger: false, confirmer: false }
  };
  // Ordre du brief (version 2) : le jeu avant les quatuors
  const ONGLETS = [['groupe', 'Invités'], ['lieu', 'Lieu et date'], ['jeu', 'Jeu et conditions'], ['quatuors', 'Quatuors et départs'], ['pointage', 'Pointage']];
  // Le 19e (résultat et règlements) est dans Pointage ; les enjeux ont leur propre entrée (décisions de Francois, 6 déc. 2026)
  // Les trois comptes (prix avant taxes ; tout reste gratuit jusqu'à l'activation des paiements)
  const FORFAITS = {
    gratuit: { nom: 'Participant gratuit', prix: '0 $', inclus: ['Répondre aux invitations', 'Profil et carte de membre', 'Ses parties et ses cartes de pointage'] },
    participant: { nom: 'Participant payant', prix: '5 $ par mois ou 50 $ par an', inclus: ['Tout le compte gratuit', 'Statistiques', 'L’argent des parties', 'Samuel', 'L’Académie et le Laboratoire'] },
    organisateur: { nom: 'Organisateur payant', prix: '25 $ par mois ou 250 $ par an', inclus: ['Tout le Participant payant', 'Organiser les parties, les compétitions et les voyages', 'Le coût peut être partagé avec les joueurs'] }
  };
  // Banque de terrains de l'organisateur (fonction actuelle de l'app) ; ★ = terrain principal
  const TERRAINS = [['riviere', 'Club de golf de la Rivière', 'Normale 72 · 6 573 verges'], ['pinegrove', 'Club de golf Pinegrove', 'Normale 72 · 6 402 verges']];
  const NOUVELLES = [[1, '⛳', 'Marc a réussi un oiselet au 11 de Pinegrove.'], [2, '🎓', 'Nouvelle capsule à l’Académie : le petit jeu autour du vert.'], [4, '💵', 'Daniel a réglé 23 $ à Luc (sortie du 29 mai).'],
    [5, '👋', 'Julie a rejoint votre groupe.'], [6, '🔁', 'Fait saillant : 3 revirements à la sortie du 29 mai.'], [9, '🏆', 'Classement de la Coupe du printemps mis à jour.'], [13, '📍', 'Pinegrove ajouté à la banque de terrains.']];
  const TAILLES = { ordi: [1280, 800], 'ipad-l': [1180, 820], 'ipad-p': [820, 1180], split: [1180, 820], mobile: [390, 844] };

  const joueursPartie = () => L.buildPlayers(RIVIERE, PARTIE.map(id => ({ name: J(id).nom, index: J(id).index, tee: 'Blancs' })), 'bas');
  const EQUIPES = (() => { const p = joueursPartie(); return L.orderTeams(p, L.makeTeams(p)); })();
  const equipeDe = pi => EQUIPES.findIndex(t => t.includes(pi));

  function evenementsScriptes(jusqua) {
    const ev = {};
    for (let h = 1; h <= jusqua; h++) {
      ev[h] = SKINS[h] != null ? { skinPlayer: SKINS[h], skinTeam: equipeDe(SKINS[h]), noPress: true } : { skinTeam: -1, noPress: true };
      // Press : l'équipe qui tire de l'arrière au départ du 6 et du 13 presse
      if (h === 6 || h === 13) {
        const g = jeu({ trous: range(1, h - 1), scores: SCRIPT, events: ev });
        const tt = L.trailingTeam(g, h);
        if (tt != null) { delete ev[h].noPress; ev[h].presses = [EQUIPES[tt][0]]; ev[h].pressTeam = tt; ev[h].rerollSet = true; }
      }
    }
    return ev;
  }
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

  function etatDepart(moment, garde) {
    const s = {
      appareil: 'ordi', role: 'orga', horsLigne: false, ...(garde || {}),
      forfait: 'organisateur', ...(garde || {}),
      moment, ecran: 'accueil', onglet: 'quatuors', ui: { trouSel: null, volet: 'trou', capsule: null, ficheJoueur: 'f', reglage: null, etapeLieu: 1, jours: 7, resTab: 'parties', regTab: 'profil' },
      reponses: { f: 'oui', m: 'oui', d: 'oui', l: 'oui', j: 'oui', e: 'oui', p: 'oui', a: 'oui', b: 'attente', s: 'non' },
      invites: JOUEURS.map(x => x.id),
      butoir: 'mercredi 9 juin, 20 h', lieu: 'riviere', date: '2027-06-12', heure: '8 h 10',
      quatuors: [{ id: 1, depart: '8 h 10', joueurs: ['f', 'm', 'd', 'l'] }, { id: 2, depart: '8 h 20', joueurs: ['j', 'e', 'p', 'a'] }, { id: 3, depart: '8 h 30', joueurs: [] }],
      departsConfirmes: true,
      jeu: { type: 'pelland', stake: 10, leadChangeValue: 5, perPoint: 1, par3Value: 5, mode: 'bas' },
      // « Créer un enjeu » (anciennement Liste). Quatre sortes (décision de Francois, 6 déc. 2026) :
      // la saison, le trou d'un coup (comme src/golf/listes.js), une compétition, une partie.
      bets: [
        { id: 'b1', sorte: 'trou', nom: 'Trou d’un coup 2027', montant: 50, annee: 2027, joueurs: ['f', 'm', 'd', 'l', 'j', 'p'], gagnant: null },
        { id: 'b2', sorte: 'saison', nom: 'Meilleur net de la saison', montant: 20, annee: 2027, joueurs: ['f', 'm', 'd', 'l'], gagnant: null },
        { id: 'b0', sorte: 'saison', nom: 'Meilleur net 2026', montant: 20, annee: 2026, joueurs: ['f', 'm', 'd', 'l'], gagnant: 'm' },
        { id: 'b3', sorte: 'partie', nom: 'Le moins de putts aujourd’hui', montant: 5, annee: 2027, joueurs: ['f', 'm', 'd', 'l'], gagnant: null }
      ], betBrouillon: null,
      profil: { nom: 'François', index: '12,4', terrain: 'riviere', tertre: 'Blancs', photo: false, carte: false },
      paiements: [], codeTesteur: null,
      trous: [], scores: {}, events: {}, trouCourant: 1, brouillon: null, attente: [], corrections: [], derniereCorrection: null,
      dernierConfirme: null, reglements: {}, faireConnaitre: null, test: {}
    };
    if (garde && garde.test) s.test = garde.test; // l'avancement du test suit d'un moment à l'autre
    // Préparation en cours : la ronde existe (terrain et date choisis), personne n'est encore invité
    if (moment === 'preparation') { s.invites = []; s.reponses = {}; s.departsConfirmes = false; s.quatuors.forEach(q => q.joueurs = []); s.onglet = 'groupe'; }
    if (moment === 'invitations') { s.reponses.e = 'attente'; s.departsConfirmes = false; s.quatuors[1].joueurs = ['j', 'p', 'a']; s.onglet = 'quatuors'; }
    if (moment === 'encours' || moment === 'terminee') {
      const fin = moment === 'encours' ? 6 : 18;
      s.trous = range(1, fin); s.scores = JSON.parse(JSON.stringify(SCRIPT)); s.events = evenementsScriptes(fin);
      range(fin + 1, 18).forEach(h => delete s.scores[h]);
      s.trouCourant = moment === 'encours' ? 7 : 18; s.onglet = 'pointage';
      // Un trou corrigé : au 4, Daniel avait d'abord 5 ; Marc l'a corrigé à 4 après le trou.
      s.corrections = [{ trou: 4, joueur: 2, avant: 5, apres: 4, par: 'François', note: 'corrigé au départ du 5' }];
      if (moment === 'encours') s.brouillon = { trou: 7, scores: [null, null, null, null], skin: undefined, compris: null };
      if (moment === 'terminee') s.faireConnaitre = 'a-montrer';
    }
    return s;
  }

  let S;
  try { S = JSON.parse(localStorage.getItem(CLE)); } catch (e) { S = null; }
  if (!S || !S.moment) S = etatDepart('encours');
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(S));
  const maj = () => { sauver(); rendre(); };
  const R = () => ROLES[S.role] || ROLES.orga;
  // Ce qu'on garde en changeant de moment : appareil, rôle, forfait, connexion et avancement du test
  const garde = () => ({ appareil: S.appareil, role: S.role, forfait: S.forfait, horsLigne: S.horsLigne, test: S.test });
  // Test de réception : on note sur quels appareils on a travaillé (reprise sur un autre appareil)
  const marquerAppareil = () => { const a = S.appareil.startsWith('ipad') || S.appareil === 'split' ? 'iPad' : S.appareil === 'mobile' ? 'téléphone' : 'ordinateur'; S.test.appareils = [...new Set([...(S.test.appareils || []), a])]; };
  const moi = () => R().moi;

  // ---------------- Moteur ----------------
  function jeu(src) {
    src = src || S;
    const players = joueursPartie();
    const g = { course: RIVIERE, players, teams: EQUIPES, scores: {}, events: JSON.parse(JSON.stringify(src.events || {})), currentHole: src.trouCourant || 1,
      stake: S ? S.jeu.stake : 10, leadChangeValue: S ? S.jeu.leadChangeValue : 5, perPoint: S ? S.jeu.perPoint : 1, par3Value: S ? S.jeu.par3Value : 5, firstHole: 1, lastHole: 18 };
    (src.trous || []).forEach(h => { if (src.scores[h]) g.scores[h] = src.scores[h].slice(); });
    return g;
  }
  // Même calcul que leaderMoney (src/golf/pointage.js) : gain par joueur de l'équipe qui mène
  function argent(g) {
    const t = L.teamPoints(g).tot, d = Math.abs(t[0] - t[1]), k = t[0] > t[1] ? 0 : 1, o = 1 - k, p3 = L.par3Results(g), lc = L.leadChanges(g);
    const parts = [[g.stake, 'La game'], [lc * g.leadChangeValue, `${lc} revirement${lc > 1 ? 's' : ''} × ${g.leadChangeValue} $`], [p3.money[k] - p3.money[o], 'Normales 3'], [d * g.perPoint, `${d} point${d > 1 ? 's' : ''} d’écart × ${g.perPoint} $`]];
    return { t, d, k, o, tie: t[0] === t[1], parts, tot: parts.reduce((a, x) => a + x[0], 0), lc, p3 };
  }
  const dollars = n => `${Math.round(n * 100) / 100} $`;
  const nomsEq = t => EQUIPES[t].map(i => J(PARTIE[i]).nom).join(' et ');
  const EQ = ['Rouges', 'Bleus'];
  const trouInfo = h => RIVIERE.holes[h - 1];
  const fini = () => S.trous.length === 18;

  // ---------------- Petits morceaux ----------------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const av = id => `<span class="av">${J(id).nom.slice(0, 2)}</span>`;
  const samuel = (texte, qui = 'Samuel · ton caddie') => `<div class="samuel"><img src="${RACINE}samuel.webp" alt=""><p><b class="qui">${qui}</b>${texte}</p></div>`;
  const pastilleRep = r => r === 'oui' ? '<span class="pastille ok">Présent</span>' : r === 'non' ? '<span class="pastille non">Absent</span>' : r === 'attente' ? '<span class="pastille attente">En attente</span>' : '<span class="pastille">Pas invité</span>';
  const dateLongue = () => new Date(S.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateCourte = () => dateLongue();
  const dateTxt = () => `${dateLongue()}, ${S.heure}`;
  const lieuTxt = () => (TERRAINS.find(t => t[0] === S.lieu) || TERRAINS[0])[1];
  const etroit = () => S.appareil === 'mobile' || S.appareil === 'split';
  const confirmes = () => S.invites.filter(id => S.reponses[id] === 'oui');
  const monQuatuor = () => S.quatuors.find(q => q.joueurs.includes(moi()));
  const appareilEtroit = () => ['mobile', 'split'].includes(S.appareil);
  const ipad = () => S.appareil.startsWith('ipad') || S.appareil === 'split';

  // ---------------- Cadre de la maquette ----------------
  function ajusterCadre() {
    const [w, h] = TAILLES[S.appareil], cadre = document.getElementById('cadre'), ecran = document.getElementById('ecran'), zone = document.getElementById('zone');
    cadre.className = 'proto-cadre ' + (S.appareil === 'ordi' ? 'ordi' : S.appareil === 'mobile' ? 'mobile' : 'ipad') + (S.appareil === 'split' ? ' split' : '');
    ecran.style.width = w + 'px'; ecran.style.height = h + 'px';
    const app = document.getElementById('app');
    if (S.appareil === 'split') {
      if (!ecran.querySelector('.autre-app')) ecran.insertAdjacentHTML('beforeend', '<div class="autre-app">Autre app (Messages)</div>');
      app.style.width = '700px'; app.style.flex = 'none'; app.style.borderRadius = '10px';
    } else { const x = ecran.querySelector('.autre-app'); if (x) x.remove(); app.style.width = ''; app.style.flex = ''; }
    app.style.setProperty('--haut-ecran', S.appareil === 'mobile' ? '22px' : '0px');
    app.style.setProperty('--bas-ecran', S.appareil === 'mobile' ? '14px' : '0px');
    const pad = S.appareil === 'ordi' ? 34 : S.appareil === 'mobile' ? 28 : 24;
    const k = Math.min(1, (zone.clientWidth - 10) / (w + pad), (zone.clientHeight - 10) / (h + pad));
    cadre.style.transform = `scale(${k})`;
    document.querySelectorAll('[data-appareil]').forEach(b => b.setAttribute('aria-pressed', b.dataset.appareil === S.appareil));
    if (!ROLES[S.role]) S.role = 'orga'; document.getElementById('choix-role').value = S.role;
    document.getElementById('choix-moment').value = S.moment;
    document.getElementById('choix-forfait').value = S.forfait;
    document.getElementById('choix-horsligne').checked = S.horsLigne;
  }

  // ---------------- Application ----------------
  function rendre() {
    ajusterCadre();
    const app = document.getElementById('app');
    app.className = S.appareil;
    app.innerHTML = nav() + haut() + `<main class="corps" id="corps">${bandeau()}${corps()}</main>`;
    if (fini() && S.faireConnaitre === 'a-montrer') montrerFaireConnaitre();
    rendreTest();
  }
  // Fin de ronde : faire connaître Le Fanion (remplace le bouton général « Inviter »)
  const textoConnaitre = nom => `Salut ${nom.split(' ')[0]}! Je joue au golf avec Le Fanion : Samuel tient le pointage et calcule qui doit quoi au 19e. Essaie-le, c’est gratuit : https://lefanion.ai
— ${J(moi()).nom}`;
  function montrerFaireConnaitre() {
    document.querySelectorAll('.voile').forEach(x => x.remove());
    const n = S.connaitreNoms || [];
    // Décision de Francois (6 déc. 2026) : Samuel prépare un texto avec le lien ; la personne l'envoie elle-même de son téléphone.
    if (S.connaitreEtape === 'texto') {
      const tel = etroit(), envoyes = S.connaitreEnvoyes || [];
      document.getElementById('app').insertAdjacentHTML('beforeend', `<div class="voile"><div class="fenetre" role="dialog" aria-modal="true">${samuel(`Voici ${n.length > 1 ? 'les textos' : 'le texto'}. ${tel ? 'Touchez « Ouvrir Messages » : le texte est déjà écrit, vous choisissez la personne et vous envoyez.' : 'Copiez-le et envoyez-le de votre téléphone.'}`)}
        ${n.map((x, k) => `<div class="carte" style="margin-top:10px"><div class="rangee"><b>${esc(x)}</b>${envoyes.includes(k) ? `<span class="pousse pastille ok">${tel ? 'Ouvert dans Messages' : 'Copié'}</span>` : ''}</div>
          <p style="margin:6px 0;white-space:pre-line">${esc(textoConnaitre(x))}</p>
          <button class="btn" data-a="connaitre-texto" data-v="${k}">${tel ? '💬 Ouvrir Messages' : '📋 Copier le texto'}</button></div>`).join('')}
        <p class="sous-titre" style="margin-top:8px">Le Fanion n’envoie rien lui-même : c’est vous qui envoyez, de votre numéro.</p>
        <div class="rangee" style="margin-top:12px"><button class="btn principal pousse" data-a="connaitre-fini">Terminé</button></div></div></div>`);
      return;
    }
    document.getElementById('app').insertAdjacentHTML('beforeend', `<div class="voile"><div class="fenetre" role="dialog" aria-modal="true">${samuel('Vous voulez faire connaître Le Fanion? Dites-moi le nom des personnes à qui vous aimeriez le faire découvrir.')}
      <div class="rangee" style="margin-top:12px"><input id="connaitre-nom" placeholder="Nom (ex. Julie Tremblay)" style="flex:1;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"><button class="btn" data-a="connaitre-ajouter">Ajouter</button></div>
      ${n.length ? `<p>${n.map(x => `<span class="pastille" style="margin:2px">${esc(x)}</span>`).join('')}</p>` : ''}
      <div class="rangee" style="margin-top:12px"><button class="btn" data-a="connaitre-plus-tard">Pas maintenant</button><button class="btn principal pousse" data-a="connaitre-envoyer" ${n.length ? '' : 'disabled'}>Continuer</button></div></div></div>`);
    const i = document.getElementById('connaitre-nom'); if (i) i.onkeydown = e => { if (e.key === 'Enter') A['connaitre-ajouter'](); };
  }

  // Navigation commune (brief v2) : Accueil, Ronde, Résultats, Apprendre, Réglages sur les trois formats
  function nav() {
    const a = (ecran, ico, txt, cls = '') => `<a href="#" data-a="aller" data-v="${ecran}" class="${cls}" ${S.ecran === ecran ? 'aria-current="page"' : ''}><span class="ico">${ico}</span><span>${txt}</span></a>`;
    const sous = S.ecran === 'dossier' && S.appareil === 'ordi' ? ONGLETS.map(([k, t]) => `<a href="#" class="sous" data-a="onglet" data-v="${k}" ${S.onglet === k ? 'aria-current="page"' : ''}>${t}</a>`).join('') : '';
    const sousBets = S.ecran === 'bets' && S.appareil === 'ordi' ? [['encours', 'En cours'], ['termines', 'Terminés']].map(([k, t]) => `<a href="#" class="sous" data-a="bet-tab" data-v="${k}" ${(S.ui.betTab || 'encours') === k ? 'aria-current="page"' : ''}>${t}</a>`).join('') : '';
    const sousRes = S.ecran === 'resultats' && S.appareil === 'ordi' ? [['comps', 'Compétitions'], ['parties', 'Parties']].map(([k, t]) => `<a href="#" class="sous" data-a="res-tab" data-v="${k}" ${S.ui.resTab === k ? 'aria-current="page"' : ''}>${t}</a>`).join('') : '';
    if (S.appareil !== 'ordi' && S.appareil !== 'ipad-l') {
      return `<nav class="nav" aria-label="Menu">${a('accueil', '🏠', 'Accueil')}${a('joueurs', '👥', 'Groupe')}${a('dossier', '⛳', 'Ronde')}${a('bets', '💰', 'Enjeux')}${a('resultats', '📊', 'Résultats')}${a('apprendre', '🎓', 'Apprendre')}${a('reglages', '⚙️', 'Réglages')}</nav>`;
    }
    return `<nav class="nav" aria-label="Menu">
      <div class="marque"><img src="fanion-symbole.svg" alt=""><span><b>Le Fanion</b><small>Fait à L’Établi</small></span></div>
      ${a('accueil', '🏠', 'Accueil')}${a('joueurs', '👥', 'Groupe')}${a('dossier', '⛳', 'Ronde')}${sous}${a('bets', '💰', 'Enjeux')}${sousBets}${a('resultats', '📊', 'Résultats')}${sousRes}${a('apprendre', '🎓', 'Apprendre')}
      <div class="bas">${a('reglages', '⚙️', 'Réglages')}</div></nav>`;
  }

  // En-tête : plus de bouton général « Inviter » (brief v2). Le rond du profil ouvre Réglages.
  function haut() {
    const rond = `<button class="compte-rond" data-a="aller" data-v="reglages" title="Profil et réglages">${S.profil.photo ? '<span class="av" style="width:36px;height:36px">Fr</span>' : `<img src="${RACINE}etabli-symbole.svg" alt="Profil">`}</button>`;
    if (S.appareil === 'mobile' || S.appareil === 'split' || S.appareil === 'ipad-p') {
      return `<header class="haut"><div class="nom-app"><img src="fanion-symbole.svg" alt="">Le Fanion</div>${rond}</header>`;
    }
    const titres = { dossier: (ONGLETS.find(o => o[0] === S.onglet) || [, 'Ronde'])[1], joueurs: 'Groupe', bets: 'Enjeux', resultats: 'Résultats', apprendre: 'Apprendre', reglages: 'Réglages' };
    const phrase = S.ecran === 'accueil' ? `<img class="visage" src="${RACINE}samuel.webp" alt="Samuel"><div class="phrase">${phraseSamuel()}</div>` : `<div class="phrase"><b>${titres[S.ecran]}</b></div>`;
    return `<header class="haut">${phrase}<button class="icone-btn" title="Une idée?" data-a="idee" data-v="">💡</button><button class="icone-btn" title="Questions et pépins">?</button>${rond}</header>`;
  }
  function phraseSamuel() {
    const n = J(moi()).nom;
    if (S.moment === 'preparation') return `<b>Salut ${n}.</b> Sortie du ${dateCourte()} en préparation : il reste à inviter les joueurs.`;
    if (S.moment === 'invitations') { const att = S.invites.filter(id => S.reponses[id] === 'attente').length; return `<b>Salut ${n}.</b> Sortie du ${dateCourte()} : ${att} réponse${att > 1 ? 's' : ''} manquante${att > 1 ? 's' : ''}.`; }
    if (fini()) return `<b>Salut ${n}.</b> La ronde est terminée : le 19e est prêt.`;
    const q = monQuatuor(); return `<b>Salut ${n}.</b> Ta partie est en cours au trou ${S.trouCourant}${q ? ` (départ ${q.depart})` : ''}.`;
  }

  function bandeau() {
    if (S.horsLigne) return `<div class="bandeau horsligne" role="status">📶 Connexion interrompue. Vos saisies restent sur cet appareil.${S.attente.length ? ` <b>${S.attente.length} trou${S.attente.length > 1 ? 's' : ''} en attente de synchronisation (${S.attente.join(', ')}).</b>` : ''}</div>`;
    if (S.syncMsg) { const m = S.syncMsg; S.syncMsg = null; return `<div class="bandeau sync" role="status">✓ ${m}</div>`; }
    return '';
  }

  function corps() {
    if (S.ecran === 'accueil') return accueil();
    if (S.ecran === 'apprendre') return apprendre();
    if (S.ecran === 'resultats') return resultats();
    if (S.ecran === 'bets') return betsEcran();
    if (S.ecran === 'joueurs') return groupeEcran();
    if (S.ecran === 'reglages' || S.ecran === 'compte') return reglages();
    return dossier();
  }

  // ---------------- Accueil ----------------
  // La prochaine action de la ronde, puis « Nouvelles des N derniers jours »
  function prochaineAction() {
    const q = monQuatuor(), org = R().configurer;
    let titre, texte, bouton;
    if (S.moment === 'preparation') [titre, texte, bouton] = org ? ['Inviter les joueurs', 'Terrain et date sont fixés. Il reste à inviter le groupe.', ['onglet', 'groupe', 'Inviter les joueurs']] : ['Préparation en cours', 'L’organisateur prépare la sortie. Vous recevrez l’invitation par texto.', null];
    else if (S.moment === 'invitations' && S.reponses[moi()] === 'attente') [titre, texte, bouton] = ['Répondre à l’invitation', `Répondez avant le ${S.butoir}.`, ['repondre', 'oui', 'Je suis là']];
    else if (S.moment === 'invitations' && org && !S.departsConfirmes) [titre, texte, bouton] = ['Former les quatuors', `${confirmes().length} confirmés. Samuel a une proposition.`, ['onglet', 'quatuors', 'Voir les quatuors']];
    else if (S.moment === 'invitations' && org) [titre, texte, bouton] = ['Démarrer la ronde', `Départs confirmés : premier départ à ${S.quatuors[0].depart}.`, ['demarrer', '', 'Démarrer la ronde']];
    else if (S.moment === 'invitations') [titre, texte, bouton] = ['Vous êtes inscrit', S.departsConfirmes && q ? `Votre départ : ${q.depart}.` : 'Les départs seront confirmés bientôt.', ['onglet', 'quatuors', 'Mon quatuor']];
    else if (fini()) { const m = argent(jeu()); [titre, texte, bouton] = ['Régler le 19e', m.tie ? 'Égalité : personne ne doit rien.' : `Les ${EQ[m.k]} gagnent par ${m.d} : ${dollars(m.tot)} par joueur.`, ['voir-19e', '', 'Voir le 19e']]; }
    else [titre, texte, bouton] = [`Reprendre au trou ${S.trouCourant}`, L.totalText(jeu()), ['onglet', 'pointage', `Reprendre au trou ${S.trouCourant}`]];
    if (S.moment === 'invitations' && S.departsConfirmes && q) S.test.depart = true;
    return `<div class="carte"><div class="rangee"><small>Sortie du ${dateCourte()} · ${lieuTxt()}</small><span class="pousse">${etatRonde()}</span></div>
      <h3 style="margin:6px 0 2px;font-size:21px">${titre}</h3><p class="sous-titre">${texte}</p>
      <div class="rangee">${bouton ? `<button class="btn principal ${etroit() ? 'gros plein' : ''}" data-a="${bouton[0]}" data-v="${bouton[1]}">${bouton[2]}</button>` : ''}${S.moment === 'invitations' && S.reponses[moi()] === 'attente' ? '<button class="btn" data-a="repondre" data-v="non">Pas cette fois</button>' : ''}<button class="btn ${etroit() ? 'plein' : ''}" data-a="ouvrir-dossier">Ouvrir le dossier</button></div></div>`;
  }
  function nouvelles() {
    const j = Math.max(1, Math.min(60, +S.ui.jours || 7)), liste = NOUVELLES.filter(([d]) => d <= j);
    return `<div class="carte"><div class="rangee"><h3 style="margin:0">Nouvelles des ${j} dernier${j > 1 ? 's' : ''} jour${j > 1 ? 's' : ''}</h3>
      <label class="pousse" style="font-size:13px;color:var(--pale)">Nombre de jours <input type="number" min="1" max="60" value="${j}" data-champ="jours" style="width:64px;padding:6px 8px;border-radius:8px;border:1px solid var(--trait)"></label></div>
      <ul class="liste">${liste.map(([d, i, t]) => `<li><span style="font-size:20px">${i}</span><span>${t}</span><small class="pousse" style="color:var(--pale);white-space:nowrap">il y a ${d} j</small></li>`).join('') || '<li>Rien de neuf pendant cette période.</li>'}</ul></div>`;
  }
  function accueil() {
    // « Créer une ronde » n'est plus dans l'Accueil : seulement dans Ronde (décision de Francois, 6 déc. 2026)
    const att = S.invites.filter(id => S.reponses[id] === 'attente');
    const manquantes = `<div class="carte"><h3>Réponses manquantes</h3>${att.length ? `<ul class="liste">${att.map(id => `<li>${av(id)}<b>${J(id).nom}</b>${R().configurer ? `<button class="btn lien pousse" data-a="relancer" data-v="${id}">Relancer</button>` : '<span class="pousse pastille attente">En attente</span>'}</li>`).join('')}</ul>` : '<p class="sous-titre">Aucune.</p>'}</div>`;
    const autres = `<div class="carte"><h3>Autres sorties</h3><ul class="liste"><li>📅 <span>Samedi 26 juin · Pinegrove</span><span class="pousse pastille">Préparation en cours</span></li><li>📅 <span>Samedi 10 juillet · Rivière</span><span class="pousse pastille">Préparation en cours</span></li></ul></div>`;
    const tete = `<div class="rangee" style="margin-bottom:12px"><h2 class="ecran">Accueil</h2></div>`;
    if (etroit()) return `<div class="page">${tete}${prochaineAction()}<div style="height:12px"></div>${nouvelles()}<div style="height:12px"></div>${manquantes}</div>`;
    if (S.appareil === 'ordi') return `<div class="page">${tete}<div class="grille g2" style="grid-template-columns:2fr 1fr;align-items:start"><div>${prochaineAction()}<div style="height:14px"></div>${nouvelles()}</div><div>${manquantes}<div style="height:14px"></div>${autres}</div></div></div>`;
    return `<div class="page">${tete}${prochaineAction()}<div style="height:12px"></div><div class="grille g2" style="align-items:start">${nouvelles()}<div>${manquantes}<div style="height:12px"></div>${autres}</div></div></div>`;
  }
  // « Partie en cours » seulement quand la ronde est démarrée ; avant le départ : « Préparation en cours »
  function etatRonde() {
    if (fini()) return '<span class="pastille">Ronde terminée</span>';
    if (S.moment === 'encours') return '<span class="pastille ok">Partie en cours</span>';
    const att = S.invites.filter(id => S.reponses[id] === 'attente').length;
    return `<span class="pastille">Préparation en cours</span>${att ? ' <span class="pastille attente">Invitations en attente</span>' : ''}`;
  }

  // Nouveaux jeux, terrains ou compétitions : on les demande par l'ampoule 💡 « Une idée? » (décision de Francois, 6 déc. 2026).
  // L'équipe de L'Établi les ajoute dans la console ; l'app ne les crée pas elle-même.
  const SUJETS_IDEE = { terrain: 'Un nouveau terrain', jeu: 'Un nouveau jeu', competition: 'Une nouvelle compétition', autre: 'Autre idée' };
  const astuce = (sujet, texte) => `<p class="astuce-idee">💡 ${texte} <button class="btn lien" data-a="idee" data-v="${sujet}">Demandez-le par l’ampoule</button></p>`;
  // ---------------- Groupe : le mini CRM des joueurs (au-dessus de Ronde) ----------------
  function groupeEcran() {
    const org = R().configurer, filtre = S.ui.crmFiltre || 'Tous', q = (S.ui.crmQ || '').toLowerCase();
    const tous = JOUEURS.concat(S.crmNouveaux || []);
    const vus = tous.filter(x => filtre === 'Tous' || crm(x.id).tags.includes(filtre));
    const cache = x => q && !x.nom.toLowerCase().includes(q) ? 'hidden' : '';
    const tags = id => crm(id).tags.map(t => `<span class="pastille ${t === 'À relancer' ? 'attente' : t === 'Nouveau' ? 'ok' : ''}" style="margin:1px 2px">${t}</span>`).join('');
    const outils = `<div class="rangee" style="flex-wrap:wrap;gap:8px;margin-bottom:12px"><input data-champ="crm-q" value="${esc(S.ui.crmQ || '')}" placeholder="🔍 Chercher un joueur" style="flex:1;min-width:180px;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px">
      <div class="choix crm-filtres">${['Tous', ...ETIQUETTES].map(t => `<button class="txt" aria-pressed="${filtre === t}" data-a="crm-filtre" data-v="${t}">${t} (${t === 'Tous' ? tous.length : tous.filter(x => crm(x.id).tags.includes(t)).length})</button>`).join('')}</div></div>`;
    const ajouter = org ? `<button class="btn principal" data-a="crm-ajouter">＋ Ajouter un joueur</button>` : '';
    const tete = `<div class="rangee" style="margin-bottom:6px"><div><h2 class="ecran">Groupe</h2><p class="sous-titre" style="margin:0">${org ? 'Vos joueurs : coordonnées, présence, notes. Seuls les organisateurs voient les coordonnées et les notes.' : 'Les joueurs du groupe.'}</p></div><span class="pousse">${ajouter}</span></div>`;
    const sel = S.ui.crmFiche, f = sel && J(sel);
    const fiche = id => {
      const x = J(id), c = crm(id), rep = S.reponses[id], prochain = S.invites.includes(id) ? pastilleRep(rep) : '<span class="pastille">Pas invité</span>';
      const enjeux = S.bets.filter(b => !b.gagnant && b.joueurs.includes(id)).map(b => esc(b.nom)).join(', ') || 'aucun';
      return `<div class="carte"><div class="rangee">${av(id)}<div><h3 style="margin:0">${x.nom}${id === moi() ? ' (vous)' : ''}</h3><div>${tags(id)}</div></div></div>
        <ul class="liste" style="margin-top:8px"><li><span>Index</span><b class="pousse chiffre">${String(x.index).replace('.', ',')}</b></li>${org ? `<li><span>Cellulaire</span><b class="pousse chiffre">${c.tel}</b></li>` : ''}<li><span>Tertre par défaut</span><b class="pousse">${c.tertre}</b></li>
        <li><span>Rondes en 2027</span><b class="pousse chiffre">${c.rondes}</b></li><li><span>Présence</span><b class="pousse chiffre">${c.presence} %</b></li><li><span>Dernière sortie</span><b class="pousse">${c.derniere}</b></li>
        <li><span>Ronde du ${dateCourte().replace(/^\w+ /, '')}</span><span class="pousse">${prochain}</span></li><li><span>Enjeux en cours</span><span class="pousse" style="text-align:right">${enjeux}</span></li></ul>
        ${org ? `<label style="display:block;margin-top:8px"><small>Note (vue seulement par les organisateurs)</small><textarea data-champ="crm-note" data-id="${id}" rows="2" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font:inherit">${esc(c.note)}</textarea></label>
        <div class="rangee" style="flex-wrap:wrap;gap:8px;margin-top:8px"><button class="btn" data-a="crm-texto" data-v="${id}">💬 Texto</button><button class="btn" data-a="crm-inviter" data-v="${id}">✉️ Inviter à une ronde</button>${c.tags.includes('À relancer') ? `<button class="btn" data-a="crm-relance-faite" data-v="${id}">✓ Relancé</button>` : ''}</div>` : ''}</div>`;
    };
    const ligne = x => { const c = crm(x.id); return `<li ${cache(x)} data-crm-nom="${esc(x.nom.toLowerCase())}" style="cursor:pointer;${sel === x.id ? 'background:var(--douce);border-radius:10px' : ''}" data-a="crm-fiche" data-v="${x.id}">${av(x.id)}<span><b>${x.nom}</b><br><small>Index ${String(x.index).replace('.', ',')} · ${c.rondes} rondes · ${c.presence} %</small></span><span class="pousse" style="text-align:right">${tags(x.id)}</span><span>›</span></li>`; };
    const liste = `<div class="carte"><ul class="liste">${vus.map(ligne).join('') || '<li>Personne avec cette étiquette.</li>'}</ul></div>`;
    if (S.appareil === 'ordi') {
      const table = `<div class="carte" style="overflow:auto"><table class="carte-pointage crm-table"><thead><tr><th class="n">Joueur</th><th>Index</th>${org ? '<th>Cellulaire</th>' : ''}<th class="n">Étiquettes</th><th>Rondes</th><th>Présence</th><th>Dernière</th></tr></thead><tbody>
        ${vus.map(x => { const c = crm(x.id); return `<tr ${cache(x)} data-crm-nom="${esc(x.nom.toLowerCase())}" class="${sel === x.id ? 'sel' : ''}" style="cursor:pointer" data-a="crm-fiche" data-v="${x.id}"><td class="n">${x.nom}${x.id === moi() ? ' (vous)' : ''}</td><td>${String(x.index).replace('.', ',')}</td>${org ? `<td>${c.tel}</td>` : ''}<td class="n" style="font-family:var(--texte)">${tags(x.id)}</td><td>${c.rondes}</td><td>${c.presence} %</td><td style="font-family:var(--texte)">${c.derniere}</td></tr>`; }).join('')}</tbody></table></div>`;
      return `<div class="page">${tete}${outils}<div class="grille" style="grid-template-columns:2.1fr 1fr;align-items:start">${table}${fiche(f ? sel : 'f')}</div></div>`;
    }
    if (S.appareil === 'ipad-l') return `<div class="page">${tete}${outils}<div class="grille g2" style="align-items:start">${liste}${fiche(f ? sel : 'f')}</div></div>`;
    // Téléphone, iPad portrait, écran partagé : la liste, puis la fiche seule
    if (f) return `<div class="page"><button class="retour-volet" data-a="crm-fiche" data-v="">‹ Groupe</button>${fiche(sel)}</div>`;
    return `<div class="page">${tete}${outils}${liste}</div>`;
  }

  // ---------------- Dossier de ronde ----------------
  function dossier() {
    const tete = `<div class="dossier-tete"><div><h2 class="ecran">Sortie du ${dateCourte()}</h2>
      <div class="sous-titre" style="margin:0"><span>📍 ${lieuTxt()}</span><span>📅 ${dateTxt()}</span><span>👥 ${confirmes().length} confirmés</span>${etatRonde()}</div></div></div>`;
    // Plus de bouton « Inviter à cette ronde » en haut (décision de Francois, 6 déc. 2026) : on invite dans l'onglet Le groupe
    // « Créer une ronde » monte au-dessus de la ronde ouverte, avec la liste des rondes, pour ne pas la confondre
    // avec une commande de la ronde en cours (décision de Francois, 6 déc. 2026)
    const etiquette = { preparation: 'Préparation', invitations: 'Invitations', encours: 'En cours', terminee: 'Terminée' }[S.moment];
    const rondes = `<div class="rondes-barre" role="navigation" aria-label="Mes rondes"><span class="rb-titre">Mes rondes</span><div class="rb-liste">
      <button class="rb-ronde" aria-current="true"><b>${dateCourte().replace(/^\w+ /, '')}</b><small>${esc(lieuTxt().replace(/^Club de golf (de la )?/i, ''))} · ${etiquette}</small></button>
      ${[['26 juin', 'Pinegrove'], ['10 juillet', 'Rivière']].map(([d, l]) => `<button class="rb-ronde" data-a="toast" data-v="Dans la maquette, une seule ronde est remplie : celle du 12 juin."><b>${d}</b><small>${l} · Préparation</small></button>`).join('')}</div>
      ${R().configurer ? `<button class="btn principal rb-creer" data-a="creer">＋ Créer une ronde</button>` : ''}</div>`;
    const onglets = S.appareil === 'ordi' ? '' : `<div class="onglets" role="tablist">${ONGLETS.map(([k, t]) => `<button role="tab" data-a="onglet" data-v="${k}" aria-selected="${S.onglet === k}">${t}</button>`).join('')}</div>`;
    const plein = S.onglet === 'pointage' && (S.appareil.startsWith('ipad') || S.appareil === 'split') && S.moment !== 'preparation' && S.moment !== 'invitations';
    const contenu = { groupe, lieu, quatuors, jeu: jeuEcran, pointage }[S.onglet]();
    if (plein) return `<div style="display:flex;flex-direction:column;height:100%"><div style="padding:14px 18px 0">${S.appareil === 'split' ? '' : rondes + tete}${onglets}</div><div style="flex:1;min-height:0">${contenu}</div></div>`;
    if (S.appareil === 'mobile' && S.onglet === 'pointage') return `<div class="page">${onglets}${contenu}</div>`;
    return `<div class="page">${rondes}${tete}${onglets}${contenu}</div>`;
  }

  // ----- Le groupe -----
  function groupe() {
    if (S.moment === 'preparation') return `<div class="carte vide"><b>Personne n’est encore invité</b>${lieuTxt()} · ${dateTxt()}${R().configurer ? `<br><br><div class="rangee" style="justify-content:center"><button class="btn principal" data-a="inviter-habitues">Inviter mes 10 joueurs habituels</button><button class="btn" data-a="inviter-ronde">Inviter par texto</button></div>` : ''}</div>`;
    const lignes = S.invites.map(id => ({ id, r: S.reponses[id] }));
    if (S.appareil === 'ordi') {
      return `<div class="grille g2" style="grid-template-columns:2fr 1fr"><div class="carte"><h3>Joueurs</h3><table class="carte-pointage"><thead><tr><th class="n">Joueur</th><th>Index</th><th>Réponse</th><th>Quatuor</th><th></th></tr></thead><tbody>
        ${lignes.map(x => `<tr><td class="n">${J(x.id).nom}${x.id === moi() ? ' (vous)' : ''}</td><td>${String(J(x.id).index).replace('.', ',')}</td><td style="font-family:var(--texte)">${pastilleRep(x.r)}</td><td>${(S.quatuors.find(q => q.joueurs.includes(x.id)) || {}).depart || '—'}</td><td>${x.r === 'attente' && R().configurer ? `<button class="btn lien" data-a="relancer" data-v="${x.id}">Relancer</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
        <div class="carte"><h3>Invitations en attente</h3>${lignes.filter(x => x.r === 'attente').map(x => `<div class="rangee" style="padding:6px 0">${av(x.id)}<b>${J(x.id).nom}</b><span class="pastille attente pousse">Texto envoyé lundi</span></div>`).join('') || '<p class="sous-titre">Aucune.</p>'}
        ${R().configurer ? '<button class="btn plein" style="margin-top:10px" data-a="inviter-ronde">Inviter un autre joueur</button>' : ''}</div></div>`;
    }
    if (S.appareil === 'ipad-l' || S.appareil === 'ipad-p') {
      const f = J(S.ui.ficheJoueur) || J('f'), rf = S.reponses[f.id];
      const liste = `<ul class="liste">${lignes.map(x => `<li style="cursor:pointer;${x.id === f.id ? 'background:var(--douce);border-radius:10px' : ''}" data-a="fiche" data-v="${x.id}">${av(x.id)}<b>${J(x.id).nom}</b><span class="pousse">${pastilleRep(x.r)}</span></li>`).join('')}</ul>`;
      const fiche = `<div class="carte"><div class="rangee">${av(f.id)}<h3 style="margin:0">${f.nom}</h3><span class="pousse">${pastilleRep(rf)}</span></div><p class="sous-titre" style="margin-top:10px"><span>Index <b class="chiffre">${String(f.index).replace('.', ',')}</b></span><span>Cellulaire 514 555-01••</span></p>
        <p>Quatuor : <b>${(S.quatuors.find(q => q.joueurs.includes(f.id)) || {}).depart || 'pas encore placé'}</b></p>${rf === 'attente' && R().configurer ? `<button class="btn" data-a="relancer" data-v="${f.id}">Relancer par texto</button>` : ''}</div>`;
      if (S.appareil === 'ipad-p') return `<div class="carte">${liste}</div><div style="height:12px"></div>${fiche}`;
      return `<div class="grille g2"><div class="carte">${liste}</div>${fiche}</div>`;
    }
    const n = c => lignes.filter(x => x.r === c).length;
    return `<p class="sous-titre"><span class="pastille ok">${n('oui')} présents</span><span class="pastille attente">${n('attente')} en attente</span><span class="pastille non">${n('non')} absent</span></p>
      <div class="carte"><ul class="liste">${lignes.map(x => `<li>${av(x.id)}<b>${J(x.id).nom}</b><span class="pousse">${pastilleRep(x.r)}</span>${x.r === 'attente' && R().configurer ? `<button class="btn lien" data-a="relancer" data-v="${x.id}">Relancer</button>` : ''}</li>`).join('')}</ul></div>
      ${R().configurer ? '<button class="btn principal gros plein" style="margin-top:12px" data-a="inviter-ronde">Inviter par texto</button>' : ''}`;
  }

  // ----- Lieu et date : l'organisateur choisit le terrain et fixe la date (plus de vote) -----
  const HEURES = ['7 h 30', '8 h', '8 h 10', '8 h 30', '9 h', '10 h'];
  function lieu() {
    const org = R().configurer;
    if (!org) return `<div class="carte"><h3>Lieu et date</h3><p style="font-size:18px;margin:0"><b>${lieuTxt()}</b></p><p class="sous-titre">${dateTxt()} · choisis par l’organisateur</p></div>`;
    const terrains = `<div class="carte"><h3>Terrain</h3><p class="sous-titre">Votre banque de terrains. ★ = terrain principal.</p>${TERRAINS.map(([k, n, d]) => `<button class="option-vote ${S.lieu === k ? 'choisi' : ''}" style="width:100%;text-align:left" data-a="choisir-lieu" data-v="${k}"><div><b>${k === S.profil.terrain ? '★ ' : ''}${n}</b><div class="sous-titre" style="margin:0">${d}</div></div>${S.lieu === k ? '<span class="pastille ok">Choisi</span>' : '<span class="pastille">Choisir</span>'}</button>`).join('')}${astuce('terrain', 'Votre terrain n’est pas dans la liste?')}</div>`;
    const date = `<div class="carte"><h3>Date et premier départ</h3><label style="display:block;margin-bottom:10px"><small>Date</small><br><input type="date" data-champ="date" value="${S.date}" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label>
      <small>Premier départ</small><div class="choix" style="margin-top:4px">${HEURES.map(h => `<button class="txt" aria-pressed="${S.heure === h}" data-a="choisir-heure" data-v="${h}">${h}</button>`).join('')}</div>
      <p class="sous-titre" style="margin-top:12px">Réponses attendues avant le ${S.butoir}.</p></div>`;
    if (etroit()) {
      // Espace réduit : une étape à la fois
      const e = S.ui.etapeLieu || 1;
      return `<p class="sous-titre">Étape ${e} sur 2</p>${e === 1 ? terrains + '<button class="btn principal gros plein" style="margin-top:12px" data-a="etape-lieu" data-v="2">Suivant : la date</button>'
        : date + '<div class="rangee" style="margin-top:12px"><button class="btn" data-a="etape-lieu" data-v="1">‹ Terrain</button><button class="btn principal pousse" data-a="enregistrer-lieu">Enregistrer</button></div>'}`;
    }
    return `<div class="grille g2" style="align-items:start">${terrains}${date}</div><div class="rangee" style="margin-top:12px"><button class="btn principal pousse" data-a="enregistrer-lieu">Enregistrer</button></div>`;
  }

  // ----- Quatuors et départs : mêmes actions sur les trois formats, disposition selon la largeur -----
  function quatuors() {
    S.test.quatuors = true; marquerAppareil();
    if (S.moment === 'preparation') return `<div class="carte vide"><b>Pas encore de quatuors</b>Invitez d’abord les joueurs dans « Le groupe ».</div>`;
    const peutBouger = R().configurer;
    const places = S.quatuors.flatMap(q => q.joueurs);
    const dispo = confirmes().filter(id => !places.includes(id));
    const attente = S.invites.filter(id => S.reponses[id] === 'attente'), absents = S.invites.filter(id => S.reponses[id] === 'non');
    const large = S.appareil === 'ordi';
    const carteJoueur = id => `<div class="joueur ${id === moi() ? 'moi' : ''} ${S.dernierDeplace === id ? 'deplace' : ''}" ${peutBouger && !etroit() ? `draggable="true" data-glisser="${id}"` : ''}>${av(id)}<span class="nom">${J(id).nom}</span><span class="idx">${String(J(id).index).replace('.', ',')}</span>${peutBouger ? `<button class="deplacer" data-a="menu-deplacer" data-v="${id}" aria-label="Déplacer ${J(id).nom} vers…">${large ? 'Déplacer vers…' : '⇄ Déplacer'}</button>` : ''}</div>`;
    const moy = q => q.joueurs.length ? (q.joueurs.reduce((a, id) => a + J(id).index, 0) / q.joueurs.length).toFixed(1).replace('.', ',') : '—';
    const carteQuatuor = q => `<div class="quatuor" data-deposer="${q.id}"><header><b>Quatuor ${q.id}</b><small>index moyen ${moy(q)}</small><span class="depart">${q.depart}</span></header>
      ${q.joueurs.map(carteJoueur).join('')}${range(q.joueurs.length + 1, 4).map(() => `<div class="place-vide">Place libre</div>`).join('')}
      ${q.id === 1 && S.jeu.type === 'pelland' ? '<small style="color:var(--pale)">Game à Pelland : Rouges ' + nomsEq(0) + ' · Bleus ' + nomsEq(1) + '</small>' : ''}</div>`;
    const proposition = peutBouger && !S.departsConfirmes ? samuel(`Voici ma proposition. <b>Marc et Paul ont joué ensemble lors de trois des quatre dernières sorties</b> : je les ai placés dans des quatuors différents. J’ai aussi équilibré les index. Vous pouvez tout changer avant de confirmer.`, 'Proposition de Samuel') + '<div style="height:12px"></div>' : '';
    const confirmation = peutBouger ? (S.departsConfirmes
      ? `<div class="apercu-bandeau"><span>✓ Départs confirmés. Chaque joueur a reçu son heure par texto.</span><button class="btn pousse" data-a="rouvrir-departs" style="color:var(--encre)">Modifier</button></div>`
      : `<div class="apercu-bandeau"><span>${dispo.length ? `⚠️ ${dispo.length} pas placé${dispo.length > 1 ? 's' : ''}.` : 'Tout le monde est placé.'}</span><button class="btn pousse" style="color:var(--encre)" data-a="apercu-departs">Aperçu</button><button class="btn principal" data-a="confirmer-departs">Confirmer</button></div>`)
      : `<div class="apercu-bandeau"><span>Votre départ : <b>${(monQuatuor() || {}).depart || 'pas encore placé'}</b>. Seul l’organisateur déplace les joueurs.</span></div>`;
    const gauche = `<div class="carte"><h3>Disponibles</h3>${dispo.length ? dispo.map(carteJoueur).join('') : '<p class="sous-titre">Tous les confirmés sont placés.</p>'}
      ${large ? '<div data-deposer="0" class="place-vide">Glisser ici pour retirer d’un quatuor</div>' : ''}
      <h3 style="margin-top:14px">En attente</h3>${attente.map(id => `<div class="rangee" style="padding:4px 0">${av(id)}<span>${J(id).nom}</span>${S.moment === 'invitations' ? `<button class="btn lien pousse" data-a="simuler-oui" data-v="${id}" title="Simuler la réponse">Il répond oui</button>` : ''}</div>`).join('') || '<p class="sous-titre">Personne.</p>'}
      ${absents.length ? `<h3 style="margin-top:14px">Absents</h3>${absents.map(id => `<div class="rangee" style="padding:4px 0;opacity:.7">${av(id)}<span>${J(id).nom}</span></div>`).join('')}` : ''}</div>`;
    const q = monQuatuor();
    const monDepart = q && S.departsConfirmes ? `<div class="carte douce" style="margin-bottom:12px"><small>Mon départ</small><div style="font:800 ${etroit() ? 44 : 30}px var(--chiffre);color:var(--nuit)">${q.depart}</div><div>${lieuTxt()} · ${dateCourte()} · tertres ${S.profil.tertre.toLowerCase()}</div></div>` : '';
    if (q && S.departsConfirmes) S.test.depart = true;
    if (S.appareil === 'ordi') return `${proposition}<div class="quatuors-zone">${gauche}<div class="quatuors-grille">${S.quatuors.map(carteQuatuor).join('')}</div></div>${confirmation}`;
    if (S.appareil === 'ipad-l') return `${proposition}<div class="quatuors-zone" style="grid-template-columns:220px 1fr">${gauche}<div class="quatuors-grille">${S.quatuors.map(carteQuatuor).join('')}</div></div>${confirmation}`;
    // iPad portrait, écran partagé et téléphone : mon départ d'abord, un quatuor détaillé à la fois
    const sel = S.ui.quatuorSel || (q || S.quatuors[0]).id, qs = S.quatuors.find(x => x.id === sel);
    return `${monDepart}${proposition}<div class="choix" style="margin-bottom:10px">${S.quatuors.map(x => `<button class="txt" aria-pressed="${x.id === sel}" data-a="quatuor-sel" data-v="${x.id}">${x === q ? 'Mon quatuor' : 'Quatuor ' + x.id} · ${x.depart}</button>`).join('')}${peutBouger && dispo.length ? `<button class="txt" data-a="quatuor-sel" data-v="0" aria-pressed="${sel === 0}">Disponibles (${dispo.length})</button>` : ''}</div>
      ${sel === 0 ? gauche : carteQuatuor(qs)}${confirmation}`;
  }

  // ----- Jeu et conditions : le jeu, ses montants, et « Créer un enjeu » (anciennement Liste) -----
  const COMPETITIONS = ['Coupe du printemps', 'Championnat du club 2027'];
  const SORTES_BET = {
    saison: { nom: 'La saison', regle: 'Chaque joueur met le montant. Le gagnant de la saison (ex. meilleur net) prend la cagnotte à la fin de l’année.', attente: 'Se règle à la fin de la saison.', declarer: 'Déclarer le gagnant de la saison' },
    trou: { nom: 'Trou d’un coup', regle: 'Chaque joueur de la liste s’engage pour le montant ; le premier qui réussit un trou d’un coup dans l’année gagne la cagnotte. Sans trou d’un coup, personne ne doit rien.', attente: 'Personne encore. Le premier trou d’un coup inscrit sur une carte de pointage est trouvé tout seul.', declarer: 'Déclarer un trou d’un coup' },
    competition: { nom: 'Une compétition', regle: 'Chaque joueur met le montant. Le gagnant de la compétition choisie prend la cagnotte quand elle se termine.', attente: 'Se règle à la fin de la compétition.', declarer: 'Déclarer le gagnant' },
    partie: { nom: 'Cette partie', regle: 'Chaque joueur met le montant. Le gagnant de cette ronde prend la cagnotte ; le montant s’ajoute au règlement du 19e.', attente: 'Se règle au 19e de cette ronde.', declarer: 'Déclarer le gagnant' }
  };
  const portee = x => x.sorte === 'saison' ? `SAISON ${x.annee}` : x.sorte === 'competition' ? `COMPÉTITION · ${esc(x.competition || COMPETITIONS[0]).toUpperCase()}` : x.sorte === 'partie' ? `CETTE PARTIE · ${dateCourte(S.date).toUpperCase()}` : `TROU D’UN COUP · ${x.annee}`;
  const REGLAGES = [['stake', 'La game', '$'], ['leadChangeValue', 'Chaque revirement', '$'], ['perPoint', 'Chaque point d’écart', '$'], ['par3Value', 'Normale 3 (skin + normale)', '$']];
  function bets() {
    const b = S.betBrouillon, org = R().configurer;
    const form = b ? `<div class="carte" style="border-color:var(--orange)"><h3>Créer un enjeu</h3>
      <small>Pour quoi?</small><div class="choix" style="margin:4px 0 6px">${Object.entries(SORTES_BET).map(([k, x]) => `<button class="txt" aria-pressed="${b.sorte === k}" data-a="bet-sorte" data-v="${k}">${x.nom}</button>`).join('')}</div>
      <p class="sous-titre">${SORTES_BET[b.sorte].regle}</p>
      <label style="display:block"><small>Nom</small><br><input data-champ="bet-nom" value="${esc(b.nom)}" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait)"></label>
      <div class="rangee" style="margin:8px 0"><label><small>Montant par joueur ($)</small><br><input data-champ="bet-montant" inputmode="decimal" value="${b.montant}" style="width:110px;padding:10px;border-radius:10px;border:1px solid var(--trait)"></label>${b.sorte === 'competition' ? `<label><small>Compétition</small><br><select data-champ="bet-competition" style="padding:10px;border-radius:10px;border:1px solid var(--trait)">${COMPETITIONS.map(c => `<option ${b.competition === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>` : ''}<label ${b.sorte === 'partie' || b.sorte === 'competition' ? 'hidden' : ''}><small>Année</small><br><input data-champ="bet-annee" inputmode="numeric" value="${b.annee}" style="width:90px;padding:10px;border-radius:10px;border:1px solid var(--trait)"></label></div>
      <small>Les joueurs (${b.joueurs.length})</small><div class="choix" style="margin:4px 0 8px">${S.invites.concat(S.invites.length ? [] : JOUEURS.map(x => x.id)).map(id => `<button class="txt" aria-pressed="${b.joueurs.includes(id)}" data-a="bet-joueur" data-v="${id}">${J(id).nom}</button>`).join('')}</div>
      <p>Cagnotte : <b class="chiffre">${dollars(b.joueurs.length * (+b.montant || 0))}</b></p>
      <div class="rangee"><button class="btn" data-a="bet-annuler">Annuler</button><button class="btn principal pousse" data-a="bet-enregistrer">Enregistrer</button></div></div>` : '';
    const tab = S.ui.betTab || 'encours', vus = S.bets.filter(x => tab === 'termines' ? !!x.gagnant : !x.gagnant);
    const cartes = vus.map(x => `<div class="carte"><small style="color:var(--orange);font-weight:700">${portee(x)}</small><h3 style="margin:2px 0">${esc(x.nom)}</h3>
      <p style="margin:0"><b class="chiffre">${dollars(x.joueurs.length * x.montant)}</b> · ${x.joueurs.length} joueurs à ${dollars(x.montant)}</p>
      <p class="sous-titre">${x.gagnant ? `🏆 ${J(x.gagnant).nom} ${x.sorte === 'trou' ? 'a réussi un trou d’un coup' : 'gagne'} : chacun des autres lui doit ${dollars(x.montant)}.` : SORTES_BET[x.sorte].attente}</p>
      <small>${x.joueurs.map(id => J(id).nom).join(', ')}</small>${org && !x.gagnant ? `<div style="margin-top:8px"><button class="btn" data-a="bet-declarer" data-v="${x.id}">${SORTES_BET[x.sorte].declarer}</button></div>` : ''}</div>`).join('');
    return `<div class="carte douce"><div class="rangee"><h3 style="margin:0">Enjeux</h3>${org && !b ? '<button class="btn principal pousse" data-a="bet-creer">＋ Créer un enjeu</button>' : ''}</div>${org ? '' : '<p class="sous-titre">Seul l’organisateur crée un enjeu. Vous voyez ceux dont vous faites partie.</p>'}</div>${form}${cartes ? `<div class="${S.ecran === 'bets' && (S.appareil === 'ordi' || S.appareil === 'ipad-l') ? 'grille g2' : ''}" style="align-items:start">${cartes}</div>` : `<div class="carte vide"><b>${tab === 'termines' ? 'Aucun enjeu terminé' : 'Aucun enjeu en cours'}</b>${tab === 'termines' ? 'Un enjeu passe ici quand son gagnant est déclaré.' : 'Créez un enjeu pour la saison, un trou d’un coup, une compétition ou une partie.'}</div>`}`;
  }
  function betsEcran() {
    if (S.betBrouillon) S.test.bet = true;
    const tab = S.ui.betTab || 'encours', n = k => S.bets.filter(x => k === 'termines' ? !!x.gagnant : !x.gagnant).length;
    const onglets = S.appareil === 'ordi' ? '' : `<div class="onglets" role="tablist">${[['encours', 'En cours'], ['termines', 'Terminés']].map(([k, t]) => `<button role="tab" data-a="bet-tab" data-v="${k}" aria-selected="${tab === k}">${t} (${n(k)})</button>`).join('')}</div>`;
    const corps = bets();
    return `<div class="page"><h2 class="ecran">Enjeux · ${tab === 'termines' ? 'Terminés' : 'En cours'}</h2><p class="sous-titre">La saison, un trou d’un coup, une compétition ou une partie.</p>${onglets}${corps}</div>`;
  }
  const renvoiBets = () => `<div class="carte douce" style="margin-top:12px"><div class="rangee"><span>💰 Les enjeux (saison, trou d’un coup, compétition, partie) ont leur propre onglet.</span><button class="btn pousse" data-a="aller" data-v="bets">Ouvrir Enjeux</button></div></div>`;
  function jeuEcran() {
    const j = S.jeu, org = R().configurer;
    const resume = `<div class="carte douce"><h3>Résumé</h3><p style="margin:0">La game à Pelland, 4 joueurs en équipes de deux, coups de handicap ${j.mode === 'bas' ? 'au plus bas (le meilleur joue à zéro)' : 'complets'}.</p>
      <ul><li>Plus bas net du trou : 2 points ; plus haut net : 2 points à l’autre équipe ; skin : 1 point.</li><li>Press : trou × 2. Reroll : × 4.</li><li>Au 19e : ${j.stake} $ la game + ${j.leadChangeValue} $ par revirement + ${j.perPoint} $ par point d’écart + normales 3 à ${j.par3Value} $ (reportées).</li></ul>
      <p style="margin:0">Rouges : ${nomsEq(0)} · Bleus : ${nomsEq(1)}</p></div>`;
    const jeux = [['pelland', 'La game à Pelland', '4 joueurs, équipes de 2'], ['nassau', 'Nassau', '2 ou 4 joueurs'], ['skins', 'Skins', 'Chacun pour soi'], ['vegas', 'Vegas', '4 joueurs']];
    const choix = `<div class="carte"><h3>Jeu</h3>${jeux.map(([k, n, d]) => `<div class="option-vote ${j.type === k ? 'choisi' : ''}"><div><b>${n}</b><div class="sous-titre" style="margin:0">${d}</div></div>${j.type === k ? '<span class="pastille ok">Choisi</span>' : org ? `<button class="btn" data-a="toast" data-v="Les autres jeux suivent le même gabarit : maquette pour la game à Pelland seulement.">Choisir</button>` : ''}</div>`).join('')}${astuce('jeu', 'Vous voulez un autre jeu?')}</div>`;
    if (etroit()) {
      // Téléphone : le résumé, puis un réglage à la fois pour l'organisateur
      if (S.ui.reglage && org) { const [k, t] = REGLAGES.find(x => x[0] === S.ui.reglage); return `<button class="retour-volet" data-a="reglage" data-v="">‹ Retour</button><div class="carte"><h3>${t}</h3><div class="choix">${[1, 2, 5, 10, 20].map(v => `<button aria-pressed="${j[k] === v}" data-a="regler" data-v="${k}:${v}">${v} $</button>`).join('')}</div></div>`; }
      return `${resume}${org ? `<div class="carte"><h3>Réglages</h3><ul class="liste"><li style="cursor:pointer" data-a="toast" data-v="Choix du jeu : même liste que sur l’ordinateur."><span>Jeu</span><b class="pousse">La game à Pelland</b><span>›</span></li>${REGLAGES.map(([k, t]) => `<li style="cursor:pointer" data-a="reglage" data-v="${k}"><span>${t}</span><b class="pousse chiffre">${j[k]} $</b><span>›</span></li>`).join('')}</ul></div>` : ''}${renvoiBets()}`;
    }
    const params = `<div class="carte"><h3>Montants</h3>${REGLAGES.map(([k, t]) => `<div class="rangee" style="padding:6px 0"><span>${t}</span><span class="pousse">${org ? `<button class="pm" style="width:40px;height:40px" data-a="regler" data-v="${k}:${Math.max(0, j[k] - 1)}">−</button> <b class="chiffre" style="display:inline-block;width:46px;text-align:center">${j[k]} $</b> <button class="pm" style="width:40px;height:40px" data-a="regler" data-v="${k}:${j[k] + 1}">+</button>` : `<b class="chiffre">${j[k]} $</b>`}</span></div>`).join('')}</div>`;
    if (S.appareil === 'ipad-p') return `${resume}<div style="height:12px"></div>${choix}${params}${renvoiBets()}`;
    if (S.appareil === 'ipad-l') return `<div class="grille g2" style="align-items:start"><div>${resume}${renvoiBets()}</div><div>${choix}${params}</div></div>`;
    return `<div class="grille g3" style="align-items:start">${choix}${params}${resume}</div>${renvoiBets()}`;
  }

  // ----- Pointage -----
  function pointage() {
    if (S.moment === 'preparation' || S.moment === 'invitations') {
      const pret = S.departsConfirmes && R().configurer;
      return `<div class="carte vide"><b>La ronde n’est pas démarrée</b>Le pointage s’ouvre quand l’organisateur démarre la ronde, le jour de la sortie.${pret ? '<br><br><button class="btn principal" data-a="demarrer">Démarrer la ronde</button>' : ''}</div>`;
    }
    S.test.pointage = true; marquerAppareil();
    const dix = `<div id="dix-neuf" style="margin-top:16px"><h3 class="ecran-sous">⛳ Le 19e</h3>${resultat()}</div>`;
    if (S.appareil === 'mobile') {
      if (S.ui.carteMobile) return `<button class="retour-volet" data-a="carte-mobile" data-v="">‹ Saisie du trou</button>${carteComplete()}`;
      const saisie = saisieTrou(S.ui.trouSel || S.trouCourant, true) + `<button class="btn plein" style="margin-top:10px" data-a="carte-mobile" data-v="1">Voir la carte complète</button>`;
      return fini() ? dix + `<div style="height:12px"></div>` + saisie : saisie + dix;
    }
    if (S.appareil === 'ordi') return pointageOrdi() + dix;
    return suivreRonde();
  }
  const statutTrou = h => S.attente.includes(h) ? '<span class="pastille sync">En attente de synchro</span>' : S.corrections.some(c => c.trou === h) ? '<span class="pastille corr">Corrigé</span>'
    : S.trous.includes(h) ? '<span class="pastille ok">Confirmé</span>' : h === S.trouCourant && !fini() ? (S.brouillon && S.brouillon.scores.some(v => v != null) ? '<span class="pastille attente">Incomplet</span>' : '<span class="pastille attente">À jouer</span>') : '';

  // Saisie d'un trou (téléphone, et volet central de l'iPad)
  function saisieTrou(h, telephone) {
    const g = jeu(), info = trouInfo(h), enregistre = S.trous.includes(h);
    const nav = `<div class="trou-tete"><button class="fleche" data-a="trou" data-v="${Math.max(1, h - 1)}" aria-label="Trou précédent">‹</button><div class="titre-trou">Trou ${h} · normale ${info.par}<small>${info.verges} verges · difficulté ${info.si}${telephone ? ` · ${(monQuatuor() || {}).depart || ''}` : ''}</small></div><button class="fleche" data-a="trou" data-v="${Math.min(18, h + 1)}" aria-label="Trou suivant">›</button></div>`;
    if (enregistre && !(S.corrige && S.corrige.trou === h)) return nav + trouEnregistre(g, h, telephone);
    if (S.corrige && S.corrige.trou === h) return nav + correction(h);
    if (h !== S.trouCourant) return nav + `<div class="carte vide" style="margin-top:12px"><b>Pas encore joué</b>Le trou en cours est le ${S.trouCourant}.<br><br><button class="btn" data-a="trou" data-v="${S.trouCourant}">Aller au trou ${S.trouCourant}</button></div>`;
    const b = S.brouillon && S.brouillon.trou === h ? S.brouillon : (S.brouillon = { trou: h, scores: [null, null, null, null], skin: undefined, compris: null });
    const peut = R().confirmer;
    // Question du jeu avant le départ du trou : press, puis reroll (moteur : nextPrompt)
    const np = L.nextPrompt(g);
    let question = '';
    if (np && np.hole === h && (np.type === 'press' || np.type === 'reroll') && !b.scores.some(v => v != null)) {
      question = `<div class="question"><b>${np.text}</b><small>${np.type === 'press' ? 'Les ' + EQ[np.team] + ' tirent de l’arrière : un press double les points du trou.' : 'Un reroll fait compter le trou quatre fois.'}</small><div class="choix" style="margin-top:8px">${peut ? `<button class="txt" data-a="${np.type}" data-v="oui">${np.type === 'press' ? 'Press' : 'Reroll'}</button><button class="txt" data-a="${np.type}" data-v="non">Pas de ${np.type}</button>` : '<small>Le responsable de la carte répond.</small>'}</div></div>`;
    }
    const ev = (S.events[h] || {}), mult = ev.reroll ? '×4' : (ev.presses || []).length ? '×2' : '';
    const compris = b.compris ? `<div class="carte" style="margin:10px 0;padding:12px"><div class="transcrit">« ${b.compris.texte} »</div><div style="margin-top:6px"><b>J’ai compris :</b> ${b.compris.noms.map(([n, v]) => `${n} ${v}`).join(', ')}.${b.scores.some(v => v == null) ? ` <b style="color:var(--bouton)">Il manque ${PARTIE.map((id, i) => b.scores[i] == null ? J(id).nom : null).filter(Boolean).join(' et ')}.</b>` : ''}</div></div>` : '';
    const lignes = PARTIE.map((id, i) => {
      const v = b.scores[i], manque = b.compris && v == null;
      return `<div class="score-ligne equipe-${equipeDe(i)}" ${manque ? 'style="background:#fff7ef;border-radius:12px"' : ''}><span class="point-eq"></span><div class="nom">${J(id).nom}<small>${EQ[equipeDe(i)]} · ${coupsTxt(g, h, i)}</small></div>
        ${peut ? `<button class="pm" data-a="pm" data-v="${i}:-1" aria-label="Moins un pour ${J(id).nom}">−</button>` : ''}<span class="val ${v == null ? 'vide' : ''}">${v == null ? '–' : v}</span>${peut ? `<button class="pm" data-a="pm" data-v="${i}:1" aria-label="Plus un pour ${J(id).nom}">+</button>` : ''}</div>
        ${manque && peut ? `<div class="choix" style="margin:6px 0 10px 20px">${range(info.par - 1, info.par + 3).map(n => `<button data-a="fixer" data-v="${i}:${n}">${n}</button>`).join('')}</div>` : ''}`;
    }).join('');
    const complet = b.scores.every(v => v != null);
    const skinQ = complet && peut ? `<div class="question"><b>Skin ou pas de skin au ${h}?</b><div class="choix">${PARTIE.map((id, i) => `<button class="txt" aria-pressed="${b.skin === i}" data-a="skin" data-v="${i}"><span class="equipe-${equipeDe(i)}"><span class="point-eq"></span></span> ${J(id).nom}</button>`).join('')}<button class="txt" aria-pressed="${b.skin === -1}" data-a="skin" data-v="-1">Pas de skin</button></div></div>` : '';
    const pret = complet && b.skin !== undefined;
    const dictee = peut ? `<div class="dictee" style="margin:12px 0"><button class="micro ${S.ecoute ? 'ecoute' : ''}" data-a="dicter" aria-label="Dicter les scores">🎤</button><div><b>${S.ecoute ? 'Je t’écoute…' : 'Dicte le trou'}</b><div class="transcrit">${S.ecoute ? '« François quatre, Marc cinq… »' : 'Ex. : « François 4, Marc 5, Daniel 4, Luc 6 »'}</div></div></div>`
      : `<div class="samuel" style="margin:12px 0"><img src="${RACINE}samuel.webp" alt=""><p>${J('f').nom} tient la carte de votre quatuor. Vous verrez les points dès qu’il confirme le trou.</p></div>`;
    return `${nav}${mult ? `<p style="text-align:center;margin:6px 0"><span class="pastille attente">Trou pressé ${mult}</span></p>` : ''}${question}${dictee}${compris}<div class="carte" style="padding:4px 12px">${lignes}</div>${skinQ}
      ${peut ? `<button class="btn principal gros plein" style="margin-top:12px" data-a="confirmer-trou" ${pret ? '' : 'disabled'}>${pret ? `Confirmer le trou ${h}` : complet ? 'Indiquez la skin pour confirmer' : 'Score incomplet'}</button>` : ''}
      ${S.horsLigne ? '<p class="sous-titre" style="margin-top:8px">Hors ligne : le trou sera gardé ici et envoyé dès le retour du réseau.</p>' : ''}`;
  }
  function coupsTxt(g, h, i) { const c = L.strokesOnHole(g.players[i].strokes, trouInfo(h).si); return c > 0 ? `reçoit ${c} coup${c > 1 ? 's' : ''}` : 'aucun coup'; }
  function trouEnregistre(g, h, telephone) {
    const ht = L.holeTotal(g, h), corr = S.corrections.filter(c => c.trou === h);
    const res = ht ? (ht[0] === ht[1] ? 'Trou égal' : `${EQ[ht[0] > ht[1] ? 0 : 1]} +${Math.max(...ht)}`) : '—';
    return `<div class="carte" style="padding:4px 12px;margin-top:10px">${PARTIE.map((id, i) => `<div class="score-ligne equipe-${equipeDe(i)}"><span class="point-eq"></span><div class="nom">${J(id).nom}<small>net ${L.netScore(g, h, i)}</small></div><span class="val">${g.scores[h][i]}</span></div>`).join('')}</div>
      <div class="points-trou"><div class="rangee"><span class="gros">${res}</span>${statutTrou(h)}<span class="pousse">${L.totalText(g)}</span></div>
      <details><summary>Voir le détail du calcul</summary><p>${L.describeHolePoints(g, h)}</p><p>${L.describeSkin(g, h)} ${L.describePar3(g, h)}</p>${corr.map(c => `<p>✎ ${c.par} a corrigé ${J(PARTIE[c.joueur]).nom} : ${c.avant} → ${c.apres} (${c.note}).</p>`).join('')}</details></div>
      ${S.dernierConfirme === h ? `<div style="margin-top:10px">${samuel(explicationTrou(g, h))}</div>` : ''}
      <div class="rangee" style="margin-top:12px">${R().corriger ? `<button class="btn" data-a="corriger" data-v="${h}">✎ Corriger ce trou</button>` : ''}${h < 18 && (S.trous.includes(h + 1) || h + 1 === S.trouCourant) ? `<button class="btn principal pousse ${telephone ? 'gros' : ''}" data-a="trou" data-v="${h + 1}">Trou ${h + 1} →</button>` : ''}${fini() ? `<button class="btn principal pousse" data-a="voir-19e">Voir le 19e →</button>` : ''}</div>`;
  }
  function explicationTrou(g, h) {
    const r = L.holePoints(g, h), ht = L.holeTotal(g, h);
    if (!r) return 'Trou enregistré.';
    const bas = r.low.team != null ? `${r.low.players.map(i => g.players[i].name).join(' et ')} ${r.low.players.length > 1 ? 'ont' : 'a'} le plus bas net (${r.low.net}) : 2 points aux ${EQ[r.low.team]}.` : 'Égalité au plus bas net : personne ne prend les 2 points.';
    const fin = ht[0] === ht[1] ? 'Le trou est égal.' : `Au net, les ${EQ[ht[0] > ht[1] ? 0 : 1]} prennent ${Math.max(...ht)} point${Math.max(...ht) > 1 ? 's' : ''}.`;
    return `${bas} ${fin} ${L.totalText(g)}`;
  }
  // Correction d'un trou déjà confirmé : on voit avant / après, points et règlement
  function correction(h) {
    const c = S.corrige, avant = jeu(), apres = jeu({ ...S, scores: { ...S.scores, [h]: c.scores } });
    const ma = argent(avant), mb = argent(apres), ha = L.holeTotal(avant, h), hb = L.holeTotal(apres, h);
    const t = x => x[0] === x[1] ? 'égal' : `${EQ[x[0] > x[1] ? 0 : 1]} +${Math.max(...x)}`;
    const mt = m => m.tie ? 'égalité' : `${dollars(m.tot)} par joueur aux ${EQ[m.k]}`;
    return `<div class="carte" style="padding:4px 12px;margin-top:10px;border-color:#b9a3dc">${PARTIE.map((id, i) => `<div class="score-ligne equipe-${equipeDe(i)}"><span class="point-eq"></span><div class="nom">${J(id).nom}<small>avant : ${S.scores[h][i]}</small></div><button class="pm" data-a="pm-corr" data-v="${i}:-1">−</button><span class="val ${c.scores[i] !== S.scores[h][i] ? 'mod' : ''}">${c.scores[i]}</span><button class="pm" data-a="pm-corr" data-v="${i}:1">+</button></div>`).join('')}</div>
      <div class="points-trou"><b>Effet de la correction</b><div class="calc-ligne"><span>Trou ${h}</span><span>${t(ha)} → ${t(hb)}</span></div><div class="calc-ligne"><span>Partie</span><span>${L.totalText(avant).replace('.', '')} → ${L.totalText(apres).replace('.', '')}</span></div><div class="calc-ligne"><span>Règlement</span><span>${mt(ma)} → ${mt(mb)}</span></div></div>
      <div class="rangee" style="margin-top:12px"><button class="btn" data-a="annuler-corr">Annuler</button><button class="btn principal pousse" data-a="enregistrer-corr">Enregistrer la correction</button></div>`;
  }

  // iPad : suivre la ronde (trous à gauche, trou choisi au centre, classement à droite si la largeur le permet)
  function suivreRonde() {
    const h = S.ui.trouSel || S.trouCourant;
    const liste = `<div class="trous-liste">${range(1, 18).map(x => `<button data-a="trou" data-v="${x}" aria-current="${x === h}"><span class="n">${x}</span><span><b>Normale ${trouInfo(x).par}</b><br><span class="info">${trouInfo(x).verges} v · ${S.trous.includes(x) ? (() => { const ht = L.holeTotal(jeu(), x); return ht ? (ht[0] === ht[1] ? 'égal' : `${EQ[ht[0] > ht[1] ? 0 : 1]} +${Math.max(...ht)}`) : ''; })() : '—'}</span></span>${statutTrou(x)}</button>`).join('')}</div>`;
    const classe = classement(), v = S.ui.volet || 'trou';
    const trou = v === 'carte' ? `<div style="overflow:auto">${carteComplete()}</div>` : v === '19e' ? `<div id="dix-neuf">${resultat()}</div>` : saisieTrou(h, false);
    if (S.appareil === 'ipad-l') {
      const bascule = `<div class="choix" style="margin-bottom:10px"><button class="txt" aria-pressed="${v !== 'carte'}" data-a="volet" data-v="trou">Trou ${h}</button><button class="txt" aria-pressed="${v === 'carte'}" data-a="volet" data-v="carte">Carte de pointage</button><button class="txt" aria-pressed="${v === '19e'}" data-a="volet" data-v="19e">19e</button></div>`;
      return `<div class="suivre"><section aria-label="Trous">${liste}</section><section aria-label="Trou ${h}">${bascule}${trou}</section><section aria-label="Classement">${classe}</section></div>`;
    }
    // Portrait ou écran partagé : un volet à la fois ; le trou choisi et la saisie en cours sont gardés
    const seg = `<div class="choix" style="padding:0 14px 10px">${[['liste', 'Trous'], ['trou', 'Trou ' + h], ['carte', 'Carte'], ['classement', 'Classement'], ['19e', '19e']].map(([k, x]) => `<button class="txt" aria-pressed="${v === k}" data-a="volet" data-v="${k}">${x}</button>`).join('')}</div>`;
    return `${seg}<div class="suivre un-volet" style="padding-top:0;height:calc(100% - 64px)"><section>${v === 'liste' ? liste : v === 'classement' ? classe : trou}</section></div>`;
  }
  function classement() {
    const g = jeu(), m = argent(g), tot = L.teamPoints(g);
    const pj = PARTIE.map((id, i) => { const t = L.totals(g, i); return { id, i, t }; }).sort((a, b) => a.t.netToPar - b.t.netToPar);
    const signe = n => n === 0 ? 'N' : n > 0 ? '+' + n : String(n);
    return `<h3>Classement</h3><div class="score-equipes">${[0, 1].map(t => `<div class="equipe-${t}"><small>${EQ[t]}</small><b>${tot.tot[t]}</b><small>${nomsEq(t)}</small></div>`).join('')}</div>
      <p style="margin:10px 0">${L.totalText(g)} ${m.tie ? '' : `<br><b>${fini() ? 'Gain' : 'En ce moment'} : ${dollars(m.tot)}</b> par joueur pour les ${EQ[m.k]}.`}</p>
      <table class="carte-pointage"><thead><tr><th class="n">Joueur</th><th>Brut</th><th>Net</th><th>vs N</th></tr></thead><tbody>${pj.map(x => `<tr><td class="n"><span class="equipe-${equipeDe(x.i)}"><span class="point-eq"></span></span> ${J(x.id).nom}</td><td>${x.t.gross}</td><td>${x.t.net}</td><td>${signe(x.t.netToPar)}</td></tr>`).join('')}</tbody></table>
      <button class="btn plein" style="margin-top:12px" data-a="voir-19e">Voir le 19e</button>`;
  }
  function carteComplete() {
    const g = jeu(), h = S.ui.trouSel || S.trouCourant, [a, b] = [1, 18];
    const ligne = x => { const sc = g.scores[x]; const cor = S.corrections.filter(c => c.trou === x); return `<tr class="${x === h ? 'sel' : ''}" style="cursor:pointer" data-a="trou" data-v="${x}"><td class="n">${x}</td><td>${trouInfo(x).par}</td><td>${trouInfo(x).verges}</td>${PARTIE.map((_, i) => { const v = sc ? sc[i] : null; return `<td>${v == null ? '' : `<span class="${v < trouInfo(x).par ? 'oiselet' : ''} ${cor.some(c => c.joueur === i) ? 'corrige' : ''}">${v}</span>`}</td>`; }).join('')}<td style="font-family:var(--texte);font-size:12px;text-align:left">${sc ? L.calcText(g, x) : ''}</td><td>${statutTrou(x)}</td></tr>`; };
    const sous = (t, x, y) => `<tr class="sous-total"><td class="n">${t}</td><td>${range(x, y).reduce((s, k) => s + trouInfo(k).par, 0)}</td><td></td>${PARTIE.map((_, i) => `<td>${range(x, y).reduce((s, k) => s + ((g.scores[k] || [])[i] || 0), 0) || ''}</td>`).join('')}<td></td><td></td></tr>`;
    const carte = `<div class="carte" style="overflow:auto"><h3>Carte complète · Quatuor 1</h3><table class="carte-pointage"><thead><tr><th class="n">Trou</th><th>N</th><th>Verges</th>${PARTIE.map((id, i) => `<th><span class="equipe-${equipeDe(i)}"><span class="point-eq"></span></span> ${J(id).nom}</th>`).join('')}<th class="n">Calcul</th><th></th></tr></thead><tbody>${range(a, 9).map(ligne).join('')}${sous('Aller', 1, 9)}${range(10, b).map(ligne).join('')}${sous('Retour', 10, 18)}</tbody></table></div>`;
    return carte;
  }
  function pointageOrdi() {
    const h = S.ui.trouSel || S.trouCourant, carte = carteComplete();
    const corr = `<div class="carte"><h3>Corrections</h3>${S.corrections.map(c => `<p style="margin:4px 0">✎ Trou ${c.trou} : ${J(PARTIE[c.joueur]).nom} ${c.avant} → ${c.apres}, par ${c.par} (${c.note}).</p>`).join('') || '<p class="sous-titre">Aucune.</p>'}${R().corriger ? '<small>Cliquez sur un trou de la carte pour le corriger.</small>' : '<small>Seul l’organisateur corrige.</small>'}</div>`;
    return `<div class="grille" style="grid-template-columns:1.6fr 1fr;align-items:start">${carte}<div><div class="carte">${saisieTrou(h, false)}</div><div class="carte">${classement()}</div>${corr}</div></div>`;
  }

  // ----- Le 19e (dans Pointage) : résultat, qui doit quoi à qui, détail du calcul -----
  function resultat() {
    if (!S.trous.length) return `<div class="carte vide"><b>Pas encore de résultat</b>Le 19e se remplit trou par trou pendant la partie.</div>`;
    const g = jeu(), m = argent(g);
    const dettes = m.tie ? [] : EQUIPES[m.o].map((pi, x) => ({ de: PARTIE[pi], a: PARTIE[EQUIPES[m.k][x]], montant: m.tot }));
    const titre = fini() ? 'Résultat final' : `Après ${S.trous.length} trous (provisoire)`;
    const bulle = samuel(m.tie ? 'Égalité : personne ne doit rien.' : `Les ${EQ[m.k]} ${fini() ? 'gagnent' : 'mènent'} par ${m.d} point${m.d > 1 ? 's' : ''}. Chaque joueur des ${EQ[m.o]} remet ${dollars(m.tot)} à un joueur des ${EQ[m.k]} : ${m.parts.filter(p => p[0]).map(p => `${dollars(p[0])} pour ${p[1].toLowerCase()}`).join(', ')}.`);
    const maj = S.derniereCorrection ? `<p class="pastille corr" style="margin:8px 0">Mis à jour après la correction du trou ${S.derniereCorrection.trou} : ${S.derniereCorrection.avant} → ${S.derniereCorrection.apres}</p>` : '';
    const reglements = `<div class="carte"><h3>Qui doit quoi à qui</h3>${dettes.map(d => { const k = d.de + d.a, ok = S.reglements[k]; return `<div class="dette">${av(d.de)}<span><b>${J(d.de).nom}</b> → <b>${J(d.a).nom}</b><br><small>${ok ? '✓ Réglé' : 'À régler'}</small></span><span class="montant">${dollars(d.montant)}</span>${fini() ? `<button class="btn" data-a="regle" data-v="${k}">${ok ? 'Annuler' : 'Réglé'}</button>` : ''}</div>`; }).join('') || '<p>Égalité, rien à régler.</p>'}${maj}</div>`;
    const detail = `<div class="carte"><h3>Détail du calcul</h3>${m.parts.map(p => `<div class="calc-ligne"><span>${p[1]}</span><span>${dollars(p[0])}</span></div>`).join('')}<div class="calc-ligne" style="font-weight:800"><span>Par joueur</span><span>${dollars(m.tot)}</span></div>
      <details style="margin-top:8px" ${S.ui.detail ? 'open' : ''} data-a="detail-ouvert"><summary style="cursor:pointer;color:var(--bouton);font-weight:650;min-height:36px">Trou par trou</summary>${S.trous.map(h => `<div class="calc-ligne"><span>Trou ${h}${S.corrections.some(c => c.trou === h) ? ' ✎' : ''}</span><span style="font-family:var(--texte);font-weight:500">${L.calcText(g, h)}</span></div>`).join('')}
      <p style="font-size:13px">Revirements : ${m.lc}. Normales 3 : ${m.p3.results.map(r => `trou ${r.hole} ${r.status === 'won' ? `${EQ[r.team]} ${r.amount} $` : r.status === 'carried' ? `reporté (${r.value} $)` : 'à venir'}`).join(' · ')}.</p></details></div>`;
    const cls = `<div class="carte">${classement().replace(/<button[^>]*>Voir le 19e<\/button>/, '')}</div>`;
    if (S.appareil === 'mobile' || S.appareil === 'split') {
      return `<h3>${titre}</h3>${bulle}<div style="height:12px"></div>${reglements}${S.ui.detail19 ? detail + cls : `<button class="btn plein gros" style="margin-top:12px" data-a="detail19">Voir le détail du calcul</button>`}`;
    }
    if (S.appareil.startsWith('ipad')) return `<h3>${titre}</h3>${bulle}<div style="height:12px"></div><div class="grille g2">${cls}<div>${reglements}${detail}</div></div>`;
    return `<h3>${titre}</h3>${bulle}<div style="height:12px"></div><div class="grille g3" style="align-items:start">${cls}${detail}${reglements}</div>`;
  }

  // ---------------- Apprendre ----------------
  const CAPSULES = [['Académie', 'Le swing en trois temps'], ['Académie', 'Le petit jeu autour du vert'], ['Laboratoire', 'Mesurer ses distances, en verges'], ['Règles', 'Balle perdue ou hors limites'], ['Règles', 'La game à Pelland en 6 étapes'], ['Étiquette', 'Réparer les marques sur le vert']];
  function apprendre() {
    const sel = S.ui.capsule;
    const liste = `<div class="capsules">${CAPSULES.map(([s, t], i) => `<button class="capsule" data-a="capsule" data-v="${i}" ${i === sel ? 'style="border-color:var(--orange)"' : ''}><small>${s}</small><br><b>${t}</b><br><span style="color:var(--pale);font-size:13px">1 min · animation</span></button>`).join('')}</div>`;
    const anim = i => `<div class="anim ${S.pause ? 'pause' : ''} ${S.appareil === 'mobile' ? 'plein' : ''}"><div class="commandes"><button data-a="pause">${S.pause ? '▶ Reprendre' : '⏸ Pause'}</button><button data-a="rejouer">↺ Rejouer</button><button data-a="capsule" data-v="${(i + 1) % CAPSULES.length}">Suivant ›</button>${S.appareil === 'mobile' ? '<button class="pousse" data-a="capsule" data-v="-1" aria-label="Fermer">✕</button>' : ''}</div><div class="balle" ${S.rejoue ? `style="animation-name:vol;animation-delay:0s" data-r="${S.rejoue}"` : ''}></div><div class="drapeau">⛳</div><div class="legende">${samuel(`<b>${CAPSULES[i][1]}.</b> Regarde la balle : on vise le centre du vert, pas le drapeau, quand il est près d’un obstacle.`)}</div></div>`;
    if (S.appareil === 'mobile' || S.appareil === 'split') return `<div class="page"><h2 class="ecran">Apprendre</h2><p class="sous-titre">Académie, Laboratoire, Règles et Étiquette</p>${liste}${sel != null && sel >= 0 ? anim(sel) : ''}</div>`;
    if (S.appareil === 'ordi') return `<div class="page"><h2 class="ecran">Apprendre</h2><p class="sous-titre">Académie, Laboratoire, Règles et Étiquette</p>${sel != null && sel >= 0 ? anim(sel) + '<div style="height:14px"></div>' : ''}${liste}</div>`;
    return `<div class="page"><h2 class="ecran">Apprendre</h2><div class="grille g2" style="grid-template-columns:1fr 1.4fr;align-items:start"><div>${liste.replace('class="capsules"', 'class="capsules" style="grid-template-columns:1fr"')}</div>${anim(sel != null && sel >= 0 ? sel : 0)}</div></div>`;
  }
  // ---------------- Résultats : Argent, Compétitions, Parties (menu principal) ----------------
  const PARTIES_PASSEES = [['29 mai', 'Pinegrove', 'Bleus +6', -23], ['15 mai', 'Club de la Rivière', 'Rouges +4', 19], ['1er mai', 'Pinegrove', 'Égalité', 0]];
  // Résultats : Compétitions et Parties ; plus d'Argent (décision de Francois, 6 déc. 2026)
  function resultats() {
    S.test.historique = true; marquerAppareil();
    const tab = S.ui.resTab || 'parties', g = S.trous.length ? jeu() : null, m = g ? argent(g) : null;
    const monGain = m && !m.tie ? (EQUIPES[m.k].map(i => PARTIE[i]).includes(moi()) ? m.tot : PARTIE.includes(moi()) ? -m.tot : 0) : 0;
    const onglets = S.appareil === 'ordi' ? '' : `<div class="onglets" role="tablist">${[['comps', 'Compétitions'], ['parties', 'Parties']].map(([k, x]) => `<button role="tab" data-a="res-tab" data-v="${k}" aria-selected="${tab === k}">${x}</button>`).join('')}</div>`;
    const signe = n => n > 0 ? `+${dollars(n)}` : n < 0 ? `−${dollars(-n)}` : '0 $';
    let contenu;
    if (tab === 'parties') {
      const courante = g ? `<li style="cursor:pointer" data-a="voir-19e"><span>⛳</span><span><b>Sortie du ${dateCourte()}</b><br><small>${lieuTxt()} · ${fini() ? 'terminée' : `en cours, trou ${S.trouCourant}`}</small></span><span class="pousse" style="text-align:right">${L.totalText(g)}<br><b class="chiffre">${signe(monGain)}</b></span><span>›</span></li>` : '';
      contenu = `<div class="carte"><h3>Parties</h3><ul class="liste">${courante}${PARTIES_PASSEES.map(([d, t, r, v]) => `<li style="cursor:pointer" data-a="toast" data-v="Bilan de la sortie du ${d} : même écran que le 19e du Pointage."><span>⛳</span><span><b>Sortie du ${d}</b><br><small>${t}</small></span><span class="pousse" style="text-align:right">${r}<br><b class="chiffre">${signe(v)}</b></span><span>›</span></li>`).join('')}</ul></div>`;
    } else {
      contenu = `<div class="carte"><h3>Compétitions</h3><ul class="liste"><li><span>🏆</span><span><b>Coupe du printemps</b><br><small>3 rondes sur 5 · vous êtes 4e</small></span><span class="pousse pastille ok">En cours</span></li><li><span>🏆</span><span><b>Championnat du club 2026</b><br><small>Terminé · Marc gagne</small></span><span class="pousse pastille">Terminé</span></li></ul>${astuce('competition', 'Une nouvelle compétition?')}</div>`;
    }
    return `<div class="page"><h2 class="ecran">Résultats</h2><p class="sous-titre">Compétitions et Parties. Une partie ouvre son bilan (le 19e) ; ce que vous avez gagné ou perdu est indiqué à côté.</p>${onglets}${contenu}</div>`;
  }

  // ---------------- Réglages : profil, carte de membre, forfait, factures, testeur bêta ----------------
  const SECTIONS_REG = [['profil', 'Profil'], ['carte', 'Carte de membre'], ['forfait', 'Mon forfait'], ['factures', 'Factures et paiements'], ['beta', 'Testeur bêta']];
  function reglages() {
    S.test.reglages = true; marquerAppareil();
    const p = S.profil, sec = S.ui.regTab || 'profil';
    const champ = (lib, cle, val, attr = '') => `<label style="display:block;margin:8px 0"><small>${lib}</small><br><input data-champ="profil-${cle}" value="${esc(val)}" ${attr} style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label>`;
    const contenu = {
      profil: () => `<div class="carte"><h3>Profil</h3><div class="rangee"><button class="compte-rond" style="width:72px;height:72px" data-a="photo-profil" title="Changer la photo">${p.photo ? '<span class="av" style="width:64px;height:64px;font-size:20px">Fr</span>' : '📷'}</button><small>Touchez le rond pour ${p.photo ? 'changer' : 'ajouter'} votre photo.</small></div>
        ${champ('Nom', 'nom', p.nom)}${champ('Index', 'index', p.index, 'inputmode="decimal"')}
        <small>Terrain principal</small><div class="choix" style="margin:4px 0 8px">${TERRAINS.map(([k, n]) => `<button class="txt" aria-pressed="${p.terrain === k}" data-a="profil-terrain" data-v="${k}">${n.replace('Club de golf ', '')}</button>`).join('')}</div>
        <small>Tertre par défaut</small><div class="choix" style="margin:4px 0 8px">${['Noirs', 'Bleus', 'Blancs', 'Rouges'].map(x => `<button class="txt" aria-pressed="${p.tertre === x}" data-a="profil-tertre" data-v="${x}">${x}</button>`).join('')}</div>
        <p class="sous-titre">Les organisateurs voient ces informations. Le tertre par défaut sert quand vous répondez Oui sans en choisir un.</p>
        <button class="btn principal ${etroit() ? 'gros plein' : ''}" data-a="profil-enregistrer">Enregistrer</button></div>`,
      carte: () => `<div class="carte"><h3>Carte de membre</h3>${p.carte ? '<div class="carte douce" style="text-align:center;padding:26px"><b>Carte du Club de la Rivière</b><br><small>Membre 0427 · saison 2027</small></div>' : '<p class="sous-titre">Aucune carte pour l’instant.</p>'}
        <div class="rangee" style="margin-top:10px"><button class="btn" data-a="carte-membre" data-v="photo">📷 Prendre une photo</button><button class="btn principal" data-a="carte-membre" data-v="fichier">Téléverser ma carte</button></div></div>`,
      forfait: () => `<div class="carte"><h3>Mon forfait</h3><p class="sous-titre">Prix avant taxes. Tout reste gratuit jusqu’à l’activation des paiements.</p>
        <div class="grille ${etroit() ? '' : 'g3'}">${Object.entries(FORFAITS).map(([k, f]) => `<div class="carte ${S.forfait === k ? '' : ''}" style="${S.forfait === k ? 'border:2px solid var(--marque)' : ''}"><b>${f.nom}</b><div class="chiffre" style="margin:4px 0">${f.prix}</div><ul style="padding-left:18px;margin:6px 0;font-size:14px">${f.inclus.map(x => `<li>${x}</li>`).join('')}</ul>${S.forfait === k ? '<span class="pastille ok">Votre forfait</span>' : '<span class="pastille">Bientôt offert</span>'}</div>`).join('')}</div></div>`,
      factures: () => `<div class="carte"><h3>Factures et paiements</h3>${S.paiements.length ? `<ul class="liste">${S.paiements.map(x => `<li><span>${x[0]}</span><span>${x[1]}</span><b class="pousse chiffre">${x[2]}</b><button class="btn lien">Reçu</button></li>`).join('')}</ul>` : '<div class="vide" style="padding:20px"><b>Aucun paiement</b>Vos reçus et l’historique des paiements apparaîtront ici après le premier paiement.</div>'}
        <button class="btn lien" data-a="simuler-paiement">${S.paiements.length ? 'Revenir à l’état vide (maquette)' : 'Voir avec un paiement (maquette)'}</button></div>`,
      beta: () => `<div class="carte"><h3>Testeur bêta</h3>${S.codeTesteur === 'ok' ? '<p><span class="pastille ok">Mode testeur actif</span></p>' : S.codeTesteur === 'saisie' ? `<div class="rangee"><input data-champ="code" placeholder="ex. BETA-7K2Q" style="flex:1;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px;text-transform:uppercase"><button class="btn principal" data-a="code-valider">Valider</button></div>` : '<button class="btn" data-a="code-ouvrir">J’ai un code de testeur</button>'}</div>`
    }[sec]();
    const menu = `<div class="carte" style="padding:6px">${SECTIONS_REG.map(([k, x]) => `<button class="btn" style="width:100%;justify-content:flex-start;border:0;${sec === k ? 'background:var(--douce)' : ''}" data-a="reg-tab" data-v="${k}">${x}</button>`).join('')}</div>`;
    const tete = `<h2 class="ecran">Réglages</h2><p class="sous-titre">Un seul compte pour toutes les apps de L’Établi. ${R().nom} · ${FORFAITS[S.forfait].nom}</p>`;
    if (etroit() || S.appareil === 'ipad-p') {
      // Espace réduit : la liste des sections, puis une section à la fois
      if (!S.ui.regOuvert) return `<div class="page">${tete}${menu.replace(/data-a="reg-tab"/g, 'data-a="reg-ouvrir"')}</div>`;
      return `<div class="page"><button class="retour-volet" data-a="reg-ouvrir" data-v="">‹ Réglages</button>${contenu}</div>`;
    }
    return `<div class="page">${tete}<div class="grille" style="grid-template-columns:240px 1fr;align-items:start">${menu}${contenu}</div></div>`;
  }

  // ---------------- Fenêtres ----------------
  function fenetre(html) { const app = document.getElementById('app'); app.insertAdjacentHTML('beforeend', `<div class="voile" data-a="fermer"><div class="fenetre" role="dialog" aria-modal="true">${html}</div></div>`); }
  function toast(t) { const app = document.getElementById('app'); const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; app.appendChild(d); setTimeout(() => d.remove(), 2600); }

  // ---------------- Actions ----------------
  const A = {
    aller: v => { S.ecran = v; if (v === 'accueil') S.ui.trouSel = null; },
    'ouvrir-dossier': () => { S.ecran = 'dossier'; },
    onglet: v => { S.ecran = 'dossier'; S.onglet = v; if (v === 'pointage') { S.ui.trouSel = null; S.ui.volet = 'trou'; } },
    // Créer une ronde : dans Ronde seulement ; terrain et date choisis tout de suite
    creer: () => { fenetre(`<h3>Créer une ronde</h3><p class="sous-titre">Terrain et date, avec la banque de terrains et le calendrier actuels.</p>
      <small>Terrain</small><div class="choix" style="margin:4px 0 10px">${TERRAINS.map(([k, n]) => `<button class="txt" aria-pressed="${k === S.profil.terrain}" data-a="creer-terrain" data-v="${k}">${k === S.profil.terrain ? '★ ' : ''}${n.replace('Club de golf ', '')}</button>`).join('')}</div>${astuce('terrain', 'Votre terrain n’est pas là?')}
      <label><small>Date</small><br><input type="date" id="creer-date" value="2027-06-12" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label>
      <div class="rangee" style="margin-top:14px"><button class="btn" data-a="fermer">Annuler</button><button class="btn principal pousse" data-a="creer-ok">Créer la ronde</button></div>`); S.ui.creerTerrain = S.profil.terrain; return false; },
    'creer-terrain': (v, el) => { S.ui.creerTerrain = v; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); return false; },
    'creer-ok': () => { const d = (document.getElementById('creer-date') || {}).value || '2027-06-12', lieu = S.ui.creerTerrain || 'riviere'; S = etatDepart('preparation', garde()); S.lieu = lieu; S.date = d; S.ecran = 'dossier'; S.onglet = 'groupe'; S.test.creer = true; marquerAppareil(); toast('Ronde créée : préparation en cours.'); },
    'inviter-habitues': () => { const l = S.lieu, d = S.date; S = etatDepart('invitations', garde()); S.lieu = l; S.date = d; S.ecran = 'dossier'; S.onglet = 'groupe'; toast('10 invitations envoyées par texto.'); },
    'inviter-ronde': () => { fenetre(`<h3>Inviter à cette ronde</h3><p class="sous-titre">Voici ce que la personne recevra :</p><div class="apercu-message">${J(moi()).nom} t’invite à la sortie de golf.\n📍 ${lieuTxt()}\n📅 ${dateTxt()}\nRéponds avant le ${S.butoir} : app.lefanion.ai/r/sortie</div><label style="display:block;margin:10px 0"><small>Cellulaire</small><br><input style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait)" placeholder="514 555-0123"></label><div class="rangee"><button class="btn" data-a="fermer">Annuler</button><button class="btn principal pousse" data-a="envoye" data-v="Invitation à la ronde envoyée par texto.">Envoyer le texto</button></div>`); return false; },
    envoye: v => { toast(v); },
    fermer: () => {},
    relancer: v => toast(`Relance envoyée à ${J(v).nom}.`),
    'simuler-oui': v => { S.reponses[v] = 'oui'; toast(`${J(v).nom} a répondu oui : il est dans les disponibles.`); },
    repondre: v => { S.reponses[moi()] = v; toast(v === 'oui' ? `Réponse envoyée : présent (tertres ${S.profil.tertre.toLowerCase()}, votre tertre par défaut).` : 'Réponse envoyée : absent.'); },
    fiche: v => { S.ui.ficheJoueur = v; },
    idee: v => { document.querySelectorAll('.voile').forEach(x => x.remove()); fenetre(`${samuel('Une idée? Un terrain, un jeu ou une compétition qui manque? Dites-le-moi : l’équipe de L’Établi l’ajoute, et vous le retrouvez dans l’app.')}
      <small>Sujet</small><div class="choix" style="margin:4px 0 8px">${Object.entries(SUJETS_IDEE).map(([k, t]) => `<button class="txt" aria-pressed="${(v || 'autre') === k}" data-a="idee-sujet" data-v="${k}">${t}</button>`).join('')}</div>
      <textarea id="idee-texte" rows="3" placeholder="${v === 'terrain' ? 'ex. Club de golf du Lac, à Magog' : v === 'jeu' ? 'ex. Le Wolf, pour 4 joueurs' : v === 'competition' ? 'ex. Une ligue du mardi soir, 10 semaines' : 'Votre idée'}" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font:inherit;font-size:16px"></textarea>
      <div class="rangee" style="margin-top:12px"><button class="btn" data-a="fermer">Annuler</button><button class="btn principal pousse" data-a="idee-envoyer">Envoyer</button></div>`); return false; },
    'idee-sujet': (v, el) => { el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); return false; },
    'idee-envoyer': () => { const t = ((document.getElementById('idee-texte') || {}).value || '').trim(); if (!t) { toast('Écrivez votre idée en quelques mots.'); return false; } document.querySelectorAll('.voile').forEach(x => x.remove()); toast('Merci! Votre demande est envoyée à l’équipe de L’Établi (dans la maquette, rien n’est envoyé).'); return false; },
    'crm-fiche': v => { S.ecran = 'joueurs'; S.ui.crmFiche = v || null; S.test.groupe = true; },
    'crm-filtre': v => { S.ui.crmFiltre = v; },
    'crm-texto': v => { toast(`Messages s’ouvre pour écrire à ${J(v).nom} (dans la maquette, rien n’est envoyé).`); return false; },
    'crm-inviter': v => { S.ecran = 'dossier'; S.onglet = 'groupe'; toast(`Choisissez la ronde : ${J(v).nom} recevra l’invitation par texto (aperçu avant l’envoi).`); },
    'crm-relance-faite': v => { CRM[v].tags = CRM[v].tags.filter(t => t !== 'À relancer'); toast('Étiquette « À relancer » retirée.'); },
    'crm-ajouter': () => { fenetre(`<h3>Ajouter un joueur</h3><label style="display:block;margin:8px 0"><small>Prénom et nom</small><br><input id="crm-nom" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label><label style="display:block;margin:8px 0"><small>Cellulaire</small><br><input id="crm-tel" inputmode="tel" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label><label style="display:block;margin:8px 0"><small>Index</small><br><input id="crm-index" inputmode="decimal" style="width:120px;padding:10px;border-radius:10px;border:1px solid var(--trait);font-size:16px"></label><div class="rangee" style="margin-top:12px"><button class="btn" data-a="fermer">Annuler</button><button class="btn principal pousse" data-a="crm-ajout-ok">Ajouter</button></div>`); return false; },
    'crm-ajout-ok': () => { const nom = (document.getElementById('crm-nom') || {}).value || ''; if (!nom.trim()) { toast('Écrivez le nom du joueur.'); return false; } const id = 'n' + Date.now(); S.crmNouveaux = (S.crmNouveaux || []).concat({ id, nom: nom.trim(), index: parseFloat(((document.getElementById('crm-index') || {}).value || '0').replace(',', '.')) || 0 }); CRM[id] = { tel: (document.getElementById('crm-tel') || {}).value || '—', tertre: 'Blancs', tags: ['Nouveau'], rondes: 0, derniere: '—', presence: 0, note: '' }; S.ui.crmFiche = etroit() ? null : id; document.querySelectorAll('.voile').forEach(x => x.remove()); toast(`${nom.trim()} est ajouté au groupe.`); },
    'choisir-lieu': v => { S.lieu = v; },
    'choisir-heure': v => { S.heure = v; },
    'etape-lieu': v => { S.ui.etapeLieu = +v; },
    'enregistrer-lieu': () => { S.ui.etapeLieu = 1; toast(`Enregistré : ${lieuTxt()}, ${dateTxt()}.`); },
    demarrer: () => { const q = S.quatuors, test = S.test, l = S.lieu, d = S.date; S = etatDepart('encours', garde()); S.quatuors = q; S.lieu = l; S.date = d; S.test = test; S.trous = []; S.scores = {}; S.events = {}; S.corrections = []; S.trouCourant = 1; S.brouillon = { trou: 1, scores: [null, null, null, null], skin: undefined, compris: null }; S.ecran = 'dossier'; S.onglet = 'pointage'; toast('Ronde démarrée : partie en cours.'); },
    'carte-mobile': v => { S.ui.carteMobile = !!v; },
    'bet-sorte': v => { const b = S.betBrouillon, an = new Date(S.date).getFullYear(); b.sorte = v; b.nom = { saison: 'Saison ' + an, trou: 'Trou d’un coup ' + an, competition: COMPETITIONS[0], partie: 'Partie du ' + dateCourte(S.date) }[v]; b.competition = COMPETITIONS[0]; },
    'bet-creer': () => { S.betBrouillon = { sorte: 'trou', competition: COMPETITIONS[0], nom: 'Trou d’un coup ' + new Date(S.date).getFullYear(), montant: 50, annee: new Date(S.date).getFullYear(), joueurs: confirmes().length ? confirmes() : ['f', 'm', 'd', 'l'] }; S.test.bet = true; marquerAppareil(); },
    'bet-joueur': v => { const b = S.betBrouillon, i = b.joueurs.indexOf(v); if (i >= 0) b.joueurs.splice(i, 1); else b.joueurs.push(v); },
    'bet-annuler': () => { S.betBrouillon = null; },
    'bet-enregistrer': () => { const b = S.betBrouillon; if (!b.nom.trim()) { toast('Écris un nom.'); return; } if (!(+b.montant > 0)) { toast('Le montant doit être plus grand que 0.'); return; } if (b.joueurs.length < 2) { toast('Coche au moins 2 joueurs.'); return; } S.bets.push({ id: 'b' + Date.now(), sorte: b.sorte, competition: b.competition, nom: b.nom.trim(), montant: +b.montant, annee: +b.annee, joueurs: b.joueurs.slice(), gagnant: null }); S.betBrouillon = null; toast('Enjeu enregistré.'); },
    'bet-declarer': v => { const b = S.bets.find(x => x.id === v); S.ui.betTab = 'termines'; b.gagnant = b.joueurs.includes('l') ? 'l' : b.joueurs[0]; toast(`${J(b.gagnant).nom} gagne la cagnotte de ${dollars(b.montant * b.joueurs.length)}.`); },
    'bet-tab': v => { S.ecran = 'bets'; S.ui.betTab = v; },
    'voir-19e': () => { S.ecran = 'dossier'; S.onglet = 'pointage'; S.ui.carteMobile = null; S.ui.volet = '19e'; setTimeout(() => { const e = document.getElementById('dix-neuf'); if (e) e.scrollIntoView({ block: 'start' }); }, 60); },
    'res-tab': v => { S.ecran = 'resultats'; S.ui.resTab = v; },
    'reg-tab': v => { S.ui.regTab = v; },
    'reg-ouvrir': v => { S.ui.regOuvert = !!v; if (v) S.ui.regTab = v; },
    'photo-profil': () => { S.profil.photo = !S.profil.photo; toast(S.profil.photo ? 'Photo ajoutée.' : 'Photo retirée.'); },
    'profil-terrain': v => { S.profil.terrain = v; },
    'profil-tertre': v => { S.profil.tertre = v; },
    'profil-enregistrer': () => toast('Profil enregistré.'),
    'carte-membre': v => { S.profil.carte = true; toast(v === 'photo' ? 'Photo de la carte prise.' : 'Carte téléversée.'); },
    'simuler-paiement': () => { S.paiements = S.paiements.length ? [] : [['5 décembre 2026', 'Organisateur payant, mensuel', '25 $ + taxes']]; },
    'code-ouvrir': () => { S.codeTesteur = 'saisie'; },
    'code-valider': () => { S.codeTesteur = 'ok'; toast('Code accepté : mode testeur actif.'); },
    // Fenêtre de fin de ronde : faire connaître Le Fanion
    'connaitre-ajouter': () => { const i = document.getElementById('connaitre-nom'); if (i && i.value.trim()) { S.connaitreNoms = (S.connaitreNoms || []).concat(i.value.trim()); } montrerFaireConnaitre(); return false; },
    'connaitre-envoyer': () => { S.connaitreEtape = 'texto'; S.connaitreEnvoyes = []; sauver(); montrerFaireConnaitre(); return false; },
    'connaitre-texto': v => { const k = +v, n = S.connaitreNoms || []; S.connaitreEnvoyes = (S.connaitreEnvoyes || []).concat(k); try { navigator.clipboard && navigator.clipboard.writeText(textoConnaitre(n[k])); } catch (e) {} sauver(); montrerFaireConnaitre(); toast(etroit() ? 'Messages s’ouvre avec le texte (dans la maquette, rien n’est envoyé).' : 'Texto copié.'); return false; },
    'connaitre-fini': () => { const n = S.connaitreNoms || []; S.faireConnaitre = 'fait'; S.connaitreNoms = []; S.connaitreEtape = null; S.connaitreEnvoyes = []; S.test.connaitre = true; toast(n.length ? 'Merci de faire connaître Le Fanion!' : 'Merci!'); },
    'connaitre-plus-tard': () => { S.faireConnaitre = 'ignore'; S.test.connaitre = true; toast('D’accord, pas maintenant.'); },
    'menu-deplacer': (v, el) => { menuDeplacer(v, el); return false; },
    deplacer: v => { const [id, q] = v.split(':'); deplacer(id, +q); },
    'quatuor-sel': v => { S.ui.quatuorSel = +v; },
    'apercu-departs': () => { fenetre(`<h3>Aperçu avant de confirmer</h3><p class="sous-titre">${lieuTxt()} · ${dateCourte()}</p>${S.quatuors.filter(q => q.joueurs.length).map(q => `<p><b class="chiffre">${q.depart}</b> · ${q.joueurs.map(id => J(id).nom).join(', ')}</p>`).join('')}<p class="sous-titre">Texto envoyé à chacun :</p><div class="apercu-message">Ton départ du ${dateCourte()} : ${(monQuatuor() || S.quatuors[0]).depart} au ${lieuTxt().replace('Club de golf ', 'Club ')}, avec ${(monQuatuor() || S.quatuors[0]).joueurs.filter(id => id !== moi()).map(id => J(id).nom).join(', ')}. Game à Pelland.</div><div class="rangee"><button class="btn" data-a="fermer">Ajuster encore</button><button class="btn principal pousse" data-a="confirmer-departs">Confirmer les départs</button></div>`); return false; },
    'confirmer-departs': () => { S.departsConfirmes = true; toast('Départs confirmés : chaque joueur reçoit son heure.'); },
    'rouvrir-departs': () => { S.departsConfirmes = false; },
    reglage: v => { S.ui.reglage = v || null; },
    regler: v => { const [k, n] = v.split(':'); S.jeu[k] = +n; S.ui.reglage = null; },
    trou: v => { S.ui.trouSel = +v; S.ui.volet = 'trou'; S.dernierConfirme = S.dernierConfirme === +v ? S.dernierConfirme : null; },
    volet: v => { S.ui.volet = v; },
    press: v => { const g = jeu(), np = L.nextPrompt(g); const e = S.events[S.trouCourant] = S.events[S.trouCourant] || {}; if (v === 'oui') { e.presses = [EQUIPES[np.team][0]]; e.pressTeam = np.team; } else e.noPress = true; },
    reroll: v => { const e = S.events[S.trouCourant] = S.events[S.trouCourant] || {}; e.rerollSet = true; if (v === 'oui') e.reroll = true; },
    pm: v => { const [i, d] = v.split(':').map(Number), b = S.brouillon; b.scores[i] = b.scores[i] == null ? trouInfo(b.trou).par : Math.max(1, b.scores[i] + d); },
    fixer: v => { const [i, n] = v.split(':').map(Number); S.brouillon.scores[i] = n; },
    skin: v => { S.brouillon.skin = +v; },
    dicter: () => {
      if (S.ecoute) return false;
      S.ecoute = true; rendre();
      setTimeout(() => {
        S.ecoute = false; const h = S.brouillon.trou, sc = SCRIPT[h];
        // On simule une dictée où le dernier joueur est oublié : l'app demande ce qui manque
        const noms = PARTIE.slice(0, 3).map((id, i) => [J(id).nom, sc[i]]);
        noms.forEach(([, v], i) => { S.brouillon.scores[i] = v; });
        S.brouillon.compris = { texte: noms.map(([n, v]) => `${n} ${v}`).join(', '), noms };
        maj();
      }, 1500);
      return false;
    },
    'confirmer-trou': () => {
      const b = S.brouillon, h = b.trou;
      S.scores[h] = b.scores.slice();
      const e = S.events[h] = S.events[h] || {};
      if (b.skin >= 0) { e.skinPlayer = b.skin; e.skinTeam = equipeDe(b.skin); } else e.skinTeam = -1;
      if (!S.trous.includes(h)) S.trous.push(h);
      S.trous.sort((x, y) => x - y);
      if (S.horsLigne) S.attente.push(h);
      S.dernierConfirme = h; S.ui.trouSel = h;
      S.trouCourant = Math.min(18, h + 1);
      S.brouillon = h < 18 ? { trou: h + 1, scores: [null, null, null, null], skin: undefined, compris: null } : null;
      if (h === 18) { S.moment = 'terminee'; S.faireConnaitre = 'a-montrer'; }
      S.test.trou = true;
      toast(S.horsLigne ? `Trou ${h} gardé sur l’appareil : envoi au retour du réseau.` : `Trou ${h} enregistré.`);
    },
    corriger: v => { S.corrige = { trou: +v, scores: S.scores[+v].slice() }; },
    'pm-corr': v => { const [i, d] = v.split(':').map(Number); S.corrige.scores[i] = Math.max(1, S.corrige.scores[i] + d); },
    'annuler-corr': () => { S.corrige = null; },
    'enregistrer-corr': () => {
      const c = S.corrige, h = c.trou, avant = argent(jeu()), mt = m => m.tie ? 'égalité' : `${dollars(m.tot)} aux ${EQ[m.k]}`;
      c.scores.forEach((v, i) => { if (v !== S.scores[h][i]) S.corrections.push({ trou: h, joueur: i, avant: S.scores[h][i], apres: v, par: J(moi()).nom, note: 'correction pendant la ronde' }); });
      S.scores[h] = c.scores.slice(); S.corrige = null; if (S.horsLigne && !S.attente.includes(h)) S.attente.push(h);
      const apres = argent(jeu()); S.derniereCorrection = { trou: h, avant: mt(avant), apres: mt(apres) }; S.dernierConfirme = h;
      toast(`Trou ${h} corrigé. Points et règlement mis à jour.`);
    },
    regle: v => { S.reglements[v] = !S.reglements[v]; },
    detail19: () => { S.ui.detail19 = true; },
    'detail-ouvert': () => { return 'garder'; },
    capsule: v => { S.ui.capsule = +v; S.pause = false; },
    pause: () => { S.pause = !S.pause; },
    rejouer: () => { S.pause = false; S.rejoue = (S.rejoue || 0) + 1; setTimeout(() => { const b = document.querySelector('.anim .balle'); if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; } }, 0); },
    toast: v => toast(v)
  };

  function deplacer(id, qid) {
    S.quatuors.forEach(q => { const i = q.joueurs.indexOf(id); if (i >= 0) q.joueurs.splice(i, 1); });
    if (qid) { const q = S.quatuors.find(x => x.id === qid); if (q.joueurs.length >= 4) { toast(`Le quatuor ${qid} est plein.`); return; } q.joueurs.push(id); }
    S.dernierDeplace = id; S.departsConfirmes = false;
    toast(qid ? `${J(id).nom} va au quatuor ${qid}. Pas encore confirmé.` : `${J(id).nom} est retiré des quatuors.`);
  }
  function menuDeplacer(id, el) {
    document.querySelectorAll('.menu-flottant').forEach(m => m.remove());
    const app = document.getElementById('app'), r = el.getBoundingClientRect(), ra = app.getBoundingClientRect(), k = ra.width / app.offsetWidth;
    const actuel = (S.quatuors.find(q => q.joueurs.includes(id)) || {}).id;
    const m = document.createElement('div'); m.className = 'menu-flottant'; m.setAttribute('role', 'menu');
    m.innerHTML = `<small style="padding:6px 10px;display:block;color:var(--pale)">Déplacer ${J(id).nom} vers…</small>` + S.quatuors.filter(q => q.id !== actuel).map(q => `<button role="menuitem" data-a="deplacer" data-v="${id}:${q.id}">Quatuor ${q.id} · ${q.depart} (${q.joueurs.length}/4)</button>`).join('') + (actuel ? `<button role="menuitem" data-a="deplacer" data-v="${id}:0">Retirer des quatuors</button>` : '');
    m.style.left = Math.min((r.left - ra.left) / k, app.offsetWidth - 230) + 'px'; m.style.top = ((r.bottom - ra.top) / k + 4) + 'px';
    app.appendChild(m);
  }

  // Clics : une seule écoute pour toute l'app
  document.getElementById('app').addEventListener('click', e => {
    const el = e.target.closest('[data-a]'); if (!el) { document.querySelectorAll('.menu-flottant').forEach(m => m.remove()); return; }
    if (el.classList.contains('voile') && e.target !== el) return; // clic dans la fenêtre, pas sur le voile
    if (el.tagName === 'DETAILS') { A[el.dataset.a](); sauver(); rendreTest(); return; }
    e.preventDefault();
    const f = A[el.dataset.a]; if (!f) return;
    document.querySelectorAll('.menu-flottant').forEach(m => { if (!m.contains(el)) m.remove(); });
    const r = f(el.dataset.v, el);
    if (r !== false) { document.querySelectorAll('.voile, .menu-flottant').forEach(x => x.remove()); maj(); }
  });
  // Champs texte : on garde la valeur sans redessiner à chaque touche (sauf « Nombre de jours », qui filtre la liste)
  document.getElementById('app').addEventListener('input', e => {
    const c = e.target.dataset && e.target.dataset.champ; if (!c) return;
    const v = e.target.value;
    if (c === 'jours') { S.ui.jours = v; sauver(); return; }
    if (c === 'date') { if (v) S.date = v; sauver(); return; }
    if (c.startsWith('bet-')) { S.betBrouillon[c.slice(4)] = v; sauver(); return; }
    if (c.startsWith('profil-')) { S.profil[c.slice(7)] = v; sauver(); return; }
    if (c === 'crm-note') { S.crmNotes = { ...(S.crmNotes || {}), [e.target.dataset.id]: v }; sauver(); return; }
    if (c === 'crm-q') { S.ui.crmQ = v; sauver(); const q = v.toLowerCase(); document.querySelectorAll('[data-crm-nom]').forEach(x => { x.hidden = !!q && !x.dataset.crmNom.includes(q); }); return; }
  });
  document.getElementById('app').addEventListener('change', e => {
    const c = e.target.dataset && e.target.dataset.champ;
    if (c === 'jours' || c === 'date' || c === 'bet-montant') rendre();
  });
  // Glisser-déposer des joueurs (ordinateur et iPad)
  document.getElementById('app').addEventListener('dragstart', e => { const el = e.target.closest('[data-glisser]'); if (el) e.dataTransfer.setData('text/plain', el.dataset.glisser); });
  document.getElementById('app').addEventListener('dragover', e => { const z = e.target.closest('[data-deposer]'); if (z) { e.preventDefault(); document.querySelectorAll('.cible').forEach(x => x.classList.remove('cible')); z.classList.add('cible'); } });
  document.getElementById('app').addEventListener('drop', e => { const z = e.target.closest('[data-deposer]'); if (!z) return; e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (id) { deplacer(id, +z.dataset.deposer); maj(); } });

  // ---------------- Barre de la maquette ----------------
  document.querySelectorAll('[data-appareil]').forEach(b => b.onclick = () => { S.appareil = b.dataset.appareil; maj(); });
  document.getElementById('choix-role').onchange = e => { S.role = e.target.value; maj(); };
  document.getElementById('choix-forfait').onchange = e => { S.forfait = e.target.value; maj(); };
  document.getElementById('choix-moment').onchange = e => { const g = garde(), ecran = S.ecran; S = etatDepart(e.target.value, g); S.ecran = ecran; maj(); };
  document.getElementById('choix-horsligne').onchange = e => {
    S.horsLigne = e.target.checked;
    if (!S.horsLigne && S.attente.length) { S.syncMsg = `Connexion revenue : trou${S.attente.length > 1 ? 's' : ''} ${S.attente.join(', ')} synchronisé${S.attente.length > 1 ? 's' : ''}.`; S.attente = []; }
    maj();
  };
  document.getElementById('reinit').onclick = () => { S = etatDepart('encours', { appareil: S.appareil, role: S.role, forfait: S.forfait }); maj(); };
  window.addEventListener('resize', ajusterCadre);

  // ---------------- Test de réception ----------------
  function rendreTest() {
    const t = S.test, li = (ok, txt) => `<li class="${ok ? 'fait' : ''}">${txt}</li>`, apps = t.appareils || [];
    document.getElementById('test').innerHTML = `<h2>Test de réception</h2>
      <p>Même rôle et même forfait sur les trois formats (<b>${R().nom}</b>, ${FORFAITS[S.forfait].nom}). Changez d’appareil en haut quand vous voulez : le dossier suit.</p>
      <ol>${li(t.creer, '<b>Créer une ronde</b> (dans Ronde).')}${li(t.bet, 'Ouvrir <b>Créer un enjeu</b> dans Enjeux.')}${li(t.quatuors, 'Retrouver <b>les quatuors</b>.')}${li(t.pointage, 'Vérifier <b>le pointage</b>.')}${li(t.historique, 'Ouvrir <b>les historiques</b> (Résultats).')}${li(t.reglages, 'Accéder aux <b>Réglages</b>.')}${li(apps.length > 1, `Reprendre sur <b>un autre appareil</b> : l’avancement est gardé${apps.length ? ` (vu sur : ${apps.join(', ')})` : ''}.`)}${li(t.connaitre, 'Ronde terminée : la fenêtre <b>« faire connaître Le Fanion »</b> apparaît et peut être ignorée.')}</ol>
      <button data-t="debut">Commencer le test</button>${S.moment !== 'terminee' && t.creer ? '<button data-t="fin">Aller à la fin de la ronde</button>' : ''}
      <p><b>États à voir :</b> préparation en cours, invitations en attente, partie en cours (après « Démarrer la ronde »), score incomplet ou confirmé, correction (trou 4), connexion interrompue (case en haut), ronde terminée.</p>
      <p>Les points et le 19e viennent du vrai moteur du Fanion (<code>logic.js</code>). Le terrain, les verges, les nouvelles et l’historique sont des exemples.</p>`;
    document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      if (b.dataset.t === 'debut') { S = etatDepart('encours', { appareil: S.appareil, role: 'orga', forfait: 'organisateur' }); S.test = {}; S.ecran = 'accueil'; }
      else { const g = garde(), q = S.quatuors, l = S.lieu, d = S.date; S = etatDepart('terminee', g); S.quatuors = q; S.lieu = l; S.date = d; S.ecran = 'dossier'; S.onglet = 'pointage'; S.ui.volet = '19e'; }
      maj();
    });
  }

  // Pour les essais automatiques : changer l'état d'un coup et redessiner
  // (même forme que le gabarit de la compétence etabli-ui-appareils)
  window.protoApp = { etat: () => S, regler: o => { Object.assign(S, o); rendre(); }, moment: m => { S = etatDepart(m, garde()); rendre(); },
    moments: ['preparation', 'invitations', 'encours', 'terminee'], roles: Object.keys(ROLES), appareils: Object.keys(TAILLES),
    vues: [{ ecran: 'accueil' }, { ecran: 'resultats', ui: { ...S.ui, resTab: 'comps' } }, { ecran: 'resultats', ui: { ...S.ui, resTab: 'parties' } }, { ecran: 'apprendre' }, { ecran: 'joueurs', ui: { ...S.ui, crmFiche: null } }, { ecran: 'joueurs', ui: { ...S.ui, crmFiche: 'b' } }, { ecran: 'bets', ui: { ...S.ui, betTab: 'encours' } }, { ecran: 'bets', ui: { ...S.ui, betTab: 'termines' } }, { ecran: 'dossier', onglet: 'pointage', ui: { ...S.ui, volet: '19e' } }, ...SECTIONS_REG.map(([k]) => ({ ecran: 'reglages', ui: { ...S.ui, regTab: k, regOuvert: true } })), ...ONGLETS.map(([o]) => ({ ecran: 'dossier', onglet: o }))] };
  rendre();
})();
