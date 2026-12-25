  // =====================================================================
  // Suggestion de Samuel : que des calculs, aucun écran (outils/tests-suggestion.js l'essaie seul).
  // Décision de Francois, 23 décembre 2026 (dossier 9bf16269) : des suggestions que le joueur accepte d'un geste, qu'il peut couper ;
  // jamais d'invitation ni de présence confirmée en son nom. Première suggestion : un exercice, sans IA (docs/samuel-suggestion.md).
  //  - on lit les réponses aux quatre questions d'après-ronde (stats_ronde), ramenées à 18 trous : 9 trous ne passent pas pour une bonne ronde;
  //  - seulement des rondes terminées, complètes, où mon nom est une seule fois sur la carte ; il en faut 3 depuis 60 jours;
  //  - une réponse (oui ou non) ferme le sujet : au plus une suggestion par semaine, et seulement après une nouvelle ronde.
  // =====================================================================
  const SuggestionMoteur = (() => {
    const JOUR = 864e5, RONDES = 3, FENETRE = 60 * JOUR, PAUSE = 7 * JOUR, REPOS = { oui: 30 * JOUR, non: 60 * JOUR };
    // Le seuil des roulés est plus haut que la valeur déjà inscrite dans la question (34) : elle ne doit pas déclencher un exercice.
    // cout : les coups perdus, à peu près (les mêmes repères que conseilStats) ; il sert seulement à choisir le sujet.
    const EXERCICES = [
      { cle: 'perdues', seuil: 2, cout: n => n * 2, quoi: 'balles perdues', titre: 'Le départ en jeu',
        texte: 'Au champ de pratique, imagine une allée d’environ 25 mètres. Frappe 10 balles avec le bâton que tu gardes le mieux en jeu, puis compte celles qui restent dans l’allée.' },
      { cle: 'roules', seuil: 36, cout: n => n - 32, quoi: 'roulés', titre: 'Les longs roulés',
        texte: 'Fais 10 roulés de 6 à 10 mètres. Essaie d’arrêter chaque balle à moins d’un mètre du trou, puis compte tes réussites.' },
      { cle: 'sable', seuil: 3, cout: n => n, quoi: 'fois dans le sable', titre: 'La sortie de sable',
        texte: 'Trace une ligne dans le sable. Fais 10 élans sans balle en frappant le sable sur la ligne. Ensuite, place 10 balles à environ 3 cm devant la ligne et refais le même élan.' },
      { cle: 'chips', seuil: 8, cout: n => (n - 6) / 2, quoi: 'coups d’approche près du vert', titre: 'Les petites approches',
        texte: 'Place 10 balles à environ 3 mètres du vert et garde le même bâton. Choisis où chaque balle doit toucher le vert, puis laisse-la rouler vers le trou.' },
    ];
    const quand = g => g.finishedAt || g.createdAt || 0;
    // Mes rondes qui comptent, la plus récente d'abord : { quand, x : mes quatre chiffres sur 18 trous }
    function rondes(L, stats, parties, nom, maintenant) {
      const parId = new Map((parties || []).map(g => [g.id, g]));
      return (stats || []).map(s => {
        const g = parId.get(s.game_id); if (!g || g.status !== 'terminée' || !g.course) return null;
        const t = quand(g); if (t > maintenant || maintenant - t > FENETRE) return null;
        if (EXERCICES.some(e => s[e.cle] == null)) return null;   // une ligne qui garde seulement le défi n'a pas ces chiffres
        const r = DefiMoteur.ronde(L, g, nom); if (!r.complete) return null;
        return { quand: t, x: Object.fromEntries(EXERCICES.map(e => [e.cle, s[e.cle] * 18 / r.trous])) };
      }).filter(Boolean).sort((a, b) => b.quand - a.quand);
    }
    // etat : { quand : ma dernière réponse, sujets : { cle : { rep : 'oui' | 'non', quand } } }
    function choisir(L, stats, parties, nom, etat, maintenant) {
      const e = etat || {}, l = rondes(L, stats, parties, nom, maintenant).slice(0, RONDES);
      if (l.length < RONDES) return null;
      if (e.quand && (maintenant - e.quand < PAUSE || l[0].quand <= e.quand)) return null;
      const libre = c => { const s = (e.sujets || {})[c]; return !s || maintenant - s.quand >= (REPOS[s.rep] || REPOS.non); };
      const x = EXERCICES.map(ex => ({ ex, moy: l.reduce((t, r) => t + r.x[ex.cle], 0) / l.length }))
        .filter(({ ex, moy }) => moy >= ex.seuil && libre(ex.cle)).sort((a, b) => b.ex.cout(b.moy) - a.ex.cout(a.moy))[0];
      return x ? { cle: x.ex.cle, titre: x.ex.titre, texte: x.ex.texte, quoi: x.ex.quoi, moyenne: x.moy, rondes: l.length } : null;
    }
    const repondre = (etat, cle, rep, maintenant) => ({ quand: maintenant, sujets: { ...((etat || {}).sujets || {}), [cle]: { rep, quand: maintenant } } });
    return { EXERCICES, rondes, choisir, repondre };
  })();
