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
        <p><b>Salut, c’est ${esc(MARQUE.personnage)}. Quelle règle te pose problème ?</b> Dis-moi la situation, je t’explique la règle : l’idée, ce qui se passe étape par étape, les pièges et un exemple.</p>
        <form class="regles-q" id="reglesQ"><label class="sr-only" for="reglesQIn">Ta question sur une règle</label>
          <input id="reglesQIn" type="text" autocomplete="off" placeholder="Ex. : ma balle est dans l’eau" enterkeyhint="send"><button class="btn small" type="submit">Demander</button></form>
        <div class="chips regles-chips">${QUESTIONS_REGLES.map(q => `<button class="chip alt" type="button" data-regleq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <section class="card regles-intro"><h2>Les règles en vigueur au Canada</h2>
        <p>Au Canada, on joue selon les <b>Règles de golf</b> du R&amp;A et de l’USGA, adoptées par <b>Golf Canada</b>. L’édition en vigueur date de 2023. Voici les 20 règles qu’on utilise le plus, dans nos mots. La <b>pénalité générale</b>, c’est 2 coups en partie par coups (la perte du trou en partie par trous).</p></section>
      <div class="regles-liste">${REGLES_CANADA.map((r, i) => `<section class="card regle"><span class="regle-n">${r.n === 'E-5' ? 'Règle locale E-5' : 'Règle ' + esc(r.n)}</span><h3>${esc(r.titre)}</h3><p>${esc(r.texte)}</p>
        ${ANIMS_REGLES[i] ? `<button class="btn small regle-anim" type="button" data-regle-anim="${i}"><span aria-hidden="true">▶</span> Voir l’animation</button>` : ''}
        <div class="regle-liens"><a class="linkbtn" href="${lienRegle(r.n)}" target="_blank" rel="noopener">Lire la règle ${esc(r.n)} (R&amp;A)</a><button class="linkbtn" type="button" data-regleq="${esc('Explique-moi ' + (r.n === 'E-5' ? 'la règle locale E-5' : 'la règle ' + r.n) + ' : ' + r.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></div></section>`).join('')}</div>
      ${changementsHtml()}
      <section class="card regles-sources"><h3>Les textes officiels</h3>
        <p class="note">Nos résumés t’aident à comprendre ; en cas de doute, c’est le livre des règles qui compte. Il est protégé par le R&amp;A et l’USGA : on n’en recopie pas le texte, on te donne le lien. Ton club peut aussi avoir des règles locales.</p>
        <div class="row"><a class="btn ghost small" href="https://www.golfcanada.ca/rules-of-golf/" target="_blank" rel="noopener">Le livre des règles (Golf Canada)</a><a class="btn ghost small" href="https://www.randa.org/fr-FR/rog/the-rules-of-golf" target="_blank" rel="noopener">Les règles en ligne, en français (R&amp;A)</a></div></section>`;
  }
  // La question part à Samuel, dans sa fenêtre (src/commun/caddie.js)
  const demanderRegle = q => { q = String(q || '').trim(); if (q) openCaddie('Règle de golf : ' + q); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); demanderRegle(b.dataset.regleq); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); demanderRegle(i.value); i.value = ''; } });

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
  };
  function animRegle(i) {
    const a = ANIMS_REGLES[i]; if (!a) return; let k = 0;
    const draw = sh => {
      sh.innerHTML = `<h3>${esc(a.titre)}</h3>
        <figure class="an-cadre"><svg viewBox="${a.vue}" role="img" aria-label="${esc(a.titre)} : étape ${k + 1} sur ${a.etapes.length}">${a.fond}${a.etapes.slice(0, k + 1).map((e, j) => `<g class="an-couche${j === k ? ' an-active' : ''}">${e.svg}</g>`).join('')}</svg></figure>
        <ol class="an-etapes">${a.etapes.map((e, j) => `<li class="${j === k ? 'actif' : j < k ? 'fait' : ''}">${esc(e.texte)}</li>`).join('')}</ol>
        <div class="row an-boutons"><button class="btn ghost small" type="button" data-an="-1" ${k === 0 ? 'disabled' : ''}>‹ Précédente</button>${k < a.etapes.length - 1 ? '<button class="btn small" type="button" data-an="1">Étape suivante ›</button>' : '<button class="btn small" type="button" data-an="0">Revoir depuis le début</button>'}<button class="btn ghost small" type="button" data-close>Fermer</button></div>`;
      sh.querySelectorAll('[data-an]').forEach(b => b.onclick = () => { const d = +b.dataset.an; k = d === 0 ? 0 : Math.max(0, Math.min(a.etapes.length - 1, k + d)); draw(sh); });
      sh.querySelector('[data-close]').onclick = closeSheet;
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
