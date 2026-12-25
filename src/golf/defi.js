  // =====================================================================
  // Le défi de Samuel, sur l'Accueil (Francois, 20 décembre 2026) : après une ronde complète où 20 % des trous ou plus ont fini
  // en double boguey ou pire, Samuel propose de faire mieux à la prochaine ronde complète. Les calculs : defi-moteur.js.
  // Le défi est gardé sur la ligne de la ronde de référence dans stats_ronde (privée, sur tous mes appareils);
  // sans compte (mode local), sur cet appareil seulement. Un seul défi à la fois, jamais de relance (charte V2) :
  // il reste ouvert tant que je ne joue pas, et après un mois Samuel demande seulement si on continue.
  // =====================================================================
  const DEFI_LOCAL = 'fanion.defi', MOIS = 30 * 864e5;
  async function lireDefi() {
    if (Store.mode === 'cloud' && Store.uid) {
      try {
        const r = await Store.sb.from('stats_ronde').select('game_id, defi').not('defi', 'is', null).order('cree_le', { ascending: false }).limit(10);
        if (!r.error) return (r.data || []).map(x => x.defi).filter(d => d && d.ref).sort((a, b) => (b.cree || 0) - (a.cree || 0))[0] || null;
      } catch (e) { }
    }
    return ls.get(DEFI_LOCAL, null);
  }
  async function garderDefi(d) {
    S.defi = d;
    if (Store.mode === 'cloud' && Store.uid) { try { const r = await Store.sb.from('stats_ronde').upsert({ game_id: d.ref, defi: d }); if (!r.error) return; } catch (e) { } }
    ls.set(DEFI_LOCAL, d);
  }
  const defiActif = d => d && ['ouvert', 'suspendu', 'juge'].includes(d.etat);
  const surN = (n, t) => `${n} sur ${t} trous`;
  const dateDefi = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
  // Une seule carte de Samuel à la fois : le défi d'abord, sinon une suggestion (suggestion.js), jamais pendant que le défi se charge
  function carteDefi(parties) {
    const d = carteDefiSeule(parties);
    return d || S.defi === undefined ? d : carteSuggestion(parties);
  }
  function carteDefiSeule(parties) {
    if (Store.needLogin || S.sansCompte || !aParticipant() || !parties) return '';
    if (S.defi === undefined) { if (!S.defiCharge) { S.defiCharge = true; lireDefi().then(d => { S.defi = d || null; S.defiCharge = false; if (S.view === 'home') render(); }).catch(() => { S.defi = null; S.defiCharge = false; }); } return ''; }
    const nom = monNomDans(Store.gid); if (!nom) return '';
    let d = S.defi, note = '';
    if (defiActif(d)) {
      const res = DefiMoteur.juger(L, d, parties, nom);
      if (res.change) { d = res.defi; garderDefi(d); }
      if (res.pasCompte) note = `${res.pasCompte} ronde${res.pasCompte > 1 ? 's n’ont' : ' n’a'} pas compté : ton nom y est plus d’une fois sur la carte.`;
    } else {
      // Un nouveau défi : la plus récente ronde terminée (moins d'un mois), après le défi précédent
      const avant = d ? Math.max(d.cree || 0, d.refDate || 0) : 0;
      const g = parties.filter(x => x.status === 'terminée' && (x.finishedAt || x.createdAt || 0) > avant && Date.now() - (x.finishedAt || x.createdAt || 0) < MOIS && (!d || x.id !== d.ref && x.id !== d.juge))
        .sort((a, b) => (b.finishedAt || b.createdAt || 0) - (a.finishedAt || a.createdAt || 0))[0];
      const n = g && DefiMoteur.figer(L, g, nom, Date.now());
      if (!n) return '';
      d = n; garderDefi(d);
    }
    const ref = `${surN(d.doubles, d.trous)} (${Math.round(d.doubles / d.trous * 100)} %)`;
    const tete = (petit, titre) => `<div class="mp-action-h"><small>${esc(petit)}</small></div><h2>${esc(titre)}</h2>`;
    const sam = t => `<div class="essai-sam defi-sam"><img class="essai-av" src="samuel.webp" alt="" width="48" height="48"><p>${t}</p></div>`;
    const lecon = typeof LECON === 'function' ? LECON('Jouer intelligemment') : -1;
    const lienLecon = lecon >= 0 ? `<button class="linkbtn" type="button" data-acad-lecon="${lecon}">Leçon : Jouer intelligemment</button>` : '';
    let corps = '', boutons = '';
    if (d.etat === 'ouvert') {
      const rappel = Date.now() - Math.max(d.cree || 0, d.repris || 0) > MOIS;
      corps = sam(rappel
        ? `Ton défi date du ${esc(dateDefi(d.cree))} : ${d.cible18} doubles bogueys ou pire au plus sur 18 trous, ou ${d.cible9} au plus sur 9. On continue?`
        : `À ta ronde du ${esc(dateDefi(d.refDate))}${d.terrain ? ` (${esc(court(d.terrain))})` : ''}, ${esc(ref)} ont fini en double boguey ou pire. À ta prochaine ronde complète, fais mieux : <b>${d.cible18} au plus sur 18 trous</b>, ou <b>${d.cible9} au plus sur 9</b>.`)
        + `<p class="note">Je compte seulement une ronde complète de 9 ou 18 trous, et le taux par trou.</p>`;
      boutons = rappel ? `<button class="btn small" type="button" data-defi="continuer">Continuer</button><button class="btn ghost small" type="button" data-defi="abandonner">Abandonner</button>`
        : `${lienLecon}<button class="linkbtn" type="button" data-defi="abandonner">Abandonner</button>`;
    } else if (d.etat === 'suspendu') {
      corps = sam(`La carte du ${esc(dateDefi(d.jugeDate))} n’est plus complète. Ton résultat attend qu’elle le soit.`);
    } else {
      const fait = surN(d.jugeDoubles, d.jugeTrous);
      corps = sam(d.verdict === 'reussi' ? `<b>Défi réussi!</b> ${esc(fait)} en double ou pire, mieux que ta référence : ${esc(surN(d.doubles, d.trous))}.`
        : d.verdict === 'egal' ? `<b>Tu as égalé ton résultat.</b> ${esc(fait)}, c’est le même taux que ${esc(surN(d.doubles, d.trous))}.`
        : `<b>Pas cette fois.</b> ${esc(fait)}, contre ${esc(surN(d.doubles, d.trous))} à ta référence. Les gros trous, c’est ce qui coûte le plus.`)
        + (d.corrigeLe ? '<p class="note">Résultat mis à jour après correction.</p>' : '');
      boutons = `${d.verdict === 'reussi' ? '' : lienLecon}<button class="btn small" type="button" data-defi="vu">Fermer</button>`;
    }
    return `<section class="card mp-action acc-defi">${tete('Défi de Samuel', 'Ton défi')}${corps}${note ? `<p class="note">${esc(note)}</p>` : ''}
      ${boutons ? `<div class="row defi-boutons">${boutons}</div>` : ''}</section>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-defi]'); if (!b || !S.defi) return;
    const a = b.dataset.defi, d = { ...S.defi };
    if (a === 'abandonner') { d.etat = 'abandonne'; d.finLe = Date.now(); toast('Défi abandonné. Samuel en proposera un autre après une prochaine ronde.'); }
    else if (a === 'continuer') d.repris = Date.now();
    else if (a === 'vu') { d.etat = 'vu'; d.finLe = Date.now(); }
    else return;
    garderDefi(d).then(() => { if (S.view === 'home') render(); }); render();
  });
