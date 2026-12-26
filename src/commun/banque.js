  // ---------- Import de joueurs depuis Excel (ou CSV) : nom + cellulaire ----------
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = () => ok(window.XLSX); sc.onerror = () => ko(new Error('Lecture Excel indisponible (réseau).')); document.head.appendChild(sc); });
  }
  // « 5.1455501E+09 » : le CSV d'une colonne en notation scientifique a perdu les derniers chiffres du numéro. On le garde seulement s'ils y sont
  // tous ; sinon il reste incomplet, car lire ces chiffres tels quels donnerait le numéro de quelqu'un d'autre.
  const enScientifique = v => /^\s*(\d)(?:[.,](\d+))?e\+?(\d{1,2})\s*$/i.exec(String(v == null ? '' : v));
  const phoneDigits = v => {
    const s = enScientifique(v); if (s) { const dec = s[2] || ''; v = dec.length === +s[3] ? s[1] + dec : (s[1] + dec).slice(0, 9); }
    let d = String(v == null ? '' : v).replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d;
  };
  // Lignes du tableau → [{ name, phone }] ; trouve les colonnes par leur titre (Nom, Prénom, Cellulaire…) ou prend les deux premières
  function rowsToPlayers(rows) {
    rows = rows.filter(r => r && r.some(c => String(c ?? '').trim() !== ''));
    if (!rows.length) return [];
    const nrm = x => L.norm(String(x ?? ''));
    let hi = -1, cName = -1, cFirst = -1, cLast = -1, cPhone = -1;
    for (let i = 0; i < Math.min(5, rows.length) && hi < 0; i++) {
      const h = rows[i].map(nrm);
      const ph = h.findIndex(x => /cell|tel|phone|mobile|portable|numero/.test(x));
      const fi = h.findIndex(x => /prenom|first/.test(x));
      const la = h.findIndex((x, j) => j !== fi && /(^| )nom( |$)|famille|last|surname/.test(x));
      const nm = h.findIndex((x, j) => j !== fi && /nom|name|joueur/.test(x));
      if (ph >= 0 || nm >= 0 || fi >= 0) { hi = i; cPhone = ph; cFirst = fi; cLast = fi >= 0 ? la : -1; cName = fi >= 0 ? -1 : nm; }
    }
    const data = hi >= 0 ? rows.slice(hi + 1) : rows;
    if (hi < 0 || (cName < 0 && cFirst < 0)) { // pas de titres : la colonne avec des chiffres = téléphone, l'autre = nom
      const r0 = data[0] || [];
      cPhone = cPhone >= 0 ? cPhone : r0.findIndex(c => phoneDigits(c).length >= 7 || enScientifique(c));
      cName = r0.findIndex((c, j) => j !== cPhone && String(c ?? '').trim() && phoneDigits(c).length < 7);
    }
    return data.map(r => {
      const name = (cFirst >= 0 ? [r[cFirst], cLast >= 0 ? r[cLast] : ''] : [r[cName]]).map(x => String(x ?? '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
      return { name, phone: cPhone >= 0 ? phoneDigits(r[cPhone]) : '' };
    }).filter(x => x.name);
  }
  // Le premier onglet visible du classeur : un onglet caché ou un graphique n'est pas la liste
  function premierOnglet(wb) {
    const etats = (wb.Workbook && wb.Workbook.Sheets) || [], bons = wb.SheetNames.filter((n, i) => !(etats[i] && etats[i].Hidden) && (wb.Sheets[n] || {})['!type'] !== 'chart');
    return wb.Sheets[bons[0] || wb.SheetNames[0]];
  }
  async function importPlayersFile(file, actif) {
    let rows;
    try {
      if (/\.csv$/i.test(file.name)) { const t = await file.text(); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ','; rows = t.split(/\r?\n/).map(l => l.split(sep).map(c => c.replace(/^"|"$/g, ''))); }
      // raw : la valeur de la case, pas son affichage (« 5.15E+09 » à l'écran peut être un numéro complet)
      else { const X = await loadXLSX(); const wb = X.read(await file.arrayBuffer(), { type: 'array' }); rows = X.utils.sheet_to_json(premierOnglet(wb), { header: 1, raw: true, defval: '' }); }
    } catch (e) { return toast('Fichier illisible : ' + e.message); }
    const list = rowsToPlayers(rows);
    if (!list.length) return toast('Aucun nom trouvé dans le fichier.');
    const seen = new Set(S.players.map(p => L.norm(p.name)));
    const items = list.map(x => { const dup = seen.has(L.norm(x.name)); seen.add(L.norm(x.name)); const bad = SG() ? (x.phone || '').length !== 10 : x.phone && x.phone.length !== 10; return { ...x, dup, bad, on: !dup && !bad }; });
    const draw = sh => {
      const n = items.filter(x => x.on).length, room = SG() && !actif ? BANQUE_MAX - (S.bank || S.players).length : roomLeft(), over = n > room;
      sh.innerHTML = `<h3>Importer une liste</h3><p class="note">${items.length} ligne${items.length > 1 ? 's' : ''} lue${items.length > 1 ? 's' : ''} dans « ${esc(file.name)} ». Décoche ceux à ne pas ajouter.</p>
        <div class="imp-list">${items.map((x, i) => `<label class="imp-row ${x.dup || x.bad ? 'warnrow' : ''}"><input type="checkbox" data-imp="${i}" ${x.on ? 'checked' : ''} ${x.dup || (SG() && x.bad) ? 'disabled' : ''}><span><b>${esc(x.name)}</b><small>${x.phone ? esc(fmtPhone(x.phone)) : 'Pas de numéro'}${x.dup ? (SG() ? ' · déjà dans ta liste' : ' · déjà dans le groupe') : x.bad ? (SG() && !x.phone ? ' · cellulaire obligatoire' : ' · numéro à vérifier') : ''}</small></span></label>`).join('')}</div>
        ${SG() ? `<p class="note">Ils iront dans les <b>${actif ? 'actifs' : 'inactifs'}</b>.</p>` : ''}
        ${over && SG() && !actif ? `<div class="warn">Ta liste est presque pleine : il reste ${Math.max(0, room)} place${room > 1 ? 's' : ''} sur ${BANQUE_MAX}. Décoches-en ${n - Math.max(0, room)}.</div>` : over ? `<div class="warn">Ton forfait ${planOf().name} permet ${planOf().max} joueurs : il reste ${Math.max(0, room)} place${room > 1 ? 's' : ''}. Décoches-en ${n - Math.max(0, room)} ou <button class="linkbtn" data-limit type="button">passe au forfait Groupe</button>.</div>` : ''}
        <p class="note">Les invitations par texto s’envoient ensuite depuis la liste, avec le bouton ☎ de chaque joueur.</p>
        <div class="row"><button class="btn small" id="impGo" type="button" ${n && !over ? '' : 'disabled'}>Importer (${n})</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`;
      sh.querySelectorAll('[data-imp]').forEach(c => c.onchange = () => { items[+c.dataset.imp].on = c.checked; draw(sh); });
      const lm = sh.querySelector('[data-limit]'); if (lm) lm.onclick = () => { closeSheet(); setTimeout(() => limitSheet(n), 50); };
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#impGo').onclick = async () => {
        const todo = items.filter(x => x.on); let ok = 0, phErr = 0;
        const btn = sh.querySelector('#impGo'); btn.disabled = true;
        for (const x of todo) {
          btn.textContent = `Ajout… ${ok + 1}/${todo.length}`;
          try { const np = await Store.savePlayer(x.name, S.players.length + ok, SG() && !!actif); ok++; if (x.phone && x.phone.length >= 10) { try { await Store.setPhone(np, x.phone); } catch (e) { phErr++; } } } catch (e) { }
        }
        S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render();
        toast(`${ok} joueur${ok > 1 ? 's' : ''} ajouté${ok > 1 ? 's' : ''}${phErr ? ` · ${phErr} numéro${phErr > 1 ? 's' : ''} à refaire` : ''}.`);
      };
    };
    openSheet('', sh => draw(sh));
  }
  // Le Fanion : ajouter un joueur (prénom, nom, cellulaire facultatif) dans les actifs ou les inactifs, ou importer un fichier Excel
  function ajoutJoueurSheet() {
    const room = roomLeft(), plein = (S.bank || S.players).length >= BANQUE_MAX;
    let actif = room > 0;
    if (plein) return toast(`Ta liste est pleine (${BANQUE_MAX}). Enlève un joueur inactif pour en ajouter un autre.`);
    openSheet(`<h3>Ajouter un joueur</h3>
      <div class="aj-rang"><label>Prénom<input id="ajPrenom" type="text" autocapitalize="words" autocomplete="off"></label><label>Nom<input id="ajNom" type="text" autocapitalize="words" autocomplete="off"></label></div>
      <label>Cellulaire<input id="ajTel" type="tel" inputmode="tel" autocomplete="off" placeholder="Pour lui envoyer l’invitation par texto"></label>
      <fieldset class="aj-ou"><legend>Il va dans</legend>
        <label><input type="radio" name="ajOu" value="actif" ${actif ? 'checked' : ''} ${room > 0 ? '' : 'disabled'}> Actifs <small>${S.players.length} / ${planOf().max}</small></label>
        <label><input type="radio" name="ajOu" value="inactif" ${actif ? '' : 'checked'}> Inactifs</label></fieldset>
      ${room > 0 ? '' : `<p class="note">Les actifs sont complets (forfait ${planOf().name}) : le joueur va dans les inactifs. Tu pourras l’échanger avec un actif.</p>`}
      <div class="row"><button class="btn small" id="ajGo" type="button">Ajouter</button><button class="btn ghost small" data-close type="button">Annuler</button></div>
      <div class="aj-import"><p class="note"><b>Plusieurs joueurs ?</b> Importe un fichier Excel : le nom (ou le prénom et le nom) et le cellulaire, obligatoire. Ils iront au même endroit.</p>
        <label class="btn ghost small" for="ajXls">Importer un fichier Excel</label><input id="ajXls" type="file" accept=".xlsx,.xls,.csv,.ods" hidden></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[name=ajOu]').forEach(r => r.onchange = () => { actif = r.value === 'actif' && r.checked; });
      q('#ajXls').onchange = () => { const f = q('#ajXls').files[0]; if (!f) return; closeSheet(); setTimeout(() => importPlayersFile(f, actif), 50); };
      const go = async () => {
        const n = [q('#ajPrenom').value, q('#ajNom').value].map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' ');
        if (!q('#ajPrenom').value.trim()) { q('#ajPrenom').focus(); return toast('Entre le prénom.'); }
        // Le cellulaire est obligatoire (demande de Francois) : 10 chiffres, avec ou sans le 1 devant
        const tel = q('#ajTel').value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
        if (tel.length !== 10) { q('#ajTel').focus(); return toast('Entre le cellulaire (10 chiffres).'); }
        const tous = S.bank || S.players;
        if (tous.some(p => L.norm(p.name) === L.norm(n))) return toast(`${n} est déjà dans ta liste.`);
        const near = duplicateMap(tous.concat([{ id: '__new', name: n }]))['__new'];
        if (near && S.confirmAdd !== n) { S.confirmAdd = n; return toast(`Ressemble à ${near.join(', ')}. Touche Ajouter de nouveau pour confirmer.`); }
        S.confirmAdd = null;
        if (actif && roomLeft() <= 0) { closeSheet(); return limitSheet(); }
        const b = q('#ajGo'); b.disabled = true;
        try {
          const np = await Store.savePlayer(n, tous.length, actif), ph = tel;
          if (ph) await Store.setPhone(np, ph);
          S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render();
          toast(`${n} est dans les ${actif ? 'actifs' : 'inactifs'}.`);
          if (ph) inviteText(n, ph, np.id);
        } catch (e) { b.disabled = false; toast('Ajout impossible : ' + e.message); }
      };
      q('#ajGo').onclick = go;
      sh.querySelectorAll('input[type=text], input[type=tel]').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      setTimeout(() => q('#ajPrenom').focus(), 50);
    });
  }
  // ---------- Étiquettes (Le Fanion) : « Samedi matin », « Ligue du mardi »… sur les joueurs ----------
  const etiquettes = () => (curGroup().etiquettes || []).filter(x => x && x.id && x.nom);
  const etiqDe = p => (p.etiquettes || []).filter(id => etiquettes().some(x => x.id === id));
  const aEtiq = (p, id) => (p.etiquettes || []).includes(id);
  // Le filtre de Mes joueurs : seulement les joueurs de l'étiquette choisie
  const filtreEtiq = l => S.filtreEtiq && etiquettes().some(x => x.id === S.filtreEtiq) ? l.filter(p => aEtiq(p, S.filtreEtiq)) : l;
  function etiqChips(p) {
    const ids = etiqDe(p); if (!SG() || !ids.length) return '';
    return ids.map(id => `<span class="etiq-tag">${esc(etiquettes().find(x => x.id === id).nom)}</span>`).join('');
  }
  function etiqBarre() {
    if (!SG()) return '';
    const l = etiquettes(), tous = (S.bank || S.players), proprio = isProprio();
    if (!l.length && !proprio) return '';
    const puce = (id, nom, n) => `<button type="button" class="etiq-filtre ${(S.filtreEtiq || '') === id ? 'on' : ''}" data-etiqfiltre="${esc(id)}" aria-pressed="${(S.filtreEtiq || '') === id}">${esc(nom)}${n != null ? ` <small>${n}</small>` : ''}</button>`;
    // Le bouton Étiquettes (créer, renommer), puis Tous, puis chaque étiquette avec un × pour l'effacer (demande de Francois, 4 décembre 2026)
    const avecX = x => `<span class="etiq-puce">${puce(x.id, x.nom, tous.filter(p => aEtiq(p, x.id)).length)}${proprio ? `<button type="button" class="etiq-x ${S.confirmEtiqX === x.id ? 'confirme' : ''}" data-etiqx="${esc(x.id)}" aria-label="Effacer l’étiquette ${esc(x.nom)}">${S.confirmEtiqX === x.id ? 'Effacer ?' : '×'}</button>` : ''}</span>`;
    return `<div class="etiq-barre" role="group" aria-label="Trier par étiquette">${proprio ? `<button type="button" class="btn small etiq-creer" data-etiqgerer>+ Ajouter</button>` : ''}${l.length ? puce('', 'Tous') + l.map(avecX).join('') : ''}</div>`;
  }
  async function enregistrerEtiquettes(l) {
    const gr = { ...curGroup(), etiquettes: l };
    await Store.saveGroup(gr); S.groups = await Store.listGroups();
  }
  // Créer, renommer ou enlever les étiquettes
  function etiqGererSheet() {
    const draw = sh => {
      const l = etiquettes();
      sh.innerHTML = `<h3>Étiquette</h3><p class="note">Ex. : « Samedi matin », « Ligue du mardi ». Colle-les sur tes joueurs, puis trie la liste ou invite seulement une étiquette.</p>
        ${l.length ? `<div class="list">${l.map(x => `<div class="item etiq-ligne"><input type="text" data-etiqnom="${esc(x.id)}" value="${esc(x.nom)}" aria-label="Nom de l’étiquette"><button class="btn ghost small" type="button" data-etiqdel="${esc(x.id)}" aria-label="Enlever l’étiquette ${esc(x.nom)}">${S.confirmEtiqDel === x.id ? 'Enlever ?' : '✕'}</button></div>`).join('')}</div>` : ''}
        <div class="row" style="flex-wrap:nowrap"><input id="etNouv" type="text" placeholder="Nouvelle étiquette" style="flex:1;min-width:0" maxlength="30"><button class="btn small" id="etCreer" type="button">Créer</button></div>
        <div class="row"><button class="btn ghost small" data-close type="button">Terminé</button></div>`;
      sh.querySelector('[data-close]').onclick = async () => {
        // Les noms changés s'enregistrent en fermant
        const noms = {}; sh.querySelectorAll('[data-etiqnom]').forEach(i => { noms[i.dataset.etiqnom] = i.value.trim().replace(/\s+/g, ' '); });
        const l2 = etiquettes().map(x => noms[x.id] ? { ...x, nom: noms[x.id] } : x);
        if (JSON.stringify(l2) !== JSON.stringify(etiquettes())) { try { await enregistrerEtiquettes(l2); } catch (e) { return toast('Impossible : ' + e.message); } }
        S.confirmEtiqDel = null; closeSheet(); render();
      };
      const creer = async () => {
        const nom = sh.querySelector('#etNouv').value.trim().replace(/\s+/g, ' '); if (!nom) return sh.querySelector('#etNouv').focus();
        if (etiquettes().some(x => L.norm(x.nom) === L.norm(nom))) return toast('Cette étiquette existe déjà.');
        try { await enregistrerEtiquettes(etiquettes().concat([{ id: 'e' + Date.now().toString(36), nom }])); draw(sh); setTimeout(() => sh.querySelector('#etNouv').focus(), 30); }
        catch (e) { toast('Impossible : ' + e.message); }
      };
      sh.querySelector('#etCreer').onclick = creer;
      sh.querySelector('#etNouv').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); creer(); } };
      sh.querySelectorAll('[data-etiqdel]').forEach(b => b.onclick = async () => {
        const id = b.dataset.etiqdel; if (S.confirmEtiqDel !== id) { S.confirmEtiqDel = id; return draw(sh); }
        try { await enregistrerEtiquettes(etiquettes().filter(x => x.id !== id)); S.confirmEtiqDel = null; if (S.filtreEtiq === id) S.filtreEtiq = ''; draw(sh); }
        catch (e) { toast('Impossible : ' + e.message); }
      });
    };
    openSheet('', sh => { draw(sh); setTimeout(() => { const i = sh.querySelector('#etNouv'); if (i) i.focus(); }, 50); });
  }
  // Coller ou décoller des étiquettes sur un joueur (sans lien « Gérer les étiquettes » : demande de Francois, 6 décembre 2026)
  function etiqJoueurSheet(id) {
    const p = (S.bank || []).concat(S.players || []).find(x => x.id === id); if (!p) return;
    const l = etiquettes();
    // Ici, on colle seulement des étiquettes déjà créées (Francois, 7 décembre 2026) : on les crée avec « + Étiquette » en haut de la page
    if (!l.length) return openSheet(`<h3>Étiquette de ${esc(p.name)}</h3><p class="note">Aucune étiquette pour l’instant. Crées-en d’abord avec « + Étiquette », en haut de la page.</p><div class="row"><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
    openSheet(`<h3>Étiquette de ${esc(p.name)}</h3>
      <div class="etiq-choix">${l.map(x => `<label class="org-coche"><input type="checkbox" data-etiqpj="${esc(x.id)}" ${aEtiq(p, x.id) ? 'checked' : ''}> ${esc(x.nom)}</label>`).join('')}</div>
      <div class="row"><button class="btn small" id="etpSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#etpSave').onclick = async () => {
        const ids = [...sh.querySelectorAll('[data-etiqpj]')].filter(c => c.checked).map(c => c.dataset.etiqpj);
        try { await Store.majJoueur(p.id, { etiquettes: ids }); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); closeSheet(); render(); }
        catch (e) { toast('Impossible : ' + e.message); }
      };
    });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const f = e.target.closest('[data-etiqfiltre]'); if (f) { S.filtreEtiq = f.dataset.etiqfiltre; render(); return; }
    if (e.target.closest('[data-etiqgerer]')) { e.preventDefault(); etiqGererSheet(); return; }
    const x = e.target.closest('[data-etiqx]');
    if (x) { const id = x.dataset.etiqx; if (S.confirmEtiqX !== id) { S.confirmEtiqX = id; render(); return; }
      S.confirmEtiqX = null; enregistrerEtiquettes(etiquettes().filter(y => y.id !== id)).then(() => { if (S.filtreEtiq === id) S.filtreEtiq = ''; toast('Étiquette effacée.'); render(); }).catch(er => toast('Impossible : ' + er.message)); return; }
    const j = e.target.closest('[data-etiqj]'); if (j) { etiqJoueurSheet(j.dataset.etiqj); }
  });
  // ---------- Relances (Le Fanion) : un invité sans compte est relancé aux 7 jours, 3 fois au plus ----------
  const RELANCE_JOURS = 7, RELANCE_MAX = 3;
  const dernierEnvoi = p => Math.max(p.createdAt || 0, ...((p.relances || []).filter(Number.isFinite)));
  const sansCompte = () => ((S.bank || S.players) || []).filter(p => !hasAccepted(p) && p.id !== ownerId() && (p.phone || '').length >= 10 && !refuseTexto(p));
  const aRelancer = () => sansCompte().filter(p => (p.relances || []).length < RELANCE_MAX && Date.now() - dernierEnvoi(p) >= RELANCE_JOURS * 864e5);
  const sansReponse = () => sansCompte().filter(p => (p.relances || []).length >= RELANCE_MAX && Date.now() - dernierEnvoi(p) >= RELANCE_JOURS * 864e5);
  function relancesHtml() {
    if (!SG() || !isProprio()) return '';
    const l = aRelancer(), fin = sansReponse(); if (!l.length && !fin.length) return '';
    const jour = ms => new Date(ms).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
    return `<h2 class="pl-sec">À relancer <small>${l.length}</small></h2>
      <p class="note">Invités depuis ${RELANCE_JOURS} jours ou plus, sans compte créé. On relance ${RELANCE_MAX} fois au plus, aux ${RELANCE_JOURS} jours.</p>
      ${l.length ? `<div class="list">${l.map(p => `<div class="item pl-row"><div><b>${esc(p.name)}</b><span>${(p.relances || []).length ? `Relance ${(p.relances || []).length} / ${RELANCE_MAX} le ${jour(dernierEnvoi(p))}` : p.createdAt ? `Invité le ${jour(p.createdAt)}` : 'Invité'} · ☎ ${esc(fmtPhone(p.phone))}</span></div><span class="row" style="flex-wrap:nowrap;flex:none"><button class="btn small" data-relancer="${esc(p.id)}" type="button">Relancer (${(p.relances || []).length + 1} / ${RELANCE_MAX})</button></span></div>`).join('')}</div>` : ''}
      ${fin.length ? `<p class="note"><b>Sans réponse après ${RELANCE_MAX} relances :</b> ${fin.map(p => esc(p.name)).join(', ')}. Appelle-les, ou enlève-les de tes inactifs.</p>` : ''}`;
  }
  function relancerSheet(id) {
    const p = (S.bank || []).concat(S.players || []).find(x => x.id === id); if (!p) return;
    const d = String(p.phone || '').replace(/\D/g, ''), n = (p.relances || []).length + 1;
    openSheet(`<h3>Relancer ${esc(p.name)}</h3><p class="note">Le texto d’invitation est prêt pour le ${esc(fmtPhone(d))}. C’est la relance ${n} sur ${RELANCE_MAX}.</p>
      <div class="row"><button class="btn sms-btn" data-relsms type="button">Envoyer</button><button class="btn ghost small" data-close type="button">Reporter</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-relsms]').onclick = async () => {
        closeSheet(); if (await inviteSms(p.name, d, p.id) === false) return;   // rien n'est parti : la relance ne compte pas
        try { await Store.majJoueur(p.id, { relances: (p.relances || []).concat([Date.now()]) }); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); render(); } catch (e) { }
      };
    });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-relancer]'); if (b) relancerSheet(b.dataset.relancer); });
  // Peut être retiré en lot : ni le propriétaire, ni soi-même
  // Banque de joueurs hors du groupe : confirmés (compte créé) que l'organisateur peut ajouter au groupe, et en attente de confirmation
  function banqueHtml() {
    if (!canOrganize() || !S.bank) return '';
    const hors = filtreEtiq(S.bank.filter(p => p.membre === false)), conf = hors.filter(hasAccepted), att = hors.filter(p => !hasAccepted(p)), room = roomLeft();
    const ligne = (p, act) => `<div class="item pl-row bank-row"><div><b class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</b>${SG() ? forfaitPastille(p) : ''}${stopPastille(p)}${etiqChips(p)}<span>${SG() ? '' : hasAccepted(p) ? '<span class="pl-st ok">✓ Confirmé</span>' : '<span class="pl-st wait">En attente de confirmation</span>'}${p.phone ? ' · ☎ ' + esc(fmtPhone(p.phone)) : SG() ? ' · Pas de numéro' : ''}</span></div><span class="row" style="flex-wrap:nowrap;flex:none">${MODULE.joueurInfo ? MODULE.joueurInfo(p) : ''}${SG() && isProprio() ? `<button class="btn ghost small" data-etiqj="${esc(p.id)}" type="button" aria-label="Étiquette de ${esc(p.name)}">Étiquette</button>` : ''}${act}</span></div>`;
    const tete = SG() ? `<h2 class="pl-sec">Joueur inactif <small>${hors.length}</small></h2>` : `<h3 class="acct-h">Banque de joueurs : hors du groupe (${hors.length})</h3>
      <p class="note"><b>Banque : ${S.bank.length} / ${BANQUE_MAX} joueurs.</b> Le groupe compte ${S.players.length} / ${planOf().max} membres. ${room > 0 ? `Ajoute au groupe les joueurs confirmés (il reste ${room} place${room > 1 ? 's' : ''}).` : 'Le groupe est complet.'}</p>`;
    // Le Fanion : actif ou inactif, avec ou sans compte (demande de Francois, 4 décembre 2026) ; un seul tableau d'inactifs
    if (SG()) return `${tete}${hors.length ? `<div class="list">${hors.map(p => ligne(p, `<button class="btn small" data-membre="${esc(p.id)}" type="button">Activer</button>${p.phone && !hasAccepted(p) && isProprio() ? `<button class="btn ghost small" data-reinv="${esc(p.id)}" type="button">Renvoyer</button>` : ''}${isProprio() && p.id !== ownerId() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : '<p class="note">Aucun joueur inactif.</p>'}`;
    return `${tete}
      ${conf.length ? `<div class="list">${conf.map(p => ligne(p, `<button class="btn small" data-membre="${esc(p.id)}" type="button">${SG() ? 'Activer' : 'Ajouter'}</button>${isProprio() && p.id !== ownerId() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : (att.length && SG() ? '' : `<p class="note">${SG() ? 'Aucun joueur inactif.' : 'Aucun joueur confirmé hors du groupe.'}</p>`)}
      ${att.length ? `<h4 class="bank-h">En attente de confirmation (${att.length})</h4><p class="note">Ils doivent créer leur compte avec le texto d’invitation avant ${SG() ? 'd’être ajoutés à tes joueurs' : 'd’entrer dans le groupe'}.</p>
        <div class="list">${att.map(p => ligne(p, `${p.phone && isProprio() ? `<button class="btn ghost small" data-reinv="${esc(p.id)}" type="button">Renvoyer</button>` : ''}${isProprio() ? `<button class="btn ghost small" data-bankdel="${esc(p.id)}" type="button" aria-label="Enlever ${esc(p.name)} de la banque">✕</button>` : ''}`)).join('')}</div>` : ''}`;
  }
  const canRemove = p => canOrganize() && p.id !== ownerId() && p.id !== meId();
  function vPlayers() {
    const inviter = S.pMode === 'inviter';
    $('#barTitle').textContent = inviter ? 'Inviter un joueur' : SG() ? 'Joueur' : 'Banque de joueurs';
    // Seul le propriétaire du groupe ajoute des joueurs (nom, cellulaire, import Excel, remettre un retiré)
    const proprio = isProprio(), banque = (S.bank || S.players).length;
    return `${inviter ? `<p class="note"><b>${SG() ? 'Choisis tes joueurs parmi les joueurs confirmés de la réserve.' : 'Choisis les membres du groupe parmi les joueurs confirmés de la banque.'}</b> Un joueur est confirmé quand il a créé son compte avec le texto d’invitation.</p>` + banqueHtml() : ''}${!proprio ? `<p class="note">${SG() ? 'Seul l’organisateur' : 'Seul le propriétaire du groupe'}${(S.players.find(p => p.id === ownerId()) || {}).name ? ' (' + esc(S.players.find(p => p.id === ownerId()).name) + ')' : ''} peut ajouter des joueurs${SG() ? '' : ' à la banque'}.</p>` : SG() ? `${MODULE.joueursTete ? MODULE.joueursTete(banque) : `<section class="card banque-tete"><div><h2>Mes joueurs</h2><p class="note">${banque} joueur${banque > 1 ? 's' : ''} : ${S.players.length} actif${S.players.length > 1 ? 's' : ''} sur ${planOf().max} et ${Math.max(0, banque - S.players.length)} inactif${banque - S.players.length > 1 ? 's' : ''}. Seuls les actifs reçoivent tes invitations. <span class="sans-compte">En rouge</span> : le joueur n’a pas encore créé son compte.</p></div><button class="btn" data-ajoutj type="button" aria-label="Ajouter un joueur">Ajouter</button></section>`}${etiqBarre()}${inviter ? '' : relancesHtml()}` : `<section class="card"><h2>Ajouter un joueur à la banque</h2>
        ${banque >= BANQUE_MAX ? `<div class="full-box"><b>${SG() ? 'Ta liste est pleine' : 'La banque de joueurs est pleine'} : ${banque} / ${BANQUE_MAX}.</b><p>Enlève un joueur ${SG() ? 'de la réserve' : 'de la banque'} pour en ajouter un autre.</p></div>`
        : `<p class="note">Entre le nom et le cellulaire : un texto d’invitation est prêt à envoyer. Une fois son compte créé, le joueur est confirmé et peut être ajouté ${SG() ? 'à tes joueurs' : 'au groupe'}.</p>        <input id="newPlayer" type="text" placeholder="Prénom et nom" autocapitalize="words">
        <div class="row" style="flex-wrap:nowrap"><input id="newPhone" type="tel" inputmode="tel" placeholder="Cellulaire" style="flex:1;min-width:0"><button class="btn small" id="addPlayer" type="button">Ajouter</button></div>
        <div class="import-row"><label class="btn ghost small" for="xlsFile">Importer un fichier Excel</label><input id="xlsFile" type="file" accept=".xlsx,.xls,.csv,.ods" hidden><span class="note">Deux colonnes : le nom et le cellulaire.</span></div>`}
        </section>`}
      ${canOrganize() && S.notifs && !SG() ? (() => { const sans = S.players.filter(p => hasAccepted(p) && p.id !== meId() && (S.notifs[p.id] || 'a_activer') !== 'actif'); const bl = sans.filter(p => ['bloque', 'non_supporte'].includes(S.notifs[p.id]));
        return sans.length ? `<div class="warn notif-warn"><b>${sans.length} joueur${sans.length > 1 ? 's ne reçoivent' : ' ne reçoit'} pas les notifications :</b> ${sans.map(p => esc(p.name) + ' (' + NOTIF[S.notifs[p.id] || 'a_activer'][1].replace(/^🔕 /, '').toLowerCase() + ')').join(', ')}.
          ${bl.length ? 'Ils ne verront ni les dates, ni les rappels, ni les parties : parle-leur, ou retire-les ' + (SG() ? 'de tes joueurs.' : 'du groupe.') : 'Rappelle-leur d’ouvrir l’app et d’accepter les notifications.'}</div>` : ''; })() : ''}
      ${(() => { const dups = duplicateMap(S.players); const nd = Object.keys(dups).length; return nd ? `<div class="warn">${nd} joueurs semblent en double. Vérifie les noms marqués « Doublon ? » et retire celui de trop.</div>` : ''; })()}
      ${!SG() && !ownerId() && S.players.length ? `<div class="warn">Le groupe n’a pas encore de propriétaire (la personne qui l’administre et paie l’abonnement). <button class="linkbtn" id="claimOwner" type="button">Choisir</button></div>` : ''}
      ${SG() && !inviter ? `<div class="row pl-head"><h2 class="pl-sec">Joueur actif <small>${S.players.length} / ${planOf().max}</small></h2>${canOrganize() && S.players.length ? `<button class="btn ghost small" data-selmode type="button">${S.selMode ? 'Terminer' : 'Sélectionner'}</button>` : ''}</div>` : ''}${S.players.length && !(SG() && !inviter) ? `<div class="row pl-head"><p class="pl-count"><b>${S.players.length}</b> joueur${S.players.length > 1 ? 's' : ''} ${SG() ? `actif${S.players.length > 1 ? 's' : ''} sur ${planOf().max}` : 'dans le groupe'}</p>${canOrganize() ? `<button class="btn ghost small" data-selmode type="button">${S.selMode ? 'Terminer' : 'Sélectionner'}</button>` : ''}</div>` : ''}
      ${S.selMode ? (() => { const sel = S.sel || [], removable = S.players.filter(p => canRemove(p)); return `<div class="sel-bar"><button class="linkbtn" data-selall type="button">${sel.length === removable.length && removable.length ? 'Désélectionner' : 'Sélectionner'}</button><span class="note">${sel.length} sélectionné${sel.length > 1 ? 's' : ''}</span>${sel.length ? (S.confirmBulk ? `<button class="btn small" data-bulkdel type="button" style="background:var(--red)">Confirmer</button><button class="btn ghost small" data-bulkcancel type="button">Annuler</button>` : `<button class="btn small" data-bulkask type="button" style="background:var(--red)">Retirer (${sel.length})</button>`) : ''}</div>`; })() : ''}
      <div class="list">${filtreEtiq(S.players).length ? (() => { const dups = duplicateMap(S.players); return filtreEtiq(S.players).map((p, n) => S.selMode ? `<label class="item pl-row sel-row ${dups[p.id] ? 'dup' : ''}">${canRemove(p) ? `<input type="checkbox" data-selp="${esc(p.id)}" ${(S.sel || []).includes(p.id) ? 'checked' : ''}>` : '<span class="sel-lock" title="Ne peut pas être retiré">—</span>'}<b><span class="pl-n">${n + 1}.</span> <span class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</span>${p.id === ownerId() ? (SG() ? '' : ' <span class="owner-tag">Propriétaire</span>') : ''}${p.id === meId() ? ' <span class="note">(toi)</span>' : ''}</b></label>` : `<div class="item pl-row ${dups[p.id] ? 'dup' : ''}"><b><span class="pl-n">${n + 1}.</span> ${canOrganize() || p.id === meId() ? `<button class="name-btn${SG() && !hasAccepted(p) ? ' sans-compte' : ''}" data-rename="${esc(p.id)}" type="button">${esc(p.name)}</button>` : `<span class="${SG() && !hasAccepted(p) ? 'sans-compte' : ''}">${esc(p.name)}</span>`}${p.id === ownerId() ? (SG() ? '' : ' <span class="owner-tag">Propriétaire</span>') : !ownerId() || SG() ? '' : meId() === ownerId() ? ` <button class="role-chip ${isOrganizer(p.id) ? 'on' : ''}" data-org="${esc(p.id)}" type="button" ${!isOrganizer(p.id) && !hasAccepted(p) ? 'disabled title="Invitation pas encore acceptée"' : ''}>${isOrganizer(p.id) ? (SG() ? 'Aide ✓' : 'Organisateur ✓') : (SG() ? '+ Aide' : '+ Organisateur')}</button>` : isOrganizer(p.id) ? (SG() ? ' <span class="org-tag">Aide</span>' : ' <span class="org-tag">Organisateur</span>') : ''}${dups[p.id] ? ` <span class="dup-flag" title="Ressemble à ${esc(dups[p.id].join(', '))}">Doublon ?</span>` : ''}${plStatus(p)}${etiqChips(p)}${MODULE.joueurDates ? MODULE.joueurDates(p) : ''}</b>${S.confirmDel === p.id
        ? `<span class="row"><button class="btn small" data-delp="${esc(p.id)}" type="button" style="background:var(--red)">Confirmer</button><button class="btn ghost small" data-canceldel type="button">Annuler</button></span>`
        : `<span class="row" style="flex-wrap:nowrap;flex:none">${SPORT.cellulairesOrganisateurs && !canOrganize() && p.id !== meId() ? '' : `<button class="btn ghost small" data-phone="${esc(p.id)}" type="button">${p.phone ? '☎ ' + esc(fmtPhone(p.phone)) : p.authEmail ? '☎ ••' + esc(p.phoneHint || '') : '+ Téléphone'}</button>`}${MODULE.joueurInfo ? MODULE.joueurInfo(p) : ''}${SG() && isProprio() ? `<button class="btn ghost small" data-etiqj="${esc(p.id)}" type="button" aria-label="Étiquette de ${esc(p.name)}">Étiquette</button>` : ''}${!canOrganize() ? '' : p.id === ownerId() ? `<span class="btn ghost small moi-place"><i aria-hidden="true">${SG() ? 'Rendre inactif' : 'Retirer'}</i><span>C’est toi</span></span>` : `<button class="btn ghost small" data-askdel="${esc(p.id)}" type="button">${SG() ? 'Désactiver' : 'Retirer'}</button>`}</span>`}</div>`).join(''); })() : `<p class="note">${SG() ? (S.filtreEtiq && S.players.length ? 'Aucun joueur actif avec cette étiquette.' : 'Aucun joueur actif pour l’instant.') : 'Aucun joueur pour l\'instant.'}</p>`}</div>
      ${inviter ? '' : banqueHtml()}
      ${isProprio() && (S.retiredPl || []).length ? `<h3 class="acct-h">Joueur retiré (${S.retiredPl.length})</h3><p class="note"><b>Banque : ${S.players.length + S.retiredPl.length} / ${BANQUE_MAX} joueurs</b> (${SG() ? 'tes joueurs et les retirés' : 'groupe et retirés'} ; au-delà, les plus anciens retirés sont oubliés). Ils ne font plus partie du groupe : plus de notifications ni d’accès. Leur nom et leur cellulaire restent ici pour les remettre en un geste.</p>
        <div class="list">${S.retiredPl.map((x, i) => `<div class="item pl-row retire-row"><div><b>${esc(x.name)}</b><span>${x.phone ? '☎ ' + esc(fmtPhone(x.phone)) + ' · ' : ''}retiré le ${new Date(x.retireLe).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</span>${SPORT.cellulairesOrganisateurs && x.phone && S.players.concat(S.bank || []).some(p => p.phone === x.phone) ? `<span class="note" data-numero-pris>${NUMERO_PRIS}</span>` : ''}</div>
          <span class="row" style="flex-wrap:nowrap;flex:none">${x.phone && S.players.concat(S.bank || []).some(p => p.phone === x.phone) ? (SPORT.cellulairesOrganisateurs ? '' : `<span class="note">Déjà ${SG() ? 'dans tes joueurs' : 'dans le groupe'}</span>`) : `<button class="btn small" data-remettre="${i}" type="button">Remettre</button>`}<button class="btn ghost small" data-oublier="${i}" type="button" aria-label="Enlever ${esc(x.name)} de la banque">✕</button></span></div>`).join('')}</div>` : ''}`;
  }
  // Statut d'invitation d'un joueur : compte créé, invité en attente, ou sans cellulaire
  // Notifications de chaque joueur, pour l'organisateur (lu dans subs du groupe)

  // « 20 » → « 20,00 » ; vide reste vide
  function fmtPhone(d) { d = String(d || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6)}` : d; }
