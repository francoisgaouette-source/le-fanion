  // =====================================================================
  // Mon élan, automatique (Francois, 17 décembre 2026 : « Tu demandes un vidéo de derrière, un de face et tu fais toute
  // l'analyse, tu traces des lignes et tu commentes. Tu détermines les images clés. »)
  //  1. Le joueur donne une vidéo prise de derrière (ligne de jeu) et une de face (une seule suffit pour commencer).
  //  2. Sur le téléphone même, MediaPipe (Google, Apache 2.0) repère 33 points du corps sur chaque image. La vidéo ne part pas.
  //  3. L'app trouve les 6 images clés à partir du mouvement des mains : adresse, montée, haut de l'élan, descente, impact, fin.
  //  4. Elle trace les lignes (colonne, colonne à l'adresse, épaules, hanches, tête, chemin des mains) et prend les mesures.
  //  5. Avec l'accord du joueur, deux planches réduites (6 images par vue) et les mesures partent à Samuel (/api/elan),
  //     qui commente en mots simples. Rien n'est gardé là-bas. Limite connue : l'outil suit le corps, pas le bâton.
  // =====================================================================
  const EA_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
  const EA_MODELE = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
  const EA_VUES = [['derriere', 'De derrière', 'Derrière toi, dans la ligne de jeu : le téléphone pointe vers la cible.'], ['face', 'De face', 'Devant toi, face à ta poitrine, la balle au milieu de l’image.']];
  const EA_PHASES = ['Adresse', 'Montée', 'Haut de l’élan', 'Descente', 'Impact', 'Fin'];
  const EA_ACCORD = 'fanion.elanAccord';
  const ea = { derriere: null, face: null, occupe: false, progres: '', erreur: '', vues: null, mesures: [], reponse: '', samuelErreur: '', accord: !!ls.get(EA_ACCORD, false) };
  let eaPose = null, eaTs = 0;

  // L'outil qui repère le corps : chargé une seule fois, au premier usage (le code et le modèle, environ 10 Mo)
  async function eaOutil() {
    if (eaPose) return eaPose;
    const m = await import(EA_CDN + '/vision_bundle.mjs');
    const vision = await m.FilesetResolver.forVisionTasks(EA_CDN + '/wasm');
    const options = delegate => ({ baseOptions: { modelAssetPath: EA_MODELE, delegate }, runningMode: 'VIDEO', numPoses: 1 });
    try { eaPose = await m.PoseLandmarker.createFromOptions(vision, options('GPU')); }
    catch (e) { eaPose = await m.PoseLandmarker.createFromOptions(vision, options('CPU')); }
    return eaPose;
  }
  const eaAttendre = (v, ev, ms = 4000) => new Promise(ok => { let fini = false; const f = () => { if (!fini) { fini = true; v.removeEventListener(ev, f); ok(); } }; v.addEventListener(ev, f); setTimeout(f, ms); });

  // Une vidéo : chaque image passe à l'outil (30 par seconde de vidéo, 180 au plus)
  async function eaLire(url, avance) {
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: url });
    v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0';
    document.body.appendChild(v);
    await eaAttendre(v, 'loadeddata', 8000);
    try { await v.play(); v.pause(); } catch (e) { /* iPhone : la lecture prépare les images */ }
    // Certaines vidéos (WebM) ne disent pas leur durée : on va au bout pour la connaître
    if (v.duration === Infinity) { v.currentTime = 1e7; await eaAttendre(v, 'seeked'); v.currentTime = 0; await eaAttendre(v, 'seeked'); }
    if (!v.duration || !isFinite(v.duration) || !v.videoWidth) { v.remove(); throw new Error('Je n’arrive pas à lire cette vidéo. Essaie de la filmer de nouveau avec l’appareil photo.'); }
    const outil = await eaOutil();
    const n = Math.min(180, Math.max(30, Math.round(v.duration * 30))), pas = v.duration / n, poses = [];
    for (let i = 0; i < n; i++) {
      v.currentTime = Math.min(v.duration - 0.01, i * pas); await eaAttendre(v, 'seeked');
      let lm = null; try { const r = outil.detectForVideo(v, ++eaTs); lm = r && r.landmarks && r.landmarks[0]; } catch (e) { lm = null; }
      poses.push({ t: v.currentTime, p: lm ? lm.map(q => [q.x, q.y]) : null });
      if (i % 8 === 0) avance(i / n);
    }
    return { v, poses, w: v.videoWidth, h: v.videoHeight };
  }

  // Les 6 images clés, trouvées par le mouvement des mains (milieu des deux poignets)
  function eaCles(poses) {
    const brut = poses.map(x => x.p ? [(x.p[15][0] + x.p[16][0]) / 2, (x.p[15][1] + x.p[16][1]) / 2] : null);
    if (brut.filter(Boolean).length < brut.length * 0.5) throw new Error('Je ne te vois pas assez bien dans cette vidéo : il faut tout ton corps dans l’image, bien éclairé.');
    let dernier = brut.find(Boolean); const m = brut.map(x => (x ? (dernier = x) : dernier));
    const n = m.length, vit = m.map((x, i) => i ? Math.hypot(x[0] - m[i - 1][0], x[1] - m[i - 1][1]) : 0);
    const lisse = vit.map((_, i) => (vit[Math.max(0, i - 1)] + vit[i] + vit[Math.min(n - 1, i + 1)]) / 3);
    const max = Math.max(...lisse), seuil = max * 0.12;
    // L'impact : autour de la plus grande vitesse, le moment où les mains sont le plus bas
    const iMax = lisse.indexOf(max); let impact = iMax;
    for (let i = Math.max(1, iMax - 5); i <= Math.min(n - 1, iMax + 5); i++) if (m[i][1] > m[impact][1]) impact = i;
    // Le haut de l'élan : avant l'impact, les mains le plus haut
    let haut = 0; for (let i = 0; i < impact; i++) if (m[i][1] < m[haut][1]) haut = i;
    // L'adresse : en remontant depuis la montée, le dernier moment où les mains ne bougent presque pas
    let pic = 0; for (let i = 0; i < haut; i++) if (lisse[i] > lisse[pic]) pic = i;
    let adresse = 0; for (let i = pic; i >= 0; i--) if (lisse[i] < seuil) { adresse = i; break; }
    // La fin : après l'impact, quand les mains s'arrêtent
    let fin = n - 1, pic2 = impact; for (let i = impact; i < n; i++) if (lisse[i] > lisse[pic2]) pic2 = i;
    for (let i = pic2; i < n - 2; i++) if (lisse[i] < seuil && lisse[i + 1] < seuil && lisse[i + 2] < seuil) { fin = i; break; }
    // La montée et la descente : les mains à mi-chemin (en hauteur)
    const yA = m[adresse][1], yH = m[haut][1], yI = m[impact][1];
    let montee = Math.round((adresse + haut) / 2); for (let i = adresse; i <= haut; i++) if (m[i][1] <= (yA + yH) / 2) { montee = i; break; }
    let descente = Math.round((haut + impact) / 2); for (let i = haut; i <= impact; i++) if (m[i][1] >= (yH + yI) / 2) { descente = i; break; }
    if (!(adresse < haut && haut < impact)) throw new Error('Je ne trouve pas d’élan complet dans cette vidéo. Filme de l’adresse jusqu’à la fin de l’élan.');
    return { cles: [adresse, montee, haut, descente, impact, fin], mains: m };
  }

  // Mesures et lignes, en pixels (l'image n'est pas carrée)
  const eaPt = (L, p, i) => [p[i][0] * L.w, p[i][1] * L.h];
  const eaMil = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const eaCorps = (L, p) => { const ep = eaMil(eaPt(L, p, 11), eaPt(L, p, 12)), ha = eaMil(eaPt(L, p, 23), eaPt(L, p, 24));
    return { ep, ha, tete: eaPt(L, p, 0), tronc: Math.hypot(ep[0] - ha[0], ep[1] - ha[1]) || 1, largeur: Math.hypot(...[0, 1].map(k => eaPt(L, p, 11)[k] - eaPt(L, p, 12)[k])) || 1,
      penche: Math.atan2(Math.abs(ep[0] - ha[0]), ha[1] - ep[1]) * 180 / Math.PI }; };
  const eaPose_ = (L, i) => { for (let d = 0; d < 6; d++) { const x = L.poses[i + d] || L.poses[i - d]; if (x && x.p) return x.p; } return null; };
  function eaMesures(vue, L, cles) {
    const c = cles.map(i => { const p = eaPose_(L, i); return p ? eaCorps(L, p) : null; }), [A, , H, , I] = c, out = [];
    const pc = x => Math.round(x * 100) + ' %';
    const t = cles.map(i => L.poses[i].t), montee = t[2] - t[0], desc = t[4] - t[2];
    if (montee > 0 && desc > 0) out.push(['Tempo', `${(montee / desc).toFixed(1).replace('.', ',')} pour 1`, 'Montée comparée à la descente. Chez les bons joueurs, autour de 3 pour 1.']);
    if (A && I) {
      const bouge = x => Math.hypot(x.tete[0] - A.tete[0], x.tete[1] - A.tete[1]) / A.tronc;
      if (H) out.push(['Tête au haut de l’élan', pc(bouge(H)), 'Combien ta tête a bougé depuis l’adresse (en part de la longueur de ton tronc).']);
      out.push(['Tête à l’impact', pc(bouge(I)), 'Sous 10 %, ta tête reste bien en place.']);
      if (vue === 'derriere') out.push(['Penché à l’adresse, puis à l’impact', `${Math.round(A.penche)}°, puis ${Math.round(I.penche)}°`, 'Si l’angle diminue beaucoup, tu te relèves dans la descente.']);
      if (vue === 'face' && H) out.push(['Hanches au haut de l’élan', pc(Math.abs(H.ha[0] - A.ha[0]) / A.largeur), 'Combien tes hanches glissent de côté pendant la montée (en part de la largeur des épaules).']);
    }
    return out;
  }
  // Une image clé, avec ses lignes, réduite à 480 px de large
  async function eaImage(vue, L, cles, k, mains) {
    const v = L.v, i = cles[k]; v.currentTime = L.poses[i].t; await eaAttendre(v, 'seeked');
    const W = 480, H = Math.round(480 * L.h / L.w), s = W / L.w, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(v, 0, 0, W, H); g.lineCap = 'round';
    const ligne = (a, b, coul, larg = 3, tirets = []) => { g.setLineDash(tirets); g.strokeStyle = coul; g.lineWidth = larg; g.beginPath(); g.moveTo(a[0] * s, a[1] * s); g.lineTo(b[0] * s, b[1] * s); g.stroke(); g.setLineDash([]); };
    const allonge = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    // Le chemin des mains jusqu'à ce moment
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath();
    mains.slice(cles[0], i + 1).forEach(([x, y], j) => { const X = x * L.w * s, Y = y * L.h * s; if (j) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke();
    const p = eaPose_(L, i), p0 = eaPose_(L, cles[0]);
    if (p && p0) {
      const C = eaCorps(L, p), C0 = eaCorps(L, p0);
      ligne(C0.ha, allonge(C0.ha, C0.ep, 1.35), 'rgba(255,255,255,.9)', 2, [7, 6]);   // la colonne à l'adresse
      ligne(C.ha, allonge(C.ha, C.ep, 1.35), '#ffd23f', 4);                              // la colonne maintenant
      ligne(eaPt(L, p, 11), eaPt(L, p, 12), '#4fd1e8', 3);                                 // les épaules
      ligne(eaPt(L, p, 23), eaPt(L, p, 24), '#f08a3c', 3);                                 // les hanches
      g.setLineDash([5, 5]); g.strokeStyle = '#ff5b5b'; g.lineWidth = 2; g.beginPath(); g.arc(C0.tete[0] * s, C0.tete[1] * s, C0.tronc * 0.18 * s, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ff5b5b'; g.beginPath(); g.arc(C.tete[0] * s, C.tete[1] * s, 4, 0, 2 * Math.PI); g.fill();   // la tête
    }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 30, W, 30); g.fillStyle = '#fff'; g.font = '600 16px system-ui, sans-serif';
    g.fillText(`${vue === 'face' ? 'De face' : 'De derrière'} · ${EA_PHASES[k]}`, 10, H - 10);
    return c;
  }
  // La planche envoyée à Samuel : les 6 images d'une vue, 3 par rangée
  function eaPlanche(canvases) {
    const w = 320, h = Math.round(w * canvases[0].height / canvases[0].width), c = document.createElement('canvas');
    c.width = w * 3; c.height = h * 2; const g = c.getContext('2d');
    canvases.forEach((x, k) => g.drawImage(x, (k % 3) * w, Math.floor(k / 3) * h, w, h));
    return c.toDataURL('image/jpeg', 0.75).split(',')[1];
  }

  async function eaAnalyser() {
    if (ea.occupe) return;
    const vues = EA_VUES.map(x => x[0]).filter(k => ea[k]);
    if (!vues.length) return;
    Object.assign(ea, { occupe: true, erreur: '', samuelErreur: '', reponse: '', vues: null, mesures: [], progres: 'Je prépare l’outil qui repère ton corps…' }); render();
    const maj = t => { ea.progres = t; const b = document.querySelector('[data-ea="analyser"]'); if (b) b.textContent = t; };
    const res = [], planches = [];
    try {
      for (const vue of vues) {
        const nom = vue === 'face' ? 'de face' : 'de derrière';
        const L = await eaLire(ea[vue].url, f => maj(`Je regarde ton élan ${nom}… ${Math.round(f * 100)} %`));
        try {
          const { cles, mains } = eaCles(L.poses);
          maj(`Je trace les lignes ${nom}…`);
          const canvases = []; for (let k = 0; k < 6; k++) canvases.push(await eaImage(vue, L, cles, k, mains));
          res.push({ vue, images: canvases.map(c => c.toDataURL('image/jpeg', 0.8)), mesures: eaMesures(vue, L, cles) });
          planches.push(eaPlanche(canvases));
        } finally { L.v.remove(); }
      }
      ea.vues = res;
    } catch (e) { ea.erreur = e.message || 'L’analyse n’a pas marché. Réessaie avec une autre vidéo.'; }
    ea.occupe = false; ea.progres = ''; if (S.view === 'labo') render();
    setTimeout(() => { const x = document.querySelector('.ea-resultats'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
    if (ea.vues && ea.accord) eaSamuel(planches);
  }
  async function eaSamuel(planches) {
    if (Store.mode !== 'cloud' || Store.needLogin) { ea.samuelErreur = `Connecte-toi pour que ${MARQUE.personnage} commente ton élan.`; render(); return; }
    ea.occupe = true; render();
    const mes = ea.vues.map(r => (r.vue === 'face' ? 'De face : ' : 'De derrière : ') + r.mesures.map(([n, x]) => `${n} ${x}`).join(' ; ')).join('. ');
    const note = (`Ce ne sont pas 2 images seules : chaque image est une planche de 6 images (adresse, montée, haut, descente, impact, fin), ${ea.vues.map(r => r.vue === 'face' ? 'de face' : 'de derrière').join(' puis ')}. Lignes : jaune colonne, blanc pointillé colonne à l’adresse, bleu épaules, orange hanches, rouge tête (cercle : à l’adresse). Le bâton n’est pas suivi. Mesures : ${mes}. Donne 1 ou 2 choses à travailler.`).slice(0, 500);
    try {
      const tok = await Store.token();
      const r = await fetch(MARQUE.api + '/api/elan', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ images: planches.length > 1 ? planches : [planches[0], planches[0]], note }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `${MARQUE.personnage} n’a pas pu répondre.`);
      ea.reponse = d.text || '';
    } catch (e) { ea.samuelErreur = e.message || `${MARQUE.personnage} n’a pas pu répondre. Réessaie dans un instant.`; }
    ea.occupe = false; if (S.view === 'labo') render();
  }

  function eaHtml() {
    const pret = EA_VUES.some(([k]) => ea[k]);
    return `<section class="card ea">
        <h2>Analyse automatique</h2>
        <p class="note">Donne-moi deux vidéos de ton élan, une de derrière et une de face (une seule, ça marche aussi). Je trouve les images clés, je trace les lignes et je te dis quoi travailler. Tes vidéos restent sur ton téléphone.</p>
        <div class="ea-vues">${EA_VUES.map(([k, t, aide]) => `<label class="ea-vue${ea[k] ? ' prise' : ''}"><input type="file" accept="video/*" data-ea-fichier="${k}" hidden>
          <b>${t}</b><small>${ea[k] ? esc(ea[k].nom) : esc(aide)}</small><span class="btn small ${ea[k] ? 'ghost' : ''}">${ea[k] ? 'Changer' : '🎥 Filmer ou choisir'}</span></label>`).join('')}</div>
        <p class="note">Tout ton corps et le bâton dans l’image, le téléphone immobile à la hauteur des mains, de l’adresse jusqu’à la fin de l’élan.</p>
        <label class="ea-accord"><input type="checkbox" id="eaAccord" ${ea.accord ? 'checked' : ''}> ${esc(MARQUE.personnage)} peut commenter : 12 images réduites (jamais la vidéo) partent chez Anthropic, aux États-Unis, le temps qu’il les regarde. Rien n’est gardé.</label>
        <button class="btn" type="button" data-ea="analyser" ${!pret || ea.occupe ? 'disabled' : ''}>${ea.occupe ? esc(ea.progres || `${MARQUE.personnage} regarde ton élan…`) : 'Analyser'}</button>
        ${ea.erreur ? `<p class="warn">${esc(ea.erreur)}</p>` : ''}
      </section>
      ${ea.vues ? `<section class="card ea-resultats"><h2>Ton élan, image par image</h2>
        <p class="note ea-legende"><span style="color:#d4a800">━</span> ta colonne · <span>┅</span> ta colonne à l’adresse · <span style="color:#2bb5cf">━</span> épaules · <span style="color:#f08a3c">━</span> hanches · <span style="color:#ff5b5b">◯</span> ta tête à l’adresse</p>
        ${ea.vues.map(r => `<h3>${r.vue === 'face' ? 'De face' : 'De derrière'}</h3>
          <div class="ea-images">${r.images.map((src, k) => `<figure>${imageSure(src) ? `<img src="${esc(imageSure(src))}" alt="${esc(EA_PHASES[k])}">` : ''}<figcaption>${esc(EA_PHASES[k])}</figcaption></figure>`).join('')}</div>
          ${r.mesures.length ? `<ul class="ea-mesures">${r.mesures.map(([n, x, aide]) => `<li><b>${esc(n)} : ${esc(x)}</b><small>${esc(aide)}</small></li>`).join('')}</ul>` : ''}`).join('')}
        </section>` : ''}
      ${ea.reponse ? `<section class="card elan-reponse"><h2>Ce que ${esc(MARQUE.personnage)} voit</h2><div class="elan-texte">${esc(ea.reponse).replace(/\n/g, '<br>')}</div>
        <div class="row"><button class="btn small" type="button" data-ea="garder">Garder</button></div></section>`
        : ea.vues && ea.occupe ? `<section class="card"><p class="note">${esc(MARQUE.personnage)} regarde tes images…</p></section>`
        : ea.vues && !ea.accord ? `<section class="card"><p class="note">Coche la case plus haut et touche « Analyser » de nouveau pour que ${esc(MARQUE.personnage)} commente.</p></section>` : ''}
      ${ea.samuelErreur ? `<p class="warn">${esc(ea.samuelErreur)}</p>` : ''}`;
  }

  document.addEventListener('change', e => {
    const f = e.target.closest && e.target.closest('[data-ea-fichier]');
    if (f) { const x = f.files && f.files[0], k = f.dataset.eaFichier; if (!x) return;
      if (ea[k]) URL.revokeObjectURL(ea[k].url);
      ea[k] = { url: URL.createObjectURL(x), nom: x.name || 'Vidéo choisie' }; Object.assign(ea, { vues: null, reponse: '', erreur: '', samuelErreur: '' }); render(); return; }
    if (e.target.id === 'eaAccord') { ea.accord = e.target.checked; ls.set(EA_ACCORD, ea.accord); }
  });
  document.addEventListener('click', async e => {
    const a = S.view === 'labo' && e.target.closest && e.target.closest('[data-ea]'); if (!a) return;
    if (a.dataset.ea === 'analyser') eaAnalyser();
    else if (a.dataset.ea === 'garder' && await enregistrerNote(`Mon élan, selon ${MARQUE.personnage} :\n${ea.reponse}`, ['élan', MARQUE.personnage])) { toast('Gardé dans tes notes.'); S.laboTab = 'notes'; S.notesFiltre = 'élan'; render(); }
  });
