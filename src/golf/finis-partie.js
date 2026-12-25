  // =====================================================================
  // « Finis la partie » (Francois, 11 décembre 2026) : la première minute d'un nouveau joueur. On arrive au départ du 16,
  // presque à égalité ; on joue trois trous aux skins, l'argent bouge à chaque score, puis le résultat. Tout est un exemple :
  // rien n'est enregistré ni envoyé, aucun compte n'est nécessaire. Ouvert par l’essai
  // (essai.js) et par le menu « Plus » (appareil.js).
  // Les quatre noms (Francois, 11 décembre 2026) : le vrai prénom de la personne connectée et trois vrais amis ; les places qui
  // restent vont à des prénoms d'exemple, indiqués comme tels. Sur le bêta, les amis viennent de l’enveloppe bêta (groupe commun des
  // testeurs : ceux du monde d'essai sont fictifs) ; ailleurs, du groupe. Sans connexion : « Toi » et les exemples.
  // =====================================================================
  const FP_EXEMPLES = ['Marc', 'Luc', 'Julie', 'Simon', 'Chantal', 'Denis', 'Sylvie'];
  const FP_DEPART = [0, 2, 0, -2];      // après 15 trous
  const FP_MISE = 2;                    // dollars par trou gagné, payés par chaque autre joueur
  const FP_TROUS = [
    { n: 16, par: 5, autres: [5, 6, 5] },
    { n: 17, par: 3, autres: [3, 4, 3] },
    { n: 18, par: 4, autres: [5, 5, 6] },
  ];
  // Les skins : le seul plus bas score gagne ; à égalité, l'enjeu passe au trou suivant. coups = mes scores joués.
  function fpCalcul(coups) {
    const argent = FP_DEPART.slice(), trous = []; let enjeu = 1;
    coups.forEach((c, k) => {
      const s = [c, ...FP_TROUS[k].autres], bas = Math.min(...s), qui = s.filter(x => x === bas).length === 1 ? s.indexOf(bas) : -1;
      trous.push({ scores: s, qui, enjeu });
      if (qui < 0) { enjeu++; return; }
      argent.forEach((_, i) => { argent[i] += i === qui ? 3 * enjeu * FP_MISE : -enjeu * FP_MISE; }); enjeu = 1;
    });
    return { argent, trous, enjeu };
  }
  // Quatre joueurs { nom, exemple } ; le premier, c'est moi. Deux prénoms pareils : on ajoute l'initiale du nom.
  function fpJoueurs(moi, amis) {
    const propre = n => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 60), pr = n => propre(n).split(' ')[0].replace(/(^|[-’'])(\p{Ll})/gu, (x, a, b) => a + b.toUpperCase());   // « jerome » → « Jerome »
    const vus = new Set(), vrais = [propre(moi), ...(amis || []).map(propre)].filter((n, i) => i === 0 || (n && !vus.has(L.norm(n)) && vus.add(L.norm(n)))).slice(0, 4);
    const l = vrais.map(n => pr(n) || 'Toi');
    const noms = l.map((p, i) => i && l.some((q, j) => j !== i && L.norm(q) === L.norm(p)) && vrais[i].includes(' ') ? (/ \d+$/.test(vrais[i]) ? p + vrais[i].match(/ \d+$/)[0] : p + ' ' + shortName(vrais[i]).split(' ').pop()) : p);
    const libres = FP_EXEMPLES.filter(x => !l.some(p => L.norm(p) === L.norm(x)));
    return [0, 1, 2, 3].map(i => i < noms.length ? { nom: noms[i], exemple: false } : { nom: libres[i - noms.length], exemple: true });
  }
  function fpQui(o) {
    const b = window.EnveloppeBeta && EnveloppeBeta.visite && EnveloppeBeta.visite.lire(), p = !Store.needLogin && (S.players || []).find(x => x.id === meId());
    const moi = o.moi || (b && b.moi) || (p && p.name) || (!Store.needLogin && ls.get('pelland.me', '')) || '';
    const amis = o.amis || (b && b.amis) || (!BETA && p ? S.players.filter(x => x.id !== p.id).map(x => x.name) : []);
    return fpJoueurs(moi, moi ? amis : []);
  }
  const fpArgent = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' $';
  const fpEt = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];
  // options : fin(passe) appelé quand on quitte ; bouton : le texte du dernier bouton ; moi, amis : les noms
  function finisPartie(options) {
    const o = options || {}, vieux = document.getElementById('finis'); if (vieux) vieux.remove();
    const J = fpQui(o), nom = i => J[i].nom, connecte = nom(0) !== 'Toi';
    const d = document.createElement('div'); d.id = 'finis'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Finis la partie, une partie fictive');
    document.body.appendChild(d); const avant = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    const focus = document.activeElement; let pret = false, coups = [], vus = FP_DEPART.slice(), occupe = false;
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fermer = passe => { d.remove(); document.removeEventListener('keydown', touche, true); document.documentElement.style.overflow = avant; try { focus && focus.focus(); } catch (e) { } if (o.fin) o.fin(!!passe); };
    const touche = e => { if (e.key === 'Escape') { e.preventDefault(); fermer(true); } };
    document.addEventListener('keydown', touche, true);
    // Qui mène, en une phrase : « Marc mène avec +2 $, tu es à 0 $. »
    const meneur = a => { const m = Math.max(...a), l = a.map((x, i) => x === m ? i : -1).filter(i => i >= 0);
      if (l.length > 1) return l.includes(0) ? 'Tu es à égalité en tête avec ' + fpEt(l.filter(i => i).map(nom)) + '.' : fpEt(l.map(nom)) + ' mènent avec ' + fpArgent(m) + ', tu es à ' + fpArgent(a[0]) + '.';
      return l[0] === 0 ? 'Tu mènes avec ' + fpArgent(m) + '.' : nom(l[0]) + ' mène avec ' + fpArgent(m) + ', tu es à ' + fpArgent(a[0]) + '.'; };
    // Ce qui vient de se passer, puis ce qu'on demande
    const passe = (t, x) => t.qui === 0 ? 'Tu gagnes le trou : ' + fpArgent(t.enjeu * 3 * FP_MISE) + '.' : t.qui > 0 ? nom(t.qui) + ' gagne le trou : tu lui dois ' + t.enjeu * FP_MISE + ' $.' : x ? 'Égalité au 18 : personne ne gagne ce trou.' : 'Égalité : personne ne gagne, et l’argent s’ajoute au trou suivant.';
    const consigne = (t, enjeu) => { const bas = Math.min(...t.autres); return 'Choisis ton score au ' + t.n + ' : ' + (bas - 1) + ' pour gagner les ' + enjeu * 3 * FP_MISE + ' $, ' + bas + ' pour l’égalité.'; };
    const jeu = '<b>On joue aux skins à ' + FP_MISE + ' $.</b> Le plus bas score, s’il est seul, gagne ' + FP_MISE + ' $ de chacun. Égalité : l’argent s’ajoute au trou suivant.';
    const tableau = (a, t) => '<ul class="fp-tab">' + J.map((j, i) => '<li class="' + (i ? '' : 'moi') + '"><span class="fp-nom"><b>' + esc(j.nom) + '</b>' + (j.exemple ? '<small>exemple</small>' : i || !connecte || t ? '' : '<small>toi</small>') + (t ? '<small class="fp-coups">' + (i ? t.autres[i - 1] + ' coups au ' + t.n : 'à toi de jouer') + '</small>' : '') + '</span><b data-fp-arg="' + i + '" class="fp-arg ' + (a[i] > 0 ? 'plus' : a[i] < 0 ? 'moins' : '') + '">' + fpArgent(a[i]) + '</b></li>').join('') + '</ul>';
    const compter = (de, vers) => { if (calme) return; const t0 = performance.now(), pas = t => { const p = Math.min(1, (t - t0) / 700);
      de.forEach((x, i) => { const e = d.querySelector('[data-fp-arg="' + i + '"]'); if (e) e.textContent = fpArgent(Math.round(x + (vers[i] - x) * p)); }); if (p < 1 && d.isConnected) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
    const verts = k => '<svg class="fp-vert' + (k ? ' joue' : '') + '" viewBox="0 24 320 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 92Q80 58 170 74T320 62V120H0z" fill="#3f7a3c"/><ellipse cx="236" cy="88" rx="66" ry="17" fill="#6aa65f"/><ellipse cx="240" cy="87" rx="6" ry="2.4" fill="#0C2416"/><path d="M240 87V30" stroke="#FAF3E6" stroke-width="3"/><path class="fp-drap" d="M240 30l30 9-30 10z" fill="#D9662F"/><circle class="fp-balle" cx="40" cy="92" r="5" fill="#fff"/></svg>';
    const sam = x => '<div class="fp-sam"><img src="samuel.webp" alt="Samuel" width="52" height="52"><p aria-live="polite">' + x + '</p></div>';
    const tete = fini => '<div class="fp-haut"><span>Partie fictive, rien n’est gardé</span>' + (fini ? '' : '<button type="button" class="fp-passer" data-fp-passer>Passer</button>') + '</div>';
    const dessiner = () => {
      const k = coups.length, r = fpCalcul(coups), t = FP_TROUS[k], fini = k >= 3, tete1 = Math.max(...r.argent.slice(1)), gagne = r.argent[0] > tete1, der = r.trous[k - 1];
      let h = tete(fini);
      if (!pret) h += '<h1>' + (connecte ? 'Salut ' + esc(nom(0)) + ' !' : 'Finis la partie') + '</h1>'
        + '<p class="fp-ctx">Tu joues au golf avec ' + esc(fpEt([1, 2, 3].map(nom))) + '. Il reste trois trous. ' + esc(meneur(r.argent)) + '</p>'
        + '<p class="fp-jeu"><small>Le jeu</small>' + jeu + '</p>' + tableau(r.argent)
        + sam('À chaque trou, choisis ton score. Tu verras tout de suite l’argent bouger : c’est moi qui compte.')
        + '<button type="button" class="fp-btn" data-fp-go>Jouer</button>';
      else if (fini) h += '<div class="fp-fin"><h1>' + (gagne ? 'Tu gagnes !' : r.argent[0] === tete1 ? 'Égalité en tête !' : 'Pas cette fois.') + '</h1><p class="fp-gros">' + fpArgent(r.argent[0]) + '</p></div>'
        + sam(esc(passe(der, true) + ' ' + (gagne ? 'Pas de calcul, pas de chicane : tout le monde voit qui doit quoi.' : meneur(r.argent) + ' On reprend le 18 ?')))
        + tableau(r.argent) + '<p class="fp-note">Skins à ' + FP_MISE + ' $. C’était une partie fictive : personne ne doit rien pour vrai.</p>'
        + '<button type="button" class="fp-btn" data-fp-fin>' + esc(o.bouton || 'Continuer') + '</button><button type="button" class="fp-lien" data-fp-encore>' + (gagne ? 'Rejouer' : 'Reprendre') + '</button>';
      else h += '<h1>Trou ' + t.n + ' <small>normale : ' + t.par + ' coups</small></h1>'
        + '<p class="fp-jeu"><small>Skins à ' + FP_MISE + ' $ · ' + r.enjeu * 3 * FP_MISE + ' $ en jeu sur ce trou</small>Le plus bas score, s’il est seul, gagne ' + r.enjeu * FP_MISE + ' $ de chacun.</p>'
        + verts(k) + tableau(r.argent, t) + sam((der ? '<span class="fp-passe">' + esc(passe(der)) + '</span> ' : '') + '<b>' + esc(consigne(t, r.enjeu)) + '</b>')
        + '<div class="fp-choix" role="group" aria-label="Ton score au trou ' + t.n + '">' + [[-1, 'Oiselet'], [0, 'Normale'], [1, 'Boguey']].map(([x, n]) => '<button type="button" data-fp-coup="' + (t.par + x) + '"><b>' + (t.par + x) + '</b><small>' + n.toLowerCase() + '</small></button>').join('') + '</div>';
      d.innerHTML = '<div class="fp-in">' + h.replace(/ \$/g, '\u00a0$') + '</div>';
      compter(vus, r.argent); vus = r.argent.slice(); d.scrollTop = 0;
      const b = d.querySelector('[data-fp-go], [data-fp-fin], [data-fp-coup]'); if (b) b.focus({ preventScroll: true });
      if (fini && gagne && !calme) for (let i = 0; i < 36; i++) { const c = document.createElement('i'); c.className = 'fp-conf'; c.style.cssText = 'left:' + (i * 37) % 100 + '%;background:' + ['#D9662F', '#FAF3E6', '#7fb27a', '#e6c25a'][i % 4] + ';animation-delay:' + (i % 9) * 0.09 + 's;animation-duration:' + (1.8 + (i % 5) * 0.25) + 's'; d.appendChild(c); }
    };
    d.addEventListener('click', e => {
      const c = e.target.closest('[data-fp-coup]');
      if (c && !occupe) {
        occupe = true; c.setAttribute('aria-pressed', 'true'); const v = d.querySelector('.fp-vert'); if (v) v.classList.add('roule');
        setTimeout(() => { occupe = false; coups.push(+c.dataset.fpCoup); dessiner(); }, calme ? 0 : 900); return;
      }
      if (e.target.closest('[data-fp-go]')) { pret = true; dessiner(); return; }
      if (e.target.closest('[data-fp-passer]')) { fermer(true); return; }
      if (e.target.closest('[data-fp-fin]')) { fermer(false); return; }
      if (e.target.closest('[data-fp-encore]')) { const r = fpCalcul(coups), gagne = r.argent[0] > Math.max(...r.argent.slice(1)); coups = gagne ? [] : coups.slice(0, 2); vus = fpCalcul(coups).argent; dessiner(); }
    });
    dessiner();
  }
  window.FinisPartie = { ouvrir: finisPartie, calcul: fpCalcul, joueurs: fpJoueurs };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-finis-partie]')) finisPartie({ bouton: Store.needLogin ? 'Créer une partie' : 'Continuer' }); });

  // Le groupe vu par un joueur (Francois, 11 décembre 2026) : qui est là, sans numéros ni réglages
  function vGang() {
    $('#barTitle').textContent = 'Joueur';
    const l = (S.players || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
    return mrTete('Joueur', `${l.length} joueur${l.length > 1 ? 's' : ''}`, '')
      + `<section class="card"><ul class="acc-noms">${l.map(p => `<li><span class="acc-av" aria-hidden="true">${esc(initiales(p.name))}</span><b>${esc(p.name)}</b>${p.id === meId() ? '<small>Toi</small>' : ''}</li>`).join('')}</ul></section>`;
  }
  // « Plus » : les écrans moins utilisés, hors de la barre du bas (Francois, 11 décembre 2026)
  function feuillePlus() {
    const plus = !voirVitrinePlus(), l = [
      ['carte', 'Carte de pointage', ouvrirCarte],
      plus && ['trophee', 'Compétition', () => go('live', { histTab: 'comps' })],   // sinon, aucun chemin au téléphone et sur la tablette (Banc d'essai M8)
      plus && ['enjeux', 'Pari', () => go('listes')], plus && !pageCachee('labo') && ['labo', 'Laboratoire', () => go('labo')], plus && ['regles', 'Le code du golf', () => go('regles')],
      voirVitrineOrg() && ['joueurs', `Devenir ${NF('organisateur')}`, () => go('vitrineOrg')],
      window.EnveloppeBeta && EnveloppeBeta.visite && ['accueil', 'Revoir la visite', () => EnveloppeBeta.visite.ouvrir()], ['parties', 'Revoir l’exemple', () => finisPartie({ bouton: 'Continuer' })], ['reglages', 'Réglage', () => go('compte')],
    ].filter(Boolean);
    openSheet(`<h3>Plus</h3><div class="plus-liste">${l.map((x, i) => `<button type="button" data-plus-choix="${i}">${icone(x[0])}<span>${esc(x[1])}</span></button>`).join('')}</div><div class="sheet-actions"><button class="btn ghost" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-plus-choix]').forEach(b => b.onclick = () => { closeSheet(); l[+b.dataset.plusChoix][2](); });
    });
  }
