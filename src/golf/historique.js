  // ---------------- Historique ----------------
  let historyCache = null;
  function vHistory() {
    const live = S.view === 'live';
    // Comme la maquette : sur ordinateur, la barre du haut dit « Résultats · Parties » (au téléphone, seulement l'onglet)
    const nomTab = S.histTab === 'tout' ? '' : (S.histTab || 'parties') === 'comps' ? 'Compétitions' : 'Parties';
    $('#barTitle').textContent = !nomTab ? 'Résultats' : nomTab === 'Compétitions' ? nomTab : matchMedia('(min-width: 1100px)').matches ? 'Résultats · ' + nomTab : nomTab;
    if (S.compList == null && !S.compLoading) { S.compLoading = true; Store.listComps().then(l => { S.compList = l; S.compLoading = false; if (['history', 'live'].includes(S.view)) render(); }).catch(() => { S.compList = []; S.compLoading = false; }); }
    if (S.historyList == null) { Store.listGames().then(l => { S.historyList = l; Store.listPresence(l.map(g => g.id)).then(m => { S.presAll = m; if (S.view === 'live') render(); }); if (S.view === 'history' || S.view === 'live') render(); }).catch(e => toast(e.message)); return '<p class="note">Chargement…</p>'; }
    const choixType = `<div class="seg hist-seg hist-type">${[['tout', 'Tout'], ['parties', 'Parties'], ['comps', 'Compétitions'], ['argent', 'Argent']].map(([k, t]) => `<button type="button" data-histtab="${k}" aria-pressed="${(S.histTab || 'parties') === k}"><b>${t}</b></button>`).join('')}</div>`;
    if (S.histTab === 'tout') return resultatsTout();   // Résultats : tout sur la page, sans choix au-dessus (Francois)
    const list = S.historyList.filter(g => live ? g.status !== 'terminée' : g.status === 'terminée');
    // Parties et Compétitions sont dans le menu ; ici, les onglets En cours / Terminés (demande de Francois, 4 décembre 2026)
    // Téléphone et iPad (sans menu de gauche) : on garde le choix Parties / Compétitions au-dessus
    return choixType
      + `<div class="seg hist-seg">${[['live', 'En cours'], ['history', 'Terminés']].map(([k, t]) => `<button type="button" data-histvue="${k}" aria-pressed="${S.view === k}"><b>${t}</b></button>`).join('')}</div>`
      + ((S.histTab || 'parties') === 'comps' && canOrganize() ? '<div class="row res-org"><button class="btn small" type="button" data-go-comporg>＋ Organiser une compétition</button></div>' : '')
      + ((S.histTab || 'parties') === 'comps' ? (live ? compsEnCours() : compsPlayed()) : gamesPlayed(list, live));
  }
  document.addEventListener('click', e => {
    if (!['history', 'live'].includes(S.view) || !e.target.closest) return;
    const ty = e.target.closest('[data-histtab]'); if (ty) { if (ty.dataset.histtab === 'argent') go('argent'); else { S.histTab = ty.dataset.histtab; render(); } return; }
    const t = e.target.closest('[data-histvue]'); if (t) { if (S.view !== t.dataset.histvue) go(t.dataset.histvue, { histTab: S.histTab || 'parties' }); return; }
    if (e.target.closest('[data-go-comporg]')) { go('compOrg'); return; }   // sans sous-menu, on organise depuis la page
    const c = e.target.closest('[data-comp]'); if (c) openComp(c.dataset.comp);
  });
  // Résultats, la page d'ensemble (demande de Francois, 6 décembre 2026) : en haut les parties, en bas les compétitions,
  // chacune avec son statut « En cours » ou « Terminée ». Les choix Parties / Compétitions du menu restent pour filtrer.
  function resultatsTout() {
    const parties = S.historyList.slice().sort((a, b) => (a.status === 'terminée') - (b.status === 'terminée') || (b.createdAt || 0) - (a.createdAt || 0));
    const from = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const fin = c => [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    const enCours = c => fin(c) >= from || (c.format === 'tableau' && !(tbBrackets(c).main.champion));
    const fmtName = f => (COMP_INFO.find(x => x.f === (f || 'match')) || {}).name || '';
    const jourC = d => d ? new Date(d + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const comps = S.compList == null ? null : S.compList.slice().sort((a, b) => enCours(b) - enCours(a) || (b.date || '').localeCompare(a.date || ''));
    return `<h2 class="res-titre">Parties <small>${parties.length}</small></h2>
      ${parties.length ? gamesPlayed(parties, true) : '<p class="note">Aucune partie pour l’instant. Une partie apparaît ici dès sa création.</p>'}
      <h2 class="res-titre">Compétitions <small>${comps ? comps.length : ''}</small></h2>
      ${comps == null ? '<p class="note">Chargement…</p>' : !comps.length ? '<p class="note">Aucune compétition pour l’instant.</p>'
        : `<div class="list">${comps.map(c => `<div class="item hist ${enCours(c) ? '' : 'done'}"><button class="hist-open" data-comp="${esc(c.id)}" type="button"><b>${esc(jourC(c.date))} · ${esc(((c.course || {}).name || '').replace(/^Club de golf /i, ''))}</b>
        <span><span class="hist-st">${enCours(c) ? 'En cours' : 'Terminée'}</span> ${esc(c.name)} · ${esc(fmtName(c.format))}</span></button></div>`).join('')}</div>`}`;
  }
  // Compétitions jouées : celles dont la date est passée (avant hier ; hier et aujourd'hui restent « en cours »)
  function compsPlayed() {
    if (S.compList == null) return '<p class="note">Chargement…</p>';
    const from = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const l = S.compList.filter(c => c.date && c.date < from).sort((a, b) => b.date.localeCompare(a.date));
    if (!l.length) return '<section class="card"><h2>Aucune compétition jouée</h2><p class="note">Une compétition apparaît ici le surlendemain de sa date, avec son classement final.</p></section>';
    const fmtName = f => (COMP_INFO.find(x => x.f === (f || 'match')) || {}).name || '';
    return `<div class="list">${l.map(c => `<button class="item" data-comp="${esc(c.id)}"><b>${esc(c.name)}</b><span>${esc(new Date(c.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(fmtName(c.format))} · ${esc((c.course || {}).name || '')} · ${(c.teams || []).length} équipes</span></button>`).join('')}</div>`;
  }
  function gamesPlayed(list, live) {
    if (!list.length) return live
      ? '<section class="card"><h2>Aucune partie en cours</h2><p class="note">Les parties apparaissent ici dès leur création, jusqu’à ce que le responsable les termine.</p></section>'
      : '<section class="card"><h2>Aucune partie terminée</h2><p class="note">Une partie apparaît ici quand le responsable touche « Terminer la partie ».</p></section>';
    return `<div class="list">${list.map(g => {
      const d = new Date(g.createdAt);
      const played = Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
      let res;
      if (isAlt(g)) { const t = neufGains(g), mx = Math.max(...t); res = `${gameName(g)} · ${g.players.filter((p, i) => t[i] === mx).map(p => p.name.split(' ')[0]).join(', ')} ${mx > 0 ? '+' + fmt$(mx) : ''}`; }
      else { const t = L.teamPoints(g).tot; res = t[0] === t[1] ? 'égalité' : `${L.TEAMS[t[0] > t[1] ? 0 : 1]} +${Math.abs(t[0] - t[1])}`; }
      const mine = Store.mode !== 'cloud' || !!Store.email;
      const done = g.status === 'terminée';
      // Comme la maquette : ce que j'ai gagné ou perdu dans la partie, à côté (le jeu et les extras)
      const moi = [monNomDans(g.groupId), ls.get('pelland.me', '')].filter(Boolean).map(L.norm), k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || '')));
      const m = k < 0 || !played ? null : Math.round((gainsPartie(g)[k] || 0) * 100) / 100;
      const gain = m == null ? '' : `<b class="hist-gain ${m > 0 ? 'plus' : m < 0 ? 'moins' : ''}" title="${done ? 'Ce que vous avez gagné ou perdu' : 'Pour l’instant'}">${m > 0 ? '+' : m < 0 ? '−' : ''}${fmt$(Math.abs(m))}</b>`;
      return `<div class="item hist ${done ? 'done' : ''}"><button class="hist-open" data-open="${esc(g.id)}" type="button"><b>${d.toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} · ${esc(g.course.name.replace(/^Club de golf /i, ''))}</b>
        <span><span class="hist-st">${done ? 'Terminée' : 'En cours'}</span>${!done && S.presAll && S.presAll[g.id] ? ` ✓ ${Object.values(S.presAll[g.id]).filter(x => x && x.ok).length}/4 ·` : ''} ${g.players.map(p => esc(p.name)).join(', ')} · ${played}/18 trous · ${res}</span></button>${gain}
        ${mine ? (S.confirmDelGame === g.id
          ? `<span class="row"><button class="btn small" data-delgame="${esc(g.id)}" type="button" style="background:var(--red)">Effacer</button><button class="btn ghost small" data-canceldelgame type="button">Annuler</button></span>`
          : `<button class="btn ghost small" data-askdelgame="${esc(g.id)}" type="button">Effacer</button>`) : ''}</div>`;
    }).join('')}</div>`;
  }
