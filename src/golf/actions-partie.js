
  // Invitation : lien direct vers la partie, envoyé avec le menu Partager de l'iPhone
  function inviteLink(g) { return location.origin + location.pathname + '?partie=' + encodeURIComponent(g.id); } // sans « cadre »
  async function invitePlayers(g) {
    const url = inviteLink(g);
    const others = g.players.filter((p, i) => i !== g.responsable).map(p => p.name.split(' ')[0]).join(', ');
    const text = `Salut ${others} ! Suis la partie en direct (${g.course.name.replace(/^Club de golf /i, '')}) : `;
    if (navigator.share) {
      try { await navigator.share({ title: APP, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    openSheet(`<h3>Inviter un joueur</h3>
      <p class="note">Envoyez ce lien aux autres joueurs. Il ouvre directement la partie sur leur iPhone.</p>
      <input id="invUrl" type="text" readonly value="${esc(url)}">
      <div class="row"><button class="btn small" id="invCopy" type="button">Copier</button>
      <a class="btn ghost small" style="display:grid;place-items:center;text-decoration:none" href="sms:&body=${encodeURIComponent(text + url)}">Texto</a>
      <button class="btn ghost small" data-close type="button">Fermer</button></div>
      <p class="note">Code de la partie : <b class="num" style="font-size:20px;letter-spacing:.15em">${esc(g.id)}</b></p>`, sh => {
      sh.querySelector('#invCopy').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Lien copié.'); } catch (e) { const i = sh.querySelector('#invUrl'); i.select(); toast('Lien sélectionné : copiez-le.'); } };
      sh.querySelector('[data-close]').onclick = closeSheet;
    });
  }
  async function removeGame(id, g) {
    // une partie créée par un autre membre (ou avant la connexion par téléphone) : on en devient responsable, puis on l'efface
    if (g && g.ownerUid !== Store.uid) { const ng = JSON.parse(JSON.stringify(g)); ng.ownerUid = Store.uid; await Store.saveGame(ng); }
    await Store.deleteGame(id);
    // Effacée pour vrai : ni l'Accueil, ni la bande « Carte de pointage », ni Ronde ne la proposent encore (Banc d'essai M6c, 24 décembre 2026)
    oublierPartie(id);
  }
  function oublierPartie(id) {
    if (S.historyList) S.historyList = S.historyList.filter(x => x.id !== id);
    if (S.game && S.game.id === id) S.game = null;
    if (ls.get('pelland.lastGame', null) === id) { ls.set('pelland.lastGame', null); ls.set('pelland.lastGameInfo', null); }
  }
  function openGame(id) {
    if (S.unwatch) S.unwatch();
    S.undo = [];
    S.view = 'game'; S.game = null; S.presence = {}; render();
    if (S.unwatchPres) S.unwatchPres();
    S.unwatchPres = Store.watchPresence(id, p => { S.presenceBlocked = p === null; S.presence = p || {}; if (S.view === 'game' && S.game) render(); });
    let first = true;
    const introuvable = () => { $('#barTitle').textContent = 'Carte de pointage'; $('#view').innerHTML = `<section class="card"><h2>Partie ${esc(id)} introuvable</h2><p class="note">Elle a peut-être été effacée. Sinon, vérifie le code avec le responsable.</p></section>`; };
    S.unwatch = Store.watchGame(id, g => {
      if (!Store.copiesAMoi()) return;   // déconnexion, ou autre compte : une lecture tardive ne doit pas réécrire la dernière partie pour le compte suivant
      if (!g) { oublierPartie(id); if (S.view === 'game') { S.game = null; render(); introuvable(); } return; }   // effacée, peut-être par quelqu'un d'autre
      const keepHole = S.game && !isOwner() ? S.game.currentHole : null;
      S.game = g; if (keepHole && !first) { /* les joueurs suivent le trou du responsable */ }
      first = false; ls.set('pelland.lastGame', id); ls.set('pelland.lastGameInfo', { id, createdAt: g.createdAt, course: g.course.name, players: g.players.map(p => p.name), hole: L.trouCourant(g) }); render();
    });
    setTimeout(() => { if (S.view === 'game' && !S.game) introuvable(); }, 6000);
  }

  // Applique des actions (responsable seulement) et enregistre.
  async function commit(actions, speak = true) {
    if (!isOwner()) return;
    const undo = actions.find(a => a.type === 'undo');
    let next, say;
    if (undo) {
      if (!S.undo.length) { say = 'Rien à annuler.'; setReply(say); speak && Voice.say(say); return; }
      next = S.undo.pop(); say = 'Dernière action annulée.';
    } else {
      S.undo.push(JSON.parse(JSON.stringify(S.game))); if (S.undo.length > 40) S.undo.shift();
      const r = L.apply(S.game, actions); next = r.game; say = r.say;
    }
    S.game = next;
    // message court : affiché en haut de la carte du trou, sur le dernier trou enregistré (pas en bulle par-dessus)
    const sc = actions.find(a => a.type === 'scores' || a.type === 'skin');
    if (sc && !undo && isAlt(next)) {
      const r = L.altHoles(next)[sc.hole];
      say = r ? `Trou ${sc.hole} · ${r.desc}` : `Trou ${sc.hole} enregistré`;
    } else if (sc && !undo) {
      const hh = sc.hole, parts = [];
      const nt = L.holeNetText(next, hh); if (nt) parts.push(`Trou ${hh} · ${nt}`); else parts.push(`Trou ${hh} enregistré`);
      if (L.cabaneTeam(next, hh) != null) parts.push('Cabane !');
      const p3 = L.describePar3(next, hh); if (p3) parts.push(p3.replace(/\.$/, ''));
      parts.push(L.totalText(next).replace(/\.$/, ''));
      say = parts.join(' · ');
    }
    const pr = isAlt(next) ? null : L.nextPrompt(next);
    S.pending = pr;
    if (sc && !undo) S.lastSaved = { gid: next.id, hole: sc.hole, text: say };
    render();
    if (!(sc && !undo)) setReply(say);
    if (speak) Voice.say(say);
    try { await Store.saveGame(next); } catch (e) { toast('Non enregistré : ' + e.message); }
  }

  // Traite une phrase (voix ou texte)
  function levenshtein(a, b) {
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  function handleSetup(text) {
    const d = S.draft || (S.draft = newDraft());
    const c = S.courses.find(x => x.id === d.courseId) || S.courses[0];
    setHeard('« ' + text + ' »');
    // terrain : « on joue au Pinegrove », « terrain Pinegrove »
    const nt = L.norm(text);
    const GENERIC = /^(club|golf|country|de|du|des|la|le|les|et|centre|parcours|terrain)$/;
    const words = nt.split(' ');
    const compact = nt.replace(/ /g, '');
    const hit = x => L.norm(x.name).split(' ').filter(w => w.length > 3 && !GENERIC.test(w))
      .some(w => nt.includes(w) || (w.length >= 6 && compact.includes(w)) || words.some(v => v.length >= 5 && L.norm(v) !== '' && levenshtein(v, w) <= 1));
    const course = S.courses.find(hit);
    let extra = '';
    if (course) { if (course.id !== d.courseId) d.courseId = course.id; extra = `Terrain : ${course.name}. `; }
    else if (/\b(terrain|on joue (au|a)|golf)\b/.test(nt)) {
      const r0 = `Je ne trouve pas ce terrain. Terrains disponibles : ${S.courses.map(x => x.name).join(', ')}. Pour un nouveau terrain, demandez-le à l'équipe du Fanion : « Demander un terrain », dans Créer une partie.`;
      setReply(r0); Voice.say(r0); return;
    }
    let rest = text;
    if (course) {
      const cw = L.norm(course.name).split(' ').filter(w => w.length > 3 && !GENERIC.test(w));
      cw.forEach(w => { rest = rest.replace(new RegExp(w.split('').join('[\\s-]*'), 'ig'), ' '); });
      rest = rest.split(/\s+/).filter(tok => { const n = L.norm(tok); return !n || !cw.some(w => n === w || (n.length >= 5 && levenshtein(n, w) <= 1)); }).join(' ')
        .replace(/\b(on joue|terrain|au club|club de golf|au golf)\b/gi, ' ');
    }
    const r = L.parseSetup(rest, d, course || c, S.players.map(p => p.name));
    if (r.create) { $('#create').onclick(); return; }
    S.draft = Object.assign(d, r.draft);
    render();
    let reply = extra + (r.understood ? r.said : (extra ? '' : 'Je n\'ai pas compris. Exemple : « François 12,4, Marc 8,1 ».'));
    if (r.understood || extra) {
      if (r.missing.length) reply += ` Il manque ${r.missing.slice(0, 2).join(' et ')}.`;
      else if (!S.draft.teamMode && /qui joue avec qui/.test(r.said)) { /* on attend la réponse */ }
      else if (!S.draft.teamMode) { const pv = draftPreview(S.draft); reply += ' ' + teamQuestion(S.draft, pv.ps); }
      else reply += ' Tout est prêt. Dites « Créer la partie ».';
    }
    setReply(reply); Voice.say(reply);
  }

  // ---------- Pointage vocal, étape 1 (demande de Francois, 5 décembre 2026) : relecture avant d'enregistrer ----------
  // Les scores dictés (ou écrits dans la barre) vont dans un brouillon du trou : Le Fanion les relit à l'écran et
  // attend « Oui » (ou Confirmer). « Daniel, c'était quatre » corrige le brouillon ; « Annule » le ferme sans rien
  // enregistrer. La saisie à la main sur la carte ne change pas. Le brouillon passe ensuite par commit(), le même
  // chemin que la saisie manuelle ; il est vidé avant l'enregistrement, donc un deuxième « Oui » n'a aucun effet.
  function brouillonTrou(actions, text) {
    const g = S.game, sc = actions.find(a => a.type === 'scores'), autres = actions.filter(a => a !== sc);
    const b0 = S.brouillon && S.brouillon.gid === g.id ? S.brouillon : null;
    // Une correction sans « trou N » vise le trou du brouillon
    const hole = b0 && !/\btrou\b/.test(L.norm(text)) ? b0.hole : sc.hole;
    const b = b0 && b0.hole === hole ? b0 : { gid: g.id, hole, scores: {}, autres: [] };
    Object.assign(b.scores, sc.scores); b.autres = [...b.autres, ...autres];
    S.brouillon = b; montrerBrouillon();
  }
  function montrerBrouillon() {
    const b = S.brouillon, g = S.game; if (!b || !g) return;
    const manque = g.players.filter((p, i) => b.scores[i] == null).map(p => p.name), par = i => L.holeInfo(g, b.hole, i).par;
    const ecart = (v, i) => { const d = v - par(i); return d === 0 ? 'normale' : d === -1 ? 'oiselet' : d === 1 ? 'bogey' : d === 2 ? 'double' : d <= -2 ? (v === 1 ? 'trou d’un coup' : 'aigle') : '+' + d; };
    openSheet(`<span class="regle-n">Confirmation</span><h3>Trou ${b.hole} · normale ${par(0)}</h3>
      <ul class="br-liste">${g.players.map((p, i) => `<li class="${b.scores[i] == null ? 'manque' : ''}"><span>${esc(p.name)}</span><b>${b.scores[i] == null ? '?' : b.scores[i]}</b><small>${b.scores[i] == null ? 'à dire' : esc(ecart(b.scores[i], i))}</small></li>`).join('')}</ul>
      ${manque.length ? `<p class="note br-manque">Il manque : ${esc(manque.join(', '))}. Dites-le, ou confirmez seulement ceux-ci.</p>` : ''}
      <p class="note">Dites « Oui » pour enregistrer. Pour corriger : « Daniel, c’était quatre ». « Annule » ferme sans rien enregistrer.</p>
      <div class="row br-boutons"><button class="btn" type="button" id="brOk">Confirmer</button><button class="btn ghost" type="button" id="brMic">🎤 Parler</button><button class="btn ghost" type="button" id="brNon">Annuler</button></div>`, sh => {
      sh.querySelector('#brOk').onclick = confirmerBrouillon;
      sh.querySelector('#brNon').onclick = annulerBrouillon;
      sh.querySelector('#brMic').onclick = () => Voice.ptt();
    });
    setHeard(`Trou ${b.hole} : à confirmer.`);
    // Samuel relit à voix haute : les scores, qui manque, puis « C'est bon ? »
    const lu = g.players.map((p, i) => b.scores[i] == null ? null : `${p.name.split(' ')[0]} ${b.scores[i]}`).filter(Boolean).join(', ');
    Voice.parler(`Trou ${b.hole}. ${lu}.${manque.length ? ` Il manque ${manque.map(n => n.split(' ')[0]).join(' et ')}.` : ''} C’est bon ?`);
  }
  async function confirmerBrouillon() {
    const b = S.brouillon; if (!b || !S.game || b.gid !== S.game.id) return;
    S.brouillon = null; closeSheet();
    await commit([{ type: 'scores', hole: b.hole, scores: b.scores }, ...b.autres]);
    Voice.parler(`Trou ${b.hole} enregistré.`);
  }
  function annulerBrouillon() { S.brouillon = null; closeSheet(); setHeard('Saisie annulée : rien n’est enregistré.'); Voice.parler('Annulé.'); }

  function handle(text) {
    if (S.view === 'setup') return handleSetup(text);
    if (!S.game) return;
    setHeard('« ' + text + ' »');
    // Un brouillon attend : « oui » l'enregistre, « annule » le ferme ; le reste le complète ou le corrige (plus bas)
    if (S.brouillon && S.brouillon.gid === S.game.id && isOwner()) {
      const n = L.norm(text);
      if (/^(oui|ouais|ouai|ok|okay|c est bon|cest bon|confirme|confirmer|parfait|exact|enregistre|enregistrer|go)\b/.test(n)) return confirmerBrouillon();
      if (/^(annule|annuler|non annule|laisse faire|oublie)\b/.test(n)) return annulerBrouillon();
    }
    // Réponse « oui » / « non » à la question en attente (press, reroll, skin)
    // Pendant une relecture, la voix complète ou corrige le brouillon : les questions (press, reroll, skin) attendent
    const pend = isOwner() && !(S.brouillon && S.brouillon.gid === S.game.id) && L.nextPrompt(S.game);
    if (pend) {
      const n = L.norm(text);
      const yes = /^(oui|ouais|ouai|yes|ok|exact|oui oui|affirmatif)\b/.test(n);
      const no = /^(non|nan|no|pas|aucun|aucune|negatif)\b/.test(n) && !/\bpas de (skin|press|reroll)\b/.test(n) || /^non\b/.test(n);
      const who = n.split(' ').map(w => L.matchPlayer(w, S.game.players.map(p => p.name))).filter(i => i >= 0);
      // « équipe 2 » ou un prénom en réponse à la question de la skin
      if (pend.type === 'skin' && !yes && !no && !/\b(qui|combien|quel|quelle|ou en)\b/.test(n)) {
        const tt = /^(?:skin\s+)?(?:pour\s+)?(?:les\s+|l\s+)?(?:equipe\s+)?(1|un|une|2|deux|rouges?|bleu(?:e|s|es)?)$/.test(n) ? L.teamFromText(/^\D*(1|un|une|2|deux)$/.test(n) ? 'equipe ' + n.split(' ').pop() : n) : null;
        const team = tt != null ? tt : (who.length === 1 && !/\d/.test(n)) ? L.getTeams(S.game).findIndex(x => x.includes(who[0])) : null;
        if (team != null) return commit([{ type: 'skin', hole: pend.hole, team, player: tt == null && who.length === 1 ? who[0] : null }]);
      }
      if (yes || no) {
        if (pend.type === 'press') return commit(yes ? (who.length ? who : [null]).map(p => ({ type: 'press', hole: pend.hole, player: p })) : [{ type: 'nopress', hole: pend.hole }]);
        if (pend.type === 'reroll') return commit([{ type: 'reroll', hole: pend.hole, on: !!yes }]);
        if (pend.type === 'skin') {
          if (no) return commit([{ type: 'skin', hole: pend.hole, team: -1 }]);
          const tt = L.teamFromText(n);
          const team = tt != null ? tt : who.length ? L.getTeams(S.game).findIndex(x => x.includes(who[0])) : null;
          if (team == null) { const q = 'Quelle équipe ? Rouges ou Bleus ?'; setReply(q); Voice.say(q); return; }
          return commit([{ type: 'skin', hole: pend.hole, team }]);
        }
      }
    }
    const r = L.parse(text, S.game, { isResponsable: isOwner() });
    if (r.kind === 'command' && isOwner() && r.actions.some(a => a.type === 'scores') && !r.actions.some(a => a.type === 'undo')) return brouillonTrou(r.actions, text);
    if (r.kind === 'command') return commit(r.actions);
    let reply;
    if (r.kind === 'question') reply = L.answer(r.q, S.game);
    else reply = isOwner() ? 'Je n\'ai pas compris. Exemple : « Trou 3, Marc 4, Luc 5 ».' : 'Je n\'ai pas compris. Exemple : « Qui a des coups au 7 ? »';
    setReply(reply); Voice.say(reply);
  }
