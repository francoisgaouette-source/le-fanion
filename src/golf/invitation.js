  // =====================================================================
  // Un lien propre à chaque joueur (engin commun Invitation, étape 2 ; Francois, 21 décembre 2026).
  // Le lien : ?offre=<id>#i=<jeton>. Le jeton est fait par la base, rendu une seule fois, et ne passe jamais par le serveur (après #).
  // Le joueur répond sans compte et seulement pour lui : c'est la base qui sait qui il est (supabase/migrations/20261222_invitation_fanion.sql).
  // Les anciens liens ?offre=<id> marchent comme avant. Aucun envoi automatique ici : l'organisateur touche « Envoyer » ou « Copier ».
  // =====================================================================
  const jetonDuLien = h => (/^#i=([0-9a-f]{64})$/.exec(String(h || '')) || [])[1] || '';
  const lienPerso = (o, jeton) => `${lienOffre(o)}#i=${jeton}`;
  const membreDe = (o, p) => o.id + ':' + p.id;
  Object.assign(Store, {
    async inv(fn, args) { return ok(await this.sb.rpc(fn, args)); },
    // Un nouveau lien pour ce joueur : l'ancien, s'il y en avait un, est retiré
    async inviterPerso(o, p) {
      const d = dix(p.phone);
      const r = await this.inv('inv_inviter', { p_app: 'fanion', p_groupe: o.groupId, p_membre: membreDe(o, p), p_prenom: prenomDe(p.name).slice(0, 40), p_tel: d.length === 10 ? '+1' + d : null,
        p_quoi: court(o.course).slice(0, 120), p_questions: {}, p_invitant: prenomDe(monNomDans(o.groupId)).slice(0, 40), p_jours: Math.max(7, Math.ceil((Math.max(...o.dates) - Date.now()) / 864e5) + 2) });
      return { lien: lienPerso(o, r.jeton), arret: !!r.arret };
    },
    async noterInvite(o, p, canal) { return this.inv('inv_noter_envoi', { p_app: 'fanion', p_groupe: o.groupId, p_membre: membreDe(o, p), p_canal: canal, p_relance: false }); },
  });

  // ---------- L'organisateur : qui a reçu et ouvert son lien ----------
  const liensPermis = o => Store.mode === 'cloud' && !!Store.uid && !S.sansCompte && canOrganize() && monCoin(o) && !!o.groupId && o.dates.some(dt => dt > Date.now());
  const invitesPerso = o => { const moi = L.norm(monNomDans(o.groupId)); return (o.invites || (S.players || []).map(p => p.name)).map(n => (S.players || []).find(p => L.norm(p.name || '') === L.norm(n))).filter((p, i, l) => p && L.norm(p.name) !== moi && l.indexOf(p) === i); };
  const envoiDe = (o, p) => ((S.invEtat || {}).gid === o.groupId && S.invEtat.par[membreDe(o, p)]) || null;
  async function chargerEnvois(o, force) {
    const x = S.invEtat || {}; if (S.invCharge || (!force && x.gid === o.groupId && Date.now() - x.at < 14000)) return;
    S.invCharge = true;
    try {
      const par = {}; (await Store.inv('inv_etat', { p_app: 'fanion', p_groupe: o.groupId }) || []).forEach(r => { par[r.membre] = { envoye: !!r.envoyee_le, vu: !!r.vu_le }; });
      const change = x.gid !== o.groupId || JSON.stringify(par) !== JSON.stringify(x.par); S.invEtat = { gid: o.groupId, at: Date.now(), par };
      if (change && !force && $('#sheetWrap').hidden && !S.orgDraft) render();
    } catch (e) { S.invEtat = { gid: o.groupId, at: Date.now(), par: x.gid === o.groupId ? x.par : {} }; }   // hors ligne : on réessaie plus tard
    finally { S.invCharge = false; }
  }
  // Dans la liste des invités : « Lien ouvert » ou « Lien envoyé » au lieu de « Pas encore répondu »
  function motEnvoi(o, nom) {
    if (!liensPermis(o)) return '';
    const p = (S.players || []).find(x => L.norm(x.name || '') === L.norm(nom)), e = p && envoiDe(o, p);
    return !e ? '' : e.vu ? 'Lien ouvert' : e.envoye ? 'Lien envoyé' : '';
  }
  function liensBoutonHtml(o) { if (!liensPermis(o) || !invitesPerso(o).length) return ''; chargerEnvois(o); return `<div class="row"><button class="btn ghost small" type="button" data-liens="${esc(o.id)}">Lien</button></div>`; }

  // ---------- Envoyer ou copier ----------
  const texteLien = (o, p, lien) => `Salut ${prenomDe(p.name)} ! ${prenomDe(monNomDans(o.groupId))} t’invite à jouer (${court(o.course)}, ${o.dates.length > 1 ? o.dates.length + ' dates' : fmtDate(o.dates[0], o)}). Réponds ici, sans compte : ${lien}`;
  // Rend false si rien n'est parti (STOP, erreur) : l'envoi n'est alors pas noté
  async function envoyerLien(o, p) {
    if (!p.phone || refuseTexto(p)) return false;
    const { lien, arret } = await Store.inviterPerso(o, p); if (arret) { retenirStop([p.phone]); return false; }
    const auto = BETA || await smsService();
    // Noté avant d'ouvrir Messages : sur le téléphone, l'app passe alors à l'arrière-plan
    const n = await Store.noterInvite(o, p, auto ? 'texto' : 'sms'); if (n && n.ok === false) return false;
    return await openSms([dix(p.phone)], texteLien(o, p, lien)) !== false;
  }
  async function copierLien(o, p) {
    const { lien } = await Store.inviterPerso(o, p); await Store.noterInvite(o, p, 'copie');
    try { await navigator.clipboard.writeText(lien); toast(`Le lien de ${prenomDe(p.name)} est copié.`); return ''; } catch (e) { return lien; }
  }
  function liensSheet(o) {
    const repondu = p => offreReps(o).some(r => L.norm(r.name || '') === L.norm(p.name));
    let occupe = false, montre = {};
    const draw = sh => {
      const l = invitesPerso(o), aEnvoyer = l.filter(p => p.phone && !refuseTexto(p) && !repondu(p) && !(envoiDe(o, p) || {}).envoye), auto = BETA || S.smsReady;
      const etat = p => { const e = envoiDe(o, p) || {}; return repondu(p) ? 'A répondu' : e.vu ? 'Lien ouvert' : e.envoye ? 'Lien envoyé' : refuseTexto(p) ? 'Pas de texto' : p.phone ? 'À envoyer' : 'Pas de cellulaire'; };
      sh.innerHTML = `<h3>Un lien par joueur</h3><p class="note">Chaque joueur répond avec son propre lien, sans compte, et personne ne peut répondre à sa place. Un nouveau lien remplace l’ancien.</p>
        <ul class="liens-l">${l.map(p => `<li><div><b>${esc(p.name)}</b><small>${etat(p)}</small></div>
          ${p.phone && !refuseTexto(p) ? `<button class="btn small" type="button" data-lenvoi="${esc(p.id)}" ${occupe ? 'disabled' : ''} aria-label="Envoyer à ${esc(p.name)}">Envoyer</button>` : ''}<button class="btn ghost small" type="button" data-lcopie="${esc(p.id)}" ${occupe ? 'disabled' : ''} aria-label="Copier le lien de ${esc(p.name)}">Copier</button>
          ${montre[p.id] ? `<input type="text" readonly value="${esc(montre[p.id])}" aria-label="Lien de ${esc(p.name)}">` : ''}</li>`).join('')}</ul>
        <div class="row">${auto && aEnvoyer.length > 1 ? `<button class="btn sms-btn" type="button" data-ltous ${occupe ? 'disabled' : ''}>${occupe ? 'Un instant…' : `Tous (${aEnvoyer.length})`}</button>` : ''}<button class="btn ghost small" type="button" data-close>Fermer</button></div>`;
      const faire = f => async () => { if (occupe) return; occupe = true; draw(sh); try { await f(); } catch (e) { toast('Ça n’a pas marché. Réessaie dans un instant.'); } await chargerEnvois(o, true); occupe = false; if (!$('#sheetWrap').hidden && sh.querySelector('.liens-l')) draw(sh); };
      const joueur = id => l.find(p => p.id === id);
      sh.querySelectorAll('[data-lenvoi]').forEach(b => b.onclick = faire(async () => { const p = joueur(b.dataset.lenvoi); if (!await envoyerLien(o, p)) toast(`Rien n’est parti pour ${prenomDe(p.name)}.`); }));
      sh.querySelectorAll('[data-lcopie]').forEach(b => b.onclick = faire(async () => { const x = await copierLien(o, joueur(b.dataset.lcopie)); if (x) montre[b.dataset.lcopie] = x; }));
      const t = sh.querySelector('[data-ltous]');
      if (t) t.onclick = faire(async () => { let n = 0; for (const p of aEnvoyer) if (await envoyerLien(o, p)) n++; toast(`${BETA ? 'Bêta : ' : ''}${n} texto${n > 1 ? 's' : ''} ${BETA ? 'simulé' : 'envoyé'}${n > 1 ? 's' : ''}, un par joueur${BETA ? '. Rien n’est parti.' : '.'}`); });
      sh.querySelector('[data-close]').onclick = () => { closeSheet(); render(); };
    };
    openSheet('', draw);
    Promise.all([chargerEnvois(o, true), BETA ? null : smsService()]).then(() => { const sh = $('#sheet'); if (!occupe && !$('#sheetWrap').hidden && sh.querySelector('.liens-l')) draw(sh); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-liens]'); if (b) { const o = (S.offres || []).find(x => x.id === b.dataset.liens); if (o) liensSheet(o); return; }
    const a = e.target.closest && e.target.closest('[data-oarret]'); if (a) { a.disabled = true; Store.inv('inv_arreter_textos', { p_jeton: S.inviteJeton }).then(() => { S.inviteArret = true; render(); }).catch(() => { a.disabled = false; toast('Ça n’a pas marché. Réessaie dans un instant.'); }); }
  });

  // ---------- Le joueur : son lien ----------
  // Le jeton est lu au démarrage, retiré de l'adresse, et gardé pour l'onglet : un rechargement marche encore
  function lireJeton() {
    const id = new URLSearchParams(location.search).get('offre'); if (!id) return '';
    const cle = 'fanion.lien.' + id; let j = jetonDuLien(location.hash);
    try { if (j) { sessionStorage.setItem(cle, j); history.replaceState(history.state, '', location.pathname + location.search); } else j = sessionStorage.getItem(cle) || ''; } catch (e) { }
    return j;
  }
  S.inviteJeton = lireJeton();
  // L'invitation du joueur sans compte : par son lien personnel, sinon par l'ancien lien (le même pour tous)
  async function chargerInvitation(id) {
    if (!S.inviteJeton) return Store.offrePublique(id);
    let r; try { r = await Store.inv('invitation_voir', { p_jeton: S.inviteJeton }); } catch (e) { S.lienPanne = true; return null; }
    if (!r || !r.ok || !r.offre || r.offre.id !== id) { S.lienMort = true; return null; }
    S.inviteNom = r.nom; S.inviteTextos = !!r.textos; S.inviteArret = !!r.arret; return r.offre;
  }
  const lienMortHtml = () => S.lienPanne ? '<section class="card"><h2>Pas de réponse</h2><p class="note">Vérifie ta connexion, puis rouvre ton lien.</p></section>'
    : `<section class="card"><h2>Ce lien ne marche plus</h2><p class="note">Il a peut-être été remplacé : ouvre le plus récent, ou demande à ton organisateur de te le renvoyer. Avec ton compte, tu peux aussi répondre dans l’app.</p><button class="btn" type="button" data-ocontinuer>Continuer</button></section>`;
  const lienPiedHtml = () => !S.sansCompte || !S.inviteJeton || !S.inviteTextos ? '' : S.inviteArret ? '<p class="note">Tu ne reçois plus de textos du Fanion.</p>'
    : '<p class="note">Tu ne veux plus de textos du Fanion ? <button class="linkbtn" type="button" data-oarret>Arrêter</button></p>';
  // Enregistre la réponse sans compte ; rend la clé de la réponse
  async function repondreInvitation(o, me, key, rep) {
    if (!S.inviteJeton) {
      try { await Store.repondreSansCompte(o.id, me, key, rep); return key; }
      catch (x) { throw /lien_personnel/.test(x.message) ? new Error(`${prenomDe(me)} a reçu son propre lien : réponds avec celui-là, ou avec ton compte.`) : x; }
    }
    const r = await Store.inv('invitation_repondre', { p_jeton: S.inviteJeton, p_rep: rep });
    if (!r.ok) throw new Error({ lien_invalide: 'ce lien a été remplacé, ouvre le plus récent.', foursomes: 'les foursomes sont formés, touche « Continuer » pour changer ta réponse avec ton compte.' }[r.raison] || 'réessaie dans un instant.');
    return r.cle;
  }
