  // ---------------- Effet viral : chaque joueur invité peut lancer son propre groupe, gratuit ----------------
  // Montré aux membres qui ne sont pas propriétaires d'un groupe (à l'accueil, et à la fin d'une partie).
  function ownsAGroup() { const me = meId(); return (!!me && me === ownerId()) || Store.myGroups().some(x => x.owner); }
  function viralCard(where) {
    if (ownsAGroup() || Store.needLogin) return '';
    if (where === 'home' && (ls.get('pelland.viral.hide', 0) || 0) > Date.now()) return '';
    return `<section class="card viral"><div class="viral-flag" aria-hidden="true"><svg width="26" height="26" viewBox="${MARQUE.logoVue}">${MARQUE.logo}</svg></div>
      <div><h3>Toi aussi, organise ta gang</h3>
      <p>${SG() ? 'Invite tes propres joueurs' : 'Crée ton propre groupe'} en une minute : ${SPORT.atouts}. <b>${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre ? SPORT.offre.court : 'Gratuit pour 4 joueurs.'}</b></p>
      <div class="row"><button class="btn small" data-viral type="button">${SG() ? 'Organiser mes parties' : 'Créer mon groupe'}</button>${where === 'home' ? '<button class="btn ghost small" data-viralhide type="button">Plus tard</button>' : ''}</div>
      ${SG() ? '<p class="note">Tu gardes les invitations que tu reçois déjà.</p>' : `<p class="note">Tu restes dans « ${esc(groupName())} » : passe d’un groupe à l’autre à l’accueil.</p>`}</div></section>`;
  }
  function myPhone() { const me = (S.players || []).find(p => p.id === meId()); return (me && me.phone) || ''; }
  function newGroupSheet() {
    openSheet(`<h3>${SG() ? 'Organiser mes parties' : 'Créer un groupe'}</h3>
      ${SG() ? '' : '<label>Nom du groupe<input id="vgName" type="text" autocapitalize="sentences" placeholder="ex. Les lève-tôt du samedi"></label>'}
      <label>Ton prénom et nom<input id="vgMe" type="text" autocapitalize="words" value="${esc(ls.get('pelland.me', '') || '')}"></label>
      <p class="note" id="vgMsg">${SG() ? 'Ajoute ensuite tes joueurs dans Mes joueurs ; ils reçoivent l’invitation par texto. Tu gardes les invitations que tu reçois déjà. ' + (SPORT.ouvert ? SPORT.ouvert.court : 'Gratuit jusqu’à 4 joueurs.') : 'Même compte et même mot de passe : tu passeras d’un groupe à l’autre à l’accueil. Ajoute ensuite tes joueurs dans Joueurs ; ils reçoivent l’invitation par texto. Gratuit jusqu’à 4 joueurs.'}</p>
      <div class="row"><button class="btn small" id="vgGo" type="button">${SG() ? 'Commencer' : 'Créer le groupe'}</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      const b = sh.querySelector('#vgGo');
      // Déjà un groupe gratuit : on le dit tout de suite, avec le passage au forfait Groupe
      Store.groupeGratuit().then(g => { if (!g || !sh.isConnected) return; b.disabled = true;
        sh.querySelector('#vgMsg').innerHTML = `<b>Avec le forfait ${NG()}, tu as droit à un groupe de 4 joueurs.</b> Tu as déjà « ${esc(g.name)} ». Passe-le au forfait ${NP()}${SPORT.offre ? '' : ' (jusqu’à 16 joueurs)'} pour créer un autre groupe, ou supprime-le dans Mon compte. <a class="linkbtn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait Groupe</a>`; }).catch(() => { });
      b.onclick = async () => {
        const msg = sh.querySelector('#vgMsg'); b.disabled = true; msg.textContent = 'Création…';
        try { await Store.createGroup(sh.querySelector('#vgName') ? sh.querySelector('#vgName').value : '', sh.querySelector('#vgMe').value, Store.gid); ls.set('pelland.lastGame', null); location.href = location.pathname; }
        catch (e) { msg.textContent = e.message; b.disabled = false; }
      };
      setTimeout(() => { const i = sh.querySelector('#vgName') || sh.querySelector('#vgMe'); if (i) i.focus(); }, 50);
    });
  }
  function rememberCurrent() { if (!Store.needLogin && meId()) Store.rememberGroup(Store.gid, groupName(), meId(), ls.get('pelland.me', ''), meId() === ownerId()); }
  async function switchGroupSheet() {
    let l = [];
    try { l = (await Store.myPlayers()).map(p => ({ gid: p.groupId || 'pelland', playerId: p.id, playerName: p.name, name: ((S.groups || []).find(g => g.id === (p.groupId || 'pelland')) || {}).name || p.groupId })); } catch (e) { }
    if (!l.length) l = Store.myGroups();
    openSheet(`<h3>Mes groupes</h3>
      <div class="pick-list">${l.map((x, i) => `<button class="btn ${x.gid === Store.gid ? '' : 'ghost'} small" data-gsw="${i}" type="button" ${x.gid === Store.gid ? 'disabled' : ''}>${esc(x.name)}${x.gid === Store.gid ? ' · actuel' : ''}</button>`).join('')}</div>
      <p class="note" id="gswMsg">Les groupes où ton cellulaire est inscrit. Touches-en un pour y passer.</p>
      <div class="row"><button class="btn ghost small" data-viral type="button">Créer un autre groupe</button><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-gsw]').forEach(b => b.onclick = async () => {
        const msg = sh.querySelector('#gswMsg'); msg.textContent = 'Changement…';
        try { await Store.switchGroup(l[+b.dataset.gsw]); ls.set('pelland.lastGame', null); location.href = location.pathname; }
        catch (e) { msg.textContent = e.message; }
      });
    });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-typepartie]'); if (!t) return; e.preventDefault(); MODULE.nouvellePartie(); });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-viral],[data-viralhide],#switchGroup'); if (!t) return;
    e.preventDefault();
    if (t.id === 'switchGroup') return go('compte');
    if (t.hasAttribute('data-viralhide')) { ls.set('pelland.viral.hide', Date.now() + 30 * 864e5); return render(); }
    closeSheet();
    // Forfait Gratuit = un seul groupe : un deuxième groupe demande le forfait Groupe, comme un 5e joueur
    Store.groupeGratuit().then(g => g ? deuxiemeGroupeSheet(g) : newGroupSheet()).catch(() => newGroupSheet());
  });
