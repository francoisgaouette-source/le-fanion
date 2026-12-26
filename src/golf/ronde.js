  // =====================================================================
  // Le dossier de la ronde (brief UI v2, décisions de Francois, 6 décembre 2026).
  // Une ronde = une date d'une invitation (table « offres »). En haut, la barre « Mes rondes » avec « Créer une ronde » ;
  // en dessous, la ronde choisie et ses 5 onglets : Invités, Lieu et date, Jeu et conditions, Quatuors et départs, Pointage.
  // Les écrans existants restent : former les foursomes (feuille), préparer les cartes (Nouvelle partie), la carte (partie).
  // Pas de bouton « Inviter » dans l'en-tête : on invite et on relance dans l'onglet Invités.
  // =====================================================================
  // « Lieu et date » et « Pointage » ne sont plus dans les onglets (Francois, 7 décembre 2026) ; « Pointage » reste ouvert
  // par les boutons de l'accueil (« Ouvrir les cartes », « Démarrer la ronde »).
  const ONGLETS_CACHES = ['lieu', 'pointage'];
  const ONGLETS_RONDE = [['invites', 'Invité'], ['lieu', 'Lieu et date'], ['jeu', 'Jeu et mise'], ['quatuors', 'Quatuor et départ'], ['pointage', 'Pointage']];
  // Les rondes à venir (et celles d'hier, pour finir le pointage), de la plus proche à la plus lointaine
  const mesRondes = () => offresActives(false).flatMap(o => (o.dates || []).filter(dt => dt > Date.now() - 864e5).map(dt => ({ o, dt, cle: o.id + '|' + dt }))).sort((a, b) => a.dt - b.dt);
  // Les compétitions en préparation suivent le même déroulement que les rondes (Francois, 7 décembre 2026) : même formulaire,
  // même page (Invités, puis « La compétition » au lieu du jeu et des quatuors). Elles s'affichent dans la page Compétition.
  const mesComps = () => offresActives(true).flatMap(o => (o.dates || []).filter(dt => dt > Date.now() - 864e5).map(dt => ({ o, dt, cle: o.id + '|' + dt }))).sort((a, b) => a.dt - b.dt);
  function rondeChoisie(l) { return l.find(r => r.cle === S.rondeSel) || mesComps().find(r => r.cle === S.rondeSel) || l[0] || null; }
  // L'état de la préparation, écrit (jamais seulement une couleur)
  function etatRonde(o, dt) {
    if ((o.cartes || {})[dt]) return { k: 'fini', t: 'Ronde démarrée' };
    if ((o.brouillons || {})[dt]) return { k: 'pause', t: 'Préparation sur pause' };
    return { k: '', t: 'Préparation en cours' };
  }
  const jourCourt = dt => { const t = new Date(dt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const astuceIdee = texte => `<p class="astuce-idee"><span>${esc(texte)}</span><button class="linkbtn" type="button" data-idee>Demander 💡</button></p>`;

  function barreRondes(l, sel) {
    return `<div class="rondes-barre"><button class="linkbtn rb-titre" type="button" data-ronde-accueil>‹ Ronde</button>
      <div class="rb-liste">${l.map(r => `<button class="rb-ronde" type="button" data-ronde-sel="${esc(r.cle)}" aria-current="${!!sel && sel.cle === r.cle && !S.orgDraft}"><b>${esc(jourCourt(r.dt))}</b><small>${esc(court(r.o.course))}</small></button>`).join('') || '<span class="note">Aucune ronde à venir</span>'}</div>
      ${canOrganize() ? `<button class="btn small rb-creer" type="button" data-of="nouvelle">＋ Créer</button>` : boutonOrg('＋ Créer', 'small rb-creer')}</div>`;
  }

  // Ce que l'app dit de la relance : jamais un envoi automatique qui n'existe pas (RAPPELS_AUTO, organiser.js), jamais un bouton absent
  function phraseRelance(o, aRelancer) {
    if (RAPPELS_AUTO) return +o.relanceH ? `Si des foursomes sont incomplets à la date butoir, tes joueurs sont relancés (notification et texto) et ont ${o.relanceH} h pour s’ajouter. ` : 'Pas de relance prévue pour cette ronde. ';
    return aRelancer ? 'Pour relancer les joueurs, touche « Relancer ». ' : Date.now() < o.deadline && +o.relanceH ? `S’il manque des joueurs à la date butoir, tu pourras toucher « Relancer » ici : ils auront ${o.relanceH} h pour s’ajouter. ` : '';
  }
  function ongletInvites(o, dt, orga) {
    const e = etatOffre(o), aRelancer = orga && !e.ouvert && !o.relance && +o.relanceH > 0 && incomplet(o, dt);
    return `<section class="card"><h2>Invité</h2>
      <p class="note">${esc(etatTexte(o))}</p>
      ${invitesHtml(o, dt) || '<p class="note">Personne n’est invité pour l’instant.</p>'}
      ${aRelancer ? `<div class="row"><button class="btn small" type="button" data-ronde-relancer="${esc(o.id)}">Relancer</button></div>` : ''}
      ${orga ? `<p class="note">${phraseRelance(o, aRelancer)}Pour ajouter quelqu’un à tes joueurs : Groupe.</p>` : ''}</section>`;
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
    if (o.comp) return `<section class="card"><h2>La compétition</h2><p>Format : ${esc(fmtName(o.comp.format))}</p>
      <p class="note">${orga ? 'Quand les réponses sont entrées, préparez la compétition : les inscrits sont cochés, vous formez les équipes et les cartes.' : 'L’organisateur forme les équipes à la date butoir.'}</p>
      ${orga ? `<div class="row"><button class="btn small" type="button" data-org-comp="${esc(o.id)}|${dt}">${(o.cartes || {})[dt] ? 'Voir' : 'Préparer'}</button></div>` : ''}</section>`;
    const j = (o.jeux || {})[dt], ca = (o.cartes || {})[dt], prep = ca && ca.prep;
    const texte = j ? jeuTexte(j) : prep ? (prep.sansJeu ? 'Pas de jeu : on compte les coups, au brut et au net.' : jeuTexte(prep)) : '';
    return `<section class="card"><h2>Jeu et mise</h2>
      <p>${texte ? esc(texte) : 'Le jeu n’est pas encore choisi.'}</p>
      <p class="note">${orga ? 'Décidez du jeu, des montants et des extras tout de suite, ou en formant les quatuors. Tout se vérifie en préparant les cartes.' : 'L’organisateur choisit le jeu et les montants.'}</p>
      ${orga ? `<div class="row"><button class="btn small" type="button" data-ronde-decider="${esc(o.id)}|${dt}">Décider</button><button class="btn small" type="button" data-ronde-tab="quatuors">Répartir</button><button class="btn ghost small" type="button" data-ronde-jeux>Créer</button></div>` : ''}
      ${astuceIdee('Un jeu n’est pas dans la liste?')}</section>
`;   // la carte « Les enjeux » est retirée (Francois, 7 décembre 2026)
  }
  function ongletQuatuors(o, dt, orga) {
    const noms = inscrits(o, dt), p = placesDe(o), attente = p ? noms.slice(p) : [], fs = (o.foursomes || {})[dt], ca = (o.cartes || {})[dt];
    const deCartes = !fs && ca && ca.prep && ca.prep.groupes ? ca.prep.groupes.map(g => ({ joueurs: g.players.map(x => x.name).filter(Boolean), responsable: (g.players[g.responsable || 0] || {}).name })) : null;
    const l = fs || deCartes;
    return `<section class="card"><h2>Quatuor et départ</h2>
      <p class="note">${noms.length} inscrit${noms.length > 1 ? 's' : ''}${p ? ' sur ' + p : ''}${noms.length ? ' · ' + esc(groupsText(Math.min(noms.length, p || noms.length)).replace(/quatuor/g, 'foursome')) : ''}</p>
      ${l ? `${departsHtml(l, 'Départ')}<p class="note">★ Responsable : il tient la carte de son foursome.</p>`
        : `<p class="note">${noms.length >= 2 ? 'Les foursomes ne sont pas encore formés.' : 'Il faut au moins deux inscrits pour former un foursome.'}</p>`}
      ${attente.length ? `<p class="note">En attente : ${esc(attente.join(', '))}</p>` : ''}
      ${orga && noms.length >= 2 && !ca ? ensembleHtml(o, dt, noms, l) : ''}
      ${!o.comp && (o.jeux || {})[dt] ? `<p class="note">${esc(jeuTexte((o.jeux || {})[dt]))}</p>` : ''}
      ${orga && noms.length >= 2 && !ca ? `<div class="row"><button class="btn small" type="button" data-org-former="${esc(o.id)}|${dt}">${fs ? 'Modifier' : 'Répartir'}</button></div>` : ''}</section>
      ${o.comp ? ongletJeu(o, dt, orga) : l || ca ? ongletPointage(o, dt, orga) : ''}`;   // l'onglet Pointage n'est plus affiché : démarrer la ronde et ouvrir les cartes se font ici
  }
  // Garder deux joueurs ensemble (idée n° 11 ; calculs dans quatuors.js) : les paires de cette sortie, « Séparer », puis deux joueurs à lier
  function ensembleHtml(o, dt, noms, l) {
    const paires = pairesDe(o, dt), ici = new Set(noms.map(n => L.norm(n)));
    const pv = pairesValides(paires, noms);
    const avis = l ? avisPaires(pv, l.map(g => g.joueurs), noms.filter(n => !l.some(g => g.joueurs.includes(n))), true) : [];
    const gros = blocsEnsemble(noms, pv).filter(b => b.length > 4);
    const opts = t => `<option value="">— ${t} —</option>` + noms.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
    return `<div class="ens" data-ens="${esc(o.id)}|${dt}"><div class="lbl">Garder ensemble</div>
      <p class="note">Deux joueurs qui partent ensemble : Samuel les met dans le même départ quand il forme les départs (au hasard ou intelligemment). Pour cette sortie seulement.</p>
      ${paires.length ? `<div class="list">${paires.map((p, i) => { const parti = p.filter(n => !ici.has(L.norm(n)));
        return `<div class="item"><div><b>${esc(p[0])} et ${esc(p[1])}</b>${parti.length ? `<span>${esc(parti.join(' et '))} n’${parti.length > 1 ? 'sont' : 'est'} plus inscrit${parti.length > 1 ? 's' : ''} : la paire ne compte pas.</span>` : ''}</div>
          <button class="btn ghost small" type="button" data-ens-separer="${i}">Séparer</button></div>`; }).join('')}</div>` : ''}
      ${gros.map(b => `<p class="note">${esc(b.join(', '))} : ${b.length} joueurs liés, ça ne tient pas dans un départ. Samuel en séparera.</p>`).join('')}
      ${avis.length ? `<p class="note">${avis.map(esc).join(' ')}</p>` : ''}
      <div class="org-2"><label>Joueur<select data-ens-a>${opts('Joueur')}</select></label><label>Avec<select data-ens-b>${opts('Avec')}</select></label></div>
      <div class="row"><button class="btn ghost small" type="button" data-ens-lier>Garder ensemble</button></div></div>`;
  }
  // Lier ou séparer une paire : gardée dans l'invitation (o.ensemble), sans refaire les départs déjà formés
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const li = e.target.closest('[data-ens-lier]'), se = e.target.closest('[data-ens-separer]'), bloc = e.target.closest('[data-ens]');
    if ((!li && !se) || !bloc) return;
    const [id, j] = bloc.dataset.ens.split('|'), dt = +j, o = (S.offres || []).find(x => x.id === id); if (!o) return;
    const avant = pairesDe(o, dt);
    let liste, a = '', b = '';
    if (li) { a = bloc.querySelector('[data-ens-a]').value; b = bloc.querySelector('[data-ens-b]').value;
      const err = verifierPaire(avant, a, b); if (err) return toast(err);
      liste = avant.concat([[a, b]]); }
    else liste = avant.filter((_, i) => i !== +se.dataset.ensSeparer);
    const ensemble = { ...(o.ensemble || {}), [dt]: liste };
    (li || se).disabled = true;
    try { await Store.saveOffre({ id: o.id, groupId: o.groupId, ensemble }, true); o.ensemble = ensemble; render();
      toast(li ? `${a} et ${b} partiront ensemble.` : 'La paire est séparée.'); }
    catch (er) { (li || se).disabled = false; toast('Enregistrement impossible : ' + er.message); }
  });
  function ongletPointage(o, dt, orga) {
    const ca = (o.cartes || {})[dt], ids = ca ? [].concat(ca.ids || []) : [], br = (o.brouillons || {})[dt];
    const me = L.norm(monNomDans(o.groupId)), monF = ((o.foursomes || {})[dt] || []).find(g => g.joueurs.some(n => L.norm(n) === me));
    const groupes = ca && ca.prep && ca.prep.groupes ? ca.prep.groupes : null;
    const nomCarte = k => groupes && groupes[k] ? groupes[k].players.map(x => String(x.name || '').split(' ')[0]).filter(Boolean).join(', ') : `Carte ${k + 1}`;
    if (ids.length) return `<section class="card"><h2>Pointage</h2>
      <p class="note">La ronde est démarrée : ${ids.length} carte${ids.length > 1 ? 's' : ''}. Le résultat, l’argent et le 19e trou s’affichent dans chaque carte, sous le pointage.</p>
      <div class="list">${ids.map((id, k) => `<button class="item" type="button" data-ronde-carte="${esc(id)}"><div><b>Départ ${k + 1}</b><span>${esc(nomCarte(k))}</span></div><span aria-hidden="true">›</span></button>`).join('')}</div>
      ${orga ? `<div class="row"><button class="btn ghost small" type="button" data-org-preparer="${esc(o.id)}|${dt}">Modifier</button></div>` : ''}</section>`;
    return `<section class="card"><h2>Pointage</h2>
      ${orga ? `<p class="note">${br ? 'La préparation est sur pause : reprenez-la pour créer les cartes.' : 'Démarrer la ronde : Samuel remplit les cartes avec les foursomes, les tertres, l’index et le jeu. Vous vérifiez, puis vous créez les cartes.'}</p>
        <button class="btn" type="button" data-org-preparer="${esc(o.id)}|${dt}">${br ? 'Reprendre' : 'Démarrer'}</button>`
      : monF && L.norm(monF.responsable || '') === me ? `<p class="note">Vous êtes responsable de votre foursome : la carte est déjà remplie.</p><button class="btn" type="button" data-ronde-commencer="${esc(o.id)}|${dt}">Commencer</button>`
      : '<p class="note">Les cartes ne sont pas encore créées. Le responsable de chaque foursome commence la partie le jour venu.</p>'}</section>`;
  }

  // L'écran Ronde : la barre « Mes rondes », puis la ronde choisie (ou le formulaire de création)
  // ===== Mes rondes (maquette acceptée par Francois, 7 décembre 2026) =====
  // En haut, ma prochaine ronde et « Créer une ronde » ; puis une section à mon nom (mes invitations comme joueur, Oui / Non
  // en un geste) ; puis trois colonnes : En préparation, En attente de la partie, Terminées.
  const MR_COULEURS = ['#2D562B', '#1f5fbf', '#8a5a12', '#c62828', '#5b6b62', '#6a4c93', '#0f766e'];
  const mrInitiales = n => String(n || '').trim().split(/\s+/).map(x => x[0] || '').slice(0, 2).join('').toUpperCase() || '?';
  const couleurDe = n => MR_COULEURS[[...String(n || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % MR_COULEURS.length];
  const dansJours = dt => { const j = Math.round((new Date(dt).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return j <= 0 ? 'Aujourd’hui' : j === 1 ? 'Demain' : `Dans ${j} jours`; };
  const tuileDate = (ms, ton) => { const d = new Date(ms); return `<div class="mr-date ${ton}"><span class="j">${d.getDate()}</span><span class="m">${esc(d.toLocaleDateString('fr-CA', { month: 'short' }))}</span></div>`; };
  const heure = (dt, o) => { const t = fmtDate(dt, o); const m = t.match(/à (.+)$/); return m ? m[1] : ''; };
  // Titre d'une invitation : le terrain ; une compétition sans terrain prend le nom de sa formule
  function titreOffre(o) {
    const t = String((o && o.course) || '').replace(/^Club de golf /i, '');
    if (!o || !o.comp) return t;
    return ['Compétition', t || (COMP_INFO.find(x => x.f === (o.comp.format || 'match')) || {}).name || ''].filter(Boolean).join(' · ');
  }
  const jourSemaine = ms => { const t = new Date(ms).toLocaleDateString('fr-CA', { weekday: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };

  // Briques du design « Mes rondes », réutilisées par Résultats, Compétitions, Enjeux et Apprendre (Francois, 7 décembre 2026)
  const mrTete = (titre, sous, boutons) => `<div class="mr-tete"><div><h1>${esc(titre)}</h1>${sous ? `<p>${sous}</p>` : ''}</div>${boutons ? `<div class="mr-tete-btns">${boutons}</div>` : ''}</div>`;
  const mrBande = (nom, sous, cpts, corps) => `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(sous)}</small></div>
      <div class="mr-cpts">${cpts.map(([n, t, chaud]) => `<span class="mr-cpt ${chaud ? 'chaud' : ''}"><b>${n}</b> ${esc(t)}</span>`).join('')}</div></div>${corps || ''}</section>`;
  // Mes joueurs : la bande ne garde que les compteurs (Francois, 16 décembre 2026 : plus de nom de groupe ni de « Mon groupe »)
  const mrCompteurs = cpts => mrBande('', '', cpts).replace(/<span class="mr-av"[^>]*>[^<]*<\/span><div><h2>[^<]*<\/h2><small>[^<]*<\/small><\/div>/, '').replace('class="mr-moi"', 'class="mr-moi mr-seuls-cpts"');
  const mrMoi = (sous, cpts, corps) => { const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi';
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(sous)}</small></div>
      <div class="mr-cpts">${cpts.map(([n, t, chaud]) => `<span class="mr-cpt ${chaud ? 'chaud' : ''}"><b>${n}</b> ${esc(t)}</span>`).join('')}</div></div>${corps || ''}</section>`; };
  const mrCols = cols => `<nav class="mr-sauts">${cols.map(c => `<button type="button" data-mr-saut="${c.k}">${esc(c.titre)} <b>${c.n}</b></button>`).join('')}</nav>
    <div class="mr-cols mr-cols-${cols.length}">${cols.map(c => `<div class="mr-col" id="mr-${c.k}"><h3><span class="mr-point" style="background:${c.couleur}"></span>${esc(c.titre)} <span class="mr-pastille">${c.n}</span></h3>${c.html || `<p class="mr-note mr-col-vide">${c.vide}</p>`}</div>`).join('')}</div>`;
  const mrAvs = noms => noms.slice(0, 4).map(n => `<i style="background:${couleurDe(n)}" title="${esc(n)}">${esc(mrInitiales(n))}</i>`).join('') + (noms.length > 4 ? `<i style="background:#5b6b62">+${noms.length - 4}</i>` : '');
  // Partie en cours, en carte
  function carteEnCours(g) {
    const trous = Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length, noms = (g.players || []).map(p => p.name);
    return `<div class="mr-carte" role="button" tabindex="0" data-open="${esc(g.id)}">${tuileDate(g.createdAt, 'orange')}<span class="mr-corps"><b>${esc(court(g.course.name))}</b><span class="mr-h">${esc(jourSemaine(g.createdAt))} · ${noms.length} joueurs</span>
      <span class="mr-rang"><span class="mr-avs">${mrAvs(noms)}</span><span class="mr-jauge"><span style="width:${Math.round(trous / 18 * 100)}%"></span></span><small>${trous} / 18</small></span>
      <span class="mr-bas"><span class="mr-compte">● En cours</span></span></span></div>`;
  }
  // Compétition, en carte : la tuile dit sa date ; orange à venir, verte en cours, grise terminée
  function carteComp(c, etat) {
    const nom = (COMP_INFO.find(x => x.f === (c.format || 'match')) || {}).name || '';
    return `<div class="mr-carte" role="button" tabindex="0" data-comp="${esc(c.id)}">${tuileDate(new Date((c.date || '') + 'T12:00').getTime() || Date.now(), etat === 'avenir' ? 'orange' : etat === 'encours' ? '' : 'gris')}<span class="mr-corps"><b>${esc(c.name || 'Compétition')}</b><span class="mr-h">${esc(court((c.course || {}).name || ''))}${nom ? ' · ' + esc(nom) : ''}</span>
      <span class="mr-bas"><span class="mr-note">${esc(compSub(c))}</span><span class="mr-compte ${etat === 'fini' ? 'plus' : ''}">${etat === 'avenir' ? esc(dansJours(new Date(c.date + 'T12:00'))) : etat === 'encours' ? '● En cours' : '✓ Terminée'}</span></span></span></div>`;
  }
  function etatComp(c) {
    const today = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const fin = [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    if ((c.date || '') > today) return 'avenir';
    return fin >= from || (c.format === 'tableau' && !(tbBrackets(c).main.champion)) ? 'encours' : 'fini';
  }

  function mesInvitations() {
    return (S.offres || []).filter(o => o.type !== 'liste' && offreVisible(o)).flatMap(o => {
      const me = L.norm(monNomDans(o.groupId)), r = offreReps(o).find(x => L.norm(x.name || '') === me) || {};
      return (o.dates || []).filter(dt => dt > Date.now() - 6 * 3600e3).map(dt => ({ o, dt, rep: (r.dates || []).includes(dt) ? 'oui' : (r.non || []).includes(dt) ? 'non' : '' }));
    }).filter(x => x.rep || etatOffre(x.o).phase !== 'ferme').sort((a, b) => (!!a.rep - !!b.rep) || a.dt - b.dt);
  }
  // Chaque section garde ses réponses (Francois, 8 décembre 2026) : les rondes dans Ronde, les compétitions dans Compétition
  function sectionMoi(inv, t = {}) {
    const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi', n = k => inv.filter(x => x.rep === k).length;
    const carte = x => { const me = L.norm(monNomDans(x.o.groupId)), oui = inscrits(x.o, x.dt).filter(m => L.norm(m) !== me);
      const quand = `${jourSemaine(x.dt).slice(0, 3)}. ${new Date(x.dt).getDate()} ${new Date(x.dt).toLocaleDateString('fr-CA', { month: 'short' })} ${heure(x.dt, x.o)}`;
      if (!x.rep) return `<div class="mr-inv urgent"><button type="button" class="mr-inv-txt" data-accueil-offre="${esc(x.o.id)}"><span class="q">Réponds avant le ${esc(new Date(x.o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }))} · ${esc(quand)}</span><b>${esc(titreOffre(x.o))}</b><small>${oui.length ? `${oui.length} ${oui.length > 1 ? 'ont' : 'a'} dit Oui` : 'Personne n’a encore répondu'}</small></button>
        <span class="mr-act"><button class="btn small mr-oui" type="button" data-mr-rep="${esc(x.o.id)}|${x.dt}|1">Oui</button><button class="btn ghost small" type="button" data-mr-rep="${esc(x.o.id)}|${x.dt}|0">Non</button></span></div>`;
      return `<button type="button" class="mr-inv" data-accueil-offre="${esc(x.o.id)}"><span class="mr-inv-txt"><span class="q">${esc(quand)}</span><b>${esc(titreOffre(x.o))}</b><small>${x.rep === 'oui' ? (oui.length ? 'Avec ' + esc(oui.slice(0, 3).map(m => m.split(' ')[0]).join(', ')) + (oui.length > 3 ? '…' : '') : 'Vous êtes le premier') : 'Vous avez dit Non'}</small></span><span class="mr-etiq ${x.rep}">${x.rep === 'oui' ? 'J’y vais' : 'Je passe'}</span></button>`; };
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>${esc(t.sous || 'Mes invitations aux rondes')}</small></div>
      <div class="mr-cpts"><span class="mr-cpt ${n('') ? 'chaud' : ''}"><b>${n('')}</b> à répondre</span><span class="mr-cpt"><b>${n('oui')}</b> j’y vais</span><span class="mr-cpt"><b>${n('non')}</b> je passe</span></div></div>
      ${inv.length ? `<div class="mr-moi-grille">${inv.slice(0, 6).map(carte).join('')}</div>` : `<p class="mr-vide">${esc(t.vide || 'Aucune invitation à une ronde. Quand un organisateur vous invite, elle apparaît ici.')}</p>`}</section>`;
  }
  function carteRonde(r, ton) {
    const { o, dt } = r, noms = inscrits(o, dt), places = placesDe(o), base = o.invites || (S.players || []).map(p => p.name);
    const sansRep = base.filter(n => !offreReps(o).some(x => L.norm(x.name || '') === L.norm(n) && ((x.dates || []).includes(dt) || (x.non || []).includes(dt)))).length;
    const avs = noms.slice(0, 4).map(n => `<i style="background:${couleurDe(n)}" title="${esc(n)}">${esc(mrInitiales(n))}</i>`).join('') + (noms.length > 4 ? `<i style="background:#5b6b62">+${noms.length - 4}</i>` : '');
    const pct = places ? Math.min(100, Math.round(noms.length / places * 100)) : Math.min(100, noms.length * 25);
    const fs = (o.foursomes || {})[dt], jeu = (S.jeux || []).find(j => j.id === o.jeu);
    const bas = ton === 'orange'
      ? `<span class="mr-compte">⏱ ${etatOffre(o).ouvert ? 'Réponses jusqu’au ' + esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })) : 'Réponses fermées'}</span><span class="mr-fin">${sansRep ? `<span class="mr-note">${sansRep} sans réponse</span>` : ''}<span class="mr-poursuivre" aria-hidden="true">Poursuivre ›</span></span>`   // « Poursuivre » : ouvre la ronde, comme toute la carte (Francois, 7 décembre 2026)
      : `<span class="mr-note">${fs ? '✓ Quatuors formés' : 'Quatuors à former'}${jeu ? ' · ' + esc(jeu.name || jeu.nom || '') : ''}</span><span class="mr-compte">${esc(dansJours(dt))}</span>`;
    return `<button type="button" class="mr-carte" data-ronde-sel="${esc(r.cle)}">${tuileDate(dt, ton)}<span class="mr-corps"><b>${esc(titreOffre(o))}</b><span class="mr-h">${esc(jourSemaine(dt))}${heure(dt, o) ? ' · ' + esc(heure(dt, o)) : ''}${+o.departs ? ` · ${+o.departs} départ${+o.departs > 1 ? 's' : ''}` : ''}</span>
      <span class="mr-rang">${noms.length ? `<span class="mr-avs">${avs}</span>` : ''}<span class="mr-jauge"><span style="width:${pct}%"></span></span><small>${places ? (noms.length >= places ? 'Complet' : `${noms.length} / ${places}`) : `${noms.length} oui`}</small></span>
      <span class="mr-bas">${bas}</span></span></button>`;
  }
  function carteTerminee(g) {
    const tt = (g.players || []).map((p, i) => ({ p, ...L.totals(g, i) })).filter(t => t.played);
    const b = tt.slice().sort((a, c) => a.net - c.net)[0];
    const moi = [monNomDans(g.groupId), ls.get('pelland.me', '')].filter(Boolean).map(L.norm), k = (g.players || []).findIndex(p => moi.includes(L.norm(p.name || '')));
    const m = k < 0 ? null : Math.round((gainsPartie(g)[k] || 0) * 100) / 100;
    // Partie d'équipes (2 contre 2) : le trophée va à l'équipe qui gagne l'argent, pas au meilleur score net
    const eqG = (() => { if (!Array.isArray(g.teams) || (g.players || []).length !== 4) return null; const G = gainsPartie(g), eq = L.getTeams(g), s = eq.map(t => t.reduce((a, i) => a + (G[i] || 0), 0));
      const w = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1; if (w < 0) return null;
      return { nom: w === 0 ? 'Rouges' : 'Bleus', qui: eq[w].map(i => moi.includes(L.norm(g.players[i].name || '')) ? 'vous' : String(g.players[i].name || '').split(' ')[0]).join(' et ') }; })();
    return `<div class="mr-carte" role="button" tabindex="0" data-open="${esc(g.id)}">${tuileDate(g.createdAt, 'gris')}<span class="mr-corps"><b>${esc(court(g.course.name))}</b><span class="mr-h">${esc(jourSemaine(g.createdAt))} · ${(g.players || []).length} joueurs</span>
      <span class="mr-bas">${eqG ? `<span class="mr-gagnant">🏆 <b>${eqG.nom}</b> · ${esc(eqG.qui)}</span>` : b ? `<span class="mr-gagnant">🏆 <b>${moi.includes(L.norm(b.p.name || '')) ? 'Vous' : esc(b.p.name)}</b> · net ${b.net}</span>` : '<span class="mr-note">Aucun score</span>'}${m ? `<span class="mr-compte ${m > 0 ? 'plus' : 'moins'}">${m > 0 ? '+' : '−'}${fmt$(Math.abs(m))}</span>` : ''}</span></span></div>`;
  }
  function accueilRonde(l) {
    $('#barTitle').textContent = 'Ronde';
    const prete = r => !!((r.o.cartes || {})[r.dt] || (r.o.foursomes || {})[r.dt]) || !etatOffre(r.o).ouvert;
    const prep = l.filter(r => !prete(r)), attente = l.filter(prete);
    const finies = (S.historyList || []).filter(g => g.status === 'terminée').sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    const inv = mesInvitations().filter(x => !x.o.comp), miens = inv.filter(x => x.rep === 'oui').map(x => ({ o: x.o, dt: x.dt }));
    const proch = miens.concat(l).sort((a, b) => a.dt - b.dt).find(x => x.dt > Date.now() - 6 * 3600e3);
    const col = (titre, couleur, xs, html, vide, k) => `<div class="mr-col" id="mr-${k}"><h3><span class="mr-point" style="background:${couleur}"></span>${titre} <span class="mr-pastille">${xs.length}</span></h3>${xs.length ? xs.map(html).join('') : `<p class="mr-note mr-col-vide">${vide}</p>`}</div>`;
    return `<div class="mr-tete"><div><h1>Ronde</h1><p>${proch ? `Prochaine : ${esc(fmtDate(proch.dt, proch.o))}, ${esc(court(proch.o.course))}. ${esc(dansJours(proch.dt))}.` : 'Aucune ronde à venir pour l’instant.'}</p></div>${canOrganize() ? '<button class="btn mr-creer" type="button" data-of="nouvelle">＋ Créer</button>' : ''}</div>
      ${sectionMoi(inv)}
      <nav class="mr-sauts">${[['prep', 'En préparation', prep.length], ['attente', 'En attente de la partie', attente.length], ['finies', 'Terminée', finies.length]].map(([k, t, n]) => `<button type="button" data-mr-saut="${k}">${t} <b>${n}</b></button>`).join('')}</nav>
      <div class="mr-cols">${col('En préparation', 'var(--orange)', prep, r => carteRonde(r, 'orange'), canOrganize() ? 'Aucune ronde en préparation. Touchez « Créer une ronde ».' : 'Aucune ronde en préparation.', 'prep')}
        ${col('En attente de la partie', 'var(--marque)', attente, r => carteRonde(r, ''), 'Aucune ronde prête pour l’instant.', 'attente')}
        ${col('Terminées', '#9aa69e', finies, carteTerminee, S.historyList == null ? 'Chargement…' : 'Aucune partie terminée.', 'finies')}</div>`;
  }

  function rondeHtml() {
    const l = mesRondes(), r = rondeChoisie(l);
    if (S.orgDraft) return barreRondes(l, null) + formulaireHtml(S.orgDraft);   // une ronde ou une compétition : le même formulaire
    if (!S.rondeSel && !S.rondeTab) return accueilRonde(l);
    if (!r) return barreRondes(l, null) + `<section class="card"><h2>Aucune ronde à venir</h2><p class="note">${canOrganize() ? 'Touchez « Créer une ronde » : un terrain, une ou plusieurs dates, et vos joueurs répondent Oui ou Non.' : 'L’organisateur envoie les invitations : elles apparaîtront ici.'}</p></section>`;
    const { o, dt } = r, orga = canOrganize() && monCoin(o), et = etatRonde(o, dt);
    const nOui = inscrits(o, dt).length;
    $('#barTitle').textContent = o.comp ? 'Compétition' : 'Ronde';
    // Plus d'onglets : une seule page, les invités puis les quatuors (avec le bouton « Former les quatuors », dont la fenêtre choisit aussi le jeu) ;
    // pour une compétition, les invités puis la compétition (Francois, 8 décembre 2026)
    const corps = remplacantHtml(o, dt, orga) + ongletInvites(o, dt, orga) + ongletQuatuors(o, dt, orga);   // la compétition a la même page que la ronde (Francois, 8 décembre 2026)
    // La barre des rondes (Mes rondes, les dates, Créer une ronde) est retirée ; le titre dit où en est la ronde (Francois, 7 décembre 2026)
    const titre = (o.comp ? 'Compétition ' : 'Ronde ') + (et.k === 'fini' ? 'démarrée' : 'en préparation');
    return `<section class="ronde-tete"><div><h2>${titre}</h2>
        <p class="ronde-infos">${infosResa(o).map(x => `<span>💵 ${esc(x)}</span>`).join('').replace('💵 Annulation', '⏱ Annulation')}<span>📍 ${esc(court(o.course))}</span><span>📅 ${esc(fmtDate(dt, o))}</span><span>👥 ${nOui} confirmé${nOui > 1 ? 's' : ''}</span><span class="org-prep ${et.k === 'fini' ? 'fini' : ''}">${esc(et.t)}</span></p></div></section>
      ${corps}`;
  }

  // Cartes du design « Mes rondes » (toutes les vues) : sauter à une section, ouvrir une partie ou une compétition
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const sa = e.target.closest('[data-mr-saut]'); if (sa) { const c = document.getElementById('mr-' + sa.dataset.mrSaut); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (e.target.closest('.mr-carte button, .mr-carte a')) return;
    const op = e.target.closest('.mr-carte[data-open]'); if (op) { openGame(op.dataset.open); return; }
    const cp = e.target.closest('.mr-carte[data-comp]'); if (cp) { openComp(cp.dataset.comp); return; }
    // Une compétition en préparation (page Compétition) : elle s'ouvre comme une ronde
    const rs = e.target.closest('[data-ronde-sel]'); if (rs && S.view !== 'quatuors') { go('quatuors', { rondeSel: rs.dataset.rondeSel, rondeTab: null, orgDraft: null }); return; }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.mr-carte[role=button]')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const mr = e.target.closest('[data-mr-rep]'); if (mr) { const [id, dt, oui] = mr.dataset.mrRep.split('|'), o = (S.offres || []).find(x => x.id === id); if (!o) return;
      const avant = S.offre; S.offre = o; mr.disabled = true; enregistrerReponse(+dt, oui === '1').finally(() => { S.offre = avant; render(); }); return; }   // Oui / Non en un geste
    if (S.view !== 'quatuors') return;   // le Oui / Non ci-dessus sert aussi dans Compétition
    if (e.target.closest('[data-ronde-accueil]')) { S.rondeSel = null; S.rondeTab = null; S.orgDraft = null; render(); window.scrollTo(0, 0); return; }
    const s = e.target.closest('[data-ronde-sel]'); if (s) { S.rondeSel = s.dataset.rondeSel; S.orgDraft = null; render(); return; }
    const t = e.target.closest('[data-ronde-tab]'); if (t) { S.rondeTab = t.dataset.rondeTab; render(); window.scrollTo(0, 0); return; }
    const rl = e.target.closest('[data-ronde-relancer]'); if (rl) { relancer(S.offres.find(x => x.id === rl.dataset.rondeRelancer)); return; }
    const ca = e.target.closest('[data-ronde-carte]'); if (ca) { openGame(ca.dataset.rondeCarte); return; }
    const co = e.target.closest('[data-ronde-commencer]'); if (co) { const [id, dt] = co.dataset.rondeCommencer.split('|'); commencerPartie(S.offres.find(x => x.id === id), +dt); return; }
    const dj = e.target.closest('[data-ronde-decider]'); if (dj) { const [id, dt] = dj.dataset.rondeDecider.split('|'); const o = (S.offres || []).find(x => x.id === id); if (o) deciderJeu(o, +dt); return; }
    if (e.target.closest('[data-ronde-jeux]')) { go('jeux'); return; }
    if (e.target.closest('[data-ronde-enjeux]')) { go('listes'); return; }
  });
