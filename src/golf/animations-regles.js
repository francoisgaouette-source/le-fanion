  // =====================================================================
  // Les 26 animations de « À produire » (demande de Francois, 10 décembre 2026) : Samuel dans l'image, étape par étape.
  // Cachées tant que Francois ne les a pas acceptées dans la console (aApprouver, leconVue). Aperçu : ?apercu=<cle>
  // vue: 'histoire' : la carte va dans L'univers du golf plutôt que dans Règles. sec : le mot au-dessus du titre, sans numéro de règle.
  // =====================================================================
  {
    const ROUGE = '#B3261E', VERT = '#2D562B', FONCE = '#22402a';
    const D = (d, svg) => d ? APPARAIT(d, svg) : svg;
    const P = s => AS_GESTE(s.split('>').map((p, i) => [p, i * 2.2]), 8, 176);
    // Une étape : le texte, la ou les poses de Samuel ('marche>cherche'), le décor derrière lui, puis devant lui
    const E = (texte, pose, derriere = '', devant = '') => ({ texte, svg: derriere + P(pose) + devant });
    const M = (t, coul = FONCE, d = 0, x = 265, y = 32, taille = 18) => AS_MOT(x, y, t, coul, d, taille);
    const balle = r => `<ellipse cx="2" cy="${r * .9}" rx="${r}" ry="${r * .35}" fill="#0c2416" opacity=".3"/><circle r="${r}" fill="url(#an-balle-g)" stroke="${FONCE}" stroke-width="1"/>`;
    const B = (x, y, r = 6.5) => `<g transform="translate(${x} ${y})">${balle(r)}</g>`;
    // Une balle qui bouge d'un point à l'autre : début, durée, points
    const BM = (d, dur, ...pts) => `<g transform="translate(${pts[0].join(' ')})"><animateTransform attributeName="transform" type="translate" begin="${d}s" dur="${dur}s" fill="freeze" values="${pts.map(p => p.join(' ')).join(';')}"/>${balle(6.5)}</g>`;
    const J = (x, y, t, d = 0) => D(d, `<circle cx="${x}" cy="${y}" r="20" fill="${ROUGE}" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-family="var(--mono, monospace)" font-size="17" font-weight="800" fill="#fff">${t}</text>`);
    const OK = AS_OK;
    const N = (x, y, d = 0) => D(d, `<circle cx="${x}" cy="${y}" r="13" fill="${ROUGE}" stroke="#fff" stroke-width="2"/><path d="M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
    const Z = (x, y, rx, ry, d = 0, coul = '#fff') => D(d, `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${coul}" fill-opacity=".28" stroke="${coul}" stroke-width="2.5" stroke-dasharray="6 5"/>`);
    const L = (x1, y1, x2, y2, d = 0, coul = '#fff') => D(d, `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${coul}" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round" fill="none"/>`);
    const F = (x1, y1, x2, y2, d = 0, coul = '#D9662F') => { const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return D(d, `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${coul}" stroke-width="3.5" stroke-linecap="round"/><path d="M-11 -7L0 0L-11 7" fill="none" stroke="${coul}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x2} ${y2}) rotate(${a.toFixed(1)})"/>`); };
    // Un petit panneau blanc avec une ou plusieurs lignes
    const C = (x, y, w, lignes, d = 0, coul = FONCE, taille = 15) => { const h = 14 + lignes.length * (taille + 5); return D(d, `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="9" fill="#fff" stroke="${coul}" stroke-width="2"/>${lignes.map((t, i) => `<text x="${x}" y="${y + 7 + (i + 1) * (taille + 5) - 5}" text-anchor="middle" font-family="var(--body)" font-size="${taille}" font-weight="700" fill="${coul}">${t}</text>`).join('')}`); };
    const FOSSE = `<ellipse cx="205" cy="203" rx="188" ry="25" fill="#5f8f45"/><ellipse cx="205" cy="203" rx="181" ry="21" fill="#e9d9a8"/><ellipse cx="205" cy="198" rx="160" ry="13" fill="#f3e7c2"/>`;
    const piquet = (x, y, coul, h = 26) => `<rect x="${x - 2.5}" y="${y - h}" width="5" height="${h}" rx="2" fill="${coul}" stroke="${FONCE}" stroke-width=".7"/>`;
    const ETANG = coul => `<ellipse cx="275" cy="188" rx="84" ry="18" fill="#5aa7cf" stroke="${coul}" stroke-width="4"/><path d="M225 185q12 -5 24 0t24 0M275 194q12 -5 24 0t24 0" stroke="#d6eefa" stroke-width="2" fill="none"/>${piquet(196, 184, coul)}${piquet(352, 182, coul)}`;
    const arbre = (x, y, r) => `<rect x="${x - 4}" y="${y}" width="8" height="${r * 1.5}" fill="#6b4a2f"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`;
    const BOIS = arbre(300, 128, 25) + arbre(336, 118, 30) + arbre(374, 130, 26);
    const BLANC = `<path d="M292 228L318 152" stroke="#fff" stroke-width="4"/>${piquet(296, 216, '#fff', 34)}${piquet(305, 190, '#fff', 28)}${piquet(314, 165, '#fff', 22)}`;
    const BUISSON = `<ellipse cx="300" cy="196" rx="52" ry="8" fill="#0c2416" opacity=".25"/><circle cx="276" cy="178" r="20" fill="url(#an-arbre-g)"/><circle cx="324" cy="178" r="20" fill="url(#an-arbre-g)"/><circle cx="300" cy="170" r="26" fill="url(#an-arbre-g)"/>`;
    const CONE = (x, y) => `<path d="M${x - 11} ${y}L${x} ${y - 32}L${x + 11} ${y}z" fill="#e8772e" stroke="#a84f16"/><path d="M${x - 6} ${y - 14}h12" stroke="#fff" stroke-width="5"/>`;
    const BOUTEILLE = (x, y) => `<rect x="${x - 6}" y="${y - 24}" width="12" height="24" rx="3" fill="#9fd3e6" stroke="#4b8aa3"/><rect x="${x - 3}" y="${y - 32}" width="6" height="9" fill="#4b8aa3"/>`;
    const BRANCHE = (x, y) => `<path d="M${x} ${y}l46 -8M${x + 18} ${y - 3}l8 -13M${x + 30} ${y - 5}l10 8" stroke="#6b4a2f" stroke-width="4" stroke-linecap="round"/>`;
    const FEUILLE = (x, y) => `<path d="M${x} ${y}q8 -12 18 -4q-6 10 -18 4z" fill="#c98b2b" stroke="#8a5a14"/>`;
    const CAILLOU = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#9a9a92" stroke="#6c6c66"/>`;
    const BATON = (x1, y1, x2, y2, d = 0) => D(d, `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#3b3f3c" stroke-width="4" stroke-linecap="round"/>`);
    const GENOU = (d = 0) => D(d, `<path d="M60 164H170" stroke="${ROUGE}" stroke-width="2.5" stroke-dasharray="5 4"/>`) + AS_MOT(190, 160, 'genou', ROUGE, d, 14);
    const FLAQUE = `<ellipse cx="270" cy="192" rx="56" ry="14" fill="#79bbdb" stroke="#4f97bb" stroke-width="2"/>`;
    const MARQUES = `<circle cx="215" cy="186" r="7" fill="#fff" stroke="${FONCE}" stroke-width="2"/><circle cx="350" cy="186" r="7" fill="#fff" stroke="${FONCE}" stroke-width="2"/>`;
    const DEPART = (d = 0, coul = '#fff') => D(d, `<path d="M215 186H350L368 222H197Z" fill="${coul}" fill-opacity=".3" stroke="${coul}" stroke-width="2.5" stroke-dasharray="6 5"/>`) + MARQUES;
    const TE = (x, y) => `<path d="M${x - 5} ${y + 5}h10M${x} ${y + 5}v11" stroke="#d9a441" stroke-width="3"/>` + B(x, y);
    const CHRONO = (x, y, t, coul = VERT, d = 0) => D(d, `<circle cx="${x}" cy="${y}" r="33" fill="#fff" stroke="${coul}" stroke-width="5"/><path d="M${x} ${y - 33}v-9" stroke="${coul}" stroke-width="7"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-family="var(--mono, monospace)" font-size="20" font-weight="800" fill="${coul}">${t}</text>`);
    const FRISE = (pts, actif) => `<path d="M145 92H388" stroke="${FONCE}" stroke-width="4" stroke-linecap="round"/>${pts.map((t, i) => { const x = pts.length > 1 ? 168 + i * 196 / (pts.length - 1) : 266; const a = actif === -1 || i === actif; return `<circle cx="${x}" cy="92" r="${a ? 11 : 7}" fill="${a ? '#D9662F' : '#fff'}" stroke="${FONCE}" stroke-width="3"/>` + AS_MOT(x, 122, t, a ? '#B4481C' : FONCE, 0, a ? 19 : 15); }).join('')}`;
    const COMPTE = (t, coul, d = 0) => D(d, `<circle cx="285" cy="112" r="44" fill="#fff" stroke="${coul}" stroke-width="6"/><text x="285" y="126" text-anchor="middle" font-family="var(--mono, monospace)" font-size="40" font-weight="800" fill="${coul}">${t}</text>`);
    const GROS = (t, d = 0, x = 265, y = 100, coul = '#B4481C') => AS_MOT(x, y, t, coul, d, 44);
    const VERTGROS = `<ellipse cx="300" cy="196" rx="112" ry="26" fill="url(#an-vert-g)" stroke="#5f8f45" stroke-width="4"/>`;

    const R = (n, cle, titre, texte, etapes, plus = {}) => REGLES_CANADA.push({ n, cle, aApprouver: true, titre, texte, anim: { seul: true, fond: AS_FOND, etapes }, ...plus });

    R('17', 'regle-zone-jaune', 'Zone à pénalité jaune', 'Tu peux jouer ta balle comme elle est, sans pénalité. Sinon, 1 coup de pénalité : tu rejoues de ton coup précédent, ou tu laisses tomber une balle derrière la zone, sur la ligne qui part du drapeau.', [
      E('Ta balle est dans une zone à pénalité jaune, comme un étang. Tu as trois choix.', 'reflechit', ETANG('#f2c52b') + B(300, 186), M('Piquets jaunes')),
      E('Choix 1 : tu joues la balle comme elle est. Aucune pénalité.', 'posture-fer', ETANG('#f2c52b') + B(228, 190), M('Comme elle est', VERT) + OK(228, 160, 1)),
      E('Choix 2 : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.', 'explique', ETANG('#f2c52b') + F(270, 208, 150, 212, .8) + B(145, 212), M('Coup précédent') + J(350, 80, '+1', 1.4)),
      E('Choix 3 : 1 coup de pénalité. Recule derrière l’eau, sur la ligne du drapeau à l’endroit où ta balle est entrée.', 'laisse-tomber', ETANG('#f2c52b') + AN_DRAPEAU(350, 160, 46, 20) + L(350, 160, 150, 212, .6) + BM(1.2, .8, [170, 168], [170, 207]), M('Sur la ligne') + J(230, 90, '+1', 1.6)),
      E('Retiens : jaune, comme elle est, ou 1 coup pour rejouer derrière.', 'pouce', ETANG('#f2c52b'), M('Jaune : 3 choix', '#8a6a00')),
    ]);
    R('17', 'regle-zone-rouge', 'Zone à pénalité rouge', 'Mêmes choix que pour le jaune, plus un dégagement de côté : à deux longueurs de bâton de l’endroit où la balle a franchi la bordure, pas plus près du trou, avec 1 coup de pénalité.', [
      E('Piquets rouges : tu as les trois choix de la zone jaune, plus un quatrième.', 'explique', ETANG('#c8372d') + B(290, 186), M('Piquets rouges', ROUGE)),
      E('Trouve d’abord l’endroit où ta balle a franchi le bord de la zone.', 'cherche', ETANG('#c8372d') + BM(.6, 1.6, [160, 120], [195, 130], [260, 188]) + N(212, 176, 1.8), M('Où est-elle entrée ?')),
      E('De là, mesure deux longueurs de bâton de côté, sans t’approcher du trou.', 'mesure', ETANG('#c8372d') + Z(170, 206, 48, 13, .8) + N(212, 182), M('2 longueurs de bâton')),
      E('Laisse tomber une balle dans cette zone, à la hauteur du genou : 1 coup de pénalité.', 'laisse-tomber', ETANG('#c8372d') + Z(170, 206, 48, 13) + BM(.8, .8, [170, 166], [170, 204]), M('1 coup') + J(330, 90, '+1', 1.6)),
      E('Retiens : rouge, tu peux aussi sortir de côté, pour 1 coup.', 'pouce', ETANG('#c8372d') + B(170, 206), M('Rouge : de côté aussi', ROUGE)),
    ]);
    R('', 'univers-masters-1934', 'Le Masters (1934)', 'En 1934, Augusta National accueille son premier tournoi d’invitation, gagné par Horton Smith. Il deviendra le Masters.', [
      E('1930. Bobby Jones gagne les quatre grands tournois la même année, puis prend sa retraite. À 28 ans.', 'explique', '', GROS('1930', .4) + C(265, 130, 150, ['Bobby Jones'], 1.2)),
      E('Il rêve d’un parcours bien à lui. Avec Clifford Roberts, il achète une ancienne pépinière à Augusta, en Géorgie.', 'marche', arbre(300, 125, 24) + arbre(345, 118, 28), M('Une ancienne pépinière')),
      E('Avec l’architecte Alister MacKenzie, il dessine Augusta National. Chaque trou porte le nom d’une plante.', 'reflechit', AS_VERT + [230, 250, 275].map(x => `<circle cx="${x}" cy="160" r="9" fill="#e36a92"/><circle cx="${x + 10}" cy="166" r="8" fill="#f2a3bd"/>`).join(''), M('Augusta National')),
      E('Mars 1934 : le premier tournoi. Il s’appelle alors l’Invitation d’Augusta National.', 'explique', AS_VERT, GROS('1934', .4, 265, 72) + C(265, 88, 210, ['Invitation d’Augusta'], 1.2)),
      E('Horton Smith l’emporte par un seul coup, devant Craig Wood.', 'content', AS_VERT + BM(.8, 1.8, [220, 194], [318, 186]), C(265, 34, 190, ['1. Horton Smith', '2. Craig Wood'], .8)),
      E('Le nom « Masters » devient officiel en 1939. Le fameux veston vert du gagnant, lui, arrive en 1949.', 'explique', '', FRISE(['1934', '1939', '1949'], -1) + M('Masters, puis veston vert', FONCE, 0, 265, 50, 17)),
      E('Retiens : 1934, Augusta, Bobby Jones. Tout est parti de là.', 'pouce', AS_VERT, GROS('1934', 0, 265, 90)),
    ], { sec: 'L’univers du golf', vue: 'histoire' });
    R('12.2', 'regle-fosse-sable', 'Dans une fosse de sable', 'Avant ton coup, ne touche pas le sable avec ton bâton juste devant ou derrière la balle, ni pendant un élan d’essai ou ton élan arrière : pénalité générale. Tu peux enlever les feuilles et les cailloux.', [
      E('Ta balle est dans la fosse. Avant ton coup, ton bâton ne doit pas toucher le sable.', 'sable', FOSSE, M('Dans la fosse')),
      E('Ni devant ni derrière la balle, ni pendant un élan d’essai, ni pendant ton élan arrière.', 'explique', FOSSE + B(265, 200) + Z(232, 202, 24, 8, .8, ROUGE) + Z(298, 202, 24, 8, .8, ROUGE), M('Sable interdit', ROUGE) + N(232, 172, 1.4) + N(298, 172, 1.4)),
      E('Tu peux enlever les feuilles et les cailloux. Tu peux aussi enfoncer tes pieds pour te placer.', 'reflechit', FOSSE + FEUILLE(220, 200) + CAILLOU(268, 202) + B(325, 200), M('Feuilles, cailloux, pieds', VERT) + OK(230, 165, .8) + OK(268, 165, 1.4) + OK(130, 200, 2)),
      E('Tu touches le sable quand même ? 2 coups de pénalité, ou le trou perdu en partie par trous.', 'decu', FOSSE + B(290, 200) + BATON(225, 100, 265, 200) + Z(265, 202, 22, 8, .8, ROUGE), M('Bâton sur le sable', ROUGE) + J(345, 110, '+2', 1.4)),
      E('Une fois le coup joué, c’est permis. Ratisse tes traces avant de partir.', 'sable>rateau', FOSSE, M('Après : ratisse', VERT)),
      E('Retiens : avant le coup, ton bâton reste au-dessus du sable.', 'pouce', FOSSE + B(290, 200) + BATON(225, 80, 265, 178) + F(265, 200, 265, 184, .6), M('Bâton au-dessus', VERT)),
    ]);
    R('16.3', 'regle-balle-enfoncee', 'Balle enfoncée', 'Ta balle est enfoncée dans sa propre marque, dans l’allée ou l’herbe longue ? Dégagement gratuit : à une longueur de bâton de l’endroit juste derrière elle, pas plus près du trou.', [
      E('Ta balle est enfoncée dans le trou qu’elle a fait en tombant. Tu dois la jouer ? Non.', 'cherche', '<ellipse cx="270" cy="196" rx="18" ry="8" fill="#4b3a22"/><path d="M262 194a8 8 0 0 1 16 0z" fill="#fff" stroke="#22402a"/>', M('Balle enfoncée')),
      E('Ça vaut dans l’allée et dans l’herbe longue. Pas dans le sable, ni dans une zone à pénalité.', 'explique', '', C(220, 60, 120, ['Allée', 'Herbe longue'], 0, VERT) + C(335, 60, 104, ['Sable', 'Eau'], 0, ROUGE) + OK(220, 136, .6) + N(335, 136, 1.2)),
      E('Pars de l’endroit juste derrière ta balle, et mesure une longueur de bâton, pas plus près du trou.', 'mesure', '<ellipse cx="300" cy="196" rx="16" ry="7" fill="#4b3a22"/>' + Z(240, 204, 48, 13, .8) + AN_DRAPEAU(370, 170, 50, 20), M('1 longueur de bâton')),
      E('Laisse tomber ta balle, nettoyée si tu veux, à la hauteur du genou. C’est gratuit.', 'laisse-tomber', '<ellipse cx="300" cy="196" rx="16" ry="7" fill="#4b3a22"/>' + Z(240, 204, 48, 13) + BM(.8, .8, [240, 166], [240, 202]), M('Gratuit', VERT) + OK(335, 90, 1.6)),
      E('Retiens : balle enfoncée, tu te dégages gratuitement.', 'pouce', B(240, 204), M('0 coup de pénalité', VERT)),
    ]);
    R('', 'univers-18-trous-1764', 'Le parcours de 18 trous (1764)', 'En 1764, St Andrews passe de 22 à 18 trous. Les 18 trous deviennent peu à peu la norme partout.', [
      E('Pourquoi 18 trous ? L’histoire commence à St Andrews, en Écosse.', 'reflechit', AS_VERT, GROS('18 ?', .4, 265, 90)),
      E('À l’époque, une ronde y compte 22 trous : 11 à l’aller, puis les mêmes 11 au retour.', 'explique', '', C(265, 60, 130, ['11 + 11 = 22'], .6, FONCE, 19) + F(190, 130, 345, 130, 1) + F(345, 150, 190, 150, 1.8)),
      E('1764 : on trouve les premiers trous trop courts. On en regroupe quatre pour en faire deux.', 'mesure', '', GROS('1764', 0, 265, 70) + C(265, 100, 140, ['4 trous → 2 trous'], 1, FONCE, 14)),
      E('Il reste 9 trous à l’aller, 9 au retour. Le compte est bon : 18.', 'content', AS_VERT, C(265, 50, 130, ['9 + 9 = 18'], .6, VERT, 19)),
      E('Les autres clubs suivent peu à peu. En 1858, St Andrews l’écrit dans ses règles : une ronde, c’est 18 trous.', 'explique', '', FRISE(['1764', '1858'], -1)),
      E('Retiens : 18 trous, une idée de St Andrews, en 1764.', 'pouce', AS_VERT, GROS('1764', 0, 265, 90)),
    ], { sec: 'L’univers du golf', vue: 'histoire' });
    R('14.3', 'regle-se-degager', 'Comment se dégager', 'Tu laisses tomber la balle de la hauteur du genou, dans la zone de dégagement. Elle doit s’arrêter dans cette zone ; sinon, tu la laisses tomber une deuxième fois, puis tu la places.', [
      E('Tu as droit à un dégagement ? Tu laisses tomber une balle dans une zone de dégagement.', 'reflechit', Z(270, 200, 72, 18, .6) + B(345, 190), M('Zone de dégagement')),
      E('La grandeur de la zone dépend de la règle : une ou deux longueurs de bâton. Mesure-la.', 'mesure', Z(270, 200, 72, 18), M('1 ou 2 bâtons')),
      E('Laisse tomber la balle toi-même, de la hauteur du genou, tout droit. Pas de lancer, pas d’effet.', 'laisse-tomber', Z(270, 200, 72, 18) + BM(.8, .8, [270, 164], [270, 200]), M('Hauteur du genou') + GENOU(.4)),
      E('Elle doit s’arrêter dans la zone. Si elle en sort, laisse-la tomber une deuxième fois.', 'laisse-tomber', Z(270, 200, 72, 18) + BM(.6, 2, [270, 164], [270, 200], [374, 206]), M('Elle sort : 2e fois', ROUGE) + N(374, 178, 2.6)),
      E('Encore dehors ? Place-la où elle a touché le sol la deuxième fois.', 'marque', Z(270, 200, 72, 18) + BM(.6, 1.4, [374, 206], [270, 200]), M('Place-la', VERT) + OK(270, 166, 2)),
      E('Retiens : genou, dans la zone, deux essais, puis tu la places.', 'pouce', Z(270, 200, 72, 18) + B(270, 200), M('Genou, zone, 2 essais', VERT)),
    ]);
    const HAUTES = BRINS(196) + BRINS(206) + BRINS(216);
    R('18.2', 'regle-balle-perdue', 'Balle perdue', 'Tu as 3 minutes pour la chercher. Introuvable : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.', [
      E('Ton coup file dans l’herbe longue. Tu avances, mais tu ne vois plus ta balle.', 'impact>fin-elan', '<g transform="translate(150 0)">' + HAUTES + '</g>' + BM(.8, 1.6, [70, 208], [220, 110], [330, 205]), M('Où est ma balle ?')),
      E('Dès que tu commences à chercher, tu as 3 minutes.', 'cherche', HAUTES, CHRONO(265, 100, '3:00')),
      E('Tu la trouves à temps, et elle est en jeu ? Joue-la. Aucune pénalité.', 'pouce', HAUTES + B(265, 206, 8), CHRONO(215, 90, '1:20') + OK(265, 176, .8) + M('Trouvée', VERT, 0, 310, 80)),
      E('Les 3 minutes sont passées ? Elle est perdue : 1 coup de pénalité.', 'decu', HAUTES, CHRONO(230, 100, '0:00', ROUGE) + J(310, 100, '+1', 1)),
      E('Retourne où tu as frappé. Au départ, sur un té : c’est ton 3e coup. Ailleurs, laisse tomber une balle.', 'te>laisse-tomber', F(370, 206, 180, 210, .4), C(265, 60, 150, ['Départ : sur un té'], .6) + C(265, 112, 180, ['Ailleurs : du genou'], 2.2)),
      E('Tu la trouves après les 3 minutes ? Trop tard. Si tu la joues, c’est une mauvaise balle : 2 coups de plus.', 'explique', HAUTES + B(265, 206, 8), CHRONO(215, 90, '3:10', ROUGE) + N(265, 176, .8) + J(300, 90, '+2', 1.4)),
      E('Retiens : 3 minutes. Sinon, 1 coup, et tu rejoues du même endroit.', 'pouce', '', CHRONO(265, 100, '3:00')),
    ]);
    R('18.2', 'regle-hors-limites', 'Hors limites', 'Au-delà des piquets ou de la ligne blancs, la balle est hors limites : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.', [
      E('Ta balle file de l’autre côté des piquets blancs. C’est le bord du parcours.', 'impact>fin-elan', BLANC + BM(.8, 1.6, [70, 208], [220, 110], [365, 196]), M('Piquets blancs')),
      E('Elle est hors limites seulement si toute la balle est de l’autre côté. Si elle touche la ligne, elle est en jeu.', 'explique', '', D(0, '<rect x="180" y="50" width="195" height="110" rx="12" fill="#8fc066"/><rect x="255" y="60" width="18" height="90" fill="#fff" stroke="#8d9488"/>') + B(262, 84, 15) + B(310, 128, 15) + OK(220, 84, .8) + N(350, 128, 1.6)),
      E('Hors limites : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.', 'decu', BLANC + B(365, 200) + F(350, 205, 150, 212, .8), M('+1, et tu retournes', ROUGE) + J(340, 90, '+1', 1.4)),
      E('Sur le départ, remets ta balle sur un té : c’est ton 3e coup. Ailleurs, laisse tomber une balle à cet endroit.', 'te>laisse-tomber', '', C(265, 60, 150, ['Départ : sur un té'], .4) + C(265, 112, 180, ['Ailleurs : du genou'], 2.2)),
      E('Retiens : toute la balle dehors, 1 coup, et tu rejoues du même endroit.', 'pouce', BLANC, M('+1, même endroit')),
    ]);
    R('13.1', 'regle-sur-le-vert', 'Sur le vert', 'Tu peux marquer, lever et nettoyer ta balle, et réparer presque tous les dommages : marques de balle, marques de souliers, vieux trous.', [
      E('Ta balle est sur le vert ? Tu as plus de permissions que partout ailleurs.', 'marche', AS_VERT + BM(.6, 1.8, [205, 192], [270, 190]), M('Sur le vert', VERT)),
      E('Marque l’endroit, puis lève et nettoie ta balle. Ensuite, remets-la exactement là.', 'marque', AS_VERT + '<ellipse cx="250" cy="194" rx="8" ry="3" class="an-jeton"/>' + BM(1, 2.6, [262, 190], [262, 150], [262, 150], [262, 190]), M('Marque, lève, nettoie')),
      E('Lever ta balle sans la marquer d’abord, c’est 1 coup de pénalité.', 'decu', AS_VERT + BM(.6, 1, [262, 190], [262, 145]), M('Pas marquée ?', ROUGE) + J(350, 90, '+1', 1.4)),
      E('Tu peux réparer les marques de balle, les marques de souliers et les vieux trous.', 'explique', AS_VERT, C(265, 44, 170, ['Marques de balle', 'Marques de souliers', 'Vieux trous'], .4, VERT) + OK(372, 80, 1.4)),
      E('Mais pas les trous d’aération, ni l’usure normale du vert.', 'reflechit', AS_VERT, C(265, 54, 170, ['Trous d’aération', 'Usure normale'], .4, ROUGE) + N(372, 80, 1.2)),
      E('Retiens : marque, lève, nettoie, remets. Et répare ce qui est abîmé.', 'pouce', AS_VERT + B(270, 190), M('Marque, nettoie, répare', VERT)),
    ]);
    R('9.4', 'regle-balle-bouge', 'Si tu fais bouger ta balle', 'Ta balle au repos bouge parce que tu l’as touchée ou heurtée : 1 coup de pénalité, et tu la replaces. Pas de pénalité si c’est arrivé en la cherchant ou sur le vert.', [
      E('Ton élan d’essai accroche ta balle, et elle bouge.', 'posture-fer', BATON(120, 130, 178, 206) + BM(.9, .9, [186, 208], [250, 206]), M('Oups, elle bouge')),
      E('C’est 1 coup de pénalité, même si tu ne l’as pas fait exprès.', 'decu', Z(186, 208, 12, 6) + L(198, 208, 240, 206) + B(250, 206), M('Pas exprès ?') + J(330, 100, '+1', .8)),
      E('Replace-la à son endroit. Si tu la joues d’ailleurs, c’est la pénalité générale.', 'marque', Z(186, 208, 14, 7) + BM(.8, 1.2, [250, 206], [186, 208]), M('Replace-la', VERT) + OK(186, 176, 2.1)),
      E('Pas de pénalité si elle bouge par accident pendant que tu la cherches, ou sur le vert. Replace-la quand même.', 'cherche', BRINS(214) + B(210, 208), M('0 coup', VERT) + C(275, 60, 150, ['En la cherchant', 'Sur le vert'], .6, VERT)),
      E('Si c’est le vent ou l’eau, ce n’est pas toi : joue-la où elle s’arrête.', 'explique', [160, 175, 190].map((y, i) => `<path d="M${140 + i * 8} ${y}q14 -8 28 0t28 0" stroke="#fff" stroke-width="3" fill="none"/>`).join('') + BM(.8, 1.4, [225, 200], [310, 202]), M('Le vent : pas toi', VERT) + AS_MOT(265, 56, 'sauf si tu l’avais replacée sur le vert', FONCE, 2, 12)),
      E('Retiens : tu la fais bouger, 1 coup, et tu la replaces.', 'pouce', B(186, 208) + Z(186, 208, 14, 7), M('1 coup, et replace')),
    ]);
    R('18.3', 'regle-balle-provisoire', 'Balle provisoire', 'Ta balle risque d’être perdue ou hors limites ? Annonce-le et joue une balle provisoire tout de suite. Si tu retrouves la première dans les 3 minutes, tu la joues et tu oublies la provisoire.', [
      E('Ton coup file vers les arbres. Ta balle est peut-être perdue, ou hors limites.', 'impact>fin-elan', BOIS + BM(.8, 1.6, [70, 208], [210, 100], [336, 150]), M('Perdue ?') + D(2.6, AS_MOT(336, 80, '?', '#B4481C', 0, 40))),
      E('Avant d’avancer, annonce « balle provisoire » et rejoue du même endroit.', 'explique', BOIS + TE(150, 203), AS_BULLE(118, 22, 160, 'Balle provisoire', 128)),
      E('Ensuite, va chercher ta première balle. Tu as 3 minutes.', 'marche>cherche', BOIS, CHRONO(215, 90, '3:00')),
      E('Tu la retrouves, et elle est en jeu ? Joue-la. La provisoire, tu la ramasses, sans pénalité.', 'content', BOIS + B(300, 200) + B(190, 208), M('Retrouvée', VERT) + OK(300, 180, .6) + N(190, 186, 1.4)),
      E('Perdue ou hors limites ? La provisoire devient ta balle, avec 1 coup de pénalité.', 'decu', BOIS + B(190, 208), CHRONO(215, 90, '0:00', ROUGE) + J(290, 60, '+1', 1.2)),
      E('Retiens : annonce-la d’abord. Sans annonce, elle devient ta balle tout de suite, avec la pénalité.', 'pouce', '', M('Annonce, puis joue')),
    ]);
    R('6.1', 'regle-coup-depart', 'Le coup de départ', 'Tu frappes de la zone de départ : entre les deux marques, jusqu’à deux longueurs de bâton derrière. Hors de cette zone : 2 coups en partie par coups, et tu rejoues de la bonne place.', [
      E('Ton premier coup se joue de la zone de départ. Elle est plus petite qu’on pense.', 'te', MARQUES, M('La zone de départ')),
      E('C’est un rectangle : entre les deux marques, et jusqu’à deux longueurs de bâton derrière.', 'mesure', DEPART(.4) + F(382, 190, 392, 220, 1.2), M('2 longueurs de bâton')),
      E('Seule ta balle doit être dedans. Tes pieds peuvent être dehors.', 'posture-fer', DEPART() + TE(230, 203), M('Balle dedans', VERT) + OK(230, 172, .8)),
      E('Balle en dehors, en partie par coups : 2 coups de pénalité, et tu rejoues de la bonne place.', 'decu', DEPART(0, '#c8372d') + TE(285, 168), M('Trop en avant', ROUGE) + J(340, 100, '+2', 1.2)),
      E('En partie par trous : aucune pénalité, mais ton adversaire peut te faire rejouer.', 'reflechit', DEPART() + AS_AUTRE(310, 165), M('Il décide')),
      E('Retiens : ta balle entre les marques, pas devant.', 'pouce', DEPART() + TE(282, 200), M('Entre les marques', VERT)),
    ]);
    R('15.2', 'regle-obstructions', 'Les obstructions qu’on peut déplacer', 'Râteau, bouteille, cône : tu les enlèves sans pénalité. Si ta balle bouge en le faisant, tu la replaces, sans pénalité.', [
      E('Un cône, une bouteille, un râteau : un objet fabriqué, facile à déplacer. Il te gêne ?', 'reflechit', CONE(250, 206) + BOUTEILLE(300, 206) + B(275, 206), M('Un objet te gêne ?')),
      E('Enlève-le, sans pénalité. Même un râteau dans la fosse.', 'rateau', FOSSE, M('Enlève-le', VERT) + OK(265, 70, .8)),
      E('Ta balle bouge en l’enlevant ? Replace-la. Aucune pénalité.', 'marque', Z(220, 208, 14, 7) + CONE(330, 200) + BM(.6, 2.4, [220, 208], [258, 208], [220, 208]), M('Replace-la', VERT)),
      E('Ta balle est sur l’objet ? Enlève-le, puis laisse tomber ta balle juste en dessous, à un bâton au plus.', 'laisse-tomber', Z(260, 204, 60, 14) + BOUTEILLE(350, 200) + BM(.8, .8, [260, 166], [260, 204]), M('À 1 longueur de bâton')),
      E('Attention : les piquets blancs ne bougent pas. Et n’enlève rien qui peut toucher une balle qui roule.', 'explique', BLANC, M('Pas touche !', ROUGE) + N(340, 100, .8)),
      E('Retiens : un objet qui traîne, tu l’enlèves gratuitement.', 'pouce', B(220, 208) + CONE(340, 206), M('Enlève et joue', VERT)),
    ]);
    R('19', 'regle-balle-injouable', 'Balle injouable', 'Partout sauf dans une zone à pénalité, c’est toi qui décides. 1 coup de pénalité : coup précédent, en arrière sur la ligne du drapeau, ou deux longueurs de bâton de côté. Dans une fosse de sable, tu restes dans la fosse, ou tu en sors vers l’arrière avec 2 coups.', [
      E('Balle coincée sous un buisson ? C’est toi qui décides si elle est injouable, sauf dans une zone à pénalité.', 'cherche', BUISSON + B(290, 200), M('Toi seul décides')),
      E('Choix 1 : 1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.', 'reflechit', BUISSON + F(250, 206, 150, 212, .6), M('Coup précédent') + J(350, 80, '+1', 1.2)),
      E('Choix 2 : 1 coup, et tu recules autant que tu veux, sur la ligne du drapeau à ta balle.', 'marche', AN_DRAPEAU(376, 160, 50, 18) + L(378, 162, 150, 214, .4) + BUISSON + B(290, 200), M('En arrière') + J(230, 90, '+1', 1.2)),
      E('Choix 3 : 1 coup, à deux longueurs de bâton de ta balle, pas plus près du trou.', 'mesure', BUISSON + B(290, 200) + Z(205, 206, 60, 14, .6), M('De côté') + J(350, 80, '+1', 1.2)),
      E('Dans une fosse ? Reste dans le sable pour 1 coup, ou sors en arrière pour 2 coups.', 'sable', FOSSE, M('Dans le sable') + J(230, 90, '+1', .6) + AS_MOT(230, 132, 'dedans', FONCE, .6, 14) + J(320, 90, '+2', 1.4) + AS_MOT(320, 132, 'dehors', FONCE, 1.4, 14)),
      E('Retiens : c’est toi qui décides, 1 coup, trois choix.', 'pouce', BUISSON, M('1 coup, 3 choix')),
    ]);
    R('16.1', 'regle-eau-fortuite', 'Eau fortuite, terrain en réparation, sentier', 'Flaque d’eau, terrain en réparation, sentier de voiturette ou trou d’animal : dégagement gratuit, à une longueur de bâton du point de dégagement complet, pas plus près du trou.', [
      E('Une flaque, un sentier, un terrain en réparation ou un trou d’animal te gêne ? Dégagement gratuit.', 'reflechit', FLAQUE + B(270, 190), M('C’est gratuit', VERT)),
      E('Ça compte aussi si tes pieds ou ton élan sont gênés, même si ta balle est au sec.', 'posture-fer', `<g transform="translate(-195 14)">${FLAQUE}</g>` + B(150, 210), M('Pieds ou élan gênés')),
      E('Trouve le point le plus proche où plus rien ne te gêne, pas plus près du trou.', 'mesure', FLAQUE + B(270, 190) + F(262, 196, 186, 208, .6) + AN_DRAPEAU(376, 165, 45, 18), M('Le point le plus proche')),
      E('À une longueur de bâton de ce point, laisse tomber ta balle, de la hauteur du genou.', 'laisse-tomber', FLAQUE + Z(176, 208, 44, 12) + BM(.8, .8, [176, 168], [176, 207]), M('1 longueur de bâton')),
      E('Pas de dégagement gratuit dans une zone à pénalité, ni pour un coup qui n’a pas de bon sens.', 'explique', ETANG('#c8372d'), M('Pas ici', ROUGE) + N(275, 120, .6)),
      E('Retiens : le point le plus proche, un bâton, du genou. C’est gratuit.', 'pouce', FLAQUE + B(176, 208), M('0 coup de pénalité', VERT)),
    ]);
    R('6.3', 'regle-mauvaise-balle', 'Jouer la mauvaise balle', 'Pénalité générale, et tu dois finir le trou avec ta balle. Les coups joués avec la mauvaise balle ne comptent pas. Mets une marque sur la tienne pour la reconnaître.', [
      E('Deux balles pareilles dans l’herbe longue. Laquelle est la tienne ?', 'cherche', BRINS(216) + B(230, 206, 9) + B(310, 206, 9), M('Laquelle ?')),
      E('Avant de partir, fais un point ou un trait sur ta balle. Tu la reconnaîtras tout de suite.', 'marque', '', AS_LOUPE(270, 120, 56, balle(36) + `<circle cx="-6" cy="0" r="5" fill="${ROUGE}"/><path d="M4 0h20" stroke="${ROUGE}" stroke-width="5"/>`) + M('Marque ta balle')),
      E('Tu joues la mauvaise ? 2 coups de pénalité, ou le trou perdu en partie par trous.', 'decu', BM(.4, 1.4, [80, 208], [220, 110], [380, 170]), M('Mauvaise balle', ROUGE) + J(265, 90, '+2', 1.6)),
      E('Les coups joués avec elle ne comptent pas. Reviens jouer ta vraie balle.', 'marche', F(370, 200, 250, 208, .6) + B(235, 208), M('Reviens à la tienne') + OK(235, 178, 1.4)),
      E('Corrige avant de commencer le trou suivant. Sinon, en partie par coups, tu es disqualifié.', 'explique', MARQUES, C(265, 60, 160, ['Trou suivant'], 0, ROUGE, 18) + N(265, 130, .8)),
      E('Retiens : marque ta balle, et vérifie avant de frapper.', 'pouce', B(230, 206, 9), M('Marque et vérifie', VERT)),
    ]);
    R('', 'changements-2019', 'La grande refonte de 2019', 'En 2019, les Règles de golf ont été simplifiées : 3 minutes de recherche, dégagement à hauteur du genou, drapeau dans le trou, et plus encore.', [
      E('2019 : les Règles de golf sont réécrites, pour jouer plus simplement et plus vite.', 'explique', '', GROS('2019', .4)),
      E('Chercher sa balle : 3 minutes, au lieu de 5.', 'cherche', BRINS(214), CHRONO(265, 100, '3:00')),
      E('Pour se dégager, on laisse tomber sa balle du genou, plus de l’épaule.', 'laisse-tomber', BM(.8, .8, [200, 164], [200, 208]), M('Du genou') + GENOU(.2)),
      E('Le drapeau peut rester dans le trou. Et on répare presque tout sur le vert, même les traces de souliers.', 'drapeau', AS_VERT, M('Sur le vert', VERT)),
      E('Les obstacles d’eau deviennent des zones à pénalité : ton bâton peut y toucher le sol.', 'explique', ETANG('#c8372d'), M('Zones à pénalité')),
      E('Dans le sable, tu peux enlever feuilles et cailloux, et sortir une balle injouable pour 2 coups.', 'sable', FOSSE, M('Dans la fosse')),
      E('Toucher la balle deux fois par accident : plus de pénalité. Et « prêt, on joue » est encouragé.', 'content', '', C(265, 60, 190, ['Double touche : 0', 'Prêt, on joue'], .4, VERT)),
      E('Retiens : 2019, des règles plus simples, pour jouer plus vite.', 'pouce', '', GROS('2019')),
    ], { sec: 'Ce qui a changé' });
    R('15.1', 'regle-detritus', 'Les détritus', 'Feuilles, branches, cailloux : tu peux les enlever partout sur le parcours. Si ta balle bouge en le faisant, ailleurs que sur le vert ou la zone de départ : 1 coup de pénalité, et tu la replaces.', [
      E('Une branche et des cailloux près de ta balle. Tu peux les enlever ?', 'reflechit', BRANCHE(225, 208) + CAILLOU(300, 210) + B(205, 208), M('Je les enlève ?')),
      E('Oui, partout : feuilles, branches, cailloux, insectes. Même dans une fosse ou une zone à pénalité.', 'explique', FEUILLE(190, 200) + BRANCHE(230, 206) + CAILLOU(310, 206), M('Partout', VERT) + OK(200, 165, .6) + OK(252, 165, 1.1) + OK(310, 165, 1.6)),
      E('Ta balle ne bouge pas ? Aucune pénalité, et tu joues.', 'content', B(205, 208) + `<g>${BRANCHE(225, 208)}<animateTransform attributeName="transform" type="translate" begin=".8s" dur="1.2s" fill="freeze" values="0 0;190 -10"/></g>`, M('Aucune pénalité', VERT) + OK(205, 176, 2)),
      E('Elle bouge ? 1 coup de pénalité, et tu la replaces.', 'decu>marque', BRANCHE(225, 208) + Z(205, 208, 14, 7) + BM(.6, 3.4, [205, 208], [178, 210], [178, 210], [205, 208]), M('Elle bouge', ROUGE) + J(320, 100, '+1', 1.4)),
      E('Sur le vert, c’est plus doux : si elle bouge, tu la replaces, sans pénalité.', 'marque', AS_VERT + FEUILLE(285, 190) + BM(.8, 2, [262, 192], [240, 194], [262, 192]), M('Sur le vert : 0', VERT)),
      E('Retiens : enlève tout doucement, sans faire bouger ta balle.', 'pouce', B(205, 208), M('Tout doucement', VERT)),
    ]);
    R('', 'changements-2023', 'L’édition de 2023, en vigueur', 'L’édition 2023 des Règles de golf : règles pour les joueurs ayant un handicap, bâton abîmé, dégagement en arrière, balle déplacée par le vent.', [
      E('Les règles qu’on joue aujourd’hui datent de 2023. Voici ce qui a changé.', 'explique', '', GROS('2023', .4)),
      E('La règle 25 adapte le jeu pour les joueurs ayant un handicap physique. Elle s’applique partout.', 'content', '', C(265, 70, 130, ['Règle 25'], .4, VERT, 20)),
      E('Ton bâton se brise pendant la ronde ? Tu peux le réparer ou le remplacer, sauf si tu l’as brisé de colère.', 'sac', '', M('Bâton brisé') + D(.4, '<path d="M200 140L258 112M272 104L330 76" stroke="#3b3f3c" stroke-width="6" stroke-linecap="round"/>') + OK(350, 130, 1.2)),
      E('En arrière sur la ligne : laisse tomber ta balle sur la ligne. Elle peut rouler d’un bâton, de tout côté.', 'laisse-tomber', AN_DRAPEAU(376, 160, 50, 18) + L(378, 162, 160, 214) + Z(220, 200, 46, 13, 1), M('Sur la ligne')),
      E('Tu as replacé ta balle, puis le vent l’envoie dans l’eau ? Tu la remets à sa place, sans pénalité.', 'marque', ETANG('#c8372d') + BM(.6, 3, [165, 208], [260, 188], [260, 188], [165, 208]), M('Le vent', VERT) + OK(165, 176, 3.8)),
      E('Retiens : 2023, c’est l’édition qui compte aujourd’hui.', 'pouce', '', GROS('2023')),
    ], { sec: 'Ce qui a changé' });
    R('4.1', 'regle-14-batons', 'Pas plus de 14 bâtons', 'Au maximum 14 bâtons dans ton sac. En partie par coups : 2 coups de pénalité par trou en trop, 4 coups au maximum.', [
      E('Ton sac peut contenir 14 bâtons, pas un de plus.', 'sac', '', COMPTE(14, VERT, .4) + M('Maximum')),
      E('Compte-les avant de partir. 15 ? Laisses-en un, et il n’y a aucune pénalité.', 'reflechit', '', COMPTE(15, ROUGE, .4) + M('Un de trop', ROUGE)),
      E('Tu t’en rends compte pendant la ronde ? Dis-le, et sors ce bâton du jeu tout de suite.', 'explique', '', M('Hors jeu') + BATON(230, 160, 330, 80) + N(280, 120, 1)),
      E('En partie par coups : 2 coups de pénalité par trou joué avec un bâton en trop.', 'decu', '', M('Par trou', ROUGE) + J(230, 100, '+2', .6) + J(300, 100, '+2', 1.3)),
      E('Le maximum est de 4 coups. En partie par trous, tu perds un trou par trou joué, 2 au maximum.', 'explique', '', C(265, 56, 180, ['Par coups : 4 max', 'Par trous : 2 max'], .4, ROUGE, 17)),
      E('Retiens : 14 bâtons. Compte-les avant de partir.', 'pouce', '', COMPTE(14, VERT) + OK(345, 80, .6)),
    ]);
    const TROIS = (a, b, c) => [[160, 210, a], [225, 196, b], [285, 182, c]].map(([x, y, t]) => B(x, y) + (t ? AS_MOT(x, y - 14, t, '#B4481C', .6, 20) : '')).join('') + AN_DRAPEAU(360, 170, 60, 22);
    R('6.4', 'regle-qui-joue', 'Qui joue en premier', 'Le plus loin du trou joue d’abord. En partie par coups, « prêt, on joue » est encouragé pour aller plus vite, sans pénalité.', [
      E('Après les coups de départ, la balle la plus loin du trou joue en premier.', 'explique', TROIS('1', '2', '3'), M('Le plus loin d’abord')),
      E('Après chaque coup, on regarde de nouveau qui est le plus loin.', 'marche', TROIS('', '1', '2') + BM(.6, 1.2, [160, 210], [240, 120], [325, 182]), M('On recommence')),
      E('En partie par coups, tu es prêt et c’est sécuritaire ? Joue. C’est permis et encouragé.', 'content', TROIS('', '', ''), M('Prêt, on joue', VERT) + OK(265, 64, .8)),
      E('En partie par trous, si tu joues trop tôt, ton adversaire peut annuler ton coup. Mais pas de pénalité.', 'decu', BM(.4, 1, [160, 210], [240, 180]) + F(240, 196, 170, 210, 1.6) + AS_AUTRE(310, 165), M('Coup annulé', ROUGE, 1.4)),
      E('Par contre, s’entendre pour changer l’ordre et aider un joueur : 2 coups chacun.', 'explique', AS_AUTRE(310, 165), M('Entente interdite', ROUGE) + J(200, 90, '+2', .8) + J(270, 90, '+2', 1.2)),
      E('Retiens : le plus loin joue. Et si tout le monde est prêt, on joue.', 'pouce', TROIS('1', '2', '3'), M('Le plus loin joue', VERT)),
    ]);
    R('13.2', 'regle-drapeau', 'Le drapeau', 'Laisse-le dans le trou ou fais-le enlever, c’est ton choix. Aucune pénalité si ta balle frappe le drapeau laissé dans le trou.', [
      E('Avant de frapper ton roulé, tu décides : le drapeau reste, ou on l’enlève.', 'drapeau', '', M('Ton choix')),
      E('Les deux sont permis, même si tu joues d’en dehors du vert.', 'explique', VERTGROS + AN_COUPE(250, 194, 9) + AN_DRAPEAU(250, 194, 80, 24) + AN_COUPE(345, 194, 9), M('Dedans ou dehors') + OK(225, 150, .8) + OK(345, 150, 1.4)),
      E('Ta balle frappe le drapeau resté dans le trou ? Aucune pénalité.', 'adresse>fin', VERTGROS + AN_COUPE(330, 194, 9) + BM(2, 1.8, [72, 209], [326, 194]) + AN_DRAPEAU(330, 194, 90, 24), M('0 coup', VERT, 3.4)),
      E('Elle reste appuyée contre le drapeau ? Si une partie est plus bas que le bord du trou, elle est dedans.', 'explique', '', '<rect x="200" y="60" width="150" height="100" rx="12" fill="#8fc066"/><path d="M248 108v52h54v-52" fill="#14231a"/><path d="M275 62v98" stroke="#f4f1e6" stroke-width="6"/><circle cx="289" cy="112" r="11" fill="#fff" stroke="#22402a"/>' + OK(330, 84, 1) + M('Elle est dedans', VERT)),
      E('Décide avant ton coup. Une fois la balle partie, on n’y touche plus.', 'reflechit', AS_VERT + BM(.8, 2, [200, 200], [300, 188]), M('Avant le coup')),
      E('Retiens : drapeau dedans ou dehors, c’est ton choix. Et c’est gratuit.', 'pouce', AS_VERT, M('Ton choix', VERT)),
    ]);
    R('', 'regles-presentation', 'Les règles en vigueur au Canada', 'Au Canada, on joue selon les Règles de golf du R&A et de l’USGA, adoptées par Golf Canada. L’édition en vigueur date de 2023.', [
      E('Salut, c’est Samuel. Au Canada, on joue selon les Règles de golf, adoptées par Golf Canada.', 'content', '', M('Salut !', VERT) + C(265, 60, 150, ['Golf Canada'], .6)),
      E('Elles viennent du R&A et de l’USGA. L’édition en vigueur date de 2023.', 'explique', '', GROS('2023', .4)),
      E('Un mot à connaître : la pénalité générale. C’est 2 coups, ou le trou perdu en partie par trous.', 'decu', '', M('Pénalité générale', ROUGE) + J(230, 90, '+2', .6) + C(325, 76, 110, ['Trou perdu'], 1.2, ROUGE)),
      E('Je te les explique dans mes mots. En cas de doute, c’est le livre officiel qui compte.', 'reflechit', '', M('Le livre officiel') + D(.4, '<rect x="225" y="56" width="80" height="100" rx="6" fill="#2D562B" stroke="#fff" stroke-width="3"/><path d="M240 80h50M240 94h50M240 108h34" stroke="#fff" stroke-width="4"/>')),
      E('Ton club peut aussi avoir ses règles locales. Informe-toi avant de partir. Bonne ronde !', 'pouce', AS_VERT, M('Règles locales', VERT)),
    ], { sec: 'Présentation' });
    R('E-5', 'regle-option-2-coups', 'L’option à 2 coups (règle locale)', 'Si ton club l’a adoptée, au lieu de revenir en arrière pour une balle perdue ou hors limites, tu te dégages près de l’endroit où elle est sortie, jusqu’au bord de l’allée, avec 2 coups de pénalité.', [
      E('Ta balle est perdue ou hors limites. Retourner au départ ? Pas toujours.', 'cherche', BOIS + BM(.4, 1.2, [160, 180], [250, 110], [336, 150]), M('Perdue ?')),
      E('Normalement : 1 coup, et tu retournes. Si ton club a la règle E-5 : 2 coups, mais tu restes ici.', 'explique', BOIS, J(190, 70, '+1', .4) + AS_MOT(190, 112, 'retourner', FONCE, .4, 14) + J(255, 70, '+2', 1.4) + AS_MOT(255, 112, 'rester', FONCE, 1.4, 14)),
      E('Trouve où ta balle est sortie, puis le bord de l’allée le plus proche, pas plus près du trou.', 'mesure', BOIS + N(318, 178) + F(302, 182, 222, 204, .8) + Z(205, 206, 50, 13, 1.4), M('Bord de l’allée')),
      E('Laisse tomber une balle entre les deux, ou dans l’allée, à deux bâtons du bord au plus.', 'laisse-tomber', BOIS + Z(230, 202, 85, 17) + BM(.8, .8, [200, 166], [200, 204]), M('Du genou') + J(265, 70, '+2', 1.6)),
      E('Déjà joué une provisoire ? Alors tu n’as pas droit à cette option.', 'decu', BOIS + B(190, 208), M('Pas avec une provisoire', ROUGE) + N(190, 178, .8)),
      E('Retiens : E-5, 2 coups, et tu ne retournes pas. Vérifie si ton club l’a adoptée.', 'pouce', '', M('2 coups, sans retour')),
    ]);
    R('', 'changements-a-venir', 'Ce qui s’en vient', 'Prochaine édition des Règles de golf prévue en 2028. Les balles iront un peu moins loin, avec une nouvelle norme prévue en 2030.', [
      E('Aujourd’hui, on joue avec l’édition de 2023. Voici ce qui s’en vient.', 'explique', '', FRISE(['2023', '2028', '2030'], 0)),
      E('Entre deux éditions, le R&A et l’USGA publient des précisions, plusieurs fois par année.', 'reflechit', '', M('Des précisions') + [0, 1, 2].map(i => C(200 + i * 68, 70, 56, ['Note'], .4 + i * .6)).join('')),
      E('Ils proposent aussi des règles locales. Chaque club choisit de les adopter, ou non.', 'explique', AS_VERT, M('Ton club choisit')),
      E('La prochaine édition est prévue pour le 1er janvier 2028. Les changements seront annoncés avant.', 'marche', '', FRISE(['2023', '2028', '2030'], 1)),
      E('Et en 2030, une nouvelle norme est prévue : les balles iront un peu moins loin.', 'impact>fin-elan', L(80, 204, 375, 60, 0, '#fff') + BM(.8, 1.6, [70, 208], [300, 97]), M('Un peu moins loin', '#B4481C', 1.6, 250, 36)),
      E('Retiens : 2023 aujourd’hui, 2028 les règles, 2030 les balles.', 'pouce', '', FRISE(['2023', '2028', '2030'], -1)),
    ], { sec: 'Ce qui a changé' });
    REGLES_CANADA.forEach((r, i) => { if (r.anim) ANIMS_REGLES[i] = { titre: r.titre, vue: '0 0 400 230', ...r.anim }; });
  }
