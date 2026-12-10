  // =====================================================================
  // Laboratoire, onglet « Expériences » (demande de Francois, 10 décembre 2026) : comparer deux décisions et voir ce que ça change.
  // Première expérience : « Tu attaques le fanion ? ». Les calculs sont dans experiences-moteur.js.
  // EXPERIENCES : l'interrupteur de chaque expérience. « beta » = seulement sur beta.lefanion.ai ; « oui » = pour tous ; « non » = coupée.
  // Sans aucune expérience ouverte, l'onglet n'existe pas. Le vote part par la boîte à idées (notée « beta » dans la console).
  // =====================================================================
  const EXPERIENCES = { fanion: 'beta' };
  const expOuverte = k => EXPERIENCES[k] === 'oui' || (EXPERIENCES[k] === 'beta' && BETA);
  const expAUneOuverte = () => Object.keys(EXPERIENCES).some(expOuverte);
  const EXP_VERSION = '1', EXP_DEMO = 10;
  const EXP_GRAINE = 311;   // le premier tirage : celui dont les comptes collent le mieux à la moyenne de 60 000 balles (index 0 à 25)
  const expF = { choix: [], index: null, graine: EXP_GRAINE, vote: '', comEnvoye: false, occupe: false };
  const EXP_NOM = { fanion: 'Le fanion', centre: 'Le centre du vert' };
  const EXP_LEG = [['vert', 'Sur le vert'], ['fosse', 'Dans la fosse'], ['ailleurs', 'Ailleurs']];
  // L'index du joueur (« +1,2 » : meilleur que 0, on prend 0), ou null
  function expIndexJoueur() {
    const p = (S.players || []).find(x => x.id === meId()), v = p && p.index;
    if (v == null || v === '') return null;
    if (/^\s*[+-]/.test(String(v))) return 0;
    const n = parseIdx(v); return n == null ? null : Math.min(ExpMoteur.INDEX_MAX, n);
  }
  const expIndex = () => expF.index != null ? expF.index : expIndexJoueur() != null ? expIndexJoueur() : EXP_DEMO;
  const virg = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const expSimule = cible => ExpMoteur.simuler(ExpMoteur.FANION, { cible, index: expIndex(), graine: expF.graine });

  // Un signe par zone (rond plein, triangle, croix) : on comprend sans la couleur
  const EXP_L = 52, EXP_H = 46;   // la demi-largeur et la demi-hauteur du dessin, en verges : la même échelle partout
  const expSigne = (z, x, y, r) => z === 'vert' ? `<circle class="ex-b vert" cx="${x}" cy="${y}" r="${r}"/>`
    : z === 'fosse' ? `<path class="ex-b fosse" d="M${x} ${y - r * 1.25}L${x + r * 1.2} ${y + r}L${x - r * 1.2} ${y + r}Z"/>`
    : `<path class="ex-b ailleurs" d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}"/>`;
  function expCarte(cible, r) {
    const sc = ExpMoteur.FANION, c = cible && sc.cibles[cible], f = sc.cibles.fanion, v = sc.zones[0], b = sc.zones[1];
    const borne = (n, m) => Math.round(Math.max(-m, Math.min(m, n)) * 10) / 10;
    const pts = r ? r.points.map(p => expSigne(p.zone, borne(p.x, EXP_L - 2), borne(-p.y, EXP_H - 2), 1.25)).join('') : '';
    const titre = r ? `Vue d’en haut, en visant ${EXP_NOM[cible].toLowerCase()} : ${EXP_LEG.map(([k, n]) => `${n.toLowerCase()} ${r.comptes[k]}`).join(', ')}.` : 'Vue d’en haut : le vert, le fanion à droite, une fosse de sable juste devant lui.';
    return `<svg class="ex-carte" viewBox="${-EXP_L} ${-EXP_H} ${2 * EXP_L} ${2 * EXP_H}" role="img" aria-label="${esc(titre)}">
      <rect class="ex-herbe" x="${-EXP_L}" y="${-EXP_H}" width="${2 * EXP_L}" height="${2 * EXP_H}"/>
      <ellipse class="ex-vert" cx="${v.x}" cy="${-v.y}" rx="${v.rx}" ry="${v.ry}"/><ellipse class="ex-fosse" cx="${b.x}" cy="${-b.y}" rx="${b.rx}" ry="${b.ry}"/>
      ${c ? `<line class="ex-visee" x1="0" y1="${EXP_H}" x2="${c.x}" y2="${-c.y}"/>` : `<text class="ex-mot" x="-5" y="1.5">Vert</text><text class="ex-mot" x="${b.x}" y="${-b.y + 1.5}">Fosse</text><text class="ex-mot" x="0" y="${EXP_H - 2}">Tu es ici, à 145 verges ↑</text>`}
      ${pts}
      ${c ? `<circle class="ex-cible" cx="${c.x}" cy="${-c.y}" r="4"/>` : ''}
      <path class="ex-mat" d="M${f.x} ${-f.y}V${-f.y - 13}"/><path class="ex-drapeau" d="M${f.x} ${-f.y - 13}l7 2.6l-7 2.6z"/></svg>`;
  }
  const expComptes = r => `<ul class="ex-comptes">${EXP_LEG.map(([k, n]) => `<li><svg viewBox="-3 -3 6 6" aria-hidden="true">${expSigne(k, 0, 0, 2)}</svg><span>${n}</span><b>${r.comptes[k]}</b></li>`).join('')}</ul>`;
  function expResultats() {
    const l = expF.choix.map(expSimule), par = Object.fromEntries(l.map(r => [r.cible, r.comptes]));
    const phrase = l.length === 2 ? ExpMoteur.phraseFanion(par.fanion, par.centre) : ExpMoteur.phraseSeule(l[0]);
    return `<div class="ex-deux${l.length === 2 ? ' double' : ''}">${l.map(r => `<figure class="ex-res"><figcaption>${EXP_NOM[r.cible]}</figcaption>${expCarte(r.cible, r)}${expComptes(r)}</figure>`).join('')}</div>
      <p class="note ex-est"><b>Estimation</b> · 100 balles simulées par choix · index ${virg(expIndex())}, ${expF.index != null ? 'choisi ici' : expIndexJoueur() != null ? 'le tien' : 'profil de démonstration'}. Une balle partie trop loin est montrée au bord du dessin.</p>
      <div class="ex-sam"><img src="samuel.webp" alt="Samuel" width="52" height="52"><p role="status">${esc(phrase)}</p></div>`;
  }
  function expVote() {
    if (expF.comEnvoye) return '<section class="card ex-vote" tabindex="-1"><b>Merci ! Ton avis est envoyé.</b></section>';
    return `<section class="card ex-vote" tabindex="-1"><b id="exVoteQ">Cette expérience t’aide à choisir ?</b>
      <div class="row" role="group" aria-labelledby="exVoteQ">${[['oui', '👍 Oui'], ['non', '👎 Non']].map(([k, n]) => `<button type="button" class="btn ghost small" data-exp-vote="${k}" aria-pressed="${expF.vote === k}"${expF.vote || expF.occupe ? ' disabled' : ''}>${n}</button>`).join('')}</div>
      ${expF.vote ? `<p role="status">Merci, c’est noté.</p><label class="fld">Un commentaire ? (facultatif)<textarea id="exCom" rows="2" maxlength="500"></textarea></label><button type="button" class="btn small" data-exp="commenter"${expF.occupe ? ' disabled' : ''}>Envoyer</button>` : ''}</section>`;
  }
  function laboExperiences() {
    const c = expF.choix, autre = c[0] === 'fanion' ? 'centre' : 'fanion';
    return `<section class="card ex-fanion"><div class="ex-tete"><h2>Tu attaques le fanion ?</h2><span class="ex-etq">Expérimental · version ${EXP_VERSION}</span></div>
      <p>145 verges, le fanion à droite, derrière une fosse. Un seul bâton. Tu vises quoi ?</p>
      ${c.length ? `<div id="expRes" tabindex="-1">${expResultats()}</div>` : expCarte()}
      ${c.length === 2 ? '' : `<div class="ex-choix">${(c.length ? [autre] : ['fanion', 'centre']).map(k => `<button type="button" class="btn" data-exp-choix="${k}">${c.length ? 'Compare avec ' + EXP_NOM[k].toLowerCase() : EXP_NOM[k]}</button>`).join('')}</div>`}
      ${c.length ? `<div class="ex-reglages"><label for="expIdx">Ton index : <b id="expIdxV">${virg(expIndex())}</b></label>
        <input id="expIdx" type="range" min="0" max="36" step="1" value="${Math.round(expIndex())}">
        <div class="row"><button type="button" class="btn ghost small" data-exp="rejouer">100 nouvelles balles</button><button type="button" class="btn ghost small" data-exp="recommencer">Recommencer</button></div></div>` : ''}
      <details class="ex-source"><summary>D’où viennent ces chiffres ?</summary>
        <p>C’est une estimation, pas une mesure de tes coups. On part des chiffres de Shot Scope publiés par <a href="https://golflink.com/instruction/improve-150-200-yard-play" target="_blank" rel="noopener">GolfLink</a> : entre 150 et 175 verges, la balle finit en moyenne à 71 pieds du trou pour un index de 5, et à 106 pieds pour un index de 15.</p>
        <p>Ses limites : on ramène ces chiffres à 145 verges, on suppose que le nuage est rond et centré sur ta cible, et hors des index 5 à 15, on extrapole. Les deux choix utilisent les mêmes 100 élans. Le vent et la pente ne comptent pas.</p></details></section>
      ${c.length === 2 ? expVote() : ''}`;
  }
  async function expEnvoyer(type, texte, fait) {
    expF.occupe = true; render();
    try { await envoyerIdee({ type, texte: `Laboratoire · Tu attaques le fanion ? (version ${EXP_VERSION}) : ${texte}`, contact: false }); fait(); }
    catch (x) { toast('Envoi impossible : ' + x.message); }
    expF.occupe = false; render(); const b = $('.ex-vote'); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    if (S.view !== 'labo' || !e.target.closest) return;
    const ch = e.target.closest('[data-exp-choix]'), a = e.target.closest('[data-exp]'), v = e.target.closest('[data-exp-vote]');
    if (ch) { if (!expF.choix.includes(ch.dataset.expChoix)) expF.choix.push(ch.dataset.expChoix); render(); const r = $('#expRes'); if (r) r.focus({ preventScroll: true }); }
    else if (v) { const k = v.dataset.expVote; expEnvoyer(k === 'oui' ? 'aime' : 'probleme', `vote ${k === 'oui' ? '👍 utile' : '👎 pas utile'}, index ${virg(expIndex())}`, () => { expF.vote = k; }); }
    else if (a) {
      const k = a.dataset.exp;
      if (k === 'rejouer') { expF.graine++; render(); const b = $('[data-exp="rejouer"]'); if (b) b.focus({ preventScroll: true }); }
      else if (k === 'recommencer') { Object.assign(expF, { choix: [], index: null, graine: EXP_GRAINE }); render(); const b = $('[data-exp-choix]'); if (b) b.focus(); }
      else if (k === 'commenter') { const t = $('#exCom').value.trim(); if (!t) return toast('Écris ton commentaire d’abord.'); expEnvoyer(expF.vote === 'oui' ? 'aime' : 'probleme', t, () => { expF.comEnvoye = true; }); }
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'expIdx') return;
    expF.index = Number(e.target.value); $('#expIdxV').textContent = virg(expF.index); $('#expRes').innerHTML = expResultats();
  });
