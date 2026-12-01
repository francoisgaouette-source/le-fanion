  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-welcome]'); if (t) { e.preventDefault(); showWelcome(); } });
  // Accueil « Mes parties » (demande de Francois, 1er décembre 2026) : on arrive sur ses parties, pas sur la liste
  // de toutes les fonctions (elles sont dans le menu). En cours, à préparer, dernières jouées ; un gros bouton.
  function vHome() {
    if (!Store.needLogin) {
      // Les parties et les dates offertes, rafraîchies en arrière-plan (au plus aux 20 secondes)
      if (!S.accueilCharge && (S.historyList == null || Date.now() - (S.accueilT || 0) > 20000)) {
        S.accueilCharge = true;
        Promise.all([Store.listGames(), Store.listOffres(), Store.listComps().catch(() => S.compList || []), Store.listJeux().catch(() => S.jeux || [])]).then(([l, o, cp, jx]) => { S.historyList = l; S.offres = o; S.compList = cp; S.jeux = jx; S.accueilT = Date.now(); S.accueilCharge = false; if (S.view === 'home') render(); })
          .catch(() => { S.accueilCharge = false; S.accueilT = Date.now(); if (S.historyList == null) S.historyList = []; if (S.offres == null) S.offres = []; if (S.view === 'home') render(); });
      }
    }
    const parties = S.historyList || [], enCours = parties.filter(g => g.status !== 'terminée'), jouees = parties.filter(g => g.status === 'terminée').slice(0, 3);
    const offres = (S.offres || []).filter(o => Date.now() <= o.deadline || (o.dates || []).some(d => new Date(d).getTime() > Date.now()));
    const jour = t => new Date(t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const trous = g => Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
    const partie = g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))}</span><b>${esc(court(g.course.name))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}${g.status !== 'terminée' ? ` · ${trous(g)} trou${trous(g) > 1 ? 's' : ''} joué${trous(g) > 1 ? 's' : ''}` : ''}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    const offre = o => { const reps = offreReps(o).length, past = Date.now() > o.deadline;
      return `<button class="mp-partie" type="button" data-go="quatuors"><span class="mp-quand">${past ? 'Réponses fermées' : 'Réponses avant le ' + esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }))}</span><b>${esc(court(o.course))}</b><small>${(o.dates || []).length} date${(o.dates || []).length > 1 ? 's' : ''} offerte${(o.dates || []).length > 1 ? 's' : ''} · ${reps} réponse${reps > 1 ? 's' : ''}</small><span class="mp-aller" aria-hidden="true">›</span></button>`; };
    // Dates offertes où je n'ai pas encore répondu (avant la date butoir)
    const moi = L.norm(ls.get('pelland.me', '') || '');
    const aRepondre = moi ? (S.offres || []).filter(o => Date.now() <= o.deadline && !offreReps(o).some(r => L.norm(r.name || '') === moi)) : [];
    const repondre = o => `<button class="mp-partie mp-urgent" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">Réponds avant le ${esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }))}</span><b>${esc(court(o.course))}</b><small>${(o.dates || []).length} date${(o.dates || []).length > 1 ? 's' : ''} offerte${(o.dates || []).length > 1 ? 's' : ''} : dis lesquelles te conviennent</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Compétitions en cours : aujourd'hui, à venir, ou d'hier (pour finir d'entrer les scores)
    const hier = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const finComp = c => [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    const comps = (S.compList || []).filter(c => finComp(c) >= hier).sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(0, 5);
    const comp = c => `<button class="mp-partie" type="button" data-accueil-comp="${esc(c.id)}"><span class="mp-quand">${esc(c.date ? jour(new Date(c.date + 'T12:00').getTime()) : '')}</span><b>${esc(c.name)}</b><small>${esc(court((c.course || {}).name))} · ${(c.date || '') <= new Date().toISOString().slice(0, 10) ? 'classement en direct' : 'à venir'}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Quoi de neuf (30 derniers jours) : joueurs, terrains, jeux, compétitions. Date d'ajout ; sinon la meilleure trace :
    // l'identifiant d'un jeu (créé avec l'heure), l'approbation d'un terrain, la dernière mise à jour d'un joueur.
    const depuis = Date.now() - 30 * 864e5;
    const dateJeu = j => j.createdAt || (/^j[0-9a-z]{6,}$/.test(j.id || '') ? parseInt(j.id.slice(1), 36) : 0);
    const neuf = [
      ...(S.players || []).filter(x => x.membre !== false).map(x => ({ t: x.createdAt || x.updatedAt || 0, quoi: 'Nouveau joueur', nom: x.name, go: 'players', ic: 'joueurs' })),
      ...(S.courses || []).filter(c => !c.catalog).map(c => ({ t: c.createdAt || c.approuveLe || 0, quoi: 'Nouveau terrain', nom: c.name, go: 'courses', ic: 'parcours' })),
      ...(S.jeux || []).map(j => ({ t: dateJeu(j), quoi: 'Nouveau jeu', nom: j.name, go: 'jeux', ic: 'parties' })),
      ...(S.compList || []).map(c => ({ t: c.createdAt || 0, quoi: 'Nouvelle compétition', nom: c.name, comp: c.id, ic: 'trophee' })),
    ].filter(x => x.t > depuis && x.t <= Date.now() + 864e5 && x.nom).sort((a, b) => b.t - a.t).slice(0, 8);
    const ilya = t => { const j = Math.floor((Date.now() - t) / 864e5); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
    const nouveaute = x => `<button class="mp-neuf" type="button" ${x.comp ? `data-accueil-comp="${esc(x.comp)}"` : `data-go="${x.go}"`}><span class="mp-neuf-ic" aria-hidden="true">${icone(x.ic)}</span><span><small>${esc(x.quoi)} · ${esc(ilya(x.t))}</small><b>${esc(x.nom)}</b></span></button>`;
    const autres = (S.myPlayers || []).filter(x => !x.archived && !x.deleted && (x.gid || x.groupId) !== Store.gid).length;
    const charge = S.historyList == null;
    // En-tête : au téléphone, le nom de l'app (la promesse est dessous). À l'ordinateur, le menu de gauche montre déjà le nom :
    // Samuel dit plutôt bonjour et donne la prochaine chose utile, tirée des vraies données (règle de marque, 1er décembre 2026).
    const prenom = firstName(Store.nom || ''), quat = (S.quatuors || []).length;
    const prochaine = offres.flatMap(o => (o.dates || []).filter(d => new Date(d).getTime() > Date.now()).map(d => ({ d: new Date(d).getTime(), o }))).sort((a, b) => a.d - b.d)[0];
    const suite = Store.needLogin || charge ? ''
      : enCours.length ? `Ta partie est en cours : ${court(enCours[0].course.name)}.`
      : prochaine ? `Prochaine date offerte : ${jour(prochaine.d)}, ${court(prochaine.o.course)}.`
      : quat ? `${quat} quatuor${quat > 1 ? 's' : ''} prêt${quat > 1 ? 's' : ''} à jouer.`
      : 'Aucune partie de prévue. On en monte une?';
    $('#barTitle').innerHTML = `<span class="titre-app">${esc(APP)}</span><span class="titre-salut">${esc([prenom ? `Salut ${prenom}.` : 'Salut!', suite].filter(Boolean).join(' '))}</span>`;
    return `
      ${!Store.needLogin && Store.mode === 'cloud' && S.players && S.players.length && !meId() ? `<div class="warn">Vous êtes dans la banque de joueurs de ce groupe, mais pas encore membre : l’organisateur vous ajoutera au groupe quand il y aura une place.</div>` : ''}
      ${P.admin && P.todo.length ? `<button class="warn approve-band" data-go="courses" type="button">🏌️ ${P.todo.length} terrain${P.todo.length > 1 ? 's' : ''} à approuver pour la banque · Voir</button>` : ''}
      ${curGroup().archived ? `<div class="warn archived-band">Ce groupe est archivé.${meId() && meId() === ownerId() ? ' <button class="linkbtn" data-go="compte" type="button">Le rétablir dans Mon compte</button>' : ' Son propriétaire peut le rétablir.'}</div>` : ''}
      <section class="mp-bloc"><h2>Quoi de neuf</h2>${neuf.length ? `<div class="mp-neufs">${neuf.map(nouveaute).join('')}</div>` : '<p class="note mp-vide">Rien de nouveau dans le groupe ces 30 derniers jours.</p>'}</section>
      ${aRepondre.length ? `<section class="mp-bloc"><h2>À répondre</h2><div class="mp-liste">${aRepondre.map(repondre).join('')}</div></section>` : ''}
      ${enCours.length ? `<section class="mp-bloc"><h2>En cours</h2><div class="mp-liste">${enCours.map(partie).join('')}</div></section>` : ''}
      <section class="mp-bloc"><h2>Les parties qui se préparent</h2>
        ${offres.length || (S.quatuors || []).length ? `<div class="mp-liste">${offres.map(offre).join('')}${(S.quatuors || []).length ? `<button class="mp-partie" type="button" data-go="quatuors"><span class="mp-quand">Quatuors prêts</span><b>${(S.quatuors || []).length} quatuor${(S.quatuors || []).length > 1 ? 's' : ''} à jouer</b><small>Touchez « Jouer » pour créer la partie</small><span class="mp-aller" aria-hidden="true">›</span></button>` : ''}</div>`
          : `<p class="note mp-vide">Rien à préparer.${canOrganize() ? ' <button class="linkbtn" data-go="quatuors" type="button">Offrir des dates aux joueurs</button>' : ''}</p>`}</section>
      ${comps.length ? `<section class="mp-bloc"><h2>Les compétitions</h2><div class="mp-liste">${comps.map(comp).join('')}</div></section>` : ''}
      ${jouees.length ? `<section class="mp-bloc"><h2>Dernières parties</h2><div class="mp-liste">${jouees.map(partie).join('')}</div>
        <button class="linkbtn" data-go="history" type="button">Voir tous les résultats</button></section>` : ''}
      ${retourCarte()}
      <nav class="mp-liens" aria-label="Raccourcis"><button class="linkbtn" data-go="quatuors" type="button">Organiser</button><button class="linkbtn" data-go="history" type="button">Résultats</button><button class="linkbtn" data-go="regles" type="button">Règles</button></nav>
      <button class="mp-samuel" type="button" data-caddie><img src="samuel.webp" alt="" width="44" height="44"><span><b>Une question ?</b> ${esc(MARQUE.personnage)} t’aide : l’app, les jeux, les règles.</span><span class="mp-aller" aria-hidden="true">›</span></button>
      ${Store.mode === 'local' && Store.error ? `<div class="warn"><b>Pourquoi le mode local :</b> ${esc(Store.error)}</div>` : ''}`;
  }
  document.addEventListener('click', e => { if (!e.target.closest) return; const o = e.target.closest('[data-accueil-offre]'); if (o) { go('offre', { offreId: o.dataset.accueilOffre }); return; } const c = e.target.closest('[data-accueil-comp]'); if (c) openComp(c.dataset.accueilComp); });
