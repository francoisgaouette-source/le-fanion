  // =====================================================================
  // Voyages (Organiser > Voyages, recommandations 2027, première version, 3 décembre 2026)
  // Un voyage : un nom, des joueurs, des jours (date et terrain). Chaque jour se prépare comme une partie
  // (foursomes, tertres, jeu) ; les cartes créées portent { voyage: { id, nom, jour } }.
  // Classement du voyage : l'addition des rondes, au net par rapport à la normale (puis au brut).
  // Rangé dans les données privées du groupe (champ « voyages ») : pas de nouvelle table.
  // =====================================================================
  const nouveauVoyage = () => ({ nom: '', joueurs: [], jours: [{ date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), courseId: (S.courses[0] || {}).id || '' }] });
  const dateVoyage = d => { const t = new Date(d + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const nomTerrain = id => ((S.courses.find(c => c.id === id) || {}).name || 'Terrain à choisir').replace(/^Club de golf /i, '');
  const cartesDuJour = (v, j) => (S.historyList || []).filter(g => g.voyage && g.voyage.id === v.id && g.voyage.jour === j);
  const signe = n => n === 0 ? 'E' : n > 0 ? '+' + n : '−' + -n;
  // Le classement : chaque joueur du voyage, toutes ses rondes additionnées
  function classementVoyage(v) {
    const lignes = v.joueurs.map(nom => ({ nom, rondes: 0, trous: 0, brut: 0, net: 0, aNorm: 0 }));
    (S.historyList || []).filter(g => g.voyage && g.voyage.id === v.id).forEach(g => g.players.forEach((p, i) => {
      const l = lignes.find(x => L.norm(x.nom) === L.norm(p.name)); if (!l) return;
      const t = L.totals(g, i); if (!t.played) return;
      l.rondes++; l.trous += t.played; l.brut += t.gross; l.net += t.net; l.aNorm += t.netToPar;
    }));
    return lignes.sort((a, b) => (b.trous > 0) - (a.trous > 0) || a.aNorm - b.aNorm || a.brut - b.brut);
  }

  function vVoyages() {
    $('#barTitle').textContent = 'Voyages';
    return '<section class="card"><h2>Voyages</h2><p class="note">Bientôt : un voyage de golf sur plusieurs jours, un terrain par jour et un classement qui additionne les rondes.</p></section>';
    if (S.voyages == null) { Store.listVoyages().then(l => { S.voyages = l; if (S.view === 'voyages') render(); }).catch(() => { S.voyages = []; render(); }); return '<p class="note">Chargement…</p>'; }
    if (S.historyList == null && !S.voyCharge) { S.voyCharge = true; Store.listGames().then(l => { S.historyList = l; S.voyCharge = false; if (S.view === 'voyages') render(); }).catch(() => { S.voyCharge = false; }); }
    if (S.voyageEdit) return formVoyage(S.voyageEdit);
    const orga = canOrganize(), l = S.voyages;
    return `${orga ? `<section class="card banque-tete"><div><h2>Voyages</h2><p class="note">Un voyage de golf sur plusieurs jours : les joueurs, un terrain par jour, et un classement qui additionne les rondes.</p></div>
        <button class="btn" type="button" data-voy="nouveau" aria-label="Ajouter un voyage">Ajouter</button></section>` : '<section class="card"><h2>Voyages</h2></section>'}
      ${l.length ? l.slice().sort((a, b) => ((a.jours[0] || {}).date || '').localeCompare((b.jours[0] || {}).date || '')).map(v => ficheVoyage(v, orga)).join('')
        : `<section class="card"><p class="note">Aucun voyage pour l’instant.${orga ? ' Touchez « Ajouter » pour en créer un.' : ''}</p></section>`}`;
  }
  function ficheVoyage(v, orga) {
    const cl = classementVoyage(v), joue = cl.some(x => x.trous);
    const du = (v.jours[0] || {}).date, au = (v.jours[v.jours.length - 1] || {}).date;
    return `<section class="card voy"><div class="org-inv-h"><div><h2>${esc(v.nom)}</h2><p class="org-terrain">${du ? esc(dateVoyage(du)) + (au && au !== du ? ' au ' + esc(dateVoyage(au).toLowerCase()) : '') : ''} · ${v.joueurs.length} joueur${v.joueurs.length > 1 ? 's' : ''}</p></div>
        ${orga ? `<div class="row org-inv-act"><button class="btn ghost small" type="button" data-voy="modifier" data-voy-id="${esc(v.id)}">Modifier</button></div>` : ''}</div>
      <p class="org-noms">${esc(v.joueurs.join(', ') || 'Aucun joueur')}</p>
      ${v.jours.map((j, i) => { const cartes = cartesDuJour(v, i);
        return `<div class="org-date"><div class="org-date-h"><b>Jour ${i + 1} · ${esc(dateVoyage(j.date))}</b>${orga ? `<span class="org-prep ${cartes.length ? 'fini' : ''}">${cartes.length ? 'Terminé' : 'En cours'}</span>` : ''}</div>
          <p class="note">${esc(nomTerrain(j.courseId))}</p>
          ${cartes.length ? `<div class="mp-liste">${cartes.map(g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><b>${esc(g.players.map(p => p.name.split(' ')[0]).join(', '))}</b><small>${g.status === 'terminée' ? 'Partie terminée' : 'Carte de pointage'}</small><span class="mp-aller" aria-hidden="true">›</span></button>`).join('')}</div>` : ''}
          ${orga && !cartes.length ? `<div class="row"><button class="btn small org-preparer" type="button" data-voy="preparer" data-voy-id="${esc(v.id)}" data-voy-jour="${i}">Préparer</button></div>` : ''}</div>`; }).join('')}
      <div class="voy-classe"><div class="lbl">Classement du voyage</div>
        ${joue ? `<table class="voy-table"><thead><tr><th></th><th>Joueur</th><th class="n">Rondes</th><th class="n">Brut</th><th class="n">Net</th></tr></thead><tbody>
          ${cl.map((x, r) => `<tr><td>${x.trous ? r + 1 : ''}</td><td>${esc(x.nom)}</td><td class="n">${x.rondes || '–'}</td><td class="n">${x.trous ? x.brut : '–'}</td><td class="n"><b>${x.trous ? signe(x.aNorm) : '–'}</b></td></tr>`).join('')}</tbody></table>
          <p class="note">Toutes les rondes additionnées ; le net est compté par rapport à la normale.</p>`
          : '<p class="note">Le classement apparaît dès les premiers scores.</p>'}</div></section>`;
  }
  function formVoyage(f) {
    const actifs = (S.players || []).filter(p => p.membre !== false && !p.archived);
    return `<section class="card org-form"><h2>${f.id ? 'Modifier le voyage' : 'Nouveau voyage'}</h2>
      <label>Nom du voyage<input id="voyNom" type="text" value="${esc(f.nom)}" placeholder="ex. Coupe d’Écosse 2027" autocapitalize="sentences"></label>
      <div class="lbl">Les joueurs (${f.joueurs.length})</div>
      <div class="voy-joueurs">${actifs.map(p => `<label class="org-coche"><input type="checkbox" data-voy-j="${esc(p.name)}" ${f.joueurs.some(n => L.norm(n) === L.norm(p.name)) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<p class="note">Aucun joueur dans votre banque.</p>'}</div>
      <div class="lbl">Les jours</div>
      ${f.jours.map((j, i) => `<div class="cm-round"><b>Jour ${i + 1}</b>${f.jours.length > 1 ? `<button class="linkbtn" type="button" data-voy-jx="${i}">Retirer</button>` : ''}
        <div class="row"><label style="flex:1">Date<input type="date" data-voy-d="${i}" value="${esc(j.date)}"></label><label style="flex:2">Terrain<select data-voy-c="${i}">${S.courses.map(c => `<option value="${esc(c.id)}" ${c.id === j.courseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div></div>`).join('')}
      <button class="btn ghost small" type="button" data-voy="jour">+ Ajouter un jour</button>
      <div class="row"><button class="btn" type="button" data-voy="enregistrer">Enregistrer le voyage</button><button class="btn ghost small" type="button" data-voy="annuler">Annuler</button></div>
      ${f.id && canOrganize() ? `<div class="row"><button class="btn ghost small danger-txt" type="button" data-voy="effacer">${S.confirmEffVoy ? 'Effacer pour de vrai ?' : 'Effacer ce voyage'}</button></div>` : ''}</section>`;
  }
  function lireVoyage() {
    const f = S.voyageEdit; if (!f) return;
    const n = $('#voyNom'); if (n) f.nom = n.value;
    document.querySelectorAll('[data-voy-j]').forEach(c => { const nom = c.dataset.voyJ, dedans = f.joueurs.some(x => L.norm(x) === L.norm(nom));
      if (c.checked && !dedans) f.joueurs.push(nom); if (!c.checked && dedans) f.joueurs = f.joueurs.filter(x => L.norm(x) !== L.norm(nom)); });
    document.querySelectorAll('[data-voy-d]').forEach(i => { f.jours[+i.dataset.voyD].date = i.value; });
    document.querySelectorAll('[data-voy-c]').forEach(s => { f.jours[+s.dataset.voyC].courseId = s.value; });
  }
  async function enregistrerVoyage() {
    lireVoyage(); const f = S.voyageEdit;
    if (!f.nom.trim()) return toast('Donne un nom au voyage.');
    if (f.joueurs.length < 2) return toast('Choisis au moins deux joueurs.');
    const jours = f.jours.filter(j => j.date && j.courseId).sort((a, b) => a.date.localeCompare(b.date));
    if (!jours.length) return toast('Ajoute au moins un jour, avec sa date et son terrain.');
    const v = { ...f, nom: f.nom.trim(), jours, id: f.id || 'v' + Date.now().toString(36), createdAt: f.createdAt || Date.now(), par: f.par || ls.get('pelland.me', '') || '' };
    const liste = (S.voyages || []).filter(x => x.id !== v.id).concat([v]);
    try { await Store.saveVoyages(liste); S.voyages = liste; S.voyageEdit = null; render(); toast('Voyage enregistré.'); }
    catch (e) { toast('Enregistrement impossible : ' + e.message); }
  }
  // Préparer un jour : Nouvelle partie avec les joueurs du voyage en foursomes (proposés par Samuel), le terrain du jour
  function preparerJour(v, j) {
    const jour = v.jours[j]; if (!jour) return;
    const d = newDraft(); d.src = 'libre'; d.courseId = jour.courseId;
    d.voyage = { id: v.id, nom: v.nom, jour: j, date: jour.date };
    const pl = v.joueurs.map(name => ({ name, index: '', tee: 'II', custom: !(S.players || []).some(p => L.norm(p.name) === L.norm(name)) }));
    d.groupes = [{ players: pl, responsable: 0 }]; d.gi = 0; d.players = pl;
    regrouper(d, 4, foursomesProposes(pl.length));
    go('setup', { draft: d });
  }

  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'voyages') return;
    const b = e.target.closest('[data-voy]'); if (b) {
      const a = b.dataset.voy, v = (S.voyages || []).find(x => x.id === b.dataset.voyId);
      if (a === 'nouveau') { S.voyageEdit = nouveauVoyage(); S.confirmEffVoy = false; render(); }
      else if (a === 'modifier' && v) { S.voyageEdit = JSON.parse(JSON.stringify(v)); S.confirmEffVoy = false; render(); }
      else if (a === 'annuler') { S.voyageEdit = null; render(); }
      else if (a === 'jour') { lireVoyage(); const f = S.voyageEdit, der = f.jours[f.jours.length - 1] || {}; const nd = der.date ? new Date(new Date(der.date + 'T12:00').getTime() + 864e5).toISOString().slice(0, 10) : '';
        f.jours.push({ date: nd, courseId: der.courseId || (S.courses[0] || {}).id || '' }); render(); }
      else if (a === 'enregistrer') enregistrerVoyage();
      else if (a === 'effacer') { if (!canOrganize()) return toast('Seul le propriétaire du compte organisateur peut effacer un voyage.'); if (!S.confirmEffVoy) { S.confirmEffVoy = true; render(); return; }
        const id = S.voyageEdit.id, liste = (S.voyages || []).filter(x => x.id !== id);
        Store.saveVoyages(liste).then(() => { S.voyages = liste; S.voyageEdit = null; S.confirmEffVoy = false; render(); toast('Voyage effacé. Les cartes de pointage restent dans les résultats.'); }).catch(x => toast('Impossible : ' + x.message)); }
      else if (a === 'preparer' && v) preparerJour(v, +b.dataset.voyJour);
      return;
    }
    const jx = e.target.closest('[data-voy-jx]'); if (jx) { lireVoyage(); S.voyageEdit.jours.splice(+jx.dataset.voyJx, 1); render(); }
  });
  document.addEventListener('change', e => { if (S.view === 'voyages' && e.target && e.target.matches && e.target.matches('[data-voy-j]')) { lireVoyage(); render(); } });
