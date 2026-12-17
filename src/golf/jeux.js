  // ---------------- Les jeux (règles) ----------------
  // Le bas handicap selon le jeu (demande de Francois, 4 décembre 2026) : obligatoire, recommandé ou au choix.
  // Jeux maison : champ « hcp » du jeu (au choix par défaut).
  const HCP_JEU = { pelland: 'recommande', neuf: 'recommande', bestball: 'choix', match: 'oblige', vegas: 'choix', nassau: 'recommande', wolf: 'recommande', sixes: 'recommande', skins: 'recommande' };
  const HCP_TEXTE = { oblige: 'Bas handicap obligatoire', recommande: 'Bas handicap recommandé', choix: 'Bas ou full handicap, au choix' };
  function hcpRegle(f) { const j = (S.jeux || []).find(x => x.id === f); return (j ? j.hcp : HCP_JEU[f]) || 'choix'; }
  const GAMES_INFO = [
    { f: 'pelland', who: '4 joueurs, en équipes de deux (Rouges et Bleus)', rules: [
      'À chaque trou, le joueur au plus bas score net gagne 2 points pour son équipe.',
      'Le joueur au plus haut score net donne 2 points à l’équipe adverse.',
      'Égalité entre deux équipes : pas de points ; dans la même équipe : 2 points une seule fois.',
      'Skin : 1 point à l’équipe du joueur qui l’obtient. S’il ne fait pas la normale (au brut), le point va à l’autre équipe.',
      'Oiselet (au brut) : 1 point à l’équipe du joueur, pour chaque oiselet.',
      'Cabane : oiselet brut + skin + plus haut net chez l’adversaire = 12 points pour le trou.',
      'Press : l’équipe en déficit double les points du trou, skin et oiselets compris ; l’autre peut répondre par un reroll (×4).'],
      money: ['La game : montant de départ gagné par l’équipe qui mène à la fin.', 'Chaque revirement (l’équipe qui mène perd son avance : retour à égalité ou l’autre passe devant) ajoute un montant.', 'Normales 3 : la skin + la normale gagne le montant choisi (5 $ par défaut), sinon reporté à la normale 3 suivante.', 'Chaque point net d’écart vaut le montant par point.', 'Montants par joueur.'] },
    { f: 'neuf', who: '3 joueurs, chacun pour soi', rules: ['À chaque trou : 5 points au meilleur net, 3 au deuxième, 1 au troisième.', 'Égalité : on partage (4-4-1, 5-2-2 ou 3-3-3).'],
      money: ['Chacun gagne ou paie la différence de points avec chaque autre joueur, × le montant par point.'] },
    { f: 'bestball', who: '4 joueurs, en équipes de deux', rules: ['Le meilleur net de chaque équipe compte.', 'L’équipe la plus basse gagne le trou ; égalité : trou partagé.'],
      money: ['Écart de trous gagnés × le montant par trou, par joueur.'] },
    { f: 'match', who: '2 joueurs, un contre un', rules: ['Au net, avec les coups de handicap de chacun.', 'Le plus bas score du trou le gagne ; égalité : trou partagé.', 'On compte l’avance en trous (« 2 d’avance »). Dès que l’avance dépasse le nombre de trous qui restent, le match est fini : « gagne 3 et 2 » veut dire 3 trous d’avance avec 2 trous à jouer.', 'Égalité après le dernier trou : match nul.'],
      money: ['Un seul pari, pour la partie : le gagnant du match empoche le montant ; match nul, personne ne paie.'] },
    { f: 'vegas', who: '4 joueurs, en équipes de deux', rules: ['Sur chaque trou, les deux scores nets de l’équipe forment un nombre, le plus bas d’abord : 4 et 5 donnent 45.', 'Un oiselet (au brut) renverse le nombre de l’autre équipe : son 45 devient 54. Oiselet des deux côtés : rien ne change.', 'Maximum par joueur : double boguey net, pour garder des nombres à deux chiffres.', 'L’écart entre les deux nombres donne les points du trou à l’équipe la plus basse.'],
      money: ['Écart de points × le montant par point, par joueur. Les points montent vite : on joue souvent à 0,10 $ ou 0,25 $ le point.'] },
    { f: 'nassau', who: '4 joueurs, en équipes de deux', rules: ['Trois paris en Best Ball : l’aller (trous 1 à 9), le retour (10 à 18) et le total des 18 trous.', 'Le meilleur net de chaque équipe gagne le trou ; l’équipe qui gagne le plus de trous gagne le pari.', 'Égalité dans un pari : personne ne gagne.', 'Sur 9 trous : un seul pari.'],
      money: ['Chaque pari gagné vaut la mise ; perdu, −la mise. Maximum : 3 fois la mise, par joueur.'] },
    { f: 'wolf', who: '4 joueurs ; le loup tourne à chaque trou', rules: ['Joueur 1 est le loup au trou 1, joueur 2 au trou 2, et ainsi de suite.', 'Le loup choisit un partenaire : chaque gagnant fait +1, chaque perdant −1.', 'Le loup joue seul : 2 points par adversaire, gagnés ou perdus.', 'Seul à l’aveugle (avant les coups de départ) : 3 points par adversaire.'],
      money: ['Points × le montant par point.'] },
    { f: 'sixes', who: '4 joueurs ; les équipes changent', rules: ['1+2 contre 3+4, puis 1+3 contre 2+4, puis 1+4 contre 2+3 (6 trous chacun sur 18, 3 sur 9).', 'Dans chaque tranche : Best Ball, 1 point par trou gagné.'],
      money: ['La tranche gagnée vaut la mise ; perdue, −la mise.'] },
    { f: 'skins', who: '3 ou 4 joueurs, chacun pour soi', rules: ['Le seul meilleur net du trou gagne le skin.', 'Égalité : le skin est reporté et s’ajoute au trou suivant.'],
      money: ['Chaque autre joueur paie le montant par skin au gagnant.'] },
    { f: 'snake', nom: 'Snake', extra: true, who: '2 à 4 joueurs, avec n’importe quel jeu', rules: ['Celui qui fait 3 roulés (ou plus) sur un vert prend le serpent.', 'Il le garde jusqu’à ce qu’un autre joueur fasse 3 roulés.', 'Sur un même trou, celui qui en a fait le plus le prend ; égalité : le premier sur la carte.', 'Dans l’app : on entre les roulés de chacun sur le trou en cours.'],
      money: ['Celui qui a le serpent à la fin paie le montant à chaque autre joueur.'] },
    { f: 'junk', nom: 'Junk (les extras)', extra: true, who: '2 à 4 joueurs, avec n’importe quel jeu', rules: ['Oiselet (ou mieux) au brut : compté tout seul par l’app.', 'Sandy : la normale après être passé par une fosse de sable.', 'Greenie : sur une normale 3, le plus près du drapeau sur le vert, et la normale.', 'Chippy : la balle entre d’à côté du vert.', 'Poley : un roulé réussi plus long que le drapeau.', 'Barkie : la balle touche un arbre, et on fait quand même la normale.', 'Dans l’app : on coche les exploits de chacun sur le trou en cours.'],
      money: ['Chaque exploit vaut le montant, payé par chaque autre joueur.'] },
    { f: 'bbb', nom: 'Bingo Bango Bongo', extra: true, who: '2 à 4 joueurs, chacun pour soi, avec n’importe quel jeu', rules: ['Trois points à gagner sur chaque trou, au brut.', 'Bingo : le premier dont la balle est sur le vert.', 'Bango : une fois toutes les balles sur le vert, la plus près du drapeau.', 'Bongo : le premier à entrer sa balle.', 'L’ordre de jeu est respecté : le plus loin du trou joue en premier.', 'Dans l’app : sur le trou en cours, on donne chaque point à un joueur (ou à personne).'],
      money: ['À la fin, chaque point d’écart entre deux joueurs vaut le montant.'] },
  ];
  // La page Jeu reprend l'interface de Compétition (Francois, 17 décembre 2026) : l'en-tête avec « ＋ Créer »,
  // la bande des compteurs, puis trois colonnes (jeux de partie, en plus du jeu, jeux maison)
  // Les fiches vérifiées par Samuel et publiées par l'équipe (banque des jeux, 17 décembre 2026) : le format des animations
  // (le but, les étapes, un exemple, l'argent). Sans fiche publiée, la page garde l'explication de l'app.
  let FICHES_JEUX = null;
  function chargerFichesJeux() {
    if (FICHES_JEUX) return; FICHES_JEUX = [];
    fetch(MARQUE.api + '/api/jeux').then(r => r.ok ? r.json() : null).then(d => {
      FICHES_JEUX = (d && Array.isArray(d.fiches)) ? d.fiches : [];
      if (FICHES_JEUX.length && S.view === 'jeux') render();
    }).catch(() => { });
  }
  const ficheJeu = f => (FICHES_JEUX || []).find(x => x.f === f && x.but && (x.etapes || []).length);
  function vJeux() {
    $('#barTitle').textContent = 'Jeu';
    chargerApprobations(); chargerFichesJeux();
    const partie = GAMES_INFO.filter(x => !x.extra), plus = GAMES_INFO.filter(x => x.extra), maison = S.jeux || [];
    const hcp = x => HCP_JEU[x.f] ? `<h3>Handicap</h3><p class="note">${HCP_TEXTE[HCP_JEU[x.f]]}.</p>` : '';
    const anim = x => animJeuDe(x.f) ? `<button class="btn small jeu-anim" type="button" data-jeu-anim="${x.f}"><span aria-hidden="true">▶</span> Regarder</button>` : '';
    const carte = x => { const fi = ficheJeu(x.f);
      return fi ? `<details class="card jeu"><summary><b>${esc(x.nom || L.FORMATS[x.f])}</b><span>${esc(fi.joueurs || x.who)}</span><small class="jeu-bref">${esc(fi.but)}</small>${anim(x)}</summary>
        <h3>Le but</h3><p>${esc(fi.but)}</p>
        <h3>Comment on joue</h3><ol class="jeu-etapes">${fi.etapes.map(e => `<li><b>${esc(e.titre)}</b> ${esc(e.texte)}</li>`).join('')}</ol>
        ${fi.exemple ? `<h3>Exemple</h3><p>${esc(fi.exemple)}</p>` : ''}
        <h3>L’argent</h3><ul>${(fi.argent || []).map(r => `<li>${esc(r)}</li>`).join('')}</ul>${hcp(x)}</details>`
      : `<details class="card jeu"><summary><b>${esc(x.nom || L.FORMATS[x.f])}</b><span>${esc(x.who)}</span><small class="jeu-bref">${esc(x.rules[0])}</small>${anim(x)}</summary>
        <h3>Règles</h3><ul>${x.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <h3>L’argent</h3><ul>${x.money.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${hcp(x)}</details>`; };
    const carteM = j => `<details class="card jeu"><summary><b>${esc(j.name)}</b><span>${j.mode === 'equipes' ? '4 joueurs, en équipes de deux' : '3 ou 4 joueurs, chacun pour soi'}</span></summary>
        <ul>${persoLines(j).map(r => `<li>${esc(r)}</li>`).join('')}<li>${esc(gainRule({ format: 'perso', custom: j, players: [], perPoint: j.pp }))}.</li><li>${HCP_TEXTE[j.hcp || 'choix']}.</li></ul>
        ${canOrganize() ? `<div class="row" style="margin-top:10px"><button class="btn small" data-jedit="${esc(j.id)}" type="button">Modifier</button><button class="btn ghost small" data-jdel="${esc(j.id)}" type="button">${S.confirmDelJ === j.id ? 'Confirmer' : 'Retirer'}</button></div>` : ''}</details>`;
    return mrTete('Jeu', `${GAMES_INFO.length + maison.length} jeux : leurs règles, combien de joueurs, et comment l’argent se règle.`,
        canOrganize() ? '<button class="btn mr-creer" data-jnew type="button" aria-label="Demander un jeu">Demander</button>' : '')
      + mrCompteurs([[partie.length, 'jeux de partie'], [plus.length, 'en plus du jeu'], [maison.length, 'jeux maison', maison.length > 0]])
      + mrCols([
        { k: 'partie', titre: 'Jeux de partie', couleur: 'var(--orange)', n: partie.length, html: partie.map(carte).join('') },
        { k: 'plus', titre: 'En plus du jeu', couleur: 'var(--green)', n: plus.length, html: plus.map(carte).join('') },
        { k: 'maison', titre: 'Jeux maison', couleur: '#9aa39d', n: maison.length, html: maison.map(carteM).join(''), vide: canOrganize() ? 'Aucun jeu maison. Touchez « Demander » : l’équipe du Fanion ajoute le jeu.' : 'Aucun jeu maison pour l’instant.' },
      ]);
  }
  // Ajouter un jeu : on demande d'abord si les règles sont sur le web (adresse) ; sinon, on demande de l'expliquer
  // Demander un jeu (tout le monde, l'équipe comprise) : le nom, et un site web et/ou des explications ; la demande va
  // dans la console de L'Établi, et l'équipe du Fanion ajoute le jeu à la banque (décision de Francois, 1er décembre 2026)
  function askNewGame() {
    openSheet(`<h3>Demander un jeu</h3>
      <p class="note">Donne le site web où les règles sont expliquées, ou explique le jeu toi-même (ou les deux). L’équipe du Fanion l’ajoute à la banque ; la réponse s’affiche dans l’app.</p>
      <label>Nom du jeu<input id="ngName" type="text" placeholder="ex. Le Bingo Bango Bongo"></label>
      <label>Site web avec les règles<input id="ngUrl" type="url" inputmode="url" placeholder="https://…"></label>
      <label>Explications<textarea id="ngTxt" rows="6" placeholder="Combien de joueurs ? En équipes ou chacun pour soi ? Comment on gagne des points à chaque trou ? Comment l’argent se règle ?"></textarea></label>
      <div class="row"><button class="btn small" id="ngSend" type="button">Envoyer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
      const q = s => sh.querySelector(s);
      q('[data-close]').onclick = closeSheet;
      q('#ngSend').onclick = async () => {
        const name = q('#ngName').value.trim(), url = q('#ngUrl').value.trim(), text = q('#ngTxt').value.trim();
        if (!name) return toast('Donne le nom du jeu.');
        const urlOk = /^\S+\.\S{2,}/.test(url.replace(/^https?:\/\//i, ''));
        if (url && !urlOk) return toast('Vérifie l’adresse du site.');
        if (!urlOk && text.length < 20) return toast('Donne un site web ou explique le jeu en quelques phrases.');
        const req = { name, url: urlOk ? url : '', text, group: groupName(), groupId: Store.gid, by: ls.get('pelland.me', '') || '', at: Date.now() };
        const b = q('#ngSend'); b.disabled = true;
        // Avec un compte : la demande entre dans la banque des jeux; Samuel cherche le jeu sur le web et l'équipe vérifie (17 décembre 2026)
        if (Store.mode === 'cloud' && !Store.needLogin) {
          try {
            const moi = (S.players.find(x => x.id === meId()) || {}).name || req.by;
            const r = await fetch(MARQUE.api + '/api/jeux', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await Store.token() },
              body: JSON.stringify({ action: 'demande', nom: name, site: req.url, texte: text, par: moi, groupe: req.group }) });
            const d = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(d.error || 'réessaie dans un moment.');
            closeSheet(); return toast(d.deja ? `« ${name} » est déjà dans la banque des jeux : l’équipe s’en occupe.` : `Envoyé à Samuel : il cherche les règles de « ${name} », puis l’équipe du Fanion vérifie.`);
          } catch (e) { b.disabled = false; return toast('Envoi impossible : ' + e.message); }
        }
        try { await Store.saveGameRequest(req); } catch (e) { }
        try { await demanderAjout('Jeu', name, `Groupe : ${req.group}\nDemandé par : ${req.by}` + (req.url ? `\nRègles sur le web : ${req.url}` : '') + (text ? `\nExplications :\n${text}` : '')); }
        catch (e) { b.disabled = false; return toast('Envoi impossible : ' + e.message); }
        closeSheet(); toast('Demande envoyée à l’équipe du Fanion. La réponse s’affichera dans l’app.');
      };
    });
  }
  function vJeuEdit() {
    const j = S.editJeu || (S.editJeu = { name: '', mode: 'equipes', low: 2, high: 2, team: 0, birdie: 0, stake: 0, ranks: '5, 3, 1, 0', skin: 0, pp: 1 });
    $('#barTitle').textContent = j.id ? 'Modifier le jeu' : 'Ajouter un jeu';
    const numIn = (k, label, help) => `<label>${label}<input data-jf="${k}" type="text" inputmode="decimal" value="${esc(j[k] ?? '')}"></label>${help ? `<p class="note" style="margin-top:-4px">${help}</p>` : ''}`;
    return `<section class="card">
        <label>Nom du jeu<input data-jf="name" type="text" value="${esc(j.name)}" placeholder="ex. La game du mardi"></label>
        <div class="seg"><button type="button" data-jmode="equipes" aria-pressed="${j.mode === 'equipes'}"><b>En équipe</b><small>2 contre 2, 4 joueurs</small></button><button type="button" data-jmode="individuel" aria-pressed="${j.mode !== 'equipes'}"><b>Chacun pour soi</b><small>3 ou 4 joueurs</small></button></div>
      </section>
      <section class="card"><h2>Pointage par trou</h2><p class="note">Tout se compte au net. Mettez 0 pour ne pas utiliser une règle.</p>
        ${j.mode === 'equipes'
          ? numIn('low', 'Plus bas net : points à son équipe') + numIn('high', 'Plus haut net : points à l’équipe adverse') + numIn('team', 'Meilleur total des deux nets de l’équipe') + numIn('birdie', 'Chaque oiselet (au brut) : points à l’équipe')
          : numIn('ranks', 'Points par rang (1er, 2e, 3e, 4e)', 'Séparés par des virgules, ex. 5, 3, 1, 0. Égalités partagées.') + numIn('birdie', 'Chaque oiselet (au brut)') + numIn('skin', 'Skin : seul meilleur net du trou', 'Reporté au trou suivant en cas d’égalité.')}
      </section>
      <section class="card"><h2>L’argent</h2>
        ${numIn('pp', 'Montant par point ($)')}
        ${j.mode === 'equipes' ? numIn('stake', 'Mise : gagnée par l’équipe qui mène à la fin ($)') : '<p class="note">Chacun gagne ou paie la différence de points avec chaque autre joueur.</p>'}
      </section>
      <section class="card"><h2>Handicap</h2><p class="note">Pour ce jeu, le bas handicap (le plus bas joue à 0, les autres reçoivent la différence) est :</p>
        <div class="seg">${[['oblige', 'Obligatoire', 'Pas de choix'], ['recommande', 'Recommandé', 'Proposé en premier'], ['choix', 'Au choix', 'Bas ou full']].map(([k, t, s]) => `<button type="button" data-jhcp="${k}" aria-pressed="${(j.hcp || 'choix') === k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div></section>
      <section class="card"><h2>Résumé</h2><ul class="info-list" id="jSum">${persoLines(j).map(r => `<li>${esc(r)}</li>`).join('')}</ul></section>
      <button class="btn" id="jSave" type="button">Enregistrer</button>`;
  }