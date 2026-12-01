  // =====================================================================
  // Règles (demande de Francois, 1er décembre 2026) : les Règles de golf en vigueur au Canada, résumées dans nos mots,
  // avec les liens officiels. Samuel demande quelle règle pose problème, puis l'explique selon la structure de la fiche
  // visuelle (l'idée, le but, étape par étape, les pièges, « Et si… ? », une question pour vérifier) : voir worker.js.
  // On ne recopie pas le livre des règles (texte protégé) : un résumé et le numéro de la règle.
  // =====================================================================
  // Les 20 règles les plus utilisées en partie entre amis (Règles de golf 2023, R&A et USGA, adoptées par Golf Canada),
  // résumées dans nos mots. « Pénalité générale » : 2 coups en partie par coups, la perte du trou en partie par trous.
  const REGLES_CANADA = [
    { n: '6.1', titre: 'Le coup de départ', texte: 'Tu frappes de la zone de départ : entre les deux marques, jusqu’à deux longueurs de bâton derrière. Tu peux mettre ta balle sur un té. Hors de cette zone : pénalité générale, et tu rejoues de la bonne place.' },
    { n: '6.4', titre: 'Qui joue en premier', texte: 'Le plus loin du trou joue d’abord. En partie par coups, « prêt, on joue » est encouragé pour aller plus vite, sans pénalité.' },
    { n: '18.2', titre: 'Balle perdue', texte: 'Tu as 3 minutes pour la chercher. Introuvable : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.' },
    { n: '18.2', titre: 'Hors limites', texte: 'Au-delà des piquets ou de la ligne blancs, la balle est hors limites : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.' },
    { n: 'E-5', titre: 'L’option à 2 coups (règle locale)', texte: 'Si ton club l’a adoptée, au lieu de revenir en arrière pour une balle perdue ou hors limites, tu te dégages près de l’endroit où elle est sortie, jusqu’au bord de l’allée, avec 2 coups de pénalité.' },
    { n: '18.3', titre: 'Balle provisoire', texte: 'Ta balle risque d’être perdue ou hors limites ? Annonce-le et joue une balle provisoire tout de suite. Si tu retrouves la première dans les 3 minutes, tu la joues et tu oublies la provisoire.' },
    { n: '17', titre: 'Zone à pénalité jaune', texte: 'Tu peux jouer la balle comme elle est, sans pénalité. Sinon, 1 coup de pénalité : tu rejoues de ton coup précédent, ou tu laisses tomber une balle derrière la zone, sur la ligne qui part du drapeau.' },
    { n: '17', titre: 'Zone à pénalité rouge', texte: 'Mêmes choix que pour le jaune, plus un dégagement de côté : à deux longueurs de bâton de l’endroit où la balle a franchi la bordure, pas plus près du trou, avec 1 coup de pénalité.' },
    { n: '19', titre: 'Balle injouable', texte: 'Partout sauf dans une zone à pénalité, c’est toi qui décides. 1 coup de pénalité : coup précédent, en arrière sur la ligne du drapeau, ou deux longueurs de bâton de côté. Dans une fosse de sable, tu restes dans la fosse, ou tu en sors vers l’arrière avec 2 coups.' },
    { n: '12.2', titre: 'Dans une fosse de sable', texte: 'Ne touche pas le sable avec ton bâton juste devant ou derrière la balle, pendant un élan d’essai ou ton élan arrière : pénalité générale. Tu peux enlever les feuilles et les cailloux.' },
    { n: '13.1', titre: 'Sur le vert', texte: 'Tu peux marquer, lever et nettoyer ta balle, et réparer presque tous les dommages : marques de balle, marques de souliers, vieux trous.' },
    { n: '13.2', titre: 'Le drapeau', texte: 'Laisse-le dans le trou ou fais-le enlever, c’est ton choix. Aucune pénalité si ta balle frappe le drapeau laissé dans le trou.' },
    { n: '15.1', titre: 'Les détritus', texte: 'Feuilles, branches, cailloux : tu peux les enlever partout sur le parcours. Si ta balle bouge en le faisant, ailleurs que sur le vert ou la zone de départ : 1 coup de pénalité, et tu la replaces.' },
    { n: '15.2', titre: 'Les obstructions qu’on peut déplacer', texte: 'Râteau, bouteille, cône : tu les enlèves sans pénalité. Si ta balle bouge en le faisant, tu la replaces, sans pénalité.' },
    { n: '16.1', titre: 'Eau fortuite, terrain en réparation, sentier', texte: 'Flaque d’eau, terrain en réparation, sentier de voiturette ou trou d’animal : dégagement gratuit, à une longueur de bâton du point de dégagement complet, pas plus près du trou.' },
    { n: '16.3', titre: 'Balle enfoncée', texte: 'Ta balle est enfoncée dans sa propre marque, ailleurs que dans le sable ? Dégagement gratuit, juste derrière l’endroit où elle est, à une longueur de bâton au plus.' },
    { n: '14.3', titre: 'Comment se dégager', texte: 'Tu laisses tomber la balle de la hauteur du genou, dans la zone de dégagement. Elle doit s’arrêter dans cette zone ; sinon, tu la laisses tomber une deuxième fois, puis tu la places.' },
    { n: '9.4', titre: 'Si tu fais bouger ta balle', texte: 'Ta balle au repos bouge parce que tu l’as touchée ou heurtée : 1 coup de pénalité, et tu la replaces. Pas de pénalité si c’est arrivé en la cherchant ou sur le vert.' },
    { n: '6.3', titre: 'Jouer la mauvaise balle', texte: 'Pénalité générale, et tu dois finir le trou avec ta balle. Les coups joués avec la mauvaise balle ne comptent pas. Mets une marque sur la tienne pour la reconnaître.' },
    { n: '4.1', titre: 'Pas plus de 14 bâtons', texte: 'Au maximum 14 bâtons dans ton sac. En partie par coups : 2 coups de pénalité par trou en trop, 4 coups au maximum.' },
  ];
  const QUESTIONS_REGLES = ['Ma balle est dans l’eau', 'Balle perdue : que faire ?', 'Quand jouer une balle provisoire ?', 'Ma balle est injouable', 'Ce qui est permis dans le sable'];
  function vRegles() {
    $('#barTitle').textContent = 'Règles de golf';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Salut, c’est ${esc(MARQUE.personnage)}.</b> Je te présente les 20 règles les plus utilisées. Si tu te poses d’autres questions, le lien vers le livre des règlements est <a href="https://www.golfcanada.ca/rules-of-golf/" target="_blank" rel="noopener">ici</a>. Donne-moi le numéro de la règle et je vais l’ajouter.</p>
        <form class="regles-q" id="reglesQ"><label class="sr-only" for="reglesQIn">Le numéro de la règle (ou ta question)</label>
          <input id="reglesQIn" type="text" autocomplete="off" placeholder="Numéro de la règle, ex. : 8.1" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${QUESTIONS_REGLES.map(q => `<button class="chip alt" type="button" data-regleq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <section class="card regles-intro"><h2>Les règles en vigueur au Canada</h2>
        <p>Au Canada, on joue selon les <b>Règles de golf</b> du R&amp;A et de l’USGA, adoptées par <b>Golf Canada</b>. L’édition en vigueur date de 2023. Voici les 20 règles qu’on utilise le plus, dans nos mots. La <b>pénalité générale</b>, c’est 2 coups en partie par coups (la perte du trou en partie par trous).</p></section>
      <div class="regles-liste">${REGLES_CANADA.map((r, i) => `<section class="card regle"><span class="regle-n">${r.n === 'E-5' ? 'Règle locale E-5' : 'Règle ' + esc(r.n)}</span><h3>${esc(r.titre)}</h3><p>${esc(r.texte)}</p>
        ${ANIMS_REGLES[i] ? `<button class="btn small regle-anim" type="button" data-regle-anim="${i}"><span aria-hidden="true">▶</span> Regarder l’animation</button>` : ''}
        <div class="regle-liens"><a class="linkbtn" href="${lienRegle(r.n)}" target="_blank" rel="noopener">Lire la règle ${esc(r.n)} (R&amp;A)</a><button class="linkbtn" type="button" data-regleq="${esc('Explique-moi ' + (r.n === 'E-5' ? 'la règle locale E-5' : 'la règle ' + r.n) + ' : ' + r.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></div></section>`).join('')}</div>
      ${changementsHtml()}
      <section class="card regles-sources"><h3>Les textes officiels</h3>
        <p class="note">Nos résumés t’aident à comprendre ; en cas de doute, c’est le livre des règles qui compte. Il est protégé par le R&amp;A et l’USGA : on n’en recopie pas le texte, on te donne le lien. Ton club peut aussi avoir des règles locales.</p>
        <div class="row"><a class="btn ghost small" href="https://www.golfcanada.ca/rules-of-golf/" target="_blank" rel="noopener">Le livre des règles (Golf Canada)</a><a class="btn ghost small" href="https://www.randa.org/fr-FR/rog/the-rules-of-golf" target="_blank" rel="noopener">Les règles en ligne, en français (R&amp;A)</a></div></section>`;
  }
  // La question part à Samuel, dans sa fenêtre (src/commun/caddie.js)
  const demanderRegle = q => { q = String(q || '').trim(); if (q) openCaddie('Règle de golf : ' + q); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); demanderRegle(b.dataset.regleq); } });
  // Un numéro de règle : Samuel l'explique tout de suite ; s'il n'est pas dans les 20, la demande d'ajout part aussi
  // dans la console de L'Établi (décision de Francois). Une phrase : c'est une question à Samuel, comme avant.
  function envoyerRegle(v) {
    v = String(v || '').trim(); if (!v) return;
    const m = v.match(/^(?:r[eè]gles*)?(d{1,2}(?:.d{1,2})?[a-z]?)$/i);
    if (!m) { demanderRegle(v); return; }
    const n = m[1], principal = n.split('.')[0];
    const connue = REGLES_CANADA.some(r => r.n === n || (!n.includes('.') && r.n.split('.')[0] === principal));
    openCaddie('Règle de golf : explique-moi la règle ' + n);
    if (!connue && Store.mode === 'cloud' && Store.uid) demanderAjout('Règle de golf', 'Règle ' + n, `Groupe : ${groupName()}
À ajouter aux règles les plus utilisées (résumé et animation).`)
      .then(() => toast(`C’est noté : je fais ajouter la règle ${n} à la liste.`)).catch(() => { });
  }
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); envoyerRegle(i.value); i.value = ''; } });

  // Le texte officiel de chaque règle, chez le R&A (en français) ; E-5 est une règle locale type (Procédures du comité, section 8)
  const lienRegle = n => n === 'E-5' ? 'https://www.randa.org/fr-FR/rog/committee-procedures/sections/8' : 'https://www.randa.org/fr-FR/rog/the-rules-of-golf/rule-' + String(n).split('.')[0];

  // ---------- Animations pas à pas (dans l'esprit de la fiche visuelle : le schéma se construit étape par étape) ----------
  // Chaque animation : un décor (fond) et une couche par étape ; l'étape en cours est pleine, les précédentes restent pâles.
  // Les couleurs viennent des classes an-* (styles.css). Clé : la position de la règle dans REGLES_CANADA.
  const ANIMS_REGLES = {
    7: {  // Zone à pénalité rouge (règle 17)
      titre: 'Zone à pénalité rouge', vue: '0 0 400 230',
      fond: `<rect x="0" y="0" width="400" height="230" rx="16" class="an-herbe"/>
        <path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" class="an-allee"/>
        <ellipse cx="230" cy="90" rx="70" ry="34" class="an-eau"/><ellipse cx="230" cy="90" rx="70" ry="34" class="an-bord-rouge"/>
        <text class="an-lab" x="240" y="94" text-anchor="middle">Zone rouge</text>
        <circle cx="366" cy="46" r="12" class="an-vert"/><line x1="366" y1="46" x2="366" y2="18" class="an-trait"/><path d="M366 18 l14 5 -14 5z" class="an-drapeau"/>
        <rect x="26" y="198" width="22" height="10" rx="3" class="an-depart"/><text class="an-lab petit" x="37" y="224" text-anchor="middle">Départ</text>`,
      etapes: [
        { texte: 'Ta balle file vers l’eau et s’arrête dans la zone rouge.', svg: `<path d="M37 198 C 100 150, 160 112, 236 96" class="an-vol"/><circle cx="236" cy="96" r="6" class="an-balle"/>` },
        { texte: 'Repère où elle a franchi la ligne rouge pour la dernière fois : c’est ton point de référence.', svg: `<circle cx="172" cy="108" r="7" class="an-repere"/><line x1="180" y1="114" x2="250" y2="140" class="an-trait"/><text class="an-lab" x="254" y="146">Point de référence</text>` },
        { texte: 'Dégagement de côté : deux longueurs de bâton à partir de ce point, pas plus près du trou, hors de la zone.', svg: `<path d="M172 108 L158 64 A 46 46 0 0 0 186 152 Z" class="an-zone"/><line x1="172" y1="108" x2="128" y2="122" class="an-mesure"/><text class="an-lab petit" x="62" y="98" text-anchor="middle">2 longueurs</text><text class="an-lab petit" x="62" y="112" text-anchor="middle">de bâton</text>` },
        { texte: 'Tu laisses tomber la balle de la hauteur du genou dans cette zone, et tu ajoutes 1 coup de pénalité.', svg: `<line x1="150" y1="104" x2="150" y2="126" class="an-chute"/><circle cx="150" cy="130" r="6" class="an-balle"/><text class="an-lab gros" x="320" y="196" text-anchor="middle">+1 coup</text>` },
      ],
    },
  };  // Décors communs des animations : le trou vu d'en haut, le vert de près, une vue de côté
  const AN_HERBE = '<rect x="0" y="0" width="400" height="230" rx="16" class="an-herbe"/>';
  const AN_TROU = (extra = '') => `${AN_HERBE}<path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" class="an-allee"/>${extra}<circle cx="366" cy="46" r="14" class="an-vert"/><line x1="366" y1="46" x2="366" y2="18" class="an-trait"/><path d="M366 18 l14 5 -14 5z" class="an-drapeau"/><rect x="26" y="198" width="22" height="10" rx="3" class="an-depart"/><text class="an-lab petit" x="37" y="224" text-anchor="middle">Départ</text>`;
  const AN_VERT = (extra = '') => `${AN_HERBE}<ellipse cx="200" cy="120" rx="178" ry="94" class="an-vert-grand"/>${extra}<circle cx="290" cy="96" r="6" class="an-trou"/><line x1="290" y1="96" x2="290" y2="38" class="an-trait"/><path d="M290 38 l18 6 -18 6z" class="an-drapeau"/>`;
  const AN_COTE = (extra = '') => `<rect x="0" y="0" width="400" height="230" rx="16" class="an-ciel"/><rect x="0" y="150" width="400" height="80" class="an-sol"/><line x1="0" y1="150" x2="400" y2="150" class="an-gazon"/>${extra}`;
  const AN_ARBRES = '<circle cx="215" cy="178" r="16" class="an-arbre"/><circle cx="240" cy="190" r="18" class="an-arbre"/><circle cx="262" cy="172" r="15" class="an-arbre"/><text class="an-lab petit" x="240" y="222" text-anchor="middle">Bois</text>';
  const AN_PIQUETS = '<line x1="250" y1="230" x2="400" y2="160" class="an-ligne-blanche"/>' + [0, 1, 2, 3, 4].map(k => `<rect x="${262 + k * 30}" y="${213 - k * 14}" width="6" height="14" rx="2" class="an-piquet"/>`).join('') + '<text class="an-lab petit" x="352" y="222" text-anchor="middle">Hors limites</text>';
  Object.assign(ANIMS_REGLES, {
    0: { titre: 'Le coup de départ', vue: '0 0 400 230',
      fond: `${AN_HERBE}<path d="M200 0 L200 140" class="an-allee"/><text class="an-lab" x="200" y="30" text-anchor="middle">Allée</text>`,
      etapes: [
        { texte: 'Les deux marques de départ indiquent l’avant de la zone.', svg: `<circle cx="150" cy="140" r="7" class="an-marque"/><circle cx="250" cy="140" r="7" class="an-marque"/><text class="an-lab petit" x="320" y="144">Marques</text>` },
        { texte: 'La zone de départ va de ces marques jusqu’à deux longueurs de bâton derrière.', svg: `<rect x="150" y="140" width="100" height="62" class="an-zone"/><text class="an-lab petit" x="90" y="176" text-anchor="middle">2 longueurs</text><text class="an-lab petit" x="90" y="190" text-anchor="middle">de bâton</text>` },
        { texte: 'Ta balle, sur un té ou non, doit être dans cette zone : là, tout est permis.', svg: `<circle cx="200" cy="172" r="6" class="an-balle"/><text class="an-lab" x="330" y="180" text-anchor="middle">Permis ✓</text>` },
        { texte: 'Devant les marques, c’est hors de la zone : pénalité générale, et tu rejoues de la zone.', svg: `<circle cx="200" cy="112" r="6" class="an-balle"/><path d="M190 102 l20 20 M210 102 l-20 20" class="an-x"/><text class="an-lab gros" x="300" y="96" text-anchor="middle">+2 coups</text>` },
      ] },
    1: { titre: 'Qui joue en premier', vue: '0 0 400 230', fond: AN_TROU(),
      etapes: [
        { texte: 'Trois balles sur l’allée, à des distances différentes du trou.', svg: `<circle cx="300" cy="92" r="6" class="an-balle"/><text class="an-lab petit" x="300" y="78" text-anchor="middle">Marc</text><circle cx="220" cy="134" r="6" class="an-balle"/><text class="an-lab petit" x="220" y="120" text-anchor="middle">Julie</text><circle cx="130" cy="168" r="6" class="an-balle"/><text class="an-lab petit" x="130" y="154" text-anchor="middle">Toi</text>` },
        { texte: 'On compare les distances jusqu’au trou.', svg: `<line x1="130" y1="168" x2="366" y2="46" class="an-mesure-fine"/><line x1="220" y1="134" x2="366" y2="46" class="an-mesure-fine"/><line x1="300" y1="92" x2="366" y2="46" class="an-mesure-fine"/>` },
        { texte: 'Le plus loin du trou joue en premier : c’est toi.', svg: `<circle cx="130" cy="168" r="11" class="an-repere"/><text class="an-lab" x="110" y="200" text-anchor="middle">Le plus loin</text>` },
        { texte: 'En partie par coups, le premier prêt peut jouer : « prêt, on joue », sans pénalité.', svg: `<text class="an-lab gros" x="250" y="210" text-anchor="middle">Prêt, on joue !</text>` },
      ] },
    2: { titre: 'Balle perdue', vue: '0 0 400 230', fond: AN_TROU(AN_ARBRES),
      etapes: [
        { texte: 'Ta balle part dans le bois.', svg: `<path d="M37 198 C 100 120, 180 140, 236 180" class="an-vol"/><text class="an-lab gros" x="290" y="160" text-anchor="middle">?</text>` },
        { texte: 'Tu as 3 minutes pour la chercher.', svg: `<circle cx="120" cy="80" r="26" class="an-horloge"/><line x1="120" y1="80" x2="120" y2="62" class="an-trait"/><line x1="120" y1="80" x2="134" y2="86" class="an-trait"/><text class="an-lab" x="120" y="128" text-anchor="middle">3 minutes</text>` },
        { texte: 'Introuvable : tu retournes à l’endroit de ton coup précédent (ici, le départ).', svg: `<path d="M220 196 C 160 214, 100 214, 56 204" class="an-retour"/><text class="an-lab petit" x="140" y="196" text-anchor="middle">Retour</text>` },
        { texte: 'Tu rejoues de là, avec 1 coup de pénalité.', svg: `<text class="an-lab gros" x="320" y="130" text-anchor="middle">+1 coup</text>` },
      ] },
    3: { titre: 'Hors limites', vue: '0 0 400 230', fond: AN_TROU(AN_PIQUETS),
      etapes: [
        { texte: 'Ta balle passe au-delà des piquets blancs.', svg: `<path d="M37 198 C 140 130, 280 150, 352 196" class="an-vol"/><circle cx="352" cy="196" r="6" class="an-balle"/>` },
        { texte: 'Au-delà de la ligne des piquets, elle est hors limites.', svg: `<path d="M342 186 l20 20 M362 186 l-20 20" class="an-x"/>` },
        { texte: 'Tu retournes à l’endroit de ton coup précédent.', svg: `<path d="M330 204 C 240 226, 120 226, 56 206" class="an-retour"/><text class="an-lab petit" x="190" y="210" text-anchor="middle">Retour au départ</text>` },
        { texte: 'Tu rejoues de là, avec 1 coup de pénalité.', svg: `<text class="an-lab gros" x="150" y="120" text-anchor="middle">+1 coup</text>` },
      ] },
    4: { titre: 'L’option à 2 coups (E-5)', vue: '0 0 400 230', fond: AN_TROU(AN_PIQUETS),
      etapes: [
        { texte: 'Ta balle est hors limites (ou perdue). Ton club a adopté la règle locale E-5.', svg: `<path d="M37 198 C 140 130, 280 150, 352 196" class="an-vol"/><circle cx="352" cy="196" r="6" class="an-balle"/>` },
        { texte: 'Repère où elle est sortie, puis le point le plus proche sur le bord de l’allée.', svg: `<circle cx="318" cy="178" r="6" class="an-repere"/><circle cx="288" cy="120" r="6" class="an-repere"/><line x1="318" y1="178" x2="288" y2="120" class="an-mesure-fine"/>` },
        { texte: 'Tu peux te dégager entre ces deux points, jusqu’à deux longueurs de bâton dans l’allée.', svg: `<path d="M318 178 L288 120 L250 110 L282 170 Z" class="an-zone"/><circle cx="282" cy="140" r="6" class="an-balle"/>` },
        { texte: 'Pas de retour en arrière, mais 2 coups de pénalité.', svg: `<text class="an-lab gros" x="150" y="110" text-anchor="middle">+2 coups</text><text class="an-lab petit" x="150" y="130" text-anchor="middle">si le club l’a adoptée</text>` },
      ] },
    5: { titre: 'Balle provisoire', vue: '0 0 400 230', fond: AN_TROU(AN_ARBRES),
      etapes: [
        { texte: 'Ta balle file vers le bois : elle risque d’être perdue.', svg: `<path d="M37 198 C 100 120, 180 140, 236 180" class="an-vol"/>` },
        { texte: 'Avant d’aller la chercher, annonce que tu joues une balle provisoire.', svg: `<rect x="56" y="120" width="150" height="34" rx="10" class="an-bulle"/><text class="an-lab petit" x="131" y="141" text-anchor="middle">« Balle provisoire ! »</text>` },
        { texte: 'Tu la joues tout de suite, du même endroit.', svg: `<path d="M37 198 C 120 150, 200 130, 262 124" class="an-vol2"/><circle cx="262" cy="124" r="6" class="an-balle"/>` },
        { texte: 'Première balle trouvée en 3 minutes : tu la joues. Sinon : la provisoire, avec 1 coup.', svg: `<text class="an-lab" x="290" y="96" text-anchor="middle">Provisoire : +1 coup</text>` },
      ] },
    6: { titre: 'Zone à pénalité jaune', vue: '0 0 400 230',
      fond: AN_TROU('<ellipse cx="215" cy="134" rx="60" ry="26" class="an-eau"/><ellipse cx="215" cy="134" rx="60" ry="26" class="an-bord-jaune"/><text class="an-lab petit" x="215" y="138" text-anchor="middle">Zone jaune</text>'),
      etapes: [
        { texte: 'Ta balle tombe dans la zone jaune.', svg: `<path d="M37 198 C 100 140, 170 120, 236 128" class="an-vol"/><circle cx="236" cy="128" r="6" class="an-balle"/>` },
        { texte: 'Repère où elle a franchi la bordure jaune pour la dernière fois.', svg: `<circle cx="160" cy="142" r="7" class="an-repere"/>` },
        { texte: 'Tu recules sur la ligne qui va du drapeau à ce point, aussi loin que tu veux.', svg: `<line x1="366" y1="46" x2="90" y2="176" class="an-mesure-fine"/><circle cx="110" cy="166" r="6" class="an-balle"/><text class="an-lab petit" x="110" y="190" text-anchor="middle">Sur la ligne</text>` },
        { texte: 'Tu laisses tomber la balle sur la ligne, avec 1 coup. Ou tu rejoues du coup précédent.', svg: `<text class="an-lab gros" x="300" y="200" text-anchor="middle">+1 coup</text>` },
      ] },
    8: { titre: 'Balle injouable', vue: '0 0 400 230',
      fond: AN_TROU('<circle cx="220" cy="128" r="22" class="an-arbre"/><circle cx="244" cy="120" r="18" class="an-arbre"/><text class="an-lab petit" x="232" y="94" text-anchor="middle">Buisson</text>'),
      etapes: [
        { texte: 'Ta balle est coincée dans un buisson. C’est toi qui la déclares injouable.', svg: `<circle cx="230" cy="128" r="6" class="an-balle"/>` },
        { texte: 'Choix 1 : deux longueurs de bâton de côté, pas plus près du trou.', svg: `<circle cx="230" cy="128" r="46" class="an-zone"/><text class="an-lab petit" x="150" y="96" text-anchor="middle">2 longueurs</text>` },
        { texte: 'Choix 2 : en arrière, sur la ligne qui va du drapeau à ta balle.', svg: `<line x1="366" y1="46" x2="120" y2="194" class="an-mesure-fine"/><circle cx="150" cy="176" r="6" class="an-balle"/>` },
        { texte: 'Choix 3 : rejouer du coup précédent. Dans les trois cas, 1 coup de pénalité.', svg: `<path d="M210 146 C 160 190, 100 204, 56 204" class="an-retour"/><text class="an-lab gros" x="320" y="180" text-anchor="middle">+1 coup</text>` },
      ] },
    9: { titre: 'Dans une fosse de sable', vue: '0 0 400 230',
      fond: `${AN_HERBE}<ellipse cx="190" cy="140" rx="150" ry="66" class="an-sable"/><text class="an-lab petit" x="190" y="196" text-anchor="middle">Fosse de sable</text><circle cx="366" cy="40" r="20" class="an-vert"/><line x1="366" y1="40" x2="366" y2="10" class="an-trait"/><path d="M366 10 l14 5 -14 5z" class="an-drapeau"/>`,
      etapes: [
        { texte: 'Ta balle est dans le sable.', svg: `<circle cx="190" cy="140" r="6" class="an-balle"/>` },
        { texte: 'Tu ne touches pas le sable avec ton bâton juste devant ou derrière la balle, ni en élan d’essai.', svg: `<rect x="150" y="134" width="22" height="10" rx="3" class="an-baton"/><path d="M150 120 l22 22 M172 120 l-22 22" class="an-x"/><text class="an-lab petit" x="110" y="112" text-anchor="middle">Pénalité générale</text>` },
        { texte: 'Les feuilles et les cailloux, tu peux les enlever.', svg: `<ellipse cx="222" cy="150" rx="8" ry="4" class="an-feuille"/><path d="M230 150 l40 -12" class="an-fleche"/><text class="an-lab petit" x="300" y="132" text-anchor="middle">Permis</text>` },
        { texte: 'Tu frappes la balle hors du sable, vers le vert.', svg: `<path d="M190 134 C 240 40, 320 20, 356 40" class="an-vol"/>` },
      ] },
    10: { titre: 'Sur le vert', vue: '0 0 400 230', fond: AN_VERT(),
      etapes: [
        { texte: 'Ta balle est sur le vert. Tu poses une marque juste derrière.', svg: `<circle cx="140" cy="150" r="6" class="an-balle"/><circle cx="126" cy="152" r="4" class="an-jeton"/><text class="an-lab petit" x="110" y="178" text-anchor="middle">Ta marque</text>` },
        { texte: 'Tu peux lever ta balle et la nettoyer.', svg: `<text class="an-lab" x="140" y="120" text-anchor="middle">Lever, nettoyer</text>` },
        { texte: 'Tu peux réparer les marques de balle et de souliers sur ta ligne.', svg: `<path d="M206 126 a8 5 0 0 0 16 0" class="an-impact"/><text class="an-lab petit" x="214" y="150" text-anchor="middle">Réparer</text>` },
        { texte: 'Tu replaces ta balle devant ta marque, et tu joues ton coup roulé.', svg: `<path d="M146 148 C 200 130, 250 110, 288 98" class="an-vol"/>` },
      ] },
    11: { titre: 'Le drapeau', vue: '0 0 400 230', fond: AN_VERT(),
      etapes: [
        { texte: 'Le drapeau est dans le trou. Tu peux le laisser là pendant ton coup roulé.', svg: `<text class="an-lab" x="290" y="130" text-anchor="middle">Drapeau dans le trou</text>` },
        { texte: 'Ta balle roule vers le trou.', svg: `<circle cx="120" cy="150" r="6" class="an-balle"/><path d="M126 148 C 190 130, 250 110, 284 98" class="an-vol"/>` },
        { texte: 'Elle frappe le drapeau et tombe dans le trou : aucune pénalité, elle est entrée.', svg: `<text class="an-lab gros" x="150" y="80" text-anchor="middle">Aucune pénalité</text>` },
        { texte: 'Tu préfères ? Tu peux aussi le faire enlever avant ton coup.', svg: `<text class="an-lab petit" x="200" y="196" text-anchor="middle">Ou tu le fais enlever : ton choix</text>` },
      ] },
    12: { titre: 'Les détritus', vue: '0 0 400 230', fond: AN_TROU(),
      etapes: [
        { texte: 'Une feuille et une branche sont près de ta balle.', svg: `<circle cx="220" cy="134" r="6" class="an-balle"/><ellipse cx="204" cy="132" rx="8" ry="4" class="an-feuille"/><line x1="226" y1="146" x2="250" y2="150" class="an-branche"/><text class="an-lab petit" x="220" y="176" text-anchor="middle">Détritus</text>` },
        { texte: 'Tu peux les enlever, partout sur le parcours.', svg: `<path d="M196 132 l-50 -30" class="an-fleche"/><path d="M252 152 l40 20" class="an-fleche"/>` },
        { texte: 'Attention : si ta balle bouge en le faisant, c’est 1 coup de pénalité et tu la replaces.', svg: `<path d="M226 134 l16 -6" class="an-fleche"/><text class="an-lab gros" x="300" y="200" text-anchor="middle">+1 coup</text>` },
        { texte: 'Sauf sur le vert et dans la zone de départ : là, aucune pénalité.', svg: `<text class="an-lab petit" x="120" y="60" text-anchor="middle">Sur le vert : sans pénalité</text>` },
      ] },
    13: { titre: 'Les obstructions qu’on peut déplacer', vue: '0 0 400 230', fond: AN_TROU(),
      etapes: [
        { texte: 'Un râteau est collé à ta balle.', svg: `<circle cx="220" cy="134" r="6" class="an-balle"/><line x1="160" y1="140" x2="214" y2="140" class="an-baton"/><line x1="214" y1="130" x2="214" y2="150" class="an-baton"/><text class="an-lab petit" x="180" y="166" text-anchor="middle">Râteau</text>` },
        { texte: 'Tu l’enlèves, sans pénalité.', svg: `<path d="M160 140 l-60 -40" class="an-fleche"/>` },
        { texte: 'Si ta balle bouge en le faisant, tu la replaces : toujours sans pénalité.', svg: `<text class="an-lab gros" x="290" y="196" text-anchor="middle">Sans pénalité</text>` },
      ] },
    14: { titre: 'Eau fortuite, terrain en réparation, sentier', vue: '0 0 400 230',
      fond: AN_TROU('<path d="M200 0 C 210 80, 230 150, 250 230" class="an-sentier"/><text class="an-lab petit" x="290" y="222" text-anchor="middle">Sentier</text>'),
      etapes: [
        { texte: 'Ta balle s’arrête sur le sentier de voiturette.', svg: `<circle cx="222" cy="124" r="6" class="an-balle"/>` },
        { texte: 'Trouve le point le plus proche où le sentier ne te gêne plus : le point de dégagement complet.', svg: `<circle cx="190" cy="130" r="6" class="an-repere"/><text class="an-lab petit" x="120" y="100" text-anchor="middle">Dégagement complet</text>` },
        { texte: 'Tu as une longueur de bâton à partir de ce point, pas plus près du trou.', svg: `<path d="M190 130 m0 -24 a24 24 0 0 0 0 48 Z" class="an-zone"/>` },
        { texte: 'Tu laisses tomber la balle dans cette zone : sans pénalité.', svg: `<circle cx="178" cy="132" r="6" class="an-balle"/><text class="an-lab gros" x="110" y="190" text-anchor="middle">Sans pénalité</text>` },
      ] },
    15: { titre: 'Balle enfoncée', vue: '0 0 400 230', fond: AN_COTE('<text class="an-lab petit" x="340" y="140" text-anchor="middle">vers le trou →</text>'),
      etapes: [
        { texte: 'Ta balle s’est enfoncée dans sa propre marque, dans l’herbe.', svg: `<path d="M184 150 a16 12 0 0 0 32 0" class="an-impact"/><circle cx="200" cy="152" r="8" class="an-balle"/>` },
        { texte: 'Le point de référence est juste derrière la balle.', svg: `<circle cx="186" cy="150" r="4" class="an-repere"/>` },
        { texte: 'Ta zone : une longueur de bâton derrière ce point, pas plus près du trou.', svg: `<rect x="130" y="138" width="56" height="12" class="an-zone"/><text class="an-lab petit" x="158" y="128" text-anchor="middle">1 longueur</text>` },
        { texte: 'Tu laisses tomber la balle dans cette zone : sans pénalité.', svg: `<circle cx="152" cy="142" r="7" class="an-balle"/><text class="an-lab gros" x="200" y="60" text-anchor="middle">Sans pénalité</text>` },
      ] },
    16: { titre: 'Comment se dégager', vue: '0 0 400 230',
      fond: AN_COTE('<line x1="120" y1="150" x2="120" y2="104" class="an-jambe"/><line x1="120" y1="104" x2="128" y2="60" class="an-jambe"/><circle cx="121" cy="104" r="4" class="an-repere"/><text class="an-lab petit" x="70" y="108" text-anchor="middle">Genou</text>'),
      etapes: [
        { texte: 'La règle te donne une zone de dégagement sur le sol.', svg: `<rect x="160" y="144" width="120" height="8" class="an-zone"/><text class="an-lab petit" x="220" y="176" text-anchor="middle">Zone de dégagement</text>` },
        { texte: 'Tu tiens la balle à la hauteur du genou, puis tu la laisses tomber.', svg: `<circle cx="200" cy="104" r="6" class="an-balle"/><line x1="200" y1="112" x2="200" y2="140" class="an-chute"/>` },
        { texte: 'Elle doit s’arrêter dans la zone.', svg: `<circle cx="214" cy="144" r="6" class="an-balle"/><text class="an-lab" x="330" y="120" text-anchor="middle">Dans la zone ✓</text>` },
        { texte: 'Elle sort de la zone ? Tu la laisses tomber une 2e fois ; si elle ressort, tu la places.', svg: `<text class="an-lab petit" x="250" y="60" text-anchor="middle">2e fois, puis tu la places</text>` },
      ] },
    17: { titre: 'Si tu fais bouger ta balle', vue: '0 0 400 230', fond: AN_TROU(),
      etapes: [
        { texte: 'Ta balle est au repos sur l’allée.', svg: `<circle cx="220" cy="134" r="6" class="an-balle"/>` },
        { texte: 'En faisant ton élan d’essai, tu la touches : elle bouge.', svg: `<rect x="186" y="128" width="20" height="9" rx="3" class="an-baton"/><path d="M226 132 l22 -6" class="an-fleche"/><circle cx="252" cy="124" r="6" class="an-balle-pale"/>` },
        { texte: '1 coup de pénalité, et tu la replaces à son endroit.', svg: `<path d="M248 126 l-20 6" class="an-retour"/><text class="an-lab gros" x="300" y="196" text-anchor="middle">+1 coup</text>` },
        { texte: 'Pas de pénalité si c’est arrivé en la cherchant, ou sur le vert.', svg: `<text class="an-lab petit" x="120" y="60" text-anchor="middle">En la cherchant : sans pénalité</text>` },
      ] },
    18: { titre: 'Jouer la mauvaise balle', vue: '0 0 400 230', fond: AN_TROU(AN_ARBRES),
      etapes: [
        { texte: 'Deux balles près du bois : la tienne porte ta marque.', svg: `<circle cx="180" cy="176" r="6" class="an-balle"/><text class="an-lab petit" x="150" y="160" text-anchor="middle">Ta balle</text><circle cx="300" cy="150" r="6" class="an-balle"/><text class="an-lab petit" x="318" y="182" text-anchor="middle">Une autre</text>` },
        { texte: 'Tu joues la mauvaise balle.', svg: `<path d="M300 150 C 320 110, 340 80, 356 62" class="an-vol"/><path d="M290 140 l20 20 M310 140 l-20 20" class="an-x"/>` },
        { texte: 'Pénalité générale : 2 coups. Les coups joués avec la mauvaise balle ne comptent pas.', svg: `<text class="an-lab gros" x="120" y="110" text-anchor="middle">+2 coups</text>` },
        { texte: 'Tu retournes jouer ta balle et tu finis le trou avec elle.', svg: `<circle cx="180" cy="176" r="11" class="an-repere"/><path d="M186 172 C 240 120, 300 80, 352 54" class="an-vol2"/>` },
      ] },
    19: { titre: 'Pas plus de 14 bâtons', vue: '0 0 400 230',
      fond: `${AN_HERBE}<rect x="150" y="90" width="100" height="120" rx="16" class="an-sac"/><text class="an-lab petit" x="200" y="224" text-anchor="middle">Ton sac</text>`,
      etapes: [
        { texte: 'Dans ton sac : 14 bâtons au maximum.', svg: Array.from({ length: 14 }, (_, k) => `<line x1="${160 + k * 6.5}" y1="90" x2="${160 + k * 6.5}" y2="${40 + (k % 3) * 8}" class="an-baton-ligne"/>`).join('') + '<text class="an-lab" x="320" y="60" text-anchor="middle">14 ✓</text>' },
        { texte: 'Un 15e bâton, c’est un de trop.', svg: '<line x1="252" y1="100" x2="276" y2="40" class="an-baton-trop"/><text class="an-lab" x="320" y="100" text-anchor="middle">15e : en trop</text>' },
        { texte: 'En partie par coups : 2 coups de pénalité par trou joué avec, 4 coups au maximum.', svg: '<text class="an-lab gros" x="90" y="130" text-anchor="middle">+2 par trou</text><text class="an-lab petit" x="90" y="152" text-anchor="middle">4 au maximum</text>' },
      ] },
  });

  // L'animation joue toute seule, comme une vidéo (demande de Francois) : chaque étape reste à l'écran le temps de lire
  // son texte, puis la suivante arrive. Un seul bouton : Pause / Lecture, et « Revoir » à la fin.
  function animRegle(i) {
    const a = ANIMS_REGLES[i]; if (!a) return;
    let k = 0, lecture = true, minuterie = null;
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
        <figure class="an-cadre"><svg viewBox="${a.vue}" role="img" aria-label="${esc(a.titre)} : étape ${k + 1} sur ${a.etapes.length}">${a.fond}${a.etapes.slice(0, k + 1).map((e, j) => `<g class="an-couche${j === k ? ' an-active' : ''}">${e.svg}</g>`).join('')}</svg>
          <div class="an-progres" aria-hidden="true">${a.etapes.map((e, j) => `<span class="${j < k ? 'fait' : j === k ? (lecture ? 'en-cours' : 'fait') : ''}" style="--d:${duree(j)}ms"></span>`).join('')}</div></figure>
        <p class="an-texte" aria-live="polite"><b>${k + 1}.</b> ${esc(a.etapes[k].texte)}</p>
        <div class="row an-boutons">${fin ? '<button class="btn small" type="button" data-an="revoir">↺ Revoir</button>' : `<button class="btn small" type="button" data-an="pause">${lecture ? '❚❚ Pause' : '▶ Lecture'}</button>`}<button class="btn ghost small" type="button" data-close>Fermer</button></div>`;
      const bt = sh.querySelector('[data-an]');
      bt.onclick = () => { if (bt.dataset.an === 'revoir') { k = 0; lecture = true; } else lecture = !lecture; draw(sh); };
      sh.querySelector('[data-close]').onclick = () => { arreter(); closeSheet(); };
      programmer(sh);
    };
    openSheet('', sh => draw(sh));
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regle-anim]'); if (b) { e.preventDefault(); animRegle(+b.dataset.regleAnim); } });

  // ---------- Ce qui a changé (vérifié le 1er décembre 2026 sur les sites du R&A et de l'USGA ; à revoir avant 2028) ----------
  const CHANGEMENTS = [
    { quand: '2019', titre: 'La grande refonte', points: [
      '3 minutes pour chercher une balle, au lieu de 5.',
      'On laisse tomber la balle de la hauteur du genou, et non plus de l’épaule.',
      'Le drapeau peut rester dans le trou pendant les coups roulés.',
      'Sur le vert, on peut réparer presque tous les dommages, dont les marques de souliers.',
      'Les « obstacles d’eau » deviennent des « zones à pénalité » : on peut y toucher le sol et y enlever les détritus.',
      'Dans le sable, on peut enlever les détritus ; une balle injouable peut sortir de la fosse avec 2 coups.',
      'Plus de pénalité si le bâton touche la balle deux fois par accident.',
      'Nouvelle option locale (E-5) : balle perdue ou hors limites, 2 coups au lieu de revenir en arrière.',
      '« Prêt, on joue » est encouragé pour accélérer le jeu.' ] },
    { quand: '2023', titre: 'L’édition en vigueur', points: [
      'Une règle 25 pour les joueurs ayant un handicap physique, qui s’applique partout.',
      'Un bâton endommagé pendant la partie peut être réparé ou remplacé (sauf s’il a été abîmé par colère).',
      'Dégagement en arrière sur la ligne : on laisse tomber sur la ligne, et la balle peut rouler jusqu’à une longueur de bâton.',
      'Balle levée puis replacée, déplacée ensuite par le vent : on la remet à sa place, sans pénalité.',
      'En partie par coups, c’est le comité qui s’assure du handicap inscrit sur la carte.' ] },
    { quand: 'À venir', titre: 'Ce qui est annoncé', points: [
      'D’ici là, le R&A et l’USGA publient des précisions chaque trimestre et de nouvelles règles locales types (par exemple en janvier 2026).',
      'Prochaine édition des Règles de golf : le 1er janvier 2028. Les changements seront annoncés avant.',
      'Équipement : les balles iront un peu moins loin, avec une nouvelle norme prévue pour tous les joueurs en janvier 2030.' ] },
  ];
  function changementsHtml() {
    return `<section class="card regles-changements"><h2>Ce qui a changé</h2>
      <p class="note">Les changements des dernières années et ceux qui s’en viennent. À jour au 1er décembre 2026.</p>
      ${CHANGEMENTS.map(x => `<div class="chg"><span class="chg-quand">${esc(x.quand)}</span><h3>${esc(x.titre)}</h3><ul>${x.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}
      <p class="note">Sources : <a href="https://www.usga.org/content/usga/home-page/rules-hub/rules-modernization/major-changes/major-changes.html" target="_blank" rel="noopener">USGA, changements de 2019</a> · <a href="https://www.randa.org/articles/r-a-and-usga-announce-2023-rules-of-golf-update" target="_blank" rel="noopener">R&amp;A, édition 2023</a> · <a href="https://www.randa.org/for-app-about-the-rules-of-golf" target="_blank" rel="noopener">R&amp;A, prochaine édition</a></p></section>`;
  }
