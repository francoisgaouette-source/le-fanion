  // ---------------- Partie ----------------
  // Verges du trou pour les tertres joués dans la partie (cartes préparées dans la console depuis le 9 décembre 2026).
  // Rien si la carte du terrain n'a pas de verges. En mètres si le joueur l'a choisi (Mes préférences de jeu, preferences.js).
  function vergesTrou(g, h) {
    const tees = ((g.course || {}).tees || []).filter(t => Array.isArray(t.yards) && t.yards[h - 1] > 0);
    if (!tees.length) return '';
    const joues = [...new Set((g.players || []).map(p => p.tee).filter(Boolean))];
    const l = (joues.length ? tees.filter(t => joues.includes(t.name)) : tees.slice(0, 1)).slice(0, 3);
    return l.map(t => `${distanceTexte(t.yards[h - 1])}${l.length > 1 || joues.length ? ' (' + esc(t.name) + ')' : ''}`).join(' · ');
  }
  // L'en-tête d'une partie, comme la page d'une ronde : le lieu et la date bien visibles (Francois, 8 décembre 2026)
  function partieTete(g) {
    if (!g || !g.course) return '';
    const fini = g.status === 'terminée', n = (g.players || []).length, d = g.createdAt ? new Date(g.createdAt).toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long' }) : '';
    return `<section class="ronde-tete partie-tete"><div><h2>Partie ${fini ? 'terminée' : 'en cours'}</h2>
      <p class="ronde-infos"><span>📍 ${esc(g.course.name)}</span>${d ? `<span>📅 ${esc(d)}</span>` : ''}<span>👥 ${n} joueur${n > 1 ? 's' : ''}</span><span class="org-prep ${fini ? 'fini' : ''}">${fini ? 'Terminée' : 'En cours'}</span></p></div></section>`;
  }
  // Le 19e trou (Francois, 8 décembre 2026) : en haut d'une partie terminée, le résultat, les beaux coups, qui doit quoi
  // et un mot de Samuel, avec « Partager le résumé » et « Proposer la revanche »
  function resumeFaits(g) {
    const ps = g.players || [], pre = i => String((ps[i] || {}).name || '').split(' ')[0], G = gainsPartie(g);
    const moi = [typeof monNomDans === 'function' ? monNomDans(g.groupId) : '', ls.get('pelland.me', '')].filter(Boolean).map(L.norm);
    const estMoi = i => moi.includes(L.norm((ps[i] || {}).name || ''));
    let gagnant = '', gagnantMoi = '';
    if (Array.isArray(g.teams) && ps.length === 4) { const eq = L.getTeams(g), s = eq.map(t => t.reduce((a, i) => a + (G[i] || 0), 0)), w = s[0] > s[1] ? 0 : s[1] > s[0] ? 1 : -1;
      if (w >= 0) { gagnant = `Les ${w === 0 ? 'Rouges' : 'Bleus'} gagnent : ${eq[w].map(pre).join(' et ')}`; if (eq[w].some(estMoi)) gagnantMoi = `Ton équipe gagne : ${eq[w].map(i => estMoi(i) ? 'toi' : pre(i)).join(' et ')}`; } }
    // Le gagnant pour toute la gang (feuille de route n° 3, retenue le 14 décembre 2026) : l'argent d'abord ; sans argent, le plus bas
    // net parmi ceux qui ont joué tous les trous joués (pas de gagnant sur 9 trous contre 18). Les égalités sont dites, jamais tranchées au hasard.
    if (!gagnant) { const tt = ps.map((p, i) => ({ i, ...L.totals(g, i) })).filter(t => t.played), mx = Math.max(0, ...tt.map(t => t.played));
      const top = tt.map(t => G[t.i] || 0), haut = Math.max(0, ...top), parArgent = haut > 0;
      const cands = parArgent ? tt.filter(t => (G[t.i] || 0) === haut) : tt.filter(t => t.played === mx);
      const meilleur = parArgent ? null : Math.min(...cands.map(t => t.net)), w = parArgent ? cands : cands.filter(t => t.net === meilleur);
      const fin = parArgent ? '' : ` avec ${meilleur} net`, noms = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '';
      if (w.length === 1) { gagnant = `${pre(w[0].i)} gagne${fin}`; if (estMoi(w[0].i)) gagnantMoi = `Tu gagnes${fin}`; }
      else if (w.length > 1) { gagnant = `${noms(w.map(t => pre(t.i)))} ${parArgent ? 'gagnent à égalité' : `sont à égalité${fin}`}`;
        const moiW = w.find(t => estMoi(t.i)); if (moiW) gagnantMoi = `Tu es à égalité avec ${noms(w.filter(t => t !== moiW).map(t => pre(t.i)))}${fin}`; } }
    const beaux = [];
    for (let h = g.firstHole || 1; h <= (g.lastHole || 18); h++) { const par = ((g.course.holes || [])[h - 1] || {}).par; if (!par) continue;
      ((g.scores || {})[h] || []).forEach((v, i) => { if (v == null) return; if (v === 1) beaux.push(`Trou d’un coup de ${pre(i)} au ${h} !`); else if (v <= par - 2) beaux.push(`Aigle de ${pre(i)} au ${h}`); else if (v === par - 1) beaux.push(`Oiselet de ${pre(i)} au ${h}`); }); }
    const argent = ps.map((p, i) => ({ i, v: Math.round((G[i] || 0) * 100) / 100 })).filter(x => x.v).sort((a, b) => b.v - a.v);
    const perdant = argent.length ? argent[argent.length - 1] : null;
    const samuel = !argent.length ? 'Belle ronde. La prochaine, on met un petit enjeu?'
      : perdant && perdant.v <= -30 ? `${pre(perdant.i)}, la revanche s’impose.` : beaux.length ? `${beaux.length > 1 ? 'Des oiselets' : 'Un oiselet'} : ça se raconte au 19e.` : 'Serré jusqu’à la fin. Ça mérite une revanche.';
    if (S.historyList == null && !S.bilanCharge) { S.bilanCharge = true; Store.listGames().then(l => { if (S.historyList == null) S.historyList = l; S.bilanCharge = false; if (S.view === 'game') render(); }).catch(() => { }); }
    let perso = ''; try { perso = faitPersonnel(g, S.historyList || []); } catch (e) { }
    return { gagnant, gagnantMoi, beaux, argent, samuel, pre, estMoi, decisif: texteDecisif(g), perso };
  }
  // acc (Accueil) : la carte « Ta dernière partie », avec ses propres boutons (data-acc-…) et « Voir la carte »
  function resumePartie(g, acc) {
    if (!g || g.status !== 'terminée' || !g.course) return '';
    const r = resumeFaits(g), id = esc(g.id);
    const etiq = acc ? `Ta dernière partie · ${esc(String(g.course.name || '').replace(/^Club de golf /i, ''))} · ${esc(new Date(g.createdAt || g.finishedAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))}` : 'Le 19e trou';
    const btns = acc ? `<button class="btn" data-acc-partager="${id}" type="button">Partager</button><button class="btn ghost" data-acc-revanche="${id}" type="button">Proposer</button><button class="btn ghost" data-liste-partie="${id}" type="button">Voir</button>`
      : `<button class="btn" data-partager-resume type="button">Partager</button><button class="btn ghost" data-revanche type="button">Proposer</button>`;
    return `<section class="card resume-19${acc ? ' r19-acc' : ''}"><span class="r19-etiq">${etiq}</span>
      ${r.gagnant ? `<h2>🏆 ${esc(r.gagnantMoi || r.gagnant)}</h2>` : ''}
      ${r.decisif ? `<p class="r19-fait">🎯 ${esc(r.decisif)}</p>` : ''}${r.perso ? `<p class="r19-fait">⭐ ${esc(r.perso)}</p>` : ''}
      ${r.beaux.length ? `<ul class="r19-beaux">${r.beaux.slice(0, 3).map(x => `<li>⛳ ${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.argent.length ? `<div class="r19-argent" data-visite="argent">${r.argent.map(x => `<span class="${x.v > 0 ? 'plus' : 'moins'}"><b>${esc(r.estMoi(x.i) ? 'Toi' : r.pre(x.i))}</b> ${x.v > 0 ? '+' : '−'}${fmt$(Math.abs(x.v))}</span>`).join('')}</div>` : ''}
      <p class="r19-samuel"><b>Samuel :</b> « ${esc(r.samuel)} »</p>
      <div class="row r19-btns">${btns}</div></section>`;
  }
  function texteResume(g) {
    const r = resumeFaits(g), d = new Date(g.createdAt || Date.now()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });
    return [`⛳ ${g.course.name.replace(/^Club de golf /i, '')}, ${d}`, r.gagnant ? `🏆 ${r.gagnant}` : '', r.decisif ? `🎯 ${texteDecisifPour(g)}` : '', ...r.beaux.slice(0, 3),
      r.argent.length ? '💰 ' + r.argent.map(x => `${r.pre(x.i)} ${x.v > 0 ? '+' : '−'}${fmt$(Math.abs(x.v))}`).join(', ') : '', `Samuel : « ${r.samuel} »`, 'Revanche?'].filter(Boolean).join('\n');
  }
  async function partagerResume(g) {
    const text = texteResume(g), url = inviteLink(g);
    if (navigator.share) { try { await navigator.share({ title: 'Le 19e trou', text: text + '\n', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    openSheet(`<h3>Partager le résumé</h3><textarea id="r19Txt" rows="8">${esc(text + '\n' + url)}</textarea>
      <div class="row"><button class="btn small" id="r19Copie" type="button">Copier</button><a class="btn ghost small" style="display:grid;place-items:center;text-decoration:none" href="sms:&body=${encodeURIComponent(text + '\n' + url)}">Texto</a><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('#r19Copie').onclick = async () => { try { await navigator.clipboard.writeText(sh.querySelector('#r19Txt').value); toast('Résumé copié.'); } catch (e) { sh.querySelector('#r19Txt').select(); toast('Texte sélectionné : copie-le.'); } };
      sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  function vGame() {
    const g = S.game;
    if (!g) { $('#barTitle').textContent = 'Chargement…'; return '<p class="note">Chargement de la partie…</p>'; }
    $('#barTitle').textContent = `${g.course.name.replace(/^Club de golf /i, '')} · ${g.id}`;
    if (isAlt(g)) return vGameNeuf(g);
    const h = L.trouCourant(g);
    const hi = L.holeInfo(g, h, 0);
    const ev = (g.events || {})[h] || {};
    const owner = isOwner();
    const tots = g.players.map((p, i) => L.totals(g, i));
    const played = tots.filter(t => t.played);
    const best = played.length ? Math.min(...played.map(t => t.netToPar)) : null;
    const fmt = n => n === 0 ? 'E' : (n > 0 ? '+' + n : '−' + (-n));
    const dots = k => k > 0 ? BALL.repeat(k) : k < 0 ? '○'.repeat(-k) : '';

    const holeChips = [];
    const meta = [];
    if ((ev.presses || []).length) meta.push(`Pressé${ev.presses.filter(x => x != null).length ? ' par ' + ev.presses.filter(x => x != null).map(x => esc(g.players[x].name)).join(', ') : ''}`);
    else if (ev.noPress) meta.push('Pas de press');
    if (ev.reroll) meta.push('Reroll');
    else if (ev.rerollSet && (ev.presses || []).length) meta.push('Pas de reroll');
    if (hi.par === 3) { const x = L.par3Results(g).results.find(r => r.hole === h); if (x && x.status === 'pending') meta.push(`${x.value} $ en jeu`); }
    { const st = L.skinTeam(g, h); if (st === 0 || st === 1) holeChips.push(`<span class="chip team t${st}">Skin · ${ev.skinPlayer != null ? esc(g.players[ev.skinPlayer].name) : L.TEAMS[st]}</span>`); else if (st === -1) holeChips.push('<span class="chip alt">Aucun</span>'); }

    const p3 = L.par3Results(g);
    const colOrder = [...L.getTeams(g)[1], ...L.getTeams(g)[0]]; // Bleus puis Rouges
    const row = hole => {
      const ih = L.holeInfo(g, hole, 0); const e = (g.events || {})[hole] || {};
      const cells = colOrder.map(pi => { const p = g.players[pi];
        const s = L.getScore(g, hole, pi); const k = L.strokesOnHole(p.strokes, ih.si);
        const par = L.holeInfo(g, hole, pi).par;
        const cls = s == null ? '' : (s - k < par ? 'birdie' : s - k > par ? 'bogey' : '');
        return `<td class="pc"><button class="cell ${cls}" data-cell="${hole}:${pi}" ${owner ? '' : 'disabled'} aria-label="Trou ${hole}, ${esc(p.name)}"><span>${s == null ? '' : s}</span>${k ? `<i class="d">${dots(k)}</i>` : ''}${s != null && k ? `<i class="nt">${s - k}</i>` : ''}</button></td>`;
      }).join('');
      // Statut : Normal, Press ou Reroll
      const played = ((g.scores || {})[hole] || []).some(v => v != null);
      const status = e.reroll ? 'Reroll' : (e.presses || []).length ? 'Press' : (played || e.noPress) ? 'Normal' : '';
      const st = status ? [`<i class="${status === 'Normal' ? '' : 'p'}">${status}</i>`] : [];
      let calc = L.calcText(g, hole);
      if (L.holePoints(g, hole) && L.skinTeam(g, hole) == null) calc += ' S?';
      if (ih.par === 3) { const x = p3.results.find(r => r.hole === hole); if (x && x.status === 'won') calc += ` $${x.amount}${x.team === 0 ? 'R' : 'B'}`; else if (x && x.status === 'carried') calc += ` $${x.value}→`; }
      const hp = L.holeTotal(g, hole);
      if (hp) { cum[0] += hp[0]; cum[1] += hp[1]; }
      const tot = hp ? leadHtml(cum) : '';
      const calcTxt = esc(calc.replace(/^ · /, '').trim());
      const sub = (status || calcTxt) ? `<tr class="calc-row ${hole === h ? 'cur' : ''}" data-detail="${hole}"><td colspan="3"></td><td colspan="6">${status ? `<i class="${status === 'Normal' ? '' : 'p'}">${status}</i> ` : ''}${calcTxt}</td></tr>` : '';
      return `<tr class="${hole === h ? 'cur' : ''} ${sub ? 'has-sub' : ''}"><th class="h"><button class="cell" data-hole="${hole}" style="font-size:19px">${hole}</button></th><td class="m">${ih.par}</td><td class="m">${ih.si}</td>${cells}<td class="stat col-wide"><div class="ev">${st.join('')}</div></td><td class="calc col-wide">${calcTxt}</td><td class="tp0">${hp ? hp[0] : ''}</td><td class="tp1">${hp ? hp[1] : ''}</td></tr>${sub}`;
    };
    const sumRow = (label, from, to, final) => {
      const cells = colOrder.map(pi => { const p = g.players[pi];
        let s = 0, any = false; for (let x = from; x <= to; x++) { const v = L.getScore(g, x, pi); if (v != null) { s += v; any = true; } }
        return `<td>${any ? s : ''}</td>`;
      }).join('');
      let par = 0, tb = [0, 0]; for (let x = from; x <= to; x++) { par += L.holeInfo(g, x, 0).par; const hp = L.holeTotal(g, x); if (hp) { tb[0] += hp[0]; tb[1] += hp[1]; } }
      return `<tr class="sum"><td colspan="2">${label}</td><td>${par}</td>${cells}<td class="col-wide"></td><td class="col-wide"></td><td class="tp0">${tb[0]}</td><td class="tp1">${tb[1]}</td></tr>`;
    };
    const cum = [0, 0];
    const ini = L.initials(g.players);
    function leadHtml(t) { return t[0] === t[1] ? '<span>Égal</span>' : t[0] > t[1] ? `<span class="tc0">R ${t[0]}</span>` : `<span class="tc1">B ${t[1]}</span>`; }

    return `
      ${presenceHtml(g)}${avantPartie(g)}${conflitsHtml(g)}
      <section class="hole-card" aria-live="polite">
        ${savedBand(g)}
        <div class="hole-top">
          <div class="hole-no">${h}</div>
          <div class="hole-meta">Normale <b>${hi.par}</b> · Handicap <b>${hi.si}</b>${vergesTrou(g, h) ? ` · <b>${vergesTrou(g, h)}</b>` : ''}${meta.map(m => ` · <b>${m}</b>`).join('')}</div>
          <div class="hole-nav"><button data-nav="-1" aria-label="Trou précédent">‹</button><button data-nav="1" aria-label="Trou suivant">›</button></div>
        </div>
        ${carnetTrou(g, h)}
        ${respActions(g, owner, true)}
        ${owner && g.status !== 'terminée' ? `<button class="btn btn-principal saisir-score" data-visite="score" type="button" data-allscores="${h}">Saisir le score · Trou ${h} <span aria-hidden="true">→</span></button>` : ''}
        <div class="money-boxes${owner && g.status !== 'terminée' ? ' editable' : ''}"${owner && g.status !== 'terminée' ? ' data-editmoney role="button" tabindex="0" title="Toucher pour modifier les montants"' : ''}>
          <div class="mbox green"><span>La game commence à ${info('game')}</span><b>${g.stake ? fmt$(money(g.stake)) : '—'}</b></div>
          <div class="mbox green"><span>À chaque revirement ${info('revirement')}</span><b>${g.leadChangeValue ? fmt$(money(g.leadChangeValue)) : '—'}</b>${g.leadChangeValue ? (n => `<small class="mbox-sub">${n} revirement${n > 1 ? 's' : ''}${n ? ' = ' + fmt$(n * money(g.leadChangeValue)) : ''}</small>`)(L.leadChanges(g)) : ''}</div>
          ${(r => `<div class="mbox yellow"><span>Les pars 3 sont à ${info('par3now')}</span><b>${r.next ? fmt$(r.nextValue) : '—'}</b>${r.next ? `<small class="mbox-sub">au trou ${r.next}</small>` : ''}</div>`)(L.par3Results(g))}
        </div>
        <div class="team-blocks">${[1, 0].map(k => { const tm = L.getTeams(g)[k], teamPts = L.teamPoints(g).tot;
          const tt = L.trailingTeam(g, h), pt = L.pressTeamOf(g, h), started = ((g.scores || {})[h] || []).some(v => v != null);
          let btn = '';
          if (owner && g.status !== 'terminée' && (tt === k || (started && tt == null)) && !(ev.presses || []).length) btn = `<button type="button" class="tb-btn t${k}" data-press-team="${k}">Press</button>`;
          else if (owner && g.status !== 'terminée' && pt === k) btn = `<button type="button" class="tb-btn t${k} on" data-unpress="1">Pressé ✓</button>`;
          else if (owner && g.status !== 'terminée' && pt != null && pt !== k) btn = `<button type="button" class="tb-btn t${k} ${ev.reroll ? 'on' : ''}" data-reroll-team="${ev.reroll ? 0 : 1}">${ev.reroll ? 'Reroll ✓' : 'Reroll'}</button>`;
          else if (!owner && pt === k) btn = `<span class="tb-btn t${k} on">Pressé</span>`;
          else if (!owner && pt != null && ev.reroll) btn = `<span class="tb-btn t${k} on">Reroll</span>`;
          const ph = tm.map(pi => { const p = g.players[pi]; const k = L.strokesOnHole(p.strokes, hi.si); const s = L.getScore(g, h, pi); return `<${owner ? `button type="button" data-allscores="${h}"` : 'div'} class="hp"><div class="nm tc${teamOf(g, pi)}">${esc(p.name)}${g.responsable === pi ? ' ★' : ''}</div><div class="hp-idx">Index ${String(p.index).replace('.', ',')}</div><div class="hp-strk">${strokeHoles(g, p)}</div><div class="dots">${k ? dots(k) + (k < 0 ? ' redonne' : '') : ''}</div><div class="hp-tot">${tots[pi].played ? `<span>Brut <b>${tots[pi].gross}</b> · Net <b>${tots[pi].net}</b></span><span class="hp-n">${tots[pi].played} trou${tots[pi].played > 1 ? 's' : ''}</span>` : 'Aucun trou joué'}</div></${owner ? 'button' : 'div'}>`; });
          if (btn) btn += info('press');
          return `<div class="team-block t${k}"><div class="tb-name">${L.TEAMS[k]}</div><div class="tb-grid two">${ph[0]}${ph[1]}</div>${btn}</div>`; }).join('')}</div>
        ${holeChips.length ? `<div class="chips">${holeChips.join('')}</div>` : ''}
      </section>


      ${(() => { const t = L.teamPoints(g).tot, d = Math.abs(t[0] - t[1]), k = t[0] > t[1] ? 0 : 1, o = 1 - k;
        const pts = `<div class="lb-pts"><span class="tc1">Bleus <b>${t[1]}</b></span><span class="tc0">Rouges <b>${t[0]}</b></span></div>`;
        if (t[0] === t[1]) return `<div class="leader-box even"><span>Meneur ${info('meneurs')}</span><div><b>Égalité</b><small>0 point net d’écart</small></div>${pts}</div>`;
        const { parts, tot } = leaderMoney(g);
        return `<div class="leader-box t${k}"><span>Meneur ${info('meneurs')}</span><div><b class="tc${k}">${L.TEAMS[k]}</b><small>+${d} point${d > 1 ? 's' : ''} net${d > 1 ? 's' : ''}</small></div>${pts}
          <div class="lb-money"><span>Gain par joueur des ${L.TEAMS[k]} en ce moment</span><b class="tc${k}">${fmt$(tot)}</b></div>
          <div class="lb-detail">${parts.map(([v, l]) => `<span>${v < 0 ? '−' : '+'} ${fmt$(Math.abs(v))} <i>${l}</i></span>`).join('')}</div></div>`; })()}
      ${extrasHtml(g, h, owner)}
      ${handoffBtn(g, owner)}
      <div class="card-scroll"><table class="sc">
        <thead><tr><th>Trou</th><th>Norm.</th><th>Hcp</th>${colOrder.map(i => { const p = g.players[i]; return `<th class="pc tc${teamOf(g, i)}" title="${esc(p.name)}">${esc(ini[i])}</th>`; }).join('')}<th class="col-wide">Statut</th><th class="col-wide">Calcul</th><th class="tc0">Rouge</th><th class="tc1">Bleu</th></tr></thead>
        <tbody>${scoreRows(g, row, sumRow)}</tbody>
      </table></div>
      <button class="btn sms-btn" data-sms type="button">Texter</button>
      ${g.status === 'terminée' ? avisCard('game') + viralCard('game') : ''}
        ${owner ? `<div class="row game-actions bottom-actions">${g.status === 'terminée'
          ? '<span class="note">Partie terminée.</span><button class="btn ghost small" data-reopen type="button">Rouvrir</button>'
          : '<button class="btn small" data-finish type="button">Envoyer</button>'}
          ${S.confirmDelGame === g.id
            ? '<button class="btn small" data-delthis type="button" style="background:var(--red)">Confirmer</button><button class="btn ghost small" data-canceldelgame type="button">Annuler</button>'
            : '<button class="btn ghost small" data-askdelthis type="button">Effacer</button>'}</div>` : ''}
      <div class="legend"><span>★ responsable de la partie (il entre les scores)</span><span>${BALL} coup reçu · petit chiffre = net</span><span>Calcul : ↓ plus bas net · ↑ plus haut net · R/B équipe qui reçoit · ×2 press · ×4 reroll · S skin · O oiselet · C cabane · $ normale 3 · = résultat net</span><span>Noms à la couleur de l'équipe : <b class="tc1">Bleus</b> · <b class="tc0">Rouges</b></span><span>${g.players.map((p, i) => `<b class="tc${teamOf(g, i)}">${esc(ini[i])}</b> ${esc(p.name)}`).join(' · ')}</span><span class="narrow-only">Sous chaque trou : statut (Normal, Press, Reroll) et calcul des points</span></div>`;
  }

  function respActions(g, owner, note) {
    if (owner) return '';
    if (!(Store.mode === 'cloud' && Store.email)) return '';
    const r = g.players[g.responsable];
    return S.confirmClaim === g.id
      ? `<div class="row game-actions"><button class="btn small" data-claim type="button">Confirmer</button><button class="btn ghost small" data-cancelclaim type="button">Annuler</button></div>`
      : `<div class="row game-actions"><button class="btn ghost small light" data-askclaim type="button">Diriger</button>${note ? `<span class="note light">${r ? 'Responsable : ' + esc(r.name) + '. ' : ''}pour entrer les scores, la terminer ou l'effacer</span>` : ''}</div>`;
  }
