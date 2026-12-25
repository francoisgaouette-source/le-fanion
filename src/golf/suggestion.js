  // =====================================================================
  // Suggestion de Samuel, sur l'Accueil (Francois, 23 décembre 2026, dossier 9bf16269). Les calculs : suggestion-moteur.js. Aucun appel à l'IA.
  // Une seule carte de Samuel à la fois : le défi passe avant (defi.js). « Ajouter » écrit l'exercice dans Mes notes (table privée
  // notes_labo) ; rien n'est écrit avant. « Refuser » ferme le sujet. L'interrupteur est dans Réglage, section Samuel.
  // L'interrupteur et mes réponses sont gardés sur cet appareil, à part pour chaque compte.
  // =====================================================================
  const sugCle = k => `fanion.suggestion.${k}.${Store.uid || 'local'}`;
  const suggestionsOuvertes = () => ls.get(sugCle('active'), true) !== false;
  const sugMoyenne = n => n.toFixed(1).replace('.', ',').replace(/,0$/, '');
  const sugNote = s => `Exercice : ${s.titre}\n${s.texte}`;
  // Mes chiffres d'après-ronde ; relus quand je viens de répondre aux quatre questions ou que le compte change
  function sugStats() {
    const cle = `${Store.uid || 'local'}:${Object.keys(S.statsFaites || {}).length}`;
    if (S.sugStats && S.sugStats.cle === cle) return S.sugStats.liste;
    if (S.sugCharge === cle) return null;
    S.sugCharge = cle;
    lireStats().catch(() => []).then(liste => { if (S.sugCharge !== cle) return; S.sugCharge = null; S.sugStats = { cle, liste: liste || [] }; if (S.view === 'home') render(); });
    return null;
  }
  function suggestionCourante(parties) {
    if (!laboOuvert() || !suggestionsOuvertes() || !parties) return null;
    const nom = monNomDans(Store.gid), stats = nom ? sugStats() : null;
    return stats ? SuggestionMoteur.choisir(L, stats, parties, nom, ls.get(sugCle('etat'), null), Date.now()) : null;
  }
  function carteSuggestion(parties) {
    const s = suggestionCourante(parties); if (!s) return '';
    return `<section class="card mp-action acc-defi acc-suggestion"><div class="mp-action-h"><small>Suggestion de ${esc(MARQUE.personnage)}</small></div><h2>${esc(s.titre)}</h2>
      <div class="essai-sam defi-sam"><img class="essai-av" src="samuel.webp" alt="" width="48" height="48"><p>${esc(s.texte)}</p></div>
      <p class="note">Tes ${s.rondes} dernières rondes : ${esc(sugMoyenne(s.moyenne))} ${esc(s.quoi)} en moyenne sur 18 trous.</p>
      <div class="row defi-boutons"><button class="btn small" type="button" data-suggestion="ajouter" data-sujet="${s.cle}">Ajouter à mes notes</button><button class="btn ghost small" type="button" data-suggestion="refuser" data-sujet="${s.cle}">Refuser</button></div>
      <p class="note">Pour couper ces suggestions : Réglage, section Samuel.</p></section>`;
  }
  // Mes notes doivent être lues avant d'en ajouter une : sans compte, enregistrerNote récrit toute la liste de l'appareil
  async function sugAjouterNote(s) {
    if (S.notesLabo == null || Store.mode === 'cloud') await chargerNotes();
    if (S.notesLabo == null || S.notesErreur) { if (S.notesErreur) S.notesLabo = null; toast('L’exercice n’a pas pu être ajouté. Réessaie dans un instant.'); return false; }
    const texte = sugNote(s);
    if (S.notesLabo.some(n => n.texte === texte && Date.now() - new Date(n.cree_le || n.modifie_le).getTime() < 30 * 864e5)) return true;   // déjà là (réponse perdue, ou accepté sur un autre appareil)
    return enregistrerNote(texte, ['exercice']);
  }
  async function repondreSuggestion(action, cle) {
    if (S.sugEnCours) return;
    const s = SuggestionMoteur.EXERCICES.find(x => x.cle === cle); if (!s) return;
    const etat = sugCle('etat'), garder = rep => ls.set(etat, SuggestionMoteur.repondre(ls.get(etat, null), cle, rep, Date.now()));
    if (action === 'refuser') { garder('non'); toast('C’est noté.'); render(); return; }
    if (action !== 'ajouter') return;
    S.sugEnCours = true;
    try { if (await sugAjouterNote(s)) { garder('oui'); toast('Exercice ajouté dans Laboratoire, Mes notes.'); } }
    finally { S.sugEnCours = false; render(); }
  }
  // Réglage, section Samuel : seulement ce qui marche vraiment
  function suggestionReglage() {
    if (!laboOuvert()) return '';
    const on = suggestionsOuvertes(), b = (v, t) => `<button type="button" data-sug-active="${v}" aria-pressed="${(v === 'oui') === on}"><b>${t}</b></button>`;
    return `<h3 class="acct-h">${esc(MARQUE.personnage)}</h3><div class="acct-box pref-box">
      <div class="pref-ligne"><div><b>Suggestion d’exercice</b><small>Après 3 rondes où tu as répondu aux quatre questions, ${esc(MARQUE.personnage)} peut te proposer un exercice à l’Accueil, au plus une fois par semaine.</small></div>
        <div class="seg pref-choix" role="group" aria-label="Suggestion d’exercice">${b('oui', 'Activée')}${b('non', 'Coupée')}</div></div>
      <p class="note">Tu acceptes ou tu refuses. ${esc(MARQUE.personnage)} n’invite personne et ne confirme jamais ta présence à ta place. Ce choix est gardé sur cet appareil.</p></div>`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const a = e.target.closest('[data-sug-active]');
    if (a) { e.preventDefault(); if (typeof lireProfil === 'function') lireProfil(); ls.set(sugCle('active'), a.dataset.sugActive === 'oui'); toast(a.dataset.sugActive === 'oui' ? 'Suggestions activées.' : 'Suggestions coupées.'); render(); return; }
    const b = e.target.closest('[data-suggestion]'); if (b) { e.preventDefault(); return repondreSuggestion(b.dataset.suggestion, b.dataset.sujet); }
  });
