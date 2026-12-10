  // =====================================================================
  // Le bilan d'une partie (Francois, 10 décembre 2026) : le trou décisif et un fait personnel dans « Le 19e trou »,
  // et, avant le premier trou, Samuel qui explique le jeu et les coups reçus. Rien n'est enregistré : tout se calcule.
  // =====================================================================
  const normGang = n => L.norm(String(n || ''));
  const prenomDe = n => String(n || '').trim().split(/\s+/)[0] || '';
  const mesNoms = gid => [typeof monNomDans === 'function' ? monNomDans(gid) : '', ls.get('pelland.me', '')].filter(Boolean).map(normGang);
  const moiDans = g => { const m = mesNoms(g.groupId); return (g.players || []).findIndex(p => m.includes(normGang(p.name))); };
  const listeFr = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];

  // Les deux (ou plusieurs) camps d'une partie et leurs points, trou par trou. Pas de jeu : le net, moins il y en a mieux c'est.
  function campsPartie(g) {
    const n = (g.players || []).length, f = L.formatOf(g), sansJeu = g.custom && g.custom.id === 'sansjeu', [h0, h1] = L.holeRange(g);
    const solo = g.players.map((_, i) => [i]), trous = [];
    if (sansJeu || n < 2) {
      for (let h = h0; h <= h1; h++) { const v = g.players.map((p, i) => { const s = L.getScore(g, h, i), x = L.holeInfo(g, h, i); return s == null ? null : -(s - L.strokesOnHole(p.strokes, x.si)); }); if (v.every(x => x != null)) trous.push({ h, v }); }
      return { camps: solo, trous };
    }
    if (f === 'pelland' && n === 4) { for (let h = h0; h <= h1; h++) { const t = L.holeTotal(g, h); if (t) trous.push({ h, v: t.slice() }); } return { camps: L.getTeams(g), trous }; }
    const equipes = (['bestball', 'match', 'nassau', 'vegas'].includes(f) || (f === 'perso' && (g.custom || {}).mode === 'equipes')) && (n === 4 || n === 2);
    const camps = equipes ? L.getTeams(g) : solo, r = L.altHoles(g), fin = f === 'match' ? L.matchStatus(g).decidedAt : 0;
    for (let h = h0; h <= h1 && !(fin && h > fin); h++) if (r[h] && r[h].pts) trous.push({ h, v: camps.map(c => r[h].pts[c[0]] || 0) });
    return { camps, trous };
  }
  // Le camp gagnant et son avance après chaque trou (sur le meilleur des autres) ; null s'il n'y a pas de gagnant
  function coursePartie(g) {
    const { camps, trous } = campsPartie(g); if (trous.length < 3 || camps.length < 2) return null;
    const cum = camps.map(() => 0), suite = trous.map(t => { t.v.forEach((x, i) => { cum[i] += x; }); return { h: t.h, cum: cum.slice() }; });
    const max = Math.max(...cum), w = cum.indexOf(max); if (cum.filter(x => x === max).length > 1) return null;
    return { camp: camps[w], suite: suite.map(x => ({ h: x.h, avance: x.cum[w] - Math.max(...x.cum.filter((_, i) => i !== w)) })) };
  }
  // Le trou décisif : celui où le gagnant prend les devants pour de bon ; mené du début à la fin : celui où il creuse le plus l'écart
  function trouDecisif(g) {
    const c = coursePartie(g); if (!c) return null;
    let k = 0; c.suite.forEach((x, i) => { if (x.avance <= 0) k = i + 1; });
    if (k > 0 && k < c.suite.length) return { h: c.suite[k].h, camp: c.camp, quoi: 'devant' };
    let m = 0, gain = 0; c.suite.forEach((x, i) => { const d = x.avance - (i ? c.suite[i - 1].avance : 0); if (d > gain) { gain = d; m = i; } });
    return gain > 0 ? { h: c.suite[m].h, camp: c.camp, quoi: 'ecart' } : null;
  }
  function texteDecisif(g, neutre) {
    let d = null; try { d = trouDecisif(g); } catch (e) { } if (!d) return '';
    const moi = neutre ? -1 : moiDans(g), noms = d.camp.map(i => i === moi ? 'toi' : prenomDe(g.players[i].name)), seulMoi = d.camp.length === 1 && d.camp[0] === moi;
    const qui = seulMoi ? 'tu' : listeFr(noms), pl = d.camp.length > 1, avecMoi = pl && d.camp.includes(moi);
    if (d.quoi === 'devant') return `Le trou décisif : le ${d.h}. ${seulMoi ? 'Tu prends' : avecMoi ? qui[0].toUpperCase() + qui.slice(1) + ' prenez' : qui + (pl ? ' prennent' : ' prend')} les devants pour de bon.`;
    return `Le trou décisif : le ${d.h}. ${seulMoi ? 'Tu creuses' : avecMoi ? qui[0].toUpperCase() + qui.slice(1) + ' creusez' : qui + (pl ? ' creusent' : ' creuse')} l’écart.`;
  }
  const texteDecisifPour = g => texteDecisif(g, true);   // pour le texto : sans « toi »
  // La somme des coups d'un joueur du trou a au trou b (null s'il manque un trou)
  function sommeTrous(g, i, a, b) { let s = 0; for (let h = a; h <= b; h++) { const v = L.getScore(g, h, i); if (v == null) return null; s += v; } return s; }
  function oiseletsDe(g, i) { let n = 0; const [a, b] = L.holeRange(g); for (let h = a; h <= b; h++) { const v = L.getScore(g, h, i); if (v != null && v < L.holeInfo(g, h, i).par) n++; } return n; }
  const anneeDe = g => new Date(g.createdAt || g.finishedAt || 0).getFullYear();
  // Le duel entre deux joueurs, au net, dans les parties où les deux ont joué les mêmes trous
  function duel(parties, a, b) {
    const d = { a: 0, b: 0, egal: 0, n: 0 };
    parties.forEach(g => { const i = g.players.findIndex(p => normGang(p.name) === normGang(a)), j = g.players.findIndex(p => normGang(p.name) === normGang(b)); if (i < 0 || j < 0) return;
      const x = L.totals(g, i), y = L.totals(g, j); if (x.played < 9 || x.played !== y.played) return; d.n++; if (x.net < y.net) d.a++; else if (y.net < x.net) d.b++; else d.egal++; });
    return d;
  }
  // Un fait sur moi dans cette partie, comparé à mes parties de la même année
  function faitPersonnel(g, parties) {
    const i = moiDans(g); if (i < 0) return '';
    const avant = (parties || []).filter(x => x.id !== g.id && x.status === 'terminée' && x.course && anneeDe(x) === anneeDe(g) && (x.createdAt || 0) < (g.createdAt || 0)).map(x => ({ g: x, i: moiDans(x) })).filter(x => x.i >= 0);
    const t = L.totals(g, i), comp = avant.filter(x => L.totals(x.g, x.i).played === t.played);
    const record = (val, f, sens = -1) => { if (val == null) return false; const l = avant.map(x => f(x.g, x.i)).filter(v => v != null); return l.length >= 2 && l.every(v => sens < 0 ? val < v : val > v); };
    if (t.played >= 9 && comp.length >= 2 && comp.every(x => L.totals(x.g, x.i).netToPar > t.netToPar)) return `Ta meilleure ronde de la saison : ${t.gross} coups (${signeNet(t.netToPar)} au net).`;
    const ret = sommeTrous(g, i, 10, 18), all = sommeTrous(g, i, 1, 9);
    if (record(ret, (x, k) => sommeTrous(x, k, 10, 18))) return `Ton meilleur neuf de retour de la saison : ${ret}.`;
    if (record(all, (x, k) => sommeTrous(x, k, 1, 9))) return `Ton meilleur neuf d’aller de la saison : ${all}.`;
    const o = oiseletsDe(g, i); if (o && record(o, oiseletsDe, 1)) return `${o} oiselet${o > 1 ? 's' : ''} : ta meilleure récolte de la saison.`;
    const saison = avant.map(x => x.g).concat([g]);
    const r = g.players.map((p, j) => j).filter(j => j !== i).map(j => ({ nom: g.players[j].name, d: duel(saison, g.players[i].name, g.players[j].name) })).filter(x => x.d.n >= 2).sort((x, y) => y.d.n - x.d.n || Math.abs(x.d.a - x.d.b) - Math.abs(y.d.a - y.d.b))[0];
    if (r) return r.d.a === r.d.b ? `Contre ${prenomDe(r.nom)} cette saison : vous êtes à ${r.d.a}–${r.d.b}.` : r.d.a > r.d.b ? `Contre ${prenomDe(r.nom)} cette saison, tu mènes ${r.d.a}–${r.d.b}.` : `Contre ${prenomDe(r.nom)} cette saison, tu tires de l’arrière ${r.d.a}–${r.d.b}.`;
    return o ? `Tu as fait ${o} oiselet${o > 1 ? 's' : ''}.` : '';
  }
  const signeNet = n => n === 0 ? 'la normale' : (n > 0 ? '+' : '−') + Math.abs(n);

  // ---------- Avant le premier trou : Samuel explique ----------
  const BUT_JEU = {
    pelland: 'Deux contre deux. À chaque trou, le plus bas score net donne 2 points à son équipe, et le plus haut en donne 2 aux autres.',
    neuf: 'Chaque trou vaut 9 points, au net : 5 au meilleur, 3 au deuxième, 1 au troisième. Les égalités se partagent.',
    bestball: 'Deux contre deux. À chaque trou, seul le meilleur score net de chaque équipe compte.',
    match: 'Un trou à la fois : le plus bas score net gagne le trou. Celui qui gagne le plus de trous gagne le match.',
    nassau: 'Trois paris en un : l’aller, le retour et le total. Le plus bas score net de chaque camp gagne le trou.',
    vegas: 'Deux contre deux. Les deux scores nets de l’équipe forment un nombre (4 et 5 font 45) : le plus petit gagne l’écart. Un oiselet renverse le nombre des autres.',
    wolf: 'À tour de rôle, un joueur est le loup : il choisit un partenaire, ou joue seul contre tous pour plus de points.',
    sixes: 'Deux contre deux, mais on change de partenaire à chaque tiers de la partie.',
    skins: 'À chaque trou, le meilleur score net, s’il est seul, gagne le skin. Une égalité le reporte au trou suivant.',
  };
  function coupsDe(g, i) { const [a, b] = L.holeRange(g), l = []; for (let h = a; h <= b; h++) { const k = L.strokesOnHole(g.players[i].strokes, g.course.holes[h - 1].si); if (k) l.push({ h, k }); } return l; }
  function expliqueCoups(g, i, toi) {
    const l = coupsDe(g, i), [a, b] = L.holeRange(g), n = b - a + 1, S1 = toi ? 'Tu' : prenomDe(g.players[i].name), r = toi ? 'reçois' : 'reçoit', rd = toi ? 'redonnes' : 'redonne';
    if (!l.length) return `${S1} ne ${r} aucun coup : ${toi ? 'ton' : 'son'} score compte tel quel.`;
    const plus = l.filter(x => x.k > 0), moins = l.filter(x => x.k < 0), p = [];
    if (plus.length) {
      const base = Math.min(...plus.map(x => x.k)), forts = plus.filter(x => x.k > base), c = k => k > 1 ? `${k} coups` : 'un coup';
      const ou = plus.length === n ? 'à tous les trous' : plus.length > 9 ? `partout sauf ${listeFr(Array.from({ length: n }, (_, k) => a + k).filter(h => !plus.some(x => x.h === h)).map(h => 'au ' + h))}` : plus.length === 1 ? `au trou ${plus[0].h}` : `aux trous ${listeFr(plus.map(x => x.h))}`;
      p.push(`${S1} ${r} ${c(base)} ${ou}${forts.length ? ` (${c(forts[0].k)} ${forts.length > 1 ? 'aux trous ' + listeFr(forts.map(x => x.h)) : 'au ' + forts[0].h})` : ''}.`);
      const x = plus[0], brut = L.holeInfo(g, x.h, i).par + 1;
      if (toi) p.push(`Par exemple, au ${x.h}, un ${brut} pour toi compte comme un ${brut - x.k}.`);
    }
    if (moins.length) p.push(`${S1} ${rd} un coup ${moins.length > 1 ? 'aux trous ' + listeFr(moins.map(x => x.h)) : 'au trou ' + moins[0].h}.`);
    return p.join(' ');
  }
  // Ce que ça change : les trous où je reçois un coup et aucun adversaire
  function avantageDe(g, i) {
    const { camps } = campsPartie(g), mien = camps.find(c => c.includes(i)) || [i], autres = g.players.map((_, j) => j).filter(j => !mien.includes(j));
    const bons = coupsDe(g, i).filter(x => x.k > 0 && autres.every(j => L.strokesOnHole(g.players[j].strokes, g.course.holes[x.h - 1].si) < x.k)).map(x => x.h);
    return bons.length && bons.length <= 9 ? `Ta chance : ${bons.length > 1 ? 'les trous ' + listeFr(bons) : 'le trou ' + bons[0]}, où tu reçois un coup de plus que tes adversaires.` : '';
  }
  function avantPartie(g) {
    if (!g || !g.course || g.status === 'terminée' || Object.values(g.scores || {}).some(r => (r || []).some(v => v != null))) return '';
    if ((ls.get('fanion.compris', []) || []).includes(g.id)) return '';
    const i = moiDans(g), f = L.formatOf(g), sansJeu = g.custom && g.custom.id === 'sansjeu';
    let equipe = ''; if (i >= 0 && !sansJeu) { const { camps } = campsPartie(g), m = camps.find(c => c.includes(i)); if (m && m.length > 1) equipe = `Tu joues avec ${listeFr(m.filter(j => j !== i).map(j => prenomDe(g.players[j].name)))}, contre ${listeFr(g.players.map((_, j) => j).filter(j => !m.includes(j)).map(j => prenomDe(g.players[j].name)))}.`; }
    const but = sansJeu ? 'Pas de jeu aujourd’hui : on compte les coups, au brut et au net.' : f === 'perso' ? persoLines(g.custom).join(' ') : BUT_JEU[f] || '';
    const autres = g.players.map((_, j) => j).filter(j => j !== i);
    return `<section class="card avant-partie"><div class="avp-tete"><img src="samuel.webp" alt="" width="44" height="44"><div><span class="r19-etiq">Avant le premier trou</span><h2>${esc(sansJeu ? 'On compte les coups' : gameName(g))}</h2></div></div>
      <p>${esc(but)} ${esc(equipe)}</p>
      ${i >= 0 ? `<p><b>Pour toi.</b> ${esc(expliqueCoups(g, i, true))} ${esc(avantageDe(g, i))}</p>` : ''}
      <details${i < 0 ? ' open' : ''}><summary>Les coups de chacun</summary><ul class="avp-coups">${autres.map(j => `<li>${esc(expliqueCoups(g, j, false))}</li>`).join('')}</ul></details>
      <div class="row"><button class="btn small" type="button" data-compris="${esc(g.id)}">Compris</button></div></section>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-compris]'); if (!b) return; ls.set('fanion.compris', [b.dataset.compris].concat(ls.get('fanion.compris', []) || []).slice(0, 60)); render(); });
