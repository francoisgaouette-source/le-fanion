  // ---------------- Nouvelle partie ----------------
  // La revanche (recommandations 2027) : mêmes joueurs, même terrain, même jeu et mêmes montants ; l'index est repris du profil
  function revancheDraft(g) {
    const d = newDraft(), c = S.courses.find(x => x.id === (g.courseId || (g.course || {}).id)) || S.courses.find(x => x.name === (g.course || {}).name);
    if (c) d.courseId = c.id;
    d.players = [0, 1, 2, 3].map(i => { const p = g.players[i]; if (!p) return { name: '', index: '', tee: 'II' };
      const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)), h = fj ? hcpJoueur(fj) : '';
      return { name: p.name, index: h ? h.replace('.', ',') : String(p.index ?? '').replace('.', ','), tee: p.tee, custom: !fj }; });
    d.src = 'libre'; d.responsable = g.responsable || 0; d.mode = g.mode || 'bas';
    d.holes = g.firstHole === 10 ? 'back' : g.lastHole === 9 ? 'front' : '18';
    if (g.custom && g.custom.id === 'sansjeu') { d.sansJeu = true; d.mode = 'full'; }
    else { d.sansJeu = false; d.format = g.format === 'perso' && g.custom ? g.custom.id : g.format;
      const s = v => v == null || v === '' ? '' : String(v).replace('.', ',');
      d.stake = s(g.stake); d.leadChangeValue = s(g.leadChangeValue); d.perPoint = s(g.perPoint); d.par3Value = s(g.par3Value);
      const x = g.extras || {}; ['snake', 'junk', 'bbb'].forEach(k => { if (x[k]) { d['x' + k] = true; d['x' + k + 'V'] = s(x[k]); } });
      if (g.teamMode) d.teamMode = g.teamMode; if (g.teamMode === 'manual' && g.teams) d.teams = JSON.parse(JSON.stringify(g.teams)); }
    d.teeTous = (g.players[0] || {}).tee;
    return d;
  }
  function newDraft() {
    return {
      courseId: (S.courses[0] || {}).id || '', sansJeu: true, mode: 'full', responsable: 0, teamMode: 'auto', teams: null, stake: '', leadChangeValue: '', perPoint: '1', par3Value: '5', count: 4,
      players: [0, 1, 2, 3].map(() => ({ name: '', index: '', tee: 'II' }))
    };
  }
  // Ce qui manque avant de pouvoir créer la partie
  function validIndex(v) { const x = parseFloat(String(v).replace(',', '.')); return String(v).trim() !== '' && /^[-+]?\d+([.,]\d)?$/.test(String(v).trim()) && x >= -10 && x <= 54; }
  // 4 joueurs = la game à Pelland ; 3 joueurs = le 9 points ; 2 joueurs = un contre un (match play, Nassau, skins)
  const gamesFor = n => (n === 2 ? ['match', 'nassau', 'skins'] : n === 3 ? ['neuf', 'skins'] : ['pelland', 'bestball', 'nassau', 'vegas', 'wolf', 'sixes', 'skins'])
    .concat((S.jeux || []).filter(j => j.mode === 'equipes' ? n === 4 : true).map(j => 'perso:' + j.id));
  // Jeu maison choisi dans Nouvelle partie → objet « partie » minimal pour les textes de règles
  const jeuOf = key => (S.jeux || []).find(j => 'perso:' + j.id === key);
  const fakeG = key => key && key.startsWith('perso:') ? { format: 'perso', custom: jeuOf(key) || {}, players: [] } : { format: key, players: [] };
  const fmtLabel = key => key && key.startsWith('perso:') ? ((jeuOf(key) || {}).name || 'Jeu maison') : L.FORMATS[key];
  const gameName = g => L.formatOf(g) === 'perso' ? ((g.custom || {}).name || 'Jeu maison') : L.FORMATS[L.formatOf(g)];
  const filledIdx = d => d.players.map((p, i) => i).filter(i => String(d.players[i].name || '').trim());
  function syncCount(d) { const n = filledIdx(d).length; d.count = n === 2 ? 2 : n === 3 ? 3 : 4;
    // À 2 joueurs, le jeu par défaut devient le match play, avec un enjeu pour la partie (10 $)
    if (d.count === 2 && !gamesFor(2).includes(d.format)) { d.format = 'match'; if (!d.perPoint || d.perPoint === '1') d.perPoint = '10'; }
    return d.count; }
  // Partie à équipes de deux (formation des équipes à choisir) : seulement à 4 joueurs
  const teamGame = (key, n) => n === 4 && (key === 'pelland' || key === 'bestball' || key === 'nassau' || key === 'vegas' || ((jeuOf(key) || {}).mode === 'equipes'));
  function missingList(d) {
    const out = [], idx = filledIdx(d);
    if (useOffres(d) && !d.offre) return ['la date de la partie'];
    if (!S.courses.find(x => x.id === d.courseId) && !S.courses[0]) return ['un terrain (touchez « Demander un terrain »)'];
    if (idx.length < 2) d.players.forEach((p, i) => { if (i < 2 && !String(p.name || '').trim()) out.push(`le nom du joueur ${i + 1}`); });
    idx.forEach(i => { const p = d.players[i];
      const cc = S.courses.find(x => x.id === d.courseId) || S.courses[0], tees = cc ? (cc.tees || []).map(t => t.name) : [];
      if (tees.length && !tees.includes(p.tee)) out.push(`le tertre de ${p.name.trim()}`);
      if (!String(p.index).trim()) out.push(`l'index de ${p.name.trim()}`);
      else if (!validIndex(p.index)) out.push(`un index valide pour ${p.name.trim()} (ex. 12,4)`);
    });
    return out;
  }
  // Foursomes (partie préparée depuis Organiser) : d.groupes = [{ players, responsable }] ; d.players est le foursome ouvert (d.gi)
  const nomGroupe = d => ({ 2: 'Duo', 3: 'Trio' })[d.taille] || 'Foursome';
  // Refaire les groupes avec n joueurs chacun (2, 3 ou 4), en gardant l'ordre, l'index, le tertre et les responsables ;
  // les groupes sont équilibrés (7 joueurs en trios : 3, 2 et 2)
  // Les joueurs déjà placés dans les groupes
  const joueursPlaces = d => d.groupes.flatMap(g => g.players.filter(p => String(p.name || '').trim()));
  // Samuel propose un nombre de foursomes : 4 par foursome, jamais un joueur seul
  const foursomesProposes = nb => Math.max(1, Math.min(Math.ceil(nb / 4), Math.floor(nb / 2) || 1));
  // n : joueurs par groupe ; kForce : nombre de groupes choisi (bouton Foursomes)
  // ordre (facultatif) : les noms dans l'ordre voulu (aléatoire ou intelligent), coupés ensuite en foursomes
  function regrouper(d, n, kForce, ordre) {
    garderFoursome(d);
    const resp = new Set(d.groupes.map(g => L.norm((g.players[g.responsable || 0] || {}).name || '')).filter(Boolean));
    const tous = joueursPlaces(d);
    if (ordre) { const rang = new Map(ordre.map((x, i) => [L.norm(x), i])); tous.sort((a, b) => (rang.get(L.norm(a.name)) ?? 1e9) - (rang.get(L.norm(b.name)) ?? 1e9)); }
    let k = kForce ? Math.max(Math.ceil(tous.length / 4), kForce) : Math.max(1, Math.ceil(tous.length / n)); while (k > 1 && Math.floor(tous.length / k) < 2) k--;   // jamais un joueur seul : il rejoint un autre groupe
    const base = Math.floor(tous.length / k), plus = tous.length % k, tee = (tous[0] || d.players[0] || {}).tee || 'II';
    let at = 0;
    d.groupes = Array.from({ length: k }, (_, i) => { const t = base + (i < plus ? 1 : 0), pl = tous.slice(at, at + t); at += t;
      while (pl.length < 4) pl.push({ name: '', index: '', tee });
      return { players: pl, responsable: Math.max(0, pl.findIndex(p => resp.has(L.norm(p.name || '')))) }; });
    d.taille = n;
    const me = L.norm(ls.get('pelland.me', '') || '');
    d.gi = Math.max(0, d.groupes.findIndex(g => g.players.some(p => L.norm(p.name || '') === me)));
    d.players = d.groupes[d.gi].players; d.responsable = d.groupes[d.gi].responsable;
  }
  function garderFoursome(d) { if (d.groupes) { const g = d.groupes[d.gi || 0]; g.players = d.players; g.responsable = d.responsable; } }
  function lotsFoursomes(d) {
    if (!d.groupes) return [{ k: 0, dd: d }];
    garderFoursome(d);
    return d.groupes.map((g, k) => ({ k, dd: { ...d, players: g.players, responsable: g.responsable || 0, teams: k === (d.gi || 0) ? d.teams : null, teamMode: k === (d.gi || 0) || d.teamMode !== 'manual' ? d.teamMode : 'auto' } })).filter(x => filledIdx(x.dd).length);
  }
  function manqueTout(d) { return d.groupes ? lotsFoursomes(d).flatMap(({ k, dd }) => missingList(dd).map(m => `${m} (${nomGroupe(d).toLowerCase()} ${k + 1})`)) : missingList(d); }
  function draftPreview(d) {
    const c = S.courses.find(x => x.id === d.courseId);
    if (!c) return null;
    const ok = !missingList(d).length;
    if (!ok) return { c, ready: false };
    const ps = L.buildPlayers(c, filledIdx(d).map(i => d.players[i]).map(p => ({ name: p.name.trim(), index: parseFloat(String(p.index).replace(',', '.')), tee: p.tee })), d.mode);
    return { c, ready: true, ps };
  }
  // Conseil de handicap selon le jeu choisi (étape Handicap de Nouvelle partie)
  const pourJeu = f => { const n = fmtLabel(f) || ''; return 'Pour ' + (/^(La|Le|Les) /.test(n) ? n[0].toLowerCase() + n.slice(1) : 'le ' + n); };
  // Les joueurs de ma dernière partie, avec leur identifiant quand le nom désigne une seule personne : deux homonymes ne se mêlent pas
  const homonymes = nom => [...new Map([...(S.players || []), ...(S.bank || [])].filter(x => L.norm(x.name || '') === L.norm(nom || '')).map(x => [x.id, x])).values()];
  function garderDerniers(l) { if (Store.copiesAMoi()) ls.set('pelland.lastPlayers', l.map(p => { const h = homonymes(p.name); return h.length === 1 ? { ...p, joueurId: h[0].id } : p; })); }
  function dernierJoueur(nom, id) {
    const l = (ls.get('pelland.lastPlayers', []) || []).filter(Boolean), h = homonymes(nom); if (!id && h.length === 1) id = h[0].id;
    return l.find(q => id && q.joueurId === id) || (h.length > 1 ? null : l.find(q => (!q.joueurId || !id) && L.norm(q.name || '') === L.norm(nom || ''))) || null;
  }
  // Handicap (index) d'un joueur : celui de sa fiche, sinon celui de sa dernière partie sur cet appareil
  function hcpJoueur(p) {
    if (p && p.index != null && String(p.index).trim() !== '') return String(p.index);
    const x = p && dernierJoueur(p.name, p.id);
    return x && x.index != null && String(x.index).trim() !== '' ? String(x.index) : '';
  }
  function hcpBouton(p) {
    const h = hcpJoueur(p), txt = h ? 'Index ' + esc(h.replace('.', ',')) : (canOrganize() ? '+ Index' : 'Index —');
    return canOrganize() ? `<button class="btn ghost small pl-hcp" data-hcp="${esc(p.id)}" type="button" aria-label="Index de ${esc(p.name)}">${txt}</button>` : `<span class="pl-hcp">${txt}</span>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-hcp]'); if (!b) return;
    const p = [...(S.players || []), ...(S.bank || [])].find(x => x.id === b.dataset.hcp); if (!p) return;
    openSheet(`<h3>Index de ${esc(p.name)}</h3>
      <label>Index<input id="hcIn" type="text" inputmode="decimal" placeholder="ex. 12,4" value="${esc(hcpJoueur(p).replace('.', ','))}"></label>
      <p class="note">Il se remplit tout seul en créant une partie. On peut le changer pour une partie.</p>
      <div class="row"><button class="btn small" id="hcSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#hcSave').onclick = async () => {
        const v = sh.querySelector('#hcIn').value.trim();
        if (v && !validIndex(v)) return toast('Entrez un index valide (ex. 12,4).');
        try { await Store.majJoueur(p.id, { index: v ? v.replace(',', '.') : '' }); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Index enregistré.'); render(); }
        catch (er) { toast('Impossible : ' + er.message); }
      };
      setTimeout(() => { const i = sh.querySelector('#hcIn'); if (i) { i.focus(); i.select(); } }, 50);
    });
  });
  // Tertre par défaut d'un joueur (le même que dans son Profil) : l'organisateur peut le choisir dans Joueurs
  function tertreBouton(p) {
    const t = p.tertreDefaut || '', txt = t ? 'Tertre ' + esc(t) : (canOrganize() ? '+ Tertre' : 'Tertre —');
    return canOrganize() ? `<button class="btn ghost small pl-hcp" data-ptertre="${esc(p.id)}" type="button" aria-label="Tertre de ${esc(p.name)}">${txt}</button>` : `<span class="pl-hcp">${txt}</span>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ptertre]'); if (!b) return;
    const p = [...(S.players || []), ...(S.bank || [])].find(x => x.id === b.dataset.ptertre); if (!p) return;
    const tees = tertresConnus(); if (p.tertreDefaut && !tees.includes(p.tertreDefaut)) tees.unshift(p.tertreDefaut);
    openSheet(`<h3>Tertre de ${esc(p.name)}</h3><p class="note">Son tertre habituel : il sert quand il n’en choisit pas en répondant Oui.</p>
      <div class="seg org-tees">${tees.map(t => `<button type="button" data-ptt="${esc(t)}" aria-pressed="${p.tertreDefaut === t}"><b>${esc(t)}</b></button>`).join('')}</div>
      <div class="row">${p.tertreDefaut ? '<button class="btn ghost small" data-ptt="" type="button">Aucun</button>' : ''}<button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-ptt]').forEach(x => x.onclick = async () => {
        try { await Store.majJoueur(p.id, { tertreDefaut: x.dataset.ptt }); closeSheet(); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); toast('Tertre enregistré.'); render(); }
        catch (er) { toast('Impossible : ' + er.message); }
      });
    });
  });
  function hcpAdvice(d) {
    const f = d.format, n = d.count;
    if (f === 'match') return 'Pour le match play : en bas handicap, le meilleur joue à 0 et l’autre reçoit la différence de coups. C’est la façon habituelle.';
    if (f === 'nassau' && n === 2) return 'Pour le Nassau à deux : en bas handicap, le meilleur joue à 0 et l’autre reçoit la différence.';
    if (f === 'neuf') return 'Pour le 9 points : en bas handicap, le meilleur des trois joue à 0 et les deux autres reçoivent la différence.';
    if (f === 'skins') return 'Pour les skins : chacun joue contre tous ; le bas handicap garde les écarts de coups entre les joueurs.';
    if (f === 'wolf' || f === 'sixes') return `${pourJeu(f)} : les équipes changent en cours de partie ; le bas handicap garde les mêmes écarts de coups.`;
    if (teamGame(f, n)) return `${pourJeu(f)} : les coups se calculent par joueur, puis l’équipe compte ses scores nets.`;
    return 'Les coups de chacun se calculent à partir de son index et de son tertre.';
  }
  function vSetup() {
    $('#barTitle').textContent = 'Nouvelle partie';
    if (!S.draft) S.jeuPrefPour = S.draft = newDraft();   // brouillon neuf : le jeu préféré (Réglage) peut s'y appliquer
    const d = S.draft;
    while (d.players.length < 4) d.players.push({ name: '', index: '', tee: (d.players[0] || {}).tee || 'II' });
    syncCount(d); appliquerJeuPrefere(d);
    const games = gamesFor(d.count); if (!games.includes(d.format)) d.format = games[0];
    const teamsUsed = teamGame(d.format, d.count);
    // Le bas handicap selon le jeu : obligatoire (pas de choix), recommandé ou au choix
    const hcpR = hcpRegle(d.format); if (!d.sansJeu && hcpR === 'oblige') d.mode = 'bas';
    const od = d.offre ? offreDates().find(x => x.key === d.offre) : null;
    const fromOffre = od ? S.courses.find(x => x.name === od.course) : null;
    // Partie préparée depuis Organiser : en-tête « date » puis le terrain (on touche le terrain pour voir sa fiche)
    const dtOffre = d.offre ? +String(d.offre).split('|')[1] || 0 : 0;
    const jourOffre = ms => { const t = new Date(ms).toLocaleString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(' h 00', ' h').replace(/(\d+):(\d+)/, '$1 h $2'); return t.charAt(0).toUpperCase() + t.slice(1); };
    if (fromOffre) d.courseId = fromOffre.id;
    const c = S.courses.find(x => x.id === d.courseId) || S.courses[0];
    if (c && !c.tees.find(t => t.name === d.players[0].tee)) d.players.forEach(p => (p.tee = c.tees[0].name));
    // Tertres d'une partie préparée : ceux choisis par les joueurs en répondant Oui, ou ceux de l'organisateur
    const oPrep = d.offre ? (S.offres || []).find(x => x.id === String(d.offre).split('|')[0]) : null, teesC = c ? c.tees.map(t => t.name) : [];
    if (!d.offre) d.tertreMode = 'org'; else if (!d.tertreMode) d.tertreMode = oPrep && oPrep.tertreChoix === 'joueur' ? 'joueur' : 'org';
    const toutesLignes = () => d.groupes ? d.groupes.flatMap((g, k) => k === (d.gi || 0) ? d.players : g.players) : d.players;
    const tousJoueurs = () => toutesLignes().filter(p => String(p.name || '').trim());
    // Le tertre de tous (Je choisis pour eux) et celui de ceux qui n'ont pas choisi (Les joueurs choisissent)
    if (!teesC.includes(d.teeTous)) d.teeTous = oPrep && teesC.includes(oPrep.tertre) ? oPrep.tertre : teesC.includes(d.players[0].tee) ? d.players[0].tee : teesC[0];
    if (!teesC.includes(d.teeSans)) d.teeSans = d.teeTous;
    // Plus de carte Tertres (demande de Francois, 4 décembre 2026) : le tertre donné en répondant Oui, sinon le tertre par défaut du joueur (Profil ou Joueurs), sinon le premier du terrain
    if (teesC.length) toutesLignes().forEach(p => { const nm = String(p.name || '').trim(), man = nm && (d.teesManuels || {})[L.norm(nm)], t = nm && oPrep ? tertreDe(oPrep, nm) : '', fj = nm && (S.players || []).find(x => L.norm(x.name) === L.norm(nm)), td = fj && fj.tertreDefaut;
      if (man && teesC.includes(man)) p.tee = man; else if (t && teesC.includes(t)) p.tee = t; else if (td && teesC.includes(td)) p.tee = td; else p.tee = ''; });
    // L'index vient du profil du joueur
    tousJoueurs().forEach(p => { const fj = (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)), h = fj ? hcpJoueur(fj) : ''; if (h) p.index = h.replace('.', ','); });
    const duProfil = p => { const fj = String(p.name || '').trim() && (S.players || []).find(x => L.norm(x.name) === L.norm(p.name)); return !!(fj && hcpJoueur(fj)); };
    const teeOpts = sel => (c ? c.tees : []).map(t => `<option value="${esc(t.name)}" ${t.name === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
    // Une ligne par joueur : le nom seulement. L'index vient du profil (une case seulement pour un invité sans profil),
    // le tertre de la carte Tertres, le responsable d'un menu sous les joueurs (demande de Francois, 3 décembre 2026)
    const lignesJoueurs = () => d.players.map((p, i) => `
          <div class="prow">
            <label>Joueur ${i + 1}${i === 2 ? ' <small class="opt">(vide : partie à 2, en match play)</small>' : i === 3 ? ' <small class="opt">(vide : partie à 3, le 9 points)</small>' : ''}${playerPicker(d, i)}</label>
          </div>`).join('') + (filledIdx(d).length ? `<label class="np-resp">Responsable de la partie<select id="respSel">${filledIdx(d).map(i => `<option value="${i}" ${d.responsable === i ? 'selected' : ''}>${esc(d.players[i].name)}</option>`).join('')}</select></label>` : '');
    return `
      ${d.players.map((_, i) => `<datalist id="playerList${i}">${listOptions(d, i)}</datalist>`).join('')}
      ${d.voyage ? `<section class="card np-tete"><h2>${esc(d.voyage.nom)} · jour ${d.voyage.jour + 1}</h2><p class="np-terrain">${esc(new Date(d.voyage.date + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}</p></section>` : ''}
      ${dtOffre ? `<section class="card np-tete"><h2>${esc(jourOffre(dtOffre))}</h2>${fromOffre ? `<button class="np-terrain" type="button" data-fiche-terrain="${esc(fromOffre.id)}">${esc(fromOffre.name)} <span aria-hidden="true">›</span></button>` : od ? `<p class="np-terrain">${esc(od.course)}</p>` : ''}</section>` : ''}
      ${fromOffre || (dtOffre && od) ? '' : `<section class="card">
        <div class="step">Terrain</div>
        ${!S.courses.length ? `<p class="note">Aucun terrain pour l’instant : l’équipe du Fanion les ajoute.</p><button class="btn" data-addcourse type="button">Demander</button>` : `<select id="course">${S.courses.map(x => `<option value="${esc(x.id)}" ${x.id === d.courseId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <p class="note">Le terrain n’est pas dans la liste ? <button class="linkbtn" data-addcourse type="button">Demander</button> : l’équipe du Fanion l’ajoute.</p>`}
      </section>`}
      ${d.offre ? '' : `<section class="card">
        <div class="step">On joue</div>
        <div class="seg holes-seg">${[['18', '18 trous', '1 à 18'], ['front', '9 trous aller', '1 à 9'], ['back', '9 trous retour', '10 à 18']].map(([k, t, r]) => `<button type="button" data-holes="${k}" aria-pressed="${(d.holes || '18') === k}"><b>${t}</b><small>Trous ${r}</small></button>`).join('')}</div>
      </section>`}
      <section class="card">
        <div class="step">${d.groupes ? nomGroupe(d) + 's' : 'Joueurs'}</div>
        ${dtOffre && oPrep ? `<div class="seg src-seg"><button type="button" data-np-vue="oui" aria-pressed="${d.vueNon !== true}"><b>Présent</b><small>Ont dit Oui</small></button><button type="button" data-np-vue="non" aria-pressed="${d.vueNon === true}"><b>Non présent</b><small>Ont dit Non ou pas répondu</small></button></div>` : offreDates().length ? `<div class="seg src-seg"><button type="button" data-src="offre" aria-pressed="${useOffres(d)}"><b>Présent</b><small>À une date offerte</small></button><button type="button" data-src="libre" aria-pressed="${!useOffres(d)}"><b>Tous les joueurs actifs</b><small>Partie libre</small></button></div>` : ''}
        ${useOffres(d) ? `${dtOffre ? '' : `<label>Choisir parmi ceux qui ont répondu pour cette partie<select id="offPick"><option value="">— La date de la partie —</option>${offreDates().map(x => `<option value="${x.key}" ${d.offre === x.key ? 'selected' : ''}>${esc(x.label)} (${x.names.length} dispo)</option>`).join('')}</select></label>`}
        ${d.offre ? (() => { const nm = (offreDates().find(x => x.key === d.offre) || { names: [] }).names; return `${nm.length >= 3 && !d.groupes ? `<div class="row grp-acts"><span class="note">Former les groupes :</span><button class="btn small" data-sgroups="varier" type="button">Varier</button><button class="btn ghost small" data-sgroups="hasard" type="button">Tirer</button><span class="note">ou choisissez les joueurs ci-dessous (manuel).</span></div>` : ''}`; })() : ''}` : ''}
        ${(S.quatuors || []).length && !d.groupes ? `<label>Quatuor<select id="quatPick"><option value="">— Choisir un quatuor (facultatif) —</option>${S.quatuors.map(x => `<option value="${esc(x.id)}">${esc(x.name || x.players.join(', '))}</option>`).join('')}</select></label>` : ''}
        ${d.groupes && (d.offre || d.voyage) ? (() => { const oui = d.voyage ? joueursPlaces(d).map(p => p.name) : (offreDates().find(x => x.key === d.offre) || { names: [] }).names;
          // Non présents : les invités qui ont dit Non à cette date, ou qui n'ont pas répondu
          const reps = oPrep ? offreReps(oPrep) : [], ouiN = oui.map(L.norm), nonL = d.vueNon && oPrep ? (oPrep.invites || reps.map(r => r.name)).filter(n => !ouiN.includes(L.norm(n))).map(n => { const r = reps.find(x => L.norm(x.name || '') === L.norm(n)); return esc(n) + (r ? ' (non)' : ' (pas répondu)'); }) : null;
          return `<div class="np-oui"><p class="np-oui-noms">${nonL ? (nonL.length ? nonL.join(', ') : 'Tout le monde a dit Oui') : oui.length ? oui.map(esc).join(', ') : 'Personne pour l’instant'}</p><button class="btn small" type="button" data-np-fs>Foursome</button></div>`; })() : ''}
        ${d.groupes ? `<div class="np-fs-liste">${d.groupes.map((g, k) => {
          // Les foursomes formés se montrent seulement en liste : plus de menus Joueur 1 à 4 (demande de Francois, 4 décembre 2026).
          // Pour les changer : le bouton Foursomes (Manuel, Aléatoire ou Intelligent).
          const pl = k === (d.gi || 0) ? d.players : g.players, resp = k === (d.gi || 0) ? (d.responsable || 0) : (g.responsable || 0);
          return `<div class="np-fs"><h3>${nomGroupe(d)} ${k + 1}</h3><p class="np-fs-noms">${pl.filter(p => String(p.name || '').trim()).map(p => `${esc(p.name)}${String(p.index || '').trim() ? ' · ' + esc(String(p.index).replace('.', ',')) : ' · <span class="manque">index ?</span>'}${p.tee ? ' · ' + esc(p.tee) : ''}${resp === pl.indexOf(p) ? ' <i title="Responsable">★</i>' : ''}`).join('<br>') || 'Personne pour l’instant'}</p></div>`; }).join('')}</div>` : lignesJoueurs()}
      </section>
      ${tousJoueurs().length ? `<section class="card">
        <div class="step">Tertre et index</div>
        <p class="note">Le tertre et l’index viennent du compte de chaque joueur (ou de sa réponse). S’il manque quelque chose, remplissez-le avant de créer la carte.</p>
        <div class="np-ptees">${(d.groupes ? d.groupes.map((g, k) => [k, k === (d.gi || 0) ? d.players : g.players]) : [[-1, d.players]]).flatMap(([k, pl]) => pl.map((p, i) => [k, i, p])).filter(([, , p]) => String(p.name || '').trim()).map(([k, i, p]) => `<div class="np-ptee"><span>${esc(p.name)}</span>
          ${teesC.length ? `<select data-np-ptee="${k}|${i}" class="${teesC.includes(p.tee) ? '' : 'vide'}" aria-label="Tertre de ${esc(p.name)}">${teesC.includes(p.tee) ? '' : '<option value="" selected>Tertre ?</option>'}${teesC.map(t => `<option value="${esc(t)}" ${p.tee === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
          ${duProfil(p) ? `<span class="np-pidx">Index ${esc(String(p.index).replace('.', ','))}</span>` : `<input data-np-pidx="${k}|${i}" class="${String(p.index || '').trim() ? '' : 'vide'}" type="text" inputmode="decimal" placeholder="Index ?" value="${esc(p.index || '')}" aria-label="Index de ${esc(p.name)}">`}</div>`).join('')}</div>
      </section>` : ''}
      <section class="card">
        <div class="step">Jeu</div>
        <div class="seg np-jeu-choix"><button type="button" data-sansjeu="0" aria-pressed="${!d.sansJeu}"><b>Jeu</b><small>On joue pour des points</small></button><button type="button" data-sansjeu="1" aria-pressed="${!!d.sansJeu}"><b>Pas de jeu</b><small>Seulement les coups</small></button></div>${noteJeuPrefere(d)}
        ${d.sansJeu ? `<p class="note">Pas de jeu : on compte seulement les coups de chacun, au brut et au net.</p>` : `
        <div class="games">${games.map(x => `<button type="button" data-game="${x}" aria-pressed="${d.format === x}">${esc(fmtLabel(x))}<span class="info" role="button" data-info="jeu-${esc(x)}" aria-label="Explication et animation : ${esc(fmtLabel(x))}">i</span></button>`).join('')}</div>
        ${d.format === 'wolf' ? `<p class="note">Le loup tourne dans l’ordre des joueurs : joueur 1 au trou 1, joueur 2 au trou 2, etc.</p>` : ''}
        ${d.format === 'sixes' ? `<p class="note">Équipes : joueurs 1+2 contre 3+4 (trous 1 à 6), 1+3 contre 2+4 (7 à 12), 1+4 contre 2+3 (13 à 18) ; sur 9 trous, on change aux 3 trous.</p>` : ''}
        `}
      </section>
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Argent ${info(d.format === 'pelland' ? 'argent' : 'jeu-' + d.format)}</div>
        ${d.format !== 'pelland' ? `<div class="row" style="flex-wrap:nowrap"><label style="flex:1">${({ neuf: 'Par point', bestball: 'Par trou gagné', match: 'Pour la partie', nassau: 'Par pari', vegas: 'Par point', wolf: 'Par point', sixes: 'Par tranche gagnée', skins: 'Par skin' })[d.format] || 'Par point'}<span class="money-in"><input id="ppt" type="text" inputmode="decimal" placeholder="1" value="${esc(fmtIn(d.perPoint))}"><i>$</i></span></label><span style="flex:1"></span></div>
        <p class="note">${esc(ruleText(fakeG(d.format)))} ${esc(gainRule({ ...fakeG(d.format), perPoint: d.perPoint }))}.</p>` : `<div class="row" style="flex-wrap:nowrap">
          <label style="flex:1">La game commence à<span class="money-in"><input id="stake" type="text" inputmode="decimal" placeholder="0" value="${esc(fmtIn(d.stake))}"><i>$</i></span></label>
          <label style="flex:1">À chaque revirement<span class="money-in"><input id="lcv" type="text" inputmode="decimal" placeholder="0" value="${esc(fmtIn(d.leadChangeValue))}"><i>$</i></span></label>
        </div>
        <div class="row" style="flex-wrap:nowrap">
          <label style="flex:1">Par point net<span class="money-in"><input id="ppt" type="text" inputmode="decimal" placeholder="1" value="${esc(fmtIn(d.perPoint))}"><i>$</i></span></label>
          <label style="flex:1">Chaque normale 3<span class="money-in"><input id="p3v" type="text" inputmode="decimal" placeholder="5" value="${esc(fmtIn(d.par3Value))}"><i>$</i></span></label>
        </div>`}
      </section>`}
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Extra, en plus du jeu</div>
        <p class="note step-for">Facultatif : ils se jouent par-dessus le jeu choisi.</p>
        <div class="extras-choix">${[['snake', 'Snake', 'Celui qui fait 3 roulés prend le serpent ; à la fin, il paie chaque joueur.'], ['junk', 'Junk', 'Oiselet, sandy, greenie, chippy, poley, barkie : chacun reçoit le montant de chaque joueur.'], ['bbb', 'Bingo Bango Bongo', 'Trois points par trou : premier sur le vert, plus près du drapeau, premier dans le trou. Chaque point d’écart vaut le montant.']].map(([k, nom, txt]) => `<label class="extra-ligne"><input type="checkbox" data-extra-on="${k}" ${d['x' + k] ? 'checked' : ''}><span><b>${nom}</b><small>${txt}</small></span><span class="money-in"><input type="text" inputmode="decimal" data-extra-val="${k}" placeholder="1" value="${esc(fmtIn(d['x' + k + 'V'] || ''))}"><i>$</i></span></label>`).join('')}</div>
      </section>`}
      ${!teamsUsed || d.sansJeu ? '' : `<section class="card">
        <div class="step">Équipe ${info('equipes')}</div>
        <p class="note step-for">${esc(pourJeu(d.format))} : deux équipes de deux, pour toute la partie.</p>
        <div class="seg">
          <button type="button" data-tmode="auto" aria-pressed="${d.teamMode === 'auto'}"><b>Meilleur + Pire</b><small>Les deux du milieu ensemble</small></button>
          <button type="button" data-tmode="manual" aria-pressed="${d.teamMode === 'manual'}"><b>Je choisis</b><small>Qui joue avec qui</small></button>
        </div>
        ${d.teamMode === 'manual' ? `<label>Partenaire de ${esc(d.players[0].name || 'joueur 1')}<select id="partner">${[1, 2, 3].map(i => `<option value="${i}" ${d.teams && d.teams[0].includes(i) ? 'selected' : ''}>${esc(d.players[i].name || 'Joueur ' + (i + 1))}</option>`).join('')}</select></label>` : ''}
      </section>`}
      ${d.sansJeu ? '' : `<section class="card">
        <div class="step">Handicap ${info('handicap')}</div>
        <p class="note step-for">${esc(hcpAdvice(d))}</p>
        ${hcpR === 'oblige' ? `<p class="note"><b>Bas handicap obligatoire pour ce jeu :</b> le plus bas joue à 0, les autres reçoivent la différence.</p>` : `<div class="seg">
          <button type="button" data-mode="bas" aria-pressed="${d.mode === 'bas'}"><b>Bas handicap${hcpR === 'recommande' ? ' <span class="reco">Recommandé</span>' : ''}</b><small>Le plus bas joue à 0, les autres reçoivent la différence</small></button>
          <button type="button" data-mode="full" aria-pressed="${d.mode === 'full'}"><b>Full handicap</b><small>Chacun reçoit son handicap de parcours</small></button>
        </div>`}
      </section>`}
      <section class="card">
        <div class="step">${teamsUsed && !d.sansJeu ? 'Handicap et équipe' : 'Handicap'}</div>
        <div id="pv" class="preview">${previewHtml(d)}</div>
        <p class="note" id="missingNote">${manqueTout(d).length ? 'Il manque ' + esc(manqueTout(d).join(', ')) + '.' : ''}</p>
        <button class="btn" id="create" type="button" ${manqueTout(d).length ? 'disabled' : ''}>${d.cartes ? (lotsFoursomes(d).length > 1 ? 'Enregistrer' : 'Enregistrer') : d.groupes && lotsFoursomes(d).length > 1 ? 'Créer' : 'Créer'}</button>
        ${d.offre && canOrganize() ? `<div class="row np-suite"><button class="btn ghost small" type="button" data-np-pause>Pause</button><button class="btn ghost small danger-txt" type="button" data-np-effacer>${S.confirmEffPrep ? 'Confirmer' : 'Effacer'}</button></div>
        <p class="note">Sur pause : tu reprends plus tard avec « Reprendre » dans Organiser. Effacer : on oublie cette préparation (l’invitation et les réponses restent).</p>` : ''}
      </section>`;
  }
  // Noms de la bibliothèque pas encore choisis dans les autres cases
  // Menu déroulant des joueurs de la bibliothèque (sans ceux déjà choisis) + « Autre… » pour taper un nom
  // Nouvelle partie : à partir des réponses aux dates offertes, ou partie libre avec tous les joueurs
  const useOffres = d => offreDates().length > 0 && d.src !== 'libre';
  function playerPicker(d, i) {
    const p = d.players[i];
    const inLib = S.players.some(x => L.norm(x.name) === L.norm(p.name || ''));
    const needDate = useOffres(d), custom = !S.players.length;
    const taken = d.players.map((q, j) => j !== i ? L.norm(q.name || '') : '').filter(Boolean).concat(autresFoursomes(d));
    const dispo = d.offre ? ((offreDates().find(x => x.key === d.offre) || {}).names || []).map(L.norm) : null;
    if (needDate && !d.offre) return `<select id="ps${i}" disabled><option>— Choisissez d’abord la date —</option></select>`;
    const opts = S.players.filter(x => !taken.includes(L.norm(x.name)) && (!dispo || dispo.includes(L.norm(x.name))));
    void inLib;
    const sel = S.players.length ? `<select id="ps${i}"><option value="">— Choisir —</option>${opts.map(x => `<option value="${esc(x.name)}" ${!custom && L.norm(x.name) === L.norm(p.name || '') ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : '';
    const inp = custom ? `<input id="pn${i}" type="text" value="${esc(p.name)}" placeholder="Prénom et nom" autocapitalize="words" ${S.players.length ? 'style="margin-top:6px"' : ''}>` : '';
    return sel + inp;
  }
  const autresFoursomes = d => d.groupes ? d.groupes.filter((g, k) => k !== (d.gi || 0)).flatMap(g => g.players.map(p => L.norm(p.name || ''))).filter(Boolean) : [];
  function listOptions(d, i) {
    const taken = d.players.map((p, j) => j !== i ? L.norm(p.name || '') : '').filter(Boolean).concat(autresFoursomes(d));
    return S.players.filter(p => !taken.includes(L.norm(p.name))).map(p => `<option value="${esc(p.name)}"></option>`).join('');
  }
  function money(v) { const x = parseFloat(String(v || '').replace(',', '.').replace(/[^0-9.]/g, '')); return isNaN(x) ? 0 : x; }
  function fmtIn(v) { if (String(v || '').trim() === '') return ''; return money(v).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // 15 $ ; les cents seulement s'il y en a (2,50 $)
  const fmt$ = x => { const n = Number(x || 0); const d = Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2; return n.toLocaleString('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' $'; };
  // « 11 coups : 1 2 3 4 5 7 8 9 10 12 14 » (un chiffre en double = 2 coups sur ce trou)
  function strokeHoles(g, p) {
    if (!p.strokes) return 'Aucun coup';
    const list = [];
    for (let h = 1; h <= 18; h++) { const k = L.strokesOnHole(p.strokes, g.course.holes[h - 1].si); if (k > 0) list.push(k > 1 ? `${h}×${k}` : String(h)); else if (k < 0) list.push(`${h}(−)`); }
    return `<b>${Math.abs(p.strokes)} ${BALL}${p.strokes < 0 ? ' à redonner' : ''}</b> : ${list.join('\u00a0- ')}`;
  }
  function draftTeams(d, ps) { return d.teamMode === 'manual' && d.teams ? L.orderTeams(ps, d.teams) : L.makeTeams(ps); }
  function teamQuestion(d, ps) {
    const t = L.makeTeams(ps), n = i => ps[i].name;
    return `Pour les équipes, le meilleur avec le moins bon, donc ${n(t[0][0])} et ${n(t[0][1])} chez les Rouges, ${n(t[1][0])} et ${n(t[1][1])} chez les Bleus ? Dites oui, ou dites qui joue avec qui.`;
  }
  function previewHtml(d) {
    const pv = draftPreview(d);
    if (!pv || !pv.ready) return `<p class="note">Entrez au moins deux prénoms et leur index pour voir les coups${d.count === 4 ? ' et les équipes' : ''}.</p>`;
    return `<table><thead><tr><th>Joueur</th><th>Tertre</th><th style="text-align:right">Index</th><th style="text-align:right">Hcp</th><th style="text-align:right">Coups</th></tr></thead><tbody>
      ${pv.ps.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.tee)}</td><td class="n">${String(p.index).replace('.', ',')}</td><td class="n">${p.courseHandicap}</td><td class="n"><b>${p.strokes}</b></td></tr>`).join('')}
      </tbody></table>${!teamGame(d.format, d.count) ? '' : d.teamMode ? teamsHtml(pv.ps, draftTeams(d, pv.ps)) : '<p class="note">Choisissez la formation des équipes plus haut, à l\'étape Équipes.</p>'}<p class="note">${d.mode === 'full' ? '<b>Coups</b> : chaque joueur reçoit son handicap de parcours (Hcp).' : '<b>Coups</b> = Hcp du joueur − Hcp le plus bas du groupe. Le meilleur joue à 0.'}${coupsCalc(pv.ps, d.mode)} Les coups se placent d’abord sur les trous les plus difficiles : 7 coups, 1 par trou, pour des trous de difficulté 1 à 7. Au-delà de 18 coups, on recommence : un 2<sup>e</sup> coup sur les trous les plus difficiles.</p>`;
  }

  // « Claude : 12 − 7 = 5 coups (trous de difficulté 1 à 5) »
  function coupsCalc(ps, mode) {
    const lo = Math.min(...ps.map(p => p.courseHandicap));
    return '<span class="coups-calc">' + ps.map(p => `<span><b>${esc(p.name)}</b> : ${mode === 'full' ? `Hcp ${p.courseHandicap}` : `${p.courseHandicap} − ${lo}`} = <b>${p.strokes} coup${Math.abs(p.strokes) > 1 ? 's' : ''}</b></span>`).join('') + '</span>';
  }
  const teamOf = (g, i) => L.getTeams(g).findIndex(x => x.includes(i));
  // Résumé : Bleus à gauche, Rouges à droite ; nom, index, score ; points et argent de l'équipe.
  function summaryHtml(g, tots, p3) {
    const T = L.getTeams(g), pts = L.teamPoints(g).tot, money = p3.money;
    const fmt = n => n === 0 ? 'E' : (n > 0 ? '+' + n : '−' + (-n));
    const cell = pi => { const p = g.players[pi], t = tots[pi]; return `<div class="sm-p"><div class="sm-n">${esc(p.name)}${g.responsable === pi ? ' ★' : ''}</div><div class="sm-i">Index ${String(p.index).replace('.', ',')}</div><div class="sm-s">${t.played ? t.gross : '–'}</div><div class="sm-i">${t.played ? `net ${t.net} (${fmt(t.netToPar)})` : '&nbsp;'}</div></div>`; };
    return `<section class="summary">${[1, 0].map(k => `<div class="sm-team t${k}">
        <div class="sm-players">${T[k].map(cell).join('')}</div>
        <div class="sm-foot"><div><b>${pts[k]}</b> point${pts[k] > 1 ? 's' : ''}</div><div><b>${money[k]} $</b></div></div>
      </div>`).join('')}</section>`;
  }
  function teamsHtml(players, teams, pts, money) {
    const lead = pts && pts[0] !== pts[1] ? (pts[0] > pts[1] ? 0 : 1) : -1;
    return `<div class="teams">${teams.map((t, k) => `<div class="team t${k} ${lead === k ? 'lead' : ''}"><span class="step tn">${L.TEAMS[k]}</span><b>${t.map(i => esc(players[i].name)).join(' et ')}</b>${pts ? `<span class="tp num">${pts[k]} <small>pts</small>${money ? ` <small class="money">· ${money[k]} $</small>` : ''}</span>` : ''}<span class="note">index ${t.map(i => String(players[i].index).replace('.', ',')).join(' et ')}</span></div>`).join('')}</div>`;
  }

  // Créer une partie : d'abord le type, partie normale ou compétition
  function typePartieSheet() {
    openSheet(`<h3>Quel type de partie ?</h3>
      <div class="type-partie">
        <button class="type-choix" data-tp="normale" type="button"><span aria-hidden="true">⛳</span><span><b>Partie normale</b><small>Une partie entre amis : terrain, joueurs, jeu (Nassau, skins, Vegas, match…) et montants.</small></span></button>
        <button class="type-choix" data-tp="comp" type="button"><span aria-hidden="true">🏆</span><span><b>Compétition</b><small>Un tournoi avec classement : match play, Texas scramble, Stableford… avec équipes et handicaps.</small></span></button>
      </div>
      <button class="btn ghost" data-close type="button">Annuler</button>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { closeSheet(); if (b.dataset.tp === 'normale') go('setup'); else go('comps', { compLive: false }); });
    });
  }
