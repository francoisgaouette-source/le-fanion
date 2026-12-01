  // =====================================================================
  // Règles (demande de Francois, 1er décembre 2026) : les Règles de golf en vigueur au Canada, résumées dans nos mots,
  // avec les liens officiels. Samuel demande quelle règle pose problème, puis l'explique selon la structure de la fiche
  // visuelle (l'idée, le but, étape par étape, les pièges, « Et si… ? », une question pour vérifier) : voir worker.js.
  // On ne recopie pas le livre des règles (texte protégé) : un résumé et le numéro de la règle.
  // =====================================================================
  const REGLES_CANADA = [
    { n: '18.2', titre: 'Balle perdue ou hors limites', texte: 'Tu as 3 minutes pour chercher ta balle. Perdue ou hors limites (piquets blancs) : 1 coup de pénalité, et tu rejoues de l’endroit du coup précédent.' },
    { n: '18.3', titre: 'Balle provisoire', texte: 'Si ta balle risque d’être perdue ou hors limites, annonce-le et joue une balle provisoire tout de suite : tu évites de revenir en arrière.' },
    { n: '17', titre: 'Zones à pénalité (eau)', texte: 'Piquets jaunes ou rouges : tu peux jouer la balle comme elle est, ou te dégager avec 1 coup de pénalité. Les zones rouges permettent aussi un dégagement latéral.' },
    { n: '19', titre: 'Balle injouable', texte: 'Partout sauf dans une zone à pénalité, tu peux déclarer ta balle injouable : 1 coup de pénalité et trois façons de te dégager.' },
    { n: '12', titre: 'Fosses de sable', texte: 'Ne touche pas le sable avec ton bâton juste devant ou derrière la balle, ni pendant ton élan arrière.' },
    { n: '13', titre: 'Sur le vert', texte: 'Tu peux marquer et nettoyer ta balle, et réparer les marques d’impact. Le drapeau peut rester dans le trou pendant ton coup roulé.' },
    { n: '14.3', titre: 'Se dégager', texte: 'Quand une règle te permet de te dégager, tu laisses tomber la balle de la hauteur du genou, dans la zone permise.' },
    { n: '4.1', titre: 'Tes bâtons', texte: '14 bâtons au maximum dans ton sac pendant la partie.' },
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
        <p>Au Canada, on joue selon les <b>Règles de golf</b> du R&amp;A et de l’USGA, adoptées par <b>Golf Canada</b>. L’édition en vigueur date de 2023. Voici les règles qui reviennent le plus souvent, dans nos mots.</p></section>
      <div class="regles-liste">${REGLES_CANADA.map(r => `<section class="card regle"><span class="regle-n">Règle ${esc(r.n)}</span><h3>${esc(r.titre)}</h3><p>${esc(r.texte)}</p>
        <button class="linkbtn" type="button" data-regleq="${esc('Explique-moi la règle ' + r.n + ' : ' + r.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></section>`).join('')}</div>
      <section class="card regles-sources"><h3>Les textes officiels</h3>
        <p class="note">Les règles complètes et leurs interprétations : en cas de doute, c’est le texte officiel qui compte. Ton club peut aussi avoir des règles locales.</p>
        <div class="row"><a class="btn ghost small" href="https://www.golfcanada.ca" target="_blank" rel="noopener">Golf Canada</a><a class="btn ghost small" href="https://www.randa.org/rules" target="_blank" rel="noopener">Règles de golf (R&amp;A)</a></div></section>`;
  }
  // La question part à Samuel, dans sa fenêtre (src/commun/caddie.js)
  const demanderRegle = q => { q = String(q || '').trim(); if (q) openCaddie('Règle de golf : ' + q); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); demanderRegle(b.dataset.regleq); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); demanderRegle(i.value); i.value = ''; } });
