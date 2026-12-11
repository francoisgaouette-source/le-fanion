  // =====================================================================
  // L'app selon l'appareil (gabarit commun de L'Établi, 29 novembre 2026) :
  //  - ordinateur (≥ 1100 px) : menu latéral à la couleur de l'app, espace de travail, détail à droite (MODULE.detail) ;
  //  - iPad paysage (900–1099 px) : la liste à gauche (MODULE.liste), le détail à droite ; iPad portrait : une colonne ;
  //  - téléphone (< 700 px) : une colonne, barre d'onglets en bas (le dernier : Compte), flèche de retour et visage du guide
  //    en haut sur l'écran d'une tâche.
  // Le module fournit ses onglets (MODULE.onglets) ; le rond du compte, en haut à droite, ouvre la page du compte commun sur l'onglet de l'app (lien compte.letabli.ai/compte?app=…, 4 décembre 2026 ; avant : porte.js).
  // La mise en page est faite par styles.css ; ici, seulement les menus et les classes du <body>.
  // =====================================================================
  const ICONES = {
    accueil: '<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    parties: '<path d="M6 21V3.5M6.8 4l11 4-11 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="9" cy="20.5" rx="6" ry="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    parcours: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>',
    joueurs: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5M15 14.3c2.6-.4 5 .9 5.6 3.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    stats: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    seances: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    rotations: '<path d="M20 11a8 8 0 0 0-14.3-4.8M4 13a8 8 0 0 0 14.3 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.2 2.8v3.6h3.6M18.8 21.2v-3.6h-3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    lieux: '<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    banques: '<path d="M3 9.5 12 4l9 5.5M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    trophee: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1.5a3 3 0 0 0 3 3M17 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    regles: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8h6M9 11.5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    reglages: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    enjeux: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2.1c1.8.4 2.9 1 2.9 2.2s-1.2 2.1-2.9 2.1c-1.4 0-2.5-.6-3-1.6M12 6v1.8M12 16.2V18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    plus: '<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>',
    compte: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const icone = k => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONES[k] || ''}</svg>`;
  // Un onglet peut avoir visible() : caché quand elle répond non (ex. selon le rôle : organisateur ou joueur)
  const ongletVu = o => !o.visible || o.visible();
  const ongletDe = view => (MODULE.onglets || []).find(o => ongletVu(o) && (o.vues || [o.vue]).includes(view));
  let gabaritPret = false, menuActions = [], menuOuvert = '', menuSuivi = '';
  // Menu en sections (ordinateur) : [{ titre, icone, actif?, action?, items: [{ texte, actif, action }] }]
  function menuSections() {
    const el = $('#mlSections'); if (!el || !MODULE.menu) return;
    menuActions = [];
    const bouton = (x, cls) => { menuActions.push(x.action); return `<button type="button" class="${cls}${x.classe ? ' ' + x.classe : ''}${x.actif ? ' actif' : ''}" data-menu="${menuActions.length - 1}"${x.actif ? ' aria-current="page"' : ''}>${x.icone ? icone(x.icone) : ''}<span>${esc(x.texte)}</span></button>`; };
    const sections = MODULE.menu(), haut = sections.filter(s => !s.bas), bas = sections.filter(s => s.bas);
    // Accordéon : une rubrique avec des choix s'ouvre d'un clic (une seule à la fois) ; celle de l'écran en cours est ouverte
    const avecActif = haut.find(s => (s.items || []).some(x => x.actif));
    if (avecActif && menuSuivi !== S.view) { menuOuvert = avecActif.titre; }
    menuSuivi = S.view;
    const section = s => {
      const items = s.items || [];
      if (!items.length) return `<div class="ml-section">${bouton({ ...s, texte: s.titre }, 'ml-titre ml-titre-lien')}</div>`;
      const ouvert = menuOuvert === s.titre;
      return `<div class="ml-section${ouvert ? ' ouvert' : ''}"><button type="button" class="ml-titre ml-rubrique" data-menu-rubrique="${esc(s.titre)}" aria-expanded="${ouvert}">${icone(s.icone)}<span>${esc(s.titre)}</span><svg class="ml-fleche" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      ${ouvert ? items.map(x => bouton(x, 'ml-item')).join('') : ''}</div>`;
    };
    // Celles du bas (ex. Règles) restent toujours visibles en bas à gauche
    el.innerHTML = `<div class="ml-defile">${haut.map(section).join('')}</div>${bas.length ? `<div class="ml-bas">${bas.map(section).join('')}</div>` : ''}`;
  }
  function gabaritMenus() {
    if (gabaritPret) return;   // une seule fois (démarrage, puis premier rendu)
    const ong = MODULE.onglets || [];
    const lien = (o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.texte)}</span></button>`;
    // Ordinateur : le module peut donner un menu en sections (MODULE.menu, refait à chaque rendu), sinon les onglets
    $('#menuLateral').innerHTML = `<button type="button" class="ml-marque" data-menu-accueil aria-label="${esc(MARQUE.nomApp)}, accueil"><span class="ml-symbole" aria-hidden="true"><svg viewBox="${MARQUE.logoVue}" width="28" height="28">${MARQUE.logo}</svg></span><span class="ml-nom"><b>${esc(MARQUE.nomApp)}</b><i>Fait à L’Établi</i></span></button>
      ${MODULE.menu ? '<div class="ml-sections" id="mlSections"></div>' : ong.map((o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.long || o.texte)}</span></button>`).join('')}`;   // l'ampoule, le point d'interrogation et le rond du compte restent en haut à droite (barre commune, 3 décembre 2026)
    $('#ongletsBas').innerHTML = ong.map(lien).join('');   // la barre du bas garde seulement les sections de l'app
    // iPad : les onglets en texte dans l'en-tête, avant l'ampoule
    const ne = document.createElement('nav'); ne.className = 'nav-entete'; ne.setAttribute('aria-label', 'Menu');
    ne.innerHTML = ong.map((o, i) => `<button type="button" data-onglet="${i}">${esc(o.texte)}</button>`).join('');
    const mc = document.querySelector('.bar [data-aide]'); if (mc) mc.before(ne);
    $('#ongletsBas').style.setProperty('--n', ong.length);
    document.addEventListener('click', e => {
      if (!e.target.closest) return;
      if (e.target.closest('[data-menu-accueil]')) { go('home'); return; }
      const ru = e.target.closest('[data-menu-rubrique]'); if (ru) { const t = ru.dataset.menuRubrique; menuOuvert = menuOuvert === t ? '' : t; menuSections(); return; }
      const m = e.target.closest('[data-menu]'); if (m) { const f = menuActions[+m.dataset.menu]; if (f) f(); return; }
      const b = e.target.closest('[data-onglet]'); if (!b) return;
      const o = ong[+b.dataset.onglet]; if (!o) return;
      if (o.action) o.action(); else go(o.vue);
    });
    gabaritPret = true;
  }
  // « Une idée? » (ampoule) et « Questions et problèmes » (point d'interrogation) : la petite fenêtre commune aide.js
  // (identique dans toutes les apps), par-dessus la page : on reste dans l'app (barre commune, 3 décembre 2026).
  if (window.Aide) Aide.regler({ app: MARQUE.nomApp, slug: MARQUE.id, source: location.hostname.startsWith('beta.') ? location.host : 'app.' + MARQUE.domaine, marque: MARQUE.couleur, tu: true, portrait: 'samuel.webp',
    exemples: MARQUE.exemplesAide,   // un exemple tiré de l'app dans l'ampoule et le « ? » (demande de Francois, 8 décembre 2026)
    // « Résultat d’abord » : sur téléphone, « Continuer » montre d’abord l’écran d’accueil (correctif commun, 7 décembre 2026)
    installer: { ...reglagesInstaller(), raison: `Pour nous écrire, mets d’abord ${MARQUE.nomApp} sur ton écran d’accueil ; tu te connecteras en l’ouvrant.` } });   // le portrait du guide de l'app (Samuel)
  // Appelé après chaque rendu (render, src/commun/etat.js)
  function gabarit() {
    if (!gabaritPret) gabaritMenus();
    const connecte = !Store.needLogin && S.view !== 'login';
    const o = connecte ? ongletDe(S.view) : null;
    // Un onglet qui ouvre une tâche (Rotations) reste une tâche ; un onglet peut dire lui-même ses écrans de départ (racine(vue))
    const racine = !!o && (o.racine ? o.racine(S.view) : !o.action && o.vue === S.view);
    const b = document.body.classList;
    b.toggle('connecte', connecte);
    try { localStorage.setItem('etabli.gabarit', connecte ? 'connecte' : ''); } catch (e) { }   // pour le premier affichage (index.html)
    b.toggle('essai', S.view === 'login' && !Store.uid);
    b.toggle('tache', connecte && !racine);
    document.querySelectorAll('[data-onglet]').forEach(x => { const og = (MODULE.onglets || [])[+x.dataset.onglet]; x.hidden = !!og && !ongletVu(og); });
    $('#ongletsBas').style.setProperty('--n', (MODULE.onglets || []).filter(ongletVu).length);
    document.querySelectorAll('[data-onglet]').forEach(x => { const actif = connecte && o && (MODULE.onglets || [])[+x.dataset.onglet] === o; x.classList.toggle('actif', !!actif); if (actif) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    const det = connecte && MODULE.detail ? MODULE.detail(S.view) || '' : '';
    $('#detail').innerHTML = det; b.toggle('avec-detail', !!det);
    const lst = connecte && MODULE.liste ? MODULE.liste(S.view) || '' : '';
    $('#listeGauche').innerHTML = lst; b.toggle('avec-liste', !!lst);
    if (connecte) menuSections();
  }
  // Une fiche dans un cadre (ex. explication-golf.html) prend la hauteur de son contenu, sans barre de défilement
  function ajusterFiche(f) {
    try {
      const d = f.contentDocument; if (!d || !d.body) return;
      const h = () => { const cs = getComputedStyle(d.body); f.style.height = Math.ceil(d.body.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom)) + 'px'; }; h();   // la hauteur du contenu (peut aussi rapetisser)
      if (!f._obs && window.ResizeObserver) { f._obs = new ResizeObserver(h); f._obs.observe(d.body); }
    } catch (e) { }
  }
  document.addEventListener('load', e => { if (e.target.matches && e.target.matches('iframe[data-fiche-auto]')) ajusterFiche(e.target); }, true);
  // Première visite : le guide en grand, la promesse, un seul bouton orange et la carte du résultat d'exemple.
  // Sur téléphone, la promesse et le bouton passent avant le portrait (styles.css).
  function essaiHaut({ bouton, carteTitre, carteLignes }) {
    return `<section class="essai-haut">
      <img class="essai-portrait" src="samuel.webp" alt="${esc(MARQUE.personnage)}" width="320" height="320">
      <div class="essai-texte">
        <span class="essai-nom">${esc(MARQUE.personnage)}</span>
        <h1>${esc(MARQUE.promesse)}</h1>
        <a class="btn-essai" href="#essai-exemple" data-essai-voir>${esc(bouton)} <span aria-hidden="true">→</span></a>
      </div>
      <div class="carte-resultat"><span class="cr-icone" aria-hidden="true"><svg viewBox="0 0 64 64" width="40" height="40">${MARQUE.logo}</svg></span>
        <div><small>Résultat (exemple)</small><b>${esc(carteTitre)}</b>${carteLignes.map(l => `<span>${esc(l)}</span>`).join('')}</div></div>
    </section>`;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-essai-voir]'); if (!a) return;
    e.preventDefault(); const c = document.getElementById('essai-exemple');
    if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
