  // =====================================================================
  // Essai sans compte (« résultat d'abord », règle de L'Établi du 29 novembre 2026) :
  // la première visite montre tout de suite un vrai exemple : huit joueurs et deux terrains deviennent des rotations
  // équilibrées, calculées par les vraies règles (preparerManches, rotation.js). Le compte se demande seulement quand on
  // crée son groupe (commencer(), src/commun/connexion.js).
  // =====================================================================
  const ESSAI_RAQUETTE = { joueurs: ['Anne', 'Benoît', 'Chloé', 'David', 'Élise', 'Félix', 'Gabrielle', 'Hugo'], terrains: 2, manches: 4 };
  function essaiRaquette() {
    const E = ESSAI_RAQUETTE;
    const manches = preparerManches({ joueurs: E.joueurs, terrains: E.terrains, mode: 'double', nombre: E.manches, graine: 'essai' });
    // Partenaires différents de chacun : la preuve que la rotation est équilibrée
    const part = {}; E.joueurs.forEach(n => part[n] = new Set());
    manches.forEach(m => m.matchs.forEach(x => [x.a, x.b].forEach(eq => { part[eq[0]].add(eq[1]); part[eq[1]].add(eq[0]); })));
    const minPart = Math.min(...E.joueurs.map(n => part[n].size));
    const eq = e => e.map(esc).join(' et ');
    return essaiHaut({ bouton: 'Essayer une rotation', carteTitre: 'Rotation prête', carteLignes: [`${E.joueurs.length} joueurs · ${E.terrains} terrains`, `${E.manches} rondes proposées`] }) + `
      <div class="essai-exemple" id="essai-exemple">
      <div class="essai-sam"><img class="essai-av" src="samuel.webp" alt="" width="56" height="56"><p><b>Salut, c’est ${esc(MARQUE.personnage)}.</b> Dis-moi qui vient et combien de terrains tu as : je fais les rotations. Regarde avec huit joueurs et deux terrains :</p></div>
      <p class="essai-phrase">« Ce soir, pickleball en double : ${E.joueurs.slice(0, -1).join(', ')} et ${E.joueurs[E.joueurs.length - 1]}. Deux terrains. »</p>
      <h2 class="essai-h">Ça devient… <span class="chip">Exemple</span></h2>
      ${manches.map((m, i) => `<section class="card rq-manche ${i === 0 ? 'now' : ''}"><h3>Ronde ${i + 1} sur ${manches.length}${i === 0 ? ' · en cours' : ''}</h3>
        ${m.matchs.map(x => `<div class="rq-match"><span class="rq-ter">Terrain ${x.terrain}</span><div class="rq-eq">${eq(x.a)}</div><div class="rq-eq">contre ${eq(x.b)}</div></div>`).join('')}
        ${m.repos.length ? `<p class="note rq-repos">Au repos : ${esc(m.repos.join(', '))}</p>` : ''}</section>`).join('')}
      <p class="note essai-preuve">Personne ne reste sur le banc, et en ${E.manches} rondes chacun joue avec au moins ${minPart} partenaires différents. Un retard ou un départ ? Les rondes suivantes se refont.</p>
      <section class="card essai-fin">
        <p><b>À ton tour.</b> Crée ton groupe, propose ta prochaine soirée et invite tes joueurs par texto.</p>
        <button class="btn" data-act="commencer" type="button">Créer mon groupe</button>
        <p class="note">Gratuit pour ${SPORT.gratuitPour}. Un seul compte pour toutes les apps de L’Établi.</p>
        <p class="note"><button class="linkbtn" data-act="commencer" type="button">J’ai déjà un compte</button></p>
      </section>
      </div>`;
  }
