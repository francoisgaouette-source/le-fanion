  // ---------------- Terrains ----------------
  // La banque de terrains se gère dans la console de L'Établi, sous Le Fanion (demande de Francois, 6 décembre 2026) :
  // l'équipe y ajoute, corrige, approuve et retire les terrains. Dans l'app, on choisit un terrain dans Créer une partie,
  // on voit sa fiche, et l'organisateur peut demander un terrain qui manque (la demande arrive dans la console).
  // Demander un terrain : le nom, le site web du club et la carte de pointage (photos). La demande va dans la console de L'Établi ;
  // les photos sont gardées avec la demande pour que l'équipe crée le terrain.
  // « ＋ Ajouter terrain » dans l'invitation (demande de Francois, 6 décembre 2026) : samuel = true, seulement le nom et le
  // site ; la demande va à Samuel dans la console, qui prépare la carte, et l'équipe l'approuve (l'approbation reste).
  function demanderTerrainSheet(samuel) {
    let photos = [];
    openSheet(samuel ? `<h3>Demander un autre terrain</h3>
      <p class="note">Le nom et l’adresse du site web suffisent : Samuel cherche la carte de pointage, une photo et un descriptif. L’équipe du Fanion vérifie, puis le terrain apparaît dans la liste.</p>
      <label>Nom du terrain<input id="dtNom" type="text" maxlength="90" placeholder="ex. Reserva Conchal Golf Club" autocomplete="off"></label>
      <label>Site web du terrain<input id="dtSite" type="url" inputmode="url" maxlength="120" placeholder="ex. reservaconchal.com" autocomplete="off"></label>
      <div class="row"><button class="btn small" id="dtEnvoyer" type="button">Envoyer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`
      : `<h3>Demander l’ajout d’un nouveau terrain</h3>
      <p class="note">Le nom, le site web du club et la carte de pointage : l’équipe du Fanion ajoute le terrain à la banque.</p>
      <label>Nom du club et du parcours<input id="dtNom" type="text" placeholder="ex. Club de golf Royal Laval, parcours Rivière"></label>
      <label>Site web du club<input id="dtSite" type="url" inputmode="url" placeholder="ex. golfroyallaval.com"></label>
      <label class="dt-photo">Photos de la carte de pointage (recto et verso)<input id="dtPhotos" type="file" accept="image/*" capture="environment" multiple></label>
      <div class="dt-apercus" id="dtApercus"></div>
      <div class="row"><button class="btn small" id="dtEnvoyer" type="button">Envoyer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      if (samuel) setTimeout(() => q('#dtNom').focus(), 50);
      if (q('#dtPhotos')) q('#dtPhotos').onchange = e => { photos = [...e.target.files].slice(0, 3).map(f => URL.createObjectURL(f)); q('#dtApercus').innerHTML = photos.map(u => `<img src="${u}" alt="Carte de pointage">`).join(''); };
      q('#dtEnvoyer').onclick = async () => {
        const nom = q('#dtNom').value.trim(), site = q('#dtSite').value.trim();
        if (!nom) return toast('Donne le nom du terrain.');
        if (!/^\S+\.\S{2,}/.test(site.replace(/^https?:\/\//i, ''))) return toast('Donne le site web du club.');
        if (!samuel && !photos.length) return toast('Ajoute une photo de la carte de pointage.');
        const deja = samuel && S.courses.find(c => L.norm(c.name) === L.norm(nom));
        if (deja) { closeSheet(); if (S.orgDraft) S.orgDraft.course = deja.name; toast(`${deja.name} est déjà dans la liste.`); render(); return; }
        const b = q('#dtEnvoyer'); b.disabled = true; b.textContent = 'Envoi…';
        try {
          const moi = (S.players.find(x => x.id === meId()) || {}).name || ls.get('pelland.me', '') || '';
          if (samuel) {
            // Directement dans la banque de terrains, à la création : Samuel prépare la carte, la photo et le descriptif (worker.js)
            if (Store.mode !== 'cloud' || Store.needLogin) throw new Error('crée ton compte (c’est gratuit) pour demander un terrain.');
            const r = await fetch(MARQUE.api + '/api/terrains', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await Store.token() },
              body: JSON.stringify({ action: 'demande', nom, site, par: moi, groupe: groupName() }) });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(d.error || 'réessaie dans un moment.');
          } else {
            const ph = await photosPourVerif(photos);
            await Store.proposeCourse({ name: nom, site, holes: [], tees: [], demande: true }, { proposePar: moi, groupeNom: groupName(), photos: ph });
            await demanderAjout('Terrain', nom, `Site web : ${site}\nGroupe : ${groupName()}\nDemandé par : ${moi}\n${samuel ? 'À Samuel : préparer la carte de pointage à partir du site, puis l’approuver' : `Carte de pointage : ${ph.length} photo${ph.length > 1 ? 's' : ''}`}, dans la console de L’Établi (Le Fanion, Banque de terrains).`).catch(() => { });
          }
          closeSheet(); toast(samuel ? `Envoyé à Samuel : il prépare la carte, la photo et le descriptif de « ${nom} », puis l’équipe du Fanion vérifie.` : 'Demande envoyée à l’équipe du Fanion. Merci !');
        } catch (e) { b.disabled = false; b.textContent = 'Envoyer'; toast('Envoi impossible : ' + e.message); }
      };
    });
  }
  // La fiche d'un terrain, ouverte d'un autre écran (ex. Nouvelle partie : on touche le nom du terrain)
  function ficheTerrainSheet(c) {
    const n = (c.holes || []).length, par = (c.holes || []).reduce((s, h) => s + (Number(h.par) || 0), 0), tees = (c.tees || []).filter(x => x && x.name);
    const lien = c.site ? (/^https?:/i.test(c.site) ? c.site : 'https://' + c.site) : '';
    const photo = imageSure(c.photo);   // sécurité (23 décembre 2026) : https: ou data:image seulement, et esc()
    openSheet(`${photo ? `<img class="terr-photo" src="${esc(photo)}" alt="${esc(c.name)}">` : ''}
      <h3>${esc(c.name)}</h3><p class="note">${esc([c.city, c.region].filter(Boolean).join(' · ') || 'Québec')}</p>
      ${c.descriptif ? `<p class="terr-desc">${esc(c.descriptif)}</p>` : ''}
      <div class="terr-chiffres"><span><b>${n || '–'}</b> trous</span><span><b>${par || '–'}</b> normale</span><span><b>${tees.length || '–'}</b> tertre${tees.length > 1 ? 's' : ''}</span></div>
      ${tees.length ? `<div class="terr-tertres">${tees.map(x => `<span class="chip alt">${esc(x.name)}${x.rating ? ` · ${esc(String(x.rating).replace('.', ','))}/${esc(x.slope || '')}` : ''}${Array.isArray(x.yards) && x.yards.every(y => y > 0) ? ` · ${x.yards.reduce((s, y) => s + y, 0).toLocaleString('fr-CA')} v` : ''}</span>`).join('')}</div>` : ''}
      <div class="row">${lien ? `<a class="btn small" href="${esc(lien)}" target="_blank" rel="noopener">Visiter</a>` : ''}<button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fiche-terrain]'); if (!b) return; const c = S.courses.find(x => x.id === b.dataset.ficheTerrain); if (c) ficheTerrainSheet(c); });
  // Photos de la carte jointes à la proposition (réduites pour tenir dans la fiche : 3 au plus, ~700 Ko en tout)
  async function photosPourVerif(urls) {
    const out = []; let total = 0;
    for (const u of urls.slice(0, 3)) {
      try {
        const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });
        const k = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        let d = cv.toDataURL('image/jpeg', .62); if (d.length > 330e3) d = cv.toDataURL('image/jpeg', .45);
        if (total + d.length > 700e3) break; total += d.length; out.push(d);
      } catch (e) { }
    }
    return out;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-addcourse]'); if (b) demanderTerrainSheet(); });
