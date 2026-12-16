  // ---------------- Propriétaire et forfait du groupe ----------------
  // Forfait gardé dans players/_groupe_<g> : plan = 'groupe' (16 joueurs, payé) et paidUntil (ms). Sans forfait : Gratuit, 4 joueurs.
  // Un seul nom par forfait (Francois, 13 décembre 2026) : un sport qui a ses prix (SPORT.offre, Le Fanion) dit Invité / Capitaine
  // (SPORT.offre.noms) plutôt que les anciens forfaits à la saison (Gratuit, Groupe, Club, Ligue) ; L'Échange garde Gratuit et Groupe.
  const NG = () => SPORT.offre ? NF('gratuit') : 'Gratuit', NP = () => SPORT.offre ? NF('organisateur') : 'Groupe';
  function planOf(gr) {
    const p = planBrut(gr);
    if (SPORT.offre && p.name !== 'Test') p.name = p.name === 'Gratuit' ? NF('gratuit') : NF('organisateur');
    return p;
  }
  function planBrut(gr) {
    gr = gr || curGroup();
    // Limite donnée par Fanion (groupe de test, entente spéciale) : l'emporte sur le forfait
    // Période d'ouverture (SPORT.ouvert, 10 décembre 2026) : tout est gratuit jusqu'à SPORT.ouvert.max joueurs actifs, même pour un groupe
    // qui a un forfait dans la base (ex. bêta : « organisateur » à 500) ; « ouvert » le distingue d'un vrai forfait payé (16 décembre 2026)
    if (SPORT.ouvert && !(Number(gr.maxJoueurs) > 0)) return { name: 'Gratuit', max: SPORT.ouvert.max, until: null, paid: true, ouvert: true };
    if (Number(gr.maxJoueurs) > 0) { const b = gr.plan === 'groupe' && (!gr.paidUntil || gr.paidUntil > Date.now()); return { name: b ? 'Groupe' : 'Test', max: Number(gr.maxJoueurs), until: b ? gr.paidUntil || null : null, paid: true }; }
    const f = forfaits().find(x => x.plan === gr.plan);
    if (f && (!gr.paidUntil || gr.paidUntil > Date.now())) return { name: f.nom, max: f.max, until: gr.paidUntil || null, paid: true, plan: f.plan };
    return { name: 'Gratuit', max: 4, until: null, paid: false, expired: !!f };
  }
  // Forfaits payants du sport (L'Échange : le forfait Groupe de 16 joueurs)
  function forfaits() { return SPORT.forfaits || [{ plan: 'groupe', nom: 'Groupe', max: 16, prix: 49 }]; }
  // Le forfait suivant (plus de joueurs), ou rien si on a déjà le plus grand
  function forfaitSuivant(pl) {
    pl = pl || planOf();
    if (SPORT.offre) return pl.paid ? null : { ...(forfaits().find(x => x.plan === 'organisateur') || { plan: 'organisateur', max: 500 }), nom: NF('organisateur') };
    return forfaits().find(x => x.max > pl.max) || null;
  }
  // ---------------- Qui a accès à quoi (Le Fanion, décision de Francois, 6 décembre 2026) ----------------
  // Seulement si le sport a ses prix (SPORT.offre) ; L'Échange garde tout ouvert. Dans la base, seul Fanion change le
  // forfait d'un groupe (plan, paid_until) : la console, ou plus tard le paiement Stripe.
  // - Organisateur : son coin a un forfait actif (planOf().paid).
  // - Participant : joueur actif (membre) chez au moins un organisateur qui a son forfait. (Le Participant payé seul viendra avec Stripe.)
  // - Gratuit : répondre aux invitations et jouer ses parties (SPORT.vuesGratuites), rien d'autre.
  // Testeur bêta : le mode choisi (gratuit, payant, organisateur) l'emporte. Sans compte (essai, mode local) : tout est ouvert,
  // sauf si l'appareil a « fanion.essaiAcces » (pour essayer le blocage hors ligne).
  const accesVerifie = () => !!SPORT.offre && (Store.mode === 'cloud' ? !S.sansCompte && !Store.needLogin : !!ls.get('fanion.essaiAcces', 0));
  const planPaye = r => planOf({ plan: r.plan, paidUntil: r.paid_until, maxJoueurs: r.max_joueurs }).paid;
  function organisateurPaye() {
    if (SPORT.ouvert || !accesVerifie()) return true;
    const m = modeBeta(); if (m) return m === 'organisateur';
    return planOf().paid;
  }
  function aParticipant() {
    if (SPORT.ouvert || !accesVerifie()) return true;
    const m = modeBeta(); if (m) return m !== 'gratuit';
    if (Store.mode !== 'cloud') return planOf().paid && meId() && ((S.players || []).find(p => p.id === meId()) || {}).membre !== false;
    return (Store._mesGroupes || []).some(r => !r.deleted && (r.joueur || {}).membre !== false && planPaye(r));
  }
  // L'écran demandé est-il fermé ? '' s'il est ouvert, sinon le forfait qu'il faut
  function vueFermee(view) {
    const libres = SPORT.vuesGratuites; if (!libres || libres.includes(view) || view === 'vitrineOrg' || view === 'vitrinePlus' || view === 'forfaits' || aParticipant()) return '';
    return 'participant';
  }
  // Le forfait de chaque joueur dans Mes joueurs (demande de Francois, 7 décembre 2026) : organisateur, payant ou gratuit.
  // Organisateur : le propriétaire du coin, ou un joueur qui a son propre forfait Organisateur (p.forfait). Payant : son propre
  // forfait Participant, ou joueur actif chez un organisateur qui a son forfait (inclus). Gratuit : le reste. Sans compte : rien (nom en rouge).
  function forfaitJoueur(p) {
    if (SPORT.ouvert || !SPORT.offre || !p || !hasAccepted(p)) return '';
    if (p.id === meId() && modeBeta()) return modeBeta();
    if (p.id === ownerId() || p.forfait === 'organisateur') return 'organisateur';
    if (p.forfait === 'participant' || (p.membre !== false && planOf().paid)) return 'payant';
    return 'gratuit';
  }
  // Les noms des forfaits viennent du sport (Le Fanion : Joueur, Joueur Plus, Capitaine, Francois, 8 décembre 2026)
  function NF(k) { return ((SPORT.offre || {}).noms || {})[k] || { gratuit: 'Gratuit', participant: 'Participant', organisateur: 'Organisateur' }[k]; }
  function forfaitPastille(p) {
    const f = forfaitJoueur(p); if (!f) return '';
    const inclus = f === 'payant' && p.forfait !== 'participant' && p.id !== meId();
    // Un seul organisateur par groupe (Francois, 7 décembre 2026) : un joueur qui a son propre forfait Organisateur
    // l'a pour son groupe à lui. Ici, c'est un joueur : on le dit clairement, avec une autre pastille.
    if (f === 'organisateur' && p.id !== ownerId() && !(p.id === meId() && modeBeta())) return ` <span class="pl-st fp-autre" title="${esc(`Il a son propre forfait ${NF('organisateur')}, pour son groupe à lui. Ici, dans ton groupe, c’est un joueur.`)}">${NF('organisateur')} d’un autre groupe</span>`;
    const t = { organisateur: [NF('organisateur'), 'Forfait ' + NF('organisateur')], payant: [NF('participant'), inclus ? `Forfait ${NF('participant')}, inclus par ton forfait ${NF('organisateur')}` : 'Forfait ' + NF('participant')], gratuit: [NF('gratuit'), 'Compte gratuit : il répond aux invitations et joue ses parties'] }[f];
    // Forfait Participant offert par l'organisateur : « Inclus par vous » plutôt que « Payant » (demande de Francois, 7 décembre 2026)
    if (inclus) return ` <span class="pl-st fp-${f}" title="${esc(t[1])}">${meId() === ownerId() ? 'Inclus par toi' : 'Inclus par l’organisateur'}</span>`;
    return ` <span class="pl-st fp-${f}" title="${esc(t[1])}">${t[0]}</span>`;
  }
  // Compte gratuit qui reçoit une communication (invitation, rappel, relance) : on l'invite à prendre le forfait Participant
  // (demande de Francois, 7 décembre 2026). Montré sur l'écran où mène chaque texto et notification (l'invitation).
  function incitationPayant() {
    if (!SPORT.offre || S.sansCompte || aParticipant()) return '';
    const o = SPORT.offre, prix = (o.lignes.find(x => x.nom === NF('participant')) || {}).prix || '';
    return `<section class="card incite-payant"><h2>Passe au forfait ${NF('participant')}</h2>
      <p class="note">Ton compte est gratuit : tu réponds aux invitations et tu joues. Avec le forfait ${NF('participant')}${prix ? ' (' + esc(prix) + ', plus taxes)' : ''}, tu as aussi ton profil, tes résultats et tes gains, les enjeux, Samuel et Apprendre.</p>
      <div class="row"><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('participant'))}">Prendre le forfait ${NF('participant')}</a></div>
      <p class="note" style="font-size:13px">Si ton organisateur a le forfait ${NF('organisateur')}, tu l’as sans payer. Annulable en tout temps.</p></section>`;
  }
  // Ce qu'on montre à la place d'un écran fermé (et sur l'accueil d'un compte gratuit)
  function verrouHtml(court) {
    const o = SPORT.offre, org = ownsAGroup(), ligne = k => o.lignes.find(x => x.nom === k) || {};
    const mail = `<a class="btn${court ? ' ghost small' : ''}" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent(org ? 'Forfait ' + NF('organisateur') : 'Forfait ' + NF('participant'))}">Nous écrire</a>`;
    const texte = org
      ? `Ton forfait ${NF('organisateur')} n’est pas encore actif. Il donne les rondes, les invitations, les quatuors, les paris et ton Groupe, et tes joueurs actifs ont tout le reste sans payer : ${ligne(NF('organisateur')).prix}, plus taxes.`
      : `Ton compte gratuit sert à répondre aux invitations et à jouer tes parties. Le profil, les résultats et l’argent, les paris, Samuel et Apprendre viennent avec le forfait ${NF('participant')}, ${ligne(NF('participant')).prix}, plus taxes. Si ton organisateur a le forfait ${NF('organisateur')}, tu l’as sans payer.`;
    return `<section class="card verrou"><h2>${org ? 'Organiser avec ' + esc(MARQUE.nom) : `Avec le forfait ${NF('participant')}`}</h2><p class="note">${esc(texte)}</p>
      <p class="note">${esc(o.note.replace(/^Plus taxes\. /, ''))}</p><div class="row">${mail}${court ? '' : '<button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button>'}</div></section>`;
  }
  // ---------------- Vitrine des forfaits (demande de Francois, 7 décembre 2026) ----------------
  // Compte gratuit : à la place d'un écran fermé, l'aperçu de cet écran et tout ce que le forfait Participant donnerait.
  // Participant : « Organiser » montre ce que l'organisateur peut faire (vitrineOrg), avec les aperçus dessinés.
  const CADENAS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.4" fill="none"/></svg>';
  const prixForfait = nom => (((SPORT.offre || {}).lignes || []).find(x => x.nom === nom) || {}).prix || '';
  function vitrineParticipant(view, court) {
    const V = (SPORT.vitrine || {}).participant; if (!V) return verrouHtml(court);
    const ici = V.find(x => (x.vues || []).includes(view)), prix = prixForfait(NF('participant'));
    const mail = `<a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('participant'))}">Prendre le forfait ${NF('participant')}</a>`;
    const carte = x => `<button type="button" class="vt-carte${ici && x === ici ? ' ici' : ''}" ${x.vues.length ? `data-go="${x.vues[0]}"` : 'data-vt-samuel'}>
        <span class="vt-tete"><b>${esc(x.t)}</b><span class="vt-cadenas">${CADENAS}${NF('participant')}</span></span><small>${esc(x.d)}</small>${court ? '' : `<span class="vt-shot" aria-hidden="true">${x.mk()}</span>`}</button>`;
    return `<section class="card vitrine"><h2>${ici ? esc(ici.t) + ` vient avec le forfait ${NF('participant')}` : view === 'vitrinePlus' ? `Ce que le forfait ${NF('participant')} ajoute` : `Avec le forfait ${NF('participant')}, tu aurais aussi`}</h2>
      <p class="note">Ton compte est gratuit : tu réponds aux invitations et tu joues tes parties. Voici tout ce que le forfait ${NF('participant')} ajoute${prix ? ` (${esc(prix)}, plus taxes)` : ''}.</p>
      ${court ? '' : boutonDemo('participant')}
      ${ici && !court ? `<div class="vt-focus"><div class="vt-shot" aria-hidden="true">${ici.mk()}</div><p>${esc(ici.d)}</p></div>` : ''}
      <div class="vt-grille">${V.filter(x => !(ici && x === ici && !court)).map(carte).join('')}</div>
      <div class="row">${mail}${court ? '' : '<button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button>'}</div>
      <p class="note vt-note">Si ton organisateur a le forfait ${NF('organisateur')}, tu as le ${NF('participant')} sans payer. ${esc((SPORT.offre.note || '').replace(/^Plus taxes\. /, ''))}</p></section>`;
  }
  // Choisi au menu « Capitaine » : la carte de cette fonction est mise en évidence et amenée à l'écran
  function vVitrineOrg() {
    if (S.vtCle) setTimeout(() => { const c = document.querySelector(`.vt-org [data-vt-cle="${S.vtCle}"]`); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    const V = (SPORT.vitrine || {}).organisateur || [], prix = prixForfait(NF('organisateur')), org = typeof organizerOf === 'function' ? organizerOf() : null;
    $('#barTitle').textContent = NF('organisateur');
    return `<section class="card vitrine"><h2>Ce que le forfait ${esc(NF('organisateur'))} ajoute</h2>
      <p class="note">${org && org.id !== meId() ? `Ici, c’est ${esc(org.name)} qui organise. ` : ''}Avec le forfait ${NF('organisateur')}${prix ? ` (${esc(prix)}, plus taxes)` : ''}, tu organises tes propres parties, et tes joueurs actifs ont le ${NF('participant')} sans payer.</p>
      ${boutonDemo('organisateur')}
      <div class="vt-grille vt-org">${V.map(x => `<div class="vt-carte${S.vtCle === x.cle ? ' ici' : ''}" data-vt-cle="${esc(x.cle)}"><span class="vt-tete"><b>${esc(x.t)}</b><span class="vt-cadenas">${CADENAS}${NF('organisateur')}</span></span><small>${esc(x.d)}</small>
        ${SPORT.apercus && SPORT.apercus[x.cle] ? `<span class="vt-shot" aria-hidden="true">${SPORT.apercus[x.cle]()}</span>` : ''}</div>`).join('')}</div>
      <div class="row"><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF('organisateur'))}">Prendre le forfait ${NF('organisateur')}</a><button class="btn ghost" type="button" data-go="home">Retour à l’accueil</button></div>
      <p class="note vt-note">${esc((SPORT.offre.note || '').replace(/^Plus taxes\. /, ''))}</p></section>`;
  }
  // ---------------- La démo d'une minute (demande de Francois, 8 décembre 2026) ----------------
  // Sur la page de chaque forfait, « Voir la démo » : chaque fonction du forfait défile en grand (son aperçu dessiné, son
  // titre, sa phrase), environ 7 secondes chacune, puis le prix et « Prendre le forfait ». Toucher l'image met en pause ;
  // ‹ › pour reculer ou avancer ; Échap ou ✕ pour fermer. Rien n'est enregistré ni envoyé.
  function boutonDemo(k) { return `<button class="btn vt-demo-btn" type="button" data-vt-demo="${k}"><span aria-hidden="true">▶</span> Voir la démo (1 minute)</button>`; }
  function diapos(k) {
    const vit = SPORT.vitrine || {}, prix = prixForfait(NF(k));
    const V = k === 'organisateur' ? (vit.organisateur || []).map(x => ({ t: x.t, d: x.d, shot: SPORT.apercus && SPORT.apercus[x.cle] ? SPORT.apercus[x.cle]() : '' }))
      : (vit.participant || []).map(x => ({ t: x.t, d: x.d, shot: x.mk ? x.mk() : '' }));
    const intro = k === 'organisateur' ? `Tu organises tes parties de A à Z. Tes joueurs actifs ont le ${NF('participant')} sans payer.` : 'Tu réponds et tu joues déjà. Voici tout ce que tu aurais de plus.';
    return [{ intro: true, t: `${NF(k)} en une minute`, d: intro }, ...V, { fin: true, t: `Le forfait ${NF(k)}`, d: prix ? `${prix}, plus taxes. Au mois, annulable en tout temps.` : '' }];
  }
  function ouvrirDemo(k) {
    fermerDemo();
    const D = diapos(k), duree = Math.round(Math.min(8000, Math.max(5000, 56000 / Math.max(1, D.length - 2))));
    const el = document.createElement('div'); el.className = 'vt-demo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Démo du forfait ${NF(k)}`);
    el.innerHTML = `<div class="vd-barres">${D.map(() => '<span><i></i></span>').join('')}</div>
      <button class="vd-fermer" type="button" aria-label="Fermer la démo">✕</button>
      <div class="vd-scene"></div>
      <div class="vd-nav"><button class="vd-prec" type="button" aria-label="Précédent">‹</button><button class="vd-pause" type="button">Pause</button><button class="vd-suiv" type="button" aria-label="Suivant">›</button></div>`;
    document.body.appendChild(el); document.body.classList.add('vd-ouverte');
    let i = 0, t = null, enPause = false, reste = duree, debut = 0;
    const scene = el.querySelector('.vd-scene'), barres = [...el.querySelectorAll('.vd-barres i')];
    const montrer = () => {
      const x = D[i];
      scene.innerHTML = x.intro ? `<div class="vd-diapo vd-intro"><span class="vt-cadenas">${CADENAS}${esc(NF(k))}</span><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p></div>`
        : x.fin ? `<div class="vd-diapo vd-fin"><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p><a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Prendre le forfait ${esc(NF(k))}</a><button class="btn ghost" type="button" data-vd-revoir>Revoir la démo</button></div>`
        : `<div class="vd-diapo"><small>${i} / ${D.length - 2}</small><h2>${esc(x.t)}</h2><p>${esc(x.d)}</p>${x.shot ? `<div class="vd-shot" aria-hidden="true">${x.shot}</div>` : ''}</div>`;
      barres.forEach((b, j) => { b.style.animation = 'none'; b.style.width = j < i ? '100%' : '0'; });
      const b = barres[i]; void b.offsetWidth; b.style.width = ''; b.style.animation = `vdBarre ${duree}ms linear forwards`;
      enPause = false; const bp = el.querySelector('.vd-pause'); bp.textContent = 'Pause'; bp.hidden = i >= D.length - 1; reste = duree; planifier();
      const r = scene.querySelector('[data-vd-revoir]'); if (r) r.onclick = () => { i = 0; montrer(); };
    };
    const planifier = () => { clearTimeout(t); debut = Date.now(); if (i < D.length - 1) t = setTimeout(() => { i++; montrer(); }, reste); else { barres[i].style.animation = 'none'; barres[i].style.width = '100%'; } };
    const pause = () => { if (i >= D.length - 1) return; enPause = !enPause; const b = barres[i];
      if (enPause) { clearTimeout(t); reste -= Date.now() - debut; b.style.animationPlayState = 'paused'; } else { b.style.animationPlayState = 'running'; planifier(); }
      el.querySelector('.vd-pause').textContent = enPause ? 'Reprendre' : 'Pause'; };
    el.querySelector('.vd-fermer').onclick = fermerDemo;
    el.querySelector('.vd-prec').onclick = () => { i = Math.max(0, i - 1); montrer(); };
    el.querySelector('.vd-suiv').onclick = () => { i = Math.min(D.length - 1, i + 1); montrer(); };
    el.querySelector('.vd-pause').onclick = pause;
    scene.onclick = e => { if (!e.target.closest('a, button')) pause(); };
    el._touche = e => { if (e.key === 'Escape') fermerDemo(); else if (e.key === 'ArrowRight') el.querySelector('.vd-suiv').click(); else if (e.key === 'ArrowLeft') el.querySelector('.vd-prec').click(); else if (e.key === ' ') { e.preventDefault(); pause(); } };
    document.addEventListener('keydown', el._touche);
    el._arret = () => clearTimeout(t);
    montrer();
  }
  function fermerDemo() { const el = document.querySelector('.vt-demo'); if (!el) return; el._arret && el._arret(); document.removeEventListener('keydown', el._touche); el.remove(); document.body.classList.remove('vd-ouverte'); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-demo]'); if (b) { e.preventDefault(); ouvrirDemo(b.dataset.vtDemo); } });
  // Au menu (Francois, 8 décembre 2026) : « Joueur Plus » pour le compte gratuit, « Capitaine » pour qui n'organise pas ;
  // chacun montre ce que le forfait ajoute.
  const voirVitrinePlus = () => !!(SPORT.vitrine && SPORT.offre) && !Store.needLogin && !S.sansCompte && !aParticipant();
  // Forfaits au menu (Francois, 8 décembre 2026) : une seule page, « Ce que vous manquez », qui résume toutes les fonctions
  // des forfaits qu'on n'a pas encore (Joueur Plus et Capitaine pour le Joueur ; Capitaine pour le Joueur Plus).
  function voirForfaits() { return voirVitrinePlus() || voirVitrineOrg(); }
  function vForfaits() {
    $('#barTitle').textContent = 'Ce que tu manques';
    const vit = SPORT.vitrine || {}, blocs = [];
    const bloc = (k, V, phrase) => { const prix = prixForfait(NF(k));
      return `<div class="fo-bloc"><div class="fo-tete"><h3><span class="vt-cadenas">${CADENAS}${esc(NF(k))}</span></h3>${prix ? `<span class="fo-prix">${esc(prix)}, plus taxes</span>` : ''}</div>
        <p class="note">${phrase}</p>
        <ul class="fo-liste">${V.map(x => `<li><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join('')}</ul>
        <a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait ' + NF(k))}">Prendre le forfait ${esc(NF(k))}</a></div>`; };
    if (voirVitrinePlus()) blocs.push(bloc('participant', vit.participant || [], `Pour jouer et suivre tout ton golf.`));
    if (voirVitrineOrg()) blocs.push(bloc('organisateur', vit.organisateur || [], `Pour organiser tes parties. Tes joueurs actifs ont le ${esc(NF('participant'))} sans payer.`));
    return `<section class="card vitrine forfaits"><h2>Ce que tu manques avec ton forfait ${aParticipant() ? esc(NF('participant')) : 'gratuit'}</h2>
      <p class="note">${aParticipant() ? `Tu as le forfait ${esc(NF('participant'))}.` : `Ton compte ${esc(NF('gratuit'))} est gratuit : tu réponds aux invitations et tu joues tes parties.`} Voici, en résumé, tout ce que les autres forfaits ajoutent.</p>
      <div class="fo-grille">${blocs.join('')}</div>
      <p class="note vt-note">${esc((SPORT.offre && SPORT.offre.note) || '')}</p></section>`;
  }
  function vVitrinePlus() { $('#barTitle').textContent = NF('participant'); return vitrineParticipant('vitrinePlus'); }
  // « Organiser » au menu : pour qui n'organise pas (gratuit ou Participant), quand le sport a ses prix
  const voirVitrineOrg = () => !SPORT.ouvert && !!(SPORT.vitrine && SPORT.offre) && !Store.needLogin && !S.sansCompte && !canOrganize();
  // Les boutons de l'organisateur (Créer une ronde, une compétition, un pari) restent visibles pour les autres, avec un
  // cadenas : ils mènent à « Organiser », ce que l'organisateur peut faire (Francois, 7 décembre 2026).
  const boutonOrg = (texte, cls) => voirVitrineOrg() ? `<button class="btn ${cls || 'small'} vt-verrou" type="button" data-vt-org title="Avec le forfait ${NF('organisateur')}">${CADENAS} ${esc(texte)}</button>` : '';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-org]'); if (b) { e.preventDefault(); e.stopPropagation(); go('vitrineOrg'); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vt-samuel]'); if (b) { e.preventDefault(); toast(`Samuel vient avec le forfait ${NF('participant')} : touche « Prendre le forfait ${NF('participant')} ».`); } });
  // Les prix affichés : ceux du sport (SPORT.offre, Le Fanion) ou les forfaits à la saison (L'Échange)
  function offreListe() {
    const o = SPORT.offre; if (!o) return '';
    return `<ul class="info-list offre-liste">${o.lignes.map(x => `<li><b>${esc(x.nom)}</b> · <span class="offre-prix">${esc(x.prix)}</span><small>${esc(x.quoi)}</small></li>`).join('')}</ul>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}`;
  }
  function forfaitsListe() {
    if (SPORT.offre) return offreListe();
    const pl = planOf();
    return `<ul class="info-list forfaits-liste">${forfaits().map(x => `<li${x.max > pl.max ? '' : ' class="pris"'}><b>${x.nom}</b> : ${x.max} joueurs actifs · ${x.prix} $ + taxes la saison${x.plan === pl.plan ? ' (le vôtre)' : ''}</li>`).join('')}</ul>`;
  }
  // « Mon compte » sous le nom de la personne connectée (et, pour le propriétaire, le choix de l'organisateur)
  function acctAct(sameOrg) {
    const acct = '';   // Mon compte : bouton en haut à droite
    const pick = sameOrg !== undefined ? `<button class="linkbtn" data-pickorg type="button">${sameOrg ? 'Nommer un organisateur' : 'Changer l’organisateur'}</button>` : '';
    return acct || pick ? `<div class="who-act">${[acct, pick].filter(Boolean).join('<span aria-hidden="true"> · </span>')}</div>` : '';
  }
  function groupInfo(compact) {
    // Rôle dans le groupe : organisateur ou participant. Le propriétaire (forfait) se gère dans Mon compte.
    const own = (S.players || []).find(p => p.id === ownerId()), pl = planOf(), n = (S.players || []).length, over = n > pl.max;
    const buy = !pl.paid && meId() && meId() === ownerId() ? ` <a class="linkbtn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait ${NP()}</a>` : '';
    const orgId = (curGroup().organizers || [])[0], org = (S.players || []).find(p => p.id === orgId) || own;
    const me = (S.players || []).find(p => p.id === meId());
    const tagO = `<span class="role-tag org" title="Prépare les parties">${SPORT.offre ? NF('organisateur') : 'Organisateur'}</span>`;
    const moiOrg = me && org && me.id === org.id;
    return `<div class="grp-info${compact ? ' compact' : ''}">
      <div class="grp-info-k">Rôles dans ce groupe</div>
      ${moiOrg ? `<div class="who-line"><b>Tu es</b>${tagO}</div>`
        : `<div class="who-line"><b>${org ? esc(org.name) : 'Aucun organisateur'}</b>${org ? tagO : ''}</div>
      ${me ? `<div class="who-line me-line"><b>Tu es</b><span class="role-tag part">${SPORT.offre ? NF('participant') : 'Participant'}</span><button class="linkbtn" data-welcome type="button">Ce que je peux faire</button></div>` : ''}`}
      ${over ? `<div class="plan-line"><small class="over">${n} / ${pl.max} joueurs : forfait dépassé</small>${buy}</div>` : ''}
    </div>`;
  }

  // Invitation acceptée = le joueur a créé son compte (cellulaire confirmé + mot de passe)
  const hasAccepted = p => !!(p && (p.acct || p.authEmail));
  function pickOrganizerSheet() {
    const cur = (curGroup().organizers || [])[0] || ownerId();
    openSheet(`<h3>${SG() ? 'Mon aide' : 'Organisateur du groupe'}</h3><p class="note">${SG() ? `Ton aide peut inviter tes joueurs, former les ${SPORT.quatuors} et créer les parties. Tu gardes le forfait.` : `Il prépare les parties : dates offertes, ${SPORT.quatuors}, nouvelles parties. Le propriétaire garde le forfait.`}</p>
      <div class="pick-list">${(S.players || []).map(p => { const ok = p.id === ownerId() || hasAccepted(p); return `<button class="btn ${p.id === cur ? '' : 'ghost'} small ${ok ? '' : 'pick-off'}" ${ok ? `data-orgpick="${esc(p.id)}"` : 'disabled'} type="button">${esc(p.name)}${p.id === ownerId() ? (SG() ? ' · toi (aucun aide)' : ' · propriétaire') : ''}${p.id === cur ? ' ✓' : ''}${ok ? '' : '<small>Invitation pas encore acceptée</small>'}</button>`; }).join('')}</div>
      <p class="note">Seuls les joueurs qui ont accepté leur invitation (compte créé) peuvent être ${SG() ? 'ton aide' : 'organisateurs'}.</p>
      <div class="sheet-actions"><button class="btn ghost" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-orgpick]').forEach(b => b.onclick = async () => {
        const id = b.dataset.orgpick, gr = { ...curGroup(), organizers: id === ownerId() ? [] : [id] };
        try { await Store.saveGroup(gr); S.groups = await Store.listGroups(); closeSheet(); toast((SG() ? 'Aide : ' : 'Organisateur : ') + ((S.players.find(p => p.id === id) || {}).name || '')); render(); } catch (e) { toast('Impossible : ' + e.message); }
      });
    });
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-pickorg]'); if (t) { e.preventDefault(); pickOrganizerSheet(); } });

  // Lien d'achat : le site transmet l'identifiant du groupe à Stripe, pour activer le bon groupe
  function buyUrl(plan) { return MARQUE.site + '/achat.html?groupe=' + encodeURIComponent(Store.gid) + '&nom=' + encodeURIComponent(groupName()) + (plan && SPORT.forfaits ? '&forfait=' + encodeURIComponent(plan) : ''); }
  // Places qui restent dans le forfait (Gratuit : 4 joueurs actifs ; ensuite selon le forfait)
  function roomLeft() { return planOf().max - (S.players || []).length; }
  function limitSheet(wanted) {
    const pl = planOf(), own = (S.players || []).find(p => p.id === ownerId()), meOwner = !!meId() && meId() === ownerId();
    const left = Math.max(0, roomLeft());
    if (SPORT.forfaits) return limitSheetForfaits(wanted);
    openSheet(`<h3>${pl.paid ? (SG() ? 'Ta liste est complète' : 'Le groupe est complet') : `Passe au forfait ${NP()}`}</h3>
      <p>${pl.paid ? `Le forfait ${pl.name} permet ${pl.max} joueurs.` : `Le forfait ${NG()} permet ${pl.max} joueurs, pour essayer avec ${SPORT.gratuitPour}.`}${wanted ? ` Tu veux en ajouter ${wanted}, il reste ${left} place${left > 1 ? 's' : ''}.` : ''}</p>
      ${pl.paid ? '<p class="note">Pour une ligue de plus de 16 joueurs, écris à ' + MARQUE.courriel + '.</p>'
        : `<ul class="info-list"><li>Jusqu’à 16 joueurs</li><li>Dates offertes, disponibilités et ${SPORT.quatuors}</li><li>49 $ + taxes pour la saison, au prix fondateur</li></ul>
      ${meOwner ? '' : `<p class="note">${SG() ? 'Seul l’organisateur' : 'Seul le propriétaire du groupe'}${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}`}
      <div class="sheet-actions">${!pl.paid && meOwner ? `<a class="btn" href="${buyUrl()}" target="_blank" rel="noopener">Passer au forfait ${NP()}</a>` : ''}<button class="btn ghost" data-close type="button">${!pl.paid && meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }

  // Le Fanion : la liste de joueurs actifs est pleine. On peut passer au forfait suivant, ou rendre un joueur inactif
  // pour en activer un autre (sauf un joueur invité à une partie pas encore jouée).
  function limitSheetForfaits(wanted) {
    const pl = planOf(), own = (S.players || []).find(p => p.id === ownerId()), meOwner = !!meId() && meId() === ownerId(), suiv = forfaitSuivant(pl), left = Math.max(0, roomLeft());
    if (SPORT.offre) return openSheet(`<h3>Ta liste est complète</h3>
      <p>${pl.paid ? `${pl.ouvert ? 'Tu peux avoir' : 'Ton forfait permet'} ${pl.max} joueurs actifs` : `Le compte gratuit permet ${pl.max} joueurs actifs, pour essayer`}${left ? ` : il reste ${left} place${left > 1 ? 's' : ''}` : ''}. Les autres restent inactifs dans la réserve : échange-les autant que tu veux.</p>
      ${SPORT.ouvert ? '' : offreListe()}
      ${SPORT.ouvert || meOwner ? '' : `<p class="note">Seul l’organisateur${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}
      <div class="sheet-actions">${meOwner && !SPORT.ouvert ? `<a class="btn" href="mailto:${MARQUE.courriel}?subject=${encodeURIComponent('Forfait Organisateur')}">Nous écrire</a>` : ''}<button class="btn ghost" data-close type="button">${meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
    openSheet(`<h3>Ta liste est complète</h3>
      <p>Le forfait ${pl.name} permet ${pl.max} joueurs actifs${left ? ` : il reste ${left} place${left > 1 ? 's' : ''}` : ''}. Les autres restent inactifs dans la réserve : échange-les autant que tu veux.</p>
      ${forfaitsListe()}
      ${!suiv ? `<p class="note">Pour plus de ${pl.max} joueurs actifs, écris à ${MARQUE.courriel}.</p>` : meOwner ? '' : `<p class="note">Seul l’organisateur${own ? ', ' + esc(own.name) + ',' : ''} peut changer de forfait.</p>`}
      <div class="sheet-actions">${suiv && meOwner ? `<a class="btn" href="${buyUrl(suiv.plan)}" target="_blank" rel="noopener">Passer au forfait ${suiv.nom}</a>` : ''}<button class="btn ghost" data-close type="button">${suiv && meOwner ? 'Plus tard' : 'Compris'}</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  // Deuxième groupe avec le forfait Gratuit : même offre que pour un 5e joueur
  function deuxiemeGroupeSheet(g) {
    const url = MARQUE.site + '/achat.html?groupe=' + encodeURIComponent(g.id) + '&nom=' + encodeURIComponent(g.name || '');
    openSheet(`<h3>Passe au forfait ${NP()}</h3>
      <p>Le forfait ${NG()} permet un groupe de 4 joueurs, pour essayer avec ${SPORT.gratuitPour}. Tu as déjà « ${esc(g.name)} » : pour créer un deuxième groupe, passe-le au forfait ${NP()}.</p>
      <ul class="info-list"><li>Jusqu’à 16 joueurs</li><li>Dates offertes, disponibilités et ${SPORT.quatuors}</li>${SG() ? '' : '<li>Un autre groupe gratuit possible</li>'}<li>49 $ + taxes pour la saison, au prix fondateur</li></ul>
      <div class="sheet-actions"><a class="btn" href="${url}" target="_blank" rel="noopener">Passer au forfait ${NP()}</a><button class="btn ghost" data-close type="button">Plus tard</button></div>`, sh => { sh.querySelector('[data-close]').onclick = closeSheet; });
  }
