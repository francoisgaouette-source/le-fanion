  // =====================================================================
  // Le défi de Samuel : que des calculs, aucun écran (outils/tests-defi.js l'essaie seul). Décidé par Francois le 20 décembre 2026
  // (« Oui, développe-le »), après l'échange ChatGPT–Claude (dossier e4021dd6) :
  //  - on compte les doubles bogueys ou pire (au brut, comme le Laboratoire), PAR TROU, sur une ronde complète de 9 ou 18 trous;
  //  - la référence est figée au moment où Samuel présente le défi : corriger l'ancienne carte ne la change plus;
  //  - la ronde qui juge est la première ronde complète jouée après; si sa carte est corrigée, on rejuge avec la même référence;
  //    carte devenue incomplète : verdict suspendu;
  //  - un seul défi à la fois, jamais de relance;
  //  - pendant l'essai, le joueur est reconnu par son nom, seulement s'il apparaît UNE fois sur la carte (pas d'association floue).
  // =====================================================================
  const DefiMoteur = (() => {
    const SEUIL = 0.2;   // comme le conseil du Laboratoire : 20 % des trous ou plus en double ou pire
    // Ma ligne sur une carte : -1 si absent, -2 si le nom y est plus d'une fois
    function maLigne(L, g, nom) {
      const n = L.norm(nom || ''); if (!n) return -1;
      const l = (g.players || []).map((p, i) => L.norm(p.name || '') === n ? i : -1).filter(i => i >= 0);
      return l.length === 1 ? l[0] : l.length ? -2 : -1;
    }
    // Ma ronde sur cette carte : { trous, doubles, complete } ou { nom: 'absent' | 'double' }
    function ronde(L, g, nom) {
      const i = maLigne(L, g, nom); if (i < 0) return { nom: i === -2 ? 'double' : 'absent' };
      const [h0, h1] = L.holeRange(g); let trous = 0, doubles = 0;
      for (let h = h0; h <= h1; h++) {
        const s = ((g.scores || {})[h] || [])[i]; if (s == null || s === '') continue;
        trous++; if (+s - L.holeInfo(g, h, i).par >= 2) doubles++;
      }
      const attendu = h1 - h0 + 1;
      return { trous, doubles, complete: trous === attendu && (attendu === 9 || attendu === 18) };
    }
    // Le plus de doubles permis sur n trous pour faire MIEUX que la référence (taux strictement plus bas)
    function cible(ref, n) { const t = ref.doubles * n; return t % ref.trous === 0 ? t / ref.trous - 1 : Math.floor(t / ref.trous); }
    // Comparer deux taux sans arrondi : doubles / trous
    function verdict(ref, r) { const a = r.doubles * ref.trous, b = ref.doubles * r.trous; return a < b ? 'reussi' : a === b ? 'egal' : 'rate'; }
    const quand = g => g.finishedAt || g.createdAt || 0;
    // Une ronde peut-elle servir de référence? Terminée, complète, assez de doubles pour qu'un défi ait du sens
    function proposable(L, g, nom) {
      if (!g || g.status !== 'terminée' || !g.course) return null;
      const r = ronde(L, g, nom); if (!r.complete || r.doubles / r.trous < SEUIL) return null;
      return r;
    }
    // Figer le défi au moment où Samuel le présente
    function figer(L, g, nom, maintenant) {
      const r = proposable(L, g, nom); if (!r) return null;
      return { ref: g.id, refDate: quand(g), terrain: (g.course || {}).name || '', trous: r.trous, doubles: r.doubles,
        cible9: cible(r, 9), cible18: cible(r, 18), cree: maintenant, etat: 'ouvert' };
    }
    // Juger (ou rejuger) un défi avec les cartes du moment. Ne change jamais la référence.
    // Rend { defi (à garder si change), change, corrige, pasCompte : nombre de rondes jouées après où mon nom n'a pas été reconnu une seule fois }
    function juger(L, d, parties, nom) {
      if (!d || d.etat === 'abandonne' || d.etat === 'vu') return { defi: d, change: false, corrige: false, pasCompte: 0 };
      const apres = (parties || []).filter(g => g.id !== d.ref && g.course && (g.createdAt || 0) >= d.cree).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      let pasCompte = 0, juge = d.juge ? (parties || []).find(g => g.id === d.juge) : null;
      if (!juge) {
        for (const g of apres) {
          if (g.status !== 'terminée') continue;
          const r = ronde(L, g, nom);
          if (r.nom) { if (r.nom === 'double') pasCompte++; continue; }
          if (r.complete) { juge = g; break; }
        }
      }
      if (!juge) return { defi: d, change: false, corrige: false, pasCompte };
      const r = ronde(L, juge, nom);
      const n = { ...d, juge: juge.id, jugeDate: quand(juge) };
      if (r.nom || !r.complete) { n.etat = 'suspendu'; n.verdict = d.verdict || null; }
      else { n.etat = 'juge'; n.verdict = verdict(d, r); n.jugeTrous = r.trous; n.jugeDoubles = r.doubles; }
      const change = JSON.stringify(n) !== JSON.stringify(d);
      // Corrigé : un verdict existait déjà et il a changé (ou la carte a changé ses chiffres)
      const corrige = n.etat === 'juge' && !!d.verdict && d.etat === 'juge' && (n.verdict !== d.verdict || n.jugeDoubles !== d.jugeDoubles || n.jugeTrous !== d.jugeTrous);
      if (corrige) n.corrigeLe = Date.now();
      return { defi: n, change: change || corrige, corrige, pasCompte };
    }
    return { SEUIL, maLigne, ronde, cible, verdict, proposable, figer, juger };
  })();
