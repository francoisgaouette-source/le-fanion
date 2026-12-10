  // =====================================================================
  // Le moteur des expériences du Laboratoire : que des calculs, aucun écran (outils/tests-experiences.js l'essaie seul).
  // Les distances sont en verges. Le repère : 0,0 = le centre du vert, x vers la droite, y vers l'arrière du vert.
  //
  // LA DISPERSION. Source : Shot Scope, publié par GolfLink (golflink.com/instruction/improve-150-200-yard-play, 2026) :
  // entre 150 et 175 verges, la balle finit en moyenne à 71 pieds du trou pour un index de 5, à 106 pieds pour un index de 15.
  // Ce qu'on suppose, et que la source ne dit pas : l'écart grandit avec la distance en proportion (milieu de la bande : 162,5),
  // il change en ligne droite avec l'index, il est le même de côté et en profondeur (deux lois normales), et le nuage est centré
  // sur la cible. Hors des index 5 à 15, c'est une extrapolation. Tout résultat est donc une ESTIMATION, jamais une mesure.
  // Contrôle : Shot Scope donne 34 % (index 5) et 19 % (index 15) de verts touchés à 150-175 verges ; le moteur reste dans ces eaux.
  // =====================================================================
  const ExpMoteur = (() => {
    const SOURCE = { bas: { index: 5, pieds: 71 }, haut: { index: 15, pieds: 106 }, distance: 162.5 };
    const INDEX_MIN = 0, INDEX_MAX = 36;
    // Tirages reproductibles (mulberry32) : la même graine redonne toujours les mêmes balles
    function hasard(graine) {
      let a = graine >>> 0;
      return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    function tirages(graine, n) {
      const h = hasard(graine), l = [];
      for (let i = 0; i < n; i++) { const r = Math.sqrt(-2 * Math.log(1 - h())), a = 2 * Math.PI * h(); l.push({ x: r * Math.cos(a), y: r * Math.sin(a) }); }
      return l;
    }
    // L'écart type (verges), de côté comme en profondeur : distance moyenne à la cible ÷ √(π/2)
    function ecart(index, distance) {
      const i = Math.max(INDEX_MIN, Math.min(INDEX_MAX, index)), { bas, haut } = SOURCE;
      const pieds = bas.pieds + (haut.pieds - bas.pieds) * (i - bas.index) / (haut.index - bas.index);
      return pieds / 3 * (distance / SOURCE.distance) / Math.sqrt(Math.PI / 2);
    }
    const dansEllipse = (p, e) => ((p.x - e.x) / e.rx) ** 2 + ((p.y - e.y) / e.ry) ** 2 <= 1;
    // Chaque balle va dans une seule zone : la première de la liste qui la contient, sinon « ailleurs »
    const classer = (scene, p) => { const z = scene.zones.find(z => dansEllipse(p, z)); return z ? z.cle : 'ailleurs'; };
    function simuler(scene, { cible, index, graine, n = 100 }) {
      const c = scene.cibles[cible], s = ecart(index, scene.distance);
      const points = tirages(graine, n).map(t => { const p = { x: c.x + t.x * s, y: c.y + t.y * s }; p.zone = classer(scene, p); return p; });
      const comptes = { ailleurs: 0 }; scene.zones.forEach(z => { comptes[z.cle] = 0; }); points.forEach(p => { comptes[p.zone]++; });
      return { cible, points, comptes };
    }
    // « Tu attaques le fanion ? » : 145 verges, le fanion à droite, derrière une fosse. Vert de 32 verges sur 28.
    const FANION = { distance: 145,
      zones: [{ cle: 'vert', x: 0, y: 0, rx: 16, ry: 14 }, { cle: 'fosse', x: 16, y: -19, rx: 12, ry: 8 }],
      cibles: { fanion: { x: 10, y: 0 }, centre: { x: 0, y: 0 } } };
    // La phrase de Samuel, choisie d'après les comptes affichés. Moins de 5 balles d'écart sur 100 : les choix se valent.
    const SEUIL = 5;
    const balles = n => n === 1 ? '1 balle' : `${n} balles`;
    function phraseFanion(f, c) {
      const vert = c.vert - f.vert, fosse = f.fosse - c.fosse;
      if (Math.abs(vert) < SEUIL && Math.abs(fosse) < SEUIL) return 'Ici, les deux choix se valent : vise celui qui te met à l’aise.';
      if (vert >= SEUIL && fosse >= SEUIL) return `Vise le centre : ${vert} balles de plus sur le vert, et ${fosse} de moins dans la fosse.`;
      if (vert >= SEUIL) return `Vise le centre : ${vert} balles de plus sur le vert${fosse <= -SEUIL ? `, même si ${-fosse} de plus vont dans la fosse` : ''}.`;
      if (vert <= -SEUIL) return `Cette fois, le fanion te donne ${-vert} balles de plus sur le vert${fosse >= SEUIL ? `, mais ${fosse} de plus dans la fosse` : ''}.`;
      if (fosse >= SEUIL) return `Presque autant de balles sur le vert, mais viser le centre en sauve ${fosse} de la fosse.`;
      return `Presque autant de balles sur le vert, et le fanion en envoie ${-fosse} de moins dans la fosse.`;
    }
    const phraseSeule = r => `En visant ${r.cible === 'fanion' ? 'le fanion' : 'le centre'}, tu mets ${balles(r.comptes.vert)} sur 100 sur le vert et ${balles(r.comptes.fosse)} dans la fosse. Et l’autre choix ?`;
    return { INDEX_MIN, INDEX_MAX, SEUIL, tirages, ecart, classer, simuler, FANION, phraseFanion, phraseSeule };
  })();
