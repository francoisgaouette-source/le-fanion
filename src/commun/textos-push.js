  const SMS_API = MARQUE.api + '/api/sms';
  // Bêta (beta.lefanion.ai, demande de Francois, 7 décembre 2026) : rien ne part pour vrai. Textos, notifications et
  // partages sont simulés ; l'app dit ce qui serait parti. Les données (réponses, pointages…) restent les vraies.
  const BETA = /^beta\./.test(location.hostname);
  const simule = (quoi) => toast('Bêta : ' + quoi + ' simulé, rien n’est parti.');
  // Comptes gratuits (demande de Francois, 7 décembre 2026) : chaque texto ou notification qu'un joueur au compte gratuit reçoit
  // l'invite à prendre le forfait Participant. On envoie deux versions : la normale, et celle avec la ligne du forfait.
  function lignePayant() { const l = !SPORT.ouvert && SPORT.offre && SPORT.offre.lignes.find(x => x.nom === NF('participant')); return l ? `Ton compte est gratuit. Profil, résultats, gains et enjeux : forfait ${NF('participant')}, ${l.prix}.` : ''; }
  function joueursGratuits() {
    if (typeof forfaitJoueur !== 'function') return [];
    const vus = new Set(), tous = [...(S.bank || []), ...(S.players || [])].filter(p => p && !vus.has(p.id) && vus.add(p.id));
    return tous.filter(p => p.id !== meId() && forfaitJoueur(p) === 'gratuit');
  }
  const dix = n => String(n || '').replace(/\D/g, '').slice(-10);
  // La liste des « STOP » (Francois, 14 décembre 2026) : un numéro qui a dit STOP ne reçoit plus de texto, ni par le serveur, ni par Messages
  const listeStop = () => (Store.arrets && Store.arrets.gid === Store.gid ? Store.arrets : null);
  const refuseTexto = p => { const l = listeStop(); return !!(l && p && (l.joueurs.has(p.id) || l.nums.has(dix(p.phone)))); };
  const stopPastille = p => refuseTexto(p) ? ' <span class="pl-st none" title="Il a demandé de ne plus recevoir de textos">Pas de texto</span>' : '';
  function trierStop(nums) {
    const l = listeStop(), oui = [], non = []; nums.forEach(n => (l && l.nums.has(dix(n)) ? non : oui).push(n));
    const noms = non.map(n => { const p = [...(S.players || []), ...(S.bank || [])].find(x => dix(x.phone) === dix(n)); return p ? p.name : fmtPhone(dix(n)); });
    return { oui, non, phrase: non.length ? `${noms.join(', ')} ne ${non.length > 1 ? 'veulent' : 'veut'} plus de textos.` : '' };
  }
  // Avant chaque ouverture de Messages, la liste est relue pour le groupe ouvert : un joueur a pu dire STOP depuis, même dans un autre groupe.
  // Rend true seulement si cette lecture réussit (une liste vide est une réussite). L'ancienne liste ne remplace jamais une lecture ratée.
  async function relireStop() {
    const gid = Store.gid, uid = Store.uid; let t;
    try {
      const r = await Promise.race([Store.sb.rpc('textos_arretes', { p_group: gid }), new Promise((_, non) => { t = setTimeout(() => non(new Error('trop long')), 8000); })]);
      if (r.error || !Array.isArray(r.data) || Store.gid !== gid || Store.uid !== uid) return false;
      Store.arrets = { gid, joueurs: new Set(r.data.map(x => x.player_id)), nums: new Set(r.data.map(x => dix(x.phone))) }; return true;
    } catch (e) { return false; } finally { clearTimeout(t); }
  }
  // Où en est la personne quand elle touche « Envoyer ». La lecture peut durer 8 secondes : si le compte, le groupe, la page ou la sélection
  // a changé entre-temps, Messages ne s'ouvre pas après coup. La page est notée après le geste en cours, car l'app change parfois
  // elle-même de page juste après l'envoi (« J'ai le goût de jouer »).
  function momentEnvoi() {
    const page = () => JSON.stringify([S.view, S.offreId, S.rondeSel, S.game && S.game.id]), feuille = () => !$('#sheetWrap').hidden;
    const gid = Store.gid, uid = Store.uid; let p, f, parti = false;
    const change = () => (parti = parti || Store.gid !== gid || Store.uid !== uid || page() !== p || (!f && feuille()));
    // Partir puis revenir compte aussi : on regarde pendant toute l'attente (une minute au plus), et une demande annulée le reste
    const pret = Promise.resolve().then(() => { p = page(); f = feuille(); const t = setInterval(() => { if (change() || Date.now() - debut > 60000) clearInterval(t); }, 100), debut = Date.now(); });
    return { pret, change };
  }
  let dernierMessage = null;   // le dernier message demandé : lui seul s'ouvre
  // Le serveur vient d'apprendre un STOP que l'app ouverte ne connaissait pas : on le retient tout de suite
  function retenirStop(nums) {
    if (!listeStop()) Store.arrets = { gid: Store.gid, joueurs: new Set(), nums: new Set() };
    nums.forEach(n => Store.arrets.nums.add(dix(n))); if (S.view === 'players') render();
  }
  // Réglage : mon propre choix, pour le cellulaire de mon compte
  function mesTextosHtml() {
    const t = S.mesTextos; if (!SPORT.stopTextos || !t || !t.numero) return '';
    const [titre, detail, bouton] = !t.arrete ? ['Tu reçois les textos', 'Les invitations et les rappels de tes organisateurs.', 'Arrêter']
      : t.source === 'texto' ? ['Tu ne reçois plus de textos', 'Tu as répondu STOP. Pour reprendre, réponds START au même numéro.', '']
      : ['Tu ne reçois plus de textos', 'Tes organisateurs le voient. Tes invitations restent dans l’app.', 'Reprendre'];
    return `<h3 class="acct-h">Texto</h3><div class="acct-box acct-g"><div><b>${titre}</b><small>${detail}</small></div>${bouton ? `<button class="btn ghost small" style="min-height:44px" data-mestextos="${t.arrete ? 1 : 0}" type="button">${bouton}</button>` : ''}</div>`;
  }
  async function chargerMesTextos() {
    if (!SPORT.stopTextos || Store.mode !== 'cloud' || !Store.uid || S.mesTextos !== undefined) return;
    S.mesTextos = null;
    try { const r = await Store.sb.rpc('mes_textos'); if (!r.error && r.data) { S.mesTextos = r.data; if (S.view === 'compte') render(); } } catch (e) { }
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-mestextos]'); if (!b) return;
    const recevoir = b.dataset.mestextos === '1'; b.disabled = true;
    try {
      const r = await Store.sb.rpc('mes_textos', { p_recevoir: recevoir }); if (r.error) throw r.error;
      S.mesTextos = r.data; toast(r.data.arrete ? 'C’est noté : plus de textos.' : 'Tu recevras de nouveau les textos.');
      S.players = await Store.listPlayers().catch(() => S.players);
    } catch (x) { toast('Ça n’a pas marché. Réessaie dans un instant.'); }
    render();
  });
  // =====================================================================
  // Notifications de l'app (Web Push) : gratuites, envoyées par le serveur Fanion aux membres abonnés du groupe
  // =====================================================================
  const PUSH_API = MARQUE.api + '/api/push', PUSH_KEY = 'BOTntJP973w0RiGfVtYr4Lh2Edy0_GwQeqtkp4tLXHez-BEiVKdv0DiBHlKY-0WgPi6zOGeKhdbbBmrH6s_JXzU';
  const Push = {
    supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
    // iPhone : les notifications n'existent que pour l'app ajoutée à l'écran d'accueil
    needsInstall() { return /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || (matchMedia && matchMedia('(display-mode: standalone)').matches)); },
    perm() { return 'Notification' in window ? Notification.permission : 'unsupported'; },
    async sub() { try { const r = await navigator.serviceWorker.ready; return await r.pushManager.getSubscription(); } catch (e) { return null; } },
    key() { const s = PUSH_KEY.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); },
    // Abonnement du téléphone avec la clé actuelle (un ancien abonnement fait avec une autre clé est refait)
    async abonner(reg) {
      let sub = await reg.pushManager.getSubscription();
      if (sub) {
        try { const k = sub.options && sub.options.applicationServerKey; const a = k ? new Uint8Array(k) : null, b = this.key(); if (!a || a.length !== b.length || a.some((x, i) => x !== b[i])) { await sub.unsubscribe(); sub = null; } } catch (e) { }
      }
      return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.key() });
    },
    // Abonne ce téléphone ; un document par groupe du compte (subs/<uid>_<groupe>)
    async enable() {
      if (!this.supported()) throw new Error(this.needsInstall() ? 'Ajoute d’abord l’app à ton écran d’accueil.' : 'Ce navigateur ne reçoit pas les notifications.');
      const p = await Notification.requestPermission();
      if (p !== 'granted') throw new Error('Notifications refusées. Tu peux les permettre dans les réglages du téléphone.');
      const reg = await navigator.serviceWorker.ready;
      const sub = await this.abonner(reg);
      await this.save(sub);
      ls.set('pelland.push', 1);
    },
    async save(sub) {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      let mine = []; try { mine = await Store.myPlayers(); } catch (e) { }
      if (!mine.length && meId()) mine = [{ id: meId(), groupId: Store.gid }];
      const js = sub ? JSON.stringify(sub) : '';
      // Groupes quittés : leur abonnement est retiré (on ne reçoit plus rien d'un groupe dont on n'est plus membre)
      const avant = ls.get('pelland.push.groupes', []), maintenant = mine.map(p => p.groupId || 'pelland');
      for (const g of avant.filter(g => !maintenant.includes(g))) { try { await Store.deletePushSub(g); } catch (e) { } }
      ls.set('pelland.push.groupes', maintenant);
      for (const p of mine) { const g = p.groupId || 'pelland'; try { await Store.savePushSub(g, p.id, js, js ? 'actif' : (this.etatAct || 'a_activer')); } catch (e) { console.warn('abonnement', g, e.message); } }
    },
    async disable() {
      const sub = await this.sub(); if (sub) { try { await sub.unsubscribe(); } catch (e) { } }
      ls.set('pelland.push', 0);
      if (Store.mode !== 'cloud' || !Store.uid) return;
      let mine = []; try { mine = await Store.myPlayers(); } catch (e) { }
      const gs = new Set(mine.map(p => p.groupId || 'pelland').concat([Store.gid]));
      for (const g of gs) { try { await Store.deletePushSub(g); } catch (e) { } }
    },
    // Garde l'abonnement à jour (nouveau groupe, abonnement renouvelé par le navigateur)
    // Membre d'un groupe = notifications actives : dès que le téléphone les permet, l'abonnement est (re)fait sans rien demander
    // État vu par l'organisateur (Joueurs) : actif, bloque, a_activer, a_installer, non_supporte
    etat() { return !this.supported() ? (this.needsInstall() ? 'a_installer' : 'non_supporte') : this.perm() === 'denied' ? 'bloque' : this.perm() === 'granted' ? 'actif' : 'a_activer'; },
    async signaler() {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      const e = this.etat(); if (e === 'actif' || ls.get('pelland.push.etat', '') === e + ':' + Store.gid) return;
      this.etatAct = e; try { await this.save(null); ls.set('pelland.push.etat', e + ':' + Store.gid); } catch (x) { }
    },
    async refresh() {
      if (this.perm() !== 'granted' || !this.supported()) return this.signaler();
      if (Store.mode !== 'cloud' || !Store.uid) return;
      try {
        const reg = await navigator.serviceWorker.ready;
        const s = await this.abonner(reg);
        await this.save(s); ls.set('pelland.push', 1); ls.set('pelland.push.etat', '');
      } catch (e) { this.etatAct = 'a_activer'; }
    },
    on() { return this.perm() === 'granted' && !!ls.get('pelland.push', 0); },
    // Avertit les membres du groupe (sauf soi) ; playerIds = seulement ces joueurs
    async notify(data) {
      if (Store.mode !== 'cloud' || !Store.uid) return;
      const ligne = lignePayant(), gr = ligne && !data.sauf ? joueursGratuits().map(p => p.id).filter(id => !data.playerIds || data.playerIds.includes(id)) : [];
      if (gr.length) {
        const autres = data.playerIds ? data.playerIds.filter(id => !gr.includes(id)) : null;
        if (!autres || autres.length) await this.notify({ ...data, sauf: gr });
        return this.notify({ ...data, playerIds: gr, sauf: [], body: ((data.body || '') + ' ' + ligne).trim() });
      }
      if (BETA) return simule(data.sauf && !data.sauf.length ? `avis avec le forfait ${NF('participant')} aux comptes gratuits` : 'avis aux membres');
      try { const tok = await Store.token(); await fetch(PUSH_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ groupId: Store.gid, ...data }) }); } catch (e) { console.warn('notification', e.message); }
    }
  };
  function pushCard() {
    if (Store.needLogin || Store.mode !== 'cloud') return '';
    if (Push.on()) return '';
    const bloque = Push.perm() === 'denied';
    const install = Push.needsInstall();
    if (!install && !Push.supported()) return '';
    return `<section class="card push-card"><span class="push-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.4A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.6L18 12.6V9a6 6 0 0 0-6-6z" fill="currentColor"/><path d="M9.5 19a2.5 2.5 0 0 0 5 0" fill="currentColor"/></svg></span>
      <div><h3>Être averti</h3><p>Si tu veux, les notifications t’avertissent des nouvelles dates, des rappels, du début des parties et des résultats. Tu peux les couper en tout temps.</p>
      ${bloque ? '<p class="note"><b>Elles sont bloquées sur ce téléphone.</b> Permets-les dans les réglages : iPhone, Réglages → Notifications → ' + APP + ' ; Android, appui long sur l’icône ' + MARQUE.duNom + ' → Infos sur l’appli → Notifications. Puis rouvre l’app.</p>'
        : `<div class="row">${install ? '<button class="btn small" data-onbact="ecran" type="button">Comment</button>' : '<button class="btn small" data-pushon type="button">Activer</button>'}</div>`}
      ${install ? '<p class="note">Sur iPhone, les notifications fonctionnent une fois l’app ajoutée à l’écran d’accueil. Ouvre-la ensuite par son icône.</p>' : ''}</div></section>`;
  }
  document.addEventListener('click', async e => {
    const t = e.target.closest && e.target.closest('[data-pushon]'); if (!t) return;
    e.preventDefault();
    t.disabled = true;
    try { await Push.enable(); toast('Notifications activées.'); } catch (x) { toast(x.message); Push.signaler(); }
    render();
  });

  async function smsService() {
    if (S.smsReady != null) return S.smsReady;
    try { const r = await fetch(SMS_API + '/status'); S.smsReady = r.ok && !!(await r.json()).ready; } catch (e) { S.smsReady = false; }
    return S.smsReady;
  }
  // Rend false quand rien n'est parti et que Messages ne s'est pas ouvert (la relance n'est alors pas comptée)
  async function openSms(nums, text, version, moment) {
    if (!moment && SPORT.stopTextos && Store.mode === 'cloud') moment = momentEnvoi();
    nums = (nums || []).filter(Boolean);
    if (!version && nums.length) {
      const t = trierStop(nums);
      if (!t.oui.length) { toast(t.phrase + ' Rien n’est parti.'); return false; }
      if (t.non.length) { const parti = await openSms(t.oui, text, undefined, moment); setTimeout(() => toast(t.phrase), 3200); return parti; }
    }
    // Comptes gratuits : leur texto porte la ligne du forfait Participant (envoi automatique seulement : Messages n'ouvre qu'un texto)
    const ligne = !version && lignePayant(), gr = ligne ? new Set(joueursGratuits().map(p => dix(p.phone)).filter(Boolean)) : new Set();
    const aGr = nums.filter(n => gr.has(dix(n)));
    if (aGr.length && (BETA || (Store.mode === 'cloud' && await smsService()))) {
      const autres = nums.filter(n => !gr.has(dix(n)));
      const a = autres.length ? await openSms(autres, text, 'normal', moment) : false, b = await openSms(aGr, text + '\n\n' + ligne, 'gratuit', moment);
      return a === false && b === false ? false : undefined;
    }
    if (BETA && version === 'gratuit') return simule(`texto avec le forfait ${NF('participant')} à ${nums.length} compte${nums.length > 1 ? 's' : ''} gratuit${nums.length > 1 ? 's' : ''}`);
    if (BETA) return simule(`texto à ${nums.length || 'aucun'} joueur${nums.length > 1 ? 's' : ''}`);
    if (Store.mode === 'cloud' && nums.length && await smsService()) {
      try {
        const tok = await Store.token();
        const r = await fetch(SMS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ to: nums, text }) });
        const d = await r.json().catch(() => ({}));
        // La liste des STOP ne répond pas : on ne sait pas qui a dit STOP, donc Messages ne s'ouvre pas non plus
        if (d.listeStop === false) { toast('Rien n’est parti : la liste des STOP ne répond pas. Réessaie dans un instant.'); return false; }
        const refus = (d.failed || []).filter(x => x.stop).map(x => x.to);
        if (refus.length) {
          retenirStop(refus); const { phrase } = trierStop(refus); nums = nums.filter(n => !refus.includes(dix(n)));
          if (!nums.length) { toast(phrase + ' Rien n’est parti.'); return false; }
          setTimeout(() => toast(phrase), 3200); d.failed = d.failed.filter(x => !x.stop);
        }
        if (r.ok && d.sent) { toast(`Texto envoyé à ${d.sent} joueur${d.sent > 1 ? 's' : ''}${(d.failed || []).length ? ` · ${d.failed.length} non envoyé${d.failed.length > 1 ? 's' : ''}` : ''}.`); return; }
        toast('Envoi automatique impossible' + (d.error ? ' : ' + d.error : '') + '. Messages s’ouvre à la place.');
      } catch (e) { }
    }
    return openSmsApp(nums, text, moment);
  }
  function openSmsApp(nums, text, moment) {
    if (!nums.length || !SPORT.stopTextos || Store.mode !== 'cloud') return ouvrirMessages(nums, text);
    return ouvrirApresLecture(nums, text, moment || momentEnvoi());
  }
  async function ouvrirApresLecture(nums, text, moment) {
    const moi = dernierMessage = { cle: nums.join() + '|' + text }, non = phrase => { if (phrase) toast(phrase); return false; };
    await moment.pret; const lue = await relireStop();
    if (dernierMessage !== moi) return non(dernierMessage.cle === moi.cle ? '' : 'Un seul message à la fois : seul le dernier s’ouvre.');
    if (moment.change()) return non('Messages ne s’ouvre pas : tu as changé de page ou de choix. Recommence pour envoyer.');
    if (!lue) return non('Messages ne s’ouvre pas : la liste des STOP ne répond pas. Réessaie dans un instant.');
    return ouvrirMessages(nums, text);
  }
  // Messages passe par-dessus l'app et cache l'avis : on le redit une fois, au retour
  function direAuRetour(phrase) {
    const debut = Date.now(), f = () => {
      if (document.hidden && Date.now() - debut < 5000) return;
      document.removeEventListener('visibilitychange', f); if (!document.hidden) toast(phrase);
    };
    toast(phrase); document.addEventListener('visibilitychange', f);
  }
  function ouvrirMessages(nums, text) {
    if (nums.length) { const t = trierStop(nums); if (!t.oui.length) { toast(t.phrase + ' Rien n’est parti.'); return false; } nums = t.oui; if (t.non.length && !BETA) direAuRetour(t.phrase); }
    if (BETA) return simule('texto');
    const body = encodeURIComponent(text), ios = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
    const url = ios ? `sms:/open?addresses=${nums.join(',')}&body=${body}` : `sms:${nums.join(',')}?body=${body}`;
    window.__lastSms = url; (window.top || window).location.href = url;
  }
