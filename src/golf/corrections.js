  // =====================================================================
  // Deux personnes corrigent la même carte (Francois, 10 décembre 2026). Rien n'est remplacé en silence :
  // - chaque score changé laisse une trace (g.corrections : qui, quand, avant, après), visible au bas de la carte ;
  // - avant d'envoyer la carte, on vérifie que personne d'autre ne l'a changée depuis notre copie (donnees.js, flush).
  //   Sinon les deux versions sont fusionnées trou par trou ; si les deux ont touché au même score, on demande lequel est bon.
  // =====================================================================
  const APPAREIL_ID = () => { let x = ls.get('fanion.appareil', ''); if (!x) { x = Math.random().toString(36).slice(2, 10); ls.set('fanion.appareil', x); } return x; };
  const memesJoueurs = (a, b) => JSON.stringify((a.players || []).map(p => L.norm(p.name))) === JSON.stringify((b.players || []).map(p => L.norm(p.name)));
  const cellulesDe = (...gs) => { const s = new Set(); gs.forEach(g => Object.keys((g && g.scores) || {}).forEach(h => ((g.scores[h]) || []).forEach((_, i) => s.add(h + ':' + i)))); return [...s].map(k => k.split(':').map(Number)); };
  const caseDe = (g, h, i) => { const v = ((g.scores || {})[h] || [])[i]; return v == null ? null : v; };
  // Les scores déjà inscrits qui viennent de changer : ajoutés à l'historique de la carte
  function noterCorrections(avant, g) {
    if (!avant || !memesJoueurs(avant, g)) return;
    const qui = monNomDans(g.groupId) || '', at = Date.now();
    const l = cellulesDe(avant, g).map(([h, i]) => ({ h, i, de: caseDe(avant, h, i), a: caseDe(g, h, i) })).filter(x => x.de != null && x.de !== x.a);
    if (l.length) g.corrections = (g.corrections || []).concat(l.map(x => ({ at, qui, h: x.h, nom: g.players[x.i].name, de: x.de, a: x.a }))).slice(-80);
  }
  // Fusion : base (notre point de départ), leur version (dans la base de données), la nôtre. Rend { g, conflits }
  function fusionnerCartes(base, eux, moi) {
    const J = x => JSON.stringify(x === undefined ? null : x), copie = x => JSON.parse(JSON.stringify(x)), g = copie(eux), conflits = [];
    // Qui a mis leur score : seulement si la dernière correction de ce joueur, à ce trou, donne ce score (sinon, ou si deux joueurs ont le même nom, personne n'est nommé)
    const auteur = (h, i, v) => { const nom = (eux.players[i] || {}).name, c = (eux.corrections || []).slice().reverse().find(x => x.h === h && x.nom === nom); return c && c.a === v && eux.players.filter(p => p.name === nom).length === 1 ? c.qui || '' : ''; };
    Object.keys(moi).forEach(k => { if (!['scores', 'events', 'corrections', 'updatedAt', 'appareil'].includes(k) && J(moi[k]) !== J(base[k])) g[k] = copie(moi[k]); });
    if (!memesJoueurs(eux, moi)) { g.players = copie(eux.players); g.teams = copie(eux.teams || null); return { g, conflits, joueurs: true }; }
    g.scores = copie(eux.scores || {});
    cellulesDe(base, eux, moi).forEach(([h, i]) => {
      const b = caseDe(base, h, i), e = caseDe(eux, h, i), m = caseDe(moi, h, i); if (m === b || m === e) return;
      if (e === b) { const r = g.scores[h] = (g.scores[h] || []).slice(); while (r.length < g.players.length) r.push(null); r[i] = m; }
      else conflits.push({ h, i, eux: e, moi: m, qui: auteur(h, i, e), sur: true });
    });
    g.events = copie(eux.events || {});
    Object.keys(moi.events || {}).forEach(h => { const b = (base.events || {})[h] || {}, m = moi.events[h] || {}; Object.keys(m).forEach(k => { if (J(m[k]) !== J(b[k])) (g.events[h] = g.events[h] || {})[k] = copie(m[k]); }); });
    const vus = new Set(); g.corrections = (eux.corrections || []).concat(moi.corrections || []).filter(x => { const k = [x.at, x.h, x.nom, x.a].join('|'); return !vus.has(k) && vus.add(k); }).sort((a, b) => a.at - b.at).slice(-80);
    if (!g.corrections.length) delete g.corrections;
    return { g, conflits };
  }
  // Notre premier envoi n'a jamais été confirmé : on ne sait pas d'où l'autre est parti. Ce qui est en ligne reste ; nos scores s'ajoutent
  // aux cases vides, et chaque score différent devient une question (dossier 68b8d28e)
  function baseInconnue(eux, moi) {
    const ev = {}; Object.keys(moi.events || {}).forEach(h => { const e = (eux.events || {})[h] || {}; ev[h] = {}; Object.keys(moi.events[h] || {}).forEach(k => { if (k in e) ev[h][k] = moi.events[h][k]; }); });
    return { ...moi, ownerUid: moi.ownerUid, scores: {}, events: ev };
  }
  // Les scores que la base a refusés : ceux qu'on a changés, et que la carte en ligne ne montre pas
  function scoresRefuses(base, eux, moi) {
    if (eux && !memesJoueurs(eux, moi)) return [];
    return cellulesDe(base, moi).filter(([h, i]) => { const m = caseDe(moi, h, i); return m != null && (!base || m !== caseDe(base, h, i)) && (!eux || m !== caseDe(eux, h, i)); }).map(([h, i]) => ({ h, i, moi: caseDe(moi, h, i) }));
  }
  // Le prénom à afficher. Un conflit gardé par une version d'avant (sans « sur ») peut nommer la mauvaise personne : on le recalcule avec
  // l'historique de la carte, sans toucher aux scores. Aucune preuve, ou deux joueurs du même nom : personne n'est nommé.
  function autreDuConflit(g, c) {
    if (c.sur) return c.qui || ''; const nom = (g.players[c.i] || {}).name; if (g.players.filter(p => p.name === nom).length !== 1) return '';
    return ((g.corrections || []).slice().reverse().find(x => x.h === c.h && x.nom === nom && x.a === c.eux) || {}).qui || '';
  }
  // Quand les deux ont touché au même score : une question, et les deux réponses
  function conflitsHtml(g) {
    const l = (ls.get(Store.cleFile('conflits'), {}) || {})[g.id] || [], refus = refusHtml(g); if (!l.length) return refus;
    return refus + `<section class="card conflit"><h2>Conflit de score</h2><p class="note">Quelqu’un d’autre a corrigé la carte en même temps que toi. Lequel est le bon?</p>
      ${l.map((c, k) => `<div class="conflit-l"><span><b>Trou ${c.h}</b> · ${esc((g.players[c.i] || {}).name || '')}</span><span class="row"><button class="btn small" type="button" data-conflit="${k}|moi">${c.moi == null ? 'Rien' : c.moi} (le tien)</button><button class="btn ghost small" type="button" data-conflit="${k}|eux">${c.eux == null ? 'Rien' : c.eux} (${esc(prenomDe(autreDuConflit(g, c)) || 'en ligne')})</button></span></div>`).join('')}</section>`;
  }
  // « Non enregistré » reste sur la carte et à l'Accueil jusqu'à ce que la personne le ferme (dossier 68b8d28e). Rangé par compte.
  const refusDe = () => ls.get(Store.cleFile('refus'), {}) || {};
  // Effacée en ligne par quelqu'un d'autre pendant que nos scores attendaient : elle ne revient que si la personne le demande
  const effaceesDe = () => Object.keys(ls.get(Store.cleFile('file'), {}) || {}).filter(id => ls.get(Store.cleFile('file'), {})[id].effacee);
  // Les scores en attente, nommés avant le choix : « Laisser » les perd pour de bon (ChatGPT, dossier af873560)
  function scoresEnAttente(g, base) {
    const l = [];
    for (const h of Object.keys(g.scores || {})) (g.players || []).forEach((p, i) => { const v = caseDe(g, h, i); if (v !== (base ? caseDe(base, h, i) : null)) l.push({ h: +h, nom: p.name || '', v }); });
    return l.sort((a, b) => a.h - b.h);
  }
  function effaceeHtml(id) {
    const g = ls.get(Store.cleFile('file'), {})[id], l = scoresEnAttente(g, (ls.get(Store.cleFile('depart'), {}) || {})[id]);
    const ou = [g.course && g.course.name, g.createdAt && new Date(g.createdAt).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })].filter(Boolean).join(', ');
    return `<section class="card conflit" role="status"><h2>Partie effacée</h2>${ou ? `<p><b>${esc(ou)}</b></p>` : ''}<p class="note">Quelqu’un a effacé cette partie. ${l.length ? (l.length > 1 ? 'Ces scores ne sont' : 'Ce score n’est') + ' plus que sur cet appareil :' : 'Tes derniers changements ne sont plus que sur cet appareil.'}</p>
      ${l.map(x => `<div class="conflit-l"><span><b>Trou ${x.h}</b> · ${esc(x.nom)}</span><span>${x.v == null ? 'score enlevé' : x.v}</span></div>`).join('')}
      <p class="note">« Remettre » ramène la partie pour tout le monde. « Laisser » efface ${l.length > 1 ? 'ces scores' : l.length ? 'ce score' : 'ces changements'} pour de bon.</p>
      <div class="row"><button class="btn small" type="button" data-effacee-remettre="${esc(id)}" data-vu="${esc(String(g.updatedAt))}">Remettre</button><button class="btn ghost small" type="button" data-effacee-laisser="${esc(id)}" data-vu="${esc(String(g.updatedAt))}">Laisser</button></div></section>`;
  }
  function refusHtml(g) {
    if (effaceesDe().includes(g.id)) return effaceeHtml(g.id);
    const r = refusDe()[g.id]; if (!r) return '';
    const l = (r.scores || []).filter(x => g.players[x.i]);
    return `<section class="card conflit" role="status"><h2>Score non enregistré</h2>${l.map(x => { const v = caseDe(g, x.h, x.i); return `<div class="conflit-l"><span><b>Trou ${x.h}</b> · ${esc(g.players[x.i].name || '')}</span><span>Ton ${x.moi} n’a pas été enregistré. ${v == null ? 'La carte n’a pas de score.' : v === x.moi ? `La carte montre maintenant ${v}.` : `La carte montre ${v}.`}</span></div>`; }).join('')}
      <p class="note">${l.length ? '' : 'Tes derniers changements n’ont pas été enregistrés. '}${isOwner() ? '' : 'Quelqu’un d’autre est responsable de cette carte. Pour corriger, touche « Diriger » ou parle-lui.'}</p>
      <div class="row"><button class="btn ghost small" type="button" data-refus-fermer="${esc(g.id)}">Fermer</button></div></section>`;
  }
  function refusAccueil() {
    if (Store.needLogin) return '';
    return effaceesDe().map(effaceeHtml).join('') + Object.keys(refusDe()).map(id => `<section class="card conflit" role="status"><h2>Score non enregistré</h2><p class="note">Un score n’a pas pu être enregistré.</p>
      <div class="row">${id === 'acces' ? '' : `<button class="btn small" type="button" data-refus-voir="${esc(id)}">Voir</button>`}<button class="btn ghost small" type="button" data-refus-fermer="${esc(id)}">Fermer</button></div></section>`).join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-refus-fermer],[data-refus-voir]'); if (!b) return;
    if (b.dataset.refusVoir) return openGame(b.dataset.refusVoir);
    const t = refusDe(); delete t[b.dataset.refusFermer]; ls.set(Store.cleFile('refus'), t); render();
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-effacee-remettre],[data-effacee-laisser]'); if (!b) return;
    const id = b.dataset.effaceeRemettre || b.dataset.effaceeLaisser, oui = !!b.dataset.effaceeRemettre; b.disabled = true;
    if (!await Store.choisirEffacee(id, oui, b.dataset.vu)) {
      if (effaceesDe().includes(id)) toast('Cette partie a changé. Regarde l’avis avant de choisir.');
      else {   // l'autre onglet a déjà répondu : rien n'est refait ; laissée, sa carte se ferme ici aussi
        toast('Ton choix est déjà fait.');
        if ((ls.get(Store.cleFile('laissees'), {}) || {})[id] && !Store.pending(id)) { if (S.historyList) S.historyList = S.historyList.filter(x => x.id !== id); if (S.game && S.game.id === id) { go('home'); S.game = null; } }
      }
      return render();
    }
    if (oui) { render(); return Store.listGames().then(l => { S.historyList = l; render(); }).catch(() => {}); }
    if (ls.get('pelland.lastGame', null) === id) { ls.set('pelland.lastGame', null); ls.set('pelland.lastGameInfo', null); }
    if (S.historyList) S.historyList = S.historyList.filter(x => x.id !== id);
    go('home'); if (S.game && S.game.id === id) S.game = null; render();
  });
  function correctionsHtml(g) {
    const l = (g.corrections || []).slice().reverse(); if (!l.length) return '';
    return `<details class="card corrections"><summary>Historique des corrections (${l.length})</summary><ul>${l.map(c => `<li><b>Trou ${c.h}, ${esc(c.nom)}</b> : ${c.de} → ${c.a == null ? 'effacé' : c.a}<small>${esc(prenomDe(c.qui) || 'Quelqu’un')}, ${esc(new Date(c.at).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</small></li>`).join('')}</ul></details>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-conflit]'); if (!b || !S.game) return;
    const [k, quoi] = b.dataset.conflit.split('|'), t = ls.get(Store.cleFile('conflits'), {}) || {}, l = t[S.game.id] || [], c = l[+k]; if (!c) return;
    l.splice(+k, 1); if (l.length) t[S.game.id] = l; else delete t[S.game.id]; ls.set(Store.cleFile('conflits'), t);
    if (quoi === 'moi') { const ng = JSON.parse(JSON.stringify(S.game)), r = ng.scores[c.h] = (ng.scores[c.h] || []).slice(); while (r.length < ng.players.length) r.push(null); r[c.i] = c.moi; S.game = ng; Store.saveGame(ng); }
    render();
  });
