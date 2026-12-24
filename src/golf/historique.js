  // ---------------- Historique ----------------
  let historyCache = null;
  function vHistory() {
    const live = S.view === 'live';
    // Comme la maquette : sur ordinateur, la barre du haut dit « Résultats · Parties » (au téléphone, seulement l'onglet)
    const nomTab = S.histTab === 'tout' ? '' : (S.histTab || 'parties') === 'comps' ? 'Compétition' : 'Partie';
    $('#barTitle').textContent = !nomTab ? 'Résultat' : nomTab === 'Compétition' ? nomTab : matchMedia('(min-width: 1100px)').matches ? 'Résultat · ' + nomTab : nomTab;
    if (S.compList == null && !S.compLoading) { S.compLoading = true; Store.listComps().then(l => { S.compList = l; S.compLoading = false; if (['history', 'live'].includes(S.view)) render(); }).catch(() => { S.compList = []; S.compLoading = false; }); }
    if (S.historyList == null) { Store.listGames().then(l => { S.historyList = l; Store.listPresence(l.map(g => g.id)).then(m => { S.presAll = m; if (S.view === 'live') render(); }); if (S.view === 'history' || S.view === 'live') render(); }).catch(e => toast(e.message)); return '<p class="note">Chargement…</p>'; }
    const choixType = `<div class="seg hist-seg hist-type">${[['tout', 'Tout'], ['parties', 'Partie'], ['comps', 'Compétition'], ['argent', 'Argent']].map(([k, t]) => `<button type="button" data-histtab="${k}" aria-pressed="${(S.histTab || 'parties') === k}"><b>${t}</b></button>`).join('')}</div>`;
    if (S.histTab === 'tout') return resultatsTout();
    if (S.histTab === 'comps') return competitionsPage();   // Compétitions, au design « Mes rondes » (7 décembre 2026)   // Résultats : tout sur la page, sans choix au-dessus (Francois)
    const list = S.historyList.filter(g => live ? g.status !== 'terminée' : g.status === 'terminée');
    // Parties et Compétitions sont dans le menu ; ici, les onglets En cours / Terminés (demande de Francois, 4 décembre 2026)
    // Téléphone et iPad (sans menu de gauche) : on garde le choix Parties / Compétitions au-dessus
    return choixType
      + `<div class="seg hist-seg">${[['live', 'En cours'], ['history', 'Terminé']].map(([k, t]) => `<button type="button" data-histvue="${k}" aria-pressed="${S.view === k}"><b>${t}</b></button>`).join('')}</div>`
      + ((S.histTab || 'parties') === 'comps' && canOrganize() ? '<div class="row res-org"><button class="btn small" type="button" data-go-comporg>＋ Créer</button></div>'
        : (S.histTab || 'parties') === 'comps' && boutonOrg('x') ? `<div class="row res-org">${boutonOrg('＋ Créer')}</div>` : '')
      + ((S.histTab || 'parties') === 'comps' ? (live ? compsEnCours() : compsPlayed()) : gamesPlayed(list, live));
  }
  document.addEventListener('click', e => {
    if (!['history', 'live'].includes(S.view) || !e.target.closest) return;
    const ty = e.target.closest('[data-histtab]'); if (ty) { if (ty.dataset.histtab === 'argent') go('argent'); else { S.histTab = ty.dataset.histtab; render(); } return; }
    const t = e.target.closest('[data-histvue]'); if (t) { if (S.view !== t.dataset.histvue) go(t.dataset.histvue, { histTab: S.histTab || 'parties' }); return; }
    if (e.target.closest('[data-go-comporg]')) { nouvelleInvitation(true); window.scrollTo(0, 0); return; }   // on reste dans Compétition : le formulaire s'ouvre ici (Francois, 8 décembre 2026)   // le même formulaire que « Créer une ronde »   // sans sous-menu, on organise depuis la page
    const c = e.target.closest('[data-comp]'); if (c) openComp(c.dataset.comp);
  });
  // Résultats, la page d'ensemble (demande de Francois, 6 décembre 2026) : en haut les parties, en bas les compétitions,
  // chacune avec son statut « En cours » ou « Terminée ». Les choix Parties / Compétitions du menu restent pour filtrer.
  function competitionsPage() {
    $('#barTitle').textContent = 'Compétition';
    if (S.orgDraft && S.orgDraft.comp && canOrganize()) return mrTete('Compétition', 'Une nouvelle compétition : le format, le terrain, la date et qui inviter.', '') + avecLigue(formulaireHtml(S.orgDraft));   // le même formulaire que la ronde, sans quitter Compétition
    if (S.compList == null) return mrTete('Compétition', 'Chargement…', '');
    const l = S.compList.slice(), par = k => l.filter(c => etatComp(c) === k);
    const avenir = par('avenir').sort((a, b) => (a.date || '').localeCompare(b.date || '')), encours = par('encours'), finies = par('fini').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const lig = k => etatLigue() === k ? { n: 1, h: carteLigue(k) } : { n: 0, h: '' };   // la ligue du groupe, comme une compétition (ligue.js)
    const proch = avenir[0] || encours[0], prep = mesComps().filter(r => !(r.o.cartes || {})[r.dt]);   // les compétitions en préparation (invitations), comme les rondes
    return mrTete('Compétition', !proch && prep[0] ? `En préparation : ${esc(titreOffre(prep[0].o))}, ${esc(fmtDate(prep[0].dt, prep[0].o))}.` : proch ? `Prochaine : ${esc(proch.name)}, ${esc(new Date(proch.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}.` : 'Aucune compétition à venir pour l’instant.', '<button class="btn ghost mr-creer" type="button" data-comp-formats>Format</button>' + (canOrganize() ? '<button class="btn mr-creer" type="button" data-go-comporg>＋ Créer</button>' : ''))
      // La bande sombre, comme Ronde, Pari et Résultats (Francois, 8 décembre 2026)
      + sectionMoi(mesInvitations().filter(x => x.o.comp), { sous: 'Mes invitations aux compétitions', vide: 'Aucune invitation à une compétition. Quand un organisateur vous invite, elle apparaît ici.' })   // les réponses aux compétitions restent ici (Francois, 8 décembre 2026)
      + mrCols([
        { k: 'avenir', titre: 'À venir', couleur: 'var(--orange)', n: prep.length + avenir.length + lig('avenir').n, html: lig('avenir').h + prep.map(r => carteRonde(r, 'orange')).join('') + avenir.map(c => carteComp(c, 'avenir')).join(''), vide: 'Aucune compétition à venir.' },
        { k: 'encours', titre: 'En cours', couleur: 'var(--marque)', n: encours.length + lig('encours').n, html: lig('encours').h + encours.map(c => carteComp(c, 'encours')).join(''), vide: 'Aucune compétition en cours.' },
        { k: 'finies', titre: 'Terminée', couleur: '#9aa69e', n: finies.length + lig('fini').n, html: lig('fini').h + finies.map(c => carteComp(c, 'fini')).join(''), vide: 'Aucune compétition terminée.' },
      ]);
  }
  // L'étiquette En cours / Terminée, collée au nom de la carte
  const etiqRes = (html, fini) => html.replace('</b>', `</b> <span class="org-prep res-etiq ${fini ? 'fini' : ''}">${fini ? 'Terminée' : 'En cours'}</span>`);
  function resultatsTout() {
    $('#barTitle').textContent = 'Résultat';
    const enCours = S.historyList.filter(g => g.status !== 'terminée').sort((a, b) => b.createdAt - a.createdAt);
    const finies = S.historyList.filter(g => g.status === 'terminée').sort((a, b) => b.createdAt - a.createdAt);
    const comps = S.compList == null ? null : S.compList.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const compsRes = (comps || []).filter(c => etatComp(c) !== 'avenir').sort((a, b) => (etatComp(a) === 'fini') - (etatComp(b) === 'fini'));
    // Mes chiffres : parties jouées, victoires (meilleur net), gains (jeu et extras)
    const moi = [monNomDans(), ls.get('pelland.me', '')].filter(Boolean).map(L.norm);
    let jouees = 0, victoires = 0, gains = 0;
    finies.forEach(g => { const k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || ''))); if (k < 0) return; jouees++;
      const tt = g.players.map((p, i) => ({ i, ...L.totals(g, i) })).filter(t => t.played), b = tt.slice().sort((a, c) => a.net - c.net)[0]; if (b && b.i === k) victoires++;
      if (!confEnAttente(g)) gains += gainsPartie(g)[k] || 0; });
    gains = Math.round(gains * 100) / 100;
    return mrTete('Résultat', `${S.historyList.length} partie${S.historyList.length > 1 ? 's' : ''} · ${comps ? comps.length : '…'} compétition${comps && comps.length > 1 ? 's' : ''}`, '<button class="btn mr-creer" type="button" data-saison="ouvrir">🏆 Saison</button>')
      + mrMoi('Mon bilan', [[jouees, `partie${jouees > 1 ? 's' : ''} jouée${jouees > 1 ? 's' : ''}`], [victoires, `victoire${victoires > 1 ? 's' : ''}`], [(gains > 0 ? '+' : gains < 0 ? '−' : '') + fmt$(Math.abs(gains)), 'au total', gains > 0]], '')
      + mrCols([
        // Deux colonnes seulement, Parties et Compétitions ; chaque carte porte l'étiquette En cours ou Terminée (Francois, 8 décembre 2026).
        // Les compétitions à venir restent dans le menu Compétition.
        { k: 'parties', titre: 'Partie', couleur: 'var(--orange)', n: enCours.length + finies.length, html: enCours.map(g => etiqRes(carteEnCours(g), false)).join('') + finies.slice(0, 12).map(g => etiqRes(carteTerminee(g), true)).join(''), vide: 'Aucune partie.' },
        { k: 'comps', titre: 'Compétition', couleur: 'var(--marque)', n: compsRes.length, html: compsRes.slice(0, 12).map(c => etiqRes(carteComp(c, etatComp(c)), etatComp(c) === 'fini')).join(''), vide: comps == null ? 'Chargement…' : 'Aucune compétition.' },
      ]);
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
