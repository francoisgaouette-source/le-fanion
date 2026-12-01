  // =====================================================================
  // L'app selon l'appareil (gabarit commun de L'Établi, 29 novembre 2026) :
  //  - ordinateur (≥ 1100 px) : menu latéral à la couleur de l'app, espace de travail, détail à droite (MODULE.detail) ;
  //  - iPad paysage (900–1099 px) : la liste à gauche (MODULE.liste), le détail à droite ; iPad portrait : une colonne ;
  //  - téléphone (< 700 px) : une colonne, barre d'onglets en bas (le dernier : Compte), flèche de retour et visage du guide
  //    en haut sur l'écran d'une tâche.
  // Le module fournit ses onglets (MODULE.onglets) ; « Mon compte » ouvre le compte commun (porte.js, data-hai-porte).
  // La mise en page est faite par styles.css ; ici, seulement les menus et les classes du <body>.
  // =====================================================================
  const ICONES = {
    parties: '<path d="M6 21V3.5M6.8 4l11 4-11 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="9" cy="20.5" rx="6" ry="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    parcours: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>',
    joueurs: '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="9" r="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5M15 14.3c2.6-.4 5 .9 5.6 3.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    stats: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    seances: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    rotations: '<path d="M20 11a8 8 0 0 0-14.3-4.8M4 13a8 8 0 0 0 14.3 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.2 2.8v3.6h3.6M18.8 21.2v-3.6h-3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    lieux: '<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    compte: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const icone = k => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${ICONES[k] || ''}</svg>`;
  const ongletDe = view => (MODULE.onglets || []).find(o => (o.vues || [o.vue]).includes(view));
  let gabaritPret = false;
  function gabaritMenus() {
    if (gabaritPret) return;   // une seule fois (démarrage, puis premier rendu)
    const ong = MODULE.onglets || [];
    const lien = (o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.texte)}</span></button>`;
    const compte = `<button type="button" data-hai-porte data-onglet-compte aria-label="Mon compte">${icone('compte')}<span>Compte</span></button>`;
    $('#menuLateral').innerHTML = `<div class="ml-marque"><img class="ent-visage" src="samuel.webp" alt="" width="40" height="40"><span class="ml-nom"><b>${esc(MARQUE.nomApp)}</b><i>Fait à L’Établi</i></span></div>
      ${ong.map((o, i) => `<button type="button" data-onglet="${i}">${icone(o.icone)}<span>${esc(o.long || o.texte)}</span></button>`).join('')}
      <div class="ml-aide"><button type="button" class="aide-btn" data-aide="idee" aria-label="Une idée?" title="Une idée?"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="aide-btn" data-aide="question" aria-label="Questions et pépins" title="Questions et pépins"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.2" fill="currentColor"/></svg></button></div>
      <button type="button" class="ml-compte" data-hai-porte aria-label="Mon compte">${icone('compte')}<span>Mon compte</span></button>`;
    $('#ongletsBas').innerHTML = ong.map(lien).join('') + compte;
    // iPad : les onglets en texte dans l'en-tête, avant « Mon compte »
    const ne = document.createElement('nav'); ne.className = 'nav-entete'; ne.setAttribute('aria-label', 'Menu');
    ne.innerHTML = ong.map((o, i) => `<button type="button" data-onglet="${i}">${esc(o.texte)}</button>`).join('');
    const mc = document.querySelector('.bar .mon-compte'); if (mc) mc.before(ne);
    $('#ongletsBas').style.setProperty('--n', ong.length + 1);
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-onglet]'); if (!b) return;
      const o = ong[+b.dataset.onglet]; if (!o) return;
      if (o.action) o.action(); else go(o.vue);
    });
    gabaritPret = true;
  }
  // « Une idée? » (ampoule) et « Questions et pépins » (point d'interrogation) : icônes seules (décision du 30 novembre 2026).
  // Avec un compte, la feuille de l'app (ideeSheet, retour.js) s'ouvre sur le bon type ; sans compte, letabli.ai dans un nouvel onglet.
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-aide]'); if (!b) return;
    e.preventDefault();
    const idee = b.dataset.aide === 'idee';
    if (Store.mode === 'cloud' && Store.uid && !Store.needLogin) ideeSheet(idee ? 'idee' : 'probleme');
    else window.open(idee ? 'https://letabli.ai/#idee' : 'https://letabli.ai/#contact', '_blank', 'noopener');
  });
  // Appelé après chaque rendu (render, src/commun/etat.js)
  function gabarit() {
    if (!gabaritPret) gabaritMenus();
    const connecte = !Store.needLogin && S.view !== 'login';
    const o = connecte ? ongletDe(S.view) : null;
    const racine = !!o && !o.action && o.vue === S.view;   // un onglet qui ouvre une tâche (Rotations) reste une tâche
    const b = document.body.classList;
    b.toggle('connecte', connecte);
    try { localStorage.setItem('etabli.gabarit', connecte ? 'connecte' : ''); } catch (e) { }   // pour le premier affichage (index.html)
    b.toggle('essai', S.view === 'login' && !Store.uid);
    b.toggle('tache', connecte && !racine);
    document.querySelectorAll('[data-onglet]').forEach(x => { const actif = connecte && o && (MODULE.onglets || [])[+x.dataset.onglet] === o; x.classList.toggle('actif', !!actif); if (actif) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    const det = connecte && MODULE.detail ? MODULE.detail(S.view) || '' : '';
    $('#detail').innerHTML = det; b.toggle('avec-detail', !!det);
    const lst = connecte && MODULE.liste ? MODULE.liste(S.view) || '' : '';
    $('#listeGauche').innerHTML = lst; b.toggle('avec-liste', !!lst);
  }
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
