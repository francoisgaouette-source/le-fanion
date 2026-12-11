  // =====================================================================
  // « Finis la partie » (Francois, 11 décembre 2026) : la première minute d'un nouveau joueur. On arrive au départ du 16,
  // presque à égalité ; on joue trois trous aux skins, l'argent bouge à chaque score, puis le résultat. Tout est un exemple :
  // rien n'est enregistré ni envoyé, aucun compte n'est nécessaire. Ouvert par beta.js (avant la connexion), par l'essai
  // (essai.js) et par le menu « Plus » (appareil.js).
  // =====================================================================
  const FP_JOUEURS = ['Toi', 'Marc', 'Luc', 'Julie'];
  const FP_DEPART = [0, 2, 0, -2];      // après 15 trous
  const FP_MISE = 2;                    // dollars par skin, payés par chaque autre joueur
  const FP_TROUS = [
    { n: 16, par: 5, autres: [5, 6, 5], mot: 'On est au 16, presque à égalité. Le plus bas score ramasse le skin. Tu fais combien ?' },
    { n: 17, par: 3, autres: [3, 4, 3] },
    { n: 18, par: 4, autres: [5, 5, 6] },
  ];
  // Les skins : le seul plus bas score gagne ; à égalité, l'enjeu passe au trou suivant. coups = mes scores joués.
  function fpCalcul(coups) {
    const argent = FP_DEPART.slice(), trous = []; let enjeu = 1;
    coups.forEach((c, k) => {
      const s = [c, ...FP_TROUS[k].autres], bas = Math.min(...s), qui = s.filter(x => x === bas).length === 1 ? s.indexOf(bas) : -1;
      trous.push({ scores: s, qui, enjeu });
      if (qui < 0) { enjeu++; return; }
      argent.forEach((_, i) => { argent[i] += i === qui ? 3 * enjeu * FP_MISE : -enjeu * FP_MISE; }); enjeu = 1;
    });
    return { argent, trous, enjeu };
  }
  const fpArgent = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' $';
  // options : fin(passe) appelé quand on quitte ; bouton : le texte du dernier bouton
  function finisPartie(options) {
    const o = options || {}, vieux = document.getElementById('finis'); if (vieux) vieux.remove();
    const d = document.createElement('div'); d.id = 'finis'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Finis la partie, un exemple');
    document.body.appendChild(d); const avant = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    const focus = document.activeElement; let coups = [], vus = FP_DEPART.slice(), occupe = false;
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fermer = passe => { d.remove(); document.removeEventListener('keydown', touche, true); document.documentElement.style.overflow = avant; try { focus && focus.focus(); } catch (e) { } if (o.fin) o.fin(!!passe); };
    const touche = e => { if (e.key === 'Escape') { e.preventDefault(); fermer(true); } };
    document.addEventListener('keydown', touche, true);
    const mot = (r, k) => {
      if (!k) return FP_TROUS[0].mot;
      const t = r.trous[k - 1], $$ = r.enjeu * 3 * FP_MISE;
      const avantMot = t.qui === 0 ? `À toi le skin : +${t.enjeu * 3 * FP_MISE} $ !` : t.qui > 0 ? `${FP_JOUEURS[t.qui]} ramasse le skin.` : 'Égalité : personne ne gagne, le skin passe au trou suivant.';
      return k >= 3 ? avantMot : `${avantMot} ${k === 2 ? `Le 18 vaut ${$$} $. ` : `Le 17 vaut ${$$} $. `}À toi.`;
    };
    const tableau = a => `<ul class="fp-tab">${FP_JOUEURS.map((n, i) => `<li class="${i ? '' : 'moi'}"><span>${n}</span><b data-fp-arg="${i}" class="${a[i] > 0 ? 'plus' : a[i] < 0 ? 'moins' : ''}">${fpArgent(a[i])}</b></li>`).join('')}</ul>`;
    const compter = (de, vers) => { if (calme) return; const t0 = performance.now(), pas = t => { const p = Math.min(1, (t - t0) / 700);
      de.forEach((x, i) => { const e = d.querySelector(`[data-fp-arg="${i}"]`); if (e) e.textContent = fpArgent(Math.round(x + (vers[i] - x) * p)); }); if (p < 1 && d.isConnected) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
    const verts = k => `<svg class="fp-vert${k ? ' joue' : ''}" viewBox="0 0 320 120" aria-hidden="true"><path d="M0 92Q80 58 170 74T320 62V120H0z" fill="#3f7a3c"/><ellipse cx="236" cy="88" rx="66" ry="17" fill="#6aa65f"/><ellipse cx="240" cy="87" rx="6" ry="2.4" fill="#0C2416"/><path d="M240 87V30" stroke="#FAF3E6" stroke-width="3"/><path class="fp-drap" d="M240 30l30 9-30 10z" fill="#D9662F"/><circle class="fp-balle" cx="40" cy="92" r="5" fill="#fff"/></svg>`;
    const dessiner = () => {
      const k = coups.length, r = fpCalcul(coups), t = FP_TROUS[k], fini = k >= 3, gagne = r.argent[0] > Math.max(...r.argent.slice(1));
      d.innerHTML = `<div class="fp-in"><div class="fp-haut"><span>Exemple · trois derniers trous</span>${fini ? '' : '<button type="button" class="fp-passer" data-fp-passer>Passer</button>'}</div>
        ${fini ? `<div class="fp-fin"><p class="fp-coupe" aria-hidden="true"><svg viewBox="0 0 24 24" width="54" height="54"><path d="M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1.5a3 3 0 0 0 3 3M17 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></p>
            <h1>${gagne ? 'Tu gagnes !' : 'Pas cette fois.'}</h1><p class="fp-gros" data-fp-arg-fin>${fpArgent(r.argent[0])}</p></div>`
          : `<h1>Trou ${t.n} <small>normale ${t.par}</small></h1>${verts(k)}`}
        <div class="fp-sam"><img src="samuel.webp" alt="Samuel" width="52" height="52"><p aria-live="polite">${fini ? (gagne ? 'Pas de calcul, pas de chicane : tout le monde voit qui doit quoi.' : 'Tu étais proche. On reprend le 18 ?') : esc(mot(r, k))}</p></div>
        ${tableau(r.argent)}
        ${fini ? `<button type="button" class="fp-btn" data-fp-fin>${esc(o.bouton || 'Continuer')}</button><button type="button" class="fp-lien" data-fp-encore>${gagne ? 'Rejouer' : 'Reprendre le 18'}</button>`
          : `<div class="fp-choix" role="group" aria-label="Ton score au trou ${t.n}">${[[-1, t.par === 3 ? 'Oiselet' : 'Oiselet'], [0, 'Normale'], [1, 'Boguey']].map(([x, nom]) => `<button type="button" data-fp-coup="${t.par + x}"><b>${t.par + x}</b><small>${nom}</small></button>`).join('')}</div>`}
      </div>`;
      compter(vus, r.argent); vus = r.argent.slice(); d.scrollTop = 0;
      const b = d.querySelector('[data-fp-fin], [data-fp-coup]'); if (b) b.focus({ preventScroll: true });
      if (fini && gagne && !calme) for (let i = 0; i < 36; i++) { const c = document.createElement('i'); c.className = 'fp-conf'; c.style.cssText = `left:${(i * 37) % 100}%;background:${['#D9662F', '#FAF3E6', '#7fb27a', '#e6c25a'][i % 4]};animation-delay:${(i % 9) * 0.09}s;animation-duration:${1.8 + (i % 5) * 0.25}s`; d.appendChild(c); }
    };
    d.addEventListener('click', e => {
      const c = e.target.closest('[data-fp-coup]');
      if (c && !occupe) {
        occupe = true; c.setAttribute('aria-pressed', 'true'); const v = d.querySelector('.fp-vert'); if (v) v.classList.add('roule');
        setTimeout(() => { occupe = false; coups.push(+c.dataset.fpCoup); dessiner(); }, calme ? 0 : 900); return;
      }
      if (e.target.closest('[data-fp-passer]')) { fermer(true); return; }
      if (e.target.closest('[data-fp-fin]')) { fermer(false); return; }
      if (e.target.closest('[data-fp-encore]')) { const r = fpCalcul(coups); const gagne = r.argent[0] > Math.max(...r.argent.slice(1)); coups = gagne ? [] : coups.slice(0, 2); vus = fpCalcul(coups).argent; dessiner(); }
    });
    dessiner();
  }
  window.FinisPartie = { ouvrir: finisPartie, calcul: fpCalcul };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-finis-partie]')) finisPartie({ bouton: Store.needLogin ? 'Créer une partie' : 'Continuer' }); });

  // Le groupe vu par un joueur (Francois, 11 décembre 2026) : qui est là, sans numéros ni réglages
  function vGang() {
    $('#barTitle').textContent = 'Groupe';
    const l = (S.players || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
    return mrTete(groupName() || 'Le groupe', `${l.length} joueur${l.length > 1 ? 's' : ''}`, '')
      + `<section class="card"><ul class="acc-noms">${l.map(p => `<li><span class="acc-av" aria-hidden="true">${esc(initiales(p.name))}</span><b>${esc(p.name)}</b>${p.id === meId() ? '<small>Toi</small>' : ''}</li>`).join('')}</ul></section>`;
  }
  // « Plus » : les écrans moins utilisés, hors de la barre du bas (Francois, 11 décembre 2026)
  function feuillePlus() {
    const plus = !voirVitrinePlus(), l = [
      plus && ['enjeux', 'Pari', () => go('listes')], plus && ['labo', 'Laboratoire', () => go('labo')], plus && ['academie', 'Apprendre', () => go('apprendre')],
      voirVitrineOrg() && ['joueurs', `Devenir ${NF('organisateur')}`, () => go('vitrineOrg')],
      ['parties', 'Revoir l’exemple', () => finisPartie({ bouton: 'Continuer' })], ['reglages', 'Réglages', () => go('compte')],
    ].filter(Boolean);
    openSheet(`<h3>Plus</h3><div class="plus-liste">${l.map((x, i) => `<button type="button" data-plus-choix="${i}">${icone(x[0])}<span>${esc(x[1])}</span></button>`).join('')}</div><div class="sheet-actions"><button class="btn ghost" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelectorAll('[data-plus-choix]').forEach(b => b.onclick = () => { closeSheet(); l[+b.dataset.plusChoix][2](); });
    });
  }
