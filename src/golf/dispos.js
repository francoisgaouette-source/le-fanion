  // =====================================================================
  // Disponibilités habituelles et « J'ai le goût de jouer » (Francois, 10 décembre 2026)
  // Rangés dans la fiche du joueur chez chacun de ses organisateurs (table joueurs, champ data) :
  //   dispo : { sem: { '6m': 1, … } (jour 0 à 6, m ou a), absences: [{ du, au }] }
  //   envie : { at, date: 'AAAA-MM-JJ', moment: 'm' | 'a' | 'j', min, max }
  // Trois joueurs le même jour et au même moment : Le Fanion propose une partie. Chacun peut la lancer, pas seulement l'organisateur.
  // =====================================================================
  const JOURS_DISPO = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']];
  const isoJour = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const motMoment = { m: 'le matin', a: 'l’après-midi', j: 'toute la journée' };
  // Ce qu'on sait d'un joueur pour un moment : 'absent', 'oui' (libre d'habitude), 'non' (pas libre d'habitude), '' (rien dit)
  function dispoLe(p, ms) {
    const d = p && p.dispo; if (!d) return ''; const j = isoJour(ms), t = new Date(ms), s = d.sem || {};
    if ((d.absences || []).some(a => a.du <= j && j <= (a.au || a.du))) return 'absent';
    if (!Object.keys(s).length) return '';
    if (!t.getHours()) return s[t.getDay() + 'm'] || s[t.getDay() + 'a'] ? 'oui' : 'non';
    return s[t.getDay() + (t.getHours() < 12 ? 'm' : 'a')] ? 'oui' : 'non';
  }
  const nomsDispo = (ms, quoi) => (S.players || []).filter(p => p.membre !== false && dispoLe(p, ms) === quoi).map(p => p.name);
  // Dans « Nouvelle invitation », sous chaque date : qui est libre d'habitude, qui est absent
  function dispoTexte(ms) {
    if (!(ms > 0)) return ''; const o = nomsDispo(ms, 'oui'), a = nomsDispo(ms, 'absent'); if (!o.length && !a.length) return '';
    return `<p class="note dispo-note">${o.length ? `Libres d’habitude : ${esc(listeFr(o.map(prenomDe)))}.` : ''} ${a.length ? `Absents : ${esc(listeFr(a.map(prenomDe)))}.` : ''}</p>`;
  }
  const envieActive = p => p && p.envie && p.envie.date >= isoJour(Date.now()) ? p.envie : null;
  const memeMoment = (a, b) => a.date === b.date && (a.moment === b.moment || a.moment === 'j' || b.moment === 'j');
  // Les joueurs qui ont le goût de jouer en même temps que moi (sans moi)
  function enviesCompatibles(mienne) { const me = meId(); return (S.players || []).filter(p => p.id !== me && p.membre !== false && envieActive(p) && memeMoment(envieActive(p), mienne)); }
  const monEnvie = () => envieActive((S.players || []).find(p => p.id === meId())) || envieActive(((S.profil || {}).recs || [])[0]);
  const jourTxt = x => new Date(x + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  const debutEnvie = v => new Date(`${v.date}T${v.moment === 'a' ? '13:00' : '08:00'}`).getTime();

  function vDispos() {
    $('#barTitle').textContent = 'J’ai le goût de jouer';
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; if (S.view === 'dispos') render(); }); } return '<p class="note">Chargement…</p>'; }
    const rec = (S.profil.recs || [])[0]; if (!rec) return mrTete('J’ai le goût de jouer', 'Cette page s’ouvre quand un organisateur t’a ajouté à ses joueurs.', '');
    const env = monEnvie(), d = rec.dispo || {}, sem = S.dispoSem || (S.dispoSem = { ...(d.sem || {}) }), abs = (d.absences || []).filter(a => (a.au || a.du) >= isoJour(Date.now()));
    const sam = new Date(); sam.setDate(sam.getDate() + ((6 - sam.getDay() + 7) % 7 || 7));
    const mots = v => `${jourTxt(v.date)}, ${motMoment[v.moment]}${v.min ? `, à ${v.min} minutes au plus` : ''}${v.max ? `, jusqu’à ${fmt$(v.max)}` : ''}`;
    let match = '';
    if (env) { const l = enviesCompatibles(env), tous = [env, ...l.map(envieActive)], min = Math.min(...tous.map(v => v.min || 999)), max = Math.min(...tous.map(v => v.max || 9999)), ms = debutEnvie(env);
      const aussi = (S.players || []).filter(p => p.id !== meId() && p.membre !== false && !l.includes(p) && dispoLe(p, ms) === 'oui');
      match = `<section class="card dispo-match"><h2>${l.length >= 2 ? `${l.length + 1} joueurs ont le goût de jouer` : l.length ? `${esc(prenomDe(l[0].name))} aussi a le goût de jouer` : 'Ton goût est annoncé'}</h2><p>${esc(mots(env))}</p>
        ${l.length ? `<p class="org-noms">${esc(listeFr(['Toi', ...l.map(p => p.name)]))}</p>` : '<p class="note">Dès que deux amis ont le goût de jouer en même temps que toi, Le Fanion te propose une partie.</p>'}
        ${l.length >= 2 ? `<p class="note">Pour tout le monde : ${[min < 999 ? `à ${min} minutes au plus` : '', max < 9999 ? `jusqu’à ${fmt$(max)}` : ''].filter(Boolean).join(', ') || 'aucune limite de route ni de prix'}.</p>` : ''}
        ${aussi.length ? `<p class="note">Libres d’habitude à ce moment : ${esc(listeFr(aussi.map(p => prenomDe(p.name))))}.</p>` : ''}
        <div class="row"><button class="btn${l.length >= 2 ? '' : ' ghost'}" type="button" data-envie="proposer">Proposer</button><button class="btn ghost small" type="button" data-envie="retirer">Annuler</button></div></section>`; }
    const autres = (S.players || []).filter(p => p.id !== meId() && envieActive(p));
    return mrTete('J’ai le goût de jouer', 'Dis quand : si vous êtes trois, Le Fanion propose la partie.', '<button class="btn ghost mr-creer" type="button" data-envie-retour>‹ Accueil</button>') + match
      + `<section class="card org-form"><h2>${env ? 'Changer mon moment' : 'Quand as-tu le goût?'}</h2>
        <div class="org-2"><label>Jour<input type="date" id="enDate" min="${isoJour(Date.now())}" value="${env ? env.date : isoJour(sam)}"></label><label>Moment<select id="enMoment">${[['m', 'Le matin'], ['a', 'L’après-midi'], ['j', 'Toute la journée']].map(([k, t]) => `<option value="${k}" ${env && env.moment === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
        <div class="org-2"><label>Minutes de route, au plus<input type="number" id="enMin" inputmode="numeric" min="0" max="240" placeholder="ex. 40" value="${(env && env.min) || ''}"></label><label>Budget, au plus ($)<input type="number" id="enMax" inputmode="numeric" min="0" max="1000" placeholder="ex. 100" value="${(env && env.max) || ''}"></label></div>
        <div class="row"><button class="btn" type="button" data-envie="dire">${env ? 'Enregistrer' : 'Proposer'}</button></div></section>
      ${autres.length ? `<section class="card"><h2>Ils ont le goût de jouer</h2><ul class="ar-liste">${autres.map(p => `<li><span class="ar-nom">${esc(p.name)}<small>${esc(mots(envieActive(p)))}</small></span>${env && memeMoment(env, envieActive(p)) ? '' : `<button class="btn ghost small" type="button" data-envie-avec="${esc(p.id)}">Joindre</button>`}</li>`).join('')}</ul></section>` : ''}
      <section class="card org-form"><h2>Disponibilité habituelle</h2><p class="note">Ton organisateur les voit quand il prépare une ronde. Touche les moments où tu es libre d’habitude.</p>
        <div class="dispo-grille">${JOURS_DISPO.map(([j, t]) => `<span>${t}</span>${['m', 'a'].map(k => `<button type="button" data-dispo="${j}${k}" aria-pressed="${!!sem[j + k]}" aria-label="${t}, ${motMoment[k]}">${k === 'm' ? 'Matin' : 'Après-midi'}</button>`).join('')}`).join('')}</div>
        <div class="lbl">Mes absences</div>${abs.map(a => `<div class="dispo-abs"><span>Du ${esc(jourTxt(a.du))} au ${esc(jourTxt(a.au || a.du))}</span><button class="linkbtn" type="button" data-dispo-x="${esc(a.du)}|${esc(a.au || a.du)}">Retirer</button></div>`).join('')}
        <div class="org-2"><label>Du<input type="date" id="abDu"></label><label>Au<input type="date" id="abAu"></label></div><div class="row"><button class="btn ghost small" type="button" data-envie="absence">Ajouter</button></div></section>`;
  }
  async function majMaFiche(patch) {
    const recs = (S.profil || {}).recs || [];
    for (const r of recs) { await Store.majJoueur(r.id, patch); Object.assign(r, patch); }
    (S.players || []).forEach(p => { if (recs.some(r => r.id === p.id)) Object.assign(p, patch); });
  }
  async function direEnvie(env) {
    await majMaFiche({ envie: env });
    try { S.players = await Store.listPlayers(); } catch (e) { }
    const l = enviesCompatibles(env);
    if (l.length >= 2) Push.notify({ title: `${l.length + 1} joueurs ont le goût de jouer`, body: `${jourTxt(env.date)}, ${motMoment[env.moment]}. Propose la partie!`, url: './', tag: 'envie-' + env.date, playerIds: l.map(p => p.id) });
    render(); window.scrollTo(0, 0); toast(l.length >= 2 ? `Vous êtes ${l.length + 1} : propose la partie!` : 'C’est annoncé.');
  }
  // Proposer la partie : une invitation de quatre places, pour les joueurs choisis seulement ; les premiers à dire Oui jouent
  function proposerEnvie() {
    const env = monEnvie(); if (!env) return; const l = enviesCompatibles(env), ms = debutEnvie(env);
    const autres = (S.players || []).filter(p => p.id !== meId() && p.membre !== false && !l.includes(p) && dispoLe(p, ms) !== 'absent').sort((a, b) => (dispoLe(b, ms) === 'oui') - (dispoLe(a, ms) === 'oui') || a.name.localeCompare(b.name, 'fr'));
    if (!(S.courses || []).length) return toast('Aucun terrain pour l’instant : demandes-en un par l’ampoule 💡.');
    openSheet(`<h3>Proposer la partie</h3><label>Terrain<select id="epT">${S.courses.map(c => `<option value="${esc(c.name)}" ${c.name === terrainPrincipal() ? 'selected' : ''}>${esc(c.name)}${c.city ? ' · ' + esc(c.city) : ''}</option>`).join('')}</select></label>
      <label>Heure<input type="time" id="epH" value="${env.moment === 'a' ? '13:00' : '08:00'}"></label><div class="lbl">Qui inviter</div>
      <div class="choix-noms">${[...l.map(p => [p, true]), ...autres.map(p => [p, l.length < 3 && dispoLe(p, ms) === 'oui'])].map(([p, c]) => `<label class="org-coche"><input type="checkbox" data-ep="${esc(p.id)}" ${c ? 'checked' : ''}> ${esc(p.name)}${l.includes(p) ? ' · a le goût de jouer' : dispoLe(p, ms) === 'oui' ? ' · libre d’habitude' : ''}</label>`).join('')}</div>
      <p class="note">Quatre places : les premiers à dire Oui jouent.</p><div class="row"><button class="btn" type="button" data-ok>Envoyer</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async ev => {
        const ch = [...sh.querySelectorAll('[data-ep]')].filter(x => x.checked).map(x => (S.players || []).find(p => p.id === x.dataset.ep)).filter(Boolean); if (!ch.length) return toast('Choisis au moins un joueur.');
        const me = monNomDans(Store.gid), dt = new Date(`${env.date}T${sh.querySelector('#epH').value || '08:00'}`).getTime(); if (!(dt > Date.now())) return toast('Choisis une heure à venir.');
        const course = sh.querySelector('#epT').value, veille = dt - 14 * 3600e3;
        const o = { id: 'e' + Date.now().toString(36), course, place: '', dates: [dt], deadline: veille > Date.now() ? veille : dt, departs: 1, rappels: [], relanceH: 0, trous: '18', by: me, groupId: Store.gid, createdAt: Date.now(), initiative: meId() || true,
          invites: [me, ...ch.map(p => p.name)], invitesIds: [meId(), ...ch.map(p => p.id)].filter(Boolean), etiquette: { id: 'envie', nom: 'J’ai le goût de jouer' }, foursomes: { [dt]: [{ joueurs: [me], responsable: me }] }, ['rep_' + presKey(me)]: { name: me, dates: [dt], non: [], at: Date.now() } };
        ev.target.disabled = true;
        try { await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); closeSheet(); await majMaFiche({ envie: null });
          Push.notify({ title: `${prenomDe(me)} a le goût de jouer`, body: `${court(course)}, ${fmtDate(dt, o)}. Les premiers à dire Oui jouent.`, url: './?offre=' + o.id, tag: 'offre-' + o.id, playerIds: ch.map(p => p.id) });
          const nums = ch.filter(p => p.phone); if (!nums.length) toast('C’est envoyé : les joueurs choisis sont avertis dans l’app.'); else openSms(nums, `J’ai le goût de jouer : ${court(course)}, ${fmtDate(dt, o)}. Quatre places, les premiers à dire Oui jouent : ${lienOffre(o)}`);
          go('offre', { offreId: o.id });
        } catch (x) { ev.target.disabled = false; toast('Impossible : ' + x.message); }
      };
    });
  }
  // Sur l'Accueil
  function carteEnvie() {
    if (Store.needLogin || S.sansCompte || !meId()) return ''; const l = (S.players || []).filter(p => p.id !== meId() && envieActive(p));
    return `<section class="card acc-carte acc-envie"><h2>J’ai le goût de jouer</h2><p class="note">${l.length ? `${esc(listeFr(l.slice(0, 4).map(p => prenomDe(p.name))))} ${l.length > 1 ? 'ont' : 'a'} le goût de jouer.` : 'Dis quand tu veux jouer : à trois, Le Fanion propose la partie.'}</p><button class="btn ghost small" type="button" data-envie-ouvrir>${l.length ? 'Voir' : 'Proposer'}</button></section>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-envie-ouvrir]')) { go('dispos', { profil: null, dispoSem: null }); return; }
    if (S.view !== 'dispos') return; const err = x => toast('Impossible d’enregistrer : ' + (x.message || x));
    if (e.target.closest('[data-envie-retour]')) { go('home'); return; }
    const b = e.target.closest('[data-envie]'); if (b) { const a = b.dataset.envie;
      if (a === 'dire') { const date = $('#enDate').value; if (!date || date < isoJour(Date.now())) return toast('Choisis un jour à venir.'); direEnvie({ at: Date.now(), date, moment: $('#enMoment').value, min: Math.max(0, +$('#enMin').value || 0), max: Math.max(0, +$('#enMax').value || 0) }).catch(err); }
      else if (a === 'retirer') majMaFiche({ envie: null }).then(render).catch(err);
      else if (a === 'proposer') proposerEnvie();
      else if (a === 'absence') { const du = $('#abDu').value, au = $('#abAu').value || du; if (!du || au < du) return toast('Choisis le début et la fin de l’absence.'); const d = S.profil.recs[0].dispo || {}; majMaFiche({ dispo: { sem: { ...(S.dispoSem || d.sem || {}) }, absences: [...(d.absences || []), { du, au }].filter(x => (x.au || x.du) >= isoJour(Date.now())) } }).then(() => { render(); toast('Absence notée.'); }).catch(err); }
      return; }
    const av = e.target.closest('[data-envie-avec]'); if (av) { const v = envieActive((S.players || []).find(p => p.id === av.dataset.envieAvec)); if (v) direEnvie({ at: Date.now(), date: v.date, moment: v.moment, min: 0, max: 0 }).catch(err); return; }
    const di = e.target.closest('[data-dispo]'); if (di) { const k = di.dataset.dispo, s = S.dispoSem; if (s[k]) delete s[k]; else s[k] = 1; di.setAttribute('aria-pressed', String(!!s[k])); clearTimeout(vDispos.t);
      const r = S.profil.recs[0]; vDispos.t = setTimeout(() => majMaFiche({ dispo: { ...(r.dispo || {}), sem: { ...s } } }).then(() => toast('Disponibilités enregistrées.')).catch(err), 800); return; }
    const x = e.target.closest('[data-dispo-x]'); if (x) { const [du, au] = x.dataset.dispoX.split('|'), d = S.profil.recs[0].dispo || {}; majMaFiche({ dispo: { ...d, absences: (d.absences || []).filter(y => !(y.du === du && (y.au || y.du) === au)) } }).then(render).catch(err); }
  });
