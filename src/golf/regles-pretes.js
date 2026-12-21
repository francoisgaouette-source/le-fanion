  // =====================================================================
  // Les 25 réponses prêtes de Samuel (demande de Francois, 21 décembre 2026 : « Sam doit avoir préparé d'avance 25 réponses.
  // Il doit les garder en mémoire pour ne pas les chercher encore »). Les situations les plus courantes, écrites d'avance selon
  // les Règles de golf 2023 (R&A, USGA, appliquées par Golf Canada), dans le format de Samuel (worker.js, REGLES_SYSTEM) :
  // la réponse courte, la marche à suivre, le numéro de la règle. Elles s'affichent tout de suite, sans réseau ni compte.
  // Un résumé dans nos mots, jamais le texte du livre des règles.
  // q : la question telle que le joueur la touche ; fort : ce que la question doit contenir (sans accents, en minuscules) ;
  // mots : d'autres mots qui départagent deux réponses possibles ; sauf : des mots qui l'écartent (c'est une autre situation).
  // =====================================================================
  const PG = 'pénalité générale (2 coups en partie par coups, perte du trou en partie par trous)';
  const REPONSES_PRETES = [
    { id: 'eau-jaune', q: 'Ma balle est dans l’eau (zone jaune)', fort: /\b(eau|lac|etang|ruisseau|riviere|mare|marais|fosse d.eau|zone a penalite|jaune)\b/, mots: ['jaune', 'lac', 'etang', 'ruisseau'], sauf: /\b(flaque|temporaire|rouge|vert)\b/,
      r: `**Tu peux la jouer telle quelle, sans pénalité. Sinon, c’est 1 coup de pénalité.**
1. Jouer comme elle est : permis, même dans l’eau. Tu peux poser ton bâton par terre et enlever les feuilles ou les branches.
2. Ou, avec 1 coup : rejoue de l’endroit de ton coup précédent.
3. Ou, avec 1 coup : laisse tomber une balle derrière la zone, sur la ligne qui part du drapeau et passe par l’endroit où ta balle a franchi la bordure. Aussi loin derrière que tu veux.
Une zone rouge donne un choix de plus : le dégagement de côté.
Règle 17.1` },
    { id: 'eau-rouge', q: 'Ma balle est dans une zone rouge', fort: /\b(rouge|piquets? rouges?|ligne rouge)\b/, mots: ['rouge', 'eau', 'zone'], sauf: /\b(drapeau rouge)\b/,
      r: `**Mêmes choix que pour une zone jaune, plus un dégagement de côté, avec 1 coup de pénalité.**
1. Trouve l’endroit où ta balle a franchi la bordure de la zone pour la dernière fois.
2. Mesure deux longueurs de bâton à partir de ce point, pas plus près du trou, hors de la zone.
3. Laisse tomber la balle à hauteur du genou dans cet espace. Elle doit s’y arrêter.
Tu peux aussi la jouer comme elle est, sans pénalité, rejouer de ton coup précédent ou reculer sur la ligne du drapeau (1 coup).
Règle 17.1d` },
    { id: 'perdue', q: 'Balle perdue : que faire ?', fort: /\b(perdue?s?|trouve pas|retrouve pas|introuvable|cherche)\b/, mots: ['perdue', 'chercher', 'minutes', 'bois'], sauf: /\b(provisoire|hors limites?|piquets? blancs?)\b/,
      r: `**Tu as 3 minutes pour la chercher. Introuvable : 1 coup de pénalité, et tu rejoues de ton coup précédent.**
1. Les 3 minutes partent quand tu commences à chercher.
2. Pas trouvée : retourne là où tu as joué ton coup précédent, ajoute 1 coup, et joue une autre balle. C’est « coup et distance ».
3. Pour ne pas revenir en arrière, joue une balle provisoire dès que tu crains de la perdre.
Plusieurs clubs ont une règle locale : 2 coups de pénalité et tu joues près de l’endroit où elle s’est perdue. Demande-le au club ou au comité.
Règle 18.2 (règle locale E-5)` },
    { id: 'hors-limites', q: 'Ma balle est hors limites', fort: /\b(hors limites?|hors-limites?|piquets? blancs?|o\.?b\.?|out of bounds?|clotures?)\b/, mots: ['blanc', 'piquet', 'cloture'], sauf: /\b(provisoire)\b/,
      r: `**1 coup de pénalité, et tu rejoues de l’endroit de ton coup précédent.**
1. Ta balle est hors limites seulement si elle est entièrement de l’autre côté de la ligne des piquets blancs (le bord intérieur des piquets).
2. Retourne à l’endroit de ton coup précédent, ajoute 1 coup, et joue une autre balle. Au départ, tu peux la placer sur un té.
3. Pour sauver du temps, joue une balle provisoire avant d’aller voir.
Le club peut avoir une règle locale (2 coups, et tu joues près de l’endroit où elle est sortie). Demande-le au comité.
Règle 18.2` },
    { id: 'provisoire', q: 'Quand jouer une balle provisoire ?', fort: /\b(provisoire)\b/, mots: ['provisoire', 'annonce'],
      r: `**Quand ta balle risque d’être perdue (pas dans l’eau) ou hors limites. Annonce-la avant de la jouer.**
1. Dis clairement « balle provisoire » à ton groupe, puis joue-la avant d’avancer chercher la première.
2. Tu trouves la première dans les limites en moins de 3 minutes : tu dois continuer avec elle. La provisoire ne compte pas.
3. La première est perdue ou hors limites : la provisoire devient ta balle, avec 1 coup de pénalité.
Pas de provisoire si la seule possibilité est que la balle soit dans une zone à pénalité (l’eau).
Règle 18.3` },
    { id: 'injouable', q: 'Ma balle est injouable', fort: /\b(injouable|impossible a jouer|peux pas la jouer|peut pas jouer|buisson|arbre|arbuste|racines?)\b/, mots: ['injouable', 'buisson', 'arbre'], sauf: /\b(eau|lac|rouge|jaune)\b/,
      r: `**C’est toi qui décides qu’elle est injouable, partout sauf dans l’eau. 1 coup de pénalité.**
Trois choix :
1. Rejoue de l’endroit de ton coup précédent.
2. Recule sur la ligne qui part du drapeau et passe par ta balle, aussi loin que tu veux, et laisse tomber une balle.
3. Laisse tomber une balle à deux longueurs de bâton de côté, pas plus près du trou.
Dans une fosse de sable, les choix 2 et 3 restent dans le sable. Pour sortir de la fosse en reculant sur la ligne du drapeau : 2 coups de pénalité au total.
Règle 19` },
    { id: 'sable', q: 'Ce qui est permis dans le sable', fort: /\b(sable|fosse|bunker|trappe)\b/, mots: ['sable', 'toucher', 'rateau'], sauf: /\b(injouable|flaque|eau)\b/,
      r: `**Tu ne peux pas toucher le sable avec ton bâton juste devant ou derrière ta balle, ni en t’élançant pour te pratiquer ou en montant ton bâton. Sinon : ${PG}.**
Permis :
1. Enlever les feuilles, les roches, les branches et le râteau, en faisant attention de ne pas faire bouger ta balle.
2. Te tenir dans le sable en enfonçant tes pieds pour ton élan.
3. Déposer tes autres bâtons ou le râteau dans la fosse.
Défendu : tâter le sable pour voir comment il est, ou le lisser pour améliorer ta position.
Règle 12.2` },
    { id: 'flaque', q: 'Ma balle est dans une flaque d’eau', fort: /\b(flaque|eau temporaire|accumulation d.eau|mouille|neige|glace)\b/, mots: ['flaque', 'allee', 'temporaire'],
      r: `**Dégagement gratuit, sans pénalité.**
1. Trouve le point le plus proche, pas plus près du trou, où l’eau ne gêne plus ni ta balle, ni tes pieds, ni ton élan.
2. Mesure une longueur de bâton à partir de ce point, pas plus près du trou.
3. Laisse tomber la balle à hauteur du genou dans cet espace.
Dans le sable : dégagement gratuit dans la fosse, ou à l’extérieur avec 1 coup. Sur le vert : tu la places au point le plus proche, même hors du vert.
Règle 16.1` },
    { id: 'reparation', q: 'Terrain en réparation', fort: /\b(terrain en reparation|en reparation|gur|zone reparee|ligne blanche|cercle blanc|trou d.animal|terrier|marmotte)\b/, mots: ['reparation', 'animal'],
      r: `**Dégagement gratuit, sans pénalité.**
1. Trouve le point le plus proche, pas plus près du trou, où la zone ne gêne plus ni ta balle, ni tes pieds, ni ton élan.
2. Mesure une longueur de bâton à partir de ce point, pas plus près du trou.
3. Laisse tomber la balle à hauteur du genou dans cet espace. Elle doit s’y arrêter.
Même chose pour un trou fait par un animal (marmotte, terrier). Si le comité interdit de jouer dans la zone, tu dois te dégager.
Règle 16.1` },
    { id: 'amovible', q: 'Un râteau ou une canette gêne ma balle', fort: /\b(rateau|canette|bouteille|piquet|corde|dechet|poubelle|gobelet)\b/, mots: ['rateau', 'enlever', 'deplacer'], sauf: /\b(blanc|chemin|arroseur)\b/,
      r: `**Tu peux l’enlever partout sur le terrain, sans pénalité.**
1. Enlève l’objet (râteau, canette, piquet qu’on peut retirer…).
2. Si ta balle bouge pendant que tu l’enlèves : aucune pénalité, remets-la à sa place.
3. Ta balle est sur l’objet ? Lève-la, enlève l’objet, puis laisse tomber la balle juste en dessous de l’endroit où elle était.
Exception : les piquets blancs du hors limites ne s’enlèvent jamais.
Règle 15.2` },
    { id: 'chemin', q: 'Ma balle est sur le chemin de voiturette', fort: /\b(chemin|sentier|voiturette|asphalte|arroseur|gicleur|tete d.arrosage|cabane|banc|abri)\b/, mots: ['chemin', 'voiturette', 'arroseur'],
      r: `**Dégagement gratuit, sans pénalité.**
1. Trouve le point le plus proche, pas plus près du trou, où le chemin ne gêne plus ni ta balle, ni tes pieds, ni ton élan.
2. Mesure une longueur de bâton à partir de ce point, pas plus près du trou.
3. Laisse tomber la balle à hauteur du genou dans cet espace.
Tu peux aussi la jouer sur le chemin, si tu préfères. Même chose pour une tête d’arrosage ou un abri.
Règle 16.1` },
    { id: 'detritus', q: 'Enlever des feuilles, des branches ou des roches', fort: /\b(feuilles?|branches?|brindilles?|roches?|cailloux|pierres?|cocottes?|detritus)\b/, mots: ['enlever', 'feuille', 'branche'], sauf: /\b(casser|plier)\b/,
      r: `**Tu peux les enlever partout sur le terrain, sans pénalité, même dans le sable et dans l’eau.**
1. Enlève-les à la main ou avec ton bâton.
2. Attention : si ta balle bouge à cause de ça, c’est 1 coup de pénalité et tu la remets à sa place.
3. Sur le vert, pas de pénalité si elle bouge : remets-la.
Ce qui pousse encore (une branche attachée à l’arbre) ne s’enlève pas.
Règle 15.1` },
    { id: 'bouge-moi', q: 'J’ai fait bouger ma balle par accident', fort: /\b(bouge|bouger|bouge|deplace|accroche|frappe par accident|touche ma balle)\b/, mots: ['moi', 'accident', 'pratique'], sauf: /\b(vent|chien|animal|autre joueur|quelqu.un|vert)\b/,
      r: `**1 coup de pénalité, et tu remets ta balle à sa place.**
1. Remets-la exactement où elle était. Si tu ne sais pas, estime l’endroit.
2. Ajoute 1 coup à ton pointage.
Aucune pénalité si c’est arrivé en la cherchant, sur le vert, ou en appliquant une règle (en la marquant, par exemple). Remets-la quand même.
Si tu ne la remets pas et que tu joues du mauvais endroit : ${PG}.
Règle 9.4` },
    { id: 'bouge-autre', q: 'Quelqu’un ou un animal a déplacé ma balle', fort: /\b(chien|animal|oiseau|corneille|ecureuil|renard|autre joueur|quelqu.un|un autre|voiturette|partenaire)\b/, mots: ['deplace', 'bouge', 'pris', 'vole'], sauf: /\b(chemin|frappe mon|touche le|mauvaise balle|balle d.un autre|joue la balle)\b/,
      r: `**Aucune pénalité : remets ta balle à sa place.**
1. Remets-la à l’endroit où elle était. Si tu ne le sais pas, estime-le.
2. Un animal l’a emportée ? Si tu es sûr ou presque, remets une balle à l’endroit estimé, sans pénalité.
3. Personne ne l’a vu ? Elle est perdue : 1 coup et tu rejoues de ton coup précédent.
Si le vent l’a fait bouger, c’est différent : tu la joues de son nouvel endroit, sauf sur le vert si tu l’avais déjà marquée et replacée.
Règle 9.6` },
    { id: 'vert', q: 'Ce qui est permis sur le vert', fort: /\b(vert|green|putt|putter|coup roule)\b/, mots: ['marquer', 'reparer', 'nettoyer', 'marque'], sauf: /\b(drapeau|baton|mauvais vert|autre vert|frappe|touche une)\b|\bvert du \d+\b.*\bjoue (le|au) \d+/,
      r: `**Sur le vert, tu peux marquer, lever et nettoyer ta balle, et réparer presque tous les dommages.**
1. Marque ta balle avec un marqueur juste derrière, puis lève-la et nettoie-la. Remets-la exactement au même endroit.
2. Répare les marques de balle, de souliers, les vieux trous et les dommages d’animaux.
3. Tu peux toucher ta ligne de jeu, mais pas pour l’améliorer en tâtant le vert.
Les trous d’aération et l’usure normale du vert ne se réparent pas.
Règle 13.1` },
    { id: 'drapeau', q: 'Je peux laisser le drapeau dans le trou ?', fort: /\b(drapeau|baton du drapeau|tige|fanion)\b/, mots: ['drapeau', 'laisser', 'enlever'],
      r: `**Oui. Si ta balle frappe le drapeau laissé dans le trou, aucune pénalité.**
1. Avant de jouer, choisis : laisser le drapeau, l’enlever, ou demander à quelqu’un de le tenir.
2. Ta balle frappe le drapeau laissé dans le trou : joue-la où elle s’arrête. Si elle reste appuyée et qu’une partie est sous le bord du trou, elle est rentrée.
3. Tu peux changer d’idée avant chaque coup.
Règle 13.2` },
    { id: 'balle-autre', q: 'Ma balle a frappé une autre balle sur le vert', fort: /\b(frappe|touche|cogne|accroche)\b.*\b(balle|joueur|partenaire)\b/, mots: ['vert', 'balle', 'frappe'], sauf: /\b(drapeau|par accident ma balle|deux fois|2 fois)\b/,
      r: `**Si les deux balles étaient sur le vert : 2 coups de pénalité en partie par coups. Ailleurs : aucune pénalité.**
1. Ta balle : joue-la où elle s’arrête.
2. L’autre balle : son joueur la remet à sa place, sans pénalité.
3. En partie par trous, aucune pénalité, même sur le vert.
Si ta balle frappe une personne ou un objet par accident, aucune pénalité : joue-la où elle s’arrête.
Règle 11.1` },
    { id: 'mauvaise-balle', q: 'J’ai joué la mauvaise balle', fort: /\b(mauvaise balle|balle d.un autre|pas ma balle|sa balle|la balle de|me suis trompe de balle)\b/, mots: ['mauvaise', 'trompe', 'joue'],
      r: `**${PG[0].toUpperCase() + PG.slice(1)}. Puis tu joues ta vraie balle.**
1. Les coups joués avec la mauvaise balle ne comptent pas.
2. Trouve ta balle et continue avec elle. Introuvable : règle de la balle perdue.
3. Corrige avant de partir du trou suivant, sinon c’est la disqualification en partie par coups.
Le joueur dont tu as frappé la balle la remet à sa place, sans pénalité. Pour éviter l’erreur : fais une marque sur ta balle.
Règle 6.3c` },
    { id: 'quatorze', q: 'Combien de bâtons dans mon sac ?', fort: /\b(14|quatorze|combien de batons|trop de batons|15 batons|quinze)\b/, mots: ['batons', 'sac'],
      r: `**14 bâtons au maximum.**
1. Tu en as plus : 2 coups de pénalité pour chaque trou joué en trop, 4 coups au maximum par ronde en partie par coups.
2. En partie par trous : on ajuste la marque du match, au plus deux trous.
3. Dès que tu le vois, annonce quel bâton tu ne joueras plus.
Un bâton brisé pendant la ronde peut rester dans le sac.
Règle 4.1b` },
    { id: 'depart', q: 'J’ai joué devant les marqueurs de départ', fort: /\b(marqueurs?|zone de depart|tertre|devant les|en avant des|depart)\b/, mots: ['devant', 'marqueur', 'depart'], sauf: /\b(provisoire|hors limites?)\b/,
      r: `**En partie par coups : 2 coups de pénalité, et tu dois rejouer de la bonne zone.**
1. La zone de départ : entre les deux marqueurs, jusqu’à deux longueurs de bâton derrière. Tes pieds peuvent être en dehors, pas la balle.
2. Le coup joué en dehors ne compte pas : rejoue de l’intérieur de la zone, avec 2 coups de pénalité.
3. En partie par trous : pas de pénalité, mais ton adversaire peut te demander de rejouer.
Si tu fais tomber ta balle du té avant ton élan, remets-la sans pénalité.
Règle 6.1b` },
    { id: 'enfoncee', q: 'Ma balle est enfoncée dans le sol', fort: /\b(enfonce|enfoncee|plantee|dans son trou|dans sa marque|dans le sol|dans la terre)\b/, mots: ['enfoncee', 'allee', 'herbe'],
      r: `**Dégagement gratuit, sans pénalité, dans l’allée ou l’herbe longue. Pas dans le sable ni dans l’eau.**
1. Marque l’endroit juste derrière ta balle, lève-la et nettoie-la.
2. Laisse-la tomber à une longueur de bâton de ce point, pas plus près du trou.
3. Elle doit s’arrêter dans cet espace.
Elle doit être enfoncée dans sa propre marque, faite par ce coup-là.
Règle 16.3` },
    { id: 'mauvais-vert', q: 'Ma balle est sur un autre vert', fort: /\b(mauvais vert|autre vert|vert d.un autre trou|vert de pratique|mauvais green)\b|\bvert du \d+\b.*\bjoue (le|au) \d+/, mots: ['vert', 'autre'],
      r: `**Tu ne peux pas la jouer de là : dégagement obligatoire, sans pénalité.**
1. Trouve le point le plus proche, pas plus près du trou, hors de ce vert, où il ne gêne plus ni ta balle, ni tes pieds.
2. Mesure une longueur de bâton à partir de ce point, pas plus près du trou.
3. Laisse tomber la balle à hauteur du genou dans cet espace.
Si tu la joues quand même depuis ce vert : ${PG}.
Règle 13.1f` },
    { id: 'divot', q: 'Ma balle est dans une marque de motte (divot)', fort: /\b(divot|motte|marque de motte|trou de motte|sable de reparation)\b/, mots: ['divot', 'motte'],
      r: `**Pas de chance : tu dois la jouer comme elle est, sans dégagement.**
1. Une marque de motte n’est pas un terrain en réparation.
2. Ne remets pas la motte dans le trou et ne piétine pas autour : ce serait améliorer ta position, et c’est la ${PG}.
3. Joue ta balle comme elle est.
Exception : si le comité a une règle locale pour ces marques, ou si la marque est identifiée comme terrain en réparation.
Règle 9.1 et 8.1` },
    { id: 'double', q: 'J’ai frappé ma balle deux fois', fort: /\b(deux fois|2 fois|double|frappe deux|touche deux)\b/, mots: ['deux', 'fois'],
      r: `**Ça compte pour un seul coup, sans pénalité.**
1. Si ton bâton frappe ta balle plus d’une fois par accident pendant le même élan : un seul coup.
2. Pas de pénalité.
3. Joue ta balle où elle s’arrête.
Règle 10.1a` },
    { id: 'ameliorer', q: 'Je peux casser une branche ou piétiner derrière ma balle ?', fort: /\b(casser|plier|pietiner|aplatir|ameliorer|ecraser|tasser)\b/, mots: ['branche', 'casser', 'ameliorer'],
      r: `**Non : améliorer ta position, ta ligne ou ton élan, c’est la ${PG}.**
Défendu :
1. Casser ou plier une branche qui pousse, ou piétiner l’herbe derrière ta balle.
2. Enlever ou aplatir du sable ou de la terre sur ta ligne (sauf sur le vert).
3. Appuyer ton bâton fort pour aplatir le sol.
Permis : prendre ta position normale, même si des branches plient, et poser ton bâton légèrement derrière ta balle.
Règle 8.1` }
  ];
  // La question en lettres simples : minuscules, sans accents ni apostrophes courbes
  const simpleQ = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '\'').replace(/\s+/g, ' ').trim();
  // La réponse prête à une question tapée, seulement si une seule situation correspond clairement. Une question longue
  // (une situation particulière) va à Samuel ; deux situations aussi proches l'une que l'autre aussi.
  function reponsePrete(q) {
    const t = simpleQ(q); if (!t || t.split(' ').length > 22) return null;
    const exacte = REPONSES_PRETES.find(x => simpleQ(x.q) === t); if (exacte) return exacte;
    const l = REPONSES_PRETES.filter(x => x.fort.test(t) && !(x.sauf && x.sauf.test(t))).map(x => ({ x, n: x.mots.filter(m => t.includes(m)).length })).sort((a, b) => b.n - a.n);
    if (!l.length || (l[1] && l[1].n === l[0].n)) return null;
    return l[0].x;
  }
  // La mémoire de Samuel sur cet appareil : ses réponses aux questions déjà posées, pour ne pas les chercher encore.
  // Une mémoire par compte (un autre compte sur le même téléphone ne voit pas ces questions), et une édition des Règles :
  // quand les Règles changent (EDITION_REGLES), les anciennes réponses ne servent plus.
  const EDITION_REGLES = '2023', MAX_MEMOIRE = 60;
  const cleMemoire = () => Store.uid ? 'fanion.regles.memoire.' + Store.uid : '';
  const memoireRegle = q => { const k = cleMemoire(), x = k && (ls.get(k, {}) || {})[simpleQ(q)]; return x && x.ed === EDITION_REGLES ? x : null; };
  function retenirRegle(q, r) {
    const c = cleMemoire(); if (!c) return;
    const m = ls.get(c, {}) || {}; m[simpleQ(q)] = { r, le: Date.now(), ed: EDITION_REGLES };
    const k = Object.keys(m); if (k.length > MAX_MEMOIRE) k.sort((a, b) => m[a].le - m[b].le).slice(0, k.length - MAX_MEMOIRE).forEach(x => delete m[x]);
    ls.set(c, m);
  }
