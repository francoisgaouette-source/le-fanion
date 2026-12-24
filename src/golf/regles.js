  // =====================================================================
  // Règles (demande de Francois, 1er décembre 2026) : les Règles de golf en vigueur au Canada, résumées dans nos mots,
  // avec les liens officiels. Samuel demande quelle règle pose problème, puis l'explique selon la structure de la fiche
  // visuelle (l'idée, le but, étape par étape, les pièges, « Et si… ? », une question pour vérifier) : voir worker.js.
  // On ne recopie pas le livre des règles (texte protégé) : un résumé et le numéro de la règle.
  // =====================================================================
  // Contenu retiré le 10 décembre 2026 (demande de Francois : on recommence). Copie : docs/contenu-retire-2026-12-10/
  // Une règle : { n, titre, texte, perso?, cle?, aApprouver?, anim? }
  const REGLES_CANADA = [];
  // Le texte officiel de chaque règle, chez le R&A (en français) ; E-5 est une règle locale type (Procédures du comité, section 8)
  const lienRegle = n => n === 'E-5' ? 'https://www.randa.org/fr-FR/rog/committee-procedures/sections/8' : 'https://www.randa.org/fr-FR/rog/the-rules-of-golf/rule-' + String(n).split('.')[0];
  // Les questions proposées : les premières réponses prêtes de Samuel (regles-pretes.js), toutes visibles d'un toucher
  const QUESTIONS_REGLES = ['eau-jaune', 'perdue', 'provisoire', 'injouable', 'sable'];
  const nomRegle = r => r.n === 'E-5' ? 'Règle locale E-5' : r.n ? 'Règle ' + r.n : r.sec;
  // Pas de « Demander à Samuel » sur les cartes d'animation (Francois, 11 décembre 2026) : la question se pose en haut de l'écran
  const carteRegle = (r, i) => `<section class="card regle"><span class="regle-n">${esc(nomRegle(r))}</span><h3>${esc(r.titre)}</h3>${r.perso ? `<div class="regle-avec-perso"><p>${esc(r.texte)}</p><span class="regle-perso">${[].concat(r.perso).map(n => `<img src="personnages/samuel-${n}.webp" alt="" width="400" height="600" loading="lazy">`).join('')}</span></div>` : `<p>${esc(r.texte)}</p>`}
        ${ANIMS_REGLES[i] ? `<button class="btn small regle-anim" type="button" data-regle-anim="${i}"><span aria-hidden="true">▶</span> Regarder</button>` : ''}
        <div class="regle-liens">${r.n ? `<a class="linkbtn" href="${lienRegle(r.n)}" target="_blank" rel="noopener">Lire</a>` : ''}</div></section>`;
  const listeRegles = garde => REGLES_CANADA.map((r, i) => leconVue(r) && garde(r) ? carteRegle(r, i) : '').join('');
  // « Le code du golf » (Francois, 16 décembre 2026) : les Règles et l'Étiquette dans une seule page, en deux onglets
  const codeOnglets = v => `<div class="seg code-golf" role="tablist" aria-label="Le code du golf">${[['regles', 'Règle', 'Ce qui est permis'], ['etiquette', 'Étiquette', 'Ce qui se fait']]
    .map(([k, t, st]) => `<button type="button" role="tab" data-apprendre="${k}" aria-pressed="${v === k}" aria-selected="${v === k}"><b>${t}</b><small>${st}</small></button>`).join('')}</div>`;
  function vRegles() {
    $('#barTitle').textContent = 'Le code du golf';
    chargerApprobations();
    return codeOnglets('regles') + rchatHtml()
      + `<div class="regles-liste">${listeRegles(r => r.vue !== 'histoire')}</div>
`;
  }
  // Le clavardage des règles, dans la page (Francois, 17 décembre 2026 : « ça devrait être un chat en temps réel ») :
  // on écrit sa question en mots libres et Samuel répond tout de suite, avec un modèle plus fort (/api/caddie, sujet « regles »,
  // worker.js). Chaque question est notée dans la console (« [Règle] ») : les plus fréquentes deviendront des animations.
  const rchat = { msgs: [], occupe: false, erreur: '', brouillon: '', toutes: false, uid: null };
  // La conversation appartient au compte ouvert : un autre compte sur l'appareil repart d'une page blanche
  const rchatDuCompte = () => { if (rchat.uid !== (Store.uid || null)) Object.assign(rchat, { msgs: [], occupe: false, erreur: '', brouillon: '', uid: Store.uid || null }); };
  const rchatTexte = t => esc(String(t).replace(/\[\[[^\]]*\]\]/g, '').trim()).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  function rchatHtml() {
    rchatDuCompte();
    const fil = rchat.msgs.length ? rchat.msgs.map((m, i) => `<div class="rchat-msg ${m.role === 'user' ? 'moi' : 'sam'}">${rchatTexte(m.content)}${m.prete && i === rchat.msgs.length - 1 && !rchat.occupe ? `<button class="linkbtn rchat-autre" type="button" data-rchat="samuel">Pas ta situation ? Demande à ${esc(MARQUE.personnage)}</button>` : ''}</div>`).join('')
      : `<div class="rchat-msg sam">Une question sur une règle ? Écris-la-moi comme tu la dirais sur le terrain : je te réponds tout de suite, avec le numéro de la règle.</div>`;
    return `<section class="card rchat"><div class="rchat-tete"><img src="samuel.webp" alt="" width="44" height="44"><div><b>Demande à ${esc(MARQUE.personnage)}</b><small>Selon les Règles de golf (R&amp;A, Golf Canada)</small></div></div>
      <div class="rchat-fil" id="rchatFil" aria-live="polite">${fil}${rchat.occupe ? `<div class="rchat-msg sam rchat-attente">${esc(MARQUE.personnage)} cherche la règle…</div>` : ''}</div>
      ${rchat.msgs.length ? '' : `<div class="chips regles-chips">${(rchat.toutes ? REPONSES_PRETES : REPONSES_PRETES.filter(x => QUESTIONS_REGLES.includes(x.id))).map(x => `<button class="chip alt" type="button" data-regleq="${esc(x.q)}">${esc(x.q)}</button>`).join('')}${rchat.toutes ? '' : `<button class="chip" type="button" data-rchat="toutes">Voir (${REPONSES_PRETES.length - QUESTIONS_REGLES.length})</button>`}</div>`}
      <form class="rchat-form" id="reglesQ"><label class="sr-only" for="reglesQIn">Ta question sur une règle</label>
        <textarea id="reglesQIn" rows="2" maxlength="600" placeholder="Ex. : ma balle est dans une flaque sur l’allée, je peux la déplacer ?" enterkeyhint="send">${esc(rchat.brouillon)}</textarea>
        <button class="btn" type="submit" ${rchat.occupe ? 'disabled' : ''}>Envoyer</button></form>
      ${rchat.erreur ? `<p class="warn">${esc(rchat.erreur)}</p>` : ''}
      ${rchat.msgs.length && !rchat.occupe ? '<button class="linkbtn" type="button" data-rchat="nouveau">Recommencer</button>' : ''}</section>`;
  }
  async function envoyerRegle(q, forcer) {
    rchatDuCompte(); q = String(q || '').trim(); if (!q || rchat.occupe) return;
    // Une première question : la réponse prête, ou celle que Samuel a déjà donnée sur cet appareil, tout de suite, sans réseau
    if (!rchat.msgs.length && !forcer) {
      // La réponse que Samuel a déjà cherchée pour cette question passe avant la réponse prête (on l'avait peut-être écartée)
      const m = memoireRegle(q), p = !m && reponsePrete(q);
      if (p || m) { rchat.msgs.push({ role: 'user', content: q }, { role: 'assistant', content: m ? m.r : p.r, prete: true }); Object.assign(rchat, { erreur: '', brouillon: '' }); render(); rchatBas(); return; }
    }
    if (Store.mode !== 'cloud' || Store.needLogin) { rchat.erreur = `Crée ton compte (c’est gratuit) pour poser tes questions à ${MARQUE.personnage}.`; render(); return; }
    rchat.msgs.push({ role: 'user', content: q }); Object.assign(rchat, { occupe: true, erreur: '', brouillon: '' }); render(); rchatBas();
    const uid = Store.uid;
    try {
      const tok = await Store.token();
      const r = await fetch(MARQUE.api + '/api/caddie', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ messages: rchat.msgs.slice(-12), sujet: 'regles' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `${MARQUE.personnage} n’a pas pu répondre.`);
      // Le compte a changé pendant que Samuel cherchait : la réponse n'est ni montrée ni gardée pour l'autre compte
      if (Store.uid !== uid || rchat.uid !== uid) { if (rchat.uid === uid) rchat.occupe = false; return; }
      rchat.msgs.push({ role: 'assistant', content: d.text || '' });
      // Samuel garde sa réponse à une première question : la même question ne lui fait plus chercher la règle
      if (rchat.msgs.length === 2 && d.text && !/\?\s*$/.test(d.text)) retenirRegle(q, d.text, uid);
    } catch (e) { if (Store.uid !== uid || rchat.uid !== uid) return; rchat.msgs.pop(); rchat.brouillon = q; rchat.erreur = (e instanceof TypeError || !e.message) ? 'Pas de réseau pour l’instant. Réessaie dans un moment.' : e.message; }   // sans réseau, fetch lance un TypeError (« Failed to fetch », « Load failed ») : le texte brut du navigateur n'est pas montré (Banc d'essai, 24 décembre 2026)
    rchat.occupe = false; if (S.view === 'regles') { render(); rchatBas(); }
  }
  const rchatBas = () => setTimeout(() => { const f = $('#rchatFil'); if (f) f.scrollTop = f.scrollHeight; }, 30);
  document.addEventListener('click', e => { if (!e.target.closest) return;
    const b = e.target.closest('[data-regleq]'); if (b) { e.preventDefault(); envoyerRegle(b.dataset.regleq); return; }
    if (e.target.closest('[data-rchat="nouveau"]')) { Object.assign(rchat, { msgs: [], erreur: '', brouillon: '' }); render(); }
    if (e.target.closest('[data-rchat="toutes"]')) { rchat.toutes = true; render(); }
    // La réponse prête ne colle pas : la même question part à Samuel, qui cherche pour de vrai
    if (e.target.closest('[data-rchat="samuel"]')) { const q = (rchat.msgs[0] || {}).content; Object.assign(rchat, { msgs: [] }); envoyerRegle(q, true); } });
  document.addEventListener('submit', e => { if (e.target && e.target.id === 'reglesQ') { e.preventDefault(); const i = $('#reglesQIn'); envoyerRegle(i.value); } });
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'reglesQIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyerRegle(e.target.value); } });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'reglesQIn') rchat.brouillon = e.target.value; });

  // ---------- Animations pas à pas (dans l'esprit de la fiche visuelle : le schéma se construit étape par étape) ----------
  // Chaque animation : un décor (fond) et une couche par étape ; l'étape en cours est pleine, les précédentes restent pâles.
  // Les couleurs viennent des classes an-* (styles.css). Clé : la position de la règle dans REGLES_CANADA.
  // Plus d'animations pour les règles (demande de Francois, 4 décembre 2026 : seules les animations faites avec ChatGPT
  // restent, et elles passent par son approbation dans la console de L'Établi). Le bouton n'apparaît que si une règle en a une.
  const ANIMS_REGLES = {};
  // Décors communs des animations : le trou vu d'en haut, le vert de près, une vue de côté
  // Décors illustrés (style choisi par Francois le 8 décembre 2026, en attendant les dessins d'un illustrateur) :
  // vrai gazon (bandes de tonte, frange, herbe longue), lumière, balle avec ombre, drapeau qui flotte. Mêmes coordonnées
  // qu'avant (vue 400 × 230, trou du vert à 290,96) : les animations existantes restent bien placées.
  const AN_DEFS = `<defs>
    <pattern id="an-rough" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="14" height="14" fill="#6f9a52"/><rect width="7" height="14" fill="#77a35a"/></pattern>
    <radialGradient id="an-vert-g" cx="42%" cy="35%" r="75%"><stop offset="0" stop-color="#a6d07a"/><stop offset=".6" stop-color="#8fc066"/><stop offset="1" stop-color="#78aa52"/></radialGradient>
    <linearGradient id="an-pente-g" x1="0" y1="0" x2="1" y2=".45"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0c2416" stop-opacity=".18"/></linearGradient>
    <radialGradient id="an-balle-g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f1f1ea"/><stop offset="1" stop-color="#c3c6b9"/></radialGradient>
    <radialGradient id="an-trou-g" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="#050b07"/><stop offset="1" stop-color="#1b2a20"/></radialGradient>
    <linearGradient id="an-ciel-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0f0"/><stop offset="1" stop-color="#eef6f0"/></linearGradient>
    <radialGradient id="an-arbre-g" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#5f9a48"/><stop offset="1" stop-color="#2f5f2c"/></radialGradient>
    <clipPath id="an-clip-vert"><ellipse cx="200" cy="120" rx="178" ry="94"/></clipPath>
    <filter id="an-flou" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter></defs>`;
  // Le drapeau qui flotte, planté au trou (x, y), mât de hauteur h
  const AN_DRAPEAU = (x, y, h, w = 20) => `<line x1="${x}" y1="${y}" x2="${x + h * .42}" y2="${y + h * .14}" stroke="#0c2416" stroke-opacity=".22" stroke-width="3" stroke-linecap="round" filter="url(#an-flou)"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - h}" stroke="#f4f1e6" stroke-width="2.4" stroke-linecap="round"/><path class="an-drapeau" d="M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z"><animate attributeName="d" dur="1.8s" repeatCount="indefinite" values="M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z;M${x + 1} ${y - h} c${w * .35} 4 ${w * .65} -4 ${w} 2 v${w * .5} c-${w * .35} -5 -${w * .65} 5 -${w} -2z;M${x + 1} ${y - h} c${w * .35} -3 ${w * .6} 4 ${w} 0 v${w * .5} c-${w * .4} 4 -${w * .65} -3 -${w} 0z"/></path>`;
  const AN_COUPE = (x, y, rx = 7) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx / 2}" fill="url(#an-trou-g)"/><path d="M${x - rx + .5} ${y} a${rx - .5} ${rx / 2 - .5} 0 0 0 ${2 * rx - 1} 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`;
  const AN_HERBE = `${AN_DEFS}<rect x="0" y="0" width="400" height="230" rx="16" fill="url(#an-rough)"/>`;
  const AN_TROU = (extra = '') => `${AN_HERBE}<path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" fill="none" stroke="#86b85f" stroke-width="48" stroke-linecap="round"/><path d="M20 200 C 110 175, 170 150, 250 128 S 350 70, 384 60" fill="none" stroke="#9ccb72" stroke-width="44" stroke-linecap="round" stroke-dasharray="22 22"/>${extra}<ellipse cx="366" cy="48" rx="20" ry="15" fill="#5f8f45"/><ellipse cx="366" cy="46" rx="17" ry="13" fill="url(#an-vert-g)"/>${AN_COUPE(366, 46, 4)}${AN_DRAPEAU(366, 46, 30, 14)}<rect x="26" y="198" width="22" height="10" rx="3" class="an-depart"/><text class="an-lab petit" x="37" y="224" text-anchor="middle">Départ</text>`;
  const AN_VERT = (extra = '') => `${AN_HERBE}<ellipse cx="203" cy="127" rx="190" ry="102" fill="#0c2416" opacity=".18" filter="url(#an-flou)"/><ellipse cx="200" cy="120" rx="188" ry="102" fill="#5f8f45"/><ellipse cx="200" cy="120" rx="178" ry="94" fill="url(#an-vert-g)"/><g clip-path="url(#an-clip-vert)" opacity=".5"><g transform="skewX(-28)">${[0, 1, 2, 3, 4, 5, 6].map(k => `<rect x="${40 + k * 64}" y="0" width="32" height="230" fill="#b4da8a"/>`).join('')}</g></g><ellipse cx="200" cy="120" rx="178" ry="94" fill="url(#an-pente-g)"/>${extra}${AN_COUPE(290, 96)}${AN_DRAPEAU(290, 96, 58)}`;
  const AN_COTE = (extra = '') => `${AN_DEFS}<rect x="0" y="0" width="400" height="230" rx="16" fill="url(#an-ciel-g)"/><rect x="0" y="150" width="400" height="80" fill="url(#an-rough)"/><rect x="0" y="150" width="400" height="6" fill="#5f8f45"/>${extra}`;
  const AN_ARBRES = [[215, 178, 16], [240, 190, 18], [262, 172, 15]].map(([x, y, r]) => `<ellipse cx="${x + 4}" cy="${y + r * .8}" rx="${r}" ry="${r * .35}" fill="#0c2416" opacity=".25" filter="url(#an-flou)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#an-arbre-g)"/>`).join('') + '<text class="an-lab petit" x="240" y="222" text-anchor="middle">Bois</text>';
  // Le fer droit qui s'élance puis frappe (x, y : la balle) ; force : la longueur de l'élan
  const AN_PUTTER = (x, y, force = 1, debut = 0) => `<g transform="translate(${x - 11} ${y + 1})"><g><animateTransform attributeName="transform" type="rotate" begin="${debut}s" dur="0.9s" fill="freeze" calcMode="spline" keyTimes="0;0.7;1" keySplines="0.4 0 0.2 1;0.6 0 1 1" values="0 0 -92;${-22 * force} 0 -92;6 0 -92"/><line x1="0" y1="0" x2="0" y2="-72" stroke="#3b3f3c" stroke-width="2.2" stroke-linecap="round"/><rect x="-4" y="-94" width="8" height="24" rx="3.5" fill="#16211b"/><rect x="-10" y="-2" width="20" height="6" rx="2" fill="#5d6661"/><rect x="-10" y="-2" width="20" height="2" rx="1" fill="#8a948e"/></g></g>`;
  // Flèches qui glissent vers le bas de la pente (où l'eau s'écoulerait)
  const AN_EAU = (pts, dx = 22, dy = 10) => pts.map(([x, y], i) => `<path d="M-5 -5 L0 0 L-5 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(24)"><animateMotion dur="1.8s" begin="${(i * .17).toFixed(2)}s" repeatCount="indefinite" path="M${x} ${y} l${dx} ${dy}"/><animate attributeName="opacity" dur="1.8s" begin="${(i * .17).toFixed(2)}s" repeatCount="indefinite" values="0;1;0"/></path>`).join('');
  // Une zone cible qui pulse
  const AN_ZONE = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="an-zone"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#D9662F" stroke-width="1.5"><animate attributeName="rx" dur="1.8s" repeatCount="indefinite" values="${rx};${rx * 1.35}"/><animate attributeName="ry" dur="1.8s" repeatCount="indefinite" values="${ry};${ry * 1.35}"/><animate attributeName="opacity" dur="1.8s" repeatCount="indefinite" values="1;0"/></ellipse>`;
  const AN_PIQUETS = '<line x1="250" y1="230" x2="400" y2="160" class="an-ligne-blanche"/>' + [0, 1, 2, 3, 4].map(k => `<rect x="${262 + k * 30}" y="${213 - k * 14}" width="6" height="14" rx="2" class="an-piquet"/>`).join('') + '<text class="an-lab petit" x="352" y="222" text-anchor="middle">Hors limites</text>';

  // L'animation joue toute seule, comme une vidéo (demande de Francois) : chaque étape reste à l'écran le temps de lire
  // son texte, puis la suivante arrive. Un seul bouton : Pause / Lecture, et « Revoir » à la fin.
  const animRegle = i => { if (ANIMS_REGLES[i]) animer(ANIMS_REGLES[i]); };
  // Le lecteur : une animation { titre, vue, fond, etapes } jouée toute seule (règles, jeux, formats de compétition)
  // apres : du HTML montré sous l'animation (ex. l'explication d'un jeu, demande de Francois, 3 décembre 2026)
  // Samuel est DANS l'image et fait l'action (décision de Francois, 10 décembre 2026) : chaque étape le place dans son dessin
  // (AS_GESTE, apprendre.js). Plus de vignette à côté du texte. Les poses : personnages/samuel-<pose>.webp.
  // Les règles montrent aussi Samuel en image fixe (r.perso dans REGLES_CANADA).
  function animer(a, apres) {
    if (!a) return;
    let k = 0, lecture = true, minuterie = null;
    // Les poses de Samuel se chargent tout de suite, pour qu'il ne clignote pas en changeant de geste
    new Set(a.etapes.flatMap(e => e.svg.match(/personnages\/[\w-]+\.webp/g) || [])).forEach(u => { new Image().src = u; });
    const duree = j => Math.max(3500, 1800 + a.etapes[j].texte.length * 45);   // le temps de lire l'étape
    const arreter = () => { clearTimeout(minuterie); minuterie = null; };
    const programmer = sh => {
      arreter(); if (!lecture || k >= a.etapes.length - 1) return;
      minuterie = setTimeout(() => { if (!document.body.contains(sh) || $('#sheetWrap').hidden) return arreter(); k++; draw(sh); }, duree(k));
    };
    const draw = sh => {
      const fin = k >= a.etapes.length - 1;
      if (fin) lecture = false;
      sh.innerHTML = `<h3>${esc(a.titre)}</h3>
        <figure class="an-cadre${a.seul ? ' an-seul' : ''}"><svg viewBox="${a.vue}" role="img" aria-label="${esc(a.titre)} : étape ${k + 1} sur ${a.etapes.length}">${a.fond}${(a.seul ? [a.etapes[k]] : a.etapes.slice(0, k + 1)).map((e, j, l) => `<g class="an-couche${j === l.length - 1 ? ' an-active' : ''}">${e.svg}</g>`).join('')}</svg>
          <div class="an-progres" aria-hidden="true">${a.etapes.map((e, j) => `<span class="${j < k ? 'fait' : j === k ? (lecture ? 'en-cours' : 'fait') : ''}" style="--d:${duree(j)}ms"></span>`).join('')}</div></figure>
        <p class="an-texte" aria-live="polite"><b>${k + 1}.</b> ${esc(a.etapes[k].texte)}</p>
        <div class="row an-boutons">${fin ? '<button class="btn small" type="button" data-an="revoir">↺ Revoir</button>' : `<button class="btn small" type="button" data-an="pause">${lecture ? '❚❚ Pause' : '▶ Lecture'}</button>`}<button class="btn ghost small" type="button" data-close>Fermer</button></div>${apres || ''}`;
      const bt = sh.querySelector('[data-an]');
      bt.onclick = () => { if (bt.dataset.an === 'revoir') { k = 0; lecture = true; } else lecture = !lecture; draw(sh); };
      sh.querySelector('[data-close]').onclick = () => { arreter(); closeSheet(); };
      programmer(sh);
    };
    openSheet('', sh => draw(sh));
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-regle-anim]'); if (b) { e.preventDefault(); animRegle(+b.dataset.regleAnim); } });

  // =====================================================================
  // Animations des jeux et des formats de compétition (demande de Francois, 1er décembre 2026) : comme pour les règles,
  // une petite vidéo qui se construit toute seule, étape par étape. Exemples de calcul faits à la main, fidèles aux
  // règles du jeu (les vrais calculs restent dans logic.js).
  // =====================================================================
  const AJ_FOND = '<rect x="0" y="0" width="400" height="230" rx="16" class="an-herbe"/>';
  // Un joueur : nom et score net (eq : 0 rouges, 1 bleus, 2 neutre)
  const AJ = (x, y, nom, val, eq = 2) => `<g><rect x="${x - 38}" y="${y - 24}" width="76" height="48" rx="10" class="aj-j aj-e${eq}"/><text class="an-lab petit" x="${x}" y="${y - 7}" text-anchor="middle">${nom}</text><text class="aj-val" x="${x}" y="${y + 16}" text-anchor="middle">${val}</text></g>`;
  const AT = (x, y, t, cls = '') => `<text class="an-lab ${cls}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const ABOX = (x, y, w, h, t, cls = 'aj-boite') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" class="${cls}"/><text class="an-lab" x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${t}</text>`;
  const ACERC = (x, y, r = 30) => `<circle cx="${x}" cy="${y}" r="${r}" class="an-repere"/>`;
  const AEQ = `${AT(100, 30, 'Rouges', 'aj-rouges')}${AT(300, 30, 'Bleus', 'aj-bleus')}`;
  const ANIMS_JEUX = {
    pelland: { titre: 'La game à Pelland', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AEQ + AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1),
      etapes: [
        { texte: 'Quatre joueurs, deux équipes de deux : les Rouges et les Bleus. Sur chaque trou, on regarde le score net de chacun (avec ses coups de handicap).', svg: AT(200, 150, 'Le score net de chacun') },
        { texte: 'Le plus bas net du trou rapporte 2 points à son équipe. Ici, c’est toi avec 3 : +2 pour les Bleus.', svg: ACERC(260, 80) + AT(300, 140, '+2 Bleus', 'gros') },
        { texte: 'Le plus haut net du trou donne 2 points à l’équipe adverse. Simon a 6 : +2 pour les Rouges.', svg: ACERC(340, 80) + AT(100, 140, '+2 Rouges', 'gros') },
        { texte: 'Égalité entre deux équipes : pas de points. Si les deux joueurs d’une même équipe sont à égalité, les 2 points ne comptent qu’une fois.', svg: ABOX(90, 140, 220, 40, 'Égalité : on compte une fois') },
        { texte: 'Le skin : 1 point à l’équipe du joueur qui l’obtient. Mais s’il ne fait pas la normale au brut, le point va à l’autre équipe.', svg: ABOX(120, 126, 160, 36, 'Skin : +1') + AT(200, 190, 'Sans la normale au brut : à l’autre équipe') },
        { texte: 'Chaque oiselet au brut donne 1 point de plus à l’équipe du joueur.', svg: ABOX(120, 140, 160, 40, 'Oiselet : +1') },
        { texte: 'La cabane : oiselet brut + skin + plus haut net chez l’adversaire sur le même trou. Le trou vaut alors 12 points !', svg: ABOX(100, 140, 200, 40, 'Cabane = 12 points') },
        { texte: 'Le press : l’équipe en retard peut doubler les points du trou (skin et oiselets compris). L’autre équipe peut répondre par un reroll : ×4.', svg: ABOX(40, 140, 140, 40, 'Press ×2') + ABOX(220, 140, 140, 40, 'Reroll ×4') },
        { texte: 'L’argent, par joueur : la game (montant de départ) va à l’équipe qui mène à la fin, chaque revirement ajoute un montant, les normales 3 ont leur pot (reporté s’il n’est pas gagné), et chaque point d’écart vaut le montant par point.', svg: ABOX(40, 140, 320, 40, 'Game + revirements + normales 3 + points') },
      ] },
    neuf: { titre: 'Le 9 points', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Trois joueurs, chacun pour soi. Sur chaque trou, 9 points se partagent.', svg: AJ(80, 70, 'Marc', 4) + AJ(200, 70, 'Julie', 5) + AJ(320, 70, 'Toi', 6) },
        { texte: 'Meilleur net : 5 points. Deuxième : 3. Troisième : 1.', svg: AT(80, 130, '5 pts', 'gros') + AT(200, 130, '3 pts', 'gros') + AT(320, 130, '1 pt', 'gros') },
        { texte: 'Égalité : on partage. Deux premiers à égalité : 4 et 4, le troisième 1.', svg: AT(200, 172, 'Égalité en tête : 4 – 4 – 1') },
        { texte: 'À la fin, chacun gagne ou paie la différence de points avec chaque autre joueur, fois le montant par point.', svg: ABOX(90, 186, 220, 36, 'Écart de points × montant') },
      ] },
    bestball: { titre: 'Best Ball', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux équipes de deux. Chacun joue sa balle.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Seul le meilleur net de chaque équipe compte : 4 pour les Rouges, 3 pour les Bleus.', svg: ACERC(60, 80) + ACERC(260, 80) },
        { texte: 'Le plus bas gagne le trou : les Bleus. Égalité : trou partagé.', svg: AT(300, 150, 'Trou aux Bleus', 'gros') },
        { texte: 'À la fin : l’écart de trous gagnés, fois le montant par trou, pour chaque joueur.', svg: ABOX(110, 178, 180, 38, 'Écart de trous × montant') },
      ] },
    match: { titre: 'Match play', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Un contre un, au net. On compte les trous gagnés, pas les coups.', svg: AJ(120, 70, 'Toi', 4, 1) + AJ(280, 70, 'Marc', 5, 0) },
        { texte: 'Le plus bas score gagne le trou : tu prends « 1 d’avance ».', svg: ACERC(120, 70) + AT(200, 140, '1 d’avance', 'gros') },
        { texte: 'Égalité : le trou est partagé, l’avance ne bouge pas.', svg: AT(200, 172, 'Trou partagé') },
        { texte: 'Dès que ton avance dépasse le nombre de trous qui restent, c’est gagné : « 3 et 2 ».', svg: ABOX(120, 186, 160, 36, '3 et 2 : gagné') },
      ] },
    vegas: { titre: 'Vegas', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux équipes de deux, au net.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Les deux scores forment un nombre, le plus bas d’abord : Rouges 45, Bleus 36.', svg: ABOX(60, 120, 80, 40, '45', 'aj-boite aj-e0') + ABOX(260, 120, 80, 40, '36', 'aj-boite aj-e1') },
        { texte: 'L’écart (45 − 36 = 9 points) va aux Bleus.', svg: AT(200, 196, '9 points aux Bleus', 'gros') },
        { texte: 'Un oiselet (au brut) renverse le nombre de l’autre équipe : 45 devient 54. Les points montent vite : on joue souvent à quelques sous le point.', svg: AT(100, 178, '45 → 54') },
      ] },
    nassau: { titre: 'Nassau', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Quatre joueurs, deux équipes de deux. On joue en Best Ball : sur chaque trou, seul le meilleur net de chaque équipe compte.', svg: AJ(60, 80, 'Marc', 4, 0) + AJ(140, 80, 'Julie', 5, 0) + AJ(260, 80, 'Toi', 3, 1) + AJ(340, 80, 'Simon', 6, 1) },
        { texte: 'Le meilleur des deux gagne le trou : ici, les Bleus (3 contre 4). Égalité : trou partagé.', svg: ACERC(60, 80) + ACERC(260, 80) + AT(200, 128, 'Trou aux Bleus', 'gros') },
        { texte: 'Sur 18 trous, il y a trois paris en même temps : l’aller (trous 1 à 9), le retour (10 à 18) et le total des 18 trous.', svg: ABOX(20, 160, 110, 44, 'Aller 1-9') + ABOX(145, 160, 110, 44, 'Retour 10-18') + ABOX(270, 160, 110, 44, 'Total 18') },
        { texte: 'Pour chaque pari, l’équipe qui a gagné le plus de trous gagne le pari. Exemple : les Bleus gagnent l’aller 4 trous à 3.', svg: AT(75, 150, 'Bleus 4 – 3') },
        { texte: 'Égalité dans un pari : personne ne le gagne. Exemple : le retour finit 3 à 3.', svg: AT(200, 150, 'Égal 3 – 3') },
        { texte: 'Le total compte les 18 trous : ici, les Bleus mènent 7 à 6, ils gagnent aussi le total.', svg: AT(325, 150, 'Bleus 7 – 6') },
        { texte: 'L’argent, par joueur : chaque pari gagné vaut la mise, chaque pari perdu coûte la mise. Ici, les Bleus gagnent 2 mises, les Rouges en perdent 2. Au maximum : 3 mises.', svg: AT(200, 222, 'Bleus +2 mises · Rouges −2 mises', 'gros') },
        { texte: 'Sur 9 trous seulement, il n’y a qu’un seul pari.', svg: '' },
      ] },
    wolf: { titre: 'Wolf (le loup)', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 60, 'Toi', 'Loup') + AJ(160, 60, 'Julie', '2') + AJ(250, 60, 'Simon', '3') + AJ(340, 60, 'Marc', '4'),
      etapes: [
        { texte: 'Quatre joueurs, dans l’ordre de la carte. Le loup change à chaque trou : joueur 1 au trou 1, joueur 2 au trou 2, et ainsi de suite.', svg: AT(200, 150, 'Trou 1 : joueur 1 · trou 2 : joueur 2…') },
        { texte: 'Le loup regarde les coups de départ des autres et décide : il prend un partenaire, ou il joue seul.', svg: AT(200, 150, 'Un partenaire… ou seul ?', 'gros') },
        { texte: 'Avec un partenaire : deux contre deux, et seul le meilleur net de chaque côté compte. Toi et Julie, 4 ; Simon et Marc, 5.', svg: ABOX(30, 130, 150, 40, 'Toi + Julie : 4') + ABOX(220, 130, 150, 40, 'Simon + Marc : 5') },
        { texte: 'Le côté gagnant fait +1 point par joueur, le côté perdant −1. Égalité : personne ne marque.', svg: ABOX(30, 130, 150, 40, 'Toi + Julie : 4') + ABOX(220, 130, 150, 40, 'Simon + Marc : 5') + AT(105, 205, '+1 chacun', 'gros') + AT(295, 205, '−1 chacun', 'gros') },
        { texte: 'Seul contre les trois : ton net contre le meilleur net des trois. Gagné, tu prends 2 points à chacun (+6) ; perdu, tu donnes 2 points à chacun (−6).', svg: ABOX(100, 140, 200, 40, 'Seul : ±2 par adversaire') },
        { texte: 'Seul « à l’aveugle », annoncé avant les coups de départ : c’est 3 points par adversaire (±9).', svg: ABOX(100, 140, 200, 40, 'À l’aveugle : ±3 chacun') },
        { texte: 'À la fin, on additionne les points de chacun, fois le montant par point.', svg: AT(200, 160, 'Points × montant', 'gros') },
      ] },
    sixes: { titre: 'Sixes', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Quatre joueurs, numérotés dans l’ordre de la carte : 1, 2, 3 et 4. Les équipes changent trois fois pendant la partie.', svg: AJ(60, 50, '1 · Toi', '') + AJ(160, 50, '2 · Julie', '') + AJ(250, 50, '3 · Simon', '') + AJ(340, 50, '4 · Marc', '') },
        { texte: 'Trous 1 à 6 : 1 et 2 contre 3 et 4.', svg: ABOX(20, 100, 110, 40, '1+2 / 3+4') },
        { texte: 'Sur chaque trou, Best Ball : le meilleur net de chaque équipe compte, et le meilleur gagne 1 point. Égalité : personne.', svg: AT(75, 166, '4 contre 5 : +1') },
        { texte: 'Trous 7 à 12 : 1 et 3 contre 2 et 4. Trous 13 à 18 : 1 et 4 contre 2 et 3. (Sur 9 trous : 3 trous par tranche.)', svg: ABOX(145, 100, 110, 40, '1+3 / 2+4') + ABOX(270, 100, 110, 40, '1+4 / 2+3') },
        { texte: 'Chaque tranche de 6 trous est un pari : l’équipe qui a le plus de points gagne la mise, chaque joueur ; l’autre la perd. Égalité : rien.', svg: AT(200, 186, 'Tranche gagnée : + la mise', 'gros') },
        { texte: 'À la fin, on additionne les trois tranches. Par exemple, deux tranches gagnées et une perdue : + 1 mise.', svg: ABOX(110, 196, 180, 30, '+1 +1 −1 = +1 mise') },
      ] },
    skins: { titre: 'Skins', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Chacun pour soi. Chaque trou met un skin en jeu.', svg: AJ(70, 70, 'Marc', 4) + AJ(160, 70, 'Julie', 4) + AJ(250, 70, 'Toi', 5) + AJ(340, 70, 'Simon', 6) },
        { texte: 'Le seul meilleur net gagne le skin. Ici, Marc et Julie sont à égalité à 4 : personne ne le gagne.', svg: ACERC(70, 70) + ACERC(160, 70) },
        { texte: 'Le skin est reporté : le trou suivant en vaut deux.', svg: ABOX(130, 120, 140, 40, 'Prochain trou : 2 skins') },
        { texte: 'Le gagnant d’un skin reçoit le montant de chaque autre joueur.', svg: AT(200, 196, 'Chacun paie le gagnant', 'gros') },
      ] },
  };
  // Snake et Junk : joués en plus du jeu principal
  Object.assign(ANIMS_JEUX, {
    snake: { titre: 'Snake', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 60, 'Marc', '') + AJ(160, 60, 'Julie', '') + AJ(250, 60, 'Toi', '') + AJ(340, 60, 'Simon', ''),
      etapes: [
        { texte: 'Le Snake se joue en plus du jeu choisi. Sur chaque vert, on compte les roulés de chacun.', svg: AT(200, 150, 'On compte les roulés') },
        { texte: 'Trou 3 : Julie fait 3 roulés. Elle prend le serpent.', svg: ACERC(160, 60) + ABOX(110, 130, 180, 40, 'Julie : 3 roulés 🐍') },
        { texte: 'Elle le garde jusqu’à ce qu’un autre fasse 3 roulés. Trou 8 : Simon en fait 3, le serpent passe à Simon.', svg: ACERC(340, 60) + ABOX(110, 130, 180, 40, 'Simon : 3 roulés 🐍') },
        { texte: 'Si deux joueurs font 3 roulés sur le même trou, celui qui en a fait le plus prend le serpent.', svg: ABOX(60, 130, 280, 40, '4 roulés bat 3 roulés') },
        { texte: 'À la fin de la partie, celui qui a le serpent paie le montant à chaque autre joueur. Simon l’a : à 2 $, il paie 6 $.', svg: AT(200, 150, 'Simon paie 2 $ à chacun', 'gros') + AT(200, 190, 'Simon −6 $ · les autres +2 $') },
      ] },
    junk: { titre: 'Junk (les extras)', vue: '0 0 400 230', seul: true, fond: AJ_FOND,
      etapes: [
        { texte: 'Le Junk se joue en plus du jeu choisi : chaque exploit rapporte le montant, payé par chaque autre joueur.', svg: AT(200, 110, 'Un exploit = le montant de chacun', 'gros') },
        { texte: 'Oiselet (ou mieux) au brut : l’app le compte toute seule.', svg: ABOX(120, 90, 160, 44, 'Oiselet') },
        { texte: 'Sandy : la normale après être passé par une fosse de sable. Chippy : la balle entre d’à côté du vert.', svg: ABOX(40, 90, 150, 44, 'Sandy') + ABOX(210, 90, 150, 44, 'Chippy') },
        { texte: 'Greenie : sur une normale 3, le plus près du drapeau sur le vert, et la normale. Poley : un roulé réussi plus long que le drapeau.', svg: ABOX(40, 90, 150, 44, 'Greenie') + ABOX(210, 90, 150, 44, 'Poley') },
        { texte: 'Barkie : la balle touche un arbre, et on fait quand même la normale.', svg: ABOX(120, 90, 160, 44, 'Barkie') },
        { texte: 'Exemple à 1 $, à quatre : tu as 3 exploits, les autres 1 chacun. Tu reçois 3 × 3 $ = 9 $, et tu paies 3 $ : +6 $.', svg: AJ(60, 170, 'Toi', 3) + AJ(160, 170, 'Julie', 1) + AJ(250, 170, 'Simon', 1) + AJ(340, 170, 'Marc', 1) + AT(200, 90, 'Toi : +6 $', 'gros') },
      ] },
    bbb: { titre: 'Bingo Bango Bongo', vue: '0 0 400 230', seul: true, fond: AJ_FOND + AJ(60, 50, 'Marc', '') + AJ(160, 50, 'Julie', '') + AJ(250, 50, 'Toi', '') + AJ(340, 50, 'Simon', ''),
      etapes: [
        { texte: 'Chacun pour soi, en plus du jeu choisi. Sur chaque trou, il y a trois points à gagner, au brut. Le plus loin du trou joue toujours en premier.', svg: AT(200, 140, '3 points par trou', 'gros') },
        { texte: 'Bingo : le premier dont la balle arrive sur le vert. Ici, Julie.', svg: ACERC(160, 50) + ABOX(110, 120, 180, 40, 'Bingo : Julie') },
        { texte: 'Bango : quand toutes les balles sont sur le vert, la plus près du drapeau. Ici, toi.', svg: ACERC(250, 50) + ABOX(110, 120, 180, 40, 'Bango : Toi') },
        { texte: 'Bongo : le premier à entrer sa balle. Ici, Simon.', svg: ACERC(340, 50) + ABOX(110, 120, 180, 40, 'Bongo : Simon') },
        { texte: 'Dans l’app, sur le trou en cours, tu donnes chaque point au bon joueur. L’app fait le compte.', svg: ABOX(60, 120, 280, 40, 'Julie 1 · Toi 1 · Simon 1') },
        { texte: 'À la fin, chaque point d’écart entre deux joueurs vaut le montant. À 1 $ : toi 20 points, Marc 14. Marc te doit 6 $.', svg: AT(200, 130, 'Toi 20 − Marc 14 = 6 $', 'gros') + AT(200, 180, 'Marc te paie 6 $') },
      ] },
  });
  const ANIMS_COMPS = {
    match: { titre: 'Membre-membre en match play', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Des équipes de deux, réparties en classes selon le handicap d’équipe.', svg: ABOX(20, 30, 170, 40, 'Classe A') + ABOX(210, 30, 170, 40, 'Classe B') },
        { texte: 'Dans sa classe, chaque équipe affronte toutes les autres, en meilleure balle nette sur 18 trous.', svg: AT(105, 100, 'Éq. 1 contre 2, 3, 4…') },
        { texte: 'Match gagné : 1 point ; nul : ½ ; perdu : 0.', svg: AT(200, 140, '1 · ½ · 0', 'gros') },
        { texte: 'Le classement de chaque classe se met à jour en direct ; égalité : on départage aux trous gagnés.', svg: ABOX(110, 172, 180, 40, 'Classement en direct') },
      ] },
    stableford: { titre: 'Membre-membre Stableford', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'À chaque trou, le meilleur score net de l’équipe compte.', svg: AJ(120, 60, 'Toi', 4, 1) + AJ(280, 60, 'Julie', 5, 1) + ACERC(120, 60) },
        { texte: 'Il rapporte des points : normale nette 2, oiselet 3, aigle 4, boguey 1, double boguey ou plus 0.', svg: ABOX(10, 110, 70, 36, 'Aigle 4') + ABOX(88, 110, 70, 36, 'Oiselet 3') + ABOX(166, 110, 70, 36, 'Norm. 2') + ABOX(244, 110, 70, 36, 'Bog. 1') + ABOX(322, 110, 70, 36, '2+ : 0') },
        { texte: 'Un mauvais trou ne coûte que 0 point : idéal pour les handicaps élevés.', svg: AT(200, 176, 'Mauvais trou = 0, pas de dégât') },
        { texte: 'Le plus de points gagne la classe.', svg: AT(200, 210, 'Le plus de points gagne', 'gros') },
      ] },
    coups: { titre: 'Membre-membre en coups', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'À chaque trou, le meilleur score net de l’équipe compte.', svg: AJ(120, 60, 'Toi', 4, 1) + AJ(280, 60, 'Julie', 5, 1) + ACERC(120, 60) },
        { texte: 'On additionne les trous.', svg: ABOX(110, 110, 180, 40, '4 + 3 + 5 + …') },
        { texte: 'Le total se lit par rapport à la normale : −5, Par, +2.', svg: AT(200, 182, '−5 · Par · +2', 'gros') },
        { texte: 'Le plus bas total net gagne la classe.', svg: AT(200, 214, 'Le plus bas gagne') },
      ] },
    invite: { titre: 'Membre-invité', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Chaque équipe : un membre et son invité.', svg: AJ(140, 60, 'Membre', '') + AJ(260, 60, 'Invité', '') },
        { texte: 'Comme le membre-membre, en classes selon le handicap d’équipe.', svg: ABOX(110, 104, 180, 36, 'Classes') },
        { texte: 'Au choix : match play, Stableford ou en coups.', svg: AT(200, 172, 'Match · Stableford · Coups', 'gros') },
        { texte: 'Le classement de chaque classe désigne le gagnant.', svg: AT(200, 210, 'Classement en direct') },
      ] },
    texas: { titre: 'Texas scramble', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'L’équipe (souvent 4) frappe ; chacun joue son coup de départ.', svg: [50, 130, 210, 290].map((x, k) => `<circle cx="${x + 30}" cy="${70 + (k % 2) * 30}" r="6" class="an-balle"/>`).join('') },
        { texte: 'On choisit la meilleure balle…', svg: ACERC(160, 70, 16) },
        { texte: '… et tout le monde rejoue de là, jusqu’au trou. Un seul score par équipe.', svg: `<path d="M160 76 C 220 150, 300 160, 350 130" class="an-vol"/>` + AT(260, 200, 'Un score par équipe') },
        { texte: 'Chaque joueur doit fournir un nombre minimum de coups de départ ; le plus bas total net gagne.', svg: ABOX(30, 180, 150, 36, 'Départs minimums') },
      ] },
    scramble: { titre: 'Scramble à 4', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Les quatre joueurs frappent.', svg: [50, 130, 210, 290].map((x, k) => `<circle cx="${x + 30}" cy="${70 + (k % 2) * 30}" r="6" class="an-balle"/>`).join('') },
        { texte: 'L’équipe choisit la meilleure balle, et tout le monde rejoue de là.', svg: ACERC(160, 70, 16) + `<path d="M160 76 C 220 150, 300 160, 350 130" class="an-vol"/>` },
        { texte: 'Aucun minimum de coups de départ par joueur.', svg: AT(200, 180, 'Pas de minimum') },
        { texte: 'Un seul score par équipe ; le plus bas total net gagne.', svg: AT(200, 212, 'Le plus bas gagne', 'gros') },
      ] },
    ryder: { titre: 'Coupe Ryder entre amis', vue: '0 0 400 230', fond: AJ_FOND + AEQ,
      etapes: [
        { texte: 'Deux camps : les Rouges contre les Bleus.', svg: ABOX(40, 50, 120, 44, 'Rouges', 'aj-boite aj-e0') + ABOX(240, 50, 120, 44, 'Bleus', 'aj-boite aj-e1') },
        { texte: 'Plusieurs sessions de matchs : quatre balles, coups alternés, puis simples.', svg: AT(200, 130, '4 balles · Coups alternés · Simples') },
        { texte: 'Chaque match se joue en match play : gagné, 1 point pour son camp ; nul, ½.', svg: AT(200, 166, '1 point par match', 'gros') },
        { texte: 'Le premier camp à dépasser la moitié des points gagne la coupe.', svg: ABOX(100, 182, 200, 38, 'Plus de la moitié = la coupe') },
      ] },
    tableau: { titre: 'Tableau à élimination', vue: '0 0 400 230', fond: AJ_FOND,
      etapes: [
        { texte: 'Des matchs un contre un, en match play. Les têtes de série sont placées selon l’index.', svg: ABOX(10, 30, 90, 30, 'No 1') + ABOX(10, 70, 90, 30, 'No 8') + ABOX(10, 130, 90, 30, 'No 4') + ABOX(10, 170, 90, 30, 'No 5') },
        { texte: 'Le gagnant de chaque match passe au tour suivant.', svg: `<path d="M100 45 H130 V85 H100 M130 65 H160" class="an-trait-epais"/><path d="M100 145 H130 V185 H100 M130 165 H160" class="an-trait-epais"/>` + ABOX(160, 50, 90, 30, 'No 1') + ABOX(160, 150, 90, 30, 'No 5') },
        { texte: 'Le perdant est éliminé (un tableau de consolation est possible).', svg: AT(205, 120, 'Perdant : éliminé') },
        { texte: 'Le dernier debout est champion.', svg: `<path d="M250 65 H280 V165 H250 M280 115 H300" class="an-trait-epais"/>` + ABOX(300, 98, 90, 34, 'Champion') },
      ] },
  };
  // Une animation déjà publiée (jeu ou tournoi), suivie par la console sous la clé jeu-<f> ou comp-<f> :
  //  - retirée dans la console : les joueurs ne la voient plus ; sans nouvelles de la console, elle reste visible ;
  //  - nouvelle version demandée par Francois : ANIMS_NOUVELLES['jeu-pelland'] = [{ cle: 'jeu-pelland-v2', anim: {…} }].
  //    Elle reste cachée (?apercu=jeu-pelland-v2) et remplace l'ancienne seulement quand il l'accepte.
  const ANIMS_NOUVELLES = {};
  const animPubliee = (cle, base) => {
    const st = (typeof APPROB !== 'undefined' && APPROB.statuts) || {};
    const n = (ANIMS_NOUVELLES[cle] || []).filter(x => st[x.cle] === 'approuvee').pop();
    return n ? n.anim : base && (!st[cle] || st[cle] === 'approuvee') ? base : null;
  };
  // L'animation écrite par Samuel avec la fiche du jeu (banque des jeux, 19 décembre 2026) : chaque scène a son texte et un
  // dessin simple (les joueurs et leur score, une ou deux boîtes, un mot en gros), au style des animations ci-dessus.
  // Publiée dans la console avec la fiche (le geste « Publier » de Francois tient lieu d'approbation), elle remplace l'ancienne.
  function animDeFiche(fi) {
    const sc = fi && fi.anim && Array.isArray(fi.anim.scenes) ? fi.anim.scenes.filter(x => x && x.texte) : [];
    if (sc.length < 2) return null;
    const XJ = [60, 160, 250, 340];
    const dessin = x => {
      const eq = !!x.equipes, jo = (Array.isArray(x.joueurs) ? x.joueurs : []).slice(0, 4), bo = (Array.isArray(x.boites) ? x.boites : []).filter(Boolean).slice(0, 2);
      const jy = eq ? 85 : 60, by = jo.length ? jy + 42 : 70, gy = bo.length ? by + 72 : jo.length ? jy + 75 : 130;
      return (eq ? AEQ : '')
        + jo.map((j, i) => AJ(jo.length === 4 ? XJ[i] : 200 - (jo.length - 1) * 50 + i * 100, jy, esc(String(j.nom || '').slice(0, 10)), esc(String(j.note == null ? '' : j.note).slice(0, 8)), eq ? (i < 2 ? 0 : 1) : 2)).join('')
        + (bo.length === 1 ? ABOX(90, by, 220, 38, esc(String(bo[0]).slice(0, 26))) : bo.map((t, i) => ABOX(i ? 215 : 25, by, 160, 38, esc(String(t).slice(0, 20)))).join(''))
        + (x.gros ? AT(200, Math.min(gy, 215), esc(String(x.gros).slice(0, 28)), 'gros') : '');
    };
    return { titre: fi.nom || (fi.anim.titre || 'Le jeu'), vue: '0 0 400 230', fond: AJ_FOND, etapes: sc.slice(0, 9).map(x => ({ texte: esc(String(x.texte).slice(0, 260)), svg: dessin(x) })) };
  }
  const animFicheJeu = f => typeof FICHES_JEUX !== 'undefined' && animDeFiche((FICHES_JEUX || []).find(x => x.f === f && x.anim));
  const animJeuDe = f => animFicheJeu(f) || animPubliee('jeu-' + f, ANIMS_JEUX[f]);
  const animCompDe = f => animPubliee('comp-' + f, ANIMS_COMPS[f]);
  const animJeu = f => { const a = animJeuDe(f); if (a) animer(a); };
  const animComp = f => { const a = animCompDe(f); if (a) animer(a); };
  // Pour l'aperçu de la console : la version demandée, publiée ou pas
  const animParCle = cle => { const m = /^(jeu|comp)-(.+)$/.exec(cle); const n = Object.values(ANIMS_NOUVELLES).flat().find(x => x.cle === cle);
    return n ? n.anim : m ? (m[1] === 'jeu' ? ANIMS_JEUX : ANIMS_COMPS)[m[2]] : null; };
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const j = e.target.closest('[data-jeu-anim]'); if (j) { e.preventDefault(); e.stopPropagation(); animJeu(j.dataset.jeuAnim); return; }
    const c = e.target.closest('[data-comp-anim]'); if (c) { e.preventDefault(); e.stopPropagation(); animComp(c.dataset.compAnim); }
  }, true);
