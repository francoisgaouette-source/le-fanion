  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-welcome]'); if (t) { e.preventDefault(); showWelcome(); } });
  // Accueil (demande de Francois, 3 décembre 2026) : mes prochaines parties et qui joue, les parties qui attendent ma réponse,
  // les faits saillants, les nouveautés (dont les animations). Le reste est dans le menu (Organiser, Résultats).
  // Avant : accueil « Mes parties » (demande de Francois, 1er décembre 2026) : on arrive sur ses parties, pas sur la liste
  // de toutes les fonctions (elles sont dans le menu). En cours, à préparer, dernières jouées ; un gros bouton.
  function vHome() {
    if (!Store.needLogin) {
      // Les parties et les dates offertes, rafraîchies en arrière-plan (au plus aux 20 secondes)
      if (!S.accueilCharge && (S.historyList == null || Date.now() - (S.accueilT || 0) > 20000)) {
        S.accueilCharge = true;
        Promise.all([Store.listGames(), Store.listOffres(), Store.listComps().catch(() => S.compList || []), Store.listJeux().catch(() => S.jeux || [])]).then(([l, o, cp, jx]) => { S.historyList = l; S.offres = o; S.compList = cp; S.jeux = jx; S.accueilT = Date.now(); S.accueilCharge = false; if (S.view === 'home') render();
          chargerListes(l).then(li => { S.listesAccueil = li; if (S.view === 'home') render(); }).catch(() => { }); })
          .catch(() => { S.accueilCharge = false; S.accueilT = Date.now(); if (S.historyList == null) S.historyList = []; if (S.offres == null) S.offres = []; if (S.view === 'home') render(); });
      }
    }
    const parties = S.historyList || [], enCours = parties.filter(g => g.status !== 'terminée'), jouees = parties.filter(g => g.status === 'terminée').slice(0, 3);
    const offres = (S.offres || []).filter(o => Date.now() <= o.deadline || (o.dates || []).some(d => new Date(d).getTime() > Date.now()));
    const jour = t => new Date(t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const trous = g => Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
    const partie = g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))}</span><b>${esc(court(g.course.name))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}${g.status !== 'terminée' ? ` · ${trous(g)} trou${trous(g) > 1 ? 's' : ''} joué${trous(g) > 1 ? 's' : ''}` : ''}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Dates offertes où je n'ai pas encore répondu (avant la date butoir)
    const moi = L.norm(ls.get('pelland.me', '') || '');
    // Toutes mes invitations, de tous mes organisateurs (mon nom peut être écrit autrement chez chacun)
    // Ma réponse dans une invitation
    const maRep = o => offreReps(o).find(r => L.norm(r.name || '') === L.norm(monNomDans(o.groupId))) || {};
    // Invitations sans réponse : les dates à venir où je n'ai dit ni Oui ni Non (avant la date butoir ou pendant la relance)
    const aRepondre = moi ? (S.offres || []).map(o => ({ o, dts: (o.dates || []).filter(dt => dt > Date.now() && !(maRep(o).dates || []).includes(dt) && !(maRep(o).non || []).includes(dt)) }))
      .filter(x => x.dts.length && etatOffre(x.o).phase !== 'ferme') : [];
    const repondre = ({ o, dts }) => `<button class="mp-partie mp-urgent" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">Réponds avant le ${esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }))}</span><b>${esc((o.comp ? 'Compétition · ' : '') + court(o.course))}</b><small>${esc(dts.map(fmtDate).join(' · '))} : réponds Oui ou Non</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Mes prochaines parties : les dates à venir où j'ai dit Oui (avec mon foursome et mon tertre quand on les connaît)
    const aJouer = moi ? (S.offres || []).flatMap(o => (maRep(o).dates || []).filter(dt => dt > Date.now() - 6 * 3600e3).map(dt => ({ o, dt }))).sort((a, b) => a.dt - b.dt) : [];
    const aJouerHtml = ({ o, dt }) => { const me = L.norm(monNomDans(o.groupId)), prep = ((o.cartes || {})[dt] || {}).prep, deCartes = prep && prep.groupes ? prep.groupes.map(g => ({ joueurs: g.players.map(p => p.name).filter(Boolean) })) : [],
        fs = ((o.foursomes || {})[dt] || deCartes).find(g => g.joueurs.some(n => L.norm(n) === me)), t = tertreDe(o, monNomDans(o.groupId)),
        oui = offreReps(o).filter(r => (r.dates || []).includes(dt) && L.norm(r.name || '') !== me).map(r => String(r.name || '').split(' ')[0]);
      return `<button class="mp-partie" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">${esc(fmtDate(dt, o))}</span><b>${esc((o.comp ? 'Compétition · ' : '') + court(o.course))}</b><small>${esc([fs ? 'Avec ' + (fs.joueurs.filter(n => L.norm(n) !== me).map(n => n.split(' ')[0]).join(', ') || 'personne encore') : (oui.length ? 'Ont dit Oui : ' + oui.join(', ') : 'Personne d’autre pour l’instant'), t ? 'tertre ' + t : ''].filter(Boolean).join(' · '))}</small><span class="mp-aller" aria-hidden="true">›</span></button>`; };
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
      // Les nouveautés de l'app elle-même, dont les animations (demande de Francois, 3 décembre 2026)
      ...[['2026-12-01', 'Nouvelles animations', 'Chaque jeu expliqué en animation', 'jeux', 'parties'],
        ['2026-12-01', 'Nouvelles animations', 'Les formats de compétition en animation', 'comps', 'trophee'],
        ['2026-12-02', 'Nouveau', 'Étiquette : la bienséance au golf', 'etiquette', 'etiquette'],
        ['2026-12-02', 'Nouveau', 'Académie : des leçons courtes, avec un exercice', 'academie', 'academie'],
        ['2026-12-02', 'Nouveaux jeux', 'Snake, Junk et Bingo Bango Bongo (avec animation)', 'jeux', 'parties'],
        ['2026-12-03', 'Nouveau', 'Profil : ton index, ton tertre et l’argent des parties', 'profil', 'joueurs'],
        ['2026-12-04', 'Nouvelles animations', 'Académie : le roulé de 40 pieds et le grain du vert', 'academie', 'academie']]
        .map(([d, quoi, nom, go, ic]) => ({ t: new Date(d + 'T08:00').getTime(), quoi, nom, go, ic })),
    ].filter(x => x.t > depuis && x.t <= Date.now() + 864e5 && x.nom).sort((a, b) => b.t - a.t).slice(0, 10);
    const ilya = t => { const j = Math.floor((Date.now() - t) / 864e5); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
    const nouveaute = x => `<button class="mp-neuf" type="button" ${x.comp ? `data-accueil-comp="${esc(x.comp)}"` : `data-go="${x.go}"`}><span class="mp-neuf-ic" aria-hidden="true">${icone(x.ic)}</span><span><small>${esc(x.quoi)}</small><b>${esc(x.nom)}</b><i class="mp-neuf-quand">${esc(ilya(x.t))}</i></span></button>`;   // le type sur une ligne, le titre, puis quand : les titres sont alignés (demande de Francois)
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
      ${Store.needLogin || !canOrganize() ? '' : '<div class="accueil-sans-menu"><button class="btn small" type="button" data-go="quatuors">Organiser</button><button class="btn ghost small" type="button" data-go="listes">Listes</button></div>'}
      ${!Store.needLogin && Store.mode === 'cloud' && S.players && S.players.length && !meId() ? `<div class="warn">Vous êtes dans la réserve de l’organisateur : il vous ajoutera à ses joueurs quand il y aura une place.</div>` : ''}
      ${P.admin && P.todo.length ? `<button class="warn approve-band" data-go="courses" type="button">🏌️ ${P.todo.length} terrain${P.todo.length > 1 ? 's' : ''} à approuver pour la banque · Voir</button>` : ''}
      ${curGroup().archived ? `<div class="warn archived-band">Ces parties sont mises de côté.${meId() && meId() === ownerId() ? ' <button class="linkbtn" data-go="compte" type="button">Les rétablir dans Mon compte</button>' : ''}</div>` : ''}
      ${enCours.length || aJouer.length || comps.length ? `<section class="mp-bloc"><h2>Mes prochaines parties</h2><div class="mp-liste">${enCours.map(partie).join('')}${aJouer.map(aJouerHtml).join('')}${comps.map(comp).join('')}</div></section>`
        : `<section class="mp-bloc"><h2>Mes prochaines parties</h2><p class="note mp-vide">Aucune partie de prévue.${canOrganize() ? ' <button class="linkbtn" data-go="quatuors" type="button">Offrir des dates aux joueurs</button>' : ''}</p></section>`}
      ${listesAccueil()}
      ${aRepondre.length ? `<section class="mp-bloc"><h2>Les parties qui attendent ta réponse</h2><div class="mp-liste">${aRepondre.map(repondre).join('')}</div></section>` : ''}
      ${(() => { const fs = jouees.map(g => ({ g, l: faitsSaillants(g) })).filter(x => x.l.length); return fs.length ? `<section class="mp-bloc"><h2>Faits saillants</h2><div class="mp-faits">${fs.map(({ g, l }) => `<button class="mp-fait" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))} · ${esc(court(g.course.name))}</span><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></button>`).join('')}</div></section>` : ''; })()}
      <section class="mp-bloc"><h2>Nouveautés</h2>${neuf.length ? `<div class="mp-neufs">${neuf.map(nouveaute).join('')}</div>` : '<p class="note mp-vide">Rien de nouveau ces 30 derniers jours.</p>'}</section>
      ${retourCarte()}
      ${carteProfilAccueil()}
      ${Store.mode === 'local' && Store.error ? `<div class="warn"><b>Pourquoi le mode local :</b> ${esc(Store.error)}</div>` : ''}`;
  }
  // « Mon profil » en bas de l'Accueil (demande de Francois, 4 décembre 2026) : l'essentiel d'un coup d'œil, et ce qui manque.
  // Remplace le bouton « Profil » du haut. Chargé à part (seulement les fiches du joueur), à chaque retour à l'Accueil.
  function carteProfilAccueil() {
    if (Store.needLogin) return '';
    if (S.profilAccueil === undefined || S.profilAccueil === null) {
      if (!S.profilAccueilCharge) { S.profilAccueilCharge = true;
        (async () => { let recs = [];
          try { if (Store.mode === 'cloud') recs = await Store.myPlayers(); else { const me = L.norm(ls.get('pelland.me', '') || ''); recs = me ? (await Store.listPlayers(true, true)).filter(p => L.norm(p.name) === me) : []; } } catch (e) { }
          S.profilAccueil = recs; S.profilAccueilCharge = false; if (S.view === 'home') render(); })(); }
      return '';
    }
    const recs = S.profilAccueil; if (!recs.length) return '';
    const nom = recs[0].name || '', photo = premier(recs, 'photo'), idx = String(premier(recs, 'index')).replace('.', ','), tertre = premier(recs, 'tertreDefaut'), carte = premier(recs, 'carteMembre');
    const infos = [idx ? `Index ${idx}` : '', tertre ? `Tertre ${tertre}` : '', carte ? 'Carte de membre ✓' : ''].filter(Boolean);
    const manque = !idx ? 'Ajoute ton index' : !tertre ? 'Choisis ton tertre' : !carte ? 'Ajoute ta carte de membre' : '';
    return `<section class="mp-bloc"><h2>Mon profil</h2><button class="mp-profil" type="button" data-go="profil">
        <span class="mp-profil-photo" aria-hidden="true">${photo ? `<img src="${esc(photo)}" alt="">` : esc((nom || '?').trim().charAt(0).toUpperCase())}</span>
        <span class="mp-profil-infos"><b>${esc(nom)}</b>${infos.length ? `<small>${esc(infos.join(' · '))}</small>` : ''}${manque ? `<i>${esc(manque)}</i>` : ''}</span>
        <span class="mp-profil-mod">Modifier</span></button></section>`;
  }
  document.addEventListener('click', e => { if (!e.target.closest) return; const o = e.target.closest('[data-accueil-offre]'); if (o) { go('offre', { offreId: o.dataset.accueilOffre }); return; } const c = e.target.closest('[data-accueil-comp]'); if (c) openComp(c.dataset.accueilComp); });

  // Faits saillants d'une partie terminée (demande de Francois, 4 décembre 2026) : le résultat, le meilleur score,
  // les aigles et les oiselets, le plus gros gain. Calculé ici à partir de la carte (logic.js), rien n'est enregistré.
  function faitsSaillants(g) {
    const out = [], n = (g.players || []).length, prenom = i => esc(String(g.players[i].name || '').split(' ')[0]);
    if (!n) return out;
    const sansJeu = g.custom && g.custom.id === 'sansjeu';
    try {
      // Le résultat
      if (!sansJeu) {
        if (isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`<b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b> gagne ${esc(fmt$(mx))} (${esc(gameName(g))})`); }
        else { const t = L.teamPoints(g).tot; if (t[0] !== t[1]) { const k = t[0] > t[1] ? 0 : 1; out.push(`Les <b>${esc(L.TEAMS[k])}</b> gagnent par ${Math.abs(t[0] - t[1])} point${Math.abs(t[0] - t[1]) > 1 ? 's' : ''}`); } else if (t[0]) out.push('Égalité entre les deux équipes'); }
      }
      // Le meilleur score (au net, par rapport à la normale), parmi ceux qui ont joué le plus de trous
      const tt = g.players.map((p, i) => ({ i, ...L.totals(g, i) })), mxj = Math.max(...tt.map(x => x.played));
      if (mxj > 0) { const b = tt.filter(x => x.played === mxj).sort((a, c) => (a.net - a.par) - (c.net - c.par))[0], ecart = b.net - b.par;
        out.push(`Meilleur score : <b>${prenom(b.i)}</b>, ${b.gross} (${ecart === 0 ? 'la normale' : (ecart > 0 ? '+' : '−') + Math.abs(ecart)} au net)`); }
      // Aigles et oiselets (au brut)
      const [h0, h1] = L.holeRange(g), ois = Array(n).fill(0), aigles = [];
      for (let h = h0; h <= h1; h++) g.players.forEach((p, i) => { const s = L.getScore(g, h, i); if (s == null) return; const d = s - L.holeInfo(g, h, i).par; if (d <= -2) aigles.push(`${prenom(i)} au ${h}`); else if (d === -1) ois[i]++; });
      if (aigles.length) out.push(`${aigles.length > 1 ? 'Aigles' : 'Aigle'} : <b>${aigles.join(', ')}</b>`);
      const oi = ois.map((k, i) => [k, i]).filter(([k]) => k > 0).sort((a, c) => c[0] - a[0]);
      if (oi.length) out.push(`Oiselets : ${oi.slice(0, 3).map(([k, i]) => `<b>${prenom(i)}</b> ${k}`).join(', ')}`);
      // Le plus gros gain (jeu d'équipe ; pour les autres jeux, c'est déjà le résultat)
      if (!sansJeu && !isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`Plus gros gain : <b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b>, ${esc(fmt$(mx))}`); }
    } catch (e) { }
    return out.slice(0, 4);
  }
