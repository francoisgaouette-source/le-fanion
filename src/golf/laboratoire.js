  // =====================================================================
  // Laboratoire (demande de Francois, 9 décembre 2026) : une section à lui, avec trois onglets.
  //  - Mes parties : l'analyse des parties (laboParties, apprendre.js).
  //  - Mon élan : on filme son élan (ou on choisit une vidéo), on le regarde au ralenti ou image par image, on trace des
  //    lignes dessus, puis on choisit 4 images clés (adresse, sommet, impact, fin) que Samuel commente (/api/elan, worker.js).
  //    La vidéo reste sur le téléphone : seules les images clés, réduites, partent vers Samuel, et rien n'est gardé là-bas.
  //  - Mes notes : des notes privées, avec des étiquettes (table notes_labo : chacun ne voit que les siennes).
  // =====================================================================
  const LABO_ONGLETS = [['parties', 'Mes parties'], ['elan', 'Mon élan'], ['notes', 'Mes notes']];
  function vLabo() {
    $('#barTitle').textContent = 'Laboratoire';
    const t = LABO_ONGLETS.some(x => x[0] === S.laboTab) ? S.laboTab : 'parties';
    return mrTete('Laboratoire', 'Tes parties, ton élan et tes notes.', '')
      + `<div class="labo-onglets" role="tablist">${LABO_ONGLETS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === t}" class="${k === t ? 'actif' : ''}" data-labo-tab="${k}">${esc(n)}</button>`).join('')}</div>`
      + (t === 'elan' ? laboElan() : t === 'notes' ? laboNotes() : laboParties());
  }

  // ---------------- Mon élan ----------------
  // L'état de la vidéo reste ici (pas dans S) : l'adresse locale de la vidéo, la position, les lignes et les images clés
  const ELAN_CLES = ['Adresse', 'Sommet', 'Impact', 'Fin'];
  const elan = { url: '', t: 0, vitesse: 0.5, trace: false, lignes: [], cles: [null, null, null, null], note: '', reponse: '', occupe: false, erreur: '' };
  const IMAGE = 1 / 30;   // une image, à 30 images par seconde
  function laboElan() {
    setTimeout(brancherElan, 0);
    const pret = elan.cles.filter(Boolean).length;
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Filme ton élan, je te dis quoi travailler.</b> Filme de côté ou de face, à hauteur des mains, avec tout ton corps et le bâton dans l’image. Choisis ensuite les 4 images clés : je les regarde et je te réponds.</p>
        <p class="note">Ta vidéo reste sur ton téléphone. Seules les images clés me sont envoyées, et je ne les garde pas.</p></div></div>
      <section class="card elan">
        <label class="btn elan-choisir"><span aria-hidden="true">🎥</span> ${elan.url ? 'Choisir une autre vidéo' : 'Filmer ou choisir une vidéo'}<input id="elanFichier" type="file" accept="video/*" hidden></label>
        ${elan.url ? `<div class="elan-cadre"><video id="elanVid" src="${elan.url}" playsinline muted preload="auto"></video><canvas id="elanTrait" class="${elan.trace ? 'actif' : ''}"></canvas></div>
        <input id="elanPos" class="elan-pos" type="range" min="0" max="1000" value="0" aria-label="Position dans la vidéo">
        <div class="elan-ctrl">
          <button class="btn ghost small" type="button" data-elan="recule" aria-label="Une image en arrière">‹ 1 image</button>
          <button class="btn small" type="button" data-elan="jouer">▶ Jouer</button>
          <button class="btn ghost small" type="button" data-elan="avance" aria-label="Une image en avant">1 image ›</button>
          <label class="elan-vitesse">Vitesse <select id="elanVitesse">${[0.1, 0.25, 0.5, 1].map(v => `<option value="${v}" ${v === elan.vitesse ? 'selected' : ''}>${v === 1 ? 'normale' : String(v).replace('.', ',') + ' ×'}</option>`).join('')}</select></label>
        </div>
        <div class="elan-ctrl">
          <button class="btn ghost small${elan.trace ? ' actif' : ''}" type="button" data-elan="trace">✏️ ${elan.trace ? 'Tracer : en marche' : 'Tracer une ligne'}</button>
          ${elan.lignes.length ? '<button class="btn ghost small" type="button" data-elan="effacer">Effacer les lignes</button>' : ''}
        </div>
        <p class="note">${elan.trace ? 'Glisse le doigt sur la vidéo pour tracer une ligne (le plan du bâton, la ligne des épaules, la position de la tête).' : 'Avance image par image jusqu’au bon moment, puis touche l’image clé qui correspond.'}</p>
        <h3>Les images clés</h3>
        <div class="elan-cles">${ELAN_CLES.map((n, i) => `<button type="button" class="elan-cle${elan.cles[i] ? ' prise' : ''}" data-elan-cle="${i}">${elan.cles[i] ? `<img src="data:image/jpeg;base64,${elan.cles[i]}" alt="">` : '<span class="elan-vide" aria-hidden="true">＋</span>'}<b>${n}</b><small>${elan.cles[i] ? 'Reprendre' : 'Prendre cette image'}</small></button>`).join('')}</div>
        <label class="elan-note">Ce que tu sens ou ce que tu travailles (facultatif)<textarea id="elanNote" rows="2" maxlength="500" placeholder="Ex. : je tranche avec le driver">${esc(elan.note)}</textarea></label>
        <button class="btn" type="button" data-elan="samuel" ${pret < 2 || elan.occupe ? 'disabled' : ''}>${elan.occupe ? 'Samuel regarde ton élan…' : `Demander à ${esc(MARQUE.personnage)} d’analyser mon élan`}</button>
        ${pret < 2 ? '<p class="note">Choisis au moins deux images clés (les quatre, c’est mieux).</p>' : ''}` : ''}
        ${elan.erreur ? `<p class="warn">${esc(elan.erreur)}</p>` : ''}
      </section>
      ${elan.reponse ? `<section class="card elan-reponse"><h2>Ce que ${esc(MARQUE.personnage)} voit</h2><div class="elan-texte">${esc(elan.reponse).replace(/\n/g, '<br>')}</div>
        <div class="row"><button class="btn small" type="button" data-elan="garder">Garder dans mes notes</button></div></section>` : ''}`;
  }
  // Branché après chaque affichage : la vidéo, le curseur de position et le dessin des lignes
  function brancherElan() {
    const f = $('#elanFichier'); if (f && !f._b) { f._b = 1; f.onchange = () => { const x = f.files && f.files[0]; if (!x) return;
      if (elan.url) URL.revokeObjectURL(elan.url);
      Object.assign(elan, { url: URL.createObjectURL(x), t: 0, lignes: [], cles: [null, null, null, null], reponse: '', erreur: '' }); render(); }; }
    const v = $('#elanVid'), c = $('#elanTrait'), pos = $('#elanPos'); if (!v || v._b) return; v._b = 1;
    const bJouer = document.querySelector('[data-elan="jouer"]');
    const ajuster = () => { c.width = v.clientWidth; c.height = v.clientHeight; dessiner(); };
    const dessiner = (enCours) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#ffd23f';
      [...elan.lignes, ...(enCours ? [enCours] : [])].forEach(l => { g.beginPath(); g.moveTo(l[0] * c.width, l[1] * c.height); g.lineTo(l[2] * c.width, l[3] * c.height); g.stroke(); }); };
    v.onloadedmetadata = () => { v.playbackRate = elan.vitesse; if (elan.t) v.currentTime = Math.min(elan.t, v.duration || 0); ajuster(); };
    v.onloadeddata = ajuster;
    v.ontimeupdate = () => { elan.t = v.currentTime; if (pos && v.duration) pos.value = Math.round(1000 * v.currentTime / v.duration); };
    v.onplay = () => { if (bJouer) bJouer.textContent = '⏸ Pause'; };
    v.onpause = v.onended = () => { if (bJouer) bJouer.textContent = '▶ Jouer'; };
    if (pos) pos.oninput = () => { if (v.duration) { v.pause(); v.currentTime = v.duration * pos.value / 1000; } };
    window.addEventListener('resize', ajuster, { once: true });
    let dep = null;
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    c.onpointerdown = e => { if (!elan.trace) return; e.preventDefault(); c.setPointerCapture(e.pointerId); dep = pt(e); };
    c.onpointermove = e => { if (dep) dessiner([...dep, ...pt(e)]); };
    c.onpointerup = e => { if (!dep) return; const l = [...dep, ...pt(e)]; dep = null; if (Math.hypot(l[2] - l[0], l[3] - l[1]) > 0.02) { elan.lignes.push(l); render(); } else dessiner(); };
    const note = $('#elanNote'); if (note) note.oninput = () => { elan.note = note.value; };
  }
  // L'image affichée, réduite (768 px de large au plus), en JPEG : sans les lignes tracées
  function imageElan(v) {
    const k = Math.min(1, 768 / (v.videoWidth || 768)), c = document.createElement('canvas');
    c.width = Math.round((v.videoWidth || 640) * k); c.height = Math.round((v.videoHeight || 360) * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8).split(',')[1];
  }
  async function analyserElan() {
    const images = elan.cles.filter(Boolean);
    if (images.length < 2 || elan.occupe) return;
    if (Store.mode !== 'cloud' || Store.needLogin) { elan.erreur = 'Connecte-toi pour demander à Samuel.'; render(); return; }
    elan.occupe = true; elan.erreur = ''; render();
    try {
      const tok = await Store.token();
      const r = await fetch(MARQUE.api + '/api/elan', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ images, note: elan.note }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Samuel n’a pas pu répondre.');
      elan.reponse = d.text || '';
    } catch (e) { elan.erreur = e.message || 'Samuel n’a pas pu répondre. Réessaie dans un instant.'; }
    elan.occupe = false; if (S.view === 'labo') render();
    setTimeout(() => { const x = document.querySelector('.elan-reponse'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }

  // ---------------- Mes notes ----------------
  // Dans le compte (table notes_labo, privée) ; en mode local, sur l'appareil
  const NOTES_LOCAL = 'fanion.notesLabo';
  const etiquettesDe = txt => { const vu = new Set(), out = [];
    String(txt || '').split(/[,#\n]/).map(x => x.trim().slice(0, 30)).filter(Boolean).forEach(x => { const k = L.norm(x); if (!vu.has(k) && out.length < 12) { vu.add(k); out.push(x); } }); return out; };
  async function chargerNotes() {
    if (S.notesChargement) return; S.notesChargement = true;
    try {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('notes_labo').select('*').order('modifie_le', { ascending: false }); if (r.error) throw r.error; S.notesLabo = r.data || []; }
      else S.notesLabo = ls.get(NOTES_LOCAL, []) || [];
      S.notesErreur = '';
    } catch (e) { S.notesLabo = S.notesLabo || []; S.notesErreur = 'Les notes n’ont pas pu être chargées. ' + (e.message || ''); }
    S.notesChargement = false; if (S.view === 'labo') render();
  }
  async function enregistrerNote(texte, etiquettes, id) {
    texte = String(texte || '').trim().slice(0, 5000); if (!texte) { toast('Écris d’abord ta note.'); return false; }
    try {
      if (Store.mode === 'cloud') {
        const q = id ? Store.sb.from('notes_labo').update({ texte, etiquettes, modifie_le: new Date().toISOString() }).eq('id', id) : Store.sb.from('notes_labo').insert({ texte, etiquettes });
        const r = await q.select().single(); if (r.error) throw r.error;
        S.notesLabo = [r.data, ...(S.notesLabo || []).filter(n => n.id !== r.data.id)];
      } else {
        const now = new Date().toISOString(), l = (S.notesLabo || []).filter(n => n.id !== id), avant = (S.notesLabo || []).find(n => n.id === id);
        S.notesLabo = [{ id: id || 'n' + Date.now().toString(36), texte, etiquettes, cree_le: avant ? avant.cree_le : now, modifie_le: now }, ...l];
        ls.set(NOTES_LOCAL, S.notesLabo);
      }
      return true;
    } catch (e) { toast('La note n’a pas pu être enregistrée : ' + (e.message || e)); return false; }
  }
  async function effacerNote(id) {
    try {
      if (Store.mode === 'cloud') { const r = await Store.sb.from('notes_labo').delete().eq('id', id); if (r.error) throw r.error; }
      S.notesLabo = (S.notesLabo || []).filter(n => n.id !== id);
      if (Store.mode !== 'cloud') ls.set(NOTES_LOCAL, S.notesLabo);
      toast('Note effacée.');
    } catch (e) { toast('La note n’a pas pu être effacée : ' + (e.message || e)); }
    S.noteEfface = null; render();
  }
  function laboNotes() {
    if (S.notesLabo == null) { setTimeout(chargerNotes, 0); return '<p class="note">Chargement de tes notes…</p>'; }
    const toutes = S.notesLabo, compte = new Map();
    toutes.forEach(n => (n.etiquettes || []).forEach(e => { const k = L.norm(e); const x = compte.get(k) || { nom: e, n: 0 }; x.n++; compte.set(k, x); }));
    const etiq = [...compte.values()].sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, 'fr'));
    const filtre = S.notesFiltre && compte.has(L.norm(S.notesFiltre)) ? S.notesFiltre : '', cherche = L.norm(S.notesCherche || '');
    const liste = toutes.filter(n => (!filtre || (n.etiquettes || []).some(e => L.norm(e) === L.norm(filtre))) && (!cherche || L.norm(n.texte + ' ' + (n.etiquettes || []).join(' ')).includes(cherche)));
    const ed = S.noteEdit ? toutes.find(n => n.id === S.noteEdit) : null;
    const quand = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${S.notesErreur ? `<p class="warn">${esc(S.notesErreur)}</p>` : ''}
      <section class="card notes-form"><h2>${ed ? 'Modifier la note' : 'Nouvelle note'}</h2>
        <textarea id="noteTexte" rows="4" maxlength="5000" placeholder="Ce que tu as appris, ce que tu travailles, un conseil reçu…">${esc(ed ? ed.texte : S.noteBrouillon || '')}</textarea>
        <label class="notes-etiq">Étiquettes <small>(séparées par des virgules)</small><input id="noteEtiq" type="text" maxlength="300" placeholder="driver, tempo, petit jeu" value="${esc(ed ? (ed.etiquettes || []).join(', ') : S.noteEtiqBrouillon || '')}"></label>
        ${etiq.length ? `<div class="notes-sugg">${etiq.slice(0, 12).map(x => `<button type="button" class="chip" data-note-ajout-etiq="${esc(x.nom)}">+ ${esc(x.nom)}</button>`).join('')}</div>` : ''}
        <div class="row"><button class="btn" type="button" data-note="enregistrer">${ed ? 'Enregistrer' : 'Ajouter la note'}</button>${ed ? '<button class="btn ghost" type="button" data-note="annuler">Annuler</button>' : ''}</div>
        <p class="note">${Store.mode === 'cloud' ? 'Tes notes sont privées : toi seul les vois, sur tous tes appareils.' : 'En mode local, tes notes restent sur cet appareil.'}</p></section>
      <section class="card notes-liste"><div class="notes-tete"><h2>Mes notes <small>${toutes.length}</small></h2>
          <input id="noteCherche" type="search" placeholder="Chercher" value="${esc(S.notesCherche || '')}" aria-label="Chercher dans mes notes"></div>
        ${etiq.length ? `<div class="notes-filtre"><button type="button" class="chip${filtre ? '' : ' actif'}" data-note-filtre="">Toutes</button>${etiq.map(x => `<button type="button" class="chip${L.norm(filtre) === L.norm(x.nom) ? ' actif' : ''}" data-note-filtre="${esc(x.nom)}">${esc(x.nom)} <small>${x.n}</small></button>`).join('')}</div>` : ''}
        ${liste.length ? liste.map(n => `<article class="note-carte"><div class="note-quand">${esc(quand(n.modifie_le || n.cree_le))}</div><p class="note-texte">${esc(n.texte).replace(/\n/g, '<br>')}</p>
            ${(n.etiquettes || []).length ? `<div class="note-etiqs">${n.etiquettes.map(e => `<button type="button" class="chip" data-note-filtre="${esc(e)}">${esc(e)}</button>`).join('')}</div>` : ''}
            <div class="row note-actions">${S.noteEfface === n.id ? `<span>Effacer cette note?</span><button class="btn small danger" type="button" data-note-effacer-oui="${esc(n.id)}">Oui, effacer</button><button class="btn ghost small" type="button" data-note="annuler-effacer">Non</button>`
              : `<button class="linkbtn" type="button" data-note-modifier="${esc(n.id)}">Modifier</button><button class="linkbtn" type="button" data-note-effacer="${esc(n.id)}">Effacer</button>`}</div></article>`).join('')
          : `<p class="note">${toutes.length ? 'Aucune note ne correspond.' : 'Pas encore de note. Écris la première ci-dessus.'}</p>`}</section>`;
  }

  // ---------------- Les clics ----------------
  document.addEventListener('click', async e => {
    if (S.view !== 'labo' || !e.target.closest) return;
    const tab = e.target.closest('[data-labo-tab]'); if (tab) { S.laboTab = tab.dataset.laboTab; render(); return; }
    // Mon élan
    const a = e.target.closest('[data-elan]'), v = $('#elanVid');
    if (a) {
      const k = a.dataset.elan;
      if (k === 'jouer' && v) { if (v.paused) { v.playbackRate = elan.vitesse; v.play().catch(() => { }); } else v.pause(); }
      else if ((k === 'avance' || k === 'recule') && v) { v.pause(); v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + (k === 'avance' ? IMAGE : -IMAGE))); }
      else if (k === 'trace') { elan.trace = !elan.trace; render(); }
      else if (k === 'effacer') { elan.lignes = []; render(); }
      else if (k === 'samuel') analyserElan();
      else if (k === 'garder') { if (await enregistrerNote(`Mon élan, selon ${MARQUE.personnage} :\n${elan.reponse}`, ['élan', MARQUE.personnage])) { toast('Gardé dans tes notes.'); S.laboTab = 'notes'; S.notesFiltre = 'élan'; render(); } }
      return;
    }
    const cle = e.target.closest('[data-elan-cle]');
    if (cle && v) { if (v.readyState < 2) { toast('La vidéo se charge encore.'); return; } v.pause(); elan.cles[+cle.dataset.elanCle] = imageElan(v); render(); return; }
    // Mes notes
    const n = e.target.closest('[data-note]');
    if (n) {
      const k = n.dataset.note;
      if (k === 'enregistrer') { const t = $('#noteTexte').value, et = etiquettesDe($('#noteEtiq').value);
        if (await enregistrerNote(t, et, S.noteEdit)) { toast(S.noteEdit ? 'Note enregistrée.' : 'Note ajoutée.'); S.noteEdit = null; S.noteBrouillon = ''; S.noteEtiqBrouillon = ''; render(); } }
      else if (k === 'annuler') { S.noteEdit = null; render(); }
      else if (k === 'annuler-effacer') { S.noteEfface = null; render(); }
      return;
    }
    const aj = e.target.closest('[data-note-ajout-etiq]');
    if (aj) { const i = $('#noteEtiq'), l = etiquettesDe(i.value); if (!l.some(x => L.norm(x) === L.norm(aj.dataset.noteAjoutEtiq))) l.push(aj.dataset.noteAjoutEtiq); i.value = l.join(', '); S.noteEtiqBrouillon = i.value; return; }
    const fi = e.target.closest('[data-note-filtre]'); if (fi) { S.notesFiltre = fi.dataset.noteFiltre; render(); return; }
    const mo = e.target.closest('[data-note-modifier]'); if (mo) { S.noteEdit = mo.dataset.noteModifier; render(); setTimeout(() => { const x = $('#noteTexte'); if (x) { x.focus(); x.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 40); return; }
    const ef = e.target.closest('[data-note-effacer]'); if (ef) { S.noteEfface = ef.dataset.noteEffacer; render(); return; }
    const oui = e.target.closest('[data-note-effacer-oui]'); if (oui) effacerNote(oui.dataset.noteEffacerOui);
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'elanVitesse') { elan.vitesse = +e.target.value; const v = $('#elanVid'); if (v) v.playbackRate = elan.vitesse; } });
  document.addEventListener('input', e => {
    if (!e.target) return;
    if (e.target.id === 'noteTexte' && !S.noteEdit) S.noteBrouillon = e.target.value;
    else if (e.target.id === 'noteEtiq' && !S.noteEdit) S.noteEtiqBrouillon = e.target.value;
    else if (e.target.id === 'noteCherche') { S.notesCherche = e.target.value; clearTimeout(S._ncT); S._ncT = setTimeout(() => { render(); const x = $('#noteCherche'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); }
  });
