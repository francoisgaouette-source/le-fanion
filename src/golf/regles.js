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
      <div class="regles-liste">${REGLES_CANADA.map(r => `<section class="card regle"><span class="regle-n">${r.n === 'E-5' ? 'Règle locale E-5' : 'Règle ' + esc(r.n)}</span><h3>${esc(r.titre)}</h3><p>${esc(r.texte)}</p>
        <button class="linkbtn" type="button" data-regleq="${esc('Explique-moi ' + (r.n === 'E-5' ? 'la règle locale E-5' : 'la règle ' + r.n) + ' : ' + r.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></section>`).join('')}</div>
      <section class="card regles-sources"><h3>Les textes officiels</h3>
        <p class="note">Les règles complètes et leurs interprétations : en cas de doute, c’est le texte officiel qui compte. Ton club peut aussi avoir des règles locales.</p>
        <div class="row"><a class="btn ghost small" href="https://www.golfcanada.ca" target="_blank" rel="noopener">Golf Canada</a><a class="btn ghost small" href="https://www.randa.org/rules" target="_blank" rel="noopener">Règles de golf (R&amp;A)</a></div></section>`;
  }
  // La question part à Samuel, dans sa fenêtre (src/commun/caddie.js)
  const demanderRegle = q => { q = String(q || '').trim(); if (q) openCaddie('Règle de golf : ' + q); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); demanderRegle(b.dataset.regleq); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); demanderRegle(i.value); i.value = ''; } });
