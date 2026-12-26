  // ---------------- Quatuors ----------------
  function vQuatuors() {
    $('#barTitle').textContent = 'Ronde';
    const q = S.quatuors || [], nq = S.newQuat || (S.newQuat = { name: '', players: ['', '', '', ''] });
    const opts = i => { const taken = nq.players.filter((x, j) => j !== i && x).map(L.norm);
      return `<option value="">— Joueur ${i + 1} —</option>` + S.players.filter(p => !taken.includes(L.norm(p.name))).map(p => `<option value="${esc(p.name)}" ${p.name === nq.players[i] ? 'selected' : ''}>${esc(p.name)}</option>`).join(''); };
    void opts;
    return `${rondeHtml()}
      ${q.length ? '<h3 class="ronde-anciens">Quatuor enregistré</h3>' : ''}<div class="list">${q.length ? q.map(x => `<div class="item quat">
          <div><b>${esc(x.name || x.players.join(', '))}</b>${x.name ? `<span>${esc(x.players.join(', '))}</span>` : ''}</div>
          <span class="row" style="flex-wrap:nowrap;flex:none">${S.confirmDelQ === x.id
            ? `<button class="btn small" data-qdel="${esc(x.id)}" type="button" style="background:var(--red)">Retirer</button><button class="btn ghost small" data-qcancel type="button">Annuler</button>`
            : canOrganize() ? `<button class="btn small" data-qplay="${esc(x.id)}" type="button">Jouer</button><button class="btn ghost small" data-qrem="${esc(x.id)}" type="button">Rappel</button><button class="btn ghost small" data-qask="${esc(x.id)}" type="button">Retirer</button>` : ''}</span></div>`).join('')
        : ''}</div>`;
  }

  // Tailles des groupes : le plus de 4 possible, des groupes de 3 au besoin (5 → 4 + 1 en attente)
  // « 1 quatuor de 4 et 1 de 3 · 1 en attente »
  function groupsText(n) {
    const z = groupSizes(n), q4 = z.filter(x => x === 4).length, q3 = z.filter(x => x === 3).length, wait = n - z.reduce((a, b) => a + b, 0);
    if (!z.length) return n ? `${n} disponible${n > 1 ? 's' : ''} : pas assez pour un quatuor` : '';
    const parts = []; if (q4) parts.push(`${q4} quatuor${q4 > 1 ? 's' : ''} de 4`); if (q3) parts.push(`${q3} quatuor${q3 > 1 ? 's' : ''} de 3`);
    return parts.join(' et ') + (wait ? ` · ${wait} en attente` : '');
  }
  function groupSizes(n) {
    for (let a = Math.floor(n / 4); a >= 0; a--) { const r = n - 4 * a; if (r % 3 === 0) return Array(a).fill(4).concat(Array(r / 3).fill(3)); }
    return n >= 4 ? [4] : n === 3 ? [3] : [];
  }
  // Varier les groupes : coût = nombre de fois (récentes surtout) où deux joueurs ont déjà été ensemble
  function pairHistory(games, quats) {
    const m = {}, add = (names, w) => { const k = names.map(L.norm); for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const key = [k[i], k[j]].sort().join('|'); m[key] = (m[key] || 0) + w; } };
    (games || []).slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 30).forEach((g, i) => add(g.players.map(p => p.name), 1 / (1 + i * 0.15)));
    (quats || []).forEach(q => add(q.players, 0.5));
    return (a, b) => m[[L.norm(a), L.norm(b)].sort().join('|')] || 0;
  }
  // Depuis le 1er janvier : combien de fois chaque paire de joueurs a joué dans la même partie (toutes comptent pareil)
  function pairAnnee(games) {
    const debut = new Date(new Date().getFullYear(), 0, 1).getTime(), m = {};
    (games || []).filter(g => (g.createdAt || 0) >= debut).forEach(g => { const k = (g.players || []).map(p => L.norm(p.name || '')).filter(Boolean);
      for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const key = [k[i], k[j]].sort().join('|'); m[key] = (m[key] || 0) + 1; } });
    return (a, b) => m[[L.norm(a), L.norm(b)].sort().join('|')] || 0;
  }
  // Répartir des joueurs sur k départs (4 au plus par départ, groupes équilibrés) ; ceux en trop sont en attente.
  // pc = null : au hasard ; sinon on cherche les groupes qui réunissent le moins de paires déjà vues (carrés : on évite les répétitions)
  // paires (facultatif) : les joueurs à garder ensemble ; sans ce paramètre, celles de la sortie dont on forme les départs.
  // Sans paire, le tirage est exactement celui d'avant (groupesDepartsSimple).
  function groupesDeparts(names, k, pc, paires) {
    const duContexte = paires === undefined, pv = pairesValides(duContexte ? pairesContexte() : paires, names);
    if (!pv.length) return groupesDepartsSimple(names, k, pc);
    k = Math.max(1, Math.min(k, Math.floor(names.length / 2) || 1));
    const placed = Math.min(names.length, 4 * k), base = Math.floor(placed / k), plus = placed % k;
    const sizes = Array.from({ length: k }, (_, i) => base + (i < plus ? 1 : 0)).filter(z => z > 0);
    const pris = names.slice(0, placed), attente = names.slice(placed), blocs = blocsEnsemble(pris, pv);
    const cout = pc ? gs => gs.reduce((t, g) => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const x = pc(g[i], g[j]); t += x * x + x; } return t; }, 0) : null;
    const r = formerAvecBlocs(blocs, sizes, cout, 80), avis = avisPaires(pv, r.groups, attente);
    if (duContexte && avis.length && typeof toast === 'function') toast(avis.join(' '));
    return pc ? { groups: r.groups, waiting: attente, deja: r.cout, avis } : { groups: r.groups, waiting: attente, avis };
  }
  function groupesDepartsSimple(names, k, pc) {
    k = Math.max(1, Math.min(k, Math.floor(names.length / 2) || 1));   // jamais un joueur seul
    const placed = Math.min(names.length, 4 * k), base = Math.floor(placed / k), plus = placed % k;
    const sizes = Array.from({ length: k }, (_, i) => base + (i < plus ? 1 : 0)).filter(z => z > 0);
    const melange = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const couper = pool => { const gs = []; let at = 0; sizes.forEach(z => { gs.push(pool.slice(at, at + z)); at += z; }); return gs; };
    const pris = names.slice(0, placed), attente = names.slice(placed);
    if (!pc) return { groups: couper(melange(pris)), waiting: attente };
    const cout = gs => gs.reduce((t, g) => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const x = pc(g[i], g[j]); t += x * x + x; } return t; }, 0);
    let best = null, bestC = Infinity;
    for (let r = 0; r < 80; r++) {
      const gs = couper(melange(pris)); let c = cout(gs), mieux = true;
      while (mieux) { mieux = false;
        for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) for (let i = 0; i < gs[a].length; i++) for (let j = 0; j < gs[b].length; j++) {
          [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]]; const c2 = cout(gs);
          if (c2 < c - 1e-9) { c = c2; mieux = true; } else [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]];
        } }
      if (c < bestC) { bestC = c; best = gs.map(g => g.slice()); }
    }
    return { groups: best, waiting: attente, deja: bestC };
  }
  // paires (facultatif) : les joueurs à garder ensemble ; sans paire, exactement comme avant
  function autoGroups(names, pc, hasard, paires) {
    if (hasard) pc = () => 0;
    const pv = pairesValides(paires || [], names);
    if (pv.length) {
      const sizes = groupSizes(names.length), placed = sizes.reduce((a, b) => a + b, 0), pris = names.slice(0, placed), attente = names.slice(placed);
      const cout = gs => gs.reduce((t, g) => { let c = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) c += pc(g[i], g[j]); return t + c; }, 0);
      const r = sizes.length ? formerAvecBlocs(blocsEnsemble(pris, pv), sizes, cout, 60) : { groups: [] };
      return { groups: r.groups, waiting: attente, avis: avisPaires(pv, r.groups, attente) };
    }
    const sizes = groupSizes(names.length), placed = sizes.reduce((a, b) => a + b, 0);
    const cost = gs => gs.reduce((t, g) => { let c = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) c += pc(g[i], g[j]); return t + c; }, 0);
    let best = null, bestC = Infinity;
    for (let r = 0; r < 60; r++) {
      const sh = names.slice().sort(() => Math.random() - 0.5);
      // les premiers à avoir répondu sont placés ; les autres en attente
      const pool = names.slice(0, placed).sort(() => Math.random() - 0.5);
      let gs = [], k = 0; sizes.forEach(z => { gs.push(pool.slice(k, k + z)); k += z; });
      let c = cost(gs), improved = true;
      while (improved) { improved = false;
        for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) for (let i = 0; i < gs[a].length; i++) for (let j = 0; j < gs[b].length; j++) {
          [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]]; const c2 = cost(gs);
          if (c2 < c - 1e-9) { c = c2; improved = true; } else [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]];
        } }
      if (c < bestC) { bestC = c; best = gs.map(g => g.slice()); }
      void sh;
    }
    return { groups: best || [], waiting: names.slice(placed) };
  }
  // Former les groupes d'une date : en variant les partenaires (selon l'historique de tous) ou au hasard.
  // onPlay(g) : depuis Nouvelle partie, « Jouer ce groupe » remplit la partie avec ces joueurs.
  async function autoQuatuorsSheet(o, dt, onPlay) {
    const reps = offreReps(o).filter(r => (r.dates || []).includes(dt)).sort((a, b) => (a.at || 0) - (b.at || 0));
    const names = reps.map(r => r.name);
    let games = []; try { games = await Store.listGames(); } catch (e) { }
    const pc = pairHistory(games, S.quatuors);
    const paires = pairesDe(o, dt);
    let mode = 'varier', res = autoGroups(names, pc, false, paires);
    const label = `${o.course.replace(/^Club de golf /i, '')} – ${fmtDate(dt, o)}`;
    const draw = () => openSheet(`<h3>Répartition</h3><p class="note">${esc(label)} · ${names.length} disponibles : <b>${esc(groupsText(names.length))}</b>.</p>
      <div class="seg"><button type="button" data-gmode="varier" aria-pressed="${mode === 'varier'}"><b>Varier</b><small>Selon les parties passées de tous</small></button><button type="button" data-gmode="hasard" aria-pressed="${mode === 'hasard'}"><b>Au hasard</b><small>Tirage aléatoire</small></button></div>
      <p class="note">${mode === 'varier' ? 'Les groupes évitent de remettre ensemble ceux qui ont souvent joué ensemble, pour que chacun joue avec tout le monde.' : 'Les joueurs sont répartis au hasard.'}</p>
      <div class="auto-groups">${res.groups.map((g, i) => `<div class="auto-g"><b>Groupe ${i + 1}${g.length === 3 ? ' (3 joueurs)' : ''}</b><span>${g.map(esc).join(', ')}</span>${onPlay ? `<button class="btn small" data-gplay="${i}" type="button" style="margin-top:8px">Jouer</button>` : ''}</div>`).join('')}
      ${res.waiting.length ? `<div class="auto-g wait"><b>En attente</b><span>${res.waiting.map(esc).join(', ')}</span></div>` : ''}</div>
      ${(res.avis || []).length ? `<p class="note">${res.avis.map(esc).join(' ')}</p>` : ''}
      <div class="row"><button class="btn${onPlay ? ' ghost small' : ''}" data-autosave type="button">Enregistrer</button><button class="btn ghost small" data-autoredo type="button">Refaire</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelectorAll('[data-gmode]').forEach(b => b.onclick = () => { mode = b.dataset.gmode; res = autoGroups(names, pc, mode === 'hasard', paires); draw(); });
        sh.querySelector('[data-autoredo]').onclick = () => { res = autoGroups(names, pc, mode === 'hasard', paires); draw(); };
        sh.querySelectorAll('[data-gplay]').forEach(b => b.onclick = () => { closeSheet(); onPlay(res.groups[+b.dataset.gplay]); });
        sh.querySelector('[data-autosave]').onclick = async () => {
          const add = res.groups.map((g, i) => ({ id: 'q' + Date.now().toString(36) + i, name: `${label}${res.groups.length > 1 ? ' – groupe ' + (i + 1) : ''}`, players: g.slice(), date: dt }));
          const list = (S.quatuors || []).concat(add);
          try { await Store.saveQuatuors(list); S.quatuors = list; closeSheet(); toast(`${add.length} quatuor${add.length > 1 ? 's' : ''} enregistré${add.length > 1 ? 's' : ''}.`); render(); }
          catch (e) { toast('Enregistrement impossible : ' + e.message); }
        };
      });
    draw();
  }
  function draftFromQuatuor(x) {
    const d = newDraft(), me = L.norm(ls.get('pelland.me', '') || '');

    x.players.forEach((n, i) => { if (d.players[i]) { d.players[i].name = n; d.players[i].custom = false; } });
    const r = x.players.findIndex(n => L.norm(n) === me); if (r >= 0) d.responsable = r;
    return d;
  }

  // ---------------- Garder deux joueurs ensemble (idée n° 11, retenue par Francois le 14 décembre 2026) ----------------
  // L'organisateur lie deux joueurs d'une sortie (« Garder ensemble », page Ronde, carte « Quatuor et départ »).
  // Gardé dans les données JSON de l'invitation : o.ensemble = { [date]: [[nomA, nomB], …] }. Une paire ne vaut que pour cette date.
  // Les tirages (au hasard, varier, intelligent) mettent toujours les deux dans le même départ ; le placement à la main l'emporte.
  const pairesDe = (o, dt) => (((o && o.ensemble) || {})[dt] || []).filter(p => Array.isArray(p) && p.length === 2);
  // Les paires qui comptent pour ces joueurs : les deux sont là et différents, sans doublon (un joueur désisté : paire ignorée)
  function pairesValides(paires, noms) {
    const ici = new Map((noms || []).map(n => [L.norm(n || ''), n])), vues = new Set(), r = [];
    (paires || []).forEach(p => {
      if (!Array.isArray(p) || p.length !== 2) return;
      const a = L.norm(p[0] || ''), b = L.norm(p[1] || '');
      if (!a || !b || a === b || !ici.has(a) || !ici.has(b)) return;
      const cle = [a, b].sort().join('|'); if (vues.has(cle)) return; vues.add(cle); r.push([ici.get(a), ici.get(b)]);
    });
    return r;
  }
  // Les blocs : les joueurs reliés par des paires (A avec B et B avec C : A, B et C ensemble). Un joueur sans paire est un bloc de 1.
  function blocsEnsemble(noms, paires) {
    const chef = new Map(noms.map(n => [n, n])), racine = n => { while (chef.get(n) !== n) n = chef.get(n); return n; };
    paires.forEach(([a, b]) => { if (chef.has(a) && chef.has(b)) { const x = racine(a), y = racine(b); if (x !== y) chef.set(y, x); } });
    const m = new Map(); noms.forEach(n => { const r = racine(n); if (!m.has(r)) m.set(r, []); m.get(r).push(n); });
    return [...m.values()];
  }
  const melangerListe = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  // Placer des blocs dans des départs de tailles fixes sans couper un bloc ; null si c'est impossible
  function placerBlocs(blocs, sizes) {
    const multi = melangerListe(blocs.filter(b => b.length > 1)).sort((a, b) => b.length - a.length);
    const seuls = melangerListe(blocs.filter(b => b.length === 1).map(b => b[0]));
    const ordre = melangerListe(sizes.map((_, i) => i)), reste = sizes.slice(), gs = sizes.map(() => []);
    let pas = 0;
    const essayer = i => {
      if (i === multi.length) return true;
      if (++pas > 20000) return false;   // trop long : on coupera un bloc
      const b = multi[i], vus = new Set();
      for (const g of ordre) {
        if (reste[g] < b.length || vus.has(reste[g])) continue;   // deux départs avec la même place libre : un seul essai
        vus.add(reste[g]); reste[g] -= b.length; gs[g].push(...b);
        if (essayer(i + 1)) return true;
        reste[g] += b.length; gs[g].splice(gs[g].length - b.length, b.length);
      }
      return false;
    };
    if (!essayer(0)) return null;
    let s = 0; gs.forEach((g, i) => { while (g.length < sizes[i]) g.push(seuls[s++]); });
    return gs.map(melangerListe);
  }
  // Placer les blocs ; un bloc trop gros pour un départ, ou qui ne tient pas avec les autres, est coupé (personne n'est perdu)
  function couperEtPlacer(blocs, sizes) {
    const max = Math.max(...sizes); let bs = [];
    blocs.forEach(b => { for (let i = 0; i < b.length; i += max) bs.push(b.slice(i, i + max)); });
    for (;;) {
      const gs = placerBlocs(bs, sizes); if (gs) return { groups: gs, fixes: new Set(bs.filter(b => b.length > 1).flat()) };
      const petit = bs.filter(b => b.length > 1).sort((a, b) => a.length - b.length)[0];   // le plus petit bloc perd un joueur
      bs = bs.filter(b => b !== petit).concat([petit.slice(0, -1), petit.slice(-1)]);
    }
  }
  // Former les départs avec les blocs : au hasard (cout = null), ou en cherchant le plus petit coût,
  // en échangeant seulement les joueurs sans paire (comme avant)
  function formerAvecBlocs(blocs, sizes, cout, essais) {
    if (!cout) return { groups: couperEtPlacer(blocs, sizes).groups };
    let best = null, bestC = Infinity;
    for (let r = 0; r < essais; r++) {
      const { groups: gs, fixes } = couperEtPlacer(blocs, sizes); let c = cout(gs), mieux = true;
      while (mieux) { mieux = false;
        for (let a = 0; a < gs.length; a++) for (let b = a + 1; b < gs.length; b++) for (let i = 0; i < gs[a].length; i++) for (let j = 0; j < gs[b].length; j++) {
          if (fixes.has(gs[a][i]) || fixes.has(gs[b][j])) continue;
          [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]]; const c2 = cout(gs);
          if (c2 < c - 1e-9) { c = c2; mieux = true; } else [gs[a][i], gs[b][j]] = [gs[b][j], gs[a][i]];
        } }
      if (c < bestC) { bestC = c; best = gs.map(g => g.slice()); }
    }
    return { groups: best, cout: bestC };
  }
  // Les paires qui ne partent pas ensemble, dites simplement
  // formes : les départs déjà enregistrés (l'organisateur a pu les changer à la main : on le dit sans rien refaire)
  function avisPaires(paires, groupes, attente, formes) {
    const ou = n => { const i = (groupes || []).findIndex(g => (g.joueurs || g).some(x => L.norm(x) === L.norm(n))); return i >= 0 ? i : (attente || []).some(x => L.norm(x) === L.norm(n)) ? 'attente' : null; };
    return paires.map(([a, b]) => {
      const x = ou(a), y = ou(b); if (x === y && x !== 'attente') return '';
      if (x === null || y === null) return '';   // un des deux n'est plus là : paire ignorée
      if (x === 'attente' && y === 'attente') return `${a} et ${b} sont en attente tous les deux.`;
      if (x === 'attente' || y === 'attente') return `${a} et ${b} ne partent pas ensemble : ${x === 'attente' ? a : b} est en attente, les départs sont pleins.`;
      return formes ? `${a} et ${b} ne sont pas dans le même départ.` : `${a} et ${b} ne partent pas ensemble : ils ne tiennent pas dans le même départ.`;
    }).filter(Boolean);
  }
  // Une nouvelle paire : deux joueurs choisis, différents, pas déjà liés. Rend le message d'erreur, ou '' si la paire est bonne.
  function verifierPaire(paires, a, b) {
    const x = L.norm(a || ''), y = L.norm(b || '');
    if (!x || !y) return 'Choisis deux joueurs.';
    if (x === y) return 'Choisis deux joueurs différents.';
    if ((paires || []).some(p => [L.norm(p[0] || ''), L.norm(p[1] || '')].sort().join('|') === [x, y].sort().join('|'))) return `${a} et ${b} sont déjà ensemble.`;
    return '';
  }
  // La sortie dont on forme les départs (boutons « Répartir » et « Modifier » de la page Ronde) : ses paires servent au tirage.
  // Oubliée dès qu'on touche ailleurs que dans la fenêtre ouverte (Nouvelle partie n'a pas de paire).
  let ensembleCtx = null;
  if (typeof document !== 'undefined') document.addEventListener('click', e => {
    if (!e.target || !e.target.closest) return;
    const f = e.target.closest('[data-org-former]');
    if (f) { const [id, dt] = String(f.dataset.orgFormer || '').split('|'); ensembleCtx = { id, dt: +dt }; }
    else if (!e.target.closest('#sheetWrap')) ensembleCtx = null;
  }, true);
  function pairesContexte() {
    if (!ensembleCtx) return [];
    const o = ((typeof S !== 'undefined' && S.offres) || []).find(x => x.id === ensembleCtx.id);
    return o ? pairesDe(o, ensembleCtx.dt) : [];
  }
