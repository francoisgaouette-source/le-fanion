  // =====================================================================
  // Profil du joueur (demande de Francois, 4 décembre 2026) : nom, photo, index, tertre par défaut,
  // (l'argent des parties est passé sous Résultats > Argent le 4 décembre 2026 : vArgent, plus bas).
  // Rangé dans la fiche du joueur chez chacun de ses organisateurs (table joueurs, champ data :
  // name, photo, index, tertreDefaut, regles, anciensNoms). Pas de nouvelle table.
  // =====================================================================

  // Ce que chaque joueur gagne (+) ou paie (−) dans une partie : le jeu et les extras
  function gainsPartie(g) {
    const n = (g.players || []).length, t = Array(n).fill(0);
    if (!n || (g.custom && g.custom.id === 'sansjeu')) return t;
    try {
      if (isAlt(g)) neufGains(g).forEach((v, i) => { t[i] += +v || 0; });
      else { const m = leaderMoney(g); if (!m.tie && m.tot) g.players.forEach((p, i) => { const e = teamOf(g, i); if (e >= 0) t[i] += e === m.k ? m.tot : -m.tot; }); }
      if (g.extras) L.extrasGains(g).forEach((x, i) => { t[i] += +x.total || 0; });
    } catch (e) { }
    return t;
  }
  // Qui doit à qui dans une partie : chaque perdant paie les gagnants, au prorata de leurs gains
  function dettesPartie(g) {
    const t = gainsPartie(g), pos = t.reduce((a, v) => a + Math.max(0, v), 0), out = [];
    if (!pos) return out;
    t.forEach((v, i) => { if (v < 0) t.forEach((w, j) => { if (w > 0) out.push({ de: g.players[i].name, a: g.players[j].name, m: -v * w / pos }); }); });
    return out;
  }
  // Mes soldes avec chaque joueur (+ : il me doit ; − : je lui dois), depuis le dernier « Réglé » avec lui
  // (et la cagnotte du trou d'un coup : chacun des autres joueurs de la liste doit le montant au gagnant, listes.js)
  function soldesProfil(games, noms, regles, listes) {
    const moi = noms.filter(Boolean).map(L.norm), b = {};
    const ajoute = (x, quand) => {
      const d = moi.includes(L.norm(x.de)), a = moi.includes(L.norm(x.a)); if (d === a) return;
      const autre = d ? x.a : x.de, k = L.norm(autre); if ((regles[k] || 0) >= quand) return;
      b[k] = b[k] || { k, nom: autre, m: 0 }; b[k].m += a ? x.m : -x.m;
    };
    (games || []).filter(g => g.status === 'terminée' && !confEnAttente(g)).forEach(g => {   // la carte attend ses confirmations : rien ne compte encore
      const quand = g.finishedAt || g.updatedAt || g.createdAt || 0;
      dettesPartie(g).forEach(x => ajoute(x, quand));
    });
    dettesListes(listes).forEach(x => ajoute(x, x.quand));
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).filter(x => Math.abs(x.m) >= 0.01).sort((x, y) => y.m - x.m);
  }

  async function chargerProfil() {
    const P = { recs: [], jeux: [] };
    try {
      if (Store.mode === 'cloud') P.recs = await Store.myPlayers();
      else { const me = L.norm(ls.get('pelland.me', '') || ''); P.recs = me ? (await Store.listPlayers(true, true)).filter(p => L.norm(p.name) === me) : []; }
    } catch (e) { }
    try { P.jeux = await Store.listGames(); } catch (e) { }
    try { P.listes = await chargerListes(P.jeux); } catch (e) { P.listes = []; }
    S.profil = P; S.profilForm = null; if (['profil', 'argent', 'compte', 'listes'].includes(S.view)) render();   // « listes » : Qui doit quoi au bas de Pari (sinon « Chargement… » restait)
  }
  const premier = (recs, k) => (recs.map(x => x[k]).find(v => v != null && String(v).trim() !== '') || '');
  const reglesProfil = recs => { const r = {}; recs.forEach(x => Object.entries(x.regles || {}).forEach(([k, t]) => { r[k] = Math.max(r[k] || 0, t); })); return r; };
  const tertresConnus = () => [...new Set((S.courses || []).flatMap(c => (c.tees || []).map(t => t.name)).filter(Boolean))];

  // Testeur bêta (demande de Francois, 4 décembre 2026) : un code reçu de Francois, entré une fois, puis le mode
  // qu'il veut essayer (gratuit, payant, organisateur), changeable en tout temps. Les codes sont dans la console de L'Établi.
  // Mode bêta : chaque carte dit ce que donne le forfait, avec les mots du bloc « Joueurs actifs et forfaits » (SPORT.offre),
  // sans prix (Francois, 7 décembre 2026). Première phrase seulement.
  const quoiForfait = (nom) => (((SPORT.offre || {}).lignes || []).find(l => l.nom === nom) || {}).quoi || '';
  const MODES_BETA = [['gratuit', NF('gratuit')], ['payant', NF('participant')], ['organisateur', NF('organisateur')]]
    .map(([k, t]) => [k, t, (quoiForfait(t).match(/^.*?\.(?=\s|$)/) || [quoiForfait(t)])[0]]);
  function carteTesteur() {
    if (Store.mode !== 'cloud' || !window.HoldingAI || !HoldingAI.testeur) return '';
    const t = Store.testeur;
    if (!t || !t.testeur) return `<section class="card pf-beta"><h2>Testeur bêta</h2>
        ${S.pfCodeOuvert ? `<div class="row pf-code"><input id="pfCode" type="text" autocapitalize="characters" autocomplete="off" placeholder="ex. BETA-7K2Q" aria-label="Code de testeur"><button class="btn small" type="button" data-pf-code>Activer</button></div>
          <p class="note">Le code reçu de l’équipe du Fanion. Il s’entre une seule fois.</p>` : '<button class="linkbtn" type="button" data-pf-codeouvrir>Tester</button>'}</section>`;
    if (SPORT.ouvert) return '';   // tout est gratuit : pas de forfait à essayer (n° 16, 14 décembre 2026)
    const m = t.mode() || 'organisateur';
    return `<section class="card pf-beta"><h2>Mode bêta</h2><p class="note">Tu es testeur : essaie l’app comme chaque type de compte. Change quand tu veux.</p>
      <div class="seg fs-mode">${MODES_BETA.map(([k, tt, st]) => `<button type="button" data-pf-mode="${k}" aria-pressed="${m === k}"><b>${tt}</b><small>${st}</small></button>`).join('')}</div>
      ${m === 'payant' ? '<p class="note">Le compte payant est en préparation : pour l’instant, il donne la même chose que le gratuit.</p>' : ''}
      ${m === 'organisateur' && ownerId() && meId() !== ownerId() ? '<p class="note">Pour organiser, il te faut ton propre groupe.</p><button class="btn small" type="button" data-pf-groupe>Créer</button>' : ''}</section>`;
  }
  async function activerCode() {
    const c = ($('#pfCode') || {}).value || ''; if (!c.trim()) return toast('Entre ton code.');
    try { Store.testeur = await HoldingAI.activerTesteur(c); S.pfCodeOuvert = false; toast('Bienvenue parmi les testeurs !'); render(); }
    catch (e) { toast(e.message || 'Ce code ne fonctionne pas.'); }
  }
  async function choisirModeBeta(m) {
    try { Store.testeur = await HoldingAI.modeTesteur(null, m); toast({ gratuit: 'Mode gratuit.', payant: 'Mode payant.', organisateur: 'Mode organisateur.' }[m]); render(); }
    catch (e) { toast(e.message || 'Impossible de changer de mode.'); }
  }
  function vProfil() {
    $('#barTitle').textContent = 'Profil';
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil;
    if (!P.recs.length) return `<section class="card"><h2>Pas encore de profil</h2><p class="note">Ton profil apparaît quand un organisateur t’a ajouté à ses joueurs et que tu es connecté à ton compte avec ce cellulaire.</p></section>`;
    const f = S.profilForm || (S.profilForm = { nom: P.recs[0].name || '', photo: premier(P.recs, 'photo'), index: String(premier(P.recs, 'index')).replace('.', ','), tertre: premier(P.recs, 'tertreDefaut'), terrain: premier(P.recs, 'terrainPrincipal'), golfCanada: premier(P.recs, 'golfCanada') });
    // Les tertres du terrain principal (sinon de tous les terrains connus)
    const tp = (S.courses || []).find(c => c.name === f.terrain), tees = tp && (tp.tees || []).length ? tp.tees.map(t => t.name) : tertresConnus(); if (f.tertre && !tees.includes(f.tertre)) tees.unshift(f.tertre);
    const noms = [f.nom, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
    // Réglages > Profil = le profil de golfeur seulement (Francois, 7 décembre 2026) : le nom et la photo viennent du compte,
    // la carte de membre est remplacée par le numéro de membre Golf Canada.
    return `<section class="card pf-form"><h2>Mon profil de golfeur</h2>
        <div class="pf-ligne"><label>Index<input id="pfIndex" type="text" inputmode="decimal" placeholder="ex. 12,4" value="${esc(f.index)}"></label>
        <label>N° Golf Canada<input id="pfGolfCanada" type="text" inputmode="numeric" autocomplete="off" placeholder="Numéro de membre" aria-label="Numéro de membre Golf Canada" value="${esc(f.golfCanada)}"></label></div>
        <div class="pf-ligne"><label>Terrain principal<select id="pfTerrain"><option value="">— Aucun —</option>${(S.courses || []).map(c => `<option value="${esc(c.name)}" ${f.terrain === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label>Tertre<select id="pfTertre"><option value="">— Aucun —</option>${tees.map(t => `<option value="${esc(t)}" ${f.tertre === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
        <p class="note">Tes organisateurs voient ces infos. Ton tertre par défaut sert quand tu n’en choisis pas en répondant Oui.${P.recs.length > 1 ? ` Le profil est le même chez tes ${P.recs.length} organisateurs.` : ''}</p>
        <button class="btn" type="button" data-pf-enreg>Enregistrer</button>
      </section>`;
  }
  // Mon forfait, Factures et paiements et le mode bêta sont passés dans Réglages (6 décembre 2026, etabli-reglages) :
  // le forfait réel vient du compte commun (forfait_actif). Les prix (6 décembre 2026 : gratuit, participant 5 $ / mois,
  // organisateur 10 $ / mois + 1 $ par joueur actif) sont dans SPORT.offre et s'affichent sous « Joueurs actifs et forfaits ».
  // Carte de membre du club (demande de Francois, 4 décembre 2026) : une photo de la carte, rangée dans la fiche
  // du joueur comme la photo (champ data.carteMembre), enregistrée tout de suite chez chacun de ses organisateurs.
  function carteMembreHtml(c) {
    const choisir = t => `<label class="btn${c ? ' ghost' : ''} pf-carte-btn">${t}<input type="file" id="pfCarte" accept="image/*" hidden></label>`;
    return `<section class="card pf-carte"><h2>Carte de membre</h2>
      ${c ? `<img class="pf-carte-img" src="${esc(c)}" alt="Ma carte de membre">
        <div class="pf-carte-actions">${choisir('Remplacer')}<button class="btn ghost" type="button" data-pf-cartex>${S.pfCarteX ? 'Confirmer ?' : 'Enlever'}</button></div>`
      : `<p class="note">Ajoute une photo de ta carte de membre : prends-la avec le téléphone ou choisis une image.</p>${choisir('Téléverser ma carte')}`}
    </section>`;
  }

  // ---------- Le nouveau Réglage (22 décembre 2026) : les morceaux propres au Fanion, rangés par SPORT.reglagesMenu ----------
  // Mon Fanion : la carte de membre en photo, facultative, sous le profil de golfeur (seulement si le profil existe)
  function carteReglage() {
    const P = S.profil; if (!P || !P.recs.length) return '';
    return carteMembreHtml(premier(P.recs, 'carteMembre'));
  }
  // Notification : les notifications de l'app sur cet appareil (Push, textos-push.js) ; « Activer » si elles ne le sont pas
  function notifReglage() {
    if (typeof Push === 'undefined' || Store.mode !== 'cloud' || Store.needLogin) return '';
    if (Push.on()) return `<h3 class="acct-h">Notification de l’app</h3><div class="acct-box acct-g"><div><b>Activées sur cet appareil</b><small>Les nouvelles dates, les rappels, le début des parties et les résultats. Pour les couper : les réglages du téléphone.</small></div></div>`;
    return pushCard();
  }
  // Aide : la petite fenêtre commune (aide.js), la même que 💡 et ? en haut de l'écran
  function aideReglage() {
    if (!window.Aide) return '';
    return `<h3 class="acct-h">Aide</h3><div class="acct-box acct-g"><div><b>Une question ou une idée ?</b><small>Écris à l’équipe du Fanion. Tu retrouves ton message et notre réponse dans ton compte.</small></div>
      <div class="row rg-aide"><button class="btn ghost small" data-aide="question" type="button">Demander</button><button class="btn ghost small" data-aide="idee" type="button">Proposer</button></div></div>`;
  }
  // Mon Fanion : le bloc commun Installer (reglages.js) sous le titre « Sur cet appareil » ; caché avec lui quand l'app est installée
  function appareilReglage(rg) {
    const inst = rg && rg.querySelector('[data-rg="installer"]'); if (!inst || inst.parentNode.classList.contains('rg-appareil')) return;
    const z = document.createElement('div'); z.className = 'rg-appareil'; z.dataset.sec = (SPORT.reglagesSections || {}).installer || 'profil';
    z.innerHTML = '<h3 class="acct-h">Sur cet appareil</h3>';
    inst.before(z); z.appendChild(inst);
  }
  function lireProfil() {
    const f = S.profilForm; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#pfGolfCanada') != null) f.golfCanada = v('#pfGolfCanada'); if (v('#pfIndex') != null) f.index = v('#pfIndex'); if (v('#pfTertre') != null) f.tertre = v('#pfTertre'); if (v('#pfTerrain') != null) f.terrain = v('#pfTerrain');
  }
  // Photo : un carré de 200 px, en JPEG (une quinzaine de Ko)
  function photoProfil(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const c = document.createElement('canvas'), n = 200, s = Math.min(img.width, img.height); c.width = c.height = n;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  // Carte de membre : au plus 1000 px de côté, en JPEG (une centaine de Ko)
  function imageCarte(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  async function enregistrerCarte(c) {
    const P = S.profil; if (!P) return;
    try { for (const r of P.recs) { await Store.majJoueur(r.id, { carteMembre: c }); r.carteMembre = c; } toast(c ? 'Carte de membre enregistrée.' : 'Carte de membre enlevée.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  async function enregistrerProfil() {
    lireProfil(); const f = S.profilForm, P = S.profil; if (!f || !P) return;
    const gc = String(f.golfCanada || '').trim();
    if (gc && !/^[0-9 -]{4,15}$/.test(gc)) return toast('Le numéro de membre Golf Canada ne contient que des chiffres.');
    const idx = String(f.index || '').trim().replace(',', '.');
    if (idx && (isNaN(+idx) || +idx < -10 || +idx > 54)) return toast('L’index doit être entre -10 et 54.');
    const patch = { index: idx, tertreDefaut: f.tertre || '', terrainPrincipal: f.terrain || '', photo: f.photo || '', golfCanada: gc.replace(/[ -]/g, '') };
    try {
      for (const r of P.recs) {
        const p2 = { ...patch };   // le nom vient du compte : on n'y touche plus ici
        await Store.majJoueur(r.id, p2); Object.assign(r, p2);
      }
      S.myPlayers = null; try { S.players = await Store.listPlayers(); } catch (e) { }
      toast('Profil enregistré.'); render();
    } catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  // ---------- Résultats > Argent (demande de Francois, 4 décembre 2026) ----------
  // L'argent des parties quitte le Profil. D'abord les joueurs en ordre de gain (toutes les parties terminées où il y
  // avait de l'argent en jeu), ensuite mes comptes : qui me doit, à qui je dois, avec « Réglé ».
  function gainsJoueurs(games) {
    const b = {};
    (games || []).filter(g => g.status === 'terminée' && !confEnAttente(g)).forEach(g => {
      const t = gainsPartie(g); if (!t.some(v => Math.abs(v) >= 0.01)) return;
      (g.players || []).forEach((p, i) => { const k = L.norm(p.name || ''); if (!k) return; b[k] = b[k] || { nom: p.name, m: 0, n: 0 }; b[k].m += t[i] || 0; b[k].n++; });
    });
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).sort((x, y) => y.m - x.m || x.nom.localeCompare(y.nom, 'fr'));
  }
  function vArgent() {
    $('#barTitle').textContent = 'Les comptes du 19e';
    // Argent est dans Enjeux (Francois, 6 décembre 2026) : les mêmes choix que la page Enjeux
    const haut = mrTete('Les comptes du 19e', 'Les gains de chacun et qui doit quoi à qui.', '<button class="btn ghost mr-creer" type="button" data-ar-li="encours">‹ Pari</button>');   // design « Mes rondes »
    return haut + argentSections();
  }
  // L'ancien Argent, affiché aussi au bas de la page Paris (Francois, 7 décembre 2026) : les gains de chacun et mes comptes
  function argentSections() {
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil, gj = gainsJoueurs(P.jeux);
    const signe = m => (m > 0 ? '+' : m < 0 ? '−' : '') + fmt$(Math.abs(m));
    const classement = `<section class="card ar-gains"><h2>Gain</h2>
      ${gj.length ? `<ol class="ar-liste">${gj.map((x, i) => `<li><span class="ar-rang">${i + 1}</span><span class="ar-nom">${esc(x.nom)}<small>${x.n} partie${x.n > 1 ? 's' : ''}</small></span><b class="${x.m > 0 ? 'plus' : x.m < 0 ? 'moins' : ''}">${signe(x.m)}</b></li>`).join('')}</ol>
        <p class="note">Le total de chaque joueur, pour toutes les parties terminées où il y avait de l’argent en jeu (le jeu et les extras).</p>`
      : '<p class="note">Aucune partie terminée avec de l’argent en jeu pour l’instant.</p>'}</section>`;
    let comptes = '';
    if (P.recs.length) {
      const noms = [P.recs[0].name, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
      const so = soldesProfil(P.jeux, noms, reglesProfil(P.recs), P.listes), doivent = so.filter(x => x.m > 0), dois = so.filter(x => x.m < 0);
      const ligne = x => `<li class="pf-solde"><span>${esc(x.nom)}</span><b class="${x.m > 0 ? 'plus' : 'moins'}">${fmt$(Math.abs(x.m))}</b><button class="btn ghost small" type="button" data-pf-regle="${esc(x.k)}">${S.pfConfirme === x.k ? 'Confirmer ?' : 'Réglé'}</button></li>`;
      comptes = `<section class="card pf-argent"><h2>Qui doit quoi</h2>
        ${so.length ? `${doivent.length ? `<div class="lbl">Ils te doivent</div><ul class="pf-soldes">${doivent.map(ligne).join('')}</ul>` : ''}
          ${dois.length ? `<div class="lbl">Tu leur dois</div><ul class="pf-soldes">${dois.map(ligne).join('')}</ul>` : ''}
          ${(P.listes || []).filter(x => x.gagnant && joueursPari(x).some(n => noms.some(m => L.norm(m) === L.norm(n)))).map(x => `<p class="note">⛳ Comprend la cagnotte « ${esc(x.nom)} » : ${esc(x.gagnant.nom)} a réussi un trou d’un coup ; chacun des autres lui doit ${fmt$(+x.montant || 0)}.</p>`).join('')}
          <p class="note">Qui te doit et à qui tu dois, selon les parties terminées : chaque perdant paie les gagnants, au prorata. « Réglé » remet le compte à zéro avec ce joueur.</p>`
        : '<p class="note">Personne ne te doit rien et tu ne dois rien à personne.</p>'}</section>`;
    }
    return classement + comptes;
  }
  async function reglerProfil(k) {
    const P = S.profil; if (!P) return;
    if (S.pfConfirme !== k) { S.pfConfirme = k; render(); return; }
    S.pfConfirme = null; const regles = { ...reglesProfil(P.recs), [k]: Date.now() };
    try { for (const r of P.recs) { await Store.majJoueur(r.id, { regles }); r.regles = regles; } toast('C’est réglé.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  document.addEventListener('click', e => {
    if (['argent', 'listes'].includes(S.view) && e.target.closest) {
      const r = e.target.closest('[data-pf-regle]'); if (r) { reglerProfil(r.dataset.pfRegle); return; }
      const li = e.target.closest('[data-ar-li]'); if (li && li.dataset.arLi !== 'argent') { go('listes', { liTab: li.dataset.arLi }); return; }
      if (S.view === 'argent') return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target.closest) return;
    if (e.target.closest('[data-pf-codeouvrir]')) { lireProfil(); S.pfCodeOuvert = true; render(); setTimeout(() => { const i = $('#pfCode'); if (i) i.focus(); }, 50); return; }
    if (e.target.closest('[data-pf-code]')) { lireProfil(); activerCode(); return; }
    const pm = e.target.closest('[data-pf-mode]'); if (pm) { lireProfil(); choisirModeBeta(pm.dataset.pfMode); return; }
    if (e.target.closest('[data-pf-groupe]')) { newGroupSheet(); return; }
    if (e.target.closest('[data-pf-enreg]')) { enregistrerProfil(); return; }
    if (e.target.closest('[data-pf-cartex]')) { lireProfil(); if (!S.pfCarteX) { S.pfCarteX = true; render(); return; } S.pfCarteX = false; enregistrerCarte(''); return; }
    if (e.target.closest('[data-pf-photox]')) { lireProfil(); S.profilForm.photo = ''; render(); return; }
    const r = e.target.closest('[data-pf-regle]'); if (r) { lireProfil(); reglerProfil(r.dataset.pfRegle); }
  });
  document.addEventListener('change', async e => {
    // Un autre terrain principal : la liste des tertres suit
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfTerrain') { lireProfil(); render(); return; }
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfCarte') {
      const fc = e.target.files && e.target.files[0]; if (!fc) return;
      lireProfil(); const c = await imageCarte(fc); if (!c) return toast('Cette image ne s’ouvre pas.');
      S.pfCarteX = false; enregistrerCarte(c); return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target || e.target.id !== 'pfPhoto') return;
    const fi = e.target.files && e.target.files[0]; if (!fi) return;
    lireProfil(); const ph = await photoProfil(fi); if (!ph) return toast('Cette image ne s’ouvre pas.');
    S.profilForm.photo = ph; render();
  });
