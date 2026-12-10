  // =====================================================================
  // Animations dont Samuel est le personnage, en grand dans le décor (demande de Francois, 10 décembre 2026).
  // Cachées tant que Francois ne les a pas acceptées dans la console : voir aApprouver et leconVue (apprendre.js).
  // Aperçu : ?apercu=regle-balle-eraflee et ?apercu=regle-quel-fer
  // =====================================================================
  const AS_SOL = 214;   // où se posent les pieds
  const AS_PERSO = (pose, x, debut = 0, fin = null, h = 176) => `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${fin ? `<set attributeName="opacity" to="0" begin="${fin}s"/>` : ''}<ellipse cx="${x + h / 3}" cy="${AS_SOL - 3}" rx="36" ry="6" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><image href="personnages/samuel-${pose}.webp" x="${x}" y="${AS_SOL - h * .97}" width="${h * 2 / 3}" height="${h}"/></g>`;
  // L'autre joueur : le golfeur au polo orange de l'image de groupe, seul
  const AS_AUTRE = (x, h = 170) => `<ellipse cx="${x + h * .21}" cy="${AS_SOL - 3}" rx="34" ry="6" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><svg x="${x}" y="${AS_SOL - h * .97}" width="${h * 225 / 580}" height="${h}" viewBox="625 20 225 580"><clipPath id="as-autre"><path d="M673 20H850V600H625V520L662 335Z"/></clipPath><g clip-path="url(#as-autre)"><image href="personnages/samuel-quatuor.webp" width="900" height="600"/></g></svg>`;
  const AS_FOND = AN_COTE(`<path d="M0 150 C60 118 120 140 180 128 S310 112 400 138 V152 H0Z" fill="#8bb46c" opacity=".8"/>${[[18, 134, 15], [44, 140, 12], [372, 130, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`).join('')}<ellipse cx="205" cy="160" rx="52" ry="6" fill="#9ccb72"/>${AN_DRAPEAU(205, 159, 34, 15)}`);
  const AS_MOT = (x, y, t, coul = '#22402a', debut = 0, taille = 17) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="var(--body)" font-size="${taille}" font-weight="800" fill="${coul}" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke" opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${t}</text>`;
  // La balle vue de près, dans une loupe ; etat : 'eraflee' ou 'fendue'
  const AS_BALLE = (etat, r = 34, debut = 0) => `<circle r="${r}" fill="url(#an-balle-g)" stroke="#8d9488" stroke-width="1.5"/>${[[-.5, -.35], [0, -.55], [.5, -.35], [-.65, .1], [-.2, -.1], [.25, -.1], [.65, .1], [-.4, .45], [.05, .35], [.45, .5]].map(([x, y]) => `<circle cx="${x * r}" cy="${y * r}" r="${r * .09}" fill="#d3d6ca"/>`).join('')}<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${etat === 'fendue'
    ? `<path d="M${-r * .25} ${-r * .95} L${r * .08} ${-r * .4} L${-r * .16} ${-r * .05} L${r * .16} ${r * .4} L0 ${r * .97}" fill="none" stroke="#1b211d" stroke-width="${r * .13}" stroke-linejoin="round"/>`
    : etat === 'eraflee' ? `<g stroke="#8b8f86" stroke-width="${r * .07}" stroke-linecap="round"><path d="M${-r * .15} ${-r * .3}L${r * .5} ${-r * .55}M${-r * .05} ${-r * .12}L${r * .6} ${-r * .33}M${r * .1} ${r * .02}L${r * .55} ${-r * .12}"/></g>` : ''}</g>`;
  const AS_LOUPE = (x, y, r, svg, coul = '#fff') => `<circle cx="${x + 2}" cy="${y + 4}" r="${r}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#9ccb72" stroke="${coul}" stroke-width="5"/><g transform="translate(${x} ${y})">${svg}</g>`;
  const AS_OK = (x, y, debut = 0) => `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}<circle cx="${x}" cy="${y}" r="13" fill="#2D562B" stroke="#fff" stroke-width="2"/><path d="M${x - 6} ${y}l4 5 8-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const AS_BULLE = (x, y, l, t, pointe) => `<path d="M${pointe} ${y + 30}l8 20 14-20z" fill="#fff" stroke="#22402a" stroke-width="2"/><rect x="${x}" y="${y}" width="${l}" height="34" rx="14" fill="#fff" stroke="#22402a" stroke-width="2"/><path d="M${pointe + 2} ${y + 33}h18" stroke="#fff" stroke-width="5"/><text x="${x + l / 2}" y="${y + 23}" text-anchor="middle" font-family="var(--body)" font-size="16" font-weight="700" fill="#22402a">${t}</text>`;
  const AS_X = (x, y, t, debut) => `<g opacity="0" stroke="#c8372d" stroke-width="6" stroke-linecap="round"><set attributeName="opacity" to="1" begin="${debut}s"/><path d="M${x - t} ${y - t * .6}L${x + t} ${y + t * .6}M${x + t} ${y - t * .6}L${x - t} ${y + t * .6}"/></g>`;

  const ANIM_BALLE = { seul: true, fond: AS_FOND, etapes: [
    { texte: 'Ta balle est toute éraflée, au milieu du trou. Peux-tu en mettre une neuve ?',
      svg: AS_PERSO('decu', 26) + AS_LOUPE(285, 120, 62, AS_BALLE('eraflee', 38, .9)) + AS_MOT(285, 44, 'Je la change ?', '#B4481C', 1.6) },
    { texte: 'Éraflure ou peinture abîmée : tu la gardes. Coupée ou fendue pendant ce trou : là, tu peux la changer.',
      svg: AS_PERSO('explique', 8) + AS_LOUPE(200, 112, 46, AS_BALLE('eraflee', 28), '#2D562B') + AS_MOT(200, 50, 'On garde', '#2D562B') + `<g opacity="0"><set attributeName="opacity" to="1" begin="2.8s"/>${AS_LOUPE(324, 112, 46, AS_BALLE('fendue', 28), '#D9662F') + AS_MOT(324, 50, 'On change', '#B4481C')}</g>` },
    { texte: 'Un doute ? Marque ta balle, lève-la sans la nettoyer, puis regarde bien.',
      svg: AS_PERSO('marque', 26, 0, 2.6) + AS_PERSO('reflechit', 26, 2.6) + AS_LOUPE(285, 122, 62, `<ellipse cx="20" cy="38" rx="17" ry="6" class="an-jeton"/><g transform="translate(0 12)"><animateTransform attributeName="transform" type="translate" begin="2.2s" dur="1.1s" fill="freeze" values="0 12;0 -14"/>${AS_BALLE('eraflee', 30)}</g>`) + AS_MOT(285, 46, 'Marque, puis lève') },
    { texte: 'Elle est juste éraflée ? Remets-la exactement au même endroit, puis joue.',
      svg: AS_PERSO('pouce', 26) + AS_LOUPE(285, 122, 62, `<ellipse cx="20" cy="38" rx="17" ry="6" class="an-jeton"><set attributeName="opacity" to="0" begin="2.2s"/></ellipse><g transform="translate(0 -14)"><animateTransform attributeName="transform" type="translate" begin="0.6s" dur="1s" fill="freeze" values="0 -14;0 12"/>${AS_BALLE('eraflee', 30)}</g>`) + AS_OK(336, 78, 2.2) + AS_MOT(285, 46, 'À la même place') },
    { texte: 'Retiens ça : éraflée, tu la gardes. Coupée ou fendue, tu la changes.',
      svg: AS_PERSO('pouce', 8) + AS_LOUPE(200, 112, 46, AS_BALLE('eraflee', 28), '#2D562B') + AS_MOT(200, 50, 'On garde', '#2D562B') + AS_LOUPE(324, 112, 46, AS_BALLE('fendue', 28), '#D9662F') + AS_MOT(324, 50, 'On change', '#B4481C') },
  ] };

  const ANIM_QUEL_FER = { seul: true, fond: AS_FOND, etapes: [
    { texte: 'Une normale 3. Ton adversaire vient de frapper un beau coup. Toi, tu hésites sur ton bâton.',
      svg: AS_PERSO('reflechit', 24) + AS_AUTRE(292) + AS_MOT(200, 34, 'Quel bâton prendre ?') },
    { texte: 'Tu lui demandes : « T’as pris quel fer ? » C’est demander un conseil, et c’est défendu.',
      svg: AS_PERSO('explique', 24) + AS_AUTRE(292) + AS_BULLE(116, 18, 166, 'T’as pris quel fer ?', 128) + AS_X(199, 35, 44, 2.4) },
    { texte: 'C’est 2 coups de pénalité, ou le trou perdu en partie par trous. S’il te répond, il est pénalisé lui aussi.',
      svg: AS_PERSO('decu', 24) + AS_AUTRE(292) + AS_MOT(82, 26, '+ 2 coups', '#B3261E', .6, 19) + AS_MOT(330, 26, '+ 2 coups', '#B3261E', 3.4, 19) + AS_MOT(330, 42, 's’il répond', '#B3261E', 3.4, 13) },
    { texte: 'Par contre, tu peux regarder le bâton qu’il a pris, sans toucher à son sac ni à ses bâtons.',
      svg: AS_PERSO('reflechit', 24) + AS_AUTRE(292) + `<path d="M112 72 Q210 92 296 168" class="an-mesure-fine" opacity="0"><set attributeName="opacity" to="1" begin="1s"/></path><circle cx="300" cy="196" r="20" fill="none" stroke="#D9662F" stroke-width="3" opacity="0"><set attributeName="opacity" to="1" begin="1.4s"/></circle>` + AS_MOT(200, 34, 'Regarde, sans toucher') + AS_OK(316, 28, 2) },
    { texte: 'Retiens ça : regarder, oui. Demander, non.',
      svg: AS_PERSO('pouce', 24) + AS_MOT(262, 84, 'Regarder', '#2D562B', 0, 23) + AS_OK(344, 77) + AS_MOT(262, 132, 'Demander', '#B3261E', .9, 23) + `<g opacity="0"><set attributeName="opacity" to="1" begin="0.9s"/><circle cx="344" cy="125" r="13" fill="#B3261E" stroke="#fff" stroke-width="2"/><path d="M339 120l10 10M349 120l-10 10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>` },
  ] };

  // Deux règles de plus dans la liste, visibles seulement une fois leur animation acceptée dans la console
  REGLES_CANADA.push(
    { n: '4.2', cle: 'regle-balle-eraflee', aApprouver: true, titre: 'Balle éraflée : tu la changes ?', anim: ANIM_BALLE, texte: 'Pendant un trou, tu peux changer ta balle seulement si on voit clairement qu’elle est coupée ou fissurée et que c’est arrivé pendant ce trou. Une éraflure ne suffit pas. Changer quand même, puis jouer : 1 coup de pénalité. Entre deux trous, tu changes librement.' },
    { n: '10.2', cle: 'regle-quel-fer', aApprouver: true, titre: 'T’as pris quel fer ?', anim: ANIM_QUEL_FER, texte: 'Pendant la ronde, tu ne demandes pas de conseil à un adversaire, comme le bâton qu’il a pris, et tu n’en donnes pas : pénalité générale. Tu peux regarder, sans toucher à son équipement. À ton cadet, ou à ton partenaire en équipe, tu peux demander.' },
  );
  REGLES_CANADA.forEach((r, i) => { if (r.anim) ANIMS_REGLES[i] = { titre: r.titre, vue: '0 0 400 230', ...r.anim }; });
