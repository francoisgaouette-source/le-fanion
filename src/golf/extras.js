  // =====================================================================
  // Extras pendant la partie (Snake, Junk et Bingo Bango Bongo) : sur le trou en cours, les roulés de chacun et les exploits à cocher ;
  // puis le bilan (qui a le serpent, les points, l'argent des extras). Les calculs sont dans logic.js (snakeState, junkCounts, bbbPoints, extrasGains).
  // =====================================================================
  function extrasHtml(g, h, owner) {
    const x = g.extras || {}; if (!x.snake && !x.junk && !x.bbb) return '';
    const e = (g.events || {})[h] || {}, par = L.holeInfo(g, h, 0).par, gains = L.extrasGains(g), s = L.snakeState(g), c = L.junkCounts(g), pts = L.bbbPoints(g), b3 = e.bbb || {};
    const lignes = g.players.map((pl, i) => {
      const pu = (e.putts || [])[i], j = (e.junk || {})[i] || [];
      return `<div class="ex-joueur"><b>${esc(pl.name.split(' ')[0])}${s.holder === i && x.snake ? ' <span class="ex-serpent" title="A le serpent">🐍</span>' : ''}</b>
        ${x.snake ? `<div class="ex-roules" aria-label="Roulés de ${esc(pl.name)}">${owner ? `<button type="button" data-ex-putt="${i}:-1" aria-label="Un roulé de moins">−</button>` : ''}<span>${pu == null ? '–' : pu} roulé${pu > 1 ? 's' : ''}</span>${owner ? `<button type="button" data-ex-putt="${i}:1" aria-label="Un roulé de plus">+</button>` : ''}</div>` : ''}
        ${x.junk ? `<div class="ex-junk">${Object.entries(L.JUNK).filter(([k]) => k !== 'greenie' || par === 3).map(([k, nom]) => `<button type="button" class="chip ${j.includes(k) ? '' : 'alt'}" ${owner ? `data-ex-junk="${i}:${k}"` : 'disabled'} aria-pressed="${j.includes(k)}">${nom}</button>`).join('')}</div>` : ''}
        ${x.bbb ? `<div class="ex-junk ex-bbb">${Object.entries(L.BBB).map(([k, nom]) => `<button type="button" class="chip ${b3[k] === i ? '' : 'alt'}" ${owner ? `data-ex-bbb="${i}:${k}"` : 'disabled'} aria-pressed="${b3[k] === i}">${nom}</button>`).join('')}</div>` : ''}</div>`;
    }).join('');
    const argent = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt$(Math.abs(v));
    return `<section class="card extras-carte"><h3>Extras · trou ${h}</h3>
      <p class="note">${x.snake ? `Snake : ${fmt$(x.snake)} par joueur.` : ''} ${x.junk ? `Junk : ${fmt$(x.junk)} par exploit, de chaque joueur. L’oiselet au brut se compte tout seul.` : ''} ${x.bbb ? `Bingo Bango Bongo : ${fmt$(x.bbb)} par point d’écart. Bingo : premier sur le vert ; Bango : le plus près du drapeau ; Bongo : premier dans le trou.` : ''}</p>
      <div class="ex-joueurs">${lignes}</div>
      <div class="ex-bilan">${x.snake ? `<p>${s.holder == null ? 'Personne n’a encore le serpent.' : `🐍 <b>${esc(g.players[s.holder].name)}</b> a le serpent (depuis le trou ${s.hole}). À la fin, qui a le serpent paie ${fmt$(x.snake)} à chacun.`}</p>` : ''}
        ${x.junk ? `<p>Junk : ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${c[i].total}`).join(' · ')}</p>` : ''}
        ${x.bbb ? `<p>Bingo Bango Bongo : ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${pts[i]} pt${pts[i] > 1 ? 's' : ''}`).join(' · ')}</p>` : ''}
        <p><b>Argent des extras :</b> ${g.players.map((pl, i) => `${esc(pl.name.split(' ')[0])} ${argent(gains[i].total)}`).join(' · ')}</p></div></section>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'game' || !S.game) return;
    const pb = e.target.closest('[data-ex-putt]'), jb = e.target.closest('[data-ex-junk]'), bb = e.target.closest('[data-ex-bbb]');
    if (!pb && !jb && !bb) return;
    const g = S.game, h = g.currentHole || 1;
    if (pb) { const [i, d] = pb.dataset.exPutt.split(':').map(Number), cur = ((g.events || {})[h] || {}).putts || []; const v = cur[i] == null ? (d > 0 ? 1 : 0) : cur[i] + d; commit([{ type: 'extra', hole: h, player: i, putts: Math.max(0, v) }], false); }
    if (jb) { const [i, k] = jb.dataset.exJunk.split(':'), on = jb.getAttribute('aria-pressed') !== 'true'; commit([{ type: 'extra', hole: h, player: +i, junk: k, on }], false); }
    if (bb) { const [i, k] = bb.dataset.exBbb.split(':'); commit([{ type: 'extra', hole: h, player: +i, bbb: k }], false); }
  });
