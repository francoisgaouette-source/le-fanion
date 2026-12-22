  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-welcome]'); if (t) { e.preventDefault(); showWelcome(); } });
  // Accueil (demande de Francois, 3 décembre 2026) : mes prochaines parties et qui joue, les parties qui attendent ma réponse,
  // les faits saillants, les nouveautés (dont les animations). Le reste est dans le menu (Organiser, Résultats).
  // Avant : accueil « Mes parties » (demande de Francois, 1er décembre 2026) : on arrive sur ses parties, pas sur la liste
  // de toutes les fonctions (elles sont dans le menu). En cours, à préparer, dernières jouées ; un gros bouton.
  function vHome() {
    if (!Store.needLogin) {
      // Les parties et les dates offertes, rafraîchies en arrière-plan (au plus aux 20 secondes)
      if (!S.accueilCharge && (S.historyList == null || Date.now() - (S.accueilT || 0) > 20000)) {
        S.accueilCharge = true;
        Promise.all([Store.listGames(), Store.listOffres(), Store.listComps().catch(() => S.compList || []), Store.listJeux().catch(() => S.jeux || [])]).then(([l, o, cp, jx]) => { S.historyList = l; S.offres = o; S.compList = cp; S.jeux = jx; S.accueilT = Date.now(); S.accueilCharge = false; if (S.view === 'home') render();
          chargerListes(l).then(li => { S.listesAccueil = li; if (S.view === 'home') render(); }).catch(() => { }); })
          .catch(() => { S.accueilCharge = false; S.accueilT = Date.now(); if (S.historyList == null) S.historyList = []; if (S.offres == null) S.offres = []; if (S.view === 'home') render(); });
      }
    }
    const parties = S.historyList || [], enCours = parties.filter(g => g.status !== 'terminée'), jouees = parties.filter(g => g.status === 'terminée').slice(0, 3);
    const offres = (S.offres || []).filter(o => Date.now() <= o.deadline || (o.dates || []).some(d => new Date(d).getTime() > Date.now()));
    const jour = t => new Date(t).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const trous = g => Object.keys(g.scores || {}).filter(k => (g.scores[k] || []).some(v => v != null)).length;
    const partie = g => `<button class="mp-partie" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))}</span><b>${esc(court(g.course.name))}</b><small>${g.players.map(p => esc(p.name.split(' ')[0])).join(', ')}${g.status !== 'terminée' ? ` · ${trous(g)} trou${trous(g) > 1 ? 's' : ''} joué${trous(g) > 1 ? 's' : ''}` : ''}</small>${g.status !== 'terminée' && !aMoi(g) ? '<span class="mp-aller mp-revoir">Revoir</span>' : '<span class="mp-aller" aria-hidden="true">›</span>'}</button>`;
    // Dates offertes où je n'ai pas encore répondu (avant la date butoir)
    const moi = L.norm(ls.get('pelland.me', '') || '');
    // Toutes mes invitations, de tous mes organisateurs (mon nom peut être écrit autrement chez chacun)
    // Ma réponse dans une invitation
    const maRep = o => offreReps(o).find(r => L.norm(r.name || '') === L.norm(monNomDans(o.groupId))) || {};
    // Invitations sans réponse : les dates à venir où je n'ai dit ni Oui ni Non (avant la date butoir ou pendant la relance)
    const aRepondre = moi ? (S.offres || []).map(o => ({ o, dts: (o.dates || []).filter(dt => dt > Date.now() && !(maRep(o).dates || []).includes(dt) && !(maRep(o).non || []).includes(dt)) }))
      .filter(x => x.dts.length && etatOffre(x.o).phase !== 'ferme') : [];
    const repondre = ({ o, dts }) => `<button class="mp-partie mp-urgent" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">Réponds avant le ${esc(new Date(o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }))}</span><b>${esc(titreOffre(o))}</b><small>${esc(dts.map(d => fmtDate(d, o)).join(' · '))} : réponds Oui ou Non</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Mes prochaines parties : les dates à venir où j'ai dit Oui (avec mon foursome et mon tertre quand on les connaît)
    const aJouer = moi ? (S.offres || []).flatMap(o => (maRep(o).dates || []).filter(dt => dt > Date.now() - 6 * 3600e3).map(dt => ({ o, dt }))).sort((a, b) => a.dt - b.dt) : [];
    const aJouerHtml = ({ o, dt }) => { const me = L.norm(monNomDans(o.groupId)), prep = ((o.cartes || {})[dt] || {}).prep, deCartes = prep && prep.groupes ? prep.groupes.map(g => ({ joueurs: g.players.map(p => p.name).filter(Boolean) })) : [],
        fs = ((o.foursomes || {})[dt] || deCartes).find(g => g.joueurs.some(n => L.norm(n) === me)), t = tertreDe(o, monNomDans(o.groupId)),
        oui = offreReps(o).filter(r => (r.dates || []).includes(dt) && L.norm(r.name || '') !== me).map(r => String(r.name || '').split(' ')[0]);
      return `<button class="mp-partie" type="button" data-accueil-offre="${esc(o.id)}"><span class="mp-quand">${esc(fmtDate(dt, o))}</span><b>${esc(titreOffre(o))}</b><small>${esc([fs ? 'Avec ' + (fs.joueurs.filter(n => L.norm(n) !== me).map(n => n.split(' ')[0]).join(', ') || 'personne encore') : (oui.length ? 'Ont dit Oui : ' + oui.join(', ') : 'Personne d’autre pour l’instant'), t ? 'tertre ' + t : ''].filter(Boolean).join(' · '))}</small><span class="mp-aller" aria-hidden="true">›</span></button>`; };
    // Compétitions en cours : aujourd'hui, à venir, ou d'hier (pour finir d'entrer les scores)
    const hier = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const finComp = c => [c.date, ...(c.rounds || []).map(r => r.date)].filter(Boolean).sort().pop() || '';
    const comps = (S.compList || []).filter(c => finComp(c) >= hier).sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(0, 5);
    const comp = c => `<button class="mp-partie" type="button" data-accueil-comp="${esc(c.id)}"><span class="mp-quand">${esc(c.date ? jour(new Date(c.date + 'T12:00').getTime()) : '')}</span><b>${esc(c.name)}</b><small>${esc(court((c.course || {}).name))} · ${(c.date || '') <= new Date().toISOString().slice(0, 10) ? 'classement en direct' : 'à venir'}</small><span class="mp-aller" aria-hidden="true">›</span></button>`;
    // Quoi de neuf (30 derniers jours) : joueurs, terrains, jeux, compétitions. Date d'ajout ; sinon la meilleure trace :
    // l'identifiant d'un jeu (créé avec l'heure), l'approbation d'un terrain, la dernière mise à jour d'un joueur.
    const nJours = joursNouvelles(), depuis = Date.now() - nJours * 864e5;
    const dateJeu = j => j.createdAt || (/^j[0-9a-z]{6,}$/.test(j.id || '') ? parseInt(j.id.slice(1), 36) : 0);
    const neuf = [
      ...(S.players || []).filter(x => x.membre !== false && x.id !== meId()).map(x => ({ t: x.createdAt || x.updatedAt || 0, quoi: 'Nouveau joueur', nom: x.name, go: 'players', ic: 'joueurs' })),
      ...(S.courses || []).filter(c => !c.catalog).map(c => ({ t: c.createdAt || c.approuveLe || 0, quoi: 'Nouveau terrain', nom: c.name, terrain: c.id, ic: 'parcours' })),
      ...(S.jeux || []).map(j => ({ t: dateJeu(j), quoi: 'Nouveau jeu', nom: j.name, go: 'jeux', ic: 'parties' })),
      ...(S.compList || []).map(c => ({ t: c.createdAt || 0, quoi: 'Nouvelle compétition', nom: c.name, comp: c.id, ic: 'trophee' })),
      // Les nouveautés de l'app elle-même, dont les animations (demande de Francois, 3 décembre 2026)
      ...[['2026-12-01', 'Nouvelles animations', 'Chaque jeu expliqué en animation', 'jeux', 'parties'],
        ['2026-12-01', 'Nouvelles animations', 'Les formats de compétition en animation', 'comps', 'trophee'],
        ['2026-12-02', 'Nouveaux jeux', 'Snake, Junk et Bingo Bango Bongo (avec animation)', 'jeux', 'parties'],
        ['2026-12-03', 'Nouveau', 'Profil : ton index, ton tertre et l’argent des parties', 'profil', 'joueurs']]
        .map(([d, quoi, nom, go, ic]) => ({ t: new Date(d + 'T08:00').getTime(), quoi, nom, go, ic })),
      // Les parties terminées de la période, avec leur fait le plus marquant (oiselets, aigles, résultat)
      ...parties.filter(g => g.status === 'terminée').map(g => ({ t: g.finishedAt || g.createdAt || 0, quoi: 'Partie terminée', nom: court(g.course.name) + ' · ' + g.players.map(p => String(p.name || '').split(' ')[0]).join(', '), partie: g.id, ic: 'parties' })),
    ].filter(x => x.t > depuis && x.t <= Date.now() + 864e5 && x.nom).sort((a, b) => b.t - a.t).slice(0, 20);
    const ilya = t => { const j = Math.floor((Date.now() - t) / 864e5); return j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `il y a ${j} jours`; };
    const nouveaute = x => `<button class="mp-neuf" type="button" ${x.partie ? `data-liste-partie="${esc(x.partie)}"` : x.comp ? `data-accueil-comp="${esc(x.comp)}"` : x.terrain ? `data-fiche-terrain="${esc(x.terrain)}"` : `data-go="${x.go}"`}><span class="mp-neuf-ic" aria-hidden="true">${icone(x.ic)}</span><span><small>${esc(x.quoi)}</small><b>${esc(x.nom)}</b><i class="mp-neuf-quand">${esc(ilya(x.t))}</i></span></button>`;   // le type sur une ligne, le titre, puis quand : les titres sont alignés (demande de Francois)
    const autres = (S.myPlayers || []).filter(x => !x.archived && !x.deleted && (x.gid || x.groupId) !== Store.gid).length;
    const charge = S.historyList == null;
    // En-tête : au téléphone, le nom de l'app ; à l'ordinateur, le titre de l'écran comme partout (barre commune de L'Établi :
    // jamais le visage du guide ni sa phrase dans la barre ; Francois, 6 décembre 2026).
    const prenom = firstName(Store.nom || ''), quat = (S.quatuors || []).length, libre = aParticipant();   // compte gratuit : invitations et parties seulement
    $('#barTitle').innerHTML = `<span class="titre-app">${esc(APP)}</span><span class="titre-salut"><b>Accueil</b></span>`;
    // Maquette du brief UI v2 (6 décembre 2026) : à gauche la prochaine action et les nouvelles, à droite ce qui attend
    // (réponses manquantes, invitations, autres sorties). Au téléphone, une seule colonne, dans l'ordre de « order » (styles.css).
    const avert = `${!Store.needLogin && Store.mode === 'cloud' && S.players && S.players.length && !meId() ? `<div class="warn">Vous êtes dans la réserve de l’organisateur : il vous ajoutera à ses joueurs quand il y aura une place.</div>` : ''}
      ${curGroup().archived ? `<div class="warn archived-band">Ces parties sont mises de côté.${meId() && meId() === ownerId() ? ' <button class="linkbtn" data-go="compte" type="button">Rétablir</button>' : ''}</div>` : ''}`;
    const sorties = enCours.length || aJouer.length || comps.length ? `<section class="card acc-carte acc-sorties"><h2>Autre sortie</h2><div class="mp-liste">${enCours.map(partie).join('')}${aJouer.map(aJouerHtml).join('')}${comps.map(comp).join('')}</div></section>`
      : `<section class="card acc-carte acc-sorties"><h2>Autre sortie</h2><p class="note mp-vide">Aucune partie de prévue.</p></section>`;
    const attente = aRepondre.length ? `<section class="card acc-carte acc-repondre"><h2>À répondre</h2><div class="mp-liste">${aRepondre.map(repondre).join('')}</div></section>` : '';
    const faits = !libre ? '' : (() => { const fs = jouees.map(g => ({ g, l: faitsSaillants(g) })).filter(x => x.l.length); return fs.length ? `<section class="mp-bloc acc-faits"><h2>Fait saillant</h2><div class="mp-faits">${fs.map(({ g, l }) => `<button class="mp-fait" type="button" data-liste-partie="${esc(g.id)}"><span class="mp-quand">${esc(jour(g.createdAt))} · ${esc(court(g.course.name))}</span><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></button>`).join('')}</div></section>` : ''; })();
    const nouvelles = !libre ? '' : `<section class="card acc-carte acc-nouvelles"><div class="mp-nouvelles-tete"><h2>Quoi de neuf</h2>
        <label class="mp-jours">Nombre de jours <input id="joursNouvelles" type="number" inputmode="numeric" min="1" max="90" value="${nJours}"></label></div>
        ${neuf.length ? `<div class="mp-neufs">${neuf.map(nouveaute).join('')}</div>` : '<p class="note mp-vide">Rien de neuf pendant cette période.</p>'}</section>`;
    const enjeux = libre ? listesAccueil() : '';
    // Au design « Mes rondes » (Francois, 7 décembre 2026) : en-tête et bande à mon nom, puis les colonnes de l'accueil
    // L'en-tête « Bonjour … » et « Créer une ronde » sont retirés (Francois, 7 décembre 2026) : on garde la bande à mon nom
    const tete = Store.needLogin ? '' : mrMoi('Mon golf', [[aRepondre.reduce((t, x) => t + x.dts.length, 0), 'à répondre', aRepondre.length > 0], [aJouer.length, `partie${aJouer.length > 1 ? 's' : ''} à venir`], [enCours.length, 'en cours']], '');
    return `${tete}${avert}<div class="acc-grille">
      <div class="acc-col acc-gauche">${Store.needLogin || charge ? '' : (() => { const d = derniereCarte(parties), act = prochaineAction({ enCours, jouees, aRepondre, aJouer });
        return d.recente && !enCours.some(aMoi) ? d.html + act : act + d.html; })()}${Store.needLogin || charge ? '' : carteRemet() + carteDefi(parties)}${nouvelles}${faits}</div>
      <div class="acc-col acc-droite">${Store.needLogin || charge ? '' : reponsesManquantes()}${attente}${sorties}${carteEnvie()}${enjeux ? `<div class="acc-enjeux">${enjeux}</div>` : ''}</div>
    </div>
      ${retourCarte()}
      ${Store.mode === 'local' && Store.error ? `<div class="warn"><b>Pourquoi le mode local :</b> ${esc(Store.error)}</div>` : ''}`;
  }
  // « Ta dernière partie » (demande de Francois, 8 décembre 2026) : le 19e trou de ma plus récente partie terminée, sur l'Accueil
  // pendant 7 jours : le gagnant, l'argent, le mot de Samuel, Partager et Proposer la revanche. En tête le jour même.
  function derniereCarte(parties) {
    const t = g => g.finishedAt || g.createdAt || 0;
    const g = parties.filter(x => x.status === 'terminée' && x.course && Date.now() - t(x) < 7 * 864e5).sort((a, b) => t(b) - t(a))[0];
    return g ? { html: resumePartie(g, true), recente: Date.now() - t(g) < 18 * 3600e3 } : { html: '', recente: false };
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const trouve = id => (S.historyList || []).find(x => x.id === id);
    const p = e.target.closest('[data-acc-partager]'); if (p) { const g = trouve(p.dataset.accPartager); if (g) partagerResume(g); return; }
    const r = e.target.closest('[data-acc-revanche]'); if (r) { const g = trouve(r.dataset.accRevanche); if (g) { go('setup', { draft: revancheDraft(g) }); toast('La revanche : mêmes joueurs, même jeu. Vérifiez, puis créez la carte.'); } }
  });
  // Réponses manquantes (maquette du brief UI v2) : pour l'organisateur, les invités de sa prochaine ronde qui n'ont pas
  // encore répondu, avec « Relancer » : un texto préparé avec le lien de l'invitation, que l'organisateur envoie lui-même.
  function reponsesManquantes() {
    if (!canOrganize()) return '';
    const r = mesRondes().find(x => monCoin(x.o) && !(x.o.cartes || {})[x.dt] && x.dt > Date.now()); if (!r) return '';
    const { o, dt } = r, reps = offreReps(o), base = o.invites || (S.players || []).map(p => p.name);
    const sansRep = base.filter(n => { const x = reps.find(y => L.norm(y.name || '') === L.norm(n)); return !x || (!(x.dates || []).includes(dt) && x.non && !(x.non || []).includes(dt)); });
    const joueur = n => (S.players || []).find(p => L.norm(p.name || '') === L.norm(n)), tel = n => (joueur(n) || {}).phone;
    return `<section class="card acc-carte acc-manquantes"><h2>Réponse manquante</h2><p class="note">${esc(fmtDate(dt, o))} · ${esc(String(o.course || '').replace(/^Club de golf /i, ''))}</p>
      ${sansRep.length ? `<ul class="acc-noms">${sansRep.map(n => `<li><span class="acc-av" aria-hidden="true">${esc(initiales(n))}</span><b>${esc(n)}</b>${refuseTexto(joueur(n)) ? '<small>Pas de texto</small>' : tel(n) ? `<button class="linkbtn" type="button" data-accueil-relancer="${esc(o.id + '|' + n)}">Relancer</button>` : '<small>Pas de cellulaire</small>'}</li>`).join('')}</ul>`
        : '<p class="note">Tout le monde a répondu.</p>'}</section>`;
  }
  const initiales = n => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-accueil-relancer]'); if (!b) return;
    const i = b.dataset.accueilRelancer.indexOf('|'), o = (S.offres || []).find(x => x.id === b.dataset.accueilRelancer.slice(0, i)), n = b.dataset.accueilRelancer.slice(i + 1);
    const p = (S.players || []).find(x => L.norm(x.name || '') === L.norm(n)); if (!o || !p || !p.phone) return;
    if (liensPermis(o)) { envoyerLien(o, p).then(x => { if (!x) toast(`Rien n’est parti pour ${prenomDe(n)}.`); else chargerEnvois(o, true); }).catch(() => toast('Ça n’a pas marché. Réessaie dans un instant.')); return; }
    openSmsApp([String(p.phone).replace(/\D/g, '')], `Salut ${n.split(' ')[0]}! Peux-tu me dire si tu joues avec nous (${String(o.course || '').replace(/^Club de golf /i, '')}) ? Réponds ici : ${lienOffre(o)}`);
  });
  // Nouvelles des N derniers jours (brief UI v2, décision de Francois, 6 décembre 2026) : N est gardé sur l'appareil
  const joursNouvelles = () => Math.max(1, Math.min(90, Math.round(+ls.get('fanion.joursNouvelles', 7)) || 7));
  document.addEventListener('change', e => { if (e.target && e.target.id === 'joursNouvelles') { ls.set('fanion.joursNouvelles', Math.max(1, Math.min(90, Math.round(+e.target.value) || 7))); render(); } });

  // Ma partie en cours, ou celle des autres (Francois, 21 décembre 2026) : 0 = j'y joue, 1 = je tiens la carte, 2 = la partie d'un autre.
  // Mon nom est celui du compte connecté dans ce groupe (monNomDans) : le nom resté sur l'appareil peut être celui d'une autre personne.
  const rangPartie = g => { const moi = L.norm(monNomDans(g.groupId) || '');
    return moi && (g.players || []).some(p => L.norm(p.name || '') === moi) ? 0 : g.ownerUid && g.ownerUid === Store.uid ? 1 : 2; };
  const aMoi = g => rangPartie(g) < 2;

  // La prochaine action (brief UI v2, 6 décembre 2026) : une seule chose à faire, avec un seul bouton principal.
  // Dans l'ordre : reprendre ma partie en cours, régler le 19e d'une partie finie aujourd'hui, répondre à une invitation,
  // puis (organisateur) préparer la prochaine ronde, ou (joueur) voir sa prochaine ronde.
  function prochaineAction({ enCours, jouees, aRepondre, aJouer }) {
    const court = n => String(n || '').replace(/^Club de golf /i, '');
    const carte = (petit, titre, texte, bouton, attr, etat, second) => `<section class="card mp-action"><div class="mp-action-h"><small>${esc(petit)}</small>${etat ? `<span class="org-prep">${esc(etat)}</span>` : ''}</div>
      <h2>${esc(titre)}</h2>${texte ? `<p class="note">${esc(texte)}</p>` : ''}${bouton || second ? `<div class="mp-action-btns">${bouton ? `<button class="btn" type="button" ${attr}>${esc(bouton)}</button>` : ''}${second || ''}</div>` : ''}</section>`;
    // La partie à reprendre (Banc d'essai FAN-03, 20 décembre 2026) : avec deux quatuors, pas la carte de l'autre groupe.
    // Seulement une partie à moi : d'abord celles où je joue, puis celles que je tiens ; à égalité, la dernière ouverte sur cet appareil, puis la plus récente.
    const derniere = ls.get('pelland.lastGame', '');
    const recentes = l => l.slice().sort((a, b) => rangPartie(a) - rangPartie(b) || (b.id === derniere) - (a.id === derniere) || (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
    const g = recentes(enCours.filter(aMoi))[0];
    // Le trou où la partie se rouvre (currentHole), dans les trous de la partie (audit FAN-01, Francois, 20 décembre 2026) :
    // pas « trou 10 » après une partie 1 à 9, pas le trou suivant quand un score manque encore
    if (g) { const h = L.trouCourant(g);
      return carte('Partie en cours · ' + court(g.course.name), 'Reprendre la partie', g.players.map(p => p.name.split(' ')[0]).join(', '), `Reprendre au trou ${h}`, `data-liste-partie="${esc(g.id)}"`, 'Partie en cours'); }
    // La partie finie : c'est la carte « Ta dernière partie » (derniereCarte) qui la montre, en tête si elle est d'aujourd'hui
    const r0 = aRepondre[0];
    if (r0) return carte('Invitation · ' + titreOffre(r0.o), 'Répondre à l’invitation', `${r0.dts.map(d => fmtDate(d, r0.o)).join(' · ')} : réponds avant le ${new Date(r0.o.deadline).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}.`, 'Répondre', `data-accueil-offre="${esc(r0.o.id)}"`, 'En attente de ta réponse');
    const ronde = canOrganize() ? mesRondes().find(r => monCoin(r.o)) : null;
    if (ronde) { const { o, dt } = ronde, cle = esc(o.id + '|' + dt), n = inscrits(o, dt).length, fs = (o.foursomes || {})[dt], et = etatRonde(o, dt), ouvert = etatOffre(o).ouvert;
      const aller = (tab, mot) => [mot, `data-accueil-ronde="${cle}|${tab}"`];
      const [bouton, attr] = (o.cartes || {})[dt] ? aller('pointage', 'Ouvrir')
        : fs && dt - Date.now() < 36 * 3600e3 ? aller('pointage', 'Démarrer')
        : fs ? aller('quatuors', 'Voir')
        : !ouvert && n >= 2 ? aller('quatuors', 'Répartir')
        : aller('invites', 'Voir');
      const titre = (o.cartes || {})[dt] ? 'La ronde est démarrée' : fs ? (dt - Date.now() < 36 * 3600e3 ? 'Démarrer' : 'Les foursomes sont formés') : !ouvert && n >= 2 ? 'Répartir' : 'Les réponses arrivent';
      const texte = `${n} inscrit${n > 1 ? 's' : ''}${placesDe(o) ? ' sur ' + placesDe(o) : ''}. ${ouvert ? 'Date butoir : ' + fmtHeure(o.deadline) + '.' : 'Les inscriptions sont fermées.'}`;
      return carte(`${fmtDate(dt, o)} · ${court(o.course)}`, titre, texte, bouton, attr, et.t, `<button class="btn ghost" type="button" data-accueil-ronde="${cle}|invites">Ouvrir</button>`); }
    const a0 = aJouer[0];
    // Le foursome n'est annoncé que s'il est formé et que j'y suis (audit FAN-02, Francois, 20 décembre 2026)
    // Formés sans moi : « le tien reste à confirmer » (commentaire de l'audit, 20 décembre 2026)
    const fsA0 = a0 ? ((a0.o.foursomes || {})[a0.dt] || []) : [], monFs = fsA0.some(q => (q.joueurs || []).some(n => L.norm(n) === L.norm(monNomDans(a0.o.groupId))));
    if (a0) return carte(`${fmtDate(a0.dt, a0.o)} · ${court(a0.o.course)}`, 'Tu es inscrit', monFs ? 'Ton foursome est formé : tu le vois dans la ronde.' : fsA0.length ? 'Les foursomes sont formés; le tien reste à confirmer.' : 'Les foursomes ne sont pas encore formés : tu les verras ici.', 'Voir', `data-accueil-offre="${esc(a0.o.id)}"`, '');
    // Rien pour moi, mais une partie du groupe se joue : la regarder, pas la reprendre
    const autre = recentes(enCours)[0];
    if (autre) return carte('Partie en cours · ' + court(autre.course.name), 'Une partie se joue', autre.players.map(p => p.name.split(' ')[0]).join(', '), 'Revoir', `data-liste-partie="${esc(autre.id)}"`, 'Partie en cours');
    return carte('Aucune ronde à venir', canOrganize() ? 'Préparer la prochaine ronde' : 'Pas de ronde pour l’instant', canOrganize() ? 'Dans Ronde, touche « Créer » : un terrain, des dates, et tes joueurs répondent.' : 'L’organisateur envoie les invitations : tu les verras ici.', canOrganize() ? 'Aller' : '', 'data-go="quatuors"', '');
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-accueil-ronde]'); if (!b) return; const [id, dt, tab] = b.dataset.accueilRonde.split('|'); go('quatuors', { rondeSel: id + '|' + dt, rondeTab: tab, orgDraft: null }); });

  // « Profil » en haut, à côté du rond du compte (demande de Francois, 5 décembre 2026) : remplace la carte « Mon profil » du bas
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#profilBtn, [data-go-profil]')) go('profil'); });
  document.addEventListener('click', e => { if (!e.target.closest) return; const o = e.target.closest('[data-accueil-offre]'); if (o) { go('offre', { offreId: o.dataset.accueilOffre }); return; } const c = e.target.closest('[data-accueil-comp]'); if (c) openComp(c.dataset.accueilComp); });

  // Faits saillants d'une partie terminée (demande de Francois, 4 décembre 2026) : le résultat, le meilleur score,
  // les aigles et les oiselets, le plus gros gain. Calculé ici à partir de la carte (logic.js), rien n'est enregistré.
  function faitsSaillants(g) {
    const out = [], n = (g.players || []).length, prenom = i => esc(String(g.players[i].name || '').split(' ')[0]);
    if (!n) return out;
    const sansJeu = g.custom && g.custom.id === 'sansjeu';
    try {
      // Le résultat
      if (!sansJeu) {
        if (isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`<b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b> gagne ${esc(fmt$(mx))} (${esc(gameName(g))})`); }
        else { const t = L.teamPoints(g).tot; if (t[0] !== t[1]) { const k = t[0] > t[1] ? 0 : 1; out.push(`Les <b>${esc(L.TEAMS[k])}</b> gagnent par ${Math.abs(t[0] - t[1])} point${Math.abs(t[0] - t[1]) > 1 ? 's' : ''}`); } else if (t[0]) out.push('Égalité entre les deux équipes'); }
      }
      // Le meilleur score (au net, par rapport à la normale), parmi ceux qui ont joué le plus de trous
      const tt = g.players.map((p, i) => ({ i, ...L.totals(g, i) })), mxj = Math.max(...tt.map(x => x.played));
      if (mxj > 0) { const b = tt.filter(x => x.played === mxj).sort((a, c) => (a.net - a.par) - (c.net - c.par))[0], ecart = b.net - b.par;
        out.push(`Meilleur score : <b>${prenom(b.i)}</b>, ${b.gross} (${ecart === 0 ? 'la normale' : (ecart > 0 ? '+' : '−') + Math.abs(ecart)} au net)`); }
      // Aigles et oiselets (au brut)
      const [h0, h1] = L.holeRange(g), ois = Array(n).fill(0), aigles = [];
      for (let h = h0; h <= h1; h++) g.players.forEach((p, i) => { const s = L.getScore(g, h, i); if (s == null) return; const d = s - L.holeInfo(g, h, i).par; if (d <= -2) aigles.push(`${prenom(i)} au ${h}`); else if (d === -1) ois[i]++; });
      if (aigles.length) out.push(`${aigles.length > 1 ? 'Aigles' : 'Aigle'} : <b>${aigles.join(', ')}</b>`);
      const oi = ois.map((k, i) => [k, i]).filter(([k]) => k > 0).sort((a, c) => c[0] - a[0]);
      if (oi.length) out.push(`Oiselets : ${oi.slice(0, 3).map(([k, i]) => `<b>${prenom(i)}</b> ${k}`).join(', ')}`);
      // Le plus gros gain (jeu d'équipe ; pour les autres jeux, c'est déjà le résultat)
      if (!sansJeu && !isAlt(g)) { const t = gainsPartie(g), mx = Math.max(...t); if (mx > 0) out.push(`Plus gros gain : <b>${g.players.map((p, i) => i).filter(i => t[i] === mx).map(prenom).join(', ')}</b>, ${esc(fmt$(mx))}`); }
    } catch (e) { }
    return out.slice(0, 4);
  }
