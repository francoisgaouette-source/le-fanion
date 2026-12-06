  // =====================================================================
  // Faire connaître Le Fanion à la fin d'une ronde (brief UI v2, décision de Francois, 6 décembre 2026 : choix A).
  // Remplace le bouton général « Inviter » : quand une partie où je joue est terminée, une fenêtre demande les noms ;
  // Samuel prépare un texto pour chacun (prénom, une phrase, le lien), que la personne envoie elle-même de son téléphone :
  // « Ouvrir Messages » au téléphone, « Copier le texto » sur ordinateur et iPad. L'app n'envoie rien elle-même.
  // Une fois par partie, au plus une fois par semaine ; « Pas maintenant » attend aussi une semaine.
  // =====================================================================
  const LIEN_CONNAITRE = 'https://lefanion.ai';
  const texteConnaitre = (nom, moi) => `Salut ${String(nom).trim().split(' ')[0]}! Je joue au golf avec Le Fanion : Samuel tient le pointage et calcule qui doit quoi au 19e. Essaie-le : ${LIEN_CONNAITRE}${moi ? '\n— ' + moi : ''}`;
  const auTelephone = () => /iPhone|iPod|Android/i.test(navigator.userAgent);

  // Appelé à l'affichage d'une partie : montre la fenêtre si c'est le bon moment
  function faireConnaitreAuBesoin(g) {
    if (!g || g.status !== 'terminée' || Store.needLogin || S.sansCompte) return '';
    const moi = L.norm(ls.get('pelland.me', '') || ''); if (!moi || !(g.players || []).some(p => L.norm(p.name || '') === moi)) return '';
    if (Date.now() - (g.finishedAt || g.createdAt || 0) > 3 * 864e5) return '';
    const vus = ls.get('fanion.connaitre.vus', []) || [];
    if (vus.includes(g.id) || (+ls.get('fanion.connaitre.pause', 0) || 0) > Date.now() || S.connaitreOuvert) return '';
    S.connaitreOuvert = true;
    setTimeout(() => { if (S.view === 'game' && S.game && S.game.id === g.id && $('#sheetWrap').hidden) fenetreConnaitre(g, []); else S.connaitreOuvert = false; }, 1200);
    return '';
  }
  function finConnaitre(g) {
    ls.set('fanion.connaitre.vus', [g.id, ...(ls.get('fanion.connaitre.vus', []) || [])].slice(0, 50));
    ls.set('fanion.connaitre.pause', Date.now() + 7 * 864e5);
    S.connaitreOuvert = false; closeSheet();
  }
  function fenetreConnaitre(g, noms) {
    openSheet(`<div class="samuel-dit"><img src="samuel.webp" alt="" width="44" height="44" onerror="this.remove()"><p>Belle ronde! Vous voulez faire connaître Le Fanion ? Dites-moi le nom des personnes à qui vous aimeriez le faire découvrir.</p></div>
      <div class="row" style="flex-wrap:nowrap"><input id="fcNom" type="text" autocapitalize="words" placeholder="Nom (ex. Julie Tremblay)" style="flex:1"><button class="btn small" id="fcAjout" type="button">Ajouter</button></div>
      ${noms.length ? `<div class="chips">${noms.map((n, k) => `<button class="chip alt" type="button" data-fc-retirer="${k}" aria-label="Retirer ${esc(n)}">${esc(n)} ×</button>`).join('')}</div>` : ''}
      <div class="row"><button class="btn" id="fcSuite" type="button" ${noms.length ? '' : 'disabled'}>Continuer</button><button class="btn ghost small" id="fcPlusTard" type="button">Pas maintenant</button></div>`, sh => {
      const lire = () => { const i = sh.querySelector('#fcNom'), v = i.value.trim(); if (v) noms = noms.concat(v); return noms; };
      sh.querySelector('#fcAjout').onclick = () => fenetreConnaitre(g, lire());
      sh.querySelector('#fcNom').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fenetreConnaitre(g, lire()); } };
      sh.querySelectorAll('[data-fc-retirer]').forEach(b => b.onclick = () => fenetreConnaitre(g, noms.filter((x, k) => k !== +b.dataset.fcRetirer)));
      sh.querySelector('#fcSuite').onclick = () => { lire(); if (noms.length) textosConnaitre(g, noms, []); };
      sh.querySelector('#fcPlusTard').onclick = () => finConnaitre(g);
      setTimeout(() => { const i = sh.querySelector('#fcNom'); if (i && !auTelephone()) i.focus(); }, 50);
    });
  }
  function textosConnaitre(g, noms, faits) {
    const tel = auTelephone(), moi = ls.get('pelland.me', '') || Store.nom || '';
    openSheet(`<div class="samuel-dit"><img src="samuel.webp" alt="" width="44" height="44" onerror="this.remove()"><p>Voici ${noms.length > 1 ? 'les textos' : 'le texto'}. ${tel ? 'Touchez « Ouvrir Messages » : le texte est déjà écrit, vous choisissez la personne et vous envoyez.' : 'Copiez-le et envoyez-le de votre téléphone.'}</p></div>
      ${noms.map((n, k) => `<div class="fc-texto"><div class="fc-texto-h"><b>${esc(n)}</b>${faits.includes(k) ? `<span class="org-prep">${tel ? 'Ouvert dans Messages' : 'Copié'}</span>` : ''}</div>
        <p>${esc(texteConnaitre(n, moi))}</p><button class="btn small" type="button" data-fc-texto="${k}">${tel ? 'Ouvrir Messages' : 'Copier le texto'}</button></div>`).join('')}
      <p class="note">Le Fanion n’envoie rien lui-même : c’est vous qui envoyez, de votre numéro.</p>
      <div class="row"><button class="btn" id="fcFini" type="button">Terminé</button></div>`, sh => {
      sh.querySelector('#fcFini').onclick = () => finConnaitre(g);
      sh.querySelectorAll('[data-fc-texto]').forEach(b => b.onclick = async () => {
        const k = +b.dataset.fcTexto, txt = texteConnaitre(noms[k], moi);
        if (tel) openSmsApp([], txt);
        else { try { await navigator.clipboard.writeText(txt); toast('Texto copié.'); } catch (e) { toast('Copie impossible : sélectionnez le texte à la main.'); } }
        textosConnaitre(g, noms, faits.includes(k) ? faits : faits.concat(k));
      });
    });
  }
