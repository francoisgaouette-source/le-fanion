  // =====================================================================
  // Organiser > Listes (demande de Francois, 4 décembre 2026) : la cagnotte du trou d'un coup.
  // Au début de l'année, chaque joueur de la liste s'engage pour un montant (50 $). Le premier de la liste qui réussit
  // un trou d'un coup gagne : chacun des autres lui doit le montant, et ça s'ajoute à « Mes comptes » (Interac, puis Réglé).
  // On paie seulement s'il y a un trou d'un coup : sans trou d'un coup dans l'année, personne ne doit rien.
  // Rangée dans la table offres (type: 'liste') : les joueurs du groupe la lisent comme une invitation ; offreVisible
  // (organiser.js) la garde hors des listes d'invitations.
  // Le trou d'un coup est trouvé dans les cartes de pointage (un 1 sur un trou) ou déclaré par l'organisateur.
  // =====================================================================
  const anneeCourante = () => new Date().getFullYear();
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
    const debut = new Date(liste.annee, 0, 1).getTime(), fin = new Date(liste.annee + 1, 0, 1).getTime(), noms = (liste.joueurs || []).map(L.norm);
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
  const cagnotte = x => (x.joueurs || []).length * (+x.montant || 0);
  // Charge les listes ; un trou d'un coup trouvé dans les cartes est gardé tout de suite dans la liste (le premier trouvé reste)
  async function chargerListes(games) {
    const [l, g] = await Promise.all([listerListes(), games ? Promise.resolve(games) : Store.listGames().catch(() => [])]);
    for (const x of l) {
      if (x.gagnant) continue;
      const t = trouDunCoup(x, g); if (!t) continue;
      x.gagnant = t;
      try {
        await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: t }, true);
        Push.notify({ title: `Trou d’un coup de ${t.nom} !`, body: `${t.ou}. ${t.nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
          playerIds: (S.players || []).filter(p => (x.joueurs || []).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
      } catch (e) { }
    }
    return l.sort((a, b) => (b.annee - a.annee) || ((b.createdAt || 0) - (a.createdAt || 0)));
  }
  // Les dettes des cagnottes gagnées : chacun des autres joueurs de la liste doit le montant au gagnant
  function dettesListes(listes) {
    const out = [];
    (listes || []).filter(x => x.gagnant).forEach(x => (x.joueurs || []).filter(n => L.norm(n) !== L.norm(x.gagnant.nom))
      .forEach(n => out.push({ de: n, a: x.gagnant.nom, m: +x.montant || 0, quand: x.gagnant.quand || 0 })));
    return out;
  }

  // ---------- L'écran de l'organisateur ----------
  function vListes() {
    $('#barTitle').textContent = 'Listes';
    if (!canOrganize()) return '<section class="card"><h2>Listes</h2><p class="note">Seul l’organisateur crée les listes du trou d’un coup.</p></section>';
    if (S.listes == null) { if (!S.listesCharge) { S.listesCharge = true; chargerListes().then(l => { S.listes = l; S.listesCharge = false; if (S.view === 'listes') render(); }); } return '<p class="note">Chargement…</p>'; }
    const f = S.listeDraft, mien = S.listes.filter(x => !x.groupId || x.groupId === Store.gid);
    const form = !f ? '' : `<section class="card"><h2>${f.id ? 'Modifier la liste' : 'Nouvelle liste'}</h2>
      <p class="note">Un trou d’un coup. Chaque joueur de la liste s’engage pour le montant ; le premier qui réussit un trou d’un coup dans l’année gagne : chacun des autres lui doit le montant. Sans trou d’un coup, personne ne doit rien.</p>
      <label>Nom<input id="liNom" type="text" value="${esc(f.nom)}"></label>
      <div class="pf-ligne"><label>Montant par joueur ($)<input id="liMontant" type="text" inputmode="decimal" value="${esc(String(f.montant))}"></label>
      <label>Année<input id="liAnnee" type="text" inputmode="numeric" value="${esc(String(f.annee))}"></label></div>
      <div class="lbl">Les joueurs (${f.joueurs.length}) · <button class="linkbtn" type="button" data-li-tous>${f.joueurs.length === (S.players || []).length ? 'Tout décocher' : 'Tout cocher'}</button></div>
      <div class="li-joueurs">${(S.players || []).map(p => `<label class="li-j"><input type="checkbox" data-li-j="${esc(p.name)}" ${f.joueurs.some(n => L.norm(n) === L.norm(p.name)) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('') || '<p class="note">Aucun joueur pour l’instant.</p>'}</div>
      <p class="note">Cagnotte : <b>${fmt$(f.joueurs.length * (+String(f.montant).replace(',', '.') || 0))}</b>.</p>
      <div class="row"><button class="btn" type="button" data-li-enreg>Enregistrer</button><button class="btn ghost" type="button" data-li-annuler>Annuler</button></div></section>`;
    const carte = x => {
      const conf = S.liConfirme === x.id;
      return `<section class="card li-carte"><span class="regle-n">Trou d’un coup · ${esc(String(x.annee))}</span><h2>${esc(x.nom)}</h2>
        <p class="li-pot"><b>${fmt$(cagnotte(x))}</b> · ${(x.joueurs || []).length} joueur${(x.joueurs || []).length > 1 ? 's' : ''} à ${fmt$(+x.montant || 0)}</p>
        ${x.gagnant ? `<div class="li-gagnant">⛳ <b>${esc(x.gagnant.nom)}</b> a réussi un trou d’un coup${x.gagnant.ou ? ` (${esc(x.gagnant.ou)})` : ''}, ${esc(new Date(x.gagnant.quand).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }))}. Il remporte la cagnotte de ${fmt$(cagnotte(x))} : chacun des autres lui doit ${fmt$(+x.montant || 0)} (dans « Mes comptes »).</div>`
          : '<p class="note">Personne encore. Le premier trou d’un coup inscrit sur une carte de pointage est trouvé tout seul.</p>'}
        <p class="note">${esc((x.joueurs || []).join(', '))}</p>
        <div class="row li-actions">${x.gagnant ? `<button class="btn ghost small" type="button" data-li-annulerg="${esc(x.id)}">${S.liAnnG === x.id ? 'Confirmer ?' : 'Annuler le gagnant'}</button>`
          : `<button class="btn small" type="button" data-li-declarer="${esc(x.id)}">Déclarer un trou d’un coup</button>`}
          <button class="btn ghost small" type="button" data-li-modifier="${esc(x.id)}">Modifier</button>
          <button class="btn ghost small" type="button" data-li-effacer="${esc(x.id)}">${conf ? 'Confirmer ?' : 'Effacer'}</button></div></section>`;
    };
    return `<section class="card"><h2>Listes</h2><p class="note">Une liste du trou d’un coup : au début de l’année, chacun s’engage pour un montant ; la cagnotte va au premier de la liste qui réussit un trou d’un coup. On paie seulement s’il y en a un.</p>
        ${f ? '' : '<button class="btn" type="button" data-li-nouvelle>Nouvelle liste</button>'}</section>
      ${form}${mien.map(carte).join('')}`;
  }
  function lireListe() {
    const f = S.listeDraft; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#liNom') != null) f.nom = v('#liNom'); if (v('#liMontant') != null) f.montant = v('#liMontant'); if (v('#liAnnee') != null) f.annee = v('#liAnnee');
  }
  async function enregistrerListe() {
    lireListe(); const f = S.listeDraft; if (!f) return;
    const montant = +String(f.montant).replace(',', '.'), annee = parseInt(f.annee, 10);
    if (!f.nom.trim()) return toast('Écris un nom.'); if (!(montant > 0)) return toast('Le montant doit être plus grand que 0.');
    if (!(annee >= 2020 && annee <= 2100)) return toast('L’année n’est pas bonne.'); if (f.joueurs.length < 2) return toast('Coche au moins 2 joueurs.');
    const x = { id: f.id || 'li' + Date.now().toString(36), groupId: Store.gid, type: 'liste', defi: 'trou-d-un-coup', nom: f.nom.trim(), montant, annee, joueurs: f.joueurs, by: Store.nom || '', createdAt: f.createdAt || Date.now() };
    try { await Store.saveOffre(x, true); S.listeDraft = null; S.listes = null; toast('Liste enregistrée.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  function declarerTrou(x) {
    const auj = new Date().toISOString().slice(0, 10);
    openSheet(`<h3>Déclarer un trou d’un coup</h3><p class="note">${esc(x.nom)} · le premier de la liste remporte la cagnotte de ${fmt$(cagnotte(x))}.</p>
      <label>Qui<select id="ltQui">${(x.joueurs || []).map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>
      <label>Quand<input id="ltQuand" type="date" value="${auj}"></label>
      <label>Où (terrain et trou)<input id="ltOu" type="text" placeholder="ex. Reserva Conchal, trou 7"></label>
      <div class="row"><button class="btn small" type="button" id="ltGo">Déclarer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('#ltGo').onclick = async () => {
        const nom = sh.querySelector('#ltQui').value, q = sh.querySelector('#ltQuand').value, ou = sh.querySelector('#ltOu').value.trim();
        const quand = q ? new Date(q + 'T12:00').getTime() : Date.now();
        if (new Date(quand).getFullYear() !== +x.annee) return toast(`La date doit être en ${x.annee}.`);
        const g = { nom, quand, ou, declare: true }; closeSheet();
        try { await Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: g }, true); x.gagnant = g; toast(`Bravo ${nom} !`);
          Push.notify({ title: `Trou d’un coup de ${nom} !`, body: `${ou ? ou + '. ' : ''}${nom} remporte la cagnotte « ${x.nom} » : ${fmt$(cagnotte(x))}.`, url: './', tag: 'tdc-' + x.id,
            playerIds: (S.players || []).filter(p => (x.joueurs || []).some(n => L.norm(n) === L.norm(p.name))).map(p => p.id) });
          render(); }
        catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
      };
    });
  }
  // Sur l'Accueil : mes listes (je suis dans la liste ou je l'organise)
  function listesAccueil() {
    if (Store.needLogin || !S.listesAccueil || !S.listesAccueil.length) return '';
    const moi = x => (x.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(x.groupId)));
    const l = S.listesAccueil.filter(x => (moi(x) || monCoin(x)) && (+x.annee >= anneeCourante() - 1));
    if (!l.length) return '';
    return `<section class="mp-bloc"><h2>Trou d’un coup</h2><div class="mp-liste">${l.map(x => `<div class="li-accueil"><b>${esc(x.nom)}</b>
      <span>${x.gagnant ? `⛳ ${esc(x.gagnant.nom)} a réussi un trou d’un coup et remporte la cagnotte de ${fmt$(cagnotte(x))}.` : `Cagnotte : ${fmt$(cagnotte(x))} · ${(x.joueurs || []).length} joueurs. Le premier trou d’un coup gagne.`}</span></div>`).join('')}</div></section>`;
  }

  document.addEventListener('click', e => {
    if (S.view !== 'listes' || !e.target.closest) return;
    const t = s => e.target.closest(s);
    if (t('[data-li-nouvelle]')) { const a = anneeCourante(); S.listeDraft = { nom: `Trou d’un coup ${a}`, montant: 50, annee: a, joueurs: [] }; render(); return; }
    if (t('[data-li-annuler]')) { S.listeDraft = null; render(); return; }
    if (t('[data-li-enreg]')) { enregistrerListe(); return; }
    if (t('[data-li-tous]')) { lireListe(); const f = S.listeDraft; f.joueurs = f.joueurs.length === (S.players || []).length ? [] : (S.players || []).map(p => p.name); render(); return; }
    const m = t('[data-li-modifier]'); if (m) { const x = S.listes.find(y => y.id === m.dataset.liModifier); if (x) { S.listeDraft = { id: x.id, nom: x.nom, montant: x.montant, annee: x.annee, joueurs: (x.joueurs || []).slice(), createdAt: x.createdAt }; render(); window.scrollTo(0, 0); } return; }
    const d = t('[data-li-declarer]'); if (d) { const x = S.listes.find(y => y.id === d.dataset.liDeclarer); if (x) declarerTrou(x); return; }
    const ag = t('[data-li-annulerg]'); if (ag) { const id = ag.dataset.liAnnulerg; if (S.liAnnG !== id) { S.liAnnG = id; render(); return; }
      S.liAnnG = null; const x = S.listes.find(y => y.id === id); if (!x) return;
      Store.saveOffre({ id: x.id, groupId: x.groupId, gagnant: null }, true).then(() => { x.gagnant = null; toast('Le gagnant est enlevé.'); render(); }).catch(er => toast(er.message)); return; }
    const ef = t('[data-li-effacer]'); if (ef) { const id = ef.dataset.liEffacer; if (S.liConfirme !== id) { S.liConfirme = id; render(); return; }
      S.liConfirme = null; Store.deleteOffre(id).then(() => { S.listes = null; toast('Liste effacée.'); render(); }).catch(er => toast(er.message)); }
  });
  document.addEventListener('change', e => {
    if (S.view !== 'listes' || !e.target || !e.target.dataset || e.target.dataset.liJ == null) return;
    lireListe(); const f = S.listeDraft, n = e.target.dataset.liJ;
    f.joueurs = e.target.checked ? [...f.joueurs.filter(x => L.norm(x) !== L.norm(n)), n] : f.joueurs.filter(x => L.norm(x) !== L.norm(n)); render();
  });
