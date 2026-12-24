  // =====================================================================
  // Photos et notes d'une partie (demande de Francois, 5 décembre 2026) : pendant la partie, une photo avec sa légende
  // (ex. un trou d'un coup) ou une note. Tous les joueurs du groupe les voient ; elles restent avec la partie (Résultats).
  // Table souvenirs (à part de la carte de pointage, pour que les photos n'alourdissent pas l'enregistrement des scores) :
  // { id, group_id, partie_id, auteur_uid, data: { type: 'photo'|'note', image, texte, auteur, trou, at } }.
  // Lire et ajouter : les membres du groupe ; effacer : l'auteur ou l'organisateur.
  // =====================================================================
  const Souvenirs = {
    async lister(pid) {
      if (Store.mode === 'cloud') {
        const r = await Store.sb.from('souvenirs').select('id, auteur_uid, data').eq('partie_id', pid).order('created_at', { ascending: false });
        if (r.error) throw r.error; return (r.data || []).map(x => ({ ...(x.data || {}), id: x.id, auteurUid: x.auteur_uid }));
      }
      return (ls.get('fanion.souvenirs', {})[pid] || []).slice().reverse();
    },
    async ajouter(g, data) {
      const id = 'sv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      if (Store.mode === 'cloud') { const r = await Store.sb.from('souvenirs').insert({ id, group_id: g.groupId || Store.gid, partie_id: g.id, data }); if (r.error) throw r.error; return; }
      const all = ls.get('fanion.souvenirs', {}); (all[g.id] = all[g.id] || []).push({ ...data, id, auteurUid: Store.uid }); ls.set('fanion.souvenirs', all);
    },
    async effacer(pid, id) {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('souvenirs').delete().eq('id', id); if (r.error) throw r.error; return; }
      const all = ls.get('fanion.souvenirs', {}); all[pid] = (all[pid] || []).filter(x => x.id !== id); ls.set('fanion.souvenirs', all);
    },
  };
  // Photo : au plus 1200 px de côté, en JPEG (une centaine de Ko)
  function imageSouvenir(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  // Chargées à l'ouverture de la partie, puis au plus aux 30 secondes (les autres joueurs en ajoutent aussi)
  function chargerSouvenirs(g, force) {
    const sv = S.souv;
    if (sv && sv.pid === g.id && (sv.charge || (!force && Date.now() - sv.t < 30000))) return;
    S.souv = { pid: g.id, list: sv && sv.pid === g.id ? sv.list : null, t: Date.now(), charge: true };
    Souvenirs.lister(g.id).then(l => { if (S.souv.pid !== g.id) return; S.souv.list = l; S.souv.t = Date.now(); S.souv.charge = false; if (S.view === 'game') render(); })
      .catch(() => { if (S.souv.pid !== g.id) return; S.souv.list = S.souv.list || []; S.souv.charge = false; S.souv.erreur = true; if (S.view === 'game') render(); });
  }
  const peutAjouterSouvenir = () => !Store.needLogin && (Store.mode !== 'cloud' || !!Store.uid);
  function souvenirsHtml(g) {
    if (!g || !g.id) return '';
    chargerSouvenirs(g);
    const l = S.souv && S.souv.pid === g.id ? S.souv.list : null;
    const heure = t => new Date(t).toLocaleString('fr-CA', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/(\d+):(\d+)/, '$1 h $2');
    const peutEffacer = x => x.auteurUid === Store.uid || canOrganize();
    const item = x => `<div class="sv-item">
        ${x.type === 'photo' && imageSure(x.image) ? `<button class="sv-photo" type="button" data-sv-voir="${esc(x.id)}"><img src="${esc(imageSure(x.image))}"alt="${esc(x.texte || 'Photo de la partie')}" loading="lazy"></button>` : ''}
        ${x.texte ? `<p class="sv-texte">${esc(x.texte)}</p>` : ''}
        <p class="sv-qui">${esc(x.auteur || '')}${x.trou ? ` · trou ${esc(String(x.trou))}` : ''} · ${esc(heure(x.at || Date.now()))}
          ${peutEffacer(x) ? ` · <button class="linkbtn" type="button" data-sv-effacer="${esc(x.id)}">${S.svConfirme === x.id ? 'Confirmer ?' : 'Effacer'}</button>` : ''}</p></div>`;
    return `<section class="card sv-bloc"><h2>Photo et note</h2>
      ${peutAjouterSouvenir() ? `<div class="row sv-boutons"><label class="btn small sv-btn">📷 Photo<input type="file" id="svPhoto" accept="image/*" hidden></label><button class="btn ghost small" type="button" data-sv-note>✏️ Noter</button></div>` : ''}
      ${l == null ? '<p class="note">Chargement…</p>' : l.length ? `<div class="sv-liste">${l.map(item).join('')}</div>` : '<p class="note">Un trou d’un coup, une belle vue, un fou rire ? Ajoute une photo avec sa légende, ou une note. Tous les joueurs la voient.</p>'}
    </section>`;
  }
  function auteurSouvenir(g) { return Store.nom || monNomDans(g.groupId) || ls.get('pelland.me', '') || ''; }
  // La feuille pour la légende (photo) ou le texte (note), avec le trou en cours déjà choisi
  function feuilleSouvenir(g, image) {
    const n = (g.course && g.course.holes || []).length || 18, h = g.currentHole || '';
    openSheet(`<h3>${image ? 'Ajouter la photo' : 'Ajouter une note'}</h3>
      ${imageSure(image) ? `<img class="sv-apercu" src="${esc(imageSure(image))}" alt="">` : ''}
      <label>${image ? 'Légende' : 'Note'}<textarea id="svTexte" rows="${image ? 2 : 4}" placeholder="${image ? 'ex. Trou d’un coup de Daniel !' : 'ex. Vent fort de face au 12.'}"></textarea></label>
      <label>Trou<select id="svTrou"><option value="">—</option>${Array.from({ length: n }, (_, i) => i + 1).map(k => `<option value="${k}" ${k === h ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
      <div class="row"><button class="btn small" type="button" id="svGo">Ajouter</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      const go = sh.querySelector('#svGo');
      go.onclick = async () => {
        const texte = sh.querySelector('#svTexte').value.trim(), trou = +sh.querySelector('#svTrou').value || null;
        if (!image && !texte) return toast('Écris la note.');
        go.disabled = true;
        try { await Souvenirs.ajouter(g, { type: image ? 'photo' : 'note', ...(image ? { image } : {}), texte, trou, auteur: auteurSouvenir(g), at: Date.now() });
          closeSheet(); toast(image ? 'Photo ajoutée.' : 'Note ajoutée.'); chargerSouvenirs(g, true); }
        catch (e) { go.disabled = false; toast('Impossible d’ajouter : ' + (e.message || e)); }
      };
      setTimeout(() => { const t = sh.querySelector('#svTexte'); if (t) t.focus(); }, 50);
    });
  }
  document.addEventListener('click', e => {
    if (S.view !== 'game' || !e.target.closest || !S.game) return;
    const g = S.game;
    if (e.target.closest('[data-sv-note]')) { feuilleSouvenir(g, ''); return; }
    const v = e.target.closest('[data-sv-voir]'); if (v) { const x = ((S.souv || {}).list || []).find(y => y.id === v.dataset.svVoir); if (x) openSheet(`${imageSure(x.image) ? `<img class="sv-grande" src="${esc(imageSure(x.image))}" alt="">` : ''}${x.texte ? `<p>${esc(x.texte)}</p>` : ''}<div class="row"><button class="btn ghost small" type="button" data-close>Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; }); return; }
    const ef = e.target.closest('[data-sv-effacer]'); if (ef) { const id = ef.dataset.svEffacer;
      if (S.svConfirme !== id) { S.svConfirme = id; render(); return; }
      S.svConfirme = null; Souvenirs.effacer(g.id, id).then(() => { toast('Effacé.'); chargerSouvenirs(g, true); }).catch(er => toast('Impossible d’effacer : ' + (er.message || er))); }
  });
  document.addEventListener('change', async e => {
    if (S.view !== 'game' || !e.target || e.target.id !== 'svPhoto' || !S.game) return;
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const image = await imageSouvenir(f); e.target.value = '';
    if (!image) return toast('Cette image ne s’ouvre pas.');
    feuilleSouvenir(S.game, image);
  });
