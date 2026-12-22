  // =====================================================================
  // Enjeux (anciennement Organiser > Listes ; nouveau nom et quatre sortes : décisions de Francois, 6 décembre 2026).
  // Un enjeu : chaque joueur s'engage pour un montant ; le gagnant prend la cagnotte : chacun des autres lui doit le montant
  // (dans « Mes comptes »). Quatre sortes (data.sorte) : 'saison', 'trou' (trou d'un coup, la sorte d'origine : une ancienne
  // liste sans sorte en est une), 'competition' (data.competition : { id, nom }), 'partie' (data.partie : { id, nom }).
  // Seul le trou d'un coup est trouvé tout seul dans les cartes ; les autres gagnants sont déclarés par l'organisateur.
  // Onglets En cours / Terminés : un enjeu est terminé quand son gagnant est déclaré (ou trouvé).
  // ---------------------------------------------------------------------
  // À l'origine (4 décembre 2026) : la cagnotte du trou d'un coup.
  // Au début de l'année, chaque joueur de la liste s'engage pour un montant (50 $). Le premier de la liste qui réussit
  // un trou d'un coup gagne : chacun des autres lui doit le montant, et ça s'ajoute à « Mes comptes » (Interac, puis Réglé).
  // On paie seulement s'il y a un trou d'un coup : sans trou d'un coup dans l'année, personne ne doit rien.
  // Rangée dans la table offres (type: 'liste') : les joueurs du groupe la lisent comme une invitation ; offreVisible
  // (organiser.js) la garde hors des listes d'invitations.
  // Le trou d'un coup est trouvé dans les cartes de pointage (un 1 sur un trou) ou déclaré par l'organisateur.
  // =====================================================================
  const anneeCourante = () => new Date().getFullYear();
  const SORTES_ENJEU = {
    saison: { nom: 'La saison', etiquette: 'Saison', regle: 'Chaque joueur met le montant. Le gagnant de la saison (ex. meilleur net) prend la cagnotte à la fin de l’année.', attente: 'Se règle à la fin de la saison.', declarer: 'Déclarer le gagnant de la saison' },
    trou: { nom: 'Trou d’un coup', etiquette: 'Trou d’un coup', regle: 'Chaque joueur s’engage pour le montant ; le premier qui réussit un trou d’un coup dans l’année gagne : chacun des autres lui doit le montant. Sans trou d’un coup, personne ne doit rien.', attente: 'Personne encore. Le premier trou d’un coup inscrit sur une carte de pointage est trouvé tout seul.', declarer: 'Déclarer un trou d’un coup' },
    competition: { nom: 'Une compétition', etiquette: 'Compétition', regle: 'Chaque joueur met le montant. Le gagnant de la compétition choisie prend la cagnotte quand elle se termine.', attente: 'Se règle à la fin de la compétition.', declarer: 'Déclarer le gagnant' },
    partie: { nom: 'Une partie', etiquette: 'Partie', regle: 'Chaque joueur met le montant. Le gagnant de la partie choisie prend la cagnotte.', attente: 'Se règle à la fin de la partie.', declarer: 'Déclarer le gagnant' },
  };
  const sorteDe = x => SORTES_ENJEU[x.sorte] ? x.sorte : 'trou';
  // Ce que vise l'enjeu, en petites capitales au-dessus du nom
  const porteeEnjeu = x => { const k = sorteDe(x);
    return k === 'competition' ? `Compétition · ${(x.competition || {}).nom || ''}` : k === 'partie' ? `Partie · ${(x.partie || {}).nom || ''}` : `${SORTES_ENJEU[k].etiquette} · ${x.annee || ''}`; };
  // Les parties qu'un enjeu peut viser : celles qui ne sont pas terminées
  const libellePartie = g => `${new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' })} · ${court((g.course || {}).name || '')}`;
  async function listerListes() {
    if (Store.mode === 'cloud') {
      try {
        let q = Store.sb.from('offres').select('id, group_id, data').eq('data->>type', 'liste'); if (!SG()) q = q.eq('group_id', Store.gid);
        const r = await q; if (r.error) throw r.error;
        return (r.data || []).map(x => ({ ...(x.data || {}), id: x.id, groupId: x.group_id }));
      } catch (e) { return []; }
    }
    return Object.values(ls.get('pelland.offres', {})).filter(o => o.type === 'liste');
  }
  // Le premier trou d'un coup d'un joueur de la liste, dans les parties de l'année
  function trouDunCoup(liste, games) {
    const debut = new Date(liste.annee, 0, 1).getTime(), fin = new Date(liste.annee + 1, 0, 1).getTime(), noms = joueursPari(liste).map(L.norm);
    let best = null;
    (games || []).forEach(g => {
      const t = g.createdAt || 0; if (t < debut || t >= fin) return;
      let h0, h1; try { [h0, h1] = L.holeRange(g); } catch (e) { return; }
      (g.players || []).forEach((p, i) => {
        if (!noms.includes(L.norm(p.name || ''))) return;
        for (let h = h0; h <= h1; h++) if (L.getScore(g, h, i) === 1 && (!best || t < best.quand))
          best = { nom: p.name, quand: t, ou: `${court((g.course || {}).name)}, trou ${h}`, partie: g.id };
      });
    });
    return best;
  }
  // Un pari est une invitation (Francois, 8 décembre 2026) : chaque joueur reçoit l'invitation et accepte (ou refuse) ;
  // seuls ceux qui ont accepté sont dans la cagnotte. Les paris d'avant (sans « invitation ») : tout le monde est dedans.
  const repPari = (x, n) => Object.keys(x).filter(k => k.startsWith('acc_')).map(k => x[k]).find(r => r && L.norm(r.name || '') === L.norm(n));
  const etatPari = (x, n) => { if (!x.invitation) return 'oui'; const r = repPari(x, n); return !r ? 'attente' : r.oui ? 'oui' : 'non'; };
  const joueursPari = x => (x.joueurs || []).filter(n => etatPari(x, n) === 'oui');
  const cagnotte = x => joueursPari(x).length * (+x.montant || 0);
  // Charge les listes ; un trou d'un coup trouvé dans les cartes est gardé tout de suite dans la liste (le premier trouvé reste)
  async function chargerListes(games) {
    const [l, g] = await Promise.all([listerListes(), games ? Promise.resolve(games) : Store.listGames().catch(() => [])]);
    for (const x of l) {
      if (x.gagnant || sorteDe(x) !== 'trou') continue;
      const t = trouDunCoup(x, g); if (!t) continue;
      x.gagnant = t;
      try {
        await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: t }, true);
        Push.notify({ title: `Trou d’un coup de ${t.nom} !`, body: `${t.ou}. ${t.nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
          playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
      } catch (e) { }
    }
    return l.sort((a, b) => (b.annee - a.annee) || ((b.createdAt || 0) - (a.createdAt || 0)));
  }
  // Les dettes des cagnottes gagnées : chacun des autres joueurs de la liste doit le montant au gagnant.
  // Une entrée par enjeu, de la même forme qu'une partie pour « Qui doit quoi » (groupesComptes, profil.js) : les noms,
  // les dettes en cents (i paie j), la date. Le gagnant est reconnu à son nom exact (cleNom), sinon au nom sans accents
  // s'il n'y a qu'un joueur possible ; deux joueurs possibles (deux « Luc ») : ambigu, rien ne compte (homonymes, 22 décembre 2026).
  function dettesListes(listes) {
    return (listes || []).filter(x => x.gagnant).map(x => {
      const noms = joueursPari(x).slice(), g = x.gagnant.nom || '', c = Math.round((+x.montant || 0) * 100), places = noms.map((n, k) => k);
      let w = places.filter(k => cleNom(noms[k]) === cleNom(g));
      if (!w.length) w = places.filter(k => L.norm(noms[k]) === L.norm(g));
      const e = { id: 'l' + x.id, groupe: x.groupId || null, nom: x.nom || '', noms, quand: x.gagnant.quand || 0, dettes: [] };
      if (w.length > 1) return { ...e, ambigu: true };
      if (!w.length) { noms.push(g); w = [noms.length - 1]; }
      if (c > 0) noms.forEach((n, k) => { if (k !== w[0]) e.dettes.push({ de: n, a: g, i: k, j: w[0], c, m: c / 100 }); });
      return e;
    });
  }

  // ---------- L'écran Enjeux (organisateur : créer, déclarer ; participant : ceux dont il fait partie) ----------
  function vListes() {
    const org = canOrganize();
    // Comme la maquette : sur ordinateur, la barre du haut dit l'onglet ouvert (au téléphone, les onglets sont dans la page)
    $('#barTitle').textContent = matchMedia('(min-width: 1100px)').matches ? 'Pari · ' + ((S.liTab || 'encours') === 'termines' ? 'Terminé' : 'En cours') : 'Pari';
    if (S.listes == null) { if (!S.listesCharge) { S.listesCharge = true; chargerListes().then(l => { S.listes = l; S.listesCharge = false; if (S.view === 'listes') render(); }); } return '<p class="note">Chargement…</p>'; }
    const f = S.listeDraft, tab = S.liTab || 'encours';
    // L'organisateur voit ceux de son coin ; un participant, ceux dont il fait partie
    const vus = S.listes.filter(x => org ? (!x.groupId || x.groupId === Store.gid) : (x.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(x.groupId))));
    const n = k => vus.filter(x => k === 'termines' ? !!x.gagnant : !x.gagnant).length;
    const form = !f || !org ? '' : formEnjeu(f);
    // Comme la ronde (Francois, 8 décembre 2026) : un pari s'ouvre sur sa propre page
    if (!form && S.liSel) { const x = vus.find(y => y.id === S.liSel); if (x) return pariHtml(x, org); S.liSel = null; }
    const carte = x => {
      const conf = S.liConfirme === x.id, k = sorteDe(x), so = SORTES_ENJEU[k];
      const gagne = x.gagnant ? (k === 'trou'
        ? `⛳ <b>${esc(x.gagnant.nom)}</b> a réussi un trou d’un coup${x.gagnant.ou ? ` (${esc(x.gagnant.ou)})` : ''}, ${esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }))}.`
        : `🏆 <b>${esc(x.gagnant.nom)}</b> gagne${x.gagnant.quand ? `, ${esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }))}` : ''}.`) + ` Cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)} (dans « Mes comptes »).` : '';
      return `<section class="card li-carte"><span class="regle-n">${esc(porteeEnjeu(x))}</span><h2>${esc(x.nom)}</h2>
        <p class="li-pot"><b>${fmt$(cagnotte(x))}</b> · ${(x.joueurs || []).length} joueur${(x.joueurs || []).length > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}</p>
        ${x.gagnant ? `<div class="li-gagnant">${gagne}</div>` : `<p class="note">${so.attente}</p>`}
        <p class="note">${esc((x.joueurs || []).join(', '))}</p>
        ${!org ? '' : `<div class="row li-actions">${x.gagnant ? `<button class="btn ghost small" type="button" data-li-annulerg="${esc(x.id)}">${S.liAnnG === x.id ? 'Confirmer ?' : 'Annuler'}</button>`
          : `<button class="btn small" type="button" data-li-declarer="${esc(x.id)}">${so.declarer}</button>`}
          <button class="btn ghost small" type="button" data-li-modifier="${esc(x.id)}">Modifier</button>
          <button class="btn ghost small" type="button" data-li-effacer="${esc(x.id)}">${conf ? 'Confirmer ?' : 'Effacer'}</button></div>`}</section>`;
    };
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête, ma bande, puis En cours et Terminés en colonnes
    $('#barTitle').textContent = 'Pari';
    const enCours = vus.filter(x => !x.gagnant), finis = vus.filter(x => !!x.gagnant);
    const moi = L.norm(monNomDans() || ls.get('pelland.me', '') || ''), miens = enCours.filter(x => (x.joueurs || []).some(n => L.norm(n) === moi));
    const enJeu = enCours.reduce((t, x) => t + cagnotte(x), 0), gagnes = finis.filter(x => L.norm(x.gagnant.nom || '') === moi).length;
    const carteMr = x => { const k = sorteDe(x), so = SORTES_ENJEU[k], conf = S.liConfirme === x.id, j = joueursPari(x), att = (x.joueurs || []).filter(n => etatPari(x, n) === 'attente'), monEtat = etatPari(x, monNomDans(x.groupId) || '');
      return `<div class="mr-carte mr-enjeu" role="button" tabindex="0" data-li-ouvrir="${esc(x.id)}"><div class="mr-date ${x.gagnant ? 'gris' : 'orange'} mr-tuile-montant"><span class="j">${esc(fmt$(cagnotte(x)).replace(/\s?\$$/, ''))}</span><span class="m">$ en jeu</span></div><span class="mr-corps"><b>${esc(x.nom)}</b><span class="mr-h">${esc(porteeEnjeu(x))} · ${j.length} joueur${j.length > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}${att.length ? ` · ${att.length} sans réponse` : ''}</span>
        <span class="mr-rang"><span class="mr-avs">${mrAvs(j)}</span></span>
        <span class="mr-bas">${x.gagnant ? `<span class="mr-gagnant">${k === 'trou' ? '⛳' : '🏆'} <b>${esc(x.gagnant.nom)}</b>${x.gagnant.quand ? ' · ' + esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' })) : ''}</span>` : `<span class="mr-note">${so.attente}</span>`}</span>
        <span class="mr-fin">${!x.gagnant && monEtat === 'attente' ? boutonsPari(x) : '<span class="mr-poursuivre">Voir le pari ›</span>'}</span></span></div>`; };
    return mrTete('Pari', 'La saison, un trou d’un coup, une compétition ou une partie : chacun met le montant, le gagnant prend la cagnotte.' + (org ? '' : ' Seul l’organisateur crée un pari.'),
        `${f ? '' : org ? '<button class="btn mr-creer" type="button" data-li-nouvelle>＋ Créer</button>' : boutonOrg('＋ Créer', 'mr-creer')}`)
      + (form ? form + '' : '')
      + (form ? '' : sectionParis(enCours, enJeu, gagnes)   // les invitations au pari restent dans Pari, avec J’accepte / Non merci (Francois, 8 décembre 2026)
      + mrCols([
        { k: 'encours', titre: 'En cours', couleur: 'var(--orange)', n: enCours.length, html: enCours.map(carteMr).join(''), vide: org ? 'Aucun pari en cours. Touchez « Créer un pari ».' : 'Aucun pari en cours pour vous.' },
        { k: 'termines', titre: 'Terminé', couleur: '#9aa69e', n: finis.length, html: finis.map(carteMr).join(''), vide: 'Un pari passe ici quand son gagnant est déclaré.' },
      ])
      // L'ancien Argent est maintenant dans Paris (Francois, 7 décembre 2026) : les gains de chacun et qui doit quoi à qui
      + `<h2 class="li-argent-titre">Les comptes du 19e</h2><div class="li-argent">${argentSections()}</div>`);
  }
  // Mes invitations au pari : la même bande que Ronde et Compétition, une carte par pari en cours dont je fais partie
  function sectionParis(enCours, enJeu, gagnes) {
    const nom = monNomDans() || ls.get('pelland.me', '') || 'Moi', moiDans = x => L.norm(monNomDans(x.groupId) || '');
    const inv = enCours.filter(x => (x.joueurs || []).some(n => L.norm(n) === moiDans(x)))
      .map(x => ({ x, rep: etatPari(x, monNomDans(x.groupId) || '') })).sort((a, b) => (a.rep !== 'attente') - (b.rep !== 'attente'));
    const n = k => inv.filter(y => y.rep === k).length;
    const carte = ({ x, rep }) => { const autres = joueursPari(x).filter(m => L.norm(m) !== moiDans(x)), mise = fmt$(+x.montant || 0);
      const txt = `<div class="mr-inv-txt" role="button" tabindex="0" data-li-ouvrir="${esc(x.id)}"><span class="q">${rep === 'attente' ? 'À répondre · ' : ''}${esc(porteeEnjeu(x))} · ${mise} chacun</span><b>${esc(x.nom)}</b><small>${autres.length ? `${autres.length} ${autres.length > 1 ? 'sont' : 'est'} dans le pari · ${fmt$(cagnotte(x))} en jeu` : 'Personne n’a encore accepté'}</small></div>`;
      if (rep === 'attente') return `<div class="mr-inv urgent">${txt}${boutonsPari(x)}</div>`;
      return `<div class="mr-inv">${txt}<span class="mr-etiq ${rep === 'oui' ? 'oui' : 'non'}">${rep === 'oui' ? 'J’y suis' : 'Je passe'}</span></div>`; };
    return `<section class="mr-moi"><div class="mr-moi-tete"><span class="mr-av" style="background:var(--orange)">${esc(mrInitiales(nom))}</span><div><h2>${esc(nom)}</h2><small>Mes invitations aux paris</small></div>
      <div class="mr-cpts"><span class="mr-cpt ${n('attente') ? 'chaud' : ''}"><b>${n('attente')}</b> à répondre</span><span class="mr-cpt"><b>${n('oui')}</b> j’y suis</span><span class="mr-cpt"><b>${esc(fmt$(enJeu))}</b> en jeu</span><span class="mr-cpt"><b>${gagnes}</b> gagné${gagnes > 1 ? 's' : ''}</span></div></div>
      ${inv.length ? `<div class="mr-moi-grille">${inv.slice(0, 6).map(carte).join('')}</div>` : '<p class="mr-vide">Aucune invitation à un pari. Quand un organisateur vous invite, elle apparaît ici.</p>'}</section>`;
  }
  const boutonsPari = x => `<span class="row pari-rep"><button class="btn small" type="button" data-pari-rep="${esc(x.id)}|1">J’accepte</button><button class="btn ghost small" type="button" data-pari-rep="${esc(x.id)}|0">Refuser</button></span>`;
  // Le joueur accepte ou refuse le pari : sa réponse est rangée dans le pari (acc_<joueur>), comme les réponses aux rondes
  async function repondrePari(x, oui) {
    const me = monNomDans(x.groupId); if (!me) return toast('Connectez-vous d’abord.');
    const key = 'acc_' + presKey(me), r = { name: me, oui, at: Date.now() };
    try { await Store.saveOffre({ id: x.id, groupId: x.groupId, [key]: r }, true); x[key] = r; toast(oui ? 'C’est noté : vous êtes dans le pari.' : 'C’est noté : vous n’êtes pas dans ce pari.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pari-rep]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const [id, oui] = b.dataset.pariRep.split('|'), x = [...(S.listes || []), ...(S.listesAccueil || [])].find(y => y.id === id);
    if (x) { b.disabled = true; repondrePari(x, oui === '1'); }
  }, true);
  // La page d'un pari : même présentation que la page d'une ronde (en-tête, puis les joueurs au style de Mes joueurs, puis les actions)
  // Pari en cours : qui a dit oui, qui a dit non, qui n'a pas répondu (trois listes, avec le compte)
  function reponsesPari(x) {
    const j = x.joueurs || [], par = e => j.filter(n => etatPari(x, n) === e);
    const bloc = (e, titre, pas) => { const l = par(e); return `<div class="pari-rep pari-rep-${e}"><h3>${titre} <span>${l.length}</span></h3>${l.length
      ? `<ul>${l.map(n => `<li><b>${esc(n)}</b>${pas}</li>`).join('')}</ul>` : '<p class="note">Personne.</p>'}</div>`; };
    return `<div class="org-invites pari-reps">${bloc('oui', '✅ Ont dit oui', '<span class="pl-st ok">Oui</span>')}${bloc('non', '❌ Ont dit non', '<span class="pl-st notif-bad">Non</span>')}${bloc('attente', '⏳ Pas encore répondu', '<span class="pl-st wait">En attente</span>')}</div>`;
  }
  function pariHtml(x, org) {
    const k = sorteDe(x), so = SORTES_ENJEU[k], j = x.joueurs || [], conf = S.liConfirme === x.id, g = x.gagnant, gn = g ? L.norm(g.nom || '') : '', nP = joueursPari(x).length, monEtat = etatPari(x, monNomDans(x.groupId) || '');
    const quand = q => esc(new Date(q).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }));
    const pastille = n => etatPari(x, n) === 'attente' ? '<span class="pl-st wait">Invitation envoyée</span>' : etatPari(x, n) === 'non' ? '<span class="pl-st notif-bad">Refusé</span>' : g ? (L.norm(n) === gn ? `<span class="pl-st ok">${k === 'trou' ? '⛳' : '🏆'} Gagnant</span>` : `<span class="pl-st wait">Doit ${fmt$(+x.montant || 0)}</span>`) : `<span class="pl-st none">${fmt$(+x.montant || 0)}</span>`;
    $('#barTitle').textContent = 'Pari ' + (g ? 'terminé' : 'en cours');   // le même mot que le titre de la page : pas de titre en double
    return `<section class="ronde-tete"><div><h2>Pari ${g ? 'terminé' : 'en cours'}</h2>
        <p class="ronde-infos"><span>🎯 ${esc(x.nom)} · ${esc(porteeEnjeu(x))}</span><span>💰 ${fmt$(cagnotte(x))} en jeu</span><span>👥 ${nP} joueur${nP > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}</span><span class="org-prep ${g ? 'fini' : ''}">${g ? 'Terminé' : 'En cours'}</span></p></div></section>
      <section class="card"><h2>Joueur</h2>
        <p class="note">${g ? `${k === 'trou' ? '⛳' : '🏆'} <b>${esc(g.nom)}</b> ${k === 'trou' ? 'a réussi un trou d’un coup' : 'gagne'}${g.ou ? ` (${esc(g.ou)})` : ''}${g.quand ? ', ' + quand(g.quand) : ''}. Chacun des autres lui doit ${fmt$(+x.montant || 0)} (dans « Mes comptes », plus bas dans Pari).` : so.attente}</p>
        ${!g && monEtat === 'attente' ? `<div class="pari-invit"><p><b>Vous êtes invité à ce pari</b> : ${fmt$(+x.montant || 0)} chacun, le gagnant prend la cagnotte. Acceptez-vous?</p>${boutonsPari(x)}</div>` : ''}
        ${x.invitation ? `<p class="note">Chaque joueur reçoit une invitation et accepte le pari : seuls ceux qui acceptent sont dans la cagnotte.</p>` : ''}
        ${!g && x.invitation ? reponsesPari(x) : `<div class="org-invites"><ul>${j.map(n => `<li><b>${esc(n)}</b>${pastille(n)}</li>`).join('')}</ul></div>`}
        ${!org ? '' : `<div class="row">${g ? `<button class="btn ghost small" type="button" data-li-annulerg="${esc(x.id)}">${S.liAnnG === x.id ? 'Confirmer ?' : 'Annuler'}</button>`
          : `<button class="btn small" type="button" data-li-declarer="${esc(x.id)}">${so.declarer}</button>`}<button class="btn ghost small" type="button" data-li-modifier="${esc(x.id)}">Modifier</button><button class="btn ghost small" type="button" data-li-effacer="${esc(x.id)}">${conf ? 'Confirmer ?' : 'Effacer'}</button></div>`}</section>`;
  }
  // Le formulaire « Créer un enjeu » (ou le modifier)
  function formEnjeu(f) {
    const k = SORTES_ENJEU[f.sorte] ? f.sorte : 'trou', so = SORTES_ENJEU[k];
    const comps = (S.compList || []).filter(c => c.name), parties = (S.historyList || []).filter(g => g.status !== 'terminée');
    if (k === 'competition' && S.compList == null && !S.liCompCharge) { S.liCompCharge = true; Store.listComps().then(l => { S.compList = l; S.liCompCharge = false; if (S.view === 'listes') render(); }).catch(() => { S.liCompCharge = false; }); }
    if (k === 'partie' && S.historyList == null && !S.liPartiesCharge) { S.liPartiesCharge = true; Store.listGames().then(l => { S.historyList = l; S.liPartiesCharge = false; if (S.view === 'listes') render(); }).catch(() => { S.liPartiesCharge = false; }); }
    const vise = k === 'competition'
      ? `<label>La compétition<select id="liComp">${comps.length ? comps.map(c => `<option value="${esc(c.id)}" ${(f.competition || {}).id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('') : '<option value="">— Aucune compétition —</option>'}</select></label>`
      : k === 'partie'
        ? `<label>La partie<select id="liPartie">${parties.length ? parties.map(g => `<option value="${esc(g.id)}" ${(f.partie || {}).id === g.id ? 'selected' : ''}>${esc(libellePartie(g))}</option>`).join('') : '<option value="">— Aucune partie en cours —</option>'}</select></label>`
        : `<label>Année<input id="liAnnee" type="text" inputmode="numeric" value="${esc(String(f.annee))}"></label>`;
    // Même allure que « Nouvelle invitation » de la ronde (demande de Francois, 8 décembre 2026)
    const sous = { saison: 'Gagnant de l’année', trou: 'Le premier qui le réussit', competition: 'Le gagnant de la compétition', partie: 'Le gagnant de la partie' };
    const tous = f.joueurs.length === (S.players || []).length;
    return `<section class="card org-form li-form"><h2>${f.id ? 'Modifier le pari' : 'Nouveau pari'}</h2>
      <div class="lbl">On parie sur</div>
      <div class="seg holes-seg li-sortes">${Object.entries(SORTES_ENJEU).map(([c, x]) => `<button type="button" aria-pressed="${k === c}" data-li-sorte="${c}"><b>${x.nom}</b><small>${sous[c] || ''}</small></button>`).join('')}</div>
      <p class="note">${so.regle}</p>
      <label>Nom du pari<input id="liNom" type="text" value="${esc(f.nom)}"></label>
      <div class="org-2">${vise}<label>Montant par joueur ($)<input id="liMontant" type="text" inputmode="decimal" value="${esc(String(f.montant))}"></label></div>
      ${k === 'competition' && !comps.length && S.compList != null ? '<p class="note">Aucune compétition pour l’instant : créez-la d’abord (Compétition › Créer une compétition).</p>' : ''}
      ${k === 'partie' && !parties.length && S.historyList != null ? '<p class="note">Aucune partie en cours : le pari d’une partie se crée une fois la partie commencée.</p>' : ''}
      <div class="lbl">Qui inviter (${f.joueurs.length}) · <button class="linkbtn" type="button" data-li-tous>${tous ? 'Décocher' : 'Cocher'}</button></div>
      <div class="org-invites li-invites"><ul>${(S.players || []).map(p => { const on = f.joueurs.some(n => L.norm(n) === L.norm(p.name)); return `<li><label class="li-j"><input type="checkbox" data-li-j="${esc(p.name)}" ${on ? 'checked' : ''}> <b>${esc(p.name)}</b></label>${on ? '<span class="pl-st ok">Invité</span>' : ''}</li>`; }).join('') || '<li class="note">Aucun joueur pour l’instant.</li>'}</ul></div>
      <p class="note">Chacun reçoit une invitation et accepte (ou refuse) le pari. Cagnotte si tous acceptent : <b>${fmt$(f.joueurs.length * (+String(f.montant).replace(',', '.') || 0))}</b>.</p>
      <div class="row"><button class="btn sms-btn" type="button" data-li-enreg>${f.id ? 'Enregistrer' : 'Envoyer'}</button><button class="btn ghost small" type="button" data-li-annuler>Annuler</button></div></section>`;
  }
  function lireListe() {
    const f = S.listeDraft; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#liNom') != null) f.nom = v('#liNom'); if (v('#liMontant') != null) f.montant = v('#liMontant'); if (v('#liAnnee') != null) f.annee = v('#liAnnee');
    const c = $('#liComp'); if (c && c.value) { const x = (S.compList || []).find(y => y.id === c.value); if (x) f.competition = { id: x.id, nom: x.name }; }
    const pa = $('#liPartie'); if (pa && pa.value) { const g = (S.historyList || []).find(y => y.id === pa.value); if (g) f.partie = { id: g.id, nom: libellePartie(g) }; }
  }
  async function enregistrerListe() {
    lireListe(); const f = S.listeDraft; if (!f) return;
    const k = SORTES_ENJEU[f.sorte] ? f.sorte : 'trou', montant = +String(f.montant).replace(',', '.'), anneeSaisie = parseInt(f.annee, 10) || anneeCourante(), anNom = +((String(f.nom || '').match(/(20\d\d)/) || [])[1] || 0);
    // « Trou d’un coup 2027 » avec l’année laissée à celle de cette année : l’année du nom l’emporte
    const annee = anNom && anNom !== anneeSaisie && anneeSaisie === anneeCourante() ? anNom : anneeSaisie;
    if (!f.nom.trim()) return toast('Écris un nom.'); if (!(montant > 0)) return toast('Le montant doit être plus grand que 0.');
    if ((k === 'trou' || k === 'saison') && !(annee >= 2020 && annee <= 2100)) return toast('L’année n’est pas bonne.');
    if (k === 'competition' && !(f.competition || {}).id) return toast('Choisis la compétition.');
    if (k === 'partie' && !(f.partie || {}).id) return toast('Choisis la partie.');
    if (f.joueurs.length < 2) return toast('Coche au moins 2 joueurs.');
    const x = { id: f.id || 'li' + Date.now().toString(36), groupId: Store.gid, type: 'liste', sorte: k, ...(k === 'trou' ? { defi: 'trou-d-un-coup' } : {}), nom: f.nom.trim(), montant, annee,
      competition: k === 'competition' ? f.competition : null, partie: k === 'partie' ? f.partie : null, joueurs: f.joueurs, by: Store.nom || '', createdAt: f.createdAt || Date.now() };
    // Un nouveau pari est une invitation : celui qui le crée y est d'office (s'il joue), les autres reçoivent l'invitation
    const avant = f.id ? (S.listes || []).find(y => y.id === f.id) : null, me = monNomDans() || '';
    if (!avant) { x.invitation = true; if (me && f.joueurs.some(n => L.norm(n) === L.norm(me))) x['acc_' + presKey(me)] = { name: me, oui: true, at: Date.now() }; }
    const nouveaux = (avant && !avant.invitation) ? [] : f.joueurs.filter(n => L.norm(n) !== L.norm(me) && !(avant && (avant.joueurs || []).some(m => L.norm(m) === L.norm(n))));
    try { await Store.saveOffre(x, true); S.listeDraft = null; S.listes = null; S.liTab = 'encours'; toast(nouveaux.length ? `Pari enregistré : ${nouveaux.length} invitation${nouveaux.length > 1 ? 's' : ''} envoyée${nouveaux.length > 1 ? 's' : ''}.` : 'Pari enregistré.'); render();
      // L'invitation (sur le bêta, Push ne part pas pour vrai : voir textos-push.js)
      if (nouveaux.length) Push.notify({ title: `Invitation : pari « ${x.nom} »`, body: `${fmt$(montant)} chacun, le gagnant prend la cagnotte. Ouvrez Pari pour accepter.`, url: './', tag: 'pari-' + x.id,
        playerIds: (S.players || []).filter(p => nouveaux.some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) }); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  function declarerGagnant(x) {
    if (sorteDe(x) === 'trou') return declarerTrou(x);
    openSheet(`<h3>Déclarer le gagnant</h3><p class="note">${esc(x.nom)} · le gagnant prend la cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)}.</p>
      <label>Qui<select id="ltQui">${joueursPari(x).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
      <div class="row"><button class="btn small" type="button" id="ltGo">Déclarer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#ltGo').onclick = async () => {
        const nom = sh.querySelector('#ltQui').value, g = { nom, quand: Date.now(), declare: true }; closeSheet();
        try { await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: g }, true); x.gagnant = g; S.liTab = 'termines'; toast(`Bravo ${nom} !`);
          Push.notify({ title: `${nom} gagne le pari « ${x.nom} »`, body: `Cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)}.`, url: './', tag: 'enjeu-' + x.id,
            playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
          render(); }
        catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
      };
    });
  }
  function declarerTrou(x) {
    const auj = new Date().toISOString().slice(0, 10);
    openSheet(`<h3>Déclarer un trou d’un coup</h3><p class="note">${esc(x.nom)} · le premier de la liste remporte la cagnotte de ${fmt$(cagnotte(x))}.</p>
      <label>Qui<select id="ltQui">${joueursPari(x).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
      <label>Quand<input id="ltQuand" type="date" value="${auj}"></label>
      <label>Où (terrain et trou)<input id="ltOu" type="text" placeholder="ex. Reserva Conchal, trou 7"></label>
      <div class="row"><button class="btn small" type="button" id="ltGo">Déclarer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#ltGo').onclick = async () => {
        const nom = sh.querySelector('#ltQui').value, q = sh.querySelector('#ltQuand').value, ou = sh.querySelector('#ltOu').value.trim();
        const quand = q ? new Date(q + 'T12:00').getTime() : Date.now();
        if (new Date(quand).getFullYear() !== +x.annee) return toast(`La date doit être en ${x.annee}.`);
        const g = { nom, quand, ou, declare: true }; closeSheet();
        try { await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: g }, true); x.gagnant = g; S.liTab = 'termines'; toast(`Bravo ${nom} !`);
          Push.notify({ title: `Trou d’un coup de ${nom} !`, body: `${ou ? ou + '. ' : ''}${nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
            playerIds: (S.players || []).filter(p => joueursPari(x).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
          render(); }
        catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
      };
    });
  }
  // Sur l'Accueil : mes enjeux (je suis dans la liste ou je l'organise)
  function listesAccueil() {
    if (Store.needLogin || !S.listesAccueil || !S.listesAccueil.length) return '';
    const moi = x => (x.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(x.groupId)));
    const l = S.listesAccueil.filter(x => (moi(x) || monCoin(x)) && (+x.annee >= anneeCourante() - 1));
    if (!l.length) return '';
    return `<section class="mp-bloc"><h2>Pari</h2><div class="mp-liste">${l.map(x => `<div class="li-accueil"><b>${esc(x.nom)}</b>
      <span>${x.gagnant ? (sorteDe(x) === 'trou' ? `⛳ ${esc(x.gagnant.nom)} a réussi un trou d’un coup et remporte la cagnotte de ${fmt$(cagnotte(x))}.` : `🏆 ${esc(x.gagnant.nom)} remporte la cagnotte de ${fmt$(cagnotte(x))}.`)
        : etatPari(x, monNomDans(x.groupId) || '') === 'attente' ? `Invitation : ${fmt$(+x.montant || 0)} chacun, le gagnant prend la cagnotte. Acceptez-vous?` : `Cagnotte : ${fmt$(cagnotte(x))} · ${joueursPari(x).length} joueur${joueursPari(x).length > 1 ? 's' : ''}. ${SORTES_ENJEU[sorteDe(x)].attente.replace(/^Personne encore\. /, '')}`}</span>${!x.gagnant && etatPari(x, monNomDans(x.groupId) || '') === 'attente' ? boutonsPari(x) : ''}</div>`).join('')}</div></section>`;
  }

  document.addEventListener('click', e => {
    if (S.view !== 'listes' || !e.target.closest) return;
    const t = s => e.target.closest(s);
    if (t('[data-li-nouvelle]')) { const a = anneeCourante(); S.listeDraft = { sorte: 'trou', nom: `Trou d’un coup ${a}`, montant: 50, annee: a, joueurs: [] }; render(); return; }
    if (t('[data-go-argent]')) { go('argent'); return; }   // le bilan des gains, dans Paris
    const ou = t('[data-li-ouvrir]'); if (ou && !t('button')) { S.liSel = ou.dataset.liOuvrir; S.liConfirme = null; S.liAnnG = null; render(); window.scrollTo(0, 0); return; }
    const tb = t('[data-li-tab]'); if (tb) { S.liTab = tb.dataset.liTab; render(); return; }
    const so = t('[data-li-sorte]'); if (so) { lireListe(); const f = S.listeDraft, k = so.dataset.liSorte, a = parseInt(f.annee, 10) || anneeCourante();
      const ancien = { saison: `Saison ${a}`, trou: `Trou d’un coup ${a}`, competition: '', partie: '' };
      if (!f.nom || Object.values(ancien).includes(f.nom) || /^(Saison|Trou d’un coup) \d{4}$/.test(f.nom)) f.nom = ancien[k] || ''; f.sorte = k; render(); return; }
    if (t('[data-li-annuler]')) { S.listeDraft = null; render(); return; }
    if (t('[data-li-enreg]')) { enregistrerListe(); return; }
    if (t('[data-li-tous]')) { lireListe(); const f = S.listeDraft; f.joueurs = f.joueurs.length === (S.players || []).length ? [] : (S.players || []).map(p => p.name); render(); return; }
    const m = t('[data-li-modifier]'); if (m) { const x = S.listes.find(y => y.id === m.dataset.liModifier); if (x) { S.listeDraft = { id: x.id, sorte: sorteDe(x), competition: x.competition || null, partie: x.partie || null, nom: x.nom, montant: x.montant, annee: x.annee, joueurs: (x.joueurs || []).slice(), createdAt: x.createdAt }; render(); window.scrollTo(0, 0); } return; }
    const d = t('[data-li-declarer]'); if (d) { const x = S.listes.find(y => y.id === d.dataset.liDeclarer); if (x) declarerGagnant(x); return; }
    const ag = t('[data-li-annulerg]'); if (ag) { const id = ag.dataset.liAnnulerg; if (S.liAnnG !== id) { S.liAnnG = id; render(); return; }
      S.liAnnG = null; const x = S.listes.find(y => y.id === id); if (!x) return;
      Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: null }, true).then(() => { x.gagnant = null; toast('Le gagnant est enlevé.'); render(); }).catch(er => toast(er.message)); return; }
    const ef = t('[data-li-effacer]'); if (ef) { const id = ef.dataset.liEffacer; if (S.liConfirme !== id) { S.liConfirme = id; render(); return; }
      S.liConfirme = null; Store.deleteOffre(id).then(() => { S.listes = null; S.liSel = null; toast('Pari effacé.'); render(); }).catch(er => toast(er.message)); }
  });
  document.addEventListener('change', e => {
    if (S.view !== 'listes' || !e.target || !e.target.dataset || e.target.dataset.liJ == null) return;
    lireListe(); const f = S.listeDraft, n = e.target.dataset.liJ;
    f.joueurs = e.target.checked ? [...f.joueurs.filter(x => L.norm(x) !== L.norm(n)), n] : f.joueurs.filter(x => L.norm(x) !== L.norm(n)); render();
  });
