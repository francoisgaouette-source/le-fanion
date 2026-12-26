  // ---------- Mes préférences de jeu (nouveau Réglage, d'après la maquette de ChatGPT, 22 décembre 2026) ----------
  // Gardées sur cet appareil seulement (ls), aucune donnée en base. Seuls les réglages qui ont un vrai effet sont là :
  //  - Distances : les verges des trous (carte de pointage) et des tertres (fiche du terrain), en verges ou en mètres ;
  //  - Jeu préféré : choisi d'avance dans Nouvelle partie, quand le nombre de joueurs le permet.
  // Pas bâtis (voir le rapport du 22 décembre 2026) : « Pointage » (les jeux comptent au net : cacher le brut ou le net
  // à un seul endroit tromperait), Stableford (pas un jeu de Nouvelle partie, seulement une compétition), la saisie
  // vocale (cachée, Francois doit décider). La section Samuel est dans suggestion.js (23 décembre 2026).
  const PREF_DISTANCE = 'pelland.prefDistance', PREF_JEU = 'pelland.prefJeu';
  // [clé, nom, à qui ça s'applique] ; '' = aucun jeu (on compte les coups, au brut et au net : la partie par coups)
  const JEUX_PREFERES = [['', 'Aucun', 'Partie par coups'], ['vegas', 'Vegas', 'À 4 joueurs'], ['skins', 'Skins', 'À 2, 3 ou 4'], ['match', 'Partie par trous', 'À 2 joueurs']];
  const enMetres = () => ls.get(PREF_DISTANCE, 'verges') === 'metres';
  // Une distance en verges, écrite dans l'unité choisie (1 verge = 0,9144 m) ; sans préférence : en verges, comme avant
  function distanceTexte(verges) {
    const v = Number(verges) || 0;
    return enMetres() ? `${Math.round(v * 0.9144).toLocaleString('fr-CA')} m` : `${v.toLocaleString('fr-CA')} v`;
  }
  function jeuPrefere() { const k = ls.get(PREF_JEU, ''); return JEUX_PREFERES.some(x => x[0] === k) ? k : ''; }
  // Nouvelle partie : tant que l'organisateur n'a pas touché au choix du jeu (S.jeuPrefPour = ce brouillon), le jeu préféré
  // est choisi s'il se joue avec ce nombre de joueurs ; sinon, « Pas de jeu » (le choix par défaut). Rien dans le brouillon lui-même.
  function appliquerJeuPrefere(d) {
    const f = jeuPrefere(); if (!f || S.jeuPrefPour !== d) return;
    const pp = { vegas: '0.25', match: '10' }, defaut = ['', '1', '0.25', '10'].includes(d.perPoint);
    if (gamesFor(d.count).includes(f)) { d.sansJeu = false; d.format = f; d.mode = 'bas'; if (defaut) d.perPoint = pp[f] || '1'; }
    else { d.sansJeu = true; d.mode = 'full'; if (defaut) d.perPoint = '1'; }
  }
  // La note sous le choix du jeu, pour que l'organisateur sache d'où vient ce choix
  function noteJeuPrefere(d) {
    const f = jeuPrefere(); if (!f || S.jeuPrefPour !== d) return '';
    const nom = (JEUX_PREFERES.find(x => x[0] === f) || [])[1];
    return `<p class="note pref-note">Ton jeu préféré (Réglage) : ${esc(nom)}${gamesFor(d.count).includes(f) ? '' : `, ${esc((JEUX_PREFERES.find(x => x[0] === f) || [])[2].toLowerCase())}`}.</p>`;
  }
  // La boîte « Mes préférences de jeu », dans Mon Fanion
  function prefsReglage() {
    const m = enMetres(), j = jeuPrefere();
    const choix = (cle, val, on, b, s) => `<button type="button" data-pref="${cle}" data-val="${val}" aria-pressed="${on}"><b>${b}</b>${s ? `<small>${s}</small>` : ''}</button>`;
    return `<h3 class="acct-h">Mes préférences de jeu</h3><div class="acct-box pref-box">
      <div class="pref-ligne"><div><b>Distances</b><small>Sur la carte de pointage et la fiche du terrain.</small></div>
        <div class="seg pref-choix" role="group" aria-label="Distances">${choix('distance', 'verges', !m, 'Verges', '')}${choix('distance', 'metres', m, 'Mètres', '')}</div></div>
      <div class="pref-ligne"><div><b>Jeu préféré</b><small>Choisi d’avance quand tu crées une partie.</small></div>
        <div class="seg pref-choix" role="group" aria-label="Jeu préféré">${JEUX_PREFERES.map(([k, n, s]) => choix('jeu', k, j === k, esc(n), esc(s))).join('')}</div></div>
      <p class="note">Gardées sur cet appareil.</p></div>`;
  }
  function choisirPref(cle, val) {
    if (cle === 'distance') { ls.set(PREF_DISTANCE, val === 'metres' ? 'metres' : 'verges'); toast(val === 'metres' ? 'Distances en mètres.' : 'Distances en verges.'); }
    else if (cle === 'jeu') { const x = JEUX_PREFERES.find(y => y[0] === val) || JEUX_PREFERES[0]; ls.set(PREF_JEU, x[0]);
      toast(x[0] ? `Jeu préféré : ${x[1]}. Il sera choisi d’avance dans Nouvelle partie.` : 'Aucun jeu préféré.'); }
    else return;
    render();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-pref]'); if (!b) return;
    e.preventDefault(); if (typeof lireProfil === 'function') lireProfil();   // garde ce qui est tapé dans le profil de golfeur
    choisirPref(b.dataset.pref, b.dataset.val);
  });
