  // =====================================================================
  // Profil du joueur (demande de Francois, 4 décembre 2026) : nom, photo, index, tertre par défaut,
  // (l'argent des parties est passé sous Résultats > Argent le 4 décembre 2026 : vArgent, plus bas).
  // Rangé dans la fiche du joueur chez chacun de ses organisateurs (table joueurs, champ data :
  // name, photo, index, tertreDefaut, regles, anciensNoms). Pas de nouvelle table.
  // =====================================================================

  // Ce que chaque joueur gagne (+) ou paie (−) dans une partie : le jeu et les extras
  function gainsPartie(g) {
    const n = (g.players || []).length, t = Array(n).fill(0);
    if (!n || (g.custom && g.custom.id === 'sansjeu')) return t;
    try {
      if (isAlt(g)) neufGains(g).forEach((v, i) => { t[i] += +v || 0; });
      else { const m = leaderMoney(g); if (!m.tie && m.tot) g.players.forEach((p, i) => { const e = teamOf(g, i); if (e >= 0) t[i] += e === m.k ? m.tot : -m.tot; }); }
      if (g.extras) L.extrasGains(g).forEach((x, i) => { t[i] += +x.total || 0; });
    } catch (e) { }
    return t;
  }
  // Qui doit à qui dans une partie : chaque perdant paie les gagnants, au prorata de leurs gains.
  // En cents entiers, arrondis une seule fois, ici, paire par paire (défaut des cents, 22 décembre 2026) : les deux joueurs
  // d'une paire lisent le même montant, et ce que chacun paie ou reçoit en tout reste juste (centsPaires).
  // i : la place de celui qui paie dans g.players ; j : celle de celui qui reçoit ; c : en cents ; m : en dollars.
  function dettesPartie(g) {
    const t = gainsPartie(g), ps = g.players || [], pos = t.reduce((a, v) => a + Math.max(0, v), 0), cases = [];
    if (!pos) return [];
    t.forEach((v, i) => { if (v < 0) t.forEach((w, j) => { if (w > 0) cases.push({ i, j, x: -v * w / pos * 100 }); }); });
    return centsPaires(cases, ps.map(p => (p && p.name) || '')).map(x => ({ de: ps[x.i].name, a: ps[x.j].name, i: x.i, j: x.j, c: x.c, m: x.c / 100 }));
  }
  // Arrondi au cent de dettes exactes { i (paie), j (reçoit), x (en cents, avec des fractions) } :
  // 1. le total payé par chacun, puis le total reçu par chacun, sont arrondis au plus fort reste (le grand total est gardé) ;
  // 2. chaque paire prend son montant arrondi en bas ou en haut, de façon à tomber juste sur ces totaux.
  // Les égalités se départagent par le nom, puis par la place du joueur, jamais par l'ordre de lecture ni par la langue
  // de l'appareil : le même résultat partout.
  function centsPaires(cases, noms) {
    const net = v => Math.round(v * 1e6) / 1e6, cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0), nom = k => String(noms[k] || '');
    const cs = cases.map(c => ({ i: c.i, j: c.j, x: net(c.x) })).filter(c => c.x > 0);
    cs.forEach(c => { c.f = Math.floor(c.x); c.r = net(c.x - c.f); });
    // Les totaux de chacun, au plus fort reste, pour un grand total donné
    const totaux = (cote, total) => {
      const s = {}; cs.forEach(c => { s[c[cote]] = net((s[c[cote]] || 0) + c.x); });
      const ks = Object.keys(s).map(Number), out = {}; ks.forEach(k => { out[k] = Math.floor(s[k]); });
      let reste = total - ks.reduce((a, k) => a + out[k], 0);
      ks.sort((a, b) => net(s[b] - Math.floor(s[b])) - net(s[a] - Math.floor(s[a])) || cmp(nom(a), nom(b)) || a - b)
        .forEach(k => { if (reste > 0) { out[k]++; reste--; } });
      return out;
    };
    const total = Math.round(net(cs.reduce((a, c) => a + c.x, 0))), R = totaux('i', total), C = totaux('j', total);
    const rR = {}, rC = {}; Object.keys(R).forEach(k => { rR[k] = R[k]; }); Object.keys(C).forEach(k => { rC[k] = C[k]; });
    cs.forEach(c => { rR[c.i] -= c.f; rC[c.j] -= c.f; });
    // Qui prend le cent de plus : d'abord les plus grosses fractions (greedy), puis des échanges si un total n'est pas atteint
    const pref = (a, b) => (b.r > 0) - (a.r > 0) || b.r - a.r || cmp(nom(a.i), nom(b.i)) || cmp(nom(a.j), nom(b.j)) || a.i - b.i || a.j - b.j;
    const ordre = cs.slice().sort(pref), pris = new Set();
    ordre.forEach(c => { if (c.r > 0 && rR[c.i] > 0 && rC[c.j] > 0) { pris.add(c); rR[c.i]--; rC[c.j]--; } });
    const essaie = (i, vu) => {
      for (const c of ordre) {
        if (c.i !== i || pris.has(c) || vu.has(c.j)) continue; vu.add(c.j);
        if (rC[c.j] > 0) { pris.add(c); rC[c.j]--; return true; }
        for (const d of ordre) { if (d.j !== c.j || !pris.has(d)) continue;
          pris.delete(d); pris.add(c); if (essaie(d.i, vu)) return true; pris.delete(c); pris.add(d); }
      }
      return false;
    };
    Object.keys(rR).map(Number).sort((a, b) => cmp(nom(a), nom(b)) || a - b).forEach(i => { while (rR[i] > 0 && essaie(i, new Set())) rR[i]--; });
    return cs.map(c => ({ i: c.i, j: c.j, c: c.f + (pris.has(c) ? 1 : 0) })).filter(c => c.c > 0);
  }
  // Qui est qui dans « Qui doit quoi » (défaut des homonymes, 22 décembre 2026). Les joueurs d'une partie n'ont que leur nom
  // (name, index, tee : pas d'identifiant). Une personne = son identifiant de fiche s'il y en a un (joueurId), sinon son nom
  // tel qu'écrit, accents compris (seuls la casse et les espaces en trop ne comptent pas) : « Eric » et « Éric » sont deux
  // personnes. Deux joueurs du même nom dans une même partie (deux « Luc ») sont deux personnes qu'on ne peut relier à
  // aucune autre partie : chacun a sa propre ligne, rattachée à cette partie seulement.
  // Le groupe compte aussi (Francois : « deux joueurs du même nom jamais mélangés ») : sans joueurId, une personne = son nom
  // exact + le groupe de la partie (g.groupId). Le « Luc » du groupe A et celui du groupe B sont deux lignes, et « Réglé »
  // avec l'un ne touche jamais l'autre (une même personne dans deux groupes a donc deux lignes : la prudence d'abord).
  // Partie ou enjeu sans groupe (vieille donnée) : la personne n'est reliée à rien d'autre, sa ligne est propre à cette
  // partie (ou cet enjeu).
  const nomExact = n => String(n || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  const cleNom = n => 'nom:' + nomExact(n);
  const clePersonne = (n, gr) => 'nom:' + (gr.groupe ? 'g:' + gr.groupe : 'seul:' + gr.id) + '|' + nomExact(n);
  // Les parties terminées et les enjeux gagnés, ramenés à la même forme : les noms, les dettes en cents (i paie j), la date.
  // Une partie (ou un enjeu) reçue deux fois, après une resynchronisation, ne compte qu'une fois : sa version la plus récente.
  function groupesComptes(games, listes) {
    const uniques = l => { const m = new Map(); (l || []).forEach((x, n) => { const k = x && x.id != null ? 'i' + x.id : 'n' + n, y = m.get(k);
      if (!y || (x.updatedAt || 0) >= (y.updatedAt || 0)) m.set(k, x); }); return [...m.values()]; };
    const jour = t => t ? new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }) : '';
    const parties = uniques(games).filter(g => g && g.status === 'terminée' && !confEnAttente(g)).map(g => {   // la carte attend ses confirmations : rien ne compte encore
      const ps = g.players || [], quand = g.finishedAt || g.updatedAt || g.createdAt || 0;
      return { id: 'p' + (g.id || ''), groupe: g.groupId || null, noms: ps.map(p => (p && p.name) || ''), ids: ps.map(p => (p && p.joueurId) || null), dettes: dettesPartie(g), quand, quoi: `la partie du ${jour(quand)}` };
    });
    return parties.concat(dettesListes(uniques(listes)).map(x => ({ ...x, quoi: `l’enjeu « ${x.nom} »` })));
  }
  // Mes soldes avec chaque joueur (+ : il me doit ; − : je lui dois), depuis le dernier « Réglé » avec lui
  // (et la cagnotte du trou d'un coup : chacun des autres joueurs de la liste doit le montant au gagnant, listes.js).
  // Moi, dans une partie d'un groupe où j'ai une fiche (fiches : { groupe, noms, id }, une par groupe) : seulement le nom
  // (ou les anciens noms) de MA fiche de ce groupe, ou son identifiant. Je peux m'appeler Alex dans A et Jean dans B, où un
  // autre joueur s'appelle Alex : dans B, cet Alex n'est pas moi. Partie sans groupe, ou d'un groupe où je n'ai pas de fiche :
  // tous mes noms comptent.
  // Anciens noms (fiches : { groupe, nom, anciens, id }) : dans mon groupe, d'abord mon identifiant ou mon nom ACTUEL ; un
  // ancien nom ne sert que si le nom actuel n'est pas dans la partie. Et si un autre joueur actuel du groupe porte aujourd'hui
  // cet ancien nom (joueursGroupes : { groupe: [{ id, name }] }, la liste déjà chargée sur l'appareil), on ne peut pas savoir
  // qui c'est : la partie n'est pas comptée, et c'est dit à l'écran. Liste du groupe pas encore chargée : on ne sait pas ; les montants de cette partie
  // restent visibles, à part (so.aVerifier, « À vérifier au retour de la connexion »), hors des soldes et sans « Réglé ».
  // Liste chargée et personne d'autre ne porte ce nom : l'ancien nom compte.
  // Moi : ma fiche (mesIds), sinon un de mes noms écrit pareil, sinon un seul joueur dont le nom sans accents est le mien.
  // Deux joueurs possibles : la partie n'est pas comptée, et c'est dit à l'écran (so.incertains).
  // « Réglé » : rangé sous la clé de la personne (cleNom). Les anciens « Réglé », rangés sous le nom sans accents (L.norm),
  // restent valides tels quels : ce qu'ils avaient soldé reste soldé. Si l'un d'eux couvre maintenant deux personnes
  // (« Eric » et « Éric »), il est gardé tel quel, sans rien solder de plus ni recréer de dette, et c'est dit à l'écran (so.ambigus).
  function soldesProfil(games, noms, regles, listes, mesIds, fiches, joueursGroupes) {
    regles = regles || {}; noms = (noms || []).filter(Boolean);
    const mesCles = new Set(noms.map(cleNom)), mesNorm = new Set(noms.map(L.norm)), ids = new Set((mesIds || []).filter(Boolean)), liens = [], incertains = [];
    const parGroupe = {}; (fiches || []).filter(f => f && f.groupe).forEach(f => { const x = parGroupe[f.groupe] = parGroupe[f.groupe] || { actuels: [], anciens: [], ids: new Set() };
      const ac = f.nom != null ? [f.nom] : (f.noms || []).slice(0, 1), an = f.nom != null ? (f.anciens || []) : (f.noms || []).slice(1);   // noms : l'actuel d'abord
      x.actuels.push(...ac.filter(Boolean)); x.anciens.push(...an.filter(Boolean)); if (f.id) x.ids.add(f.id); });
    const memeNom = (a, b) => cleNom(a) === cleNom(b) || L.norm(a) === L.norm(b);
    groupesComptes(games, listes).forEach(gr => {
      const id = k => gr.ids && gr.ids[k], cles = gr.noms.map((n, k) => id(k) ? 'id:' + id(k) : clePersonne(n, gr)), places = gr.noms.map((n, k) => k);
      // Les joueurs (sans identifiant) dont le nom est l'un de ceux-là : écrit pareil, sinon sans accents
      const parNom = l => { const c = new Set(l.map(cleNom)), n = new Set(l.map(L.norm)); const m = places.filter(k => !id(k) && c.has(cleNom(gr.noms[k])));
        return m.length ? m : places.filter(k => !id(k) && n.has(L.norm(gr.noms[k]))); };
      const f = gr.groupe && parGroupe[gr.groupe]; let moi, ancien = null;
      if (f) {
        moi = places.filter(k => id(k) && f.ids.has(id(k))); if (!moi.length) moi = parNom(f.actuels);
        if (!moi.length) { moi = parNom(f.anciens); if (moi.length === 1) ancien = gr.noms[moi[0]]; }
      } else {
        moi = places.filter(k => id(k) ? ids.has(id(k)) : mesCles.has(cleNom(gr.noms[k])));
        if (!moi.length) moi = places.filter(k => !id(k) && mesNorm.has(L.norm(gr.noms[k])));
      }
      if (!moi.length) return;
      const pris = ancien != null && ((joueursGroupes || {})[gr.groupe] || []).some(p => p && !f.ids.has(p.id) && memeNom(p.name, ancien));   // mon ancien nom, porté aujourd'hui par un autre
      if (moi.length > 1 || gr.ambigu || pris) { if (gr.ambigu || gr.dettes.length) incertains.push({ quoi: gr.quoi, quand: gr.quand, ambigu: !!gr.ambigu, ...(pris ? { ancien } : {}) }); return; }
      const personne = k => cles.filter(c => c === cles[k]).length > 1 ? { k: cles[k] + '#' + gr.id + '#' + k, nom: gr.noms[k], seul: gr.quoi } : { k: cles[k], nom: gr.noms[k] };
      const verifier = ancien != null && !(joueursGroupes || {})[gr.groupe];   // la liste du groupe n'est pas sur l'appareil
      const ou = { groupe: gr.groupe, quoi: gr.quoi, ...(verifier ? { verifier: true } : {}) };
      gr.dettes.forEach(x => {
        if (x.i === moi[0]) liens.push({ ...personne(x.j), ...ou, c: -x.c, quand: gr.quand });
        else if (x.j === moi[0]) liens.push({ ...personne(x.i), ...ou, c: x.c, quand: gr.quand });
      });
    });
    const coupe = l => Math.max(regles[l.k] || 0, regles[L.norm(l.nom)] || 0), b = {};
    liens.forEach(l => {
      if (coupe(l) >= l.quand) return;
      const kb = (l.verifier ? 'verifier:' : '') + l.k, x = b[kb] = b[kb] || { k: kb, nom: l.nom, c: 0, q: -1, verifier: !!l.verifier };
      if (l.quand > x.q || (l.quand === x.q && l.nom < x.nom)) { x.nom = l.nom; x.q = l.quand; x.quoi = l.quoi; }   // le nom tel qu'écrit la dernière fois
      x.c += l.c; x.groupe = l.groupe; if (l.seul) x.seul = l.seul;
    });
    const ligneSo = x => ({ k: x.k, nom: x.nom, m: x.c / 100, groupe: x.groupe || null, quoi: x.quoi, ...(x.seul ? { seul: x.seul } : {}) });
    const so = Object.values(b).filter(x => x.c && !x.verifier).map(ligneSo).sort((x, y) => y.m - x.m);
    so.aVerifier = Object.values(b).filter(x => x.c && x.verifier).map(ligneSo).sort((x, y) => y.m - x.m);   // à part : jamais additionnés aux soldes sûrs
    so.incertains = incertains;
    // Les anciens « Réglé » qui couvrent maintenant deux personnes ou plus
    so.ambigus = Object.entries(regles).filter(([k]) => !/^(nom|id):/.test(k)).map(([n, t]) => {
      const qui = new Map(); liens.filter(l => l.quand <= t && L.norm(l.nom) === n).forEach(l => { if (!qui.has(l.k)) qui.set(l.k, l.nom); });
      return qui.size > 1 ? { quand: t, noms: [...qui.values()] } : null;
    }).filter(Boolean);
    return so;
  }

  // Au retour du réseau, des comptes faits hors ligne sont rechargés depuis la base
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-ar-recharger]')) { S.profil = null; render(); } });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => { if (S.profil && S.profil.horsLigne) { S.profil = null; if (['profil', 'argent', 'compte', 'listes'].includes(S.view)) render(); } });
  async function chargerProfil() {
    const P = { recs: [], jeux: [] };
    // Une demande qui ne revient pas (hors réseau) ne laisse plus « Chargement… » pour toujours : on attend au plus 1,5 s hors ligne,
    // 10 s sinon, puis on montre ce que l'appareil sait déjà (Banc d'essai, cas 7, 24 décembre 2026)
    const auPlus = (p, repli) => Promise.race([Promise.resolve(p).catch(() => repli), new Promise(r => setTimeout(() => r(repli), navigator.onLine === false ? 1500 : 10000))]);
    // La dernière copie de mes fiches (avec les « Régler ») reste sur l'appareil, pour ce compte seulement : hors réseau, les comptes restent justes
    const cleRecs = 'fanion.mesfiches.' + (Store.uid || ''), RIEN = {};
    if (Store.mode === 'cloud') { const r = await auPlus(Store.myPlayers(), RIEN); if (r === RIEN) P.recs = Store.uid ? ls.get(cleRecs, []) || [] : []; else { P.recs = r || []; if (Store.uid) ls.set(cleRecs, P.recs); } }
    else { const me = L.norm(ls.get('pelland.me', '') || ''); P.recs = me ? ((await auPlus(Store.listPlayers(true, true), [])) || []).filter(p => L.norm(p.name) === me) : []; }
    // Réseau lent (pas de réponse à temps) ou absent : la copie de l'appareil, et la page le dit. Jamais un faux « rien à payer »
    // (ChatGPT, dossier 7afb153f, 24 décembre 2026)
    const PAS = {}, j = await auPlus(Store.listGames(), PAS);
    P.copie = j === PAS || navigator.onLine === false || !!Store.lectureCopie;
    P.jeux = j === PAS ? (Store.partiesCopie ? Store.partiesCopie() : []) : (j || []);
    const li = await auPlus(chargerListes(P.jeux), PAS);
    if (li === PAS) P.copie = true;
    P.listes = li === PAS ? [] : (li || []);
    P.horsLigne = P.copie;
    S.profil = P; S.profilForm = null; if (['profil', 'argent', 'compte', 'listes'].includes(S.view)) render();   // « listes » : Qui doit quoi au bas de Pari (sinon « Chargement… » restait)
  }
  const premier = (recs, k) => (recs.map(x => x[k]).find(v => v != null && String(v).trim() !== '') || '');
  const reglesProfil = recs => { const r = {}; recs.forEach(x => Object.entries(x.regles || {}).forEach(([k, t]) => { r[k] = Math.max(r[k] || 0, t); })); return r; };
  const tertresConnus = () => [...new Set((S.courses || []).flatMap(c => (c.tees || []).map(t => t.name)).filter(Boolean))];

  // Testeur bêta (demande de Francois, 4 décembre 2026) : un code reçu de Francois, entré une fois, puis le mode
  // qu'il veut essayer (gratuit, payant, organisateur), changeable en tout temps. Les codes sont dans la console de L'Établi.
  // Mode bêta : chaque carte dit ce que donne le forfait, avec les mots du bloc « Joueurs actifs et forfaits » (SPORT.offre),
  // sans prix (Francois, 7 décembre 2026). Première phrase seulement.
  const quoiForfait = (nom) => (((SPORT.offre || {}).lignes || []).find(l => l.nom === nom) || {}).quoi || '';
  const MODES_BETA = [['gratuit', NF('gratuit')], ['payant', NF('participant')], ['organisateur', NF('organisateur')]]
    .map(([k, t]) => [k, t, (quoiForfait(t).match(/^.*?\.(?=\s|$)/) || [quoiForfait(t)])[0]]);
  function carteTesteur() {
    if (Store.mode !== 'cloud' || !window.HoldingAI || !HoldingAI.testeur) return '';
    const t = Store.testeur;
    if (!t || !t.testeur) return `<section class="card pf-beta"><h2>Testeur bêta</h2>
        ${S.pfCodeOuvert ? `<div class="row pf-code"><input id="pfCode" type="text" autocapitalize="characters" autocomplete="off" placeholder="ex. BETA-7K2Q" aria-label="Code de testeur"><button class="btn small" type="button" data-pf-code>Activer</button></div>
          <p class="note">Le code reçu de l’équipe du Fanion. Il s’entre une seule fois.</p>` : '<button class="linkbtn" type="button" data-pf-codeouvrir>Tester</button>'}</section>`;
    if (SPORT.ouvert) return '';   // tout est gratuit : pas de forfait à essayer (n° 16, 14 décembre 2026)
    const m = t.mode() || 'organisateur';
    return `<section class="card pf-beta"><h2>Mode bêta</h2><p class="note">Tu es testeur : essaie l’app comme chaque type de compte. Change quand tu veux.</p>
      <div class="seg fs-mode">${MODES_BETA.map(([k, tt, st]) => `<button type="button" data-pf-mode="${k}" aria-pressed="${m === k}"><b>${tt}</b><small>${st}</small></button>`).join('')}</div>
      ${m === 'payant' ? '<p class="note">Le compte payant est en préparation : pour l’instant, il donne la même chose que le gratuit.</p>' : ''}
      ${m === 'organisateur' && ownerId() && meId() !== ownerId() ? '<p class="note">Pour organiser, il te faut ton propre groupe.</p><button class="btn small" type="button" data-pf-groupe>Créer</button>' : ''}</section>`;
  }
  async function activerCode() {
    const c = ($('#pfCode') || {}).value || ''; if (!c.trim()) return toast('Entre ton code.');
    try { Store.testeur = await HoldingAI.activerTesteur(c); S.pfCodeOuvert = false; toast('Bienvenue parmi les testeurs !'); render(); }
    catch (e) { toast(e.message || 'Ce code ne fonctionne pas.'); }
  }
  async function choisirModeBeta(m) {
    try { Store.testeur = await HoldingAI.modeTesteur(null, m); toast({ gratuit: 'Mode gratuit.', payant: 'Mode payant.', organisateur: 'Mode organisateur.' }[m]); render(); }
    catch (e) { toast(e.message || 'Impossible de changer de mode.'); }
  }
  function vProfil() {
    $('#barTitle').textContent = 'Profil';
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil;
    if (!P.recs.length) return `<section class="card"><h2>Pas encore de profil</h2><p class="note">Ton profil apparaît quand un organisateur t’a ajouté à ses joueurs et que tu es connecté à ton compte avec ce cellulaire.</p></section>`;
    const f = S.profilForm || (S.profilForm = { nom: P.recs[0].name || '', photo: premier(P.recs, 'photo'), index: String(premier(P.recs, 'index')).replace('.', ','), tertre: premier(P.recs, 'tertreDefaut'), terrain: premier(P.recs, 'terrainPrincipal'), golfCanada: premier(P.recs, 'golfCanada') });
    // Les tertres du terrain principal (sinon de tous les terrains connus)
    const tp = (S.courses || []).find(c => c.name === f.terrain), tees = tp && (tp.tees || []).length ? tp.tees.map(t => t.name) : tertresConnus(); if (f.tertre && !tees.includes(f.tertre)) tees.unshift(f.tertre);
    const noms = [f.nom, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
    // Réglages > Profil = le profil de golfeur seulement (Francois, 7 décembre 2026) : le nom et la photo viennent du compte,
    // la carte de membre est remplacée par le numéro de membre Golf Canada.
    return `<section class="card pf-form"><h2>Mon profil de golfeur</h2>
        <div class="pf-ligne"><label>Index<input id="pfIndex" type="text" inputmode="decimal" placeholder="ex. 12,4" value="${esc(f.index)}"></label>
        <label>N° Golf Canada<input id="pfGolfCanada" type="text" inputmode="numeric" autocomplete="off" placeholder="Numéro de membre" aria-label="Numéro de membre Golf Canada" value="${esc(f.golfCanada)}"></label></div>
        <div class="pf-ligne"><label>Terrain principal<select id="pfTerrain"><option value="">— Aucun —</option>${(S.courses || []).map(c => `<option value="${esc(c.name)}" ${f.terrain === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label>Tertre<select id="pfTertre"><option value="">— Aucun —</option>${tees.map(t => `<option value="${esc(t)}" ${f.tertre === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
        <p class="note">Tes organisateurs voient ces infos. Ton tertre par défaut sert quand tu n’en choisis pas en répondant Oui.${P.recs.length > 1 ? ` Le profil est le même chez tes ${P.recs.length} organisateurs.` : ''}</p>
        <button class="btn" type="button" data-pf-enreg>Enregistrer</button>
      </section>`;
  }
  // Mon forfait, Factures et paiements et le mode bêta sont passés dans Réglages (6 décembre 2026, etabli-reglages) :
  // le forfait réel vient du compte commun (forfait_actif). Les prix (6 décembre 2026 : gratuit, participant 5 $ / mois,
  // organisateur 10 $ / mois + 1 $ par joueur actif) sont dans SPORT.offre et s'affichent sous « Joueurs actifs et forfaits ».
  // Carte de membre du club (demande de Francois, 4 décembre 2026) : une photo de la carte, rangée dans la fiche
  // du joueur comme la photo (champ data.carteMembre), enregistrée tout de suite chez chacun de ses organisateurs.
  function carteMembreHtml(c) {
    const choisir = t => `<label class="btn${c ? ' ghost' : ''} pf-carte-btn">${t}<input type="file" id="pfCarte" accept="image/*" hidden></label>`;
    return `<section class="card pf-carte"><h2>Carte de membre</h2>
      ${c ? `${imageSure(c) ? `<img class="pf-carte-img" src="${esc(imageSure(c))}" alt="Ma carte de membre">` : ''}
        <div class="pf-carte-actions">${choisir('Remplacer')}<button class="btn ghost" type="button" data-pf-cartex>${S.pfCarteX ? 'Confirmer ?' : 'Enlever'}</button></div>`
      : `<p class="note">Ajoute une photo de ta carte de membre : prends-la avec le téléphone ou choisis une image.</p>${choisir('Téléverser ma carte')}`}
    </section>`;
  }

  // ---------- Le nouveau Réglage (22 décembre 2026) : les morceaux propres au Fanion, rangés par SPORT.reglagesMenu ----------
  // Mon Fanion : la carte de membre en photo, facultative, sous le profil de golfeur (seulement si le profil existe)
  function carteReglage() {
    const P = S.profil; if (!P || !P.recs.length) return '';
    return carteMembreHtml(premier(P.recs, 'carteMembre'));
  }
  // Notification : les notifications de l'app sur cet appareil (Push, textos-push.js) ; « Activer » si elles ne le sont pas
  function notifReglage() {
    if (typeof Push === 'undefined' || Store.mode !== 'cloud' || Store.needLogin) return '';
    if (Push.on()) return `<h3 class="acct-h">Notification de l’app</h3><div class="acct-box acct-g"><div><b>Activées sur cet appareil</b><small>Les nouvelles dates, les rappels, le début des parties et les résultats. Pour les couper : les réglages du téléphone.</small></div></div>`;
    return pushCard();
  }
  // Aide : la petite fenêtre commune (aide.js), la même que 💡 et ? en haut de l'écran
  function aideReglage() {
    if (!window.Aide) return '';
    return `<h3 class="acct-h">Aide</h3><div class="acct-box acct-g"><div><b>Une question ou une idée ?</b><small>Écris à l’équipe du Fanion. Tu retrouves ton message et notre réponse dans ton compte.</small></div>
      <div class="row rg-aide"><button class="btn ghost small" data-aide="question" type="button">Demander</button><button class="btn ghost small" data-aide="idee" type="button">Proposer</button></div></div>`;
  }
  // Mon Fanion : le bloc commun Installer (reglages.js) sous le titre « Sur cet appareil » ; caché avec lui quand l'app est installée
  function appareilReglage(rg) {
    const inst = rg && rg.querySelector('[data-rg="installer"]'); if (!inst || inst.parentNode.classList.contains('rg-appareil')) return;
    const z = document.createElement('div'); z.className = 'rg-appareil'; z.dataset.sec = (SPORT.reglagesSections || {}).installer || 'profil';
    z.innerHTML = '<h3 class="acct-h">Sur cet appareil</h3>';
    inst.before(z); z.appendChild(inst);
  }
  function lireProfil() {
    const f = S.profilForm; if (!f) return;
    const v = s => { const e = $(s); return e ? e.value : null; };
    if (v('#pfGolfCanada') != null) f.golfCanada = v('#pfGolfCanada'); if (v('#pfIndex') != null) f.index = v('#pfIndex'); if (v('#pfTertre') != null) f.tertre = v('#pfTertre'); if (v('#pfTerrain') != null) f.terrain = v('#pfTerrain');
  }
  // Photo : un carré de 200 px, en JPEG (une quinzaine de Ko)
  function photoProfil(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const c = document.createElement('canvas'), n = 200, s = Math.min(img.width, img.height); c.width = c.height = n;
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, n, n); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  // Carte de membre : au plus 1000 px de côté, en JPEG (une centaine de Ko)
  function imageCarte(fichier) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78)); };
      img.onerror = () => { URL.revokeObjectURL(url); res(''); };
      img.src = url;
    });
  }
  async function enregistrerCarte(c) {
    const P = S.profil; if (!P) return;
    try { for (const r of P.recs) { await Store.majJoueur(r.id, { carteMembre: c }); r.carteMembre = c; } toast(c ? 'Carte de membre enregistrée.' : 'Carte de membre enlevée.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  async function enregistrerProfil() {
    lireProfil(); const f = S.profilForm, P = S.profil; if (!f || !P) return;
    const gc = String(f.golfCanada || '').trim();
    if (gc && !/^[0-9 -]{4,15}$/.test(gc)) return toast('Le numéro de membre Golf Canada ne contient que des chiffres.');
    const idx = String(f.index || '').trim().replace(',', '.');
    if (idx && (isNaN(+idx) || +idx < -10 || +idx > 54)) return toast('L’index doit être entre -10 et 54.');
    const patch = { index: idx, tertreDefaut: f.tertre || '', terrainPrincipal: f.terrain || '', photo: f.photo || '', golfCanada: gc.replace(/[ -]/g, '') };
    try {
      for (const r of P.recs) {
        const p2 = { ...patch };   // le nom vient du compte : on n'y touche plus ici
        await Store.majJoueur(r.id, p2); Object.assign(r, p2);
      }
      S.myPlayers = null; try { S.players = await Store.listPlayers(); } catch (e) { }
      toast('Profil enregistré.'); render();
    } catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); }
  }
  // ---------- Résultats > Argent (demande de Francois, 4 décembre 2026) ----------
  // L'argent des parties quitte le Profil. D'abord les joueurs en ordre de gain (toutes les parties terminées où il y
  // avait de l'argent en jeu), ensuite mes comptes : qui me doit, à qui je dois, avec « Réglé ».
  function gainsJoueurs(games) {
    const b = {};
    (games || []).filter(g => g.status === 'terminée' && !confEnAttente(g)).forEach(g => {
      const t = gainsPartie(g); if (!t.some(v => Math.abs(v) >= 0.01)) return;
      (g.players || []).forEach((p, i) => { const k = L.norm(p.name || ''); if (!k) return; b[k] = b[k] || { nom: p.name, m: 0, n: 0 }; b[k].m += t[i] || 0; b[k].n++; });
    });
    return Object.values(b).map(x => ({ ...x, m: Math.round(x.m * 100) / 100 })).sort((x, y) => y.m - x.m || x.nom.localeCompare(y.nom, 'fr'));
  }
  function vArgent() {
    $('#barTitle').textContent = 'Les comptes du 19e';
    // Argent est dans Enjeux (Francois, 6 décembre 2026) : les mêmes choix que la page Enjeux
    const haut = mrTete('Les comptes du 19e', 'Les gains de chacun et qui doit quoi à qui.', '<button class="btn ghost mr-creer" type="button" data-ar-li="encours">‹ Pari</button>');   // design « Mes rondes »
    return haut + argentSections();
  }
  // L'ancien Argent, affiché aussi au bas de la page Paris (Francois, 7 décembre 2026) : les gains de chacun et mes comptes
  function argentSections() {
    if (!S.profil) { if (!S.profilCharge) { S.profilCharge = true; chargerProfil().finally(() => { S.profilCharge = false; }); } return '<p class="note">Chargement…</p>'; }
    const P = S.profil, gj = gainsJoueurs(P.jeux);
    const horsLigne = P.horsLigne ? `<p class="note">${navigator.onLine === false ? 'Hors réseau' : 'Le réseau ne répond pas'} : ces comptes viennent de la copie gardée sur ton appareil (tes parties les plus récentes) et peuvent être incomplets. Ils se mettent à jour au retour du réseau. <button class="linkbtn" type="button" data-ar-recharger>Réessayer</button></p>` : '';
    const signe = m => (m > 0 ? '+' : m < 0 ? '−' : '') + fmt$(Math.abs(m));
    const classement = `<section class="card ar-gains"><h2>Gain</h2>
      ${gj.length ? `<ol class="ar-liste">${gj.map((x, i) => `<li><span class="ar-rang">${i + 1}</span><span class="ar-nom">${esc(x.nom)}<small>${x.n} partie${x.n > 1 ? 's' : ''}</small></span><b class="${x.m > 0 ? 'plus' : x.m < 0 ? 'moins' : ''}">${signe(x.m)}</b></li>`).join('')}</ol>
        <p class="note">Le total de chaque joueur, pour toutes les parties terminées où il y avait de l’argent en jeu (le jeu et les extras).</p>`
      : P.horsLigne ? '<p class="note">Aucune partie gardée sur ton appareil : le classement s’affichera au retour du réseau.</p>' : '<p class="note">Aucune partie terminée avec de l’argent en jeu pour l’instant.</p>'}</section>`;
    let comptes = '';
    if (P.recs.length) {
      const noms = [P.recs[0].name, ...P.recs.map(x => x.name), ...P.recs.flatMap(x => x.anciensNoms || [])];
      const so = soldesProfil(P.jeux, noms, reglesProfil(P.recs), P.listes, P.recs.map(r => r.id), P.recs.map(r => ({ groupe: r.groupId, nom: r.name, anciens: r.anciensNoms || [], id: r.id })), joueursParGroupe()), doivent = so.filter(x => x.m > 0), dois = so.filter(x => x.m < 0);
      const ligne = x => `<li class="pf-solde"><span>${esc(x.nom)}${precisionLigne(x, so, nomsGroupes())}</span><b class="${x.m > 0 ? 'plus' : 'moins'}">${fmt$(Math.abs(x.m))}</b><button class="btn ghost small" type="button" data-pf-regle="${esc(x.k)}">${S.pfConfirme === x.k ? 'Confirmer ?' : 'Régler'}</button></li>`;
      comptes = `<section class="card pf-argent"><h2>Qui doit quoi</h2>
        ${so.length ? `${doivent.length ? `<div class="lbl">Ils te doivent</div><ul class="pf-soldes">${doivent.map(ligne).join('')}</ul>` : ''}
          ${dois.length ? `<div class="lbl">Tu leur dois</div><ul class="pf-soldes">${dois.map(ligne).join('')}</ul>` : ''}
          ${(P.listes || []).filter(x => x.gagnant && joueursPari(x).some(n => noms.some(m => L.norm(m) === L.norm(n)))).map(x => `<p class="note">⛳ Comprend la cagnotte « ${esc(x.nom)} » : ${esc(x.gagnant.nom)} a réussi un trou d’un coup ; chacun des autres lui doit ${fmt$(+x.montant || 0)}.</p>`).join('')}
          <p class="note">Qui te doit et à qui tu dois, selon les parties terminées : chaque perdant paie les gagnants, au prorata. « Régler » remet le compte à zéro avec ce joueur.</p>`
        : so.aVerifier.length ? '' : P.horsLigne ? '<p class="note">Rien à afficher pour l’instant d’après la copie de ton appareil. Tes vrais comptes s’afficheront au retour du réseau.</p>' : '<p class="note">Personne ne te doit rien et tu ne dois rien à personne.</p>'}${aVerifierHtml(so)}${notesComptes(so)}</section>`;
    }
    return horsLigne + classement + comptes;
  }
  // Les cas où l'app ne peut pas savoir qui est qui (homonymes, 22 décembre 2026) : une petite note, rien de compté en silence
  const jourLong = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
  // Deux lignes au même nom : on dit laquelle est laquelle (le nom du groupe s'il est connu sur l'appareil, sinon la partie)
  const nomsGroupes = () => { const m = {}; (Store._mesGroupes || []).forEach(r => { if (r && r.group_id && r.groupe && r.groupe.name) m[r.group_id] = r.groupe.name; });
    (S.groups || []).forEach(g => { if (g && g.id && g.name && !m[g.id]) m[g.id] = g.name; }); return m; };
  // Les joueurs de chaque groupe déjà chargés sur l'appareil (S.players, par groupId) : sans appel réseau. Un groupe absent = inconnu.
  const joueursParGroupe = () => { const m = {}; (S.players || []).forEach(p => { if (p && p.groupId) (m[p.groupId] = m[p.groupId] || []).push({ id: p.id, name: p.name }); }); return m; };
  function precisionLigne(x, so, groupes) {
    if (x.seul) return `<small> · l’un des deux « ${esc(x.nom)} » de ${esc(x.seul)}</small>`;
    if (!so.some(y => y !== x && cleNom(y.nom) === cleNom(x.nom))) return '';
    return `<small> · ${esc(x.groupe && (groupes || {})[x.groupe] ? 'groupe ' + groupes[x.groupe] : x.quoi || '')}</small>`;
  }
  function notesComptes(so) {
    const n = [];
    (so.incertains || []).forEach(x => n.push(x.ancien != null ? `${x.quoi} : « ${x.ancien} » était ton ancien nom, mais un autre joueur du groupe le porte aujourd’hui. Rien n’y est compté ici.` : x.ambigu ? `${x.quoi} : deux joueurs portent le nom du gagnant. Rien n’y est compté ici.`
      : `${x.quoi} : deux joueurs portent ton nom. Rien n’y est compté ici.`));
    (so.ambigus || []).forEach(x => { const u = [...new Set(x.noms)]; n.push(`Un ancien « Réglé » du ${jourLong(x.quand)} visait ${u.length > 1 ? 'à la fois ' + u.join(' et ') : 'plusieurs joueurs nommés ' + u[0]}. Ce qui précède cette date reste réglé pour chacun ; vérifie avec eux au besoin.`); });
    return n.map(t => `<p class="note pf-incertain">⚠️ ${esc(t[0].toUpperCase() + t.slice(1))}</p>`).join('');
  }
  // Les montants d'une vieille partie où seul mon ancien nom paraît, quand la liste des joueurs du groupe n'est pas encore
  // sur l'appareil : visibles, mais à part, et « Régler » inactif (rien n'est écrit tant qu'on ne sait pas qui c'est)
  function aVerifierHtml(so) {
    if (!(so.aVerifier || []).length) return '';
    return `<div class="lbl">À vérifier au retour de la connexion</div><ul class="pf-soldes pf-verifier">${so.aVerifier.map(x => `<li class="pf-solde"><span>${esc(x.nom)}<small> · ${x.m > 0 ? 'te doit' : 'tu lui dois'}, ${esc(x.quoi || '')}</small></span><b class="${x.m > 0 ? 'plus' : 'moins'}">${fmt$(Math.abs(x.m))}</b><button class="btn ghost small" type="button" disabled aria-disabled="true">Régler</button></li>`).join('')}</ul>
      <p class="note">Dans ces parties, tu jouais sous ton ancien nom. Dès que la liste des joueurs du groupe sera chargée, on vérifiera que personne d’autre ne porte ce nom. Ces montants ne sont pas comptés dans tes soldes.</p>`;
  }
  async function reglerProfil(k) {
    const P = S.profil; if (!P) return;
    if (/^verifier:/.test(String(k))) return;   // à vérifier : jamais de « Réglé »
    if (S.pfConfirme !== k) { S.pfConfirme = k; render(); return; }
    // Chaque fiche (une par groupe) garde ses propres « Réglé » : on n'y ajoute que la clé de cette paire, sans recopier
    // celles des autres groupes. Une écriture qui échoue laisse les autres fiches telles quelles (la lecture prend le plus récent).
    S.pfConfirme = null; const quand = Date.now();
    try { for (const r of P.recs) { const regles = { ...(r.regles || {}), [k]: quand }; await Store.majJoueur(r.id, { regles }); r.regles = regles; } toast('C’est réglé.'); render(); }
    catch (e) { toast('Impossible d’enregistrer : ' + (e.message || e)); render(); }
  }
  document.addEventListener('click', e => {
    if (['argent', 'listes'].includes(S.view) && e.target.closest) {
      const r = e.target.closest('[data-pf-regle]'); if (r) { reglerProfil(r.dataset.pfRegle); return; }
      const li = e.target.closest('[data-ar-li]'); if (li && li.dataset.arLi !== 'argent') { go('listes', { liTab: li.dataset.arLi }); return; }
      if (S.view === 'argent') return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target.closest) return;
    if (e.target.closest('[data-pf-codeouvrir]')) { lireProfil(); S.pfCodeOuvert = true; render(); setTimeout(() => { const i = $('#pfCode'); if (i) i.focus(); }, 50); return; }
    if (e.target.closest('[data-pf-code]')) { lireProfil(); activerCode(); return; }
    const pm = e.target.closest('[data-pf-mode]'); if (pm) { lireProfil(); choisirModeBeta(pm.dataset.pfMode); return; }
    if (e.target.closest('[data-pf-groupe]')) { newGroupSheet(); return; }
    if (e.target.closest('[data-pf-enreg]')) { enregistrerProfil(); return; }
    if (e.target.closest('[data-pf-cartex]')) { lireProfil(); if (!S.pfCarteX) { S.pfCarteX = true; render(); return; } S.pfCarteX = false; enregistrerCarte(''); return; }
    if (e.target.closest('[data-pf-photox]')) { lireProfil(); S.profilForm.photo = ''; render(); return; }
    const r = e.target.closest('[data-pf-regle]'); if (r) { lireProfil(); reglerProfil(r.dataset.pfRegle); }
  });
  document.addEventListener('change', async e => {
    // Un autre terrain principal : la liste des tertres suit
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfTerrain') { lireProfil(); render(); return; }
    if (['profil', 'compte'].includes(S.view) && e.target && e.target.id === 'pfCarte') {
      const fc = e.target.files && e.target.files[0]; if (!fc) return;
      lireProfil(); const c = await imageCarte(fc); if (!c) return toast('Cette image ne s’ouvre pas.');
      S.pfCarteX = false; enregistrerCarte(c); return;
    }
    if (!['profil', 'compte'].includes(S.view) || !e.target || e.target.id !== 'pfPhoto') return;
    const fi = e.target.files && e.target.files[0]; if (!fi) return;
    lireProfil(); const ph = await photoProfil(fi); if (!ph) return toast('Cette image ne s’ouvre pas.');
    S.profilForm.photo = ph; render();
  });
