  // =====================================================================
  // Apprendre (demande de Francois, 2 décembre 2026) : trois écrans du menu de gauche, en bas, à côté des Règles.
  //  - Étiquette : la bienséance au golf (plus d'animations depuis le 4 décembre 2026 : seules celles faites avec ChatGPT, approuvées par Francois) ;
  //  - Académie : des leçons courtes (l'idée, les points clés, un exercice), une animation, et Samuel répond aux questions ;
  //  - Laboratoire : l'analyse des parties d'un joueur (par normale, par trou, tendance), et quoi travailler.
  // Les animations utilisent le lecteur et les dessins de regles.js (animer, AN_TROU, AN_VERT, AN_COTE, ABOX, AT, ACERC).
  // =====================================================================
  Object.assign(ICONES, {
    histoire: '<path d="M6 3h12M6 21h12M7.5 3v3.5c0 3 4.5 3.7 4.5 5.5s-4.5 2.5-4.5 5.5V21M16.5 3v3.5c0 3-4.5 3.7-4.5 5.5s4.5 2.5 4.5 5.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    etiquette: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    academie: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 11v4.5c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3V11M21.5 9v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    // Jeu (Francois, 17 décembre 2026) : deux dés
    jeu: '<rect x="3" y="7" width="10.5" height="10.5" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11.5 4.6l6.3-1.4a2 2 0 0 1 2.4 1.5l1.5 6.6a2 2 0 0 1-1.5 2.4l-4.7 1.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="6.3" cy="10.3" r="1" fill="currentColor"/><circle cx="10.2" cy="14.2" r="1" fill="currentColor"/><circle cx="8.25" cy="12.25" r="1" fill="currentColor"/><circle cx="17.6" cy="7.6" r="1" fill="currentColor"/>',
    labo: '<path d="M9 3.5h6M10 3.5v5.5L4.8 18.2A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.8L14 9V3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 15h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  });
  // Petits dessins communs
  const BAL = (x, y) => `<circle cx="${x}" cy="${y}" r="6" class="an-balle"/>`;
  const GOLFEUR = (x, y, nom = '') => `<g><circle cx="${x}" cy="${y - 34}" r="9" class="an-bulle"/><line x1="${x}" y1="${y - 25}" x2="${x}" y2="${y}" class="an-jambe"/>${nom ? `<text class="an-lab petit" x="${x}" y="${y + 18}" text-anchor="middle">${nom}</text>` : ''}</g>`;
  const OUI = (x, y) => `<text class="an-lab gros" x="${x}" y="${y}" text-anchor="middle">✓</text>`;
  const NON = (x, y) => `<path d="M${x - 12} ${y - 12}l24 24M${x + 12} ${y - 12}l-24 24" class="an-x"/>`;
  const FLECHE = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="an-fleche"/>`;
  const VOL = (x1, y1, cx, cy, x2, y2, cls = 'an-vol') => `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" class="${cls}"/>`;
  // Une balle qui roule le long d'un chemin et ralentit avant de s'arrêter (d : le chemin SVG, dur : en secondes)
  const ROULE = (d, dur = 2.6, cls = 'an-vol2') => `<path d="${d}" class="${cls}"/><circle r="6" class="an-balle"><animateMotion dur="${dur}s" fill="freeze" path="${d}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.2 0.7 0.35 1"/></circle>`;
  // Une rangée de brins d'herbe vue de côté : couchés vers la droite, ou debout
  const APPARAIT = (debut, svg) => `<g opacity="0"><set attributeName="opacity" to="1" begin="${debut}s"/>${svg}</g>`;
  // ---------- Samuel dans le décor (10 décembre 2026) ----------
  const AS_SOL = 214;   // où se posent les pieds
  // Une pose de Samuel : x = le bord gauche de l'image (2/3 aussi large que haute), h = sa hauteur, sol = la ligne des pieds.
  // Toutes les poses d'un même geste ont le même cadre : mêmes x, h et sol, et il ne saute pas d'une image à l'autre.
  const AS_PERSO = (pose, x, debut = 0, fin = null, h = 176, sol = AS_SOL) => { const y = sol - h * .97;
    // « sable-fin » a déjà une balle peinte : on la cache, celle du dessin part du même endroit
    const masque = pose === 'sable-fin' ? `<mask id="as-sable" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${h}" height="${h}"><rect x="${x}" y="${y}" width="${h}" height="${h}" fill="#fff"/><circle cx="${x + h * .533}" cy="${y + h * .747}" r="${h * .027}" fill="#000"/></mask>` : '';
    return `<g opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${fin ? `<set attributeName="opacity" to="0" begin="${fin}s"/>` : ''}${masque}<ellipse cx="${x + h / 3}" cy="${sol - 3}" rx="${h * .205}" ry="${h * .034}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><image href="personnages/samuel-${pose}.webp" x="${x}" y="${y}" width="${h * 2 / 3}" height="${h}"${masque ? ' mask="url(#as-sable)"' : ''}/></g>`; };
  // Un geste : [[pose, début en secondes], …], chaque pose remplace la précédente
  const AS_GESTE = (suite, x, h = 184, sol = AS_SOL) => suite.map(([pose, d], i) => AS_PERSO(pose, x, d || 0, (suite[i + 1] || [])[1] || null, h, sol)).join('');
  // La balle de ces scènes, de la taille de celle des poses (à ses pieds : x + h × 0,347, sur la ligne du sol)
  const AS_PETITE = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#22402a" stroke-width="1"/>`;
  // Elle part à « debut » (au moment où Samuel la frappe) et suit le chemin d ; roule : elle ralentit avant de s'arrêter
  const AS_TIR = (d, debut, dur, roule = false, cls = 'an-vol2') => `<g opacity="0"><set attributeName="opacity" to="1" begin="${debut}s"/><path d="${d}" class="${cls}"/><circle r="4.6" fill="#fff" stroke="#22402a" stroke-width="1"><animateMotion begin="${debut}s" dur="${dur}s" fill="freeze" path="${d}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="${roule ? '0.2 0.7 0.35 1' : '0.3 0.3 0.5 1'}"/></circle></g>`;
  const AS_MOT = (x, y, t, coul = '#22402a', debut = 0, taille = 17) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="var(--body)" font-size="${taille}" font-weight="800" fill="${coul}" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke" opacity="${debut ? 0 : 1}">${debut ? `<set attributeName="opacity" to="1" begin="${debut}s"/>` : ''}${t}</text>`;
  // Un vert vu de côté, au premier plan, avec le trou et le drapeau
  const AS_VERT = `<ellipse cx="300" cy="192" rx="122" ry="24" fill="#5f8f45"/><ellipse cx="300" cy="190" rx="116" ry="21" fill="url(#an-vert-g)"/>` + AN_COUPE(318, 187, 7) + AN_DRAPEAU(318, 187, 72, 22);
  const BRINS = (y, debout = false) => `<path d="${Array.from({ length: 18 }, (_, k) => `M${40 + k * 19} ${y}${debout ? 'l0 -13' : 'q6 -3 11 -12'}`).join('')}" class="an-brin"/>`;

  // ---------- Étiquette ----------
  function vEtiquette() {
    $('#barTitle').textContent = 'Le code du golf';
    return codeOnglets('etiquette') + `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Je prépare du nouveau contenu.</b> En attendant, pose-moi ta question.</p>
        <div class="chips regles-chips"><button class="chip alt" type="button" data-apprq="${esc('Étiquette : qu’est-ce qui se fait au golf quand on joue avec des inconnus ?')}">Jouer avec des inconnus</button><button class="chip alt" type="button" data-apprq="${esc('Étiquette : comment demander à un groupe lent de nous laisser passer ?')}">Un groupe lent devant</button></div>
      </div></div>`;
  }

  // ---------- Académie ----------
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Une leçon : { cle?, titre, idee, points, exercice, sources?, anim?, aApprouver? }
  const ACADEMIE = [];
  // Pages vides : elles restent visibles dans le bêta (Francois, 13 décembre 2026, remplace la décision du 12).
  // Le Laboratoire : chacun son golf, pour le Joueur et le Capitaine ; l'invité (sans compte ou forfait gratuit) n'y a pas accès.
  const laboOuvert = () => !S.sansCompte && !Store.needLogin && aParticipant();
  function pageCachee(v) {
    if (v === 'labo') return !laboOuvert();
    return false;
  }
  // ---------- Animations à approuver (demande de Francois, 4 décembre 2026) ----------
  // Une leçon nouvelle porte une clé (cle) et aApprouver: true. Elle reste cachée tant que Francois ne l'a pas
  // approuvée dans la console de L'Établi (table « animations » du compte commun). La console montre l'aperçu :
  // app.lefanion.ai/?apercu=<cle> ouvre l'animation directement, même pas encore approuvée.
  // Les leçons sans aApprouver (dont toutes celles d'avant) s'affichent toujours.
  const COMPTE_URL = 'https://wwakxuzuhmdmweluafiz.supabase.co', COMPTE_CLE = 'sb_publishable_OyU2dc38EwE-kS8qdbkqpg_w2g-rTYd';   // projet « HoldingAI Compte », clé publique
  const APPROB = { statuts: ls.get('fanion.animations', {}) || {}, demande: false };
  function chargerApprobations() {
    if (APPROB.demande) return; APPROB.demande = true;
    fetch(COMPTE_URL + '/rest/v1/rpc/animations_statut', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: COMPTE_CLE, Authorization: 'Bearer ' + COMPTE_CLE }, body: JSON.stringify({ p_app: 'fanion' }) })
      .then(r => r.ok ? r.json() : null).then(d => {
        if (!d || typeof d !== 'object') return;
        const avant = JSON.stringify(APPROB.statuts); APPROB.statuts = d; ls.set('fanion.animations', d);
        if (avant !== JSON.stringify(d) && ['academie', 'regles', 'histoire', 'jeux', 'comps'].includes(S.view)) render();
      }).catch(() => { });
  }
  const leconVue = x => !x.aApprouver || APPROB.statuts[x.cle] === 'approuvee';
  // Aperçu pour la console : ?apercu=<cle> montre seulement l'animation (sans connexion)
  // L'écran de fin de l'aperçu (Francois, 16 décembre 2026 : « on dirait que c'est brisé », et pas de retour) :
  // une carte de taille normale, centrée, le bouton « Revoir » et « ← Retour » vers là d'où il vient (ou l'accueil de l'app)
  const retourApercu = '<button class="btn ghost small" type="button" data-apercu-retour>← Retour</button>';
  const carteApercu = (etiquette, titre, texte) => `<section class="card apercu-fin"><span class="regle-n">${esc(etiquette)}</span><h3>${esc(titre)}</h3>${texte ? `<p>${esc(texte)}</p>` : ''}
      <div class="row"><button class="btn small" type="button" data-apercu-rejouer><span aria-hidden="true">▶</span> Revoir l’animation</button>${retourApercu}</div></section>`;
  function brancherApercu(voir) {
    const r = $('[data-apercu-rejouer]'); if (r && voir) r.onclick = voir;
    const b = $('[data-apercu-retour]'); if (b) b.onclick = () => { if (history.length > 1) history.back(); else location.href = location.pathname; };
    if (voir) voir();
  }
  function apercuAnimation(params) {
    const cle = params.get('apercu'); if (!cle) return false;
    // L'animation d'une fiche de la banque des jeux, avant ou après sa publication (bouton « Revoir » de la console)
    if (cle.startsWith('jeu-fiche-')) {
      $('#view').innerHTML = `<section class="card apercu-fin"><p class="note">Lecture de l’animation…</p></section>`;
      fetch(MARQUE.api + '/api/jeux?apercu=' + encodeURIComponent(cle.slice(10))).then(r => r.ok ? r.json() : null).then(d => {
        const a = d && animDeFiche(d.fiche);
        if (!a) { $('#view').innerHTML = `<section class="card apercu-fin"><h3>Aperçu</h3><p class="note">Cette fiche n’a pas encore d’animation : Samuel la prépare.</p>${retourApercu}</section>`; return brancherApercu(null); }
        $('#view').innerHTML = carteApercu('Aperçu · Jeu', a.titre, ''); brancherApercu(() => animer(a)); animer(a);
      }).catch(() => { $('#view').innerHTML = `<section class="card apercu-fin"><p class="note">Lecture impossible pour l’instant.</p>${retourApercu}</section>`; });
      return true;
    }
    const x = ACADEMIE.find(l => l.cle === cle) || REGLES_CANADA.find(r => r.cle === cle);
    if (x && !x.anim) {
      $('#view').innerHTML = '<section class="card apercu-fin"><p>Cette animation a été retirée.</p>' + retourApercu + '</section>';
      brancherApercu(null);
      return true;
    }
    const j = !x && animParCle(cle);
    if (j) {
      $('#view').innerHTML = carteApercu(`Aperçu · ${cle.startsWith('jeu-') ? 'Jeu' : 'Tournoi'}`, j.titre, '');
      brancherApercu(() => animer(j)); return true;
    }
    $('#view').innerHTML = x ? carteApercu(`Aperçu · ${nomRegle(x) || 'Académie'}`, x.titre, x.idee || x.texte)
      : `<section class="card apercu-fin"><h3>Aperçu</h3><p class="note">Aucune animation ne porte la clé « ${esc(cle)} » dans cette version de l’app.</p>${retourApercu}</section>`;
    brancherApercu(x ? () => animApprendre(x.anim, x.titre) : null);
    return true;
  }
  function vAcademie() {
    $('#barTitle').textContent = 'Académie';
    chargerApprobations();
    const vues = ACADEMIE.map((x, i) => [x, i]).filter(([x]) => leconVue(x));
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Je prépare du nouveau contenu.</b> En attendant, une question sur ton jeu ? Écris-la-moi.</p>
        <form class="regles-q" id="acadQ"><label class="sr-only" for="acadQIn">Ta question à ${esc(MARQUE.personnage)}</label>
          <input id="acadQIn" type="text" autocomplete="off" placeholder="Ex. : je tranche mes coups de départ" enterkeyhint="send"><button class="btn small" type="submit">Envoyer</button></form>
        <div class="chips regles-chips">${['Je tranche mes coups de départ', 'Je fais trop de 3 roulés', 'Je frappe le sol avant la balle'].map(q => `<button class="chip alt" type="button" data-apprq="${esc('Académie : ' + q)}">${esc(q)}</button>`).join('')}</div>
      </div></div>
      <div class="regles-liste">${vues.map(([x, i], n) => `<section class="card regle lecon" data-lecon="${i}"><span class="regle-n">Leçon ${n + 1}</span><h3>${esc(x.titre)}</h3><p><b>${esc(x.idee)}</b></p>
        <ul class="lecon-points">${x.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="lecon-ex"><b>Exercice.</b> ${esc(x.exercice)}</p>
        ${x.sources ? `<p class="note">Source : ${x.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}</p>` : ''}
        ${x.anim ? `<button class="btn small regle-anim" type="button" data-acad-anim="${i}"><span aria-hidden="true">▶</span> Regarder</button>` : ''}
        ${x.anim ? '' : `<div class="regle-liens"><button class="linkbtn" type="button" data-apprq="${esc('Académie, leçon « ' + x.titre + ' » : ')}">Demander</button></div>`}</section>`).join('')}</div>`;
  }

  // ---------- Laboratoire : l'analyse des parties d'un joueur ----------
  const TYPES_SCORE = [['Aigle ou mieux', d => d <= -2], ['Oiselet', d => d === -1], ['Normale', d => d === 0], ['Boguey', d => d === 1], ['Double ou pire', d => d >= 2]];
  function analyseJoueur(parties, nom) {
    const n = L.norm(nom), a = { trous: 0, parType: { 3: [], 4: [], 5: [] }, types: TYPES_SCORE.map(() => 0), aller: [], retour: [], parTrou: {}, rondes: [], roules: [] };
    parties.slice().sort((x, y) => x.createdAt - y.createdAt).forEach(g => {
      const i = g.players.findIndex(p => L.norm(p.name) === n); if (i < 0) return;
      const [h0, h1] = L.holeRange(g); let tot = 0, joues = 0;
      for (let h = h0; h <= h1; h++) {
        const s = ((g.scores || {})[h] || [])[i]; if (s == null) continue;
        const par = L.holeInfo(g, h, i).par, d = s - par;
        a.trous++; joues++; tot += d;
        (a.parType[par] || (a.parType[par] = [])).push(d);
        a.types[TYPES_SCORE.findIndex(([, f]) => f(d))]++;
        (h <= 9 ? a.aller : a.retour).push(d);
        const k = (g.course.name || '') + ' · trou ' + h; (a.parTrou[k] = a.parTrou[k] || []).push(d);
        const pu = (((g.events || {})[h] || {}).putts || [])[i]; if (pu != null) a.roules.push(pu);
      }
      if (joues === h1 - h0 + 1) a.rondes.push({ date: g.createdAt, trous: joues, ecart: tot, sur18: tot * 18 / joues });
    });
    return a;
  }
  const moy = l => l.length ? l.reduce((t, v) => t + v, 0) / l.length : null;
  const ecartTxt = v => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',');
  // Ce que Samuel conseille, à partir des chiffres (renvoie le texte et la leçon de l'Académie qui va avec)
  const LECON = t => ACADEMIE.findIndex(x => x.titre === t);
  function conseils(a) {
    const out = [], par = k => moy(a.parType[k] || []);
    const pires = [3, 4, 5].filter(k => (a.parType[k] || []).length >= 3).sort((x, y) => par(y) - par(x));
    if (pires.length >= 2 && par(pires[0]) - par(pires[pires.length - 1]) >= 0.3) {
      const k = pires[0];
      out.push(k === 3 ? ['Tes normales 3 te coûtent le plus : c’est le coup de fer vers le vert et le petit jeu autour.', LECON('Les coups d’approche')]
        : k === 5 ? ['Tes normales 5 te coûtent le plus : souvent un coup risqué de trop. Joue-les en trois bons coups.', LECON('Jouer intelligemment')]
        : ['Tes normales 4 te coûtent le plus : le coup de départ en jeu, puis viser le centre du vert.', LECON('Jouer intelligemment')]);
    }
    const doubles = a.types[4] / (a.trous || 1);
    if (doubles >= 0.2) out.push([`${Math.round(doubles * 100)} % de tes trous finissent en double boguey ou pire. Éviter ces gros scores, c’est la façon la plus rapide de baisser ton handicap.`, LECON('Jouer intelligemment')]);
    const r = moy(a.roules); if (r != null && a.roules.length >= 9 && r > 1.9) out.push([`Tu fais ${r.toFixed(1).replace('.', ',')} roulés par trou en moyenne. Travaille la vitesse des longs roulés pour éviter les 3 roulés.`, LECON('Les roulés : la vitesse d’abord')]);
    const al = moy(a.aller), re = moy(a.retour);
    if (a.aller.length >= 9 && a.retour.length >= 9 && Math.abs(al - re) >= 0.3) out.push([re > al ? 'Ton retour est moins bon que ton aller : la fatigue ou la concentration. Une routine stable aide à rester régulier jusqu’au bout.' : 'Ton aller est moins bon que ton retour : tu commences à froid. Quelques coups de pratique et des roulés avant de partir, ça aide.', LECON('La routine et la tête')]);
    if (!out.length) out.push(['Ton jeu est régulier d’une normale à l’autre. Continue de travailler ton petit jeu : c’est là qu’on gagne le plus de coups.', LECON('Les coups d’approche')]);
    return out;
  }
  // L'onglet « Mes parties » du Laboratoire (laboratoire.js)
  function laboParties() {
    if (S.laboList == null) {
      if (!S.laboChargement) { S.laboChargement = true; Store.listGames().then(l => { S.laboList = l; S.laboChargement = false; if (S.view === 'labo') render(); }).catch(() => { S.laboList = []; S.laboChargement = false; if (S.view === 'labo') render(); }); }
      return '<p class="note">Chargement des parties…</p>';
    }
    const parties = S.laboList.filter(g => g.course && g.players && Object.keys(g.scores || {}).length);
    // Seulement le propriétaire du compte : ses parties à lui, pas de choix de joueur (Francois, 12 décembre 2026)
    const moi = ls.get('pelland.me', '') || '';
    const noms = moi ? [...new Set(parties.flatMap(g => g.players.map(p => p.name)).filter(x => L.norm(x) === L.norm(moi)))].slice(0, 1) : [];
    S.laboNom = noms[0] || '';
    const intro = `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div>
        <p><b>Le Laboratoire analyse tes parties.</b> Là où tu perds des coups, par normale et par trou, et ce qui vaut la peine d’être travaillé. Plus tu joues de parties dans l’app, plus l’analyse est juste.</p></div></div>`;
    if (!noms.length) return intro + '<section class="card"><h2>Pas encore de partie</h2><p class="note">Joue une partie avec l’app (la carte de pointage) : son analyse apparaîtra ici.</p></section>';
    const a = analyseJoueur(parties, S.laboNom);
    const par = k => moy(a.parType[k] || []), rondes = a.rondes, der = rondes.slice(-5), avant = rondes.slice(0, -5);
    const pires = Object.entries(a.parTrou).filter(([, l]) => l.length >= 2).map(([k, l]) => [k, moy(l), l.length]).sort((x, y) => y[1] - x[1]).slice(0, 3);
    const maxType = Math.max(1, ...a.types);
    const tendance = der.length && avant.length ? moy(der.map(r => r.sur18)) - moy(avant.map(r => r.sur18)) : null;
    return intro + `<section class="card labo-choix">
        <p class="note">${a.trous} trous joués dans l’app · ${rondes.length} partie${rondes.length > 1 ? 's' : ''} complète${rondes.length > 1 ? 's' : ''}.</p></section>
      ${a.trous < 9 ? '<section class="card"><p class="note">Encore quelques trous à jouer avant une vraie analyse (au moins 9).</p></section>' : `
      <section class="card"><h2>Par normale</h2><p class="note">Coups au-dessus de la normale, en moyenne, sur chaque trou (au brut).</p>
        <div class="labo-chiffres">${[3, 4, 5].map(k => `<div><span>Normales ${k}</span><b>${ecartTxt(par(k))}</b><small>${(a.parType[k] || []).length} trous</small></div>`).join('')}</div></section>
      ${statsLaboHtml()}
      <section class="card"><h2>Ton bilan</h2><div class="labo-barres">${TYPES_SCORE.map(([nom], j) => `<div class="labo-barre"><span>${nom}</span><i style="--p:${Math.round(100 * a.types[j] / maxType)}%"></i><b>${Math.round(100 * a.types[j] / a.trous)} %</b></div>`).join('')}</div></section>
      <section class="card"><h2>Aller et retour</h2><div class="labo-chiffres"><div><span>Trous 1 à 9</span><b>${ecartTxt(moy(a.aller))}</b><small>par trou</small></div><div><span>Trous 10 à 18</span><b>${ecartTxt(moy(a.retour))}</b><small>par trou</small></div>${a.roules.length ? `<div><span>Roulés</span><b>${moy(a.roules).toFixed(1).replace('.', ',')}</b><small>par trou (Snake)</small></div>` : ''}</div></section>
      ${rondes.length ? `<section class="card"><h2>Tendance</h2><p>${rondes.length} partie${rondes.length > 1 ? 's' : ''} complète${rondes.length > 1 ? 's' : ''}, en moyenne ${(m => `${Math.abs(m).toFixed(1).replace('.', ',')} coup${Math.abs(m) >= 2 ? 's' : ''} ${m >= 0 ? 'au-dessus' : 'sous'} de la normale`)(moy(rondes.map(r => r.sur18)))} sur 18 trous.${tendance != null ? ` Tes 5 dernières : ${tendance < 0 ? `<b>${Math.abs(tendance).toFixed(1).replace('.', ',')} coup${Math.abs(tendance) >= 2 ? 's' : ''} de mieux</b> qu’avant. Bravo !` : tendance > 0 ? `${tendance.toFixed(1).replace('.', ',')} coup${tendance >= 2 ? 's' : ''} de plus qu’avant.` : 'pareil qu’avant.'}` : ''}</p></section>` : ''}
      ${pires.length ? `<section class="card"><h2>Le trou qui te coûte le plus</h2><ul class="labo-trous">${pires.map(([k, m, c]) => `<li><b>${esc(k.replace(/^Club de golf /i, ''))}</b> : ${ecartTxt(m)} en moyenne (${c} fois)</li>`).join('')}</ul></section>` : ''}
      <section class="card labo-conseils"><h2>Ce que ${esc(MARQUE.personnage)} te conseille</h2>
        ${conseils(a).map(([t, l]) => `<div class="labo-conseil"><p>${esc(t)}</p>${ACADEMIE[l] ? `<button class="linkbtn" type="button" data-acad-lecon="${l}">Leçon : ${esc(ACADEMIE[l].titre)}</button>` : ''}</div>`).join('')}
        <button class="btn small" type="button" data-labo-samuel>Demander</button></section>`}`;
  }
  // Le résumé envoyé à Samuel pour une analyse plus poussée
  function resumeLabo() {
    const parties = (S.laboList || []).filter(g => g.course && g.players), a = analyseJoueur(parties, S.laboNom), par = k => ecartTxt(moy(a.parType[k] || []));
    return `Laboratoire : analyse mon jeu. ${a.trous} trous joués. Au-dessus de la normale par trou : normales 3 ${par(3)}, normales 4 ${par(4)}, normales 5 ${par(5)}. `
      + TYPES_SCORE.map(([nom], j) => `${nom} ${Math.round(100 * a.types[j] / (a.trous || 1))} %`).join(', ') + `. Aller ${ecartTxt(moy(a.aller))}, retour ${ecartTxt(moy(a.retour))} par trou.`
      + (a.roules.length ? ` ${moy(a.roules).toFixed(1)} roulés par trou.` : '') + ' Que devrais-je travailler en premier ?';
  }

  // ---------- Les clics et les questions ----------
  const animApprendre = (x, titre) => x && animer({ titre, vue: '0 0 400 230', fond: x.fond, etapes: x.etapes, seul: x.seul });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const q = e.target.closest('[data-apprq]'); if (q) { e.preventDefault(); openCaddie(q.dataset.apprq); return; }
    const aa = e.target.closest('[data-acad-anim]'); if (aa) { const x = ACADEMIE[+aa.dataset.acadAnim]; animApprendre(x.anim, x.titre); return; }
    const le = e.target.closest('[data-acad-lecon]'); if (le) { const i = +le.dataset.acadLecon; go('academie'); setTimeout(() => { const c = document.querySelector(`.lecon[data-lecon="${i}"]`); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('lecon-vue'); } }, 60); return; }
    if (e.target.closest('[data-labo-samuel]')) openCaddie(resumeLabo());
  });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'acadQ') { e.preventDefault(); const i = $('#acadQIn'), v = i.value.trim(); if (v) openCaddie('Académie : ' + v); i.value = ''; } });

  // ---------- Apprendre : l'onglet du téléphone et de l'iPad, qui mène aux quatre écrans ----------
  // Apprendre (Francois, 8 décembre 2026) : Académie, Règles et L’univers du golf, dans cet ordre. Le Laboratoire est une section à lui (9 décembre 2026).
  // L'Étiquette reste dans le code, mais n'est pas affichée ici.
  const APPRENDRE = [
    { vue: 'academie', icone: 'academie', titre: 'Académie', texte: 'Bientôt du nouveau contenu. Pose tes questions sur ton jeu à ' + MARQUE.personnage + '.' },
    { vue: 'regles', icone: 'regles', titre: 'Le code du golf', texte: 'Les règles et l’étiquette. Bientôt du nouveau contenu ; pose tes questions à ' + MARQUE.personnage + '.' },
    { vue: 'histoire', icone: 'histoire', titre: 'L’univers du golf', texte: 'Bientôt du nouveau contenu.' },
  ];
  function vApprendre() {
    $('#barTitle').textContent = 'Apprendre';
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, puis une carte par écran, la tuile porte l'icône
    return mrTete('Apprendre', 'Pour mieux connaître le golf.', '')
      + `<div class="mr-grille-app">${APPRENDRE.filter(x => !pageCachee(x.vue)).map(x => `<button type="button" class="mr-carte" data-apprendre="${x.vue}"><span class="mr-date mr-tuile-ico">${icone(x.icone)}</span><span class="mr-corps"><b>${esc(x.titre)}</b><span class="mr-h">${esc(x.texte)}</span></span></button>`).join('')}</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-apprendre]'); if (b) go(b.dataset.apprendre); });
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  function vHistoire() {
    $('#barTitle').textContent = 'L’univers du golf';
    chargerApprobations();
    return `<div class="essai-sam regles-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><div><p><b>Je prépare du nouveau contenu.</b> Reviens bientôt.</p></div></div><div class="regles-liste">${listeRegles(r => r.vue === 'histoire')}</div>`;
  }
