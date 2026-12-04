  // =====================================================================
  // Apprendre (demande de Francois, 2 décembre 2026) : trois écrans du menu de gauche, en bas, à côté des Règles.
  //  - Étiquette : la bienséance au golf, avec une petite animation qui joue toute seule pour chaque point ;
  //  - Académie : des leçons courtes (l'idée, les points clés, un exercice), une animation, et Samuel répond aux questions ;
  //  - Laboratoire : l'analyse des parties d'un joueur (par normale, par trou, tendance), et quoi travailler.
  // Les animations utilisent le lecteur et les dessins de regles.js (animer, AN_TROU, AN_VERT, AN_COTE, ABOX, AT, ACERC).
  // =====================================================================
  Object.assign(ICONES, {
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
  const BRINS = (y, debout = false) => `<path d="${Array.from({ length: 18 }, (_, k) => `M${40 + k * 19} ${y}${debout ? 'l0 -13' : 'q6 -3 11 -12'}`).join('')}" class="an-brin"/>`;

  // ---------- Étiquette ----------
  const ETIQUETTE = [
    { titre: 'Silence pendant l’élan', texte: 'Quand quelqu’un s’apprête à frapper, on se tait, on ne bouge plus et on se place hors de sa vue : ni derrière lui, ni dans sa ligne.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: 'Julie se prépare à frapper. Tout le monde se tait et reste immobile.', svg: GOLFEUR(200, 150, 'Julie') + AT(200, 40, 'Chut…', 'gros') },
        { texte: 'Pas derrière elle, pas dans sa ligne de jeu : on se place de côté, face à elle, à quelques pas.', svg: GOLFEUR(330, 150, 'Toi') + OUI(330, 70) + GOLFEUR(80, 150, '') + NON(80, 70) },
      ] } },
    { titre: 'Crier « Fore ! »', texte: 'Si ta balle part vers d’autres golfeurs, crie « Fore ! » tout de suite, fort. Si tu l’entends, protège ta tête et baisse-toi : ne regarde pas en l’air.',
      anim: { fond: AN_TROU(), etapes: [
        { texte: 'Ta balle part vers le groupe d’à côté.', svg: VOL(37, 200, 160, 40, 300, 170) + GOLFEUR(305, 200, '') },
        { texte: 'Crie « Fore ! », fort, tout de suite. Ceux qui l’entendent se protègent la tête.', svg: ABOX(60, 60, 160, 44, 'FORE !') + ACERC(305, 170, 34) },
      ] } },
    { titre: 'Garder le rythme', texte: 'Sois prêt quand c’est ton tour : choisis ton bâton en marchant, et note les scores au départ suivant, pas sur le vert. Si ton groupe ralentit celui de derrière, laisse-le passer.',
      anim: { fond: AN_TROU(), etapes: [
        { texte: 'Ton groupe a un trou complet de retard sur celui de devant, et celui de derrière attend à chaque coup.', svg: ABOX(130, 24, 140, 40, 'Un trou de retard') },
        { texte: 'Fais-leur signe de passer : tout le monde joue mieux sans attendre.', svg: GOLFEUR(120, 200, 'Vous') + FLECHE(160, 180, 300, 120) + AT(250, 100, 'Passez !') },
        { texte: 'Et pour rester rapide : le bâton choisi en marchant, le score noté au départ suivant.', svg: AT(200, 60, 'Prêt quand c’est ton tour', 'gros') },
      ] } },
    { titre: 'Attendre avant de frapper', texte: 'Ne frappe jamais tant que le groupe devant n’est pas hors de portée, même s’il te semble loin. Une balle de golf peut blesser gravement.',
      anim: { fond: AN_TROU(), etapes: [
        { texte: 'Le groupe devant est encore sur l’allée, à portée de ton coup de départ.', svg: GOLFEUR(250, 128, '') + GOLFEUR(275, 120, '') + AT(260, 170, 'À portée') + NON(37, 175) },
        { texte: 'Attends qu’ils soient sur le vert ou rendus plus loin. Là, tu peux frapper.', svg: GOLFEUR(366, 46, '') + OUI(37, 175) },
      ] } },
    { titre: 'Remettre les mottes', texte: 'Le morceau de gazon arraché par ton coup, tu le remets en place et tu appuies dessus. Si le club fournit du sable avec des graines, remplis le trou.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: 'Ton coup de fer arrache une motte de gazon.', svg: `<path d="M150 150 q30 -12 60 0" class="an-impact"/>` + `<ellipse cx="250" cy="138" rx="18" ry="6" class="an-sac"/>` + AT(250, 120, 'La motte') },
        { texte: 'Tu la ramasses, tu la remets à sa place et tu appuies avec ton pied.', svg: `<ellipse cx="180" cy="152" rx="28" ry="6" class="an-sac"/>` + OUI(180, 110) },
      ] } },
    { titre: 'Ratisser les fosses', texte: 'En sortant d’une fosse de sable, efface tes pas et la marque de ton coup avec le râteau, et laisse le râteau là où le club le demande.',
      anim: { fond: AN_HERBE + '<ellipse cx="200" cy="120" rx="150" ry="70" class="an-sable"/>', etapes: [
        { texte: 'Tu sors de la fosse : tes pas et la marque de ton coup restent dans le sable.', svg: [0, 1, 2, 3].map(k => `<ellipse cx="${120 + k * 40}" cy="${130 - k * 8}" rx="7" ry="4" class="an-impact"/>`).join('') },
        { texte: 'Un coup de râteau, et le sable est lisse pour le prochain.', svg: `<line x1="110" y1="160" x2="300" y2="100" class="an-baton-ligne"/>` + OUI(200, 60) },
      ] } },
    { titre: 'Réparer les marques sur le vert', texte: 'Ta balle laisse souvent un petit creux en arrivant sur le vert. Répare-le avec un relève-marque : on pousse les bords vers le centre, sans soulever, puis on tape avec le bâton.',
      anim: { fond: AN_VERT(), etapes: [
        { texte: 'Ta balle arrive sur le vert et laisse un petit creux.', svg: VOL(40, 200, 90, 40, 160, 130) + `<circle cx="160" cy="130" r="9" class="an-impact"/>` },
        { texte: 'Avec un relève-marque, pousse les bords vers le centre, sans soulever.', svg: ACERC(160, 130, 26) + FLECHE(130, 130, 150, 130) + FLECHE(190, 130, 170, 130) },
        { texte: 'Tape légèrement avec la semelle de ton fer droit. Répare aussi une autre marque, si tu en vois.', svg: OUI(160, 90) },
      ] } },
    { titre: 'La ligne de roulé', texte: 'Sur le vert, ne marche pas entre la balle d’un autre joueur et le trou : tes pas laissent des traces. Contourne-la, et ne te place pas dans sa ligne quand il roule.',
      anim: { fond: AN_VERT(), etapes: [
        { texte: 'La balle de Marc et le trou : la ligne entre les deux est sa ligne de roulé.', svg: BAL(110, 150) + `<line x1="110" y1="150" x2="290" y2="96" class="an-mesure-fine"/>` + AT(110, 180, 'Marc') },
        { texte: 'Ne marche pas dessus : fais le tour.', svg: NON(200, 123) + `<path d="M200 190 q80 10 120 -40" class="an-retour"/>` + OUI(330, 150) },
      ] } },
    { titre: 'Autour du vert', texte: 'Laisse ton sac ou ta voiturette du côté du prochain départ, jamais sur le vert. Le dernier à entrer sa balle replace le drapeau, et on quitte le vert tout de suite.',
      anim: { fond: AN_VERT(), etapes: [
        { texte: 'Le sac reste en dehors du vert, du côté du prochain départ.', svg: `<rect x="350" y="170" width="20" height="40" rx="6" class="an-sac"/>` + AT(330, 222, 'Prochain départ →') + OUI(360, 150) },
        { texte: 'Le dernier qui entre sa balle replace le drapeau. On note les scores plus loin, pas sur le vert.', svg: ACERC(290, 96, 24) + AT(200, 200, 'On libère le vert', 'gros') },
      ] } },
    { titre: 'La voiturette', texte: 'Suis les consignes du club : sentiers seulement, ou la règle du 90 degrés (on reste sur le sentier et on entre dans l’allée à angle droit, à la hauteur de sa balle). Jamais près des verts ni des départs.',
      anim: { fond: AN_HERBE + '<path d="M0 60 H400" class="an-sentier"/><rect x="0" y="110" width="400" height="80" class="an-allee"/>', etapes: [
        { texte: 'La voiturette roule sur le sentier.', svg: `<rect x="40" y="48" width="44" height="24" rx="6" class="an-sac"/>` + BAL(280, 150) },
        { texte: 'Rendue à la hauteur de ta balle, elle entre dans l’allée à angle droit… et ressort de la même façon.', svg: `<path d="M280 60 V140" class="an-retour"/>` + `<rect x="258" y="128" width="44" height="24" rx="6" class="an-sac"/>` + AT(200, 215, 'La règle du 90 degrés') },
      ] } },
    { titre: 'L’honneur', texte: 'Au départ, celui qui a eu le meilleur score au trou précédent joue en premier. Au premier trou, on s’entend entre nous. Entre amis, « prêt, on joue » est aussi correct pour aller plus vite.',
      anim: { fond: AJ_FOND, etapes: [
        { texte: 'Au trou précédent : Julie 3, Toi 4, Marc 5, Simon 5.', svg: AJ(60, 80, 'Julie', 3) + AJ(160, 80, 'Toi', 4) + AJ(250, 80, 'Marc', 5) + AJ(340, 80, 'Simon', 5) },
        { texte: 'Julie a l’honneur : elle part en premier, puis toi, puis les autres.', svg: ACERC(60, 80, 40) + AT(200, 170, '1. Julie · 2. Toi · 3. Marc · 4. Simon', 'gros') },
      ] } },
    { titre: 'Tenue et téléphone', texte: 'Respecte le code vestimentaire du club (souvent : chandail à col, pas de jeans). Mets ton téléphone en silencieux, et garde les appels pour entre deux trous, loin des autres.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: 'Chaque club a son code vestimentaire : regarde son site avant d’y aller.', svg: ABOX(110, 40, 180, 44, 'Chandail à col ✓') + ABOX(110, 96, 180, 44, 'Jeans ✗') },
        { texte: 'Le téléphone en silencieux. Un appel ? Entre deux trous, à l’écart.', svg: ABOX(130, 160, 140, 40, 'Mode silencieux') },
      ] } },
  ];
  function vEtiquette() {
    $('#barTitle').textContent = 'Étiquette';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>L’étiquette, c’est la façon de jouer qui rend la partie agréable pour tout le monde.</b> Ça ne coûte pas de coups, mais ça compte autant que les règles. Voici les ${ETIQUETTE.length} points à connaître.</p>
        <div class="chips regles-chips"><button class="chip alt" type="button" data-apprq="${esc('Étiquette : qu’est-ce qui se fait au golf quand on joue avec des inconnus ?')}">Jouer avec des inconnus</button><button class="chip alt" type="button" data-apprq="${esc('Étiquette : comment demander à un groupe lent de nous laisser passer ?')}">Un groupe lent devant</button></div>
      </div></div>
      <div class="regles-liste">${ETIQUETTE.map((x, i) => `<section class="card regle"><span class="regle-n">Étiquette ${i + 1}</span><h3>${esc(x.titre)}</h3><p>${esc(x.texte)}</p>
        <button class="btn small regle-anim" type="button" data-etiq-anim="${i}"><span aria-hidden="true">▶</span> Regarder l’animation</button>
        <div class="regle-liens"><button class="linkbtn" type="button" data-apprq="${esc('Étiquette : ' + x.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></div></section>`).join('')}</div>`;
  }

  // ---------- Académie ----------
  const ACADEMIE = [
    { titre: 'La prise et la posture', niveau: 'Débutant', idee: 'Une bonne prise et une bonne posture font la moitié de l’élan.',
      points: ['Les mains ensemble sur le bâton, les deux V (pouce et index) pointés vers l’épaule arrière.', 'Serre doucement : sur 10, autour de 4.', 'Les pieds à la largeur des épaules, les genoux un peu fléchis, le dos droit penché vers l’avant à partir des hanches.', 'Les bras pendent naturellement, sous les épaules.'],
      exercice: 'Devant un miroir, prends ta posture 10 fois de suite, sans balle, jusqu’à ce qu’elle devienne naturelle.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: 'Les pieds à la largeur des épaules, les genoux un peu fléchis.', svg: GOLFEUR(200, 150) + `<line x1="180" y1="150" x2="220" y2="150" class="an-mesure"/>` },
        { texte: 'Penche-toi à partir des hanches, le dos droit : les bras pendent sous les épaules.', svg: `<line x1="200" y1="116" x2="236" y2="150" class="an-baton-ligne"/>` + BAL(240, 146) + AT(300, 80, 'Dos droit') },
        { texte: 'Serre doucement : 4 sur 10, comme pour tenir un oiseau sans l’écraser.', svg: ABOX(120, 30, 160, 40, 'Prise : 4 / 10') },
      ] } },
    { titre: 'L’élan complet', niveau: 'Débutant', idee: 'Le rythme compte plus que la force : on monte lentement, on descend en accélérant.',
      points: ['Monte en tournant les épaules, pas seulement avec les bras.', 'Une petite pause en haut de l’élan.', 'Commence la descente avec les hanches ; les bras suivent.', 'Finis en équilibre, face à la cible, le poids sur le pied avant.'],
      exercice: 'Frappe 10 balles à 70 % de ta force en comptant « un » à la montée et « deux » à la frappe. Garde la même cadence.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: 'Monte lentement en tournant les épaules : « un… »', svg: GOLFEUR(200, 150) + `<path d="M200 120 Q150 70 170 40" class="an-vol"/>` + AT(120, 50, 'un…') },
        { texte: 'Descends en accélérant, les hanches d’abord : « deux ! »', svg: `<path d="M170 40 Q150 140 240 150" class="an-vol2"/>` + BAL(240, 146) + AT(290, 120, 'deux !') },
        { texte: 'Finis en équilibre, face à la cible.', svg: `<path d="M240 150 Q280 80 250 40" class="an-vol"/>` + OUI(320, 60) },
      ] } },
    { titre: 'Les coups d’approche', niveau: 'Intermédiaire', idee: 'Près du vert, fais rouler la balle le plus possible : c’est plus facile à doser que de la faire voler.',
      points: ['Le coup roulé-levé (chip) : la balle vole un peu, puis roule. Prends un fer 8 ou 9.', 'Le coup lobé (pitch) : seulement s’il faut passer par-dessus un obstacle. Prends un cocheur.', 'Le poids sur le pied avant, les mains devant la balle.', 'Un mouvement de pendule, sans casser les poignets.'],
      exercice: 'Près du vert de pratique, choisis une cible et fais rouler 10 balles avec un fer 8, puis 10 avec un cocheur. Compte combien finissent à moins d’un bâton du trou.',
      anim: { fond: AN_VERT(), etapes: [
        { texte: 'Le chip : un petit vol, puis la balle roule jusqu’au trou.', svg: BAL(40, 200) + VOL(40, 200, 70, 150, 110, 170) + `<path d="M110 170 L284 100" class="an-vol2"/>` + AT(210, 215, 'Fer 8 : vole peu, roule beaucoup') },
        { texte: 'Le pitch : un vol haut, la balle s’arrête vite. À garder pour passer un obstacle.', svg: VOL(40, 200, 160, -20, 260, 110) + AT(160, 40, 'Cocheur : vole haut') },
      ] } },
    { titre: 'Sortir du sable', niveau: 'Intermédiaire', idee: 'Dans une fosse près du vert, on ne frappe pas la balle : on frappe le sable derrière elle.',
      points: ['Enfonce un peu tes pieds dans le sable pour être stable.', 'Ouvre la face du cocheur de sable.', 'Vise le sable 3 à 5 cm derrière la balle.', 'Continue ton élan jusqu’au bout : le sable pousse la balle dehors.'],
      exercice: 'Dans la fosse de pratique, trace une ligne dans le sable et essaie de toucher le sable juste sur la ligne, sans balle. Puis mets une balle 4 cm devant la ligne.',
      anim: { fond: AN_HERBE + '<ellipse cx="170" cy="150" rx="150" ry="60" class="an-sable"/>', etapes: [
        { texte: 'La balle est dans le sable. Vise 4 cm derrière elle.', svg: BAL(180, 150) + `<line x1="160" y1="135" x2="160" y2="165" class="an-mesure"/>` + AT(160, 200, '4 cm derrière') },
        { texte: 'Le bâton entre dans le sable ; le sable soulève la balle et la sort de la fosse.', svg: VOL(180, 150, 260, 20, 340, 80) + `<path d="M150 160 q30 -20 60 0" class="an-impact"/>` + OUI(340, 50) },
      ] } },
    { titre: 'Les roulés : la vitesse d’abord', niveau: 'Tous', idee: 'Sur les longs roulés, la vitesse compte plus que la direction : vise à finir près du trou, pas dedans.',
      points: ['Les yeux au-dessus de la balle, les épaules qui bougent comme un pendule.', 'La longueur de l’élan arrière décide de la distance ; frappe toujours à la même vitesse.', 'Sur un long roulé, imagine un cercle d’un mètre autour du trou : finis dedans.', 'Sur un court roulé, vise l’arrière du trou avec fermeté.'],
      exercice: 'Place des balles à 3, 6 et 9 mètres. Roule-les toutes en essayant de les arrêter dans un cercle d’un mètre autour du trou. Recommence jusqu’à 8 sur 9.',
      anim: { fond: AN_VERT('<circle cx="290" cy="96" r="34" class="an-zone"/>'), etapes: [
        { texte: 'Un long roulé : imagine un cercle d’un mètre autour du trou.', svg: BAL(60, 180) + AT(290, 160, 'Le cercle d’un mètre') },
        { texte: 'Finir dans le cercle, c’est presque sûr de faire 2 roulés. Pas de 3 roulés.', svg: `<path d="M60 180 Q170 120 280 104" class="an-vol2"/>` + BAL(280, 104) + OUI(340, 60) },
      ] } },
    // Leçon reprise d'une animation faite avec ChatGPT (dépôt du 4 décembre 2026, « Un putt de 40 pieds »)
    { titre: 'Le roulé de 40 pieds', niveau: 'Intermédiaire', idee: 'À 40 pieds (environ 12 mètres), on ne vise pas le trou : on vise une petite zone autour, pour se laisser un deuxième roulé facile.',
      points: ['Repère la pente d’abord, puis choisis une zone d’un mètre autour du trou.', 'Le dosage décide : même direction, une vitesse de trop et la balle traverse la zone.', 'Pense à la ligne et à la vitesse ensemble : la bonne ligne dépend de la vitesse choisie.', 'Le but : un deuxième roulé court, jamais un trois roulés.'],
      exercice: 'Au vert de pratique, place 5 balles à environ 12 mètres du trou. Roule-les en visant la zone d’un mètre autour du trou. Recommence jusqu’à 4 sur 5 dans la zone.',
      anim: { seul: true, fond: AN_VERT('<circle cx="290" cy="96" r="34" class="an-zone"/>'), etapes: [
        { texte: 'À 40 pieds, ne vise pas le trou : choisis une petite zone autour de lui, et repère la pente.', svg: ROULE('M60 168 C 130 124, 215 100, 276 106') + AT(222, 70, 'Zone cible') + AT(120, 200, '40 pieds', 'petit') },
        { texte: 'Même direction, deux vitesses : la bonne finit dans la zone ; trop ferme, la balle la traverse et te laisse un long retour.', svg: ROULE('M60 168 C 130 124, 215 100, 344 80', 2.6, 'an-vol') + ROULE('M60 168 C 130 124, 215 100, 276 106') + AT(346, 62, 'Trop ferme') + AT(190, 200, 'Bon dosage') },
        { texte: 'Choisis ta ligne en pensant à la vitesse : le premier roulé finit près du trou, et le deuxième est facile.', svg: ROULE('M60 168 C 130 124, 215 100, 276 106') + `<line x1="276" y1="106" x2="288" y2="98" class="an-mesure"/>` + AT(190, 200, 'Un court deuxième roulé') + OUI(340, 150) },
      ] } },
    { titre: 'Lire le vert', niveau: 'Intermédiaire', idee: 'Regarde la pente avant de rouler : la balle tourne vers le bas, surtout quand elle ralentit près du trou.',
      points: ['Regarde la pente de derrière ta balle, puis de derrière le trou.', 'L’eau s’écoule vers le bas : regarde où elle irait.', 'La balle tourne surtout à la fin, quand elle ralentit.', 'Choisis un point de visée à côté du trou, et roule droit vers ce point.'],
      exercice: 'Sur un vert en pente, roule une balle d’un côté du trou, puis de l’autre. Observe où elle tourne le plus.',
      anim: { fond: AN_VERT(), etapes: [
        { texte: 'Le vert penche de gauche à droite.', svg: AT(200, 40, 'La pente →', 'gros') + BAL(80, 160) },
        { texte: 'Vise à gauche du trou : la pente ramène la balle vers lui.', svg: `<line x1="80" y1="160" x2="250" y2="70" class="an-mesure-fine"/>` + AT(250, 60, 'Visée') },
        { texte: 'La balle tourne surtout à la fin, quand elle ralentit.', svg: `<path d="M80 160 Q220 70 290 96" class="an-vol2"/>` + OUI(330, 130) },
      ] } },
    // Leçon reprise d'une animation faite avec ChatGPT (dépôt du 4 décembre 2026, « Le grain change ton dosage »)
    { titre: 'Le grain du vert', niveau: 'Intermédiaire', idee: 'Quand les brins sont couchés, la balle roule plus loin dans leur sens et moins loin à contre-grain : le grain change ton dosage.',
      points: ['Avec le grain, la balle roule plus loin ; à contre-grain, elle freine plus vite.', 'Regarde la même zone des deux côtés : claire et luisante, tu regardes dans le sens du grain ; plus foncée, à contre-grain.', 'Sur un vert de pâturin annuel (Poa annua), les brins poussent plutôt debout : le grain compte peu. Lis d’abord la pente et la vitesse.', 'Au printemps, les têtes de graines du pâturin peuvent rendre le roulement moins régulier.'],
      exercice: 'Avant la ronde, sur une zone presque plane du vert de pratique, roule deux balles en sens opposés avec le même élan. L’écart entre les deux arrêts, c’est ton repère de dosage pour la journée.',
      sources: [['USGA Green Section, « Grain on the Brain » (en anglais)', 'https://archive.lib.msu.edu/tic/usgamisc/ftg/grain-2018-12-21.pdf']],
      anim: { seul: true, fond: AN_HERBE, etapes: [
        { texte: 'Même vitesse de départ, terrain plat : avec le grain, la balle roule plus loin ; à contre-grain, elle s’arrête plus tôt.', svg: AT(90, 28, 'Avec le grain') + BRINS(68) + ROULE('M40 88 H364', 3) + AT(90, 128, 'À contre-grain') + BRINS(168) + ROULE('M364 190 H196', 2, 'an-vol') },
        { texte: 'Regarde la même zone des deux côtés : claire et luisante, c’est le sens du grain ; plus foncée, c’est à contre-grain.', svg: `<rect x="30" y="24" width="340" height="70" rx="10" class="an-grain-clair"/><rect x="30" y="112" width="340" height="70" rx="10" class="an-grain-fonce"/>` + AT(200, 64, 'Clair et luisant : dans le sens du grain') + AT(200, 152, 'Plus foncé : à contre-grain', 'clair') + AT(200, 212, 'Compare toujours la même zone', 'petit') },
        { texte: 'Sur le vert de pratique, roule deux balles en sens opposés avec le même élan : l’écart te donne ton repère de dosage.', svg: AT(90, 28, 'Avec le grain') + ROULE('M40 70 H340', 3) + `<line x1="340" y1="52" x2="340" y2="88" class="an-mesure-fine"/>` + AT(90, 128, 'À contre-grain') + ROULE('M364 160 H190', 2, 'an-vol') + `<line x1="190" y1="142" x2="190" y2="178" class="an-mesure-fine"/>` + AT(265, 212, 'L’écart : ton repère', 'gros') },
        { texte: 'Sur le pâturin annuel (Poa annua), les brins sont plutôt debout : lis d’abord la pente et la vitesse.', svg: AT(90, 28, 'Brins couchés') + BRINS(74) + AT(110, 128, 'Pâturin : brins debout') + BRINS(178, true) + AT(200, 212, 'La pente d’abord', 'gros') },
      ] } },
    { titre: 'Jouer intelligemment', niveau: 'Tous', idee: 'Les meilleurs scores viennent de moins d’erreurs, pas de plus de coups brillants.',
      points: ['Vise le centre du vert, pas le drapeau, surtout s’il est près d’un obstacle.', 'Après un mauvais coup, ressors la balle en jeu au plus simple : on évite le double boguey.', 'Choisis le bâton qui t’amène à une distance que tu aimes pour le coup suivant.', 'Sur une normale 5, trois bons coups valent mieux que deux coups risqués.'],
      exercice: 'Pendant ta prochaine partie, note pour chaque trou si tu as visé le drapeau ou le centre du vert. Compare tes scores.',
      anim: { fond: AN_TROU('<ellipse cx="320" cy="90" rx="34" ry="14" class="an-eau"/>'), etapes: [
        { texte: 'Le drapeau est près de l’eau. Viser le drapeau, c’est risquer l’eau.', svg: VOL(37, 200, 200, 20, 322, 86) + NON(322, 60) },
        { texte: 'Vise le centre du vert : même un coup un peu raté reste au sec.', svg: VOL(37, 200, 200, 10, 360, 52, 'an-vol2') + OUI(360, 100) },
      ] } },
    { titre: 'La routine et la tête', niveau: 'Tous', idee: 'Une même routine avant chaque coup calme les nerfs et rend le jeu régulier.',
      points: ['Derrière la balle : choisis ta cible et le coup que tu veux.', 'Un ou deux élans d’essai, en sentant le rythme.', 'Place-toi, un regard vers la cible, et frappe sans attendre.', 'Après un mauvais coup, 10 secondes de frustration, puis on passe au suivant.'],
      exercice: 'Pendant 9 trous, fais exactement la même routine avant chaque coup, même les roulés. Note comment tu te sens à la fin.',
      anim: { fond: AN_COTE(), etapes: [
        { texte: '1. Derrière la balle, choisis ta cible.', svg: GOLFEUR(100, 150) + FLECHE(110, 120, 360, 120) },
        { texte: '2. Un élan d’essai, en sentant le rythme.', svg: GOLFEUR(200, 150) + `<path d="M200 120 Q150 70 170 40" class="an-vol"/>` },
        { texte: '3. Place-toi, regarde la cible une fois, et frappe.', svg: BAL(240, 146) + AT(200, 60, 'Même routine, chaque coup', 'gros') },
      ] } },
  ];
  function vAcademie() {
    $('#barTitle').textContent = 'Académie';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Bienvenue à l’Académie.</b> ${ACADEMIE.length} leçons courtes, chacune avec un exercice à faire au terrain de pratique. Une question sur ton jeu ? Écris-la-moi.</p>
        <form class="regles-q" id="acadQ"><label class="sr-only" for="acadQIn">Ta question à ${esc(MARQUE.personnage)}</label>
          <input id="acadQIn" type="text" autocomplete="off" placeholder="Ex. : je tranche mes coups de départ" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${['Je tranche mes coups de départ', 'Je fais trop de 3 roulés', 'Je frappe le sol avant la balle'].map(q => `<button class="chip alt" type="button" data-apprq="${esc('Académie : ' + q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <div class="regles-liste">${ACADEMIE.map((x, i) => `<section class="card regle lecon"><span class="regle-n">Leçon ${i + 1} · ${esc(x.niveau)}</span><h3>${esc(x.titre)}</h3><p><b>${esc(x.idee)}</b></p>
        <ul class="lecon-points">${x.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="lecon-ex"><b>Exercice.</b> ${esc(x.exercice)}</p>
        ${x.sources ? `<p class="note">Source : ${x.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}</p>` : ''}
        <button class="btn small regle-anim" type="button" data-acad-anim="${i}"><span aria-hidden="true">▶</span> Regarder l’animation</button>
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
        : ['Tes normales 4 te coûtent le plus : le coup de départ en jeu, puis viser le centre du vert.', LECON('L’élan complet')]);
    }
    const doubles = a.types[4] / (a.trous || 1);
    if (doubles >= 0.2) out.push([`${Math.round(doubles * 100)} % de tes trous finissent en double boguey ou pire. Éviter ces gros scores, c’est la façon la plus rapide de baisser ton handicap.`, LECON('Jouer intelligemment')]);
    const r = moy(a.roules); if (r != null && a.roules.length >= 9 && r > 1.9) out.push([`Tu fais ${r.toFixed(1).replace('.', ',')} roulés par trou en moyenne. Travaille la vitesse des longs roulés pour éviter les 3 roulés.`, LECON('Les roulés : la vitesse d’abord')]);
    const al = moy(a.aller), re = moy(a.retour);
    if (a.aller.length >= 9 && a.retour.length >= 9 && Math.abs(al - re) >= 0.3) out.push([re > al ? 'Ton retour est moins bon que ton aller : la fatigue ou la concentration. Une routine stable aide à rester régulier jusqu’au bout.' : 'Ton aller est moins bon que ton retour : tu commences à froid. Quelques coups de pratique et des roulés avant de partir, ça aide.', LECON('La routine et la tête')]);
    if (!out.length) out.push(['Ton jeu est régulier d’une normale à l’autre. Continue avec une leçon de petit jeu : c’est là qu’on gagne le plus de coups.', LECON('Les coups d’approche')]);
    return out;
  }
  function vLabo() {
    $('#barTitle').textContent = 'Laboratoire';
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
        ${conseils(a).map(([t, l]) => `<div class="labo-conseil"><p>${esc(t)}</p><button class="linkbtn" type="button" data-acad-lecon="${l}">Leçon : ${esc(ACADEMIE[l].titre)}</button></div>`).join('')}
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
    const ea = e.target.closest('[data-etiq-anim]'); if (ea) { const x = ETIQUETTE[+ea.dataset.etiqAnim]; animApprendre(x.anim, x.titre); return; }
    const aa = e.target.closest('[data-acad-anim]'); if (aa) { const x = ACADEMIE[+aa.dataset.acadAnim]; animApprendre(x.anim, x.titre); return; }
    const le = e.target.closest('[data-acad-lecon]'); if (le) { const i = +le.dataset.acadLecon; go('academie'); setTimeout(() => { const c = document.querySelectorAll('.lecon')[i]; if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('lecon-vue'); } }, 60); return; }
    if (e.target.closest('[data-labo-samuel]')) openCaddie(resumeLabo());
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'laboNom') { S.laboNom = e.target.value; render(); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'acadQ') { e.preventDefault(); const i = $('#acadQIn'), v = i.value.trim(); if (v) openCaddie('Académie : ' + v); i.value = ''; } });

  // ---------- Apprendre : l'onglet du téléphone et de l'iPad, qui mène aux quatre écrans ----------
  const APPRENDRE = [
    { vue: 'regles', icone: 'regles', titre: 'Règles', texte: 'Les 20 règles les plus utilisées, avec une animation chacune.' },
    { vue: 'etiquette', icone: 'etiquette', titre: 'Étiquette', texte: 'La bienséance au golf, pour que la partie soit agréable pour tous.' },
    { vue: 'academie', icone: 'academie', titre: 'Académie', texte: 'Des leçons courtes, un exercice chacune, et tes questions à ' + MARQUE.personnage + '.' },
    { vue: 'labo', icone: 'labo', titre: 'Laboratoire', texte: 'L’analyse de tes parties, et ce qui vaut la peine d’être travaillé.' },
  ];
  function vApprendre() {
    $('#barTitle').textContent = 'Apprendre';
    return `<div class="apprendre-liste">${APPRENDRE.map(x => `<button type="button" class="card apprendre-carte" data-apprendre="${x.vue}"><span class="apprendre-ico">${icone(x.icone)}</span><span><b>${esc(x.titre)}</b><small>${esc(x.texte)}</small></span></button>`).join('')}</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-apprendre]'); if (b) go(b.dataset.apprendre); });
