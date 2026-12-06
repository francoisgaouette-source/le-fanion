  // =====================================================================
  // Groupe : le mini CRM des joueurs de l'organisateur (brief UI v2, décision de Francois, 6 décembre 2026).
  // Un tableau de tous mes joueurs (actifs et inactifs) : index, cellulaire, étiquettes, rondes de l'année, présence,
  // dernière sortie ; recherche et filtre par étiquette ; la fiche d'un joueur (à droite sur ordinateur, seule au téléphone).
  // Tout est calculé à partir des données qui existent déjà (joueurs, invitations, parties, enjeux) : rien de nouveau
  // n'est enregistré ici. Ajouter, importer, activer ou retirer des joueurs : « Gérer mes joueurs » (écran players).
  // =====================================================================
  function chargerGroupe() {
    if (S.grpCharge) return; S.grpCharge = true;
    Promise.all([
      Store.listBank().catch(() => S.bank), Store.listOffres().catch(() => S.offres || []),
      S.historyList ? Promise.resolve(S.historyList) : Store.listGames().catch(() => []),
      S.listesAccueil ? Promise.resolve(S.listesAccueil) : listerListes().catch(() => []),
    ]).then(([b, o, g, li]) => { S.bank = b || S.bank; S.offres = o; S.historyList = g; S.grpListes = li; S.grpCharge = false; S.grpT = Date.now(); if (S.view === 'groupe') render(); })
      .catch(() => { S.grpCharge = false; S.grpT = Date.now(); });
  }
  const tousMesJoueurs = () => { const vus = new Set(), out = []; [...(S.players || []), ...(S.bank || [])].forEach(p => { if (p && p.id && !vus.has(p.id)) { vus.add(p.id); out.push(p); } }); return out.sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr')); };

  // Les chiffres d'un joueur, tirés des invitations (réponses Oui / Non) et des parties
  function statsJoueur(p) {
    const n = L.norm(p.name || ''), debutAnnee = new Date(new Date().getFullYear(), 0, 1).getTime(), maintenant = Date.now();
    let invite = 0, oui = 0, annee = 0;
    (S.offres || []).filter(o => o.type !== 'liste' && monCoin(o)).forEach(o => {
      const r = offreReps(o).find(x => L.norm(x.name || '') === n), dansListe = (o.invites || []).some(x => L.norm(x) === n);
      (o.dates || []).filter(dt => dt < maintenant).forEach(dt => {
        if (!r && !dansListe) return; invite++;
        if (r && (r.dates || []).includes(dt)) { oui++; if (dt >= debutAnnee) annee++; }
      });
    });
    const parties = (S.historyList || []).filter(g => (g.players || []).some(x => L.norm(x.name || '') === n));
    const derniere = parties.reduce((m, g) => Math.max(m, g.createdAt || 0), 0);
    return { invite, oui, annee, presence: invite ? Math.round(100 * oui / invite) : null, derniere, nbParties: parties.length };
  }
  // Sa réponse à la prochaine ronde
  function reponseProchaine(p) {
    const r = mesRondes().find(x => monCoin(x.o)); if (!r) return null;
    const rep = offreReps(r.o).find(x => L.norm(x.name || '') === L.norm(p.name || ''));
    const e = !rep ? 'Pas encore répondu' : (rep.dates || []).includes(r.dt) ? 'Oui' : (rep.non || []).includes(r.dt) ? 'Non' : 'Pas encore répondu';
    const invite = rep || (r.o.invites || []).some(x => L.norm(x) === L.norm(p.name || ''));
    return { r, e: invite ? e : 'Pas invité' };
  }
  const jourCourtG = t => t ? new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : '—';
  const telDe = p => p.phone ? fmtPhone(p.phone) : p.phoneHint ? '••' + p.phoneHint : '';

  function vGroupe() {
    $('#barTitle').textContent = 'Groupe';
    document.body.classList.add('view-groupe');
    if (!canOrganize()) return '<section class="card"><h2>Groupe</h2><p class="note">Le Groupe est la liste des joueurs de l’organisateur : seul l’organisateur la voit.</p></section>';
    if (!S.grpT || Date.now() - S.grpT > 30000) chargerGroupe();
    const q = L.norm(S.grpQ || ''), tous = tousMesJoueurs();
    const liste = filtreEtiq(tous).filter(p => !q || L.norm(p.name || '').includes(q) || String(p.phone || '').includes(q.replace(/\D/g, '') || '¤'));
    const fiche = S.grpFiche && tous.find(p => p.id === S.grpFiche);
    const etroit = document.body.clientWidth < 900;
    if (fiche && etroit) return ficheJoueurHtml(fiche, true);
    const actifs = tous.filter(p => p.membre !== false).length;
    const tete = `<section class="grp-tete"><div><h2>Mes joueurs</h2><p class="note">${actifs} actif${actifs > 1 ? 's' : ''} · ${tous.length - actifs} inactif${tous.length - actifs > 1 ? 's' : ''}. Touchez un nom pour voir sa fiche.</p></div>
      <div class="row"><button class="btn small" type="button" data-grp-ajout>＋ Ajouter un joueur</button><button class="btn ghost small" type="button" data-grp-gerer>Gérer mes joueurs</button></div></section>
      <div class="grp-outils"><input id="grpQ" type="search" placeholder="Chercher un nom ou un numéro" value="${esc(S.grpQ || '')}" autocomplete="off">
        ${barreEtiquettesGroupe(tous)}</div>`;
    const ligne = p => { const s = statsJoueur(p);
      return `<tr data-grp-fiche="${esc(p.id)}" class="${fiche && fiche.id === p.id ? 'choisi' : ''}" tabindex="0"><td><b>${esc(p.name)}</b>${p.membre === false ? ' <small class="grp-inactif">inactif</small>' : ''}</td><td class="n">${esc(String(hcpJoueur(p) || '—').replace('.', ','))}</td><td>${esc(telDe(p) || '—')}</td><td>${etiqChips(p) || ''}</td><td class="n">${s.annee}</td><td class="n">${s.presence == null ? '—' : s.presence + ' %'}</td><td>${esc(jourCourtG(s.derniere))}</td></tr>`; };
    const carte = p => { const s = statsJoueur(p);
      return `<button class="item grp-item" type="button" data-grp-fiche="${esc(p.id)}"><div><b>${esc(p.name)}</b>${p.membre === false ? ' <small class="grp-inactif">inactif</small>' : ''}${etiqChips(p)}<span>${[hcpJoueur(p) ? 'Index ' + String(hcpJoueur(p)).replace('.', ',') : '', s.presence == null ? '' : 'présence ' + s.presence + ' %', s.derniere ? 'dernière sortie ' + jourCourtG(s.derniere) : ''].filter(Boolean).map(esc).join(' · ')}</span></div><span aria-hidden="true">›</span></button>`; };
    const vide = `<p class="note">${tous.length ? 'Aucun joueur ne correspond.' : 'Aucun joueur pour l’instant : touchez « Ajouter un joueur ».'}</p>`;
    const corps = etroit ? (liste.length ? `<div class="list">${liste.map(carte).join('')}</div>` : vide)
      : `<div class="grp-grille ${fiche ? 'avec-fiche' : ''}"><div class="card-scroll">${liste.length ? `<table class="grp-table"><thead><tr><th>Joueur</th><th class="n">Index</th><th>Cellulaire</th><th>Étiquettes</th><th class="n">Rondes ${new Date().getFullYear()}</th><th class="n">Présence</th><th>Dernière sortie</th></tr></thead><tbody>${liste.map(ligne).join('')}</tbody></table>` : `<div style="padding:12px">${vide}</div>`}</div>
        ${fiche ? ficheJoueurHtml(fiche, false) : ''}</div>`;
    return tete + corps + '<p class="note">Rondes : les dates passées où le joueur a dit Oui cette année. Présence : ses Oui sur les dates passées où il était invité.</p>';
  }

  // Les étiquettes (décision de Francois, 6 décembre 2026 : des étiquettes plutôt que des notes privées).
  // Elles existent déjà (commun/banque.js : liste dans le groupe, ids dans chaque joueur) ; ici on les crée et on les colle d'un toucher.
  const SUGGESTIONS_ETIQ = ['Habitué', 'Remplaçant', 'Nouveau', 'À relancer'];
  function barreEtiquettesGroupe(tous) {
    const l = etiquettes(), n = id => tous.filter(p => aEtiq(p, id)).length;
    return `<div class="chips grp-filtres">${l.length ? `<button class="chip ${S.filtreEtiq ? 'alt' : ''}" type="button" data-grp-filtre="">Tous <small>${tous.length}</small></button>${l.map(x => `<button class="chip ${S.filtreEtiq === x.id ? '' : 'alt'}" type="button" data-grp-filtre="${esc(x.id)}">${esc(x.nom)} <small>${n(x.id)}</small></button>`).join('')}` : ''}
      <button class="btn ghost small" type="button" data-etiqgerer>${l.length ? 'Gérer les étiquettes' : '＋ Créer une étiquette'}</button></div>
      ${l.length ? '' : `<p class="note grp-sugg">Suggestions : ${SUGGESTIONS_ETIQ.map(x => `<button class="linkbtn" type="button" data-grp-sugg="${esc(x)}">${esc(x)}</button>`).join(' · ')} <button class="btn small" type="button" data-grp-sugg="*">Créer les quatre</button></p>`}`;
  }
  async function collerEtiquette(pid, eid) {
    const p = tousMesJoueurs().find(x => x.id === pid); if (!p) return;
    const ids = aEtiq(p, eid) ? (p.etiquettes || []).filter(x => x !== eid) : (p.etiquettes || []).concat(eid);
    p.etiquettes = ids; render();   // tout de suite à l'écran
    try { await Store.majJoueur(pid, { etiquettes: ids }); S.players = await Store.listPlayers(); S.bank = await Store.listBank().catch(() => S.bank); render(); }
    catch (e) { toast('Impossible : ' + e.message); }
  }
  async function creerSuggestions(noms) {
    const l = etiquettes(), neuves = noms.filter(n => !l.some(x => L.norm(x.nom) === L.norm(n))).map((nom, k) => ({ id: 'e' + Date.now().toString(36) + k, nom }));
    if (!neuves.length) return;
    try { await enregistrerEtiquettes(l.concat(neuves)); toast(neuves.length > 1 ? 'Étiquettes créées.' : 'Étiquette créée.'); render(); } catch (e) { toast('Impossible : ' + e.message); }
  }

  function ficheJoueurHtml(p, seule) {
    const s = statsJoueur(p), rp = reponseProchaine(p), tel = telDe(p), n = L.norm(p.name || '');
    const enjeux = (S.grpListes || []).filter(x => !x.gagnant && (x.joueurs || []).some(y => L.norm(y) === n));
    const lignes = [
      ['Cellulaire', tel ? esc(tel) : 'Pas de numéro'],
      ['Compte', hasAccepted(p) ? 'Compte créé' : 'Pas encore de compte'],
      ['Index', esc(String(hcpJoueur(p) || '—').replace('.', ','))],
      ['Tertre habituel', esc(p.tertreDefaut || '—')],
      ['Statut', p.membre === false ? 'Inactif' : 'Actif'],
      ['Présence', s.presence == null ? 'Pas encore invité à une date passée' : `${s.presence} % (${s.oui} oui sur ${s.invite})`],
      ['Parties jouées', String(s.nbParties)],
      ['Dernière sortie', esc(jourCourtG(s.derniere))],
      ['Prochaine ronde', rp ? `${esc(fmtDate(rp.r.dt, rp.r.o))} : <b>${esc(rp.e)}</b>` : 'Aucune ronde à venir'],
      ['Enjeux en cours', enjeux.length ? enjeux.map(x => esc(x.nom)).join(', ') : 'Aucun'],
    ];
    return `<section class="card grp-fiche">${seule ? '<button class="linkbtn" type="button" data-grp-fiche="">‹ Tous mes joueurs</button>' : ''}
      <div class="grp-fiche-h"><h2>${esc(p.name)}</h2>${seule ? '' : '<button class="btn ghost small" type="button" data-grp-fiche="" aria-label="Fermer la fiche">✕</button>'}</div>
      <div class="grp-etiq-fiche"><small>Étiquettes</small><div class="chips">${etiquettes().map(x => `<button type="button" class="chip ${aEtiq(p, x.id) ? '' : 'alt'}" aria-pressed="${aEtiq(p, x.id)}" data-grp-etiq="${esc(p.id)}|${esc(x.id)}">${aEtiq(p, x.id) ? '✓ ' : ''}${esc(x.nom)}</button>`).join('')}<button type="button" class="chip alt" data-etiqgerer>＋ Étiquette</button></div></div>
      <dl class="ronde-fiche">${lignes.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      <div class="row">${p.phone ? `<button class="btn small" type="button" data-grp-texto="${esc(p.id)}">Texto</button>` : `<button class="btn small" type="button" data-grp-gerer>Ajouter son numéro</button>`}
        ${p.phone && !hasAccepted(p) ? `<button class="btn ghost small" type="button" data-relancer="${esc(p.id)}">Relancer l’invitation</button>` : ''}
        ${rp && rp.e !== 'Oui' && rp.e !== 'Non' ? `<button class="btn ghost small" type="button" data-accueil-ronde="${esc(rp.r.o.id + '|' + rp.r.dt)}|invites">Voir la ronde</button>` : ''}</div></section>`;
  }

  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'groupe') return;
    const f = e.target.closest('[data-grp-fiche]'); if (f) { S.grpFiche = f.dataset.grpFiche || null; render(); if (document.body.clientWidth < 900) window.scrollTo(0, 0); return; }
    const fl = e.target.closest('[data-grp-filtre]'); if (fl) { S.filtreEtiq = fl.dataset.grpFiltre; render(); return; }
    const ce = e.target.closest('[data-grp-etiq]'); if (ce) { const [pid, eid] = ce.dataset.grpEtiq.split('|'); collerEtiquette(pid, eid); return; }
    const sg = e.target.closest('[data-grp-sugg]'); if (sg) { creerSuggestions(sg.dataset.grpSugg === '*' ? SUGGESTIONS_ETIQ : [sg.dataset.grpSugg]); return; }
    if (e.target.closest('[data-grp-ajout]')) { ajoutJoueurSheet(); return; }
    if (e.target.closest('[data-grp-gerer]')) { go('players', { pMode: 'banque' }); return; }
    const t = e.target.closest('[data-grp-texto]'); if (t) { const p = tousMesJoueurs().find(x => x.id === t.dataset.grpTexto); if (p && p.phone) openSmsApp([String(p.phone).replace(/\D/g, '')], `Salut ${String(p.name).split(' ')[0]}! `); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && S.view === 'groupe' && e.target.closest && e.target.closest('tr[data-grp-fiche]')) e.target.click(); });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'grpQ') { S.grpQ = e.target.value; const pos = e.target.selectionStart; render(); const i = $('#grpQ'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { } } } });
