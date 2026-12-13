  // =====================================================================
  // La carte confirmée par chaque joueur (décision de Francois, 13 décembre 2026, d'abord sur le bêta)
  // « Envoyer la carte aux joueurs » termine la partie : chaque joueur voit la carte de son quatuor, sans montants,
  // et touche « C'est bon ✓ » ou « Il y a une erreur » (le bon score d'un trou, et un mot). Les réponses passent
  // par les présences (clé conf_<joueur>), comme « Je serai là ». La partie se ferme quand tous ont confirmé,
  // ou 24 h après l'envoi (le silence vaut accord) : les gains (Pari, qui doit quoi) ne comptent qu'ensuite.
  // Juste après « C'est bon ✓ » : les quatre questions du Laboratoire (roulés, chips, sable, balles perdues).
  // =====================================================================
  const CONF_DELAI = 24 * 3600e3;
  const confCle = nom => 'conf_' + presKey(nom);
  // La carte attend des confirmations : partie envoyée, pas encore fermée, moins de 24 h
  const confEnAttente = g => !!(g && g.status === 'terminée' && g.confirmation && !g.confirmation.fermeLe && Date.now() < (g.confirmation.envoyeLe || 0) + CONF_DELAI);
  const confReponses = (g, pr) => (g.players || []).map(p => (pr || {})[confCle(p.name)] || null);
  const confHeure = ms => new Date(ms).toLocaleString('fr-CA', { weekday: 'long', hour: 'numeric', minute: '2-digit' }).replace(/(\d+):(\d+)/, '$1 h $2');

  // La carte du quatuor, sans montants : brut par trou, puis brut et net
  function carteSansMontants(g, mi) {
    const a = g.firstHole || 1, b = g.lastHole || 18, trous = []; for (let h = a; h <= b; h++) trous.push(h);
    const pre0 = p => String(p.name || '').split(' ')[0], doubles = g.players.map(pre0).filter((x, i, l) => l.indexOf(x) !== i);
    const pre = p => { const m = String(p.name || '').split(' '); return doubles.includes(m[0]) && m[1] ? `${m[0]} ${m[1][0]}.` : m[0]; };   // deux François : « François G. »
    const tab = l => `<table class="conf-carte"><thead><tr><th></th>${l.map(h => `<th>${h}</th>`).join('')}</tr>
      <tr class="conf-par"><td>Norm.</td>${l.map(h => `<td>${((g.course.holes || [])[h - 1] || {}).par || ''}</td>`).join('')}</tr></thead>
      <tbody>${g.players.map((p, i) => `<tr class="${i === mi ? 'conf-moi' : ''}"><th>${esc(pre(p))}</th>${l.map(h => { const v = ((g.scores || {})[h] || [])[i]; return `<td>${v == null ? '–' : v}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
    // Au téléphone, 18 trous ne tiennent pas sur une ligne : l'aller, le retour, puis brut et net
    const parts = []; for (let k = 0; k < trous.length; k += 9) parts.push(trous.slice(k, k + 9));
    return `${parts.map(tab).join('')}<table class="conf-carte conf-tot"><thead><tr><th></th>${g.players.map(p => `<th>${esc(pre(p))}</th>`).join('')}</tr></thead>
      <tbody><tr><td>Brut</td>${g.players.map((p, i) => { const t = L.totals(g, i); return `<td class="${i === mi ? 'conf-moi' : ''}"><b>${t.played ? t.gross : '–'}</b></td>`; }).join('')}</tr>
      <tr><td>Net</td>${g.players.map((p, i) => { const t = L.totals(g, i); return `<td class="${i === mi ? 'conf-moi' : ''}">${t.played ? t.net : '–'}</td>`; }).join('')}</tr></tbody></table>`;
  }

  // Ce que voit chaque joueur (pas le responsable) tant que la carte attend
  function confJoueurHtml(g) {
    const mi = myIndex(g), pr = S.presence || {};
    const mine = mi >= 0 ? pr[confCle(g.players[mi].name)] : null, fin = (g.confirmation.envoyeLe || 0) + CONF_DELAI;
    let corps;
    if (mi < 0) corps = '<p class="note">Seuls les joueurs de ce quatuor confirment la carte.</p>';
    else if (S.confErreur === g.id) {
      const a = g.firstHole || 1, b = g.lastHole || 18, opts = []; for (let h = a; h <= b; h++) opts.push(`<option value="${h}">Trou ${h} (${((g.scores || {})[h] || [])[mi] ?? '–'})</option>`);
      corps = `<form class="conf-erreur" data-conf-form><label>Le trou<select name="h">${opts.join('')}</select></label>
        <label>Ton bon score<input name="v" type="number" inputmode="numeric" min="1" max="15" required></label>
        <label>Un mot (si tu veux)<input name="mot" type="text" maxlength="140" placeholder="Ex. : j’ai fait 5, pas 6"></label>
        <div class="row"><button class="btn" type="submit">Envoyer au responsable</button><button class="btn ghost small" type="button" data-conf-annuler>Annuler</button></div>
        <p class="note">Rien ne change tout seul : le responsable corrige ou garde le score.</p></form>`;
    } else if (mine && mine.ok) corps = `<p class="conf-ok">✓ Tu as confirmé ta carte.</p>${questionsHtml(g)}`;
    else if (mine && mine.ok === false) corps = `<p class="note">Tu as signalé une erreur au trou ${mine.h} (${mine.v} au lieu de ${mine.de ?? '–'}). Le responsable va corriger ou garder le score.</p>
      <div class="row"><button class="btn" type="button" data-conf-ok>Finalement, c’est bon ✓</button></div>`;
    else corps = `<div class="row conf-btns"><button class="btn" type="button" data-conf-ok>C’est bon ✓</button><button class="btn ghost" type="button" data-conf-err>Il y a une erreur</button></div>`;
    return `<section class="card conf"><h2>Ta carte</h2><p class="note">Vérifie tes scores et ceux de ton quatuor. Les montants viendront quand tout le monde aura confirmé (au plus tard ${esc(confHeure(fin))}).</p>
      ${carteSansMontants(g, mi)}${corps}</section>`;
  }

  // Ce que voit le responsable : qui a confirmé, les erreurs signalées, « confirmé sur place »
  function confResponsableHtml(g) {
    const rep = confReponses(g, S.presence), n = rep.filter(x => x && x.ok).length, fin = (g.confirmation.envoyeLe || 0) + CONF_DELAI;
    return `<section class="card conf"><h2>Confirmations <small>${n}/${g.players.length}</small></h2>
      <p class="note">Les montants sont provisoires. La partie se ferme quand tous ont confirmé, ou ${esc(confHeure(fin))}.</p>
      <ul class="conf-liste">${g.players.map((p, i) => { const x = rep[i];
        if (x && x.ok) return `<li class="ok"><b>✓</b> ${esc(p.name)}${x.surPlace ? ' <small>(sur place)</small>' : ''}</li>`;
        if (x && x.ok === false) return `<li class="err"><b>!</b> ${esc(p.name)} propose <b>${x.v}</b> au trou ${x.h} (au lieu de ${x.de ?? '–'})${x.mot ? ` : « ${esc(x.mot)} »` : ''}
          <span class="row"><button class="btn small" type="button" data-conf-corriger="${i}">Corriger</button><button class="btn ghost small" type="button" data-conf-garder="${i}">Garder ${x.de ?? ''}</button></span></li>`;
        return `<li class="wait"><b>?</b> ${esc(p.name)} <button class="linkbtn" type="button" data-conf-place="${i}">Confirmé sur place</button></li>`; }).join('')}</ul></section>`;
  }

  // En haut d'une partie : la confirmation (rien si la carte ne l'attend pas)
  function confirmationHtml(g) {
    if (!confEnAttente(g)) return '';
    confFermerSiComplet(g);
    return isOwner() ? confResponsableHtml(g) : confJoueurHtml(g);
  }

  // Tous ont confirmé : la partie se ferme, les gains comptent, l'avis « qui doit quoi » part
  function confFermerSiComplet(g) {
    if (S.confFermeture === g.id || !g.confirmation || g.confirmation.fermeLe) return;
    if (!confReponses(g, S.presence).every(x => x && x.ok)) return;
    S.confFermeture = g.id;
    const ng = JSON.parse(JSON.stringify(g)); ng.confirmation.fermeLe = Date.now();
    Store.saveGame(ng).then(() => { if (S.game && S.game.id === ng.id) S.game = ng;
      Push.notify({ title: 'Carte confirmée par tous', body: `${ng.course.name} : voyez les points et qui doit quoi.`, url: './?partie=' + ng.id, tag: 'partie-' + ng.id });
      if (S.view === 'game') render(); }).catch(() => { S.confFermeture = null; });
  }

  // « Envoyer la carte aux joueurs » (remplace « Terminer la partie ») : la carte du responsable compte déjà comme confirmée
  async function envoyerCarte(g) {
    const ng = JSON.parse(JSON.stringify(g)); ng.status = 'terminée'; ng.finishedAt = Date.now(); ng.confirmation = { envoyeLe: Date.now() };
    await Store.saveGame(ng); S.game = ng; ls.set('pelland.lastGame', null);
    if (ng.players[ng.responsable]) confEcrire(ng, ng.responsable, { ok: true }).catch(() => { });
    Push.notify({ title: 'Ta carte est prête', body: `${ng.course.name} : vérifie tes scores et confirme en une touche.`, url: './?partie=' + ng.id, tag: 'carte-' + ng.id });
    toast('Carte envoyée : chaque joueur la confirme. Les montants comptent ensuite.');
  }

  // Écrire une réponse : la présence garde une valeur entière (setPresence n'accepte qu'un oui ou non : on passe par la clé)
  async function confEcrire(g, i, v) {
    const k = confCle(g.players[i].name), val = { ...v, at: Date.now() };
    if (Store.mode === 'cloud') await Store.sb.rpc('presence_maj', { p_partie: g.id, p_cle: k, p_valeur: val }).then(r => { if (r.error) throw r.error; });
    else { const all = ls.get('pelland.presence', {}); all[g.id] = { ...(all[g.id] || {}), [k]: val }; ls.set('pelland.presence', all); }
    S.presence = { ...(S.presence || {}), [k]: val }; render();
  }

  // ---------- Les quatre questions du Laboratoire, juste après « C'est bon ✓ » ----------
  const QUESTIONS = [['roules', 'Roulés', 'Le total de la ronde', 34], ['chips', 'Coups d’approche près du vert', 'Les chips et petites levées', 5],
    ['sable', 'Fois dans le sable', 'Les fosses de sable', 1], ['perdues', 'Balles perdues ou hors limites', 'Celles qu’il a fallu remplacer', 1]];
  function statsLocales() { return ls.get('fanion.statsRonde', {}) || {}; }
  async function lireStats() {
    if (Store.mode === 'cloud' && Store.uid) { try { const r = await Store.sb.from('stats_ronde').select('*').order('cree_le', { ascending: false }).limit(20); if (!r.error) return r.data || []; } catch (e) { } }
    return Object.entries(statsLocales()).map(([game_id, x]) => ({ game_id, ...x })).sort((a, b) => (b.at || 0) - (a.at || 0));
  }
  async function garderStats(gid, x) {
    if (Store.mode === 'cloud' && Store.uid) { try { const r = await Store.sb.from('stats_ronde').upsert({ game_id: gid, ...x }); if (!r.error) return; } catch (e) { } }
    const t = statsLocales(); t[gid] = { ...x, at: Date.now() }; ls.set('fanion.statsRonde', t);   // en attendant la table (base d'essai), sur l'appareil
  }
  // Le conseil de Samuel : un seul point, le plus coûteux (repères approximatifs, à valider)
  function conseilStats(x) {
    const l = [];
    if (x.perdues >= 2) l.push([x.perdues * 2, `${x.perdues} balles perdues : environ ${x.perdues * 2} coups envolés. Sur les départs serrés, prends un fer ou un bois d’allée : dans l’allée, même plus court, ça paie.`]);
    if (x.roules >= 34) l.push([x.roules - 32, `${x.roules} roulés. Vise une première roulée qui s’arrête à moins d’un mètre : avant la ronde, pratique les roulés de 6 à 10 mètres.`]);
    if (x.sable >= 3) l.push([x.sable, `${x.sable} fois dans le sable. Ouvre la face, frappe le sable 3 cm derrière la balle et termine ton élan.`]);
    if (x.chips >= 8) l.push([(x.chips - 6) / 2, `${x.chips} coups d’approche. Choisis le coup le plus bas possible : roulé, puis chip, puis levée.`]);
    l.sort((a, b) => b[0] - a[0]);
    return l.length ? l[0][1] : 'Belle ronde, rien qui saute aux yeux. Continue de noter tes chiffres : je verrai mieux sur quelques rondes.';
  }
  function questionsHtml(g) {
    const fait = (S.statsFaites || {})[g.id];
    if (fait) return `<div class="conf-q-fait"><img src="samuel.webp" alt="" width="40" height="40"><p>${esc(conseilStats(fait))}</p></div>`;
    if ((S.statsPlusTard || {})[g.id]) return '';
    const v = S.statsBrouillon && S.statsBrouillon.id === g.id ? S.statsBrouillon.v : Object.fromEntries(QUESTIONS.map(q => [q[0], q[3]]));
    S.statsBrouillon = { id: g.id, v };
    return `<div class="conf-q"><h3>Quatre questions pour ${esc(MARQUE.personnage)} ?</h3><p class="note">Pour toute la ronde, pas trou par trou. 20 secondes.</p>
      ${QUESTIONS.map(([k, t, d]) => `<div class="conf-q-l"><span><b>${t}</b><small>${d}</small></span><span class="conf-cpt"><button type="button" class="btn ghost small" data-stat-moins="${k}" aria-label="Moins">−</button><b>${v[k]}</b><button type="button" class="btn ghost small" data-stat-plus="${k}" aria-label="Plus">+</button></span></div>`).join('')}
      <div class="row"><button class="btn" type="button" data-stat-ok>Envoyer à ${esc(MARQUE.personnage)}</button><button class="btn ghost small" type="button" data-stat-tard>Plus tard</button></div></div>`;
  }
  // Dans le Laboratoire : « Ce qui te coûte des coups », les moyennes et la tendance
  function statsLaboHtml() {
    if (S.statsLabo == null) { S.statsLabo = []; lireStats().then(l => { S.statsLabo = l; if (S.view === 'labo') render(); }); return ''; }
    const l = S.statsLabo; if (!l.length) return '';
    const moy = (k, x) => { const v = x.map(r => r[k]).filter(n => n != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const der = l.slice(0, 5), avant = l.slice(5, 10), f = n => n == null ? '–' : n.toFixed(1).replace('.', ',');
    return `<section class="card"><h2>Ce qui te coûte des coups</h2><p class="note">Tes réponses après ${l.length} ronde${l.length > 1 ? 's' : ''} (moyenne des 5 dernières).</p>
      <div class="labo-chiffres">${QUESTIONS.map(([k, t]) => { const m = moy(k, der), a = avant.length ? moy(k, avant) : null, d = m != null && a != null ? m - a : null;
        return `<div><span>${t}</span><b>${f(m)}</b><small>${d == null ? 'par ronde' : d < -0.2 ? 'en baisse' : d > 0.2 ? 'en hausse' : 'stable'}</small></div>`; }).join('')}</div>
      <div class="labo-conseil"><p>${esc(conseilStats(l[0]))}</p></div></section>`;
  }

  document.addEventListener('click', async e => {
    if (!e.target.closest || !S.game) return;
    const g = S.game, t = e.target;
    if (t.closest('[data-conf-ok]')) { const mi = myIndex(g); if (mi < 0) return; try { await confEcrire(g, mi, { ok: true }); toast('Merci ! Ta carte est confirmée.'); } catch (x) { toast('Impossible : ' + x.message); } return; }
    if (t.closest('[data-conf-err]')) { S.confErreur = g.id; render(); return; }
    if (t.closest('[data-conf-annuler]')) { S.confErreur = null; render(); return; }
    const pl = t.closest('[data-conf-place]'); if (pl) { try { await confEcrire(g, +pl.dataset.confPlace, { ok: true, surPlace: true }); } catch (x) { toast('Impossible : ' + x.message); } return; }
    const co = t.closest('[data-conf-corriger]'), ga = t.closest('[data-conf-garder]');
    if (co || ga) {
      const i = +(co || ga).dataset[co ? 'confCorriger' : 'confGarder'], x = confReponses(g, S.presence)[i]; if (!x) return;
      try {
        if (co) { const ng = JSON.parse(JSON.stringify(g)), r = ng.scores[x.h] = (ng.scores[x.h] || []).slice(); while (r.length < ng.players.length) r.push(null);
          r[i] = x.v; await Store.saveGame(ng);   /* saveGame note la correction (corrections.js) */ S.game = ng; await confEcrire(ng, i, { ok: true, corrige: true }); toast('Score corrigé : les montants sont recalculés.'); }
        else { await confEcrire(g, i, { ok: true, garde: true }); toast('Score gardé.'); }
      } catch (err) { toast('Impossible : ' + err.message); }
      return;
    }
    const pm = t.closest('[data-stat-plus], [data-stat-moins]');
    if (pm && S.statsBrouillon) { const k = pm.dataset.statPlus || pm.dataset.statMoins, v = S.statsBrouillon.v; v[k] = Math.max(0, Math.min(99, v[k] + (pm.dataset.statPlus ? 1 : -1))); render(); return; }
    if (t.closest('[data-stat-tard]')) { S.statsPlusTard = { ...(S.statsPlusTard || {}), [g.id]: true }; render(); return; }
    if (t.closest('[data-stat-ok]') && S.statsBrouillon) { const v = { ...S.statsBrouillon.v }; await garderStats(g.id, v); S.statsFaites = { ...(S.statsFaites || {}), [g.id]: v }; S.statsLabo = null; render(); }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f || !f.matches || !f.matches('[data-conf-form]') || !S.game) return;
    e.preventDefault();
    const g = S.game, mi = myIndex(g), h = +f.h.value, v = +f.v.value; if (mi < 0 || !h || !v) return;
    try { await confEcrire(g, mi, { ok: false, h, v, de: ((g.scores || {})[h] || [])[mi] ?? null, mot: f.mot.value.trim().slice(0, 140) }); S.confErreur = null; render(); toast('Envoyé au responsable.'); }
    catch (x) { toast('Impossible : ' + x.message); }
  });
