  // =====================================================================
  // Carte de pointage au menu (Francois, dossier f57aba7e approuvé le 24 décembre 2026) : la carte de ma partie s'ouvre en un geste.
  //  - ordinateur : l'entrée « Carte de pointage » du menu de gauche ;
  //  - téléphone et tablette : une bande sous l'en-tête, sur chaque écran, pendant une partie ; sans partie, l'entrée du menu Plus.
  // Trois gestes distincts : reprendre une carte en cours (ouvrirCarte), choisir entre plusieurs (page « carte »), revoir une carte
  // terminée (la même page). Seulement mes parties (aMoi, accueil.js) et seulement celles du groupe ouvert.
  // =====================================================================
  Object.assign(ICONES, { carte: '<path d="M6 3.5h12v17H6zM6 8.5h12M10 8.5v12M14 8.5v12M6 12.5h12M6 16.5h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' });
  const CARTE_RECENTE = 36 * 3600e3;   // une vieille partie jamais terminée ne garde pas la bande allumée : elle reste dans la page
  const carteT = g => g.updatedAt || g.createdAt || 0;
  // Mes parties du groupe : la liste déjà lue et la copie de l'appareil (celle du compte), la version la plus récente de chacune
  function cartesDuGroupe() {
    // Effacée en ligne, en attente du choix « Remettre » ou « Laisser » : elle reste dans l'avis, jamais parmi les parties à reprendre
    const attend = id => !!(Store.pending && (Store.pending(id) || {}).effacee);
    const m = new Map(), mettre = g => { if (!g || !g.id || !g.course || attend(g.id) || (g.groupId && g.groupId !== Store.gid)) return; const a = m.get(g.id); if (!a || carteT(g) >= carteT(a)) m.set(g.id, g); };
    if (Store.mode === 'cloud') (Store.partiesCopie ? Store.partiesCopie() : []).forEach(mettre);
    else Object.values(ls.get('pelland.games', {})).filter(g => (g.groupId || 'pelland') === Store.gid).forEach(mettre);
    (S.historyList || []).forEach(mettre); if (S.game) mettre(S.game);
    return [...m.values()].filter(aMoi).sort((a, b) => carteT(b) - carteT(a));
  }
  const mesCartes = () => cartesDuGroupe().filter(g => g.status !== 'terminée');
  // La carte à reprendre : la dernière que j'ai ouverte si elle est encore en cours, sinon la seule en cours. Dans le doute : rien, on fait choisir.
  function carteAReprendre(l = mesCartes()) {
    const r = l.filter(g => Date.now() - carteT(g) < CARTE_RECENTE), der = ls.get('pelland.lastGame', '');
    return r.find(g => g.id === der) || (r.length === 1 ? r[0] : null) || (!r.length && l.length === 1 ? l[0] : null);
  }
  function ouvrirCarte() {
    if (S.view === 'game' && S.game) return go('carte');   // déjà dans une carte : le même bouton sert à changer
    const g = carteAReprendre(); if (g) openGame(g.id); else go('carte');
  }
  const carteTerrain = g => String((g.course || {}).name || '').replace(/^Club de golf /i, '');
  const carteJour = g => new Date(g.createdAt).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
  function vCarte() {
    $('#barTitle').textContent = 'Carte de pointage';
    if (S.historyList == null && !cartesDuGroupe().length) return mrTete('Carte de pointage', 'Chargement…', '');
    const l = mesCartes(), finie = cartesDuGroupe().find(g => g.status === 'terminée');
    const ligne = (g, mot) => `<button class="mp-partie" type="button" data-carte-ouvrir="${esc(g.id)}"><span class="mp-quand">${esc(carteJour(g))}${g.status === 'terminée' ? '' : ` · trou ${L.trouCourant(g)}`}</span><b>${esc(carteTerrain(g))}</b><small>${g.players.map(p => esc(String(p.name || '').split(' ')[0])).join(', ')} · ${mot}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    const debut = vueFermee('setup') ? '' : `<button class="btn${l.length ? ' ghost' : ''} mr-creer" type="button" data-carte-debut>Commencer</button>`;
    return mrTete('Carte de pointage', l.length > 1 ? 'Tu as plusieurs parties en cours : choisis la bonne carte avant d’entrer un score.' : l.length ? 'Ta partie en cours.' : 'Aucune partie en cours pour l’instant.', debut)
      + (l.length ? `<section class="card acc-carte"><h2>En cours</h2><div class="mp-liste">${l.map(g => ligne(g, 'en cours')).join('')}</div></section>` : '')
      + (finie ? `<section class="card acc-carte"><h2>Dernière carte terminée</h2><div class="mp-liste">${ligne(finie, 'terminée')}</div></section>` : '');
  }
  // La bande du téléphone et de la tablette, collée sous l'en-tête (styles.css la cache sur ordinateur)
  function bandeCarte(view) {
    let el = $('#bandeCarte'); const bar = document.querySelector('.espace > .bar');
    const muet = !bar || Store.needLogin || ['login', 'compTv', 'carte', 'setup'].includes(view);
    const l = muet ? [] : mesCartes().filter(g => Date.now() - carteT(g) < CARTE_RECENTE), g = l.length ? carteAReprendre(l) : null, dedans = view === 'game';
    if (!l.length || (dedans && l.length < 2)) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'bandeCarte'; el.className = 'bande-carte'; bar.after(el); }
    const h = dedans ? '<button type="button" class="bc-changer" data-carte-changer>Changer de carte</button>'
      : `<button type="button" class="bc-ouvrir" data-carte-reprendre>${icone('carte')}<span><b>Carte de pointage</b><small>${g ? `${esc(carteTerrain(g))} · trou ${L.trouCourant(g)}` : `${l.length} parties en cours`}</small></span></button>${g && l.length > 1 ? '<button type="button" class="bc-changer" data-carte-changer>Changer</button>' : ''}`;
    if (el.innerHTML !== h) el.innerHTML = h;
    el.style.top = bar.offsetHeight + 'px'; el.hidden = false;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-carte-reprendre]')) { ouvrirCarte(); return; }
    if (e.target.closest('[data-carte-changer]')) { go('carte'); return; }
    if (e.target.closest('[data-carte-debut]')) { go('setup'); return; }
    const b = e.target.closest('[data-carte-ouvrir]'); if (b) openGame(b.dataset.carteOuvrir);
  });
  // À découvrir, au bas de l'Accueil : L'univers du golf et l'Académie ne sont plus au menu (même dossier). Un aperçu approuvé, et le lien
  // vers tout le contenu ; une rubrique sans aucune fiche visible ne montre rien,
  // un écran fermé par le forfait non plus.
  function decouverteHtml() {
    if (Store.needLogin) return '';
    chargerApprobations();
    const jour = Math.floor(Date.now() / 864e5), un = l => l[jour % l.length], univers = vueFermee('histoire') ? [] : REGLES_CANADA.filter(r => r.vue === 'histoire' && leconVue(r)), acad = vueFermee('academie') ? [] : ACADEMIE.filter(leconVue);
    const carte = (vue, nom, x, texte) => `<button class="mp-partie" type="button" data-apprendre="${vue}"><span class="mp-quand">${nom}</span><b>${esc(x.titre)}</b><small>${esc(texte || '')}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    const h = (acad.length ? carte('academie', 'Académie', un(acad), un(acad).idee) : '') + (univers.length ? carte('histoire', 'L’univers du golf', un(univers), un(univers).texte) : '');
    return h ? `<section class="card acc-carte acc-decouvrir"><h2>À découvrir</h2><div class="mp-liste">${h}</div></section>` : '';
  }
