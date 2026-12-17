  // =====================================================================
  // Laboratoire (demande de Francois, 9 décembre 2026) : une section à lui, avec trois onglets.
  //  - Mes parties : l'analyse des parties (laboParties, apprendre.js).
  //  - Mon élan : on filme son élan (ou on choisit une vidéo), on le regarde au ralenti ou image par image, on trace des
  //    lignes dessus, puis on choisit 4 images clés (adresse, sommet, impact, fin) que Samuel commente (/api/elan, worker.js).
  //    La vidéo reste sur le téléphone : seules les images clés, réduites, partent vers Samuel, et rien n'est gardé là-bas.
  //  - Mes notes : des notes privées, avec des étiquettes (table notes_labo : chacun ne voit que les siennes).
  // =====================================================================
  const LABO_ONGLETS = [['parties', 'Partie'], ['elan', 'Mon élan'], ['notes', 'Note']];
  function vLabo() {
    $('#barTitle').textContent = 'Laboratoire';
    // Sans compte (réponse par lien) : un refus poli, même en arrivant par l'adresse. Le forfait gratuit a déjà son verrou (vueFermee).
    if (S.sansCompte || Store.needLogin) return mrTete('Laboratoire', 'Ton golf, rien que le tien.', '')
      + `<section class="card"><h2>Le Laboratoire est pour ceux qui ont un compte</h2><p class="note">Tu y vois tes parties, ton élan filmé et tes notes. ${SPORT.ouvert ? 'Crée ton compte, c’est gratuit : ton Laboratoire est à toi, et à personne d’autre.' : `Avec le forfait ${esc(NF('participant'))} ou ${esc(NF('organisateur'))}, c’est à toi, et à personne d’autre.`}</p></section>`;
    const onglets = expAUneOuverte() ? [...LABO_ONGLETS, ['experiences', 'Expérience']] : LABO_ONGLETS;   // golf/experiences.js
    const t = onglets.some(x => x[0] === S.laboTab) ? S.laboTab : 'parties';
    return mrTete('Laboratoire', 'Tes parties, ton élan et tes notes.', '')
      + `<div class="labo-onglets" role="tablist">${onglets.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === t}" class="${k === t ? 'actif' : ''}" data-labo-tab="${k}">${esc(n)}</button>`).join('')}</div>`
      + (t === 'elan' ? laboElan() : t === 'notes' ? laboNotes() : t === 'experiences' ? laboExperiences() : laboParties());
  }

  // ---------------- Mon élan ----------------
  // L'état de la vidéo reste ici (pas dans S) : l'adresse locale de la vidéo, la position, les lignes et les images clés.
  // temps : le moment de chaque image clé dans la vidéo, pour le tempo. b : le deuxième élan, pour comparer côte à côte.
  const ELAN_CLES = ['Adresse', 'Sommet', 'Impact', 'Fin'];
  const ELAN_AIDE = ['juste avant que le bâton parte', 'le haut de la montée', 'le bâton touche la balle', 'la fin de l’élan'];
  const ELAN_SAMUEL = ['samuel-adresse', 'samuel-haut-elan', 'samuel-impact', 'samuel-fin-elan'];   // les poses de l'Académie
  const elan = { url: '', t: 0, vitesse: 0.5, trace: false, lignes: [], cles: [null, null, null, null], temps: [null, null, null, null], note: '', reponse: '', occupe: false, erreur: '', comp: '', b: { url: '', t: 0 } };
  const IMAGE = 1 / 30;   // une image, à 30 images par seconde
  const sec = x => x.toFixed(2).replace('.', ',') + ' s';
  // Le tempo (demande de Francois, 9 décembre 2026) : le temps de la montée (adresse → sommet) sur celui de la descente
  // (sommet → impact). Chez les bons joueurs, autour de 3 pour 1. Le rapport reste juste même si la vidéo est au ralenti.
  function tempoElan() {
    const [a, s, i] = elan.temps;
    if (a == null || s == null || i == null || !(s > a && i > s)) return null;
    const montee = s - a, descente = i - s;
    return { montee, descente, rapport: montee / descente };
  }
  function tempoHtml() {
    const t = tempoElan();
    if (!t) return elan.temps.filter(x => x != null).length >= 2 && elan.temps[0] != null && elan.temps[1] != null && elan.temps[2] != null
      ? '<p class="warn">Pour le tempo, les images Adresse, Sommet et Impact doivent être dans l’ordre de la vidéo.</p>'
      : '<p class="note">Prends l’adresse, le sommet et l’impact : je mesure ton tempo.</p>';
    const r = t.rapport, txt = r.toFixed(1).replace('.', ',');
    const avis = r < 2.3 ? 'Ta montée est rapide par rapport à ta descente. Essaie de monter plus calmement : compte « un, deux, trois » en montant et « quatre » à l’impact.'
      : r > 3.8 ? 'Ta montée est lente par rapport à ta descente. Ce n’est pas grave en soi, mais garde le même rythme d’un coup à l’autre, et laisse le bâton descendre sans ralentir.'
      : 'Tu es dans la zone des bons joueurs (autour de 3 pour 1). Garde ce rythme-là!';
    return `<div class="elan-tempo"><div class="labo-chiffres"><div><span>Montée</span><b>${sec(t.montee)}</b></div><div><span>Descente</span><b>${sec(t.descente)}</b></div><div><span>Tempo</span><b>${txt} pour 1</b><small>les pros : environ 3 pour 1</small></div></div>
      <p>${avis}</p><p class="note">Si ta vidéo est au ralenti, les secondes sont étirées, mais le tempo (le rapport) reste juste.</p></div>`;
  }
  function laboElan() {
    setTimeout(brancherElan, 0);
    const pret = elan.cles.filter(Boolean).length, deux = elan.comp === 'video' && elan.b.url;
    const cadreA = `<div class="elan-un">${deux ? '<b class="elan-qui">Élan 1</b>' : ''}<div class="elan-cadre"><video id="elanVid" src="${elan.url}" playsinline muted preload="auto"></video><canvas id="elanTrait" class="${elan.trace ? 'actif' : ''}"></canvas></div>
        <input id="elanPos" class="elan-pos" type="range" min="0" max="1000" value="0" aria-label="Position dans la vidéo"></div>`;
    const cadreB = deux ? `<div class="elan-un"><b class="elan-qui">Élan 2 <label class="linkbtn">changer<input id="elanFichierB" type="file" accept="video/*" hidden></label></b><div class="elan-cadre"><video id="elanVidB" src="${elan.b.url}" playsinline muted preload="auto"></video></div>
        <input id="elanPosB" class="elan-pos" type="range" min="0" max="1000" value="0" aria-label="Position dans la deuxième vidéo"></div>` : '';
    // L'analyse automatique d'abord (golf/elan-auto.js, 17 décembre 2026) ; les outils à la main restent, repliés
    return eaHtml() + `<details class="ea-main"${elan.url ? ' open' : ''}><summary>Regarder et tracer à la main</summary><div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Filme ton élan, je te dis quoi travailler.</b> Filme de côté ou de face, à hauteur des mains, avec tout ton corps et le bâton dans l’image. Choisis ensuite les 4 images clés : je mesure ton tempo, je te montre mes poses à côté des tiennes, et je te dis quoi travailler.</p>
        <p class="note">Ta vidéo reste sur ton téléphone. Seules les images clés me sont envoyées, et je ne les garde pas.</p></div></div>
      <section class="card elan">
        <label class="btn elan-choisir"><span aria-hidden="true">🎥</span> ${elan.url ? 'Choisir une autre vidéo' : 'Filmer ou choisir une vidéo'}<input id="elanFichier" type="file" accept="video/*" hidden></label>
        ${elan.url ? `<div class="${deux ? 'elan-duo' : ''}">${cadreA}${cadreB}</div>
        <div class="elan-ctrl">
          <button class="btn ghost small" type="button" data-elan="recule" aria-label="Une image en arrière">‹ 1 image</button>
          <button class="btn small" type="button" data-elan="jouer">▶ ${deux ? 'Jouer les deux' : 'Jouer'}</button>
          <button class="btn ghost small" type="button" data-elan="avance" aria-label="Une image en avant">1 image ›</button>
          <label class="elan-vitesse">Vitesse <select id="elanVitesse">${[0.1, 0.25, 0.5, 1].map(v => `<option value="${v}" ${v === elan.vitesse ? 'selected' : ''}>${v === 1 ? 'normale' : String(v).replace('.', ',') + ' ×'}</option>`).join('')}</select></label>
        </div>
        ${deux ? '<p class="note">Place chaque vidéo au même moment avec sa barre (par exemple à l’adresse), puis joue ou avance : les deux élans avancent ensemble.</p>' : ''}
        <div class="elan-ctrl">
          <button class="btn ghost small${elan.trace ? ' actif' : ''}" type="button" data-elan="trace">✏️ ${elan.trace ? 'Tracer : en marche' : 'Tracer une ligne'}</button>
          ${elan.lignes.length ? '<button class="btn ghost small" type="button" data-elan="effacer">Effacer le tracé</button>' : ''}
        </div>
        <p class="note">${elan.trace ? 'Glisse le doigt sur la vidéo pour tracer une ligne (le plan du bâton, la ligne des épaules, la position de la tête).' : 'Avance image par image jusqu’au bon moment, puis touche l’image clé qui correspond.'}</p>
        <h3>Image clé</h3>
        <div class="elan-cles">${ELAN_CLES.map((n, i) => `<button type="button" class="elan-cle${elan.cles[i] ? ' prise' : ''}" data-elan-cle="${i}">${elan.cles[i] ? `<img src="data:image/jpeg;base64,${elan.cles[i]}" alt="">` : '<span class="elan-vide" aria-hidden="true">＋</span>'}<b>${n}</b><small>${elan.cles[i] ? 'Reprendre' : esc(ELAN_AIDE[i])}</small></button>`).join('')}</div>
        <h3>Ton tempo</h3>
        ${tempoHtml()}
        <h3>Comparer</h3>
        <div class="elan-ctrl elan-comp">
          <button class="btn ghost small${elan.comp === 'samuel' ? ' actif' : ''}" type="button" data-elan="comp-samuel">À côté de ${esc(MARQUE.personnage)}</button>
          <button class="btn ghost small${elan.comp === 'video' ? ' actif' : ''}" type="button" data-elan="comp-video">Avec un autre de mes élans</button>
        </div>
        ${elan.comp === 'samuel' ? `<div class="elan-paires">${ELAN_CLES.map((n, i) => `<figure><div>${elan.cles[i] ? `<img src="data:image/jpeg;base64,${elan.cles[i]}" alt="Toi : ${n}">` : `<span class="elan-vide">Prends l’image « ${n} »</span>`}<img src="personnages/${ELAN_SAMUEL[i]}.webp" alt="${esc(MARQUE.personnage)} : ${n}"></div><figcaption>${n} : toi · ${esc(MARQUE.personnage)}</figcaption></figure>`).join('')}</div>` : ''}
        ${elan.comp === 'video' && !elan.b.url ? `<label class="btn ghost elan-choisir"><span aria-hidden="true">🎥</span> Choisir le deuxième élan<input id="elanFichierB" type="file" accept="video/*" hidden></label><p class="note">Par exemple ton élan du mois dernier, ou celui d’un ami. Les deux vidéos restent sur ton téléphone.</p>` : ''}
        <label class="elan-note">Ce que tu sens ou ce que tu travailles (facultatif)<textarea id="elanNote" rows="2" maxlength="500" placeholder="Ex. : je tranche avec le driver">${esc(elan.note)}</textarea></label>
        <button class="btn" type="button" data-elan="samuel" ${pret < 2 || elan.occupe ? 'disabled' : ''}>${elan.occupe ? 'Samuel regarde ton élan…' : `Demander à ${esc(MARQUE.personnage)} d’analyser mon élan`}</button>
        ${pret < 2 ? '<p class="note">Choisis au moins deux images clés (les quatre, c’est mieux).</p>' : ''}` : ''}
        ${elan.erreur ? `<p class="warn">${esc(elan.erreur)}</p>` : ''}
      </section>
      ${elan.reponse ? `<section class="card elan-reponse"><h2>Ce que ${esc(MARQUE.personnage)} voit</h2><div class="elan-texte">${esc(elan.reponse).replace(/\n/g, '<br>')}</div>
        <div class="row"><button class="btn small" type="button" data-elan="garder">Garder en note</button></div></section>` : ''}</details>`;
  }
  const vidsElan = () => [$('#elanVid'), elan.comp === 'video' ? $('#elanVidB') : null].filter(Boolean);
  // Branché après chaque affichage : les vidéos, les curseurs de position et le dessin des lignes
  function brancherElan() {
    const f = $('#elanFichier'); if (f && !f._b) { f._b = 1; f.onchange = () => { const x = f.files && f.files[0]; if (!x) return;
      if (elan.url) URL.revokeObjectURL(elan.url);
      Object.assign(elan, { url: URL.createObjectURL(x), t: 0, lignes: [], cles: [null, null, null, null], temps: [null, null, null, null], reponse: '', erreur: '' }); render(); }; }
    const fb = $('#elanFichierB'); if (fb && !fb._b) { fb._b = 1; fb.onchange = () => { const x = fb.files && fb.files[0]; if (!x) return;
      if (elan.b.url) URL.revokeObjectURL(elan.b.url);
      elan.b = { url: URL.createObjectURL(x), t: 0 }; render(); }; }
    const vb = $('#elanVidB'), posB = $('#elanPosB');
    if (vb && !vb._b) { vb._b = 1;
      vb.onloadedmetadata = () => { vb.playbackRate = elan.vitesse; if (elan.b.t) vb.currentTime = Math.min(elan.b.t, vb.duration || 0); };
      vb.ontimeupdate = () => { elan.b.t = vb.currentTime; if (posB && vb.duration) posB.value = Math.round(1000 * vb.currentTime / vb.duration); };
      if (posB) posB.oninput = () => { if (vb.duration) { vb.pause(); vb.currentTime = vb.duration * posB.value / 1000; } }; }
    const v = $('#elanVid'), c = $('#elanTrait'), pos = $('#elanPos'); if (!v || v._b) return; v._b = 1;
    const bJouer = document.querySelector('[data-elan="jouer"]'), deux = !!vb;
    const ajuster = () => { c.width = v.clientWidth; c.height = v.clientHeight; dessiner(); };
    const dessiner = (enCours) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = '#ffd23f';
      [...elan.lignes, ...(enCours ? [enCours] : [])].forEach(l => { g.beginPath(); g.moveTo(l[0] * c.width, l[1] * c.height); g.lineTo(l[2] * c.width, l[3] * c.height); g.stroke(); }); };
    v.onloadedmetadata = () => { v.playbackRate = elan.vitesse; if (elan.t) v.currentTime = Math.min(elan.t, v.duration || 0); ajuster(); };
    v.onloadeddata = ajuster;
    v.ontimeupdate = () => { elan.t = v.currentTime; if (pos && v.duration) pos.value = Math.round(1000 * v.currentTime / v.duration); };
    v.onplay = () => { if (bJouer) bJouer.textContent = '⏸ Pause'; };
    v.onpause = v.onended = () => { if (bJouer) bJouer.textContent = deux ? '▶ Jouer les deux' : '▶ Jouer'; };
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
    const t = tempoElan();
    const note = [elan.note.trim(), t ? `Tempo mesuré dans la vidéo : montée ${sec(t.montee)}, descente ${sec(t.descente)}, ${t.rapport.toFixed(1)} pour 1.` : ''].filter(Boolean).join(' ');
    try {
      const tok = await Store.token();
      const r = await fetch(MARQUE.api + '/api/elan', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ images, note }) });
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
    S.notesChargement = false; if (S.view === 'labo' || S.view === 'game') render();
  }
  async function enregistrerNote(texte, etiquettes, id, terrain = '', trou = null) {
    terrain = String(terrain || '').trim().slice(0, 120); trou = terrain && +trou >= 1 && +trou <= 27 ? +trou : null;
    texte = String(texte || '').trim().slice(0, 5000); if (!texte) { toast('Écris d’abord ta note.'); return false; }
    try {
      if (Store.mode === 'cloud') {
        const q = id ? Store.sb.from('notes_labo').update({ texte, etiquettes, terrain, trou, modifie_le: new Date().toISOString() }).eq('id', id) : Store.sb.from('notes_labo').insert({ texte, etiquettes, terrain, trou });
        const r = await q.select().single(); if (r.error) throw r.error;
        S.notesLabo = [r.data, ...(S.notesLabo || []).filter(n => n.id !== r.data.id)];
      } else {
        const now = new Date().toISOString(), l = (S.notesLabo || []).filter(n => n.id !== id), avant = (S.notesLabo || []).find(n => n.id === id);
        S.notesLabo = [{ id: id || 'n' + Date.now().toString(36), texte, etiquettes, terrain, trou, cree_le: avant ? avant.cree_le : now, modifie_le: now }, ...l];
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
    const carnet = S.notesFiltre === '⛳';
    const liste = toutes.filter(n => (carnet ? n.terrain : !filtre || (n.etiquettes || []).some(e => L.norm(e) === L.norm(filtre))) && (!cherche || L.norm(n.texte + ' ' + (n.etiquettes || []).join(' ')).includes(cherche)));
    const ed = S.noteEdit ? toutes.find(n => n.id === S.noteEdit) : null;
    const quand = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${S.notesErreur ? `<p class="warn">${esc(S.notesErreur)}</p>` : ''}
      <section class="card notes-form"><h2>${ed ? 'Modifier la note' : 'Nouvelle note'}</h2>
        <textarea id="noteTexte" rows="4" maxlength="5000" placeholder="Ce que tu as appris, ce que tu travailles, un conseil reçu…">${esc(ed ? ed.texte : S.noteBrouillon || '')}</textarea>
        <label class="notes-etiq">Étiquettes <small>(séparées par des virgules)</small><input id="noteEtiq" type="text" maxlength="300" placeholder="driver, tempo, petit jeu" value="${esc(ed ? (ed.etiquettes || []).join(', ') : S.noteEtiqBrouillon || '')}"></label>
        <div class="notes-lieu"><label>Terrain <small>(facultatif : pour ton carnet de terrain)</small><input id="noteTerrain" type="text" maxlength="120" list="noteTerrains" placeholder="Ex. : Club de golf Pelland" value="${esc(ed ? ed.terrain || '' : S.noteTerrainBrouillon || '')}"></label>
          <label>Trou<select id="noteTrou"><option value="">Tout le terrain</option>${Array.from({ length: 18 }, (_, i) => i + 1).map(n => `<option value="${n}" ${String(ed ? ed.trou || '' : S.noteTrouBrouillon || '') === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <datalist id="noteTerrains">${terrainsConnus().map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
        ${etiq.length ? `<div class="notes-sugg">${etiq.slice(0, 12).map(x => `<button type="button" class="chip" data-note-ajout-etiq="${esc(x.nom)}">+ ${esc(x.nom)}</button>`).join('')}</div>` : ''}
        <div class="row"><button class="btn" type="button" data-note="enregistrer">${ed ? 'Enregistrer' : 'Ajouter la note'}</button>${ed ? '<button class="btn ghost" type="button" data-note="annuler">Annuler</button>' : ''}</div>
        <p class="note">Avec un terrain et un trou, ta note apparaît sur la carte de pointage quand tu joues ce trou.</p>
        <p class="note">${Store.mode === 'cloud' ? 'Tes notes sont privées : toi seul les vois, sur tous tes appareils.' : 'En mode local, tes notes restent sur cet appareil.'}</p></section>
      <section class="card notes-liste"><div class="notes-tete"><h2>Note <small>${toutes.length}</small></h2>
          <input id="noteCherche" type="search" placeholder="Chercher" value="${esc(S.notesCherche || '')}" aria-label="Chercher dans mes notes"></div>
        ${etiq.length || toutes.some(n => n.terrain) ? `<div class="notes-filtre"><button type="button" class="chip${filtre || carnet ? '' : ' actif'}" data-note-filtre="">Tout</button>${toutes.some(n => n.terrain) ? `<button type="button" class="chip${carnet ? ' actif' : ''}" data-note-filtre="⛳">⛳ Carnet de terrain</button>` : ''}${etiq.map(x => `<button type="button" class="chip${L.norm(filtre) === L.norm(x.nom) ? ' actif' : ''}" data-note-filtre="${esc(x.nom)}">${esc(x.nom)} <small>${x.n}</small></button>`).join('')}</div>` : ''}
        ${liste.length ? liste.map(n => `<article class="note-carte"><div class="note-quand">${esc(quand(n.modifie_le || n.cree_le))}${n.terrain ? ` · <span class="note-lieu">⛳ ${esc(n.terrain.replace(/^Club de golf /i, ''))}${n.trou ? ` · trou ${n.trou}` : ''}</span>` : ''}</div><p class="note-texte">${esc(n.texte).replace(/\n/g, '<br>')}</p>
            ${(n.etiquettes || []).length ? `<div class="note-etiqs">${n.etiquettes.map(e => `<button type="button" class="chip" data-note-filtre="${esc(e)}">${esc(e)}</button>`).join('')}</div>` : ''}
            <div class="row note-actions">${S.noteEfface === n.id ? `<span>Effacer cette note?</span><button class="btn small danger" type="button" data-note-effacer-oui="${esc(n.id)}">Oui, effacer</button><button class="btn ghost small" type="button" data-note="annuler-effacer">Non</button>`
              : `<button class="linkbtn" type="button" data-note-modifier="${esc(n.id)}">Modifier</button><button class="linkbtn" type="button" data-note-effacer="${esc(n.id)}">Effacer</button>`}</div></article>`).join('')
          : `<p class="note">${toutes.length ? 'Aucune note ne correspond.' : 'Pas encore de note. Écris la première ci-dessus.'}</p>`}</section>`;
  }

  // ---------------- Le carnet de terrain (demande de Francois, 9 décembre 2026) ----------------
  // Les terrains déjà joués (et le catalogue du Québec s'il est chargé), pour remplir le champ « Terrain »
  function terrainsConnus() {
    const m = new Map();
    [S.game, ...(S.laboList || []), ...(S.historyList || [])].forEach(g => { const n = g && g.course && g.course.name; if (n) m.set(L.norm(n), n); });
    if (m.size < 400) (window.QC_COURSES || []).forEach(c => { if (c.name && !m.has(L.norm(c.name))) m.set(L.norm(c.name), c.name); });
    return [...m.values()].slice(0, 400);
  }
  const memeTerrain = (a, b) => !!a && !!b && L.norm(a).replace(/^club de golf /, '') === L.norm(b).replace(/^club de golf /, '');
  // Sur la carte de pointage : mes notes pour ce trou (et, au trou 1, celles de tout le terrain). Privées : seulement les miennes.
  function carnetTrou(g, h) {
    if (!g || !g.course || vueFermee('labo')) return '';
    if (S.notesLabo == null) { if (Store.mode !== 'cloud' || !Store.needLogin) setTimeout(chargerNotes, 0); return ''; }
    const l = S.notesLabo.filter(n => memeTerrain(n.terrain, g.course.name) && (n.trou === h || (!n.trou && h === (L.holeRange(g)[0] || 1))));
    const ajout = `<button class="linkbtn" type="button" data-carnet-ajout="${h}">+ Note pour ce trou</button>`;
    if (!l.length) return `<div class="carnet-trou vide">${ajout}</div>`;
    return `<div class="carnet-trou"><b>📝 Ton carnet${l.some(n => !n.trou) ? '' : ` · trou ${h}`}</b>${l.map(n => `<p>${n.trou ? '' : '<small>Tout le terrain : </small>'}${esc(n.texte).replace(/\n/g, '<br>')}</p>`).join('')}${ajout}</div>`;
  }

  // ---------------- Les clics ----------------
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('[data-carnet-ajout]'); if (!c || !S.game) return;
    Object.assign(S, { laboTab: 'notes', noteEdit: null, noteTerrainBrouillon: S.game.course.name, noteTrouBrouillon: c.dataset.carnetAjout, notesFiltre: '' });
    go('labo'); setTimeout(() => { const x = $('#noteTexte'); if (x) { x.focus(); x.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, 60);
  });
  document.addEventListener('click', async e => {
    if (S.view !== 'labo' || !e.target.closest) return;
    const tab = e.target.closest('[data-labo-tab]'); if (tab) { S.laboTab = tab.dataset.laboTab; render(); return; }
    // Mon élan
    const a = e.target.closest('[data-elan]'), v = $('#elanVid');
    if (a) {
      const k = a.dataset.elan;
      const vs = vidsElan();
      if (k === 'jouer' && v) { if (v.paused) vs.forEach(x => { x.playbackRate = elan.vitesse; x.play().catch(() => { }); }); else vs.forEach(x => x.pause()); }
      else if ((k === 'avance' || k === 'recule') && v) vs.forEach(x => { x.pause(); x.currentTime = Math.max(0, Math.min(x.duration || 0, x.currentTime + (k === 'avance' ? IMAGE : -IMAGE))); });
      else if (k === 'comp-samuel' || k === 'comp-video') { const c = k === 'comp-samuel' ? 'samuel' : 'video'; elan.comp = elan.comp === c ? '' : c; render(); }
      else if (k === 'trace') { elan.trace = !elan.trace; render(); }
      else if (k === 'effacer') { elan.lignes = []; render(); }
      else if (k === 'samuel') analyserElan();
      else if (k === 'garder') { if (await enregistrerNote(`Mon élan, selon ${MARQUE.personnage} :\n${elan.reponse}`, ['élan', MARQUE.personnage])) { toast('Gardé dans tes notes.'); S.laboTab = 'notes'; S.notesFiltre = 'élan'; render(); } }
      return;
    }
    const cle = e.target.closest('[data-elan-cle]');
    if (cle && v) { if (v.readyState < 2) { toast('La vidéo se charge encore.'); return; } v.pause(); elan.cles[+cle.dataset.elanCle] = imageElan(v); elan.temps[+cle.dataset.elanCle] = v.currentTime; render(); return; }
    // Mes notes
    const n = e.target.closest('[data-note]');
    if (n) {
      const k = n.dataset.note;
      if (k === 'enregistrer') { const t = $('#noteTexte').value, et = etiquettesDe($('#noteEtiq').value);
        if (await enregistrerNote(t, et, S.noteEdit, $('#noteTerrain').value, $('#noteTrou').value)) { toast(S.noteEdit ? 'Note enregistrée.' : 'Note ajoutée.'); S.noteEdit = null; S.noteBrouillon = ''; S.noteEtiqBrouillon = ''; S.noteTerrainBrouillon = ''; S.noteTrouBrouillon = ''; render(); } }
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
  document.addEventListener('change', e => { if (e.target && e.target.id === 'elanVitesse') { elan.vitesse = +e.target.value; vidsElan().forEach(v => { v.playbackRate = elan.vitesse; }); } });
  document.addEventListener('input', e => {
    if (!e.target) return;
    if (e.target.id === 'noteTexte' && !S.noteEdit) S.noteBrouillon = e.target.value;
    else if (e.target.id === 'noteEtiq' && !S.noteEdit) S.noteEtiqBrouillon = e.target.value;
    else if (e.target.id === 'noteTerrain' && !S.noteEdit) S.noteTerrainBrouillon = e.target.value;
    else if (e.target.id === 'noteTrou' && !S.noteEdit) S.noteTrouBrouillon = e.target.value;
    else if (e.target.id === 'noteCherche') { S.notesCherche = e.target.value; clearTimeout(S._ncT); S._ncT = setTimeout(() => { render(); const x = $('#noteCherche'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); }
  });
