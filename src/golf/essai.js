  // =====================================================================
  // Essai sans compte (« résultat d'abord », règle de L'Établi du 29 novembre 2026) :
  // la première visite montre tout de suite un vrai exemple : une phrase devient une partie, des invitations
  // et une carte de pointage. Le compte se demande seulement quand on crée son groupe (commencer(), src/commun/connexion.js).
  // =====================================================================
  const ESSAI_GOLF = {
    phrase: 'Samedi 7 h 30 au Versant avec Marc, Julie et Simon. On joue un Nassau à 2 $.',
    terrain: 'Centre de golf Le Versant – Versant 2', ville: 'Terrebonne',
    pars: [5, 4, 4, 3, 4, 3, 4, 4, 5],
    joueurs: [
      { nom: 'Toi', coups: [6, 4, 5, 3, 5, 4, 4, 5, 5], rep: 'Organisateur' },
      { nom: 'Marc', coups: [5, 5, 4, 4, 5, 3, 5, 4, 6], rep: '✓ « J’y serai »' },
      { nom: 'Julie', coups: [5, 4, 4, 3, 5, 2, 4, 5, 5], rep: '✓ « J’y serai »' },
      { nom: 'Simon', coups: [7, 5, 4, 4, 6, 3, 5, 4, 6], rep: 'Texto envoyé, pas encore répondu' },
    ],
  };
  function essaiGolf() {
    const E = ESSAI_GOLF, som = a => a.reduce((s, x) => s + x, 0), par = som(E.pars);
    const visage = '<img class="essai-av" src="samuel.webp" alt="" width="56" height="56">';
    const coup = (c, p) => `<td class="${c < p ? 'essai-moins' : c > p + 1 ? 'essai-plus' : ''}">${c}</td>`;
    const tot = E.joueurs.map(j => som(j.coups)), meilleur = Math.min(...tot), chef = E.joueurs[tot.indexOf(meilleur)].nom;
    // « Le Versant » → « au Versant » (pas « au Le Versant »); « La Vallée » → « à la Vallée »; « Les Cèdres » → « aux Cèdres ».
    const lieu = E.terrain.replace(/^Centre de golf /, '').replace(/^Le /, 'au ').replace(/^La /, 'à la ').replace(/^Les /, 'aux ').replace(/^(?!au |à la |aux )/, 'au ');
    const invitation = `Samedi 7 h 30 ${lieu}, à ${E.ville}. On joue un Nassau à 2 $. Tu es là ? Réponds ici : app.lefanion.ai`;
    return essaiHaut({ bouton: 'Créer une partie', carteTitre: 'Une invitation prête à partager', carteLignes: ['Samedi 7 h 30 · Le Versant', 'Marc, Julie et Simon, par texto'] }) + `
      <section class="essai-fiche" aria-labelledby="essai-fiche-titre">
        <h2 id="essai-fiche-titre">Finis la partie</h2>
        <p>Trois trous à jouer, une minute. Tu vois l’argent bouger à chaque score.</p>
        <button class="btn" type="button" data-finis-partie>Jouer le 16</button>
        <div class="essai-samuel"><img src="samuel.webp" alt="" width="48" height="48"><p><b>Une question sur les règles ?</b> Demande à ${esc(MARQUE.personnage)} : il t’explique un coup, un mot ou un jeu.</p>
          <button class="btn small" type="button" data-act="samuel">Demander à ${esc(MARQUE.personnage)}</button></div>
        <p class="note">Tu créeras ton compte pour lui écrire : c’est gratuit.</p>
      </section>
      <div class="essai-exemple" id="essai-exemple">
      <div class="essai-sam">${visage}<p><b>Salut, c’est ${esc(MARQUE.personnage)}, ton caddie.</b> Écris-moi une phrase, je m’occupe du reste. Regarde ce que donne celle-ci :</p></div>
      <p class="essai-phrase">« ${esc(E.phrase)} »</p>
      <h2 class="essai-h">Ça devient… <span class="chip">Exemple</span></h2>
      <section class="card essai-carte"><span class="essai-k">1 · La partie</span>
        <h2>Samedi, 7 h 30</h2>
        <p class="essai-sous">${esc(E.terrain)} · ${esc(E.ville)}</p>
        <div class="chips"><span class="chip">Nassau · 2 $</span><span class="chip alt">Quatuor : ${E.joueurs.map(j => esc(j.nom)).join(', ')}</span></div>
      </section>
      <section class="card essai-carte essai-invitation"><span class="essai-k">2 · L’invitation, prête à partager</span>
        <p class="essai-texto">${esc(invitation)}</p>
        <p class="note">Tu la vois avant qu’elle parte : rien n’est envoyé sans toi.</p>
      </section>
      <section class="card essai-carte"><span class="essai-k">3 · Les réponses</span>
        <ul class="essai-liste">${E.joueurs.slice(1).map(j => `<li><b>${esc(j.nom)}</b><span class="${j.rep.startsWith('✓') ? 'essai-ok' : 'note'}">${esc(j.rep)}</span></li>`).join('')}</ul>
        <p class="note">Chacun reçoit un texto avec le lien de la partie et répond d’un toucher.</p>
      </section>
      <section class="card essai-carte"><span class="essai-k">4 · La carte de pointage</span>
        <div class="card-scroll"><table class="sc essai-sc"><thead><tr><th>Trou</th><th>Par</th>${E.joueurs.map(j => `<th>${esc(j.nom)}</th>`).join('')}</tr></thead><tbody>
          ${E.pars.map((p, i) => `<tr><th class="h">${i + 1}</th><td class="m">${p}</td>${E.joueurs.map(j => coup(j.coups[i], p)).join('')}</tr>`).join('')}
          <tr class="sum"><td>Aller</td><td>${par}</td>${tot.map(t => `<td>${t}</td>`).join('')}</tr></tbody></table></div>
        <p class="note">Nassau : ${esc(chef)} gagne l’aller avec ${meilleur} (${meilleur - par > 0 ? '+' : ''}${meilleur - par}). Le retour commence au trou 10.</p>
      </section>
      <section class="card essai-fin">
        <p><b>À ton tour.</b> Écris ta première partie et invite ta gang par texto.</p>
        <button class="btn" data-act="commencer" type="button">Commencer</button>
        <p class="note">${SPORT.ouvert ? SPORT.ouvert.court : SPORT.offre.court} Un seul compte pour toutes les apps de L’Établi.</p>
        <p class="note"><button class="linkbtn" data-act="commencer" type="button">J’ai déjà un compte</button></p>
      </section>
      </div>`;
  }
