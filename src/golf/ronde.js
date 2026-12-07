  // =====================================================================
  // Le dossier de la ronde (brief UI v2, décisions de Francois, 6 décembre 2026).
  // Une ronde = une date d'une invitation (table « offres »). En haut, la barre « Mes rondes » avec « Créer une ronde » ;
  // en dessous, la ronde choisie et ses 5 onglets : Invités, Lieu et date, Jeu et conditions, Quatuors et départs, Pointage.
  // Les écrans existants restent : former les foursomes (feuille), préparer les cartes (Nouvelle partie), la carte (partie).
  // Pas de bouton « Inviter » dans l'en-tête : on invite et on relance dans l'onglet Invités.
  // =====================================================================
  const ONGLETS_RONDE = [['invites', 'Invités'], ['lieu', 'Lieu et date'], ['jeu', 'Jeu et conditions'], ['quatuors', 'Quatuors et départs'], ['pointage', 'Pointage']];
  // Les rondes à venir (et celles d'hier, pour finir le pointage), de la plus proche à la plus lointaine
  const mesRondes = () => offresActives(false).flatMap(o => (o.dates || []).filter(dt => dt > Date.now() - 864e5).map(dt => ({ o, dt, cle: o.id + '|' + dt }))).sort((a, b) => a.dt - b.dt);
  function rondeChoisie(l) { return l.find(r => r.cle === S.rondeSel) || l[0] || null; }
  // L'état de la préparation, écrit (jamais seulement une couleur)
  function etatRonde(o, dt) {
    if ((o.cartes || {})[dt]) return { k: 'fini', t: 'Ronde démarrée' };
    if ((o.brouillons || {})[dt]) return { k: 'pause', t: 'Préparation sur pause' };
    return { k: '', t: 'Préparation en cours' };
  }
  const jourCourt = dt => { const t = new Date(dt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const astuceIdee = texte => `<p class="astuce-idee"><span>${esc(texte)}</span><button class="linkbtn" type="button" data-idee>Demandez-le par l’ampoule 💡</button></p>`;

  function barreRondes(l, sel) {
    return `<div class="rondes-barre"><span class="rb-titre">Mes rondes</span>
      <div class="rb-liste">${l.map(r => `<button class="rb-ronde" type="button" data-ronde-sel="${esc(r.cle)}" aria-current="${!!sel && sel.cle === r.cle && !S.orgDraft}"><b>${esc(jourCourt(r.dt))}</b><small>${esc(court(r.o.course))}</small></button>`).join('') || '<span class="note">Aucune ronde à venir</span>'}</div>
      ${canOrganize() ? `<button class="btn small rb-creer" type="button" data-of="nouvelle">＋ Créer une ronde</button>` : ''}</div>`;
  }

  function ongletInvites(o, dt, orga) {
    const e = etatOffre(o), aRelancer = orga && !e.ouvert && !o.relance && +o.relanceH > 0 && incomplet(o, dt);
    return `<section class="card"><h2>Invités</h2>
      <p class="note">${esc(etatTexte(o))}</p>
      ${invitesHtml(o, dt) || '<p class="note">Personne n’est invité pour l’instant.</p>'}
      <div class="row">${aRelancer ? `<button class="btn small" type="button" data-ronde-relancer="${esc(o.id)}">Relancer mes joueurs maintenant</button>` : ''}
        <button class="btn ghost small" type="button" data-accueil-offre="${esc(o.id)}">Ma réponse</button></div>
      ${orga ? `<p class="note">${+o.relanceH ? `Si des foursomes sont incomplets à la date butoir, vos joueurs sont relancés (notification et texto) et ont ${o.relanceH} h pour s’ajouter.` : 'Pas de relance prévue pour cette ronde.'} Pour ajouter quelqu’un à vos joueurs : Groupe.</p>` : ''}</section>`;
  }
  function ongletLieu(o, dt) {
    const c = S.courses.find(x => x.name === o.course), p = placesDe(o);
    const lignes = [
      ['Terrain', c ? `<button class="linkbtn" type="button" data-fiche-terrain="${esc(c.id)}">${esc(c.name)}</button>` : esc(o.course || '—')],
      ['Date', esc(fmtDate(dt, o))],
      ['Trous', o.trous === 'front' ? '9 trous aller (1 à 9)' : o.trous === 'back' ? '9 trous retour (10 à 18)' : '18 trous'],
      ['Tertre', esc((t => t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Au choix de chacun')(tertreTexte(o)))],
      ['Départs', p ? `${+o.departs} départ${+o.departs > 1 ? 's' : ''} · ${p} places` : 'Sans limite'],
      ['Date butoir', esc(fmtHeure(o.deadline))],
    ];
    return `<section class="card"><h2>Lieu et date</h2>
      <dl class="ronde-fiche">${lignes.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${(o.dates || []).length > 1 ? `<p class="note">Cette invitation a ${o.dates.length} dates : chacune est une ronde dans « Mes rondes ».</p>` : ''}
      ${astuceIdee('Le terrain n’est pas dans la liste?')}</section>`;
  }
  function ongletJeu(o, dt, orga) {
    const j = (o.jeux || {})[dt], ca = (o.cartes || {})[dt], prep = ca && ca.prep;
    const texte = j ? jeuTexte(j) : prep ? (prep.sansJeu ? 'Pas de jeu : on compte les coups, au brut et au net.' : jeuTexte(prep)) : '';
    return `<section class="card"><h2>Jeu et conditions</h2>
      <p>${texte ? esc(texte) : 'Le jeu n’est pas encore choisi.'}</p>
      <p class="note">${orga ? 'Le jeu, les montants, les extras et le handicap se choisissent en formant les foursomes, puis se vérifient en préparant les cartes.' : 'L’organisateur choisit le jeu et les montants.'}</p>
      ${orga ? `<div class="row"><button class="btn small" type="button" data-ronde-tab="quatuors">Aller aux foursomes</button><button class="btn ghost small" type="button" data-ronde-jeux>Mes jeux maison</button></div>` : ''}
      ${astuceIdee('Un jeu n’est pas dans la liste?')}</section>
      <section class="card"><h2>Les enjeux</h2><p class="note">Les enjeux (la saison, le trou d’un coup, une compétition, une partie) ont leur propre page.</p>
        <div class="row"><button class="btn ghost small" type="button" data-ronde-enjeux>Voir les enjeux</button></div></section>`;
  }
  function ongletQuatuors(o, dt, orga) {
    const noms = inscrits(o, dt), p = placesDe(o), attente = p ? noms.slice(p) : [], fs = (o.foursomes || {})[dt], ca = (o.cartes || {})[dt];
    const deCartes = !fs && ca && ca.prep && ca.prep.groupes ? ca.prep.groupes.map(g => ({ joueurs: g.players.map(x => x.name).filter(Boolean), responsable: (g.players[g.responsable || 0] || {}).name })) : null;
    const l = fs || deCartes;
    return `<section class="card"><h2>Quatuors et départs</h2>
      <p class="note">${noms.length} inscrit${noms.length > 1 ? 's' : ''}${p ? ' sur ' + p : ''}${noms.length ? ' · ' + esc(groupsText(Math.min(noms.length, p || noms.length)).replace(/quatuor/g, 'foursome')) : ''}</p>
      ${l ? `<div class="org-fs">${l.map((g, i) => `<div class="org-f"><b>Départ ${i + 1}</b><span>${g.joueurs.map(n => esc(n) + (n === g.responsable ? ' <i title="Responsable">★</i>' : '')).join(', ')}</span></div>`).join('')}</div><p class="note">★ Responsable : il tient la carte de son foursome.</p>`
        : `<p class="note">${noms.length >= 2 ? 'Les foursomes ne sont pas encore formés.' : 'Il faut au moins deux inscrits pour former un foursome.'}</p>`}
      ${attente.length ? `<p class="note">En attente : ${esc(attente.join(', '))}</p>` : ''}
      ${orga && noms.length >= 2 && !ca ? `<div class="row"><button class="btn small" type="button" data-org-former="${esc(o.id)}|${dt}">${fs ? 'Modifier les foursomes' : 'Former les foursomes'}</button></div>` : ''}</section>`;
  }
  function ongletPointage(o, dt, orga) {
    const ca = (o.cartes || {})[dt], ids = ca ? [].concat(ca.ids || []) : [], br = (o.brouillons || {})[dt];
    const me = L.norm(monNomDans(o.groupId)), monF = ((o.foursomes || {})[dt] || []).find(g => g.joueurs.some(n => L.norm(n) === me));
    const groupes = ca && ca.prep && ca.prep.groupes ? ca.prep.groupes : null;
    const nomCarte = k => groupes && groupes[k] ? groupes[k].players.map(x => String(x.name || '').split(' ')[0]).filter(Boolean).join(', ') : `Carte ${k + 1}`;
    if (ids.length) return `<section class="card"><h2>Pointage</h2>
      <p class="note">La ronde est démarrée : ${ids.length} carte${ids.length > 1 ? 's' : ''}. Le résultat, l’argent et le 19e trou s’affichent dans chaque carte, sous le pointage.</p>
      <div class="list">${ids.map((id, k) => `<button class="item" type="button" data-ronde-carte="${esc(id)}"><div><b>Départ ${k + 1}</b><span>${esc(nomCarte(k))}</span></div><span aria-hidden="true">›</span></button>`).join('')}</div>
      ${orga ? `<div class="row"><button class="btn ghost small" type="button" data-org-preparer="${esc(o.id)}|${dt}">Modifier les cartes</button></div>` : ''}</section>`;
    return `<section class="card"><h2>Pointage</h2>
      ${orga ? `<p class="note">${br ? 'La préparation est sur pause : reprenez-la pour créer les cartes.' : 'Démarrer la ronde : Samuel remplit les cartes avec les foursomes, les tertres, l’index et le jeu. Vous vérifiez, puis vous créez les cartes.'}</p>
        <button class="btn" type="button" data-org-preparer="${esc(o.id)}|${dt}">${br ? 'Reprendre la préparation' : 'Démarrer la ronde'}</button>`
      : monF && L.norm(monF.responsable || '') === me ? `<p class="note">Vous êtes responsable de votre foursome : la carte est déjà remplie.</p><button class="btn" type="button" data-ronde-commencer="${esc(o.id)}|${dt}">Commencer la partie</button>`
      : '<p class="note">Les cartes ne sont pas encore créées. Le responsable de chaque foursome commence la partie le jour venu.</p>'}</section>`;
  }

  // L'écran Ronde : la barre « Mes rondes », puis la ronde choisie (ou le formulaire de création)
  function rondeHtml() {
    const l = mesRondes(), r = rondeChoisie(l);
    if (S.orgDraft && !S.orgDraft.comp) return barreRondes(l, null) + formulaireHtml(S.orgDraft);
    if (!r) return barreRondes(l, null) + `<section class="card"><h2>Aucune ronde à venir</h2><p class="note">${canOrganize() ? 'Touchez « Créer une ronde » : un terrain, une ou plusieurs dates, et vos joueurs répondent Oui ou Non.' : 'L’organisateur envoie les invitations : elles apparaîtront ici.'}</p></section>`;
    const { o, dt } = r, orga = canOrganize() && monCoin(o), et = etatRonde(o, dt), tab = ONGLETS_RONDE.some(x => x[0] === S.rondeTab) ? S.rondeTab : 'invites';
    const nOui = inscrits(o, dt).length;
    $('#barTitle').textContent = (ONGLETS_RONDE.find(x => x[0] === tab) || [, 'Ronde'])[1];   // la barre du haut dit l'onglet ouvert (maquette)
    const corps = tab === 'invites' ? ongletInvites(o, dt, orga) : tab === 'lieu' ? ongletLieu(o, dt) : tab === 'jeu' ? ongletJeu(o, dt, orga) : tab === 'quatuors' ? ongletQuatuors(o, dt, orga) : ongletPointage(o, dt, orga);
    return `${barreRondes(l, r)}
      <section class="ronde-tete"><div><h2>Sortie du ${esc(new Date(dt).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2>
        <p class="ronde-infos"><span>📍 ${esc(court(o.course))}</span><span>📅 ${esc(fmtDate(dt, o))}</span><span>👥 ${nOui} confirmé${nOui > 1 ? 's' : ''}</span><span class="org-prep ${et.k === 'fini' ? 'fini' : ''}">${esc(et.t)}</span></p></div></section>
      <nav class="ronde-onglets" aria-label="Onglets de la ronde">${ONGLETS_RONDE.map(([k, t]) => `<button type="button" data-ronde-tab="${k}" aria-pressed="${tab === k}">${t}${k === 'invites' ? ` <small>${nOui}</small>` : ''}</button>`).join('')}</nav>
      ${corps}`;
  }

  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'quatuors') return;
    const s = e.target.closest('[data-ronde-sel]'); if (s) { S.rondeSel = s.dataset.rondeSel; S.orgDraft = null; render(); return; }
    const t = e.target.closest('[data-ronde-tab]'); if (t) { S.rondeTab = t.dataset.rondeTab; render(); window.scrollTo(0, 0); return; }
    const rl = e.target.closest('[data-ronde-relancer]'); if (rl) { relancer(S.offres.find(x => x.id === rl.dataset.rondeRelancer)); return; }
    const ca = e.target.closest('[data-ronde-carte]'); if (ca) { openGame(ca.dataset.rondeCarte); return; }
    const co = e.target.closest('[data-ronde-commencer]'); if (co) { const [id, dt] = co.dataset.rondeCommencer.split('|'); commencerPartie(S.offres.find(x => x.id === id), +dt); return; }
    if (e.target.closest('[data-ronde-jeux]')) { go('jeux'); return; }
    if (e.target.closest('[data-ronde-enjeux]')) { go('listes'); return; }
  });
