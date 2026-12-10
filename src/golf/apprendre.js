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
  const ETIQUETTE = [
    { titre: 'Silence pendant l’élan', texte: 'Quand quelqu’un s’apprête à frapper, on se tait, on ne bouge plus et on se place hors de sa vue : ni derrière lui, ni dans sa ligne.',
    },
    { titre: 'Crier « Fore ! »', texte: 'Si ta balle part vers d’autres golfeurs, crie « Fore ! » tout de suite, fort. Si tu l’entends, protège ta tête et baisse-toi : ne regarde pas en l’air.',
    },
    { titre: 'Garder le rythme', texte: 'Sois prêt quand c’est ton tour : choisis ton bâton en marchant, et note les scores au départ suivant, pas sur le vert. Si ton groupe ralentit celui de derrière, laisse-le passer.',
    },
    { titre: 'Attendre avant de frapper', texte: 'Ne frappe jamais tant que le groupe devant n’est pas hors de portée, même s’il te semble loin. Une balle de golf peut blesser gravement.',
    },
    { titre: 'Remettre les mottes', texte: 'Le morceau de gazon arraché par ton coup, tu le remets en place et tu appuies dessus. Si le club fournit du sable avec des graines, remplis le trou.',
    },
    { titre: 'Ratisser les fosses', texte: 'En sortant d’une fosse de sable, efface tes pas et la marque de ton coup avec le râteau, et laisse le râteau là où le club le demande.',
    },
    { titre: 'Réparer les marques sur le vert', texte: 'Ta balle laisse souvent un petit creux en arrivant sur le vert. Répare-le avec un relève-marque : on pousse les bords vers le centre, sans soulever, puis on tape avec le bâton.',
    },
    { titre: 'La ligne de roulé', texte: 'Sur le vert, ne marche pas entre la balle d’un autre joueur et le trou : tes pas laissent des traces. Contourne-la, et ne te place pas dans sa ligne quand il roule.',
    },
    { titre: 'Autour du vert', texte: 'Laisse ton sac ou ta voiturette du côté du prochain départ, jamais sur le vert. Le dernier à entrer sa balle replace le drapeau, et on quitte le vert tout de suite.',
    },
    { titre: 'La voiturette', texte: 'Suis les consignes du club : sentiers seulement, ou la règle du 90 degrés (on reste sur le sentier et on entre dans l’allée à angle droit, à la hauteur de sa balle). Jamais près des verts ni des départs.',
    },
    { titre: 'L’honneur', texte: 'Au départ, celui qui a eu le meilleur score au trou précédent joue en premier. Au premier trou, on s’entend entre nous. Entre amis, « prêt, on joue » est aussi correct pour aller plus vite.',
    },
    { titre: 'Tenue et téléphone', texte: 'Respecte le code vestimentaire du club (souvent : chandail à col, pas de jeans). Mets ton téléphone en silencieux, et garde les appels pour entre deux trous, loin des autres.',
    },
  ];
  function vEtiquette() {
    $('#barTitle').textContent = 'Étiquette';
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>L’étiquette, c’est la façon de jouer qui rend la partie agréable pour tout le monde.</b> Ça ne coûte pas de coups, mais ça compte autant que les règles. Voici les ${ETIQUETTE.length} points à connaître.</p>
        <div class="chips regles-chips"><button class="chip alt" type="button" data-apprq="${esc('Étiquette : qu’est-ce qui se fait au golf quand on joue avec des inconnus ?')}">Jouer avec des inconnus</button><button class="chip alt" type="button" data-apprq="${esc('Étiquette : comment demander à un groupe lent de nous laisser passer ?')}">Un groupe lent devant</button></div>
      </div></div>
      <div class="regles-liste">${ETIQUETTE.map((x, i) => `<section class="card regle"><span class="regle-n">Étiquette ${i + 1}</span><h3>${esc(x.titre)}</h3><p>${esc(x.texte)}</p>
        ${x.anim ? `<button class="btn small regle-anim" type="button" data-etiq-anim="${i}"><span aria-hidden="true">▶</span> Regarder l’animation</button>` : ''}
        <div class="regle-liens"><button class="linkbtn" type="button" data-apprq="${esc('Étiquette : ' + x.titre.toLowerCase())}">Demander à ${esc(MARQUE.personnage)}</button></div></section>`).join('')}</div>`;
  }

  // ---------- Académie ----------
  const ACADEMIE = [
    { titre: 'Les coups d’approche', niveau: 'Intermédiaire', idee: 'Près du vert, fais rouler la balle le plus possible : c’est plus facile à doser que de la faire voler.',
      points: ['Le coup roulé-levé (chip) : la balle vole un peu, puis roule. Prends un fer 8 ou 9.', 'Le coup lobé (pitch) : seulement s’il faut passer par-dessus un obstacle. Prends un cocheur.', 'Le poids sur le pied avant, les mains devant la balle.', 'Un mouvement de pendule, sans casser les poignets.'],
      exercice: 'Près du vert de pratique, choisis une cible et fais rouler 10 balles avec un fer 8, puis 10 avec un cocheur. Compte combien finissent à moins d’un bâton du trou.',
      anim: { seul: true, fond: AN_COTE(AS_VERT), etapes: [
        { texte: 'Près du vert : le poids sur le pied avant, les mains devant la balle, et un petit élan de pendule.', svg: AS_GESTE([['approche', 0], ['approche-fin', 2.2]], 8) + AS_TIR('M72 212 Q132 128 190 190 L312 187', 2.2, 2.6, true) + AS_MOT(240, 50, 'Elle vole un peu,') + AS_MOT(240, 72, 'puis elle roule') },
        { texte: 'Les poignets restent fermes, le bâton finit bas vers la cible : la balle roule jusqu’au trou.', svg: AS_GESTE([['approche', 0], ['approche-fin', 1], ['pouce', 4]], 8) + AS_TIR('M72 212 Q132 128 190 190 L316 187', 1, 2.6, true) + AS_MOT(240, 60, 'Le bâton finit bas') },
        { texte: 'Le coup lobé, seulement s’il faut passer par-dessus un obstacle : prends un cocheur, la balle monte et s’arrête vite.', svg: `<ellipse cx="150" cy="208" rx="46" ry="10" class="an-sable"/>` + AS_GESTE([['approche', 0], ['approche-fin', 1.4], ['pouce', 4.4]], 8) + AS_TIR('M72 212 Q200 -10 292 188 L302 187', 1.4, 2.2) + AS_MOT(225, 40, 'Par-dessus la fosse') },
      ] },
    },
    { titre: 'Sortir du sable', niveau: 'Intermédiaire', idee: 'Dans une fosse près du vert, on ne frappe pas la balle : on frappe le sable derrière elle.',
      points: ['Enfonce un peu tes pieds dans le sable pour être stable.', 'Ouvre la face du cocheur de sable.', 'Vise le sable 3 à 5 cm derrière la balle.', 'Continue ton élan jusqu’au bout : le sable pousse la balle dehors.'],
      exercice: 'Dans la fosse de pratique, trace une ligne dans le sable et essaie de toucher le sable juste sur la ligne, sans balle. Puis mets une balle 4 cm devant la ligne.',
      anim: { seul: true, fond: AN_COTE(AS_VERT + `<ellipse cx="80" cy="211" rx="92" ry="17" class="an-sable"/>`), etapes: [
        { texte: 'Enfonce un peu tes pieds dans le sable pour être stable, et ouvre la face du cocheur de sable.', svg: AS_GESTE([['sable', 0]], 8) + AS_MOT(250, 50, 'Pieds enfoncés,') + AS_MOT(250, 72, 'face ouverte') },
        { texte: 'Vise le sable 3 à 5 cm derrière la balle, et continue ton élan jusqu’au bout : le sable pousse la balle dehors.', svg: AS_GESTE([['sable', 0], ['sable-fin', 2.4]], 8) + `<g><set attributeName="opacity" to="0" begin="2.4s"/><path d="M62 222 V200 M58 205 L62 199 L66 205" fill="none" stroke="#D9662F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 62 211)"/></g>` + AS_TIR('M106 173 Q200 20 300 188 L312 187', 2.4, 1.9) + AS_MOT(250, 50, 'On frappe le sable,') + AS_MOT(250, 72, 'pas la balle') },
        { texte: 'Le sable sort, la balle aussi : elle se pose sur le vert, près du drapeau.', svg: AS_GESTE([['sable', 0], ['sable-fin', .8], ['pouce', 3]], 8) + AS_TIR('M106 173 Q200 20 300 188 L312 187', .8, 1.9) + AS_MOT(250, 60, 'Sortie !', '#2D562B', 2.7, 22) },
      ] },
    },
    { titre: 'Les roulés : la vitesse d’abord', niveau: 'Tous', idee: 'Sur les longs roulés, la vitesse compte plus que la direction : vise à finir près du trou, pas dedans.',
      points: ['Les yeux au-dessus de la balle, les épaules qui bougent comme un pendule.', 'La longueur de l’élan arrière décide de la distance ; frappe toujours à la même vitesse.', 'Sur un long roulé, imagine un cercle d’un mètre autour du trou : finis dedans.', 'Sur un court roulé, vise l’arrière du trou avec fermeté.'],
      exercice: 'Place des balles à 3, 6 et 9 mètres. Roule-les toutes en essayant de les arrêter dans un cercle d’un mètre autour du trou. Recommence jusqu’à 8 sur 9.',
    },
    // Leçon reprise d'une animation faite avec ChatGPT (dépôt du 4 décembre 2026, « Un putt de 40 pieds »)
    { cle: 'acad-roule-40-pieds', titre: 'Le roulé de 40 pieds', niveau: 'Intermédiaire', idee: 'À 40 pieds (environ 12 mètres), on ne vise pas le trou : on vise une petite zone autour, pour se laisser un deuxième roulé facile.',
      points: ['Repère la pente d’abord, puis choisis une zone d’un mètre autour du trou.', 'Le dosage décide : même direction, une vitesse de trop et la balle traverse la zone.', 'Pense à la ligne et à la vitesse ensemble : la bonne ligne dépend de la vitesse choisie.', 'Le but : un deuxième roulé court, jamais un trois roulés.'],
      exercice: 'Au vert de pratique, place 5 balles à environ 12 mètres du trou. Roule-les en visant la zone d’un mètre autour du trou. Recommence jusqu’à 4 sur 5 dans la zone.',
      anim: { seul: true, fond: AN_VERT(AN_ZONE(290, 96, 34, 20)), etapes: [
        { texte: 'À 40 pieds, ne vise pas le trou : choisis une petite zone autour de lui, et repère la pente.', svg: AN_EAU([[180, 66], [240, 62], [160, 108], [215, 122], [200, 170], [260, 160]]) + '<path d="M80 172 C 140 128, 220 102, 276 104" class="an-vol2"/>' + AS_GESTE([['lire', 0]], 13, 116, 181) + AS_MOT(225, 54, 'Zone cible') + AS_MOT(225, 212, '40 pieds (12 m)') },
        { texte: 'Même direction, deux vitesses : la bonne finit dans la zone ; trop ferme, la balle la traverse et te laisse un long retour.', svg: AS_GESTE([['adresse', 0], ['elan', .5], ['fin', .9], ['adresse', 3.4], ['elan', 4], ['fin', 4.4]], 28, 150, 173) + AS_TIR('M80 172 C 140 128, 220 100, 344 80', .9, 2, true, 'an-vol-rouge') + AS_TIR('M80 172 C 140 128, 220 102, 276 104', 4.4, 2.4, true) + AS_MOT(340, 62, 'Trop ferme', '#B3261E', 2.2) + AS_MOT(250, 212, 'Bon dosage', '#2D562B', 5.6) },
        { texte: 'Choisis ta ligne en pensant à la vitesse : le premier roulé finit près du trou, et le deuxième est facile.', svg: AS_GESTE([['adresse', 0], ['elan', 1], ['fin', 1.55], ['content', 4.6]], 28, 150, 173) + AS_TIR('M80 172 C 140 128, 220 102, 276 104', 1.55, 2.6, true) + AS_MOT(225, 212, 'Un court deuxième roulé', '#2D562B', 4.2) },
      ] } },
    { titre: 'Lire le vert', niveau: 'Intermédiaire', idee: 'Regarde la pente avant de rouler : la balle tourne vers le bas, surtout quand elle ralentit près du trou.',
      points: ['Regarde la pente de derrière ta balle, puis de derrière le trou.', 'L’eau s’écoule vers le bas : regarde où elle irait.', 'La balle tourne surtout à la fin, quand elle ralentit.', 'Choisis un point de visée à côté du trou, et roule droit vers ce point.'],
      exercice: 'Sur un vert en pente, roule une balle d’un côté du trou, puis de l’autre. Observe où elle tourne le plus.',
    },
    // Leçon reprise d'une animation faite avec ChatGPT (dépôt du 4 décembre 2026, « Le grain change ton dosage »)
    { cle: 'acad-grain-du-vert', titre: 'Le grain du vert', niveau: 'Intermédiaire', idee: 'Quand les brins sont couchés, la balle roule plus loin dans leur sens et moins loin à contre-grain : le grain change ton dosage.',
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
      anim: { seul: true, fond: AN_VERT(`<ellipse cx="338" cy="62" rx="36" ry="15" class="an-sable"/>`), etapes: [
        { texte: 'Avant de frapper, regarde où est le danger : ici, le drapeau est tout près d’une fosse.', svg: AS_GESTE([['reflechit', 0]], 20, 165) + ACERC(322, 72, 46) + AS_MOT(322, 138, 'Danger', '#B3261E') },
        { texte: 'Vise le centre du vert, pas le drapeau : même un coup un peu raté reste sur le vert.', svg: ACERC(215, 130, 34) + AS_GESTE([['posture-fer', 0], ['haut-elan', 1], ['impact', 1.8], ['fin-elan', 1.95]], 20, 165) + AS_TIR('M77 212 Q150 -10 215 130', 1.95, 1.6) + AS_MOT(240, 192, 'Le centre du vert') },
      ] },
    },
    { titre: 'La routine et la tête', niveau: 'Tous', idee: 'Une même routine avant chaque coup calme les nerfs et rend le jeu régulier.',
      points: ['Derrière la balle : choisis ta cible et le coup que tu veux.', 'Un ou deux élans d’essai, en sentant le rythme.', 'Place-toi, un regard vers la cible, et frappe sans attendre.', 'Après un mauvais coup, 10 secondes de frustration, puis on passe au suivant.'],
      exercice: 'Pendant 9 trous, fais exactement la même routine avant chaque coup, même les roulés. Note comment tu te sens à la fin.',
      anim: { seul: true, fond: AN_COTE(AN_DRAPEAU(352, 152, 52, 18)), etapes: [
        { texte: 'Derrière la balle : choisis ta cible et le coup que tu veux.', svg: '<path d="M84 211 L350 153" class="an-vol2"/>' + AS_GESTE([['vise', 0]], 8) + AS_MOT(250, 60, 'Choisis ta cible') },
        { texte: 'Une grande respiration, puis un ou deux élans d’essai en sentant le rythme.', svg: AS_PETITE(72, 212, 3) + AS_GESTE([['respire', 0], ['haut-elan', 2.4], ['fin-elan', 3.1]], 8) + AS_MOT(250, 60, 'Respire') + AS_MOT(250, 84, 'et un élan d’essai', '#22402a', 2.4) },
        { texte: 'Place-toi, un regard vers la cible, et frappe sans attendre.', svg: AS_GESTE([['posture-fer', 0], ['haut-elan', 1], ['impact', 1.8], ['fin-elan', 1.95]], 8) + AS_TIR('M72 212 Q220 -60 350 152', 1.95, 1.6) + AS_MOT(250, 200, 'Frappe sans attendre') },
        { texte: 'Après un mauvais coup : 10 secondes de frustration, puis on passe au suivant.', svg: AS_GESTE([['decu', 0], ['respire', 2.6]], 8) + AS_MOT(250, 80, '10 secondes,', '#B4481C', 0, 22) + AS_MOT(250, 108, 'puis au suivant', '#2D562B', 2.6, 22) },
      ] },
    },
  ];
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
        <p><b>Bienvenue à l’Académie.</b> ${vues.length} leçons courtes, chacune avec un exercice à faire au terrain de pratique. Une question sur ton jeu ? Écris-la-moi.</p>
        <form class="regles-q" id="acadQ"><label class="sr-only" for="acadQIn">Ta question à ${esc(MARQUE.personnage)}</label>
          <input id="acadQIn" type="text" autocomplete="off" placeholder="Ex. : je tranche mes coups de départ" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${['Je tranche mes coups de départ', 'Je fais trop de 3 roulés', 'Je frappe le sol avant la balle'].map(q => `<button class="chip alt" type="button" data-apprq="${esc('Académie : ' + q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <div class="regles-liste">${vues.map(([x, i], n) => `<section class="card regle lecon" data-lecon="${i}"><span class="regle-n">Leçon ${n + 1} · ${esc(x.niveau)}</span><h3>${esc(x.titre)}</h3><p><b>${esc(x.idee)}</b></p>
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
    if (!out.length) out.push(['Ton jeu est régulier d’une normale à l’autre. Continue avec une leçon de petit jeu : c’est là qu’on gagne le plus de coups.', LECON('Les coups d’approche')]);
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
    const ea = e.target.closest('[data-etiq-anim]'); if (ea) { const x = ETIQUETTE[+ea.dataset.etiqAnim]; animApprendre(x.anim, x.titre); return; }
    const aa = e.target.closest('[data-acad-anim]'); if (aa) { const x = ACADEMIE[+aa.dataset.acadAnim]; animApprendre(x.anim, x.titre); return; }
    const le = e.target.closest('[data-acad-lecon]'); if (le) { const i = +le.dataset.acadLecon; go('academie'); setTimeout(() => { const c = document.querySelector(`.lecon[data-lecon="${i}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('lecon-vue'); } }, 60); return; }
    if (e.target.closest('[data-labo-samuel]')) openCaddie(resumeLabo());
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'laboNom') { S.laboNom = e.target.value; render(); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'acadQ') { e.preventDefault(); const i = $('#acadQIn'), v = i.value.trim(); if (v) openCaddie('Académie : ' + v); i.value = ''; } });

  // ---------- Apprendre : l'onglet du téléphone et de l'iPad, qui mène aux quatre écrans ----------
  // Apprendre (Francois, 8 décembre 2026) : Académie, Règles et Histoire du golf, dans cet ordre. Le Laboratoire est une section à lui (9 décembre 2026).
  // L'Étiquette reste dans le code, mais n'est pas affichée ici.
  const APPRENDRE = [
    { vue: 'academie', icone: 'academie', titre: 'Académie', texte: 'Des leçons courtes, un exercice chacune, et tes questions à ' + MARQUE.personnage + '.' },
    { vue: 'regles', icone: 'regles', titre: 'Règles', texte: 'Les 20 règles les plus utilisées, avec une animation chacune.' },
    { vue: 'histoire', icone: 'histoire', titre: 'Histoire du golf', texte: 'Des links d’Écosse au système de handicap mondial : les grandes dates, et la place du Canada.' },
  ];
  function vApprendre() {
    $('#barTitle').textContent = 'Apprendre';
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, puis une carte par écran, la tuile porte l'icône
    return mrTete('Apprendre', 'Pour mieux connaître le golf.', '')
      + `<div class="mr-grille-app">${APPRENDRE.map(x => `<button type="button" class="mr-carte" data-apprendre="${x.vue}"><span class="mr-date mr-tuile-ico">${icone(x.icone)}</span><span class="mr-corps"><b>${esc(x.titre)}</b><span class="mr-h">${esc(x.texte)}</span></span></button>`).join('')}</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-apprendre]'); if (b) go(b.dataset.apprendre); });
  // L'histoire du golf : les grandes dates, une carte blanche chacune sur fond beige (comme les listes de joueurs)
  const HISTOIRE_GOLF = [
    ['XVe siècle', 'Les links d’Écosse', 'On joue sur les links, ces terres sablonneuses au bord de la mer, avec des bâtons de bois et des balles de bois.'],
    ['1457', 'Le golf interdit', 'Le roi Jacques II d’Écosse interdit le golf : il détourne les hommes du tir à l’arc, utile pour la défense du royaume.'],
    ['1744', 'Les premières règles écrites', 'À Édimbourg, les Gentlemen Golfers of Leith écrivent 13 règles pour leur concours. Ce sont les plus anciennes règles connues.'],
    ['1754', 'St Andrews', 'Fondation de la Society of St Andrews Golfers, qui deviendra le Royal and Ancient Golf Club. Le R&A écrit encore aujourd’hui les règles du golf (avec l’USGA).'],
    ['1764', 'Le parcours de 18 trous', 'St Andrews passe de 22 à 18 trous. Le 18 trous devient peu à peu la norme partout.'],
    ['1848', 'La balle en gutta-percha', 'Une balle en gomme d’arbre remplace la « featherie », du cuir bourré de plumes. Moins chère et plus solide, elle ouvre le golf à beaucoup plus de joueurs.'],
    ['1860', 'Le premier Omnium britannique', 'À Prestwick, en Écosse, le premier British Open est gagné par Willie Park père. C’est le plus vieux des tournois majeurs.'],
    ['1873', 'Le golf arrive au Canada', 'Fondation du Royal Montreal Golf Club, le plus vieux club de golf d’Amérique du Nord.'],
    ['1895', 'Golf Canada', 'Naissance de l’Association royale canadienne de golf, aujourd’hui Golf Canada. Elle gère le handicap et les règles au pays.'],
    ['Vers 1900', 'La balle à noyau de caoutchouc', 'La balle Haskell, avec un noyau de fils de caoutchouc, va plus loin. Les balles d’aujourd’hui en descendent.'],
    ['1904', 'Un Canadien champion olympique', 'Aux Jeux de Saint-Louis, George Lyon, de Toronto, gagne la médaille d’or. La même année a lieu le premier Omnium canadien.'],
    ['1934', 'Le Masters', 'Premier Masters à Augusta, en Géorgie, sur le parcours dessiné avec Bobby Jones.'],
    ['2016', 'Retour aux Jeux olympiques', 'À Rio, le golf revient aux Jeux, 112 ans après Saint-Louis.'],
    ['2020', 'Le système de handicap mondial', 'Un seul système pour toute la planète : votre index se calcule de la même façon partout. C’est lui que Le Fanion utilise.'],
  ];
  function vHistoire() {
    $('#barTitle').textContent = 'Histoire du golf';
    return mrTete('Histoire du golf', 'Les grandes dates, des links d’Écosse jusqu’à aujourd’hui.', '')
      + `<div class="list histoire">${HISTOIRE_GOLF.map(([an, titre, texte]) => `<div class="item"><span class="histoire-an">${esc(an)}</span><div><b>${esc(titre)}</b><span>${esc(texte)}</span></div></div>`).join('')}</div>`;
  }
