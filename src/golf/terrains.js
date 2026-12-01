  function vCourses() {
    $('#barTitle').textContent = 'Terrains';
    const ilya = t => { const j = Math.round((Date.now() - t) / 864e5); return j < 1 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
    // 2. À approuver : pour l'équipe Fanion, toutes les propositions ; pour un groupe, les siennes (en attente, ou refusées depuis moins de 30 jours)
    const liste = P.admin ? [...P.todo, ...P.mine.filter(p => p.statut === 'refuse' && Date.now() - (p.decideLe || 0) < 30 * 864e5)]
      : P.mine.filter(p => p.statut === 'propose' || (p.statut === 'refuse' && Date.now() - (p.decideLe || 0) < 30 * 864e5));
    const aApprouver = liste.sort((a, b) => a.cree - b.cree);
    const ligneProp = p => {
      const attente = p.statut === 'propose';
      const infos = `${esc([p.course.city, p.course.web && p.course.web.region].filter(Boolean).join(' · '))}${p.course.web ? ' · trouvé sur le web' : ''}${(p.photos || []).length ? ' · photo de la carte' : ''} · proposé par ${esc(p.proposePar || 'un joueur')}${p.groupeNom && P.admin ? ' (' + esc(p.groupeNom) + ')' : ''}, ${ilya(p.cree)}`;
      const etat = attente ? '<span class="pl-st wait">En attente</span>' : '<span class="pl-st none">Refusé</span>';
      const actions = !attente ? '' : S.confirmDelProp === p.id
        ? `<div class="row del-confirm"><span class="note">${P.admin ? 'Effacer cette proposition ? Le terrain n’entrera pas dans la banque.' : 'Retirer votre proposition ?'}</span><button class="btn small" data-delprop-ok="${esc(p.id)}" type="button" style="background:var(--red)">Effacer</button><button class="btn ghost small" data-delprop-no type="button">Annuler</button></div>`
        : `<div class="row prop-actions">${P.admin ? `<button class="btn small" data-prop="${esc(p.id)}" type="button">Vérifier et approuver</button>` : ''}<button class="btn ghost small danger-txt" data-delprop="${esc(p.id)}" type="button">Effacer</button></div>`;
      return `<div class="prop-row">${P.admin && attente ? `<button class="item" data-prop="${esc(p.id)}" type="button">` : '<div class="item">'}<b>${esc(p.course.name)}</b><span>${etat}${p.type === 'maj' ? ' <span class="pl-st maj">Mise à jour</span>' : ''} · ${infos}</span>${p.type === 'maj' && (p.changes || []).length ? `<span class="maj-resume">${esc(p.changes.slice(0, 3).join(' · '))}${p.changes.length > 3 ? ` · et ${p.changes.length - 3} autre${p.changes.length > 4 ? 's' : ''}` : ''}</span>` : ''}${P.admin && attente ? '</button>' : '</div>'}${actions}</div>`;
    };
    // La banque de terrains (1er décembre 2026) : des cartes avec l'essentiel de chaque terrain ; on demande un nouveau
    // terrain en envoyant la carte de pointage (console de L'Établi). Plus de section « à approuver » ; l'équipe du Fanion
    // voit seule les demandes reçues, pour créer le terrain à partir des photos.
    const nAtt = aApprouver.filter(p => p.statut === 'propose').length;
    const parTotal = c => (c.holes || []).reduce((s, h) => s + (Number(h.par) || 0), 0);
    const carte = c => {
      const n = (c.holes || []).length, par = parTotal(c), tees = (c.tees || []).filter(x => x && x.name);
      const quand = c.verifieLe || c.approuveLe;
      const lien = c.site ? (/^https?:/i.test(c.site) ? c.site : 'https://' + c.site) : '';
      return `<article class="terr-carte">
        ${c.photo ? `<img class="terr-photo" src="${c.photo}" alt="${esc(c.name)}" loading="lazy">` : `<div class="terr-photo terr-photo-vide" aria-hidden="true"><svg viewBox="${MARQUE.logoVue}" width="44" height="44">${MARQUE.logo}</svg></div>`}
        <div class="terr-haut"><h3>${esc(c.name)}</h3><span class="note">${esc([c.city, c.region].filter(Boolean).join(' · ') || 'Québec')}</span></div>
        ${c.descriptif ? `<p class="terr-desc">${esc(c.descriptif)}</p>` : ''}
        <div class="terr-chiffres"><span><b>${n || '–'}</b> trous</span><span><b>${par || '–'}</b> normale</span><span><b>${tees.length || '–'}</b> tertre${tees.length > 1 ? 's' : ''}</span></div>
        ${tees.length ? `<div class="terr-tertres">${tees.map(x => `<span class="chip alt">${esc(x.name)}${x.rating ? ` · ${esc(String(x.rating).replace('.', ','))}/${esc(x.slope || '')}` : ''}</span>`).join('')}</div>` : ''}
        <div class="terr-tags">${c.sim ? '<span class="tag">Simulateur</span>' : ''}${c.catalog ? '<span class="tag">Catalogue Québec</span>' : ''}${c.source === 'web' ? '<span class="tag">Carte trouvée sur le web</span>' : ''}${quand ? `<span class="tag ok">Vérifié ${esc(ilya(quand))}</span>` : ''}</div>
        <div class="terr-actions"><button class="btn small" data-edit="${esc(c.id)}" type="button">Voir la carte</button>${lien ? `<a class="btn ghost small" href="${esc(lien)}" target="_blank" rel="noopener">Site du club</a>` : ''}
          ${S.confirmDelCourse === c.id ? `<span class="note">Effacer « ${esc(c.name)} » ?</span><button class="btn small" data-delcourse-ok="${esc(c.id)}" type="button" style="background:var(--red)">Effacer</button><button class="btn ghost small" data-delcourse-no type="button">Annuler</button>`
            : isProprio() ? `<button class="btn ghost small danger-txt" data-delcourse="${esc(c.id)}" type="button" aria-label="Effacer ${esc(c.name)}">Effacer</button>` : ''}</div>
      </article>`;
    };
    const tri = S.courses.slice().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return `<section class="card banque-tete"><div><h2>Les terrains</h2><p class="note">${S.courses.length} terrain${S.courses.length > 1 ? 's' : ''} dans la banque du groupe : trous, normale, tertres (évaluation/slope).</p></div>
        ${isProprio() ? '<button class="btn" data-addcourse type="button">Demander l’ajout d’un nouveau terrain</button>' : ''}</section>
      ${P.admin && aApprouver.length ? `<section class="card"><h3>Demandes reçues${nAtt ? ' (' + nAtt + ')' : ''}</h3><p class="note">Équipe du Fanion : créez le terrain à partir de la carte de pointage envoyée.</p><div class="list">${aApprouver.map(ligneProp).join('')}</div></section>` : ''}
      <div class="terr-grille">${tri.map(carte).join('') || '<p class="note">Aucun terrain pour l’instant.</p>'}</div>
      ${(Store.retired || []).length ? `<section class="card"><h3>Terrains effacés</h3><p class="note">Ils n’apparaissent plus dans la banque ni dans Nouvelle partie. Les parties déjà jouées gardent leur terrain.</p>
        <div class="list">${Store.retired.map(c => `<div class="item"><b>${esc(c.name)}</b>${isProprio() ? `<button class="btn ghost small" data-unretire="${esc(c.id)}" type="button">Remettre</button>` : ''}</div>`).join('')}</div></section>` : ''}`;
  }
  // Demander un terrain : le nom, la ville et la carte de pointage (photos). La demande va dans la console de L'Établi ;
  // les photos sont gardées avec la demande pour que l'équipe crée le terrain.
  function demanderTerrainSheet() {
    let photos = [];
    openSheet(`<h3>Demander l’ajout d’un nouveau terrain</h3>
      <p class="note">Il faut le site web du club et la carte de pointage. Une photo du terrain et quelques mots, c’est un plus.</p>
      <label>Nom du club et du parcours<input id="dtNom" type="text" placeholder="ex. Club de golf Royal Laval, parcours Rivière"></label>
      <label>Ville<input id="dtVille" type="text" placeholder="ex. Laval"></label>
      <label>Site web du club<input id="dtSite" type="url" inputmode="url" placeholder="ex. golfroyallaval.com"></label>
      <label class="dt-photo">Photos de la carte de pointage (recto et verso)<input id="dtPhotos" type="file" accept="image/*" capture="environment" multiple></label>
      <div class="dt-apercus" id="dtApercus"></div>
      <label class="dt-photo">Une photo du terrain (facultatif)<input id="dtVue" type="file" accept="image/*"></label>
      <label>Petit descriptif (facultatif)<textarea id="dtDesc" rows="3" maxlength="400" placeholder="ex. Parcours vallonné le long de la rivière, verts rapides, belle terrasse."></textarea></label>
      <div class="row"><button class="btn small" id="dtEnvoyer" type="button">Envoyer la demande</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      q('#dtPhotos').onchange = e => { photos = [...e.target.files].slice(0, 3).map(f => URL.createObjectURL(f)); q('#dtApercus').innerHTML = photos.map(u => `<img src="${u}" alt="Carte de pointage">`).join(''); };
      q('#dtEnvoyer').onclick = async () => {
        const nom = q('#dtNom').value.trim(), ville = q('#dtVille').value.trim(), site = q('#dtSite').value.trim(), desc = q('#dtDesc').value.trim(), vue = q('#dtVue').files[0];
        if (!nom) return toast('Donne le nom du terrain.');
        if (!/^\S+\.\S{2,}/.test(site.replace(/^https?:\/\//i, ''))) return toast('Donne le site web du club.');
        if (!photos.length) return toast('Ajoute une photo de la carte de pointage.');
        const b = q('#dtEnvoyer'); b.disabled = true; b.textContent = 'Envoi…';
        try {
          const ph = await photosPourVerif(photos), moi = (S.players.find(x => x.id === meId()) || {}).name || ls.get('pelland.me', '') || '';
          const photo = vue ? (await photoTerrain(URL.createObjectURL(vue))) : '';
          const prop = await Store.proposeCourse({ name: nom, city: ville, site, descriptif: desc, ...(photo ? { photo } : {}), holes: [], tees: [], demande: true }, { proposePar: moi, groupeNom: groupName(), photos: ph });
          P.mine.push(prop);
          await demanderAjout('Terrain', nom, `${ville}\nSite web : ${site}\nGroupe : ${groupName()}\nDemandé par : ${moi}\nCarte de pointage : ${ph.length} photo${ph.length > 1 ? 's' : ''}, dans l’app (Terrains, Demandes reçues).`).catch(() => { });
          closeSheet(); toast('Demande envoyée à l’équipe du Fanion. Merci !');
        } catch (e) { b.disabled = false; b.textContent = 'Envoyer la demande'; toast('Envoi impossible : ' + e.message); }
      };
    });
  }
  // Photo d'un terrain, réduite pour la banque (environ 800 px, JPEG)
  async function photoTerrain(url) {
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
      const k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', .6);
    } catch (e) { return ''; }
  }
