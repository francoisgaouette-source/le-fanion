  // =====================================================================
  // La page du groupe (demande de Francois, 2 décembre 2026 : « quand je clique sur groupe, je dois voir le groupe »).
  // Ouverte par le nom du groupe dans le menu de gauche : ses membres, ses parties en cours et les dernières jouées,
  // et les raccourcis (gérer les joueurs, organiser une partie). Un autre groupe : on change de groupe, puis on arrive ici.
  // =====================================================================
  function vGroupe() {
    $('#barTitle').textContent = groupName();
    if (S.groupeParties == null && !S.groupeChargement) {
      S.groupeChargement = true;
      Store.listGames().then(l => { S.groupeParties = l; S.groupeChargement = false; if (S.view === 'groupe') render(); }).catch(() => { S.groupeParties = []; S.groupeChargement = false; });
    }
    const g = curGroup(), membres = (S.players || []).slice().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    const role = p => p.id === ownerId() ? 'Propriétaire' : (g.organizers || []).includes(p.id) ? 'Organisateur' : '';
    const parties = S.groupeParties || [], enCours = parties.filter(x => x.status !== 'terminée'), finies = parties.filter(x => x.status === 'terminée').slice(0, 5);
    const date = x => new Date(x.createdAt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long' });
    const ligne = x => `<button type="button" class="item" data-groupe-partie="${esc(x.id)}"><b>${esc(date(x))} · ${esc((x.course || {}).name || '')}</b><span>${x.players.map(p => esc(p.name.split(' ')[0])).join(', ')}</span></button>`;
    return `<section class="card groupe-tete"><h2>${esc(g.name || groupName())}</h2>
        <p class="note">${membres.length} membre${membres.length > 1 ? 's' : ''}${ownerId() ? ' · propriétaire : ' + esc(((membres.find(p => p.id === ownerId()) || {}).name) || '—') : ''}</p>
        <div class="row">${canOrganize() ? '<button class="btn small" type="button" data-groupe-go="quatuors">Organiser une partie</button>' : ''}<button class="btn ghost small" type="button" data-groupe-go="players">${isProprio() ? 'Gérer les joueurs' : 'Voir les joueurs'}</button></div></section>
      <section class="card"><h2>Les membres</h2>
        ${membres.length ? `<ul class="groupe-membres">${membres.map(p => `<li><b>${esc(p.name)}</b>${role(p) ? `<span class="groupe-role">${role(p)}</span>` : ''}${hasAccepted(p) ? '' : '<span class="note">en attente</span>'}</li>`).join('')}</ul>` : '<p class="note">Personne encore. Invite des joueurs avec « Gérer les joueurs ».</p>'}</section>
      <section class="card"><h2>Parties en cours</h2>
        ${S.groupeParties == null ? '<p class="note">Chargement…</p>' : enCours.length ? `<div class="list">${enCours.map(ligne).join('')}</div>` : '<p class="note">Aucune partie en cours.</p>'}</section>
      <section class="card"><h2>Dernières parties</h2>
        ${S.groupeParties == null ? '<p class="note">Chargement…</p>' : finies.length ? `<div class="list">${finies.map(ligne).join('')}</div><button class="linkbtn" type="button" data-groupe-go="history">Voir tous les résultats</button>` : '<p class="note">Aucune partie terminée.</p>'}</section>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || S.view !== 'groupe') return;
    const p = e.target.closest('[data-groupe-partie]'); if (p) { openGame(p.dataset.groupePartie); return; }
    const b = e.target.closest('[data-groupe-go]'); if (b) go(b.dataset.groupeGo, b.dataset.groupeGo === 'players' ? { pMode: 'banque' } : b.dataset.groupeGo === 'history' ? { histTab: 'parties' } : {});
  });
