  // ---------------- Bien démarrer : 3 premiers pas pour un nouveau groupe (propriétaire et organisateur) ----------------
  // Le progrès est gardé sur le groupe (onb), donc le même sur tous les téléphones.
  // L'écran d'accueil n'est plus un pas : il s'explique seulement dans Réglage (installer.js, rubrique commune; Francois, 18 décembre 2026).
  async function markStep(key) {
    const gr = curGroup(); if ((gr.onb || {})[key]) return;
    const ng = { ...gr, onb: { ...(gr.onb || {}), [key]: Date.now() } };
    S.groups = (S.groups || []).map(g => g.id === ng.id ? ng : g);
    try { await Store.saveGroup(ng); } catch (e) { }
  }
  function onboardSteps() {
    const onb = curGroup().onb || {}, me = meId();
    const withPhone = (S.players || []).filter(p => p.id !== me && (p.phone || p.authEmail)).length;
    return [
      { k: 'joueurs', done: withPhone >= 3, t: 'Ajoute un joueur', d: withPhone ? SPORT.etapeJoueurs(withPhone) : 'Avec leur cellulaire : chacun reçoit son invitation par texto.', go: 'players', b: 'Joueurs' },
      { k: 'offre', done: !!onb.offre || (S.offres || []).length > 0, t: 'Offre une première date', d: SPORT.etapeOffre, go: SPORT.vueDates, b: 'Offrir' },
      { k: 'partie', done: !!onb.partie, t: 'Joue une première partie', d: SPORT.etapePartie, go: SPORT.vuePartie, b: 'Commencer' },
    ];
  }
  function onboardCard() {
    if (Store.needLogin || !canOrganize() || ls.get('pelland.onb.hide.' + Store.gid, 0)) return '';
    const st = onboardSteps(), n = st.filter(x => x.done).length;
    if (n === st.length) return '';
    const next = st.find(x => !x.done);
    return `<section class="card onboard"><div class="onb-head"><h3>Bien démarrer</h3><span class="onb-count">${n} / ${st.length}</span></div>
      <div class="onb-bar"><i style="width:${Math.round(n / st.length * 100)}%"></i></div>
      <ol class="onb-list">${st.map(x => `<li class="${x.done ? 'done' : x === next ? 'next' : ''}"><span class="onb-dot">${x.done ? '✓' : ''}</span><div><b>${esc(x.t)}</b>${x === next ? `<small>${esc(x.d)}</small>` : ''}</div>${x.done ? '' : x === next ? `<button class="btn small" ${x.go ? `data-go="${x.go}"` : `data-onbact="${x.act}"`} type="button">${esc(x.b)}</button>` : `<button class="onb-more" ${x.go ? `data-go="${x.go}"` : `data-onbact="${x.act}"`} type="button" aria-label="${esc(x.b)}">›</button>`}</li>`).join('')}</ol>
      <p class="note onb-foot">Une question ? <button class="linkbtn" data-caddie type="button">Demander</button> · <button class="linkbtn" data-onbhide type="button">Masquer</button></p></section>`;
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-onbact],[data-onbhide]'); if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-onbhide')) { ls.set('pelland.onb.hide.' + Store.gid, 1); return render(); }
    // data-onbact="ecran" (carte « Être averti » sur iPhone) : on mène à la rubrique commune de Réglage
    go('compte');
    setTimeout(() => { const r = document.querySelector('[data-rg="installer"]:not([hidden])'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
  });
