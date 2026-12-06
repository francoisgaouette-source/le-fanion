  // =====================================================================
  // L'Échange selon l'appareil (gabarit commun, src/commun/gabarit.js) : les onglets, la liste des soirées (iPad paysage)
  // et les rotations (colonne de droite sur ordinateur). Les rotations viennent de rotation.js, jamais de l'IA.
  // =====================================================================
  // Rotations : la soirée en cours, sinon la liste des soirées
  function ouvrirRotations() {
    const s = (S.soirees || []).find(x => x.statut === 'en cours');
    if (s) { ouvrirSoiree(s.id); return; }
    go('soirees'); toast('Aucune soirée en cours. Lance une soirée pour voir ses rotations.');
  }
  const ONGLETS_RAQUETTE = [
    { texte: 'Séances', vue: 'home', icone: 'seances', vues: ['home', 'soirees', 'offre'] },
    { texte: 'Rotations', vue: 'soiree', icone: 'rotations', vues: ['soiree'], action: ouvrirRotations },
    { texte: 'Joueurs', vue: 'players', icone: 'joueurs', vues: ['players'] },
    { texte: 'Lieux', vue: 'lieux', icone: 'lieux', vues: ['lieux'] },
    // Réglages : toujours le dernier onglet (etabli-reglages, 6 décembre 2026)
    { texte: 'Réglages', vue: 'compte', icone: 'reglages', vues: ['compte'] },
  ];
  // Colonne de droite (ordinateur) : la rotation de la soirée ouverte
  function detailRaquette(view) {
    const s = S.soiree; if (view !== 'soiree' || !s || s.statut === 'offerte' || !(s.manches || []).length) return '';
    const vals = S.soireeVals || {}, cur = mancheCourante(s, vals), r = regleSoiree(s);
    return `<h2>Rotations</h2>
      <dl class="det-liste">
        <div><dt>${esc(motLieu(r, s.terrains)[0].toUpperCase() + motLieu(r, s.terrains).slice(1))}</dt><dd>${s.terrains}</dd></div>
        <div><dt>Ronde</dt><dd>${cur < 0 ? 'Terminées' : `${cur + 1} sur ${s.manches.length}`}</dd></div>
        <div><dt>Joueurs présents</dt><dd>${(s.joueurs || []).length}</dd></div>
      </dl>
      <h3>Toutes les rondes</h3>
      ${s.manches.map((m, i) => `<div class="det-ronde ${i === cur ? 'now' : ''}"><b>Ronde ${i + 1}</b>${m.matchs.map(x => `<small>${esc(motLieu(r, 1)[0].toUpperCase() + motLieu(r, 1).slice(1))} ${x.terrain} : ${esc(equipeTxt(x.a))} contre ${esc(equipeTxt(x.b))}</small>`).join('')}${m.repos.length ? `<small>Au repos : ${esc(m.repos.map(prenomJ).join(', '))}</small>` : ''}</div>`).join('')}`;
  }
  // Liste à gauche (iPad paysage) : les soirées à venir et en cours
  function listeRaquette(view) {
    if (!['soiree', 'soirees'].includes(view)) return '';
    if (!S.soirees) return '<h2>Séances</h2><p class="note">Chargement…</p>';
    const a = aujourdhui(), l = S.soirees.filter(s => s.statut !== 'terminée' && (s.date >= a || s.statut === 'en cours')).sort((x, y) => (x.date + x.heure).localeCompare(y.date + y.heure)).slice(0, 30);
    return `<h2>Séances</h2>${l.length ? `<div class="lg-items">${l.map(s => `<button type="button" class="lg-item ${S.soiree && S.soiree.id === s.id ? 'choisi' : ''}" data-soiree="${esc(s.id)}"><b>${esc(jourTxt(s.date))}, ${esc(heureTxt(s.heure))}</b><small>${esc(s.lieuNom || '')}${s.statut === 'en cours' ? ' · en cours' : ''}</small></button>`).join('')}</div>` : '<p class="note">Aucune soirée à venir.</p>'}`;
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    // « Passer à la ronde suivante » : la ronde change quand tous ses pointages sont entrés ; on ouvre le premier qui manque
    const b = e.target.closest('[data-ronde-suivante]'); if (!b || !S.soiree) return;
    const s = S.soiree, vals = S.soireeVals || {}, cur = mancheCourante(s, vals); if (cur < 0) return;
    const j = s.manches[cur].matchs.findIndex((x, k) => !vals[cleResultat(cur, k)]);
    if (j >= 0) scoreSheet(cur, j);
  });
