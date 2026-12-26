  // ---------------- Mon compte : le compte de la personne et tous les groupes dont elle fait partie ----------------
  function groupRows(l, cur, base) {
    return `<div class="acct-groups">${l.map((x, k) => [x, base ? base.indexOf(x) : k]).map(([x, i]) => `<div class="acct-g ${x.gid === cur ? 'cur' : ''}"><div><b><span class="g-k">Groupe :</span> ${esc(x.name)}</b><small>${esc(x.playerName)} · ${x.organizer ? 'organisateur' : 'participant'}</small></div>${x.gid === cur ? '<span class="acct-cur">Groupe actuel</span>' : `<button class="btn small" data-gopen="${i}" type="button">Ouvrir</button>`}${x.gid === cur && x.owner && !S.fromLogin ? `<div class="g-manage"><button class="btn ghost small" data-pickorg type="button">${(curGroup().organizers || []).length ? 'Changer' : 'Nommer'}</button>${x.archived
        ? '<button class="btn ghost small" data-grpstate="unarchive" type="button">Rétablir</button>'
        : '<button class="btn ghost small" data-grpstate="archive" type="button">Archiver</button>'}<button class="btn ghost small danger-txt" data-grpstate="delete" type="button">Supprimer</button>
        <small>Archiver : le groupe est mis de côté pour tous, rien n’est perdu et tu peux le rétablir. Supprimer : il disparaît pour tous avec ses parties, ses dates et ses compétitions, sans retour possible.</small></div>` : ''}</div>`).join('') || '<p class="note">Aucun groupe pour l’instant.</p>'}</div>`;
  }
  // Réglages (compétence etabli-reglages, 6 décembre 2026) : les six blocs communs (reglages.js, identique dans toutes les apps),
  // puis « Réglages du Fanion » : le forfait du groupe, les groupes, le mode bêta. Arrivée après la connexion (S.fromLogin) :
  // l'écran sert seulement à choisir son groupe.
  function vCompte() {
    $('#barTitle').textContent = S.fromLogin ? 'Mon compte' : 'Réglage';
    // Le sport peut ranger les Réglages en sections (Le Fanion, comme la maquette : sur ordinateur, un menu à gauche et une section à la fois)
    // Le module peut mettre un en-tête au-dessus (Le Fanion : titre et bande sombre, comme les autres menus ; Francois, 8 décembre 2026)
    if (!S.fromLogin) return (MODULE.reglagesTete ? MODULE.reglagesTete() : '') + (SPORT.reglagesMenu
      ? `<div class="rg-cadre"><button type="button" class="rg-tous" data-rg-tous aria-expanded="false" aria-controls="rgMenu">Tous les réglages</button><nav class="rg-menu" id="rgMenu" aria-label="Menu du réglage">${SPORT.reglagesMenu.map(([k, t]) => `<button type="button" data-rg-sec="${k}">${esc(k === 'forfait' && SPORT.ouvert ? 'Gratuit' : t)}</button>`).join('')}</nav><div id="rgCommuns"></div></div>`
      : '<div id="rgCommuns"></div>');
    if (S.acctGroups == null) { Store.myGroupList().then(l => { S.acctGroups = l; S.myPlayers = l; if (S.view === 'compte') render(); }).catch(() => { S.acctGroups = []; render(); }); return '<p class="note">Chargement…</p>'; }
    const u = { uid: Store.uid }, cell = (Store.e164 || '').replace(/^\+1/, '');
    const mine = S.acctGroups.find(g => g.gid === Store.gid) || S.acctGroups[0];
    if (mine && !S.fromLogin) ls.set('pelland.me', mine.playerName);
    return `<section class="card"><h2>${esc(mine ? mine.playerName : ls.get('pelland.me', '') || '')}</h2>
        ${S.fromLogin && !SG() ? '<p class="note"><b>Bienvenue !</b> Choisis ton groupe.</p>' : ''}
        <p class="note">${cell ? 'Cellulaire confirmé : ' + esc(fmtPhone(cell)) : 'Ton compte L’Établi n’a pas de cellulaire confirmé : ajoute-le dans « Mon compte L’Établi ».'}</p>
        ${u.uid ? `<p class="note uid-ligne">Identifiant du compte : <code>${esc(u.uid)}</code> <button class="linkbtn" data-copyuid="${esc(u.uid)}" type="button">Copier</button>${P.admin ? ' · <b>approbateur des terrains ✓</b>' : ''}</p>` : ''}</section>
      ${S.fromLogin ? '' : forfaitHtml()}
      <h3 class="acct-h">Compte L’Établi</h3>
      <div class="acct-box acct-g"><div><b>Cellulaire et mot de passe</b><small>Ton compte L’Établi sert dans toutes les apps de L’Établi. Philippe s’en occupe.</small></div><a class="btn ghost small" href="${esc(HoldingAI.compteUrl)}">Gérer</a></div>
      ${SG() ? organiserMoiHtml() : `<h3 class="acct-h acct-h-act"><span>Groupe (${S.acctGroups.filter(x => !x.archived).length})</span><button class="btn ghost small" data-viral type="button">+ Créer</button></h3>
      ${groupRows(S.acctGroups.filter(x => !x.archived), S.fromLogin ? null : Store.gid, S.acctGroups).replace(S.fromLogin ? /Ouvrir/g : /^$/, 'Entrer')}
      ${S.acctGroups.some(x => x.archived) ? `<h3 class="acct-h">Groupe archivé (${S.acctGroups.filter(x => x.archived).length})</h3>
        ${groupRows(S.acctGroups.filter(x => x.archived), S.fromLogin ? null : Store.gid, S.acctGroups)}<p class="note">Un groupe archivé garde ses joueurs, ses parties et ses résultats. Son propriétaire peut le rétablir.</p>` : ''}
      <p class="note">Ce sont les groupes où ton cellulaire est inscrit. Pour en rejoindre un autre, demande à son organisateur de t’ajouter dans Joueurs.</p>`}
      <button class="btn ghost danger-txt acct-logout" id="logout2" type="button">Déconnecter</button>`;
  }
  // Ce qui est propre à l'app, sous « Réglages du Fanion » : forfait du groupe (nombre de joueurs), groupes, mode bêta.
  function reglagesPropresHtml() {
    const l = S.acctGroups || [], u = Store.uid;
    // Le module peut ajouter ses propres réglages en tête (ex. Le Fanion : le profil de golfeur)
    // Avec des sections (SPORT.reglagesMenu), chaque morceau dit la sienne (data-sec)
    // Le sport peut changer la section d'un morceau (SPORT.reglagesSections ; Le Fanion : « Mon Fanion », « Notification »)
    const sec = (k, h) => !SPORT.reglagesMenu || !h ? h : `<div data-sec="${(SPORT.reglagesSections || {})[k] || k}">${h}</div>`;
    return `${sec('propres', MODULE.reglagesPropres ? MODULE.reglagesPropres() : '')}${sec('textos', mesTextosHtml())}${sec('forfait', forfaitHtml())}
      ${SG() ? sec('forfait', SPORT.offre ? '' : organiserMoiHtml()) : `<h3 class="acct-h acct-h-act"><span>Groupe (${l.filter(x => !x.archived).length})</span><button class="btn ghost small" data-viral type="button">+ Créer</button></h3>
      ${groupRows(l.filter(x => !x.archived), Store.gid, l)}
      ${l.some(x => x.archived) ? `<h3 class="acct-h">Groupe archivé (${l.filter(x => x.archived).length})</h3>
        ${groupRows(l.filter(x => x.archived), Store.gid, l)}<p class="note">Un groupe archivé garde ses joueurs, ses parties et ses résultats. Son propriétaire peut le rétablir.</p>` : ''}
      <p class="note">Ce sont les groupes où ton cellulaire est inscrit. Pour en rejoindre un autre, demande à son organisateur de t’ajouter dans Joueurs.</p>`}
      ${sec('beta', typeof carteTesteur === 'function' ? carteTesteur() : '')}
      ${typeof forfaitsAppHtml === 'function' ? forfaitsAppHtml() : ''}${MODULE.reglagesPlus ? MODULE.reglagesPlus().map(([k, h]) => sec(k, h)).join('') : ''}
      ${u ? `<p class="note uid-ligne" data-sec="profil">Identifiant du compte, pour l’aide : <code>${esc(u)}</code> <button class="linkbtn" data-copyuid="${esc(u)}" type="button">Copier</button>${P.admin ? ' · <b>approbateur des terrains ✓</b>' : ''}</p>` : ''}`;
  }
  // Forfait du groupe actif (le propriétaire peut passer au forfait Groupe ou le renouveler)
  function forfaitHtml() {
    const pl = planOf(), n = (S.players || []).length, meOwner = !!meId() && meId() === ownerId();
    const own = (S.players || []).find(p => p.id === ownerId());
    const until = pl.until ? 'jusqu’au ' + new Date(pl.until).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }) : pl.expired ? 'saison terminée' : 'sans limite de temps';
    // Le sport a ses propres prix (Le Fanion, 6 décembre 2026) : les joueurs actifs, puis les forfaits et leurs prix
    // Mon forfait, refait (Francois, 8 décembre 2026) : les trois forfaits côte à côte, le mien marqué ;
    // « Se désabonner » est ici (et plus dans Mes données), avec le téléchargement des données avant de partir
    if (SPORT.offre) {
      const cles = ['gratuit', 'participant', 'organisateur'], lignes = SPORT.offre.lignes || [];
      const f = (typeof modeBeta === 'function' && modeBeta()) || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
      const choisir = k => k === 'organisateur' && !ownsAGroup() ? `<button class="btn small" data-viral type="button">Commencer</button>`
        : `<a class="btn ghost small" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Choisir</a>`;
      const tuile = (k, i) => { const x = lignes[i] || {}, moi = k === f;
        return `<div class="fo-tuile${moi ? ' moi' : ''}"><div class="fo-t-h"><b>${esc(NF(k))}</b>${moi ? '<span class="fo-actuel">Mon forfait</span>' : ''}</div>
          <span class="fo-t-prix">${esc(x.prix || '')}</span><small>${esc(x.quoi || '')}</small>${moi || k === 'gratuit' ? '' : choisir(k)}</div>`; };
      const detail = meOwner ? `${n} joueur${n > 1 ? 's' : ''} actif${n > 1 ? 's' : ''} dans ton groupe.` : !SPORT.ouvert && f === 'participant' && aParticipant() ? 'Offert par ton organisateur.' : '';
      return `<h3 class="acct-h">${SPORT.ouvert ? 'Gratuit' : 'Mon forfait'}</h3>
      <div class="acct-box fo-reg">
        ${SPORT.ouvert ? `<p>Tout Le Fanion est ouvert, jusqu’à ${SPORT.ouvert.max} joueurs actifs. Aucun paiement, et on te préviendra avant que ça change.</p>${ownsAGroup() ? '' : '<div class="row"><button class="btn small" data-viral type="button">Organiser</button></div>'}` : `<div class="fo-grille3">${cles.map(tuile).join('')}</div>`}
        ${detail ? `<p class="fo-detail">${detail}</p>` : ''}
        ${SPORT.offre.note && !SPORT.ouvert ? `<p class="note">${esc(SPORT.offre.note)}</p>` : ''}
      </div>
      <h3 class="acct-h">Désabonner</h3>
      <div class="acct-box fo-desab">
        <p>Avant de partir, tu peux télécharger tes données du Fanion : un fichier à garder chez toi.</p>
        <p><b>Attention :</b> une fois désabonné, tes données du Fanion disparaissent. Si tu te reconnectes plus tard à ton compte, tu repartiras de zéro.</p>
        ${meOwner ? `<p>Ton groupe, lui, reste à tes joueurs : un autre organisateur, sinon un joueur qui a un compte, en devient le responsable. Si personne d’autre n’a de compte, le groupe disparaît.</p>` : ''}
        <div class="row"><button class="btn ghost small" data-fo-telecharger type="button">Télécharger</button><button class="btn ghost small fo-rouge" data-fo-desab type="button">Désabonner</button></div>
        <div data-fo-confirm></div>
      </div>`;
    }
    return `<h3 class="acct-h">${SG() ? 'Nombre de joueurs' : 'Forfait du groupe · ' + esc(groupName())}</h3>
      <div class="acct-box">
        <div class="forfait-l"><b>${pl.name}</b><span class="${n > pl.max ? 'over' : ''}">${n} / ${pl.max} joueurs</span><span>${until}</span></div>
        ${SPORT.forfaits ? forfaitsListe() : ''}
        <p class="note">${SPORT.forfaits ? `Le forfait ${pl.name} permet ${pl.max} joueurs actifs ; les autres restent inactifs dans la réserve.` : pl.paid ? `Le forfait ${NP()} permet jusqu’à 16 joueurs.` : `Le forfait ${NG()} permet 4 joueurs. Le forfait ${NP()} va jusqu’à 16.`} ${meOwner ? (SG() ? 'C’est toi qui gères le forfait.' : 'Tu es le propriétaire : c’est toi qui gères le forfait.') : (SG() ? 'Le forfait est géré par l’organisateur' : 'Le forfait est géré par le propriétaire du groupe') + (own ? ' (' + esc(own.name) + ')' : '') + '.'}</p>
        ${meOwner ? (SPORT.forfaits ? `<div class="row">${pl.paid ? `<a class="btn ghost small" href="${buyUrl(pl.plan)}" target="_blank" rel="noopener">Renouveler</a>` : ''}${forfaitSuivant(pl) ? `<a class="btn small" href="${buyUrl(forfaitSuivant(pl).plan)}" target="_blank" rel="noopener">Choisir</a>` : ''}</div>` : `<a class="btn small" href="${buyUrl()}" target="_blank" rel="noopener">${pl.paid ? 'Renouveler ou gérer' : 'Passer au forfait Groupe'}</a>`) : ''}
      </div>`;
  }
  // Sans groupe : l'organisateur nomme ses aides ; quelqu'un qui n'organise pas encore peut commencer
  function aidesHtml() {
    if (!meId() || meId() !== ownerId()) return '';
    const aide = (S.players || []).find(p => p.id === (curGroup().organizers || [])[0]);
    return `<h3 class="acct-h">Mon aide</h3><div class="acct-box acct-g"><div><b>${aide ? esc(aide.name) : 'Personne'}</b><small>Ton aide peut inviter tes joueurs et former les foursomes à ta place.</small></div><button class="btn ghost small" data-pickorg type="button">${aide ? 'Changer' : 'Nommer'}</button></div>`;
  }
  function organiserMoiHtml() {
    if (ownsAGroup()) return '';
    return `<h3 class="acct-h">Organiser une partie</h3><div class="acct-box acct-g"><div><b>Toi aussi, invite tes joueurs</b><small>${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre ? SPORT.offre.court : 'Gratuit pour 4 joueurs.'} Tu gardes tes invitations actuelles.</small></div><button class="btn small" data-viral type="button">Commencer</button></div>`;
  }
  // Gérer le groupe actif : archiver / rétablir / supprimer (propriétaire seulement)
  function manageGroupHtml() {
    if (S.fromLogin) return '';
    const me = (S.acctGroups || []).find(x => x.gid === Store.gid);
    if (!me || !me.owner) return '';
    return `<h3 class="acct-h">Gérer « ${esc(me.name)} »</h3>
      <section class="card manage-g">
        ${me.archived
          ? `<p class="note">Ce groupe est archivé. Rétablis-le pour recommencer à organiser des parties.</p><button class="btn small" data-grpstate="unarchive" type="button">Rétablir</button>`
          : `<p class="note"><b>Archiver :</b> le groupe passe dans « Groupes archivés », pour toi et pour tous les joueurs. Rien n’est perdu ; tu peux le rétablir.</p><button class="btn ghost small" data-grpstate="archive" type="button">Archiver</button>`}
        <p class="note" style="margin-top:14px"><b>Supprimer :</b> le groupe disparaît pour toi et pour tous les joueurs, avec ses parties, ses dates et ses compétitions. Impossible de revenir en arrière.</p>
        <button class="btn ghost small danger-txt" data-grpstate="delete" type="button">Supprimer</button>
      </section>`;
  }
  async function setGroupState(kind) {
    const me = (S.acctGroups || []).find(x => x.gid === Store.gid); if (!me) return;
    const done = async (flags, msg) => {
      try { await Store.setGroupState(flags); } catch (e) { toast('Impossible : ' + (/permission/i.test(e.message) ? (SG() ? 'seul l’organisateur peut le faire.' : 'seul le propriétaire peut le faire.') : e.message)); return false; }
      S.groups = await Store.listGroups().catch(() => S.groups); S.acctGroups = null; toast(msg); return true;
    };
    if (kind === 'archive') { if (await done({ archived: Date.now() }, `« ${me.name} » est archivé.`)) render(); return; }
    if (kind === 'unarchive') { if (await done({ archived: 0 }, `« ${me.name} » est rétabli.`)) render(); return; }
    openSheet(`<h3>Supprimer « ${esc(me.name)} » ?</h3>
      <p>Le groupe disparaîtra pour toi et pour ses ${(S.players || []).length} joueurs, avec ses parties, ses dates offertes et ses compétitions.</p>
      <p class="warn">C’est définitif. Pour seulement le mettre de côté, choisis plutôt « Archiver ».</p>
      <label>Pour confirmer, écris le nom du groupe<input id="delName" type="text" autocomplete="off" placeholder="${esc(me.name)}"></label>
      <div class="sheet-actions"><button class="btn" id="delGo" type="button" style="background:var(--red)" disabled>Supprimer</button><button class="btn ghost" data-close type="button">Annuler</button></div>`, sh => {
      const inp = sh.querySelector('#delName'), go2 = sh.querySelector('#delGo');
      inp.oninput = () => { go2.disabled = L.norm(inp.value) !== L.norm(me.name); };
      sh.querySelector('[data-close]').onclick = closeSheet;
      go2.onclick = async () => {
        go2.disabled = true;
        if (!(await done({ deleted: Date.now() }, `« ${me.name} » est supprimé.`))) { go2.disabled = false; return; }
        closeSheet();
        const rest = (await Store.myGroupList().catch(() => [])).filter(x => x.gid !== me.gid);
        if (rest.length) openGroup(rest.find(x => !x.archived) || rest[0]);
        else { S.acctGroups = []; go('compte'); setTimeout(newGroupSheet, 400); }
      };
    });
  }
  async function openGroup(x) {
    try { await Store.switchGroup(x); ls.set('pelland.lastGame', null); location.href = location.pathname; } catch (e) { toast(e.message); }
  }
  // Réglages en sections (SPORT.reglagesMenu) : chaque bloc commun (data-rg) va dans une section ; sur ordinateur, seule la
  // section choisie se voit (classe rg-hors, styles.css) ; au téléphone, tout reste l'un sous l'autre, comme avant.
  // « Se déconnecter » a sa propre section si le module la met dans son menu (Le Fanion), sinon il reste sous Profil
  const SECTION_BLOC = { profil: 'profil', get deconnexion() { return (SPORT.reglagesMenu || []).some(x => x[0] === 'deconnexion') ? 'deconnexion' : 'profil'; }, forfait: 'forfait', annuler: 'forfait', factures: 'factures', donnees: 'donnees' };
  // Au téléphone et à l'iPad (Le Fanion, 22 décembre 2026) : une section à la fois aussi ; « Tous les réglages » ouvre la liste
  // des sections (S.rgListe), toucher une section l'affiche. La première section du menu s'ouvre par défaut.
  function sectionsReglages(v) {
    const carte = SPORT.reglagesSections || {};
    v.querySelectorAll('[data-rg]').forEach(b => { b.dataset.sec = carte[b.dataset.rg] || SECTION_BLOC[b.dataset.rg] || 'profil'; });
    const presentes = SPORT.reglagesMenu.map(x => x[0]).filter(k => v.querySelector(`#rgCommuns [data-sec="${k}"]`));
    if (!presentes.includes(S.rgSec)) S.rgSec = presentes[0];
    const cadre = v.querySelector('.rg-cadre'), tous = v.querySelector('[data-rg-tous]');
    const montrer = () => {
      v.querySelectorAll('#rgCommuns [data-sec]').forEach(b => b.classList.toggle('rg-hors', b.dataset.sec !== S.rgSec));
      v.querySelectorAll('[data-rg-sec]').forEach(b => { b.hidden = !presentes.includes(b.dataset.rgSec); b.setAttribute('aria-pressed', b.dataset.rgSec === S.rgSec); });
      if (cadre) cadre.classList.toggle('rg-liste', !!S.rgListe);
      if (tous) tous.setAttribute('aria-expanded', !!S.rgListe);
    };
    v.querySelectorAll('[data-rg-sec]').forEach(b => b.onclick = () => { S.rgSec = b.dataset.rgSec; const etaitListe = S.rgListe; S.rgListe = false; montrer();
      if (etaitListe && tous) { tous.focus(); cadre.scrollIntoView({ block: 'start' }); } });
    if (tous) tous.onclick = () => { S.rgListe = !S.rgListe; montrer();
      if (S.rgListe) { const b = v.querySelector(`[data-rg-sec="${S.rgSec}"]`); if (b) b.focus(); } };
    montrer();
  }
  function bindCompte(v) {
      const rg = v.querySelector('#rgCommuns');
      if (rg && window.Reglages) {
        chargerMesTextos();
        if (S.acctGroups == null) Store.myGroupList().then(l => { S.acctGroups = l; S.myPlayers = l; if (S.view === 'compte') render(); }).catch(() => { S.acctGroups = []; });
        Reglages.monter(rg, { effacement: true, app: (window.APP_CONFIG.HOLDINGAI || {}).app, nom: MARQUE.nomApp, feminin: MARQUE.id === 'lechange' ? false : undefined, tu: true,
          base: { url: window.APP_CONFIG.supabaseUrl, cle: window.APP_CONFIG.supabaseKey },
          surDeconnexion: () => Store.logout(), notifications: true,   // notifications push : sur iPhone, l'écran d'accueil (bloc commun des Réglages)
          propres: el => { el.innerHTML = S.acctGroups == null ? '<p class="note">Chargement…</p>' : reglagesPropresHtml(); } });
        if (MODULE.reglagesMonte) MODULE.reglagesMonte(rg);   // le module range ses blocs (Le Fanion : « Sur cet appareil »)
        if (SPORT.reglagesMenu) sectionsReglages(v);
        if (SPORT.offre) rg.classList.add('rg-offre');   // le bloc commun « Mon forfait » et « Quitter » cèdent la place à ceux de l'app
        const ftl = v.querySelector('[data-fo-telecharger]'); if (ftl) ftl.onclick = () => { const b = rg.querySelector('[data-rg-action="telecharger"]'); if (b) {
          // la section « Mes données » est cachée (Le Fanion) : son message (téléchargé, erreur) s'affiche ici en toast
          const av = rg.querySelector('[data-rg-avis="donnees"]');
          if (av) { const ob = new MutationObserver(() => { const t = av.textContent.trim(); if (t && t !== 'Un instant…') { toast(t); ob.disconnect(); } }); ob.observe(av, { childList: true, characterData: true, subtree: true }); setTimeout(() => ob.disconnect(), 30000); }
          b.click(); toast('Préparation du fichier…'); } };
        const fds = v.querySelector('[data-fo-desab]'); if (fds) fds.onclick = () => { const z = v.querySelector('[data-fo-confirm]'); if (!z) return;
          z.innerHTML = `<div class="rg-confirmer" role="alertdialog"><p>Es-tu certain ? Tes données du Fanion vont disparaître. Pense à les télécharger d’abord.</p>
            <div class="row"><button class="btn small fo-rouge-plein" data-fo-oui type="button">Désabonner</button><button class="btn ghost small" data-fo-non type="button">Garder</button></div></div>`;
          z.querySelector('[data-fo-non]').onclick = () => { z.innerHTML = ''; };
          // Oui : Le Fanion efface tout ce qu'il garde au nom de la personne (effacer_mes_donnees), vide cet appareil,
          // puis le compte retire l'accès de l'app (bouton « Quitter » du bloc commun)
          z.querySelector('[data-fo-oui]').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Effacement…';
            try { if (Store.mode === 'cloud') { const r = await Store.sb.rpc('effacer_mes_donnees', { p_app: (window.APP_CONFIG.HOLDINGAI || {}).app || null }); if (r.error) throw r.error; } }
            catch (err) { b.disabled = false; b.textContent = 'Oui, me désabonner'; return toast('L’effacement n’a pas fonctionné. Réessaie dans un instant.'); }
            Object.keys(localStorage).filter(k => /^(pelland|fanion)\./.test(k)).forEach(k => localStorage.removeItem(k));
            // Bêta : rien ne part pour vrai, le compte commun garde l'accès ; au retour, un monde d'essai neuf est créé
            if (/^beta\./.test(location.hostname)) { toast('Bêta : données effacées. Un monde d’essai neuf t’attend.'); setTimeout(() => { location.href = location.origin + '/'; }, 1200); return; }
            const q = rg.querySelector('[data-rg-action="quitter"]'); if (q) { q.click(); const oui = rg.querySelector('[data-rg-zone="quitter"] [data-c="oui"]'); if (oui) return oui.click(); }
            location.href = location.origin + '/'; }; };
        // « Mon forfait » : le bloc commun dit « Gratuit » (forfait du compte) ; ici, le nom du forfait de l'app
        // (Joueur, Joueur Plus ou Capitaine), comme la bande du haut (Francois, 8 décembre 2026)
        if (SPORT.offre && !SPORT.ouvert) { const nomF = () => { const b = rg.querySelector('[data-rg="forfait"] > p > b'); if (!b || b.textContent !== 'Gratuit') return;
            const f = (typeof modeBeta === 'function' && modeBeta()) || (organisateurPaye() && canOrganize() ? 'organisateur' : aParticipant() ? 'participant' : 'gratuit');
            b.textContent = NF(f) || NF('gratuit'); };
          nomF(); new MutationObserver(nomF).observe(rg, { childList: true, subtree: true }); }
      }
      commonNav(v);
      v.querySelectorAll('[data-gopen]').forEach(b => b.onclick = () => { b.disabled = true; b.textContent = '…'; openGroup(S.acctGroups[+b.dataset.gopen]); });
      v.querySelectorAll('[data-grpstate]').forEach(b => b.onclick = () => setGroupState(b.dataset.grpstate));
      const lo = v.querySelector('#logout2'); if (lo) lo.onclick = () => Store.logout();
      const cp = v.querySelector('#chgPw'); if (cp) cp.onclick = () => openSheet(`<h3>Changer mon mot de passe</h3>
          <label>Nouveau mot de passe<input id="np1" type="password" autocomplete="new-password" placeholder="6 caractères ou plus"></label>
          <label>Confirme<input id="np2" type="password" autocomplete="new-password"></label>
          <p class="note" id="npMsg"></p>
          <div class="row"><button class="btn small" id="npGo" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelector('#npGo').onclick = async () => {
          const a = sh.querySelector('#np1').value, b = sh.querySelector('#np2').value, m = sh.querySelector('#npMsg');
          if (a.length < 6) return m.textContent = 'Au moins 6 caractères.'; if (a !== b) return m.textContent = 'Les deux mots de passe ne sont pas pareils.';
          try { closeSheet(); location.href = HoldingAI.compteUrl; }
          catch (e) { m.textContent = /recent/.test(e.code || '') ? 'Pour ta sécurité : déconnecte-toi, puis « Mot de passe oublié ? » sur l’écran de connexion.' : 'Impossible : ' + (e.code || e.message); }
        };
      });
    }
