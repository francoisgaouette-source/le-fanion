  // =====================================================================
  // La ligue du club (Francois, 10 décembre 2026) : pour un pro de club. Une page aux couleurs du club, des joueurs importés
  // d'une liste, des soirées avec leurs départs, un absent remplacé même après la publication, et le classement validé à la
  // fin de la soirée. Quatre soirées d'essai. Rangé dans les données du groupe (clé « ligue ») :
  //   { nom, club, coul1, coul2, jeton, net, joueurs: [{ id, nom, h, remp }], soirees: [{ id, date, etat, departs: [{ h, j: [ids] }], scores: { id: n } }], public }
  // etat : 'prevu' → 'publie' → 'valide'. `public` : ce que montre la page du club (ligue.html), sans handicap, avec le prénom
  // et l'initiale seulement ; lue par la fonction ligue_publique(jeton).
  // =====================================================================
  const SOIREES_ESSAI = 4, pointsRang = i => Math.max(1, 10 - i);   // 10 au premier, 9, 8… et 1 point de présence
  const couleurOk = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
  const encreSur = c => { const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return r * .299 + g * .587 + b * .114 > 150 ? '#1c241c' : '#ffffff'; };
  const jLigue = id => (S.ligue.joueurs || []).find(j => j.id === id) || { nom: '?' };
  const idsSoiree = s => s.departs.flatMap(d => d.j);
  const netLigue = (l, so, id) => { const b = +so.scores[id]; return l.net ? b - Math.round((+jLigue(id).h || 0) / 2) : b; };
  // Les points d'une soirée, au score (net ou brut) : les égalités se partagent ; les remplaçants n'en reçoivent pas
  function pointsSoiree(l, so) {
    const reg = idsSoiree(so).filter(id => +(so.scores || {})[id] > 0 && !jLigue(id).remp).map(id => ({ id, n: netLigue(l, so, id) })).sort((a, b) => a.n - b.n), pts = {};
    for (let i = 0; i < reg.length;) {
      let k = i, s = 0; while (k + 1 < reg.length && reg[k + 1].n === reg[i].n) k++;
      for (let x = i; x <= k; x++) s += pointsRang(x);
      for (let x = i; x <= k; x++) pts[reg[x].id] = Math.round(s / (k - i + 1) * 10) / 10;
      i = k + 1;
    }
    return pts;
  }
  function classementLigue(l) {
    const t = {}; (l.joueurs || []).filter(j => !j.remp).forEach(j => { t[j.id] = { id: j.id, nom: j.nom, pts: 0, n: 0 }; });
    (l.soirees || []).filter(s => s.etat === 'valide').forEach(s => Object.entries(pointsSoiree(l, s)).forEach(([id, p]) => { if (t[id]) { t[id].pts = Math.round((t[id].pts + p) * 10) / 10; t[id].n++; } }));
    return Object.values(t).sort((a, b) => b.pts - a.pts || b.n - a.n || a.nom.localeCompare(b.nom, 'fr'));
  }
  const nomCourt = n => { const m = String(n || '').trim().split(/\s+/); return m.length > 1 ? `${m[0]} ${m[m.length - 1][0].toUpperCase()}.` : m[0] || ''; };
  const ptsLigue = p => String(p).replace('.', ',');
  function publicLigue(l) {
    return { nom: l.nom, club: l.club, coul1: l.coul1, coul2: l.coul2, classement: classementLigue(l).map(x => ({ nom: nomCourt(x.nom), pts: x.pts, n: x.n })),
      soirees: (l.soirees || []).filter(s => s.etat !== 'prevu').map(s => ({ date: s.date, etat: s.etat, departs: s.departs.map(d => ({ h: d.h, noms: d.j.map(id => nomCourt(jLigue(id).nom)) })),
        resultats: s.etat !== 'valide' ? [] : Object.entries(pointsSoiree(l, s)).sort((a, b) => b[1] - a[1]).map(([id, x]) => ({ nom: nomCourt(jLigue(id).nom), score: netLigue(l, s, id), pts: x })) })) };
  }
  async function sauverLigue(msg) {
    const l = S.ligue; l.public = publicLigue(l); render();
    try { await Store.ecrireGroupe('ligue', l); if (msg) toast(msg); } catch (e) { toast('Impossible d’enregistrer : ' + e.message); }
  }
  // Une ligne par joueur : « Jean Tremblay, 14,2 » ou « Jean Tremblay;14.2 » (copié d'un tableur)
  function joueursColles(txt) {
    return String(txt || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)(?:[\t;,]+\s*|\s+)(\d{1,2}(?:[.,]\d)?)\s*$/); return m ? { nom: m[1], h: +m[2].replace(',', '.') } : { nom: x.replace(/[\t;,].*$/, ''), h: 0 }; })
      .map(j => ({ nom: j.nom.replace(/[\t;,]+/g, ' ').trim().slice(0, 50), h: Math.min(54, j.h) })).filter(j => j.nom && !/^(nom|name|joueur)/i.test(j.nom));
  }
  const idLigue = () => Math.random().toString(36).slice(2, 9);
  const heurePlus = (h, m) => { const [a, b] = h.split(':').map(Number), t = a * 60 + b + m; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  // Des groupes de quatre ; le reste réparti en groupes de trois plutôt qu'un joueur seul
  function departsLigue(ids, h, pas) {
    const nb = Math.ceil(ids.length / 4), base = Math.floor(ids.length / nb), plus = ids.length % nb; let k = 0;
    return Array.from({ length: nb }, (_, i) => { const t = base + (i < plus ? 1 : 0), j = ids.slice(k, k + t); k += t; return { h: heurePlus(h, i * pas), j }; });
  }
  // La ligue parmi les formats de compétition (Francois, dossier f57aba7e, 24 décembre 2026) : même carte dans la banque des formats,
  // même choix dans « Créer », et une carte parmi les compétitions du groupe quand elle existe. L'écran de la ligue ne change pas.
  const LIGUE_INFO = { name: 'Ligue', who: 'Les joueurs du club, avec remplaçants', duree: `Une période : une soirée à la fois (${SOIREES_ESSAI} soirées à l’essai).`,
    rules: ['Chaque soirée, l’organisateur publie les départs, puis entre les scores sur 9 trous.', 'Un joueur absent est remplacé par un autre joueur ou par un remplaçant.'],
    score: ['Chaque soirée : 10 points au premier, 9 au deuxième, jusqu’à 1 point.', 'Les égalités se partagent ; un remplaçant ne reçoit pas de points.'] };
  const formatLigueHtml = () => { const x = LIGUE_INFO; return `<details class="card jeu"><summary><b>${x.name}</b><span>${esc(x.who)}</span><span class="jeu-duree"><b>Durée :</b> ${esc(x.duree)}</span><small class="jeu-bref">${esc(x.rules[0])}</small></summary>
        <h3>Règles</h3><ul>${x.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul><h3>Le classement</h3><ul>${x.score.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <button class="btn small" type="button" data-ligue-ouvrir>Ouvrir</button></details>`; };
  const avecLigue = html => html.replace(/(<select id="ofFmt">[\s\S]*?)(<\/select>)/, (m, a, b) => `${a}<option value="ligue">${LIGUE_INFO.name}</option>${b}`);
  document.addEventListener('change', e => { if (!e.target || e.target.id !== 'ofFmt' || e.target.value !== 'ligue') return; e.stopImmediatePropagation(); S.orgDraft = null; go('ligue', { ligue: undefined, ligueSoir: null }); }, true);
  // La ligue du groupe ouvert, lue pour la page Compétition (gardée avec son groupe : jamais celle d'un autre)
  function chargerLigueCarte() { const gid = Store.gid; Store.lireGroupe('ligue', null).then(l => { S.ligueCarte = { gid, l }; if (['history', 'live'].includes(S.view)) render(); }).catch(() => { }); }
  const ligueDuGroupe = () => S.ligueCarte && S.ligueCarte.gid === Store.gid ? S.ligueCarte.l : null;
  const ligueJouees = l => (l.soirees || []).filter(s => s.etat === 'valide').length;
  function etatLigue() { const l = ligueDuGroupe(); if (!l) return ''; return ligueJouees(l) >= SOIREES_ESSAI ? 'fini' : (l.soirees || []).some(s => s.etat !== 'prevu') ? 'encours' : 'avenir'; }
  function carteLigue(etat) { const l = ligueDuGroupe();
    return `<div class="mr-carte" role="button" tabindex="0" data-ligue-ouvrir><span class="mr-date mr-tuile-ico">${icone('trophee')}</span><span class="mr-corps"><b>${esc(l.nom)}</b><span class="mr-h">${esc(l.club)} · ${LIGUE_INFO.name}</span>
      <span class="mr-bas"><span class="mr-note">${ligueJouees(l)} / ${SOIREES_ESSAI} soirées jouées</span><span class="mr-compte ${etat === 'fini' ? 'plus' : ''}">${etat === 'avenir' ? 'À venir' : etat === 'encours' ? '● En cours' : '✓ Terminée'}</span></span></span></div>`; }
  function vLigue() {
    $('#barTitle').textContent = 'La ligue du club';
    if (S.ligue === undefined) { Store.lireGroupe('ligue', null).then(l => { S.ligue = l; if (S.view === 'ligue') render(); }).catch(() => { S.ligue = null; render(); }); return '<p class="note">Chargement…</p>'; }
    const l = S.ligue, org = canOrganize(), retour = '<button class="btn ghost mr-creer" type="button" data-ligue="retour">‹ Compétition</button>';
    if (!l) return mrTete('La ligue du club', 'Une ligue du soir aux couleurs de ton club : les départs, les remplaçants et le classement.', retour)
      + (org ? `<section class="card org-form"><h2>Créer la ligue</h2><p class="note">L’essai comprend ${SOIREES_ESSAI} soirées.</p><label>Nom de la ligue<input id="lgNom" type="text" maxlength="50" placeholder="ex. Ligue du mardi"></label><label>Nom du club<input id="lgClub" type="text" maxlength="60" placeholder="ex. Club de golf Saint-Césaire"></label>
        <div class="org-2"><label>Couleur principale<input id="lgC1" type="color" value="#14503c"></label><label>Couleur d’accent<input id="lgC2" type="color" value="#e0a030"></label></div><label class="org-coche"><input type="checkbox" id="lgNet" checked> Classement au net (la moitié du handicap, pour 9 trous)</label>
        <div class="row"><button class="btn" type="button" data-ligue="creer">Créer</button></div></section>` : '<section class="card"><p class="note">Ton organisateur n’a pas de ligue pour l’instant.</p></section>');
    const c1 = couleurOk(l.coul1, '#14503c'), c2 = couleurOk(l.coul2, '#e0a030'), cl = classementLigue(l), so = l.soirees || [], sel = so.find(x => x.id === S.ligueSoir), moi = mesNoms(Store.gid), reg = l.joueurs.filter(j => !j.remp);
    const tete = `<section class="ligue-tete" style="background:${c1};color:${encreSur(c1)};border-color:${c2}"><small>${esc(l.club)}</small><h2>${esc(l.nom)}</h2><p>${so.filter(x => x.etat === 'valide').length} / ${SOIREES_ESSAI} soirées jouées · ${reg.length} joueurs</p></section>`;
    if (sel && (org || sel.etat !== 'prevu')) return mrTete('La ligue du club', '', '<button class="btn ghost mr-creer" type="button" data-ligue="liste">‹ Ligue</button>') + tete + soireeHtml(l, sel, org);
    return mrTete('La ligue du club', '', retour + (org ? '<button class="btn mr-creer" type="button" data-ligue="partager">Partager</button>' : '')) + tete
      + blocCarte('Soirée', (so.length ? `<ul class="ar-liste">${so.map(s => `<li><span class="ar-nom">${esc(jourTxt(s.date))}<small>${s.etat === 'valide' ? 'Classement validé' : s.etat === 'publie' ? 'Départs publiés' : 'En préparation'} · ${idsSoiree(s).length} joueurs</small></span>${org || s.etat !== 'prevu' ? `<button class="btn ghost small" type="button" data-ligue-soir="${s.id}">Ouvrir</button>` : ''}</li>`).join('')}</ul>` : '<p class="note">Aucune soirée pour l’instant.</p>')
        + (!org ? '' : so.length >= SOIREES_ESSAI ? `<p class="note"><b>Les ${SOIREES_ESSAI} soirées d’essai sont créées.</b> Pour continuer la saison, écris-nous avec l’ampoule 💡.</p>` : reg.length < 2 ? '<p class="note">Importe d’abord tes joueurs, plus bas.</p>'
          : `<div class="org-form"><div class="org-2"><label>Date<input id="lgDate" type="date" min="${isoJour(Date.now())}"></label><label>Premier départ<input id="lgH" type="time" value="17:00"></label></div><div class="org-2"><label>Minutes entre les départs<input id="lgInt" type="number" min="5" max="20" inputmode="numeric" value="9"></label><label>Former les groupes<select id="lgTri"><option value="hasard">Au hasard</option><option value="rang">Selon le classement</option></select></label></div><div class="row"><button class="btn small" type="button" data-ligue="soiree">Préparer</button></div></div>`))
      + blocCarte('Le classement', cl.length ? `<ol class="ar-liste">${cl.map((x, i) => ligneAr(i + 1, esc(x.nom) + (moi.includes(normGang(x.nom)) ? ' (toi)' : ''), `${x.n} soirée${x.n > 1 ? 's' : ''}`, ptsLigue(x.pts))).join('')}</ol><p class="note">Chaque soirée : 10 points au premier, 9 au deuxième, jusqu’à 1 point. Les égalités se partagent.</p>` : '<p class="note">Aucun joueur pour l’instant.</p>')
      + (org ? `<section class="card org-form"><h2>Joueur</h2><p class="note">Colle ta liste, un joueur par ligne : le nom, puis son handicap. Tu peux la copier d’un tableur.</p><textarea id="lgListe" rows="6" aria-label="Liste des joueurs" placeholder="Jean Tremblay, 14&#10;Luc Gagnon, 9,5"></textarea><div class="row"><button class="btn small" type="button" data-ligue="importer">Importer</button></div>
        ${l.joueurs.length ? `<details><summary>${l.joueurs.length} joueur${l.joueurs.length > 1 ? 's' : ''} dans la liste</summary><ul class="ar-liste">${l.joueurs.map(j => `<li><span class="ar-nom">${esc(j.nom)}<small>${j.remp ? 'Remplaçant · ' : ''}handicap ${ptsLigue(j.h)}</small></span><button class="linkbtn" type="button" data-ligue-joueur="${j.id}">Retirer</button></li>`).join('')}</ul></details>` : ''}</section>` : '');
  }
  function soireeHtml(l, s, org) {
    const pts = s.etat === 'valide' ? pointsSoiree(l, s) : {}, sc = s.scores || {}, tous = idsSoiree(s), saisie = org && s.etat === 'publie';
    const joueur = id => { const j = jLigue(id); return `<li><span>${esc(j.nom)}${j.remp ? ' <small>remplaçant</small>' : ''}</span>${saisie ? `<input type="number" inputmode="numeric" min="18" max="120" data-ligue-score="${id}" value="${sc[id] || ''}" aria-label="Score de ${esc(j.nom)}">` : s.etat === 'valide' && sc[id] ? `<b>${sc[id]}${l.net ? ` (${netLigue(l, s, id)} net)` : ''}${pts[id] ? ` · ${ptsLigue(pts[id])} pts` : ''}</b>` : ''}${org && s.etat !== 'valide' ? `<button class="linkbtn" type="button" data-ligue-absent="${id}">Absent</button>` : ''}</li>`; };
    return `<section class="card"><h2>${esc(jourTxt(s.date))}</h2><p class="note">${s.etat === 'prevu' ? 'En préparation : les joueurs ne voient pas encore les départs.' : s.etat === 'publie' ? (org ? 'Les départs sont publiés. Entre les scores (9 trous, au brut), puis valide le classement.' : 'Les départs sont publiés.') : 'Le classement de cette soirée est validé.'}</p>
      <div class="ligue-departs">${s.departs.map(d => `<div class="ligue-dep"><b>${esc(d.h)}</b><ul>${d.j.map(joueur).join('')}</ul></div>`).join('')}</div>
      ${!org ? '' : `<div class="row">${s.etat === 'prevu' ? '<button class="btn" type="button" data-ligue="publier">Publier</button><button class="btn ghost small" type="button" data-ligue="supprimer">Supprimer</button>' : s.etat === 'publie' ? `<button class="btn" type="button" data-ligue="valider">Valider (${tous.filter(id => sc[id] > 0).length} / ${tous.length})</button>` : '<button class="btn ghost small" type="button" data-ligue="rouvrir">Corriger</button>'}</div>`}</section>`;
  }
  // Un absent : un autre joueur de la ligue, un remplaçant (nouveau nom), ou personne
  function absentSheet(s, id) {
    const l = S.ligue, pris = new Set(idsSoiree(s)), libres = l.joueurs.filter(j => !pris.has(j.id));
    openSheet(`<h3>${esc(jLigue(id).nom)} est absent</h3><p class="note">Qui prend sa place?</p>${libres.length ? `<div class="row">${libres.map(j => `<button class="btn ghost small" type="button" data-rempl="${j.id}">${esc(j.nom)}</button>`).join('')}</div>` : ''}
      <div class="org-form"><div class="org-2"><label>Un autre remplaçant<input id="lgR" type="text" maxlength="50" placeholder="Son nom"></label><label>Handicap<input id="lgRh" type="number" min="0" max="54" step="0.1" inputmode="decimal"></label></div></div>
      <div class="row"><button class="btn small" type="button" data-nouveau>Remplacer</button><button class="btn ghost small" type="button" data-personne>Laisser</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const mettre = n => { s.departs.forEach(d => { d.j = d.j.flatMap(x => x === id ? (n ? [n] : []) : [x]); }); s.departs = s.departs.filter(d => d.j.length); if (s.scores) delete s.scores[id]; closeSheet(); sauverLigue(s.etat === 'publie' ? 'C’est changé, et la page de la ligue aussi.' : 'C’est changé.'); };
      sh.querySelectorAll('[data-rempl]').forEach(b => { b.onclick = () => mettre(b.dataset.rempl); });
      sh.querySelector('[data-nouveau]').onclick = () => { const nom = sh.querySelector('#lgR').value.trim(); if (!nom) return toast('Écris le nom du remplaçant.'); const j = { id: idLigue(), nom, h: Math.max(0, +sh.querySelector('#lgRh').value || 0), remp: true }; l.joueurs.push(j); mettre(j.id); };
      sh.querySelector('[data-personne]').onclick = () => mettre(''); sh.querySelector('[data-close]').onclick = closeSheet;
    });
  }
  function lireScoresLigue(s) { s.scores = s.scores || {}; document.querySelectorAll('[data-ligue-score]').forEach(i => { const v = parseInt(i.value, 10); if (v > 0) s.scores[i.dataset.ligueScore] = v; else delete s.scores[i.dataset.ligueScore]; }); }
  document.addEventListener('change', e => {
    if (S.view !== 'ligue' || !e.target.dataset || !e.target.dataset.ligueScore) return; const s = S.ligue.soirees.find(x => x.id === S.ligueSoir); if (!s) return; lireScoresLigue(s);
    const b = document.querySelector('[data-ligue="valider"]'), t = idsSoiree(s); if (b) b.textContent = `Valider le classement (${t.filter(id => s.scores[id] > 0).length} / ${t.length})`;
    clearTimeout(vLigue.t); vLigue.t = setTimeout(() => Store.ecrireGroupe('ligue', S.ligue).catch(() => toast('Score pas enregistré : vérifie ta connexion.')), 700);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-comp-formats]')) { go('comps', { compLive: false }); return; }
    if (e.target.closest('[data-ligue-ouvrir]')) { go('ligue', { ligue: undefined, ligueSoir: null }); return; }
    if (S.view !== 'ligue') return;
    const l = S.ligue, s = l && (l.soirees || []).find(x => x.id === S.ligueSoir);
    const so = e.target.closest('[data-ligue-soir]'); if (so) { S.ligueSoir = so.dataset.ligueSoir; render(); window.scrollTo(0, 0); return; }
    const ab = e.target.closest('[data-ligue-absent]'); if (ab && s) { lireScoresLigue(s); absentSheet(s, ab.dataset.ligueAbsent); return; }
    const jo = e.target.closest('[data-ligue-joueur]'); if (jo) { const id = jo.dataset.ligueJoueur; if (l.soirees.some(x => idsSoiree(x).includes(id))) return toast('Ce joueur est dans une soirée : marque-le absent plutôt.'); l.joueurs = l.joueurs.filter(j => j.id !== id); sauverLigue('Joueur retiré.'); return; }
    const b = e.target.closest('[data-ligue]'); if (!b) return; const a = b.dataset.ligue;
    if (a === 'retour') { go('live', { histTab: 'comps' }); return; }
    if (a === 'liste') { S.ligueSoir = null; render(); return; }
    if (!canOrganize()) return;
    if (a === 'creer') {
      const nom = $('#lgNom').value.trim(), club = $('#lgClub').value.trim(); if (!nom || !club) return toast('Écris le nom de la ligue et du club.');
      const h = crypto.getRandomValues(new Uint8Array(12));
      S.ligue = { nom, club, coul1: couleurOk($('#lgC1').value, '#14503c'), coul2: couleurOk($('#lgC2').value, '#e0a030'), net: $('#lgNet').checked, jeton: [...h].map(x => x.toString(16).padStart(2, '0')).join(''), joueurs: [], soirees: [], creeLe: Date.now() }; sauverLigue('La ligue est créée. Importe tes joueurs.');
    } else if (a === 'importer') {
      const n = joueursColles($('#lgListe').value); if (!n.length) return toast('Colle d’abord ta liste de joueurs.'); let aj = 0, maj = 0;
      n.forEach(x => { const d = l.joueurs.find(j => normGang(j.nom) === normGang(x.nom)); if (d) { d.h = x.h; d.remp = false; maj++; } else { l.joueurs.push({ id: idLigue(), ...x }); aj++; } });
      sauverLigue(`${aj} joueur${aj > 1 ? 's' : ''} ajouté${aj > 1 ? 's' : ''}${maj ? `, ${maj} mis à jour` : ''}.`);
    } else if (a === 'soiree') {
      const date = $('#lgDate').value; if (!date) return toast('Choisis la date.'); if (l.soirees.length >= SOIREES_ESSAI) return;
      const cl = classementLigue(l).map(x => x.id), ids = $('#lgTri').value === 'rang' ? cl : cl.map(id => [Math.random(), id]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
      const x = { id: idLigue(), date, etat: 'prevu', departs: departsLigue(ids, $('#lgH').value || '17:00', Math.max(5, Math.min(20, +$('#lgInt').value || 9))), scores: {} };
      l.soirees.push(x); l.soirees.sort((p, q) => p.date.localeCompare(q.date)); S.ligueSoir = x.id; sauverLigue('La soirée est prête. Vérifie, puis publie.');
    } else if (a === 'publier' && s) { s.etat = 'publie'; sauverLigue('Les départs sont publiés.'); Push.notify({ title: l.nom, body: `Les départs du ${jourTxt(s.date)} sont publiés.`, url: './', tag: 'ligue-' + s.id }); }
    else if (a === 'supprimer' && s) { l.soirees = l.soirees.filter(x => x !== s); S.ligueSoir = null; sauverLigue('Soirée supprimée.'); }
    else if (a === 'valider' && s) {
      lireScoresLigue(s); const t = idsSoiree(s), n = t.filter(id => s.scores[id] > 0).length; if (!n) return toast('Entre au moins un score.');
      const f = () => { s.etat = 'valide'; sauverLigue('Le classement est validé.'); };
      if (n === t.length) return f();
      openSheet(`<h3>Il manque ${t.length - n} score${t.length - n > 1 ? 's' : ''}</h3><p class="note">Ceux qui n’ont pas de score ne reçoivent pas de points ce soir.</p><div class="row"><button class="btn" data-ok type="button">Valider</button><button class="btn ghost small" data-close type="button">Revenir</button></div>`, sh => { sh.querySelector('[data-ok]').onclick = () => { closeSheet(); f(); }; sh.querySelector('[data-close]').onclick = closeSheet; });
    } else if (a === 'rouvrir' && s) { s.etat = 'publie'; sauverLigue(); }
    else if (a === 'partager') partagerTexte(l.nom, `${l.nom} – ${l.club}\nLes départs, les résultats et le classement : ${new URL('ligue.html?l=' + l.jeton, location.href).href}`);
  });
