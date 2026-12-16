  // Renommer le groupe (Francois, 16 décembre 2026) : le crayon à côté du nom, dans Mes joueurs
  function renommerGroupe() {
    openSheet(`<h3>Nom du groupe</h3>
          <label>Nom<input id="gnIn" type="text" autocapitalize="sentences" value="${esc(groupName())}"></label>
          <p class="note">Le nom de ta gang paraît dans l’app et dans les invitations envoyées à tes joueurs.</p>
          <div class="row"><button class="btn small" id="gnSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
        sh.querySelector('[data-close]').onclick = closeSheet;
        sh.querySelector('#gnSave').onclick = async () => {
          const nm = sh.querySelector('#gnIn').value.trim().replace(/\s+/g, ' ');
          if (!nm) return toast('Écris un nom.');
          try { await Store.saveGroup({ ...curGroup(), name: nm }); S.groups = await Store.listGroups(); closeSheet(); toast('Nom du groupe modifié.'); render(); }
          catch (e) { toast('Impossible : ' + e.message); }
        };
        setTimeout(() => { const i = sh.querySelector('#gnIn'); if (i) { i.focus(); i.select(); } }, 50);
      });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-renommer-groupe]'); if (b) { e.preventDefault(); renommerGroupe(); } });
  // Interactions des écrans du golf
  Object.assign(bind, {
    jeux(v) {
      commonNav(v);
      const jn = v.querySelector('[data-jnew]'); if (jn) jn.onclick = () => askNewGame();
      v.querySelectorAll('[data-jedit]').forEach(b => b.onclick = () => go('jeuEdit', { editJeu: JSON.parse(JSON.stringify(S.jeux.find(j => j.id === b.dataset.jedit))) }));
      v.querySelectorAll('[data-jdel]').forEach(b => b.onclick = async () => {
        if (S.confirmDelJ !== b.dataset.jdel) { S.confirmDelJ = b.dataset.jdel; return render(); }
        const list = S.jeux.filter(j => j.id !== b.dataset.jdel);
        try { await Store.saveJeux(list); S.jeux = list; S.confirmDelJ = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
    },
    jeuEdit(v) {
      commonNav(v);
      const j = S.editJeu, sync = () => v.querySelectorAll('[data-jf]').forEach(i => { j[i.dataset.jf] = i.dataset.jf === 'name' || i.dataset.jf === 'ranks' ? i.value : i.value.replace(',', '.'); });
      v.querySelectorAll('[data-jf]').forEach(i => i.oninput = () => { sync(); const u = $('#jSum'); if (u) u.innerHTML = persoLines(j).map(r => `<li>${esc(r)}</li>`).join(''); });
      v.querySelectorAll('[data-jhcp]').forEach(b => b.onclick = () => { sync(); j.hcp = b.dataset.jhcp; render(); });
      v.querySelectorAll('[data-jmode]').forEach(b => b.onclick = () => { sync(); j.mode = b.dataset.jmode; render(); });
      $('#jSave').onclick = async () => {
        sync();
        if (!String(j.name).trim()) return toast('Donnez un nom au jeu.');
        ['low', 'high', 'team', 'birdie', 'stake', 'skin', 'pp'].forEach(k => { j[k] = Number(j[k]) || 0; });
        if (j.mode === 'equipes' ? !(j.low || j.high || j.team || j.birdie) : !(String(j.ranks).trim() || j.birdie || j.skin)) return toast('Choisissez au moins une façon de gagner des points.');
        const out = { ...j, name: String(j.name).trim(), id: j.id || 'j' + Date.now().toString(36) };
        const list = (S.jeux || []).filter(x => x.id !== out.id).concat([out]);
        try { await Store.saveJeux(list); S.jeux = list; S.editJeu = null; go('jeux'); } catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
    },
    quatuors(v) {
      commonNav(v);
      const f = S.newOffre;
      const on = $('#oNew'); if (on) on.onclick = () => { const dl = new Date(Date.now() + 3 * 864e5); S.newOffre = { course: (S.courses[0] || {}).name || '', dates: [''], deadline: dl.toISOString().slice(0, 10) }; render(); };
      if (f) {
        const syncO = () => { f.place = $('#oPlace').value.trim(); f.course = $('#oCourse').value; f.deadline = $('#oDeadline').value; v.querySelectorAll('[data-od]').forEach(i => { f.dates[+i.dataset.od] = i.value; }); };
        $('#oAddDate').onclick = () => { syncO(); f.dates.push(''); render(); };
        v.querySelectorAll('[data-odx]').forEach(b => b.onclick = () => { syncO(); f.dates.splice(+b.dataset.odx, 1); if (!f.dates.length) f.dates.push(''); render(); });
        $('#oCancel').onclick = () => { S.newOffre = null; render(); };
        $('#oSend').onclick = async () => {
          syncO();
          const dates = f.dates.filter(Boolean).map(x => new Date(x).getTime()).filter(x => !isNaN(x)).sort((a, b) => a - b);
          if (!dates.length) return toast('Ajoutez au moins une date.');
          if (!f.deadline) return toast('Choisissez la date butoir.');
          const o = { id: Date.now().toString(36), course: f.course, place: f.place || '', dates, deadline: new Date(f.deadline + 'T23:59:59').getTime(), by: ls.get('pelland.me', '') || '', groupId: Store.gid, createdAt: Date.now() };
          try { await Store.saveOffre(o); S.offres = [o].concat(S.offres || []); S.newOffre = null; markStep('offre'); render(); offreSms(o);
            Push.notify({ title: 'Nouvelles dates – ' + o.course.replace(/^Club de golf /i, ''), body: `Indiquez vos disponibilités avant le ${fmtDay(o.deadline)}.`, url: './?offre=' + o.id, tag: 'offre-' + o.id }); }
          catch (e) { toast('Enregistrement impossible : ' + e.message); }
        };
      }
      v.querySelectorAll('[data-osms]').forEach(b => b.onclick = () => offreSms(S.offres.find(o => o.id === b.dataset.osms)));
      v.querySelectorAll('[data-orem]').forEach(b => b.onclick = () => reminderSheet(S.offres.find(o => o.id === b.dataset.orem)));
      v.querySelectorAll('[data-odel]').forEach(b => b.onclick = async () => {
        if (S.confirmDelO !== b.dataset.odel) { S.confirmDelO = b.dataset.odel; return render(); }
        try { await Store.deleteOffre(b.dataset.odel); S.offres = S.offres.filter(o => o.id !== b.dataset.odel); S.confirmDelO = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
      v.querySelectorAll('[data-oauto]').forEach(b => b.onclick = () => { const [id, dt] = b.dataset.oauto.split('|'); autoQuatuorsSheet(S.offres.find(x => x.id === id), +dt); });
      v.querySelectorAll('[data-oquat]').forEach(b => b.onclick = () => {
        const key = b.dataset.oquat, x = offreDates().find(y => y.key === key), d = newDraft();
        d.offre = key; void x;
        go('setup', { draft: d });
      });
      const nq = S.newQuat;
      v.querySelectorAll('[data-qp]').forEach(sl => sl.onchange = e => { nq.players[+sl.dataset.qp] = e.target.value; render(); });
      const qs = $('#qsave'); if (qs) qs.onclick = async () => {
        if (nq.players.some(x => !x)) return toast('Choisissez les 4 joueurs.');
        const list = (S.quatuors || []).concat([{ id: 'q' + Date.now().toString(36), name: nq.name, players: nq.players.slice() }]);
        try { await Store.saveQuatuors(list); S.quatuors = list; S.newQuat = null; render(); } catch (e) { toast('Enregistrement impossible : ' + e.message); }
      };
      v.querySelectorAll('[data-qrem]').forEach(b => b.onclick = () => {
        const x = S.quatuors.find(q => q.id === b.dataset.qrem), me = L.norm(ls.get('pelland.me', '') || '');
        const ps = (S.players || []).filter(p => L.norm(p.name) !== me && x.players.some(n => L.norm(n) === L.norm(p.name)));
        const txt = `Rappel : ${x.name ? 'on joue à ' + x.name.replace(/ – groupe \d+$/, '') : x.date ? 'on joue ' + fmtDate(x.date) : 'partie à venir'}. Ton groupe : ${x.players.join(', ')}. À bientôt sur le terrain !`;
        openSheet(`<h3>Rappel au foursome</h3><p class="note">${esc(x.players.join(', '))}</p><label>Message<textarea id="qrMsg" rows="4">${esc(txt)}</textarea></label>
          ${ps.some(p => !p.phone) ? `<p class="warn" style="margin:6px 0">Pas de numéro pour ${esc(ps.filter(p => !p.phone).map(p => p.name).join(', '))}.</p>` : ''}
          <div class="row"><button class="btn small" id="qrGo" type="button" ${ps.some(p => p.phone) ? '' : 'disabled'}>Envoyer le texto (${ps.filter(p => p.phone).length})</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#qrGo').onclick = () => { const t = sh.querySelector('#qrMsg').value; closeSheet(); openSms(ps.filter(p => p.phone).map(p => p.phone), t); };
        });
      });
      v.querySelectorAll('[data-qplay]').forEach(b => b.onclick = () => { const x = S.quatuors.find(q => q.id === b.dataset.qplay); go('setup', { draft: draftFromQuatuor(x) }); });
      v.querySelectorAll('[data-qask]').forEach(b => b.onclick = () => { S.confirmDelQ = b.dataset.qask; render(); });
      v.querySelectorAll('[data-qcancel]').forEach(b => b.onclick = () => { S.confirmDelQ = null; render(); });
      v.querySelectorAll('[data-qdel]').forEach(b => b.onclick = async () => {
        const list = S.quatuors.filter(q => q.id !== b.dataset.qdel);
        try { await Store.saveQuatuors(list); S.quatuors = list; S.confirmDelQ = null; render(); } catch (e) { toast('Retrait impossible : ' + e.message); }
      });
    },
    home(v) {
      commonNav(v); const lo = $('#logout'); if (lo) lo.onclick = () => Store.logout();
      // Le Fanion : la visite de Samuel (leo.js, SPORT.visiteJoueur) remplace l’ancien écran « Bienvenue dans la gang » (4 décembre 2026)
      rememberCurrent();
      const rg = $('#renameGroup'); if (rg) rg.onclick = renommerGroupe;
    },
    join(v) {
      $('#joinBtn').onclick = () => { const code = $('#code').value.trim().toUpperCase(); if (code) openGame(code); };
      $('#code').onkeydown = e => { if (e.key === 'Enter') $('#joinBtn').click(); };
    },
    live(v) { bind.history(v); },
    history(v) {
      commonNav(v);
      v.querySelectorAll('[data-askdelgame]').forEach(b => b.onclick = () => { S.confirmDelGame = b.dataset.askdelgame; render(); });
      v.querySelectorAll('[data-canceldelgame]').forEach(b => b.onclick = () => { S.confirmDelGame = null; render(); });
      v.querySelectorAll('[data-delgame]').forEach(b => b.onclick = async () => {
        try { await removeGame(b.dataset.delgame, S.historyList.find(x => x.id === b.dataset.delgame)); S.historyList = S.historyList.filter(x => x.id !== b.dataset.delgame); S.confirmDelGame = null; render(); }
        catch (e) { toast('Effacement impossible : ' + e.message); }
      });
    },
    setup(v) {
      commonNav(v);
      const d = S.draft;
      const refresh = () => {
        $('#pv').innerHTML = previewHtml(d);
        const m = manqueTout(d);
        $('#missingNote').textContent = m.length ? 'Il manque ' + m.join(', ') + '.' : '';
        $('#create').disabled = m.length > 0;
      };
      if ($('#course')) $('#course').onchange = e => { d.courseId = e.target.value; render(); };
      v.querySelectorAll('[data-sgroups]').forEach(b => b.onclick = async () => {
        const [oid, dt] = d.offre.split('|'), o = (S.offres || []).find(x => x.id === oid); if (!o) return;
        await autoQuatuorsSheet(o, +dt, g => {
          d.players.forEach((p, i) => { p.name = g[i] || ''; p.custom = false; });
          const me = L.norm(ls.get('pelland.me', '') || ''), r = g.findIndex(n => L.norm(n) === me); if (r >= 0) d.responsable = r;
          render(); toast('Groupe choisi : entrez les index.');
        });
        if (b.dataset.sgroups === 'hasard') { const h = document.querySelector('#sheet [data-gmode="hasard"]'); if (h) h.click(); }
      });
      v.querySelectorAll('[data-np-vue]').forEach(b => b.onclick = () => { d.vueNon = b.dataset.npVue === 'non'; render(); });
      v.querySelectorAll('[data-src]').forEach(b => b.onclick = () => { d.src = b.dataset.src; if (d.src === 'libre') d.offre = null; render(); });
      const op = $('#offPick'); if (op) op.onchange = e => { d.offre = e.target.value || null;
        if (d.offre) { const x = offreDates().find(y => y.key === d.offre), ok = (x ? x.names : []).map(L.norm); d.players.forEach(p => { if (p.name && !ok.includes(L.norm(p.name))) { p.name = ''; p.custom = false; } }); }
        render(); };
      const qp = $('#quatPick'); if (qp) qp.onchange = e => { const x = S.quatuors.find(q => q.id === e.target.value); if (!x) return;
        const nd = draftFromQuatuor(x); nd.courseId = d.courseId; nd.mode = d.mode; nd.stake = d.stake; nd.leadChangeValue = d.leadChangeValue; nd.perPoint = d.perPoint; nd.par3Value = d.par3Value; S.draft = nd; render(); };
      d.players.forEach((p, i) => {
        const ps = $('#ps' + i);
        if (ps) ps.onchange = e => {
          const v = e.target.value;
          if (v === '__other') { p.custom = true; p.name = ''; }
          else { p.custom = false; p.name = v; const fj = (S.players || []).find(x => x.name === v), h = fj ? hcpJoueur(fj) : ''; if (h) p.index = h.replace('.', ','); }   // l'index vient du profil du joueur
          render();
          if (v === '__other') setTimeout(() => $('#pn' + i) && $('#pn' + i).focus(), 50);
        };
        if (!$('#pn' + i)) { if ($('#pi' + i)) $('#pi' + i).oninput = e => { p.index = e.target.value; refresh(); }; return; }
        $('#pn' + i).oninput = e => { p.name = e.target.value; d.players.forEach((_, j) => { const dl = $('#playerList' + j); if (dl && j !== i) dl.innerHTML = listOptions(d, j); }); refresh(); };
        $('#pn' + i).onchange = e => {
          const n = L.norm(e.target.value);
          const fj = n ? (S.players || []).find(x => L.norm(x.name) === n) : null, h = fj ? hcpJoueur(fj) : ''; if (h) { p.index = h.replace('.', ','); if ($('#pi' + i)) $('#pi' + i).value = p.index; refresh(); }
          if (n && d.players.some((q, j) => j !== i && L.norm(q.name || '') === n)) {
            toast(`${e.target.value.trim()} est déjà choisi.`); p.name = ''; e.target.value = ''; refresh();
            d.players.forEach((_, j) => { const dl = $('#playerList' + j); if (dl) dl.innerHTML = listOptions(d, j); });
          }
        };
        if ($('#pi' + i)) $('#pi' + i).oninput = e => { p.index = e.target.value; refresh(); };
      });
      const rs = $('#respSel'); if (rs) { if (!filledIdx(d).includes(d.responsable)) d.responsable = +rs.value; rs.onchange = () => { d.responsable = +rs.value; if (d.groupes) d.groupes[d.gi || 0].responsable = d.responsable; refresh(); }; }
      // Foursomes : en modifier un autre (le foursome ouvert est gardé), en ajouter un
      v.querySelectorAll('[data-fs-actif]').forEach(b => b.onclick = () => { garderFoursome(d); d.gi = +b.dataset.fsActif; const g = d.groupes[d.gi]; d.players = g.players; d.responsable = g.responsable || 0; render(); });
      // Bouton Foursomes : Samuel propose le nombre de foursomes, on accepte ou on change
      // Puis on choisit comment les former (demande de Francois, 3 décembre 2026) : manuel, aléatoire ou intelligent
      // (intelligent : selon les parties jouées depuis le 1er janvier, pour que tout le monde joue avec tout le monde)
      if (v.querySelector('[data-np-fs]')) v.querySelector('[data-np-fs]').onclick = async () => {
        const nb = joueursPlaces(d).length, prop = foursomesProposes(nb), mini = Math.max(1, Math.ceil(nb / 4)), maxi = Math.max(1, Math.floor(nb / 2));
        let jeux = S.historyList || []; try { jeux = await Store.listGames(); } catch (e) { }
        const pc = pairAnnee(jeux), nJeux = jeux.filter(g => (g.createdAt || 0) >= new Date(new Date().getFullYear(), 0, 1).getTime()).length;
        let mode = '';
        const tailles = k => { const b = Math.floor(nb / k), p = nb % k; return Array.from({ length: k }, (_, i) => b + (i < p ? 1 : 0)).join(' + '); };
        const MODES = [['manuel', 'Manuel', 'Je place chaque joueur'], ['hasard', 'Aléatoire', 'Tirage au hasard'], ['intelligent', 'Intelligent', 'Tout le monde joue avec tout le monde']];
        const dessin = k => `<h3>Les foursomes</h3><div class="samuel-prop"><img src="samuel.webp" alt="" width="40" height="40"><p><b>Samuel propose ${prop} foursome${prop > 1 ? 's' : ''}</b> : ${nb} joueur${nb > 1 ? 's ont' : ' a'} dit oui, ${nb ? tailles(prop) + ' joueurs' : 'personne pour l’instant'}.</p></div>
          <label>Nombre de foursomes<input id="npFsNb" type="number" inputmode="numeric" min="${mini}" max="${maxi}" value="${k}"></label>
          <p class="note" id="npFsTailles">${nb ? tailles(k) + ' joueurs' : ''}</p>
          <div class="lbl">Comment les former ?</div>
          <div class="seg fs-mode">${MODES.map(([m, t, st]) => `<button type="button" data-npfs-mode="${m}" aria-pressed="${mode === m}"><b>${t}</b><small>${st}</small></button>`).join('')}</div>
          ${mode === 'intelligent' ? `<p class="note">Samuel regarde les ${nJeux} partie${nJeux > 1 ? 's' : ''} jouée${nJeux > 1 ? 's' : ''} depuis le 1<sup>er</sup> janvier et réunit le moins possible ceux qui ont déjà joué ensemble.</p>` : mode === 'manuel' ? '<p class="note">Les foursomes sont créés dans l’ordre des joueurs ; vous changez ensuite les noms dans chaque foursome.</p>' : ''}
          <div class="row"><button class="btn" type="button" data-npfs-ok ${mode ? '' : 'disabled'}>Former ${k} foursome${k > 1 ? 's' : ''}</button><button class="btn ghost small" type="button" data-npfs-annuler>Annuler</button></div>`;
        const ouvrir = k => openSheet(dessin(k), sh => {
          const inp = sh.querySelector('#npFsNb'), lu = () => Math.max(mini, Math.min(maxi, parseInt(inp.value, 10) || prop));
          inp.onchange = () => ouvrir(lu());
          sh.querySelectorAll('[data-npfs-mode]').forEach(b => b.onclick = () => { mode = b.dataset.npfsMode; ouvrir(lu()); });
          sh.querySelector('[data-npfs-ok]').onclick = () => {
            if (!mode) return; const k2 = lu(), noms = joueursPlaces(d).map(p => p.name);
            const ordre = mode === 'manuel' ? null : groupesDeparts(noms, k2, mode === 'hasard' ? null : pc).groups.flat();
            regrouper(d, 4, k2, ordre); closeSheet(); render();
          };
          sh.querySelector('[data-npfs-annuler]').onclick = closeSheet;
        });
        ouvrir(prop);
      };
      v.querySelectorAll('[data-fs-taille]').forEach(b => b.onclick = () => { regrouper(d, +b.dataset.fsTaille); render(); });
      v.querySelectorAll('[data-fs-ajout]').forEach(b => b.onclick = () => { garderFoursome(d); const t = (d.players[0] || {}).tee || 'II'; d.groupes.push({ players: [0, 1, 2, 3].map(() => ({ name: '', index: '', tee: t })), responsable: 0 }); d.gi = d.groupes.length - 1; d.players = d.groupes[d.gi].players; d.responsable = 0; render(); });
      v.querySelectorAll('[data-tmode]').forEach(b => b.onclick = () => {
        d.teamMode = b.dataset.tmode;
        if (d.teamMode === 'manual' && !d.teams) d.teams = [[0, 1], [2, 3]];
        render();
      });
      const pt = $('#partner'); if (pt) pt.onchange = () => { const j = +pt.value; d.teams = [[0, j], [1, 2, 3].filter(i => i !== j)]; refresh(); };
      v.querySelectorAll('[data-game]').forEach(b => b.onclick = () => { const was = d.format; d.format = b.dataset.game; if (hcpRegle(d.format) !== 'choix') d.mode = 'bas'; const jj = jeuOf(d.format); if (jj && jj.pp) d.perPoint = String(jj.pp);
        // Vegas : les points montent vite, on propose 0,25 $ le point (sauf si un montant a déjà été choisi)
        if (d.format === 'vegas' && was !== 'vegas' && (d.perPoint === '1' || !d.perPoint)) d.perPoint = '0.25'; else if (was === 'vegas' && d.format !== 'vegas' && d.perPoint === '0.25') d.perPoint = '1';
        if (d.format === 'match' && was !== 'match' && (d.perPoint === '1' || !d.perPoint)) d.perPoint = '10'; else if (was === 'match' && d.format !== 'match' && d.perPoint === '10') d.perPoint = '1';
        render(); });
      // Tertres : les joueurs choisissent (en répondant Oui) ou l'organisateur choisit pour eux
      v.querySelectorAll('[data-np-tmode]').forEach(b => b.onclick = () => { d.tertreMode = b.dataset.npTmode; render(); });
      v.querySelectorAll('[data-np-tee]').forEach(b => b.onclick = () => { d.teeTous = b.dataset.npTee; garderFoursome(d); (d.groupes ? d.groupes.flatMap(g => g.players) : d.players).forEach(p => { p.tee = d.teeTous; }); render(); });
      // Un tertre par joueur
      // Index d'un joueur sans index dans son compte (carte Tertre et index)
      v.querySelectorAll('[data-np-pidx]').forEach(inp => { const [k, i] = inp.dataset.npPidx.split('|').map(Number), pl = () => k < 0 || k === (d.gi || 0) ? d.players : d.groupes[k].players;
        inp.oninput = () => { const p = pl()[i]; if (p) { p.index = inp.value; inp.classList.toggle('vide', !inp.value.trim()); refresh(); } }; });
      v.querySelectorAll('[data-np-ptee]').forEach(s => s.onchange = () => { const [k, i] = s.dataset.npPtee.split('|').map(Number), pl = k < 0 || k === (d.gi || 0) ? d.players : d.groupes[k].players; if (pl[i]) { pl[i].tee = s.value; (d.teesManuels = d.teesManuels || {})[L.norm(pl[i].name)] = s.value; } render(); });
      v.querySelectorAll('[data-np-teesans]').forEach(b => b.onclick = () => { d.teeSans = b.dataset.npTeesans; render(); });
      v.querySelectorAll('[data-sansjeu]').forEach(b => b.onclick = () => { d.sansJeu = b.dataset.sansjeu === '1'; d.mode = d.sansJeu ? 'full' : 'bas'; /* Pas de jeu : le net avec le handicap complet de chacun */ render(); });
      v.querySelectorAll('[data-holes]').forEach(b => b.onclick = () => { d.holes = b.dataset.holes; render(); });
      v.querySelectorAll('[data-count]').forEach(b => b.onclick = () => {
        const n = +b.dataset.count; if (n === (d.count || 4)) return;
        d.count = n;
        if (n === 3) d.players = d.players.slice(0, 3); else while (d.players.length < 4) d.players.push({ name: '', index: '', tee: d.players[0].tee });
        if (d.responsable >= n) d.responsable = 0; render();
      });
      v.querySelectorAll('[data-extra-on]').forEach(c => c.onchange = () => { d['x' + c.dataset.extraOn] = c.checked; });
      v.querySelectorAll('[data-extra-val]').forEach(i => { i.oninput = e => { d['x' + i.dataset.extraVal + 'V'] = e.target.value; }; i.onblur = e => { e.target.value = fmtIn(e.target.value); }; });
      ['stake', 'lcv', 'ppt', 'p3v'].forEach(id => { const el = $('#' + id), key = { stake: 'stake', lcv: 'leadChangeValue', ppt: 'perPoint', p3v: 'par3Value' }[id]; if (!el) return;
        el.oninput = e => { d[key] = e.target.value; };
        el.onblur = e => { e.target.value = fmtIn(e.target.value); d[key] = e.target.value; };
        el.onfocus = e => { e.target.select(); }; });
      v.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { d.mode = b.dataset.mode; v.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); refresh(); });
      // Une partie par foursome (partie préparée depuis Organiser : tous les foursomes de la date), sinon une seule
      // ancienId : la carte existe déjà (Modifier la carte) ; on la met à jour en gardant ses scores
      const creerUne = async (dd, ancienId) => {
        if (dd.sansJeu) dd.mode = 'full'; const pv = draftPreview(dd);
        syncCount(dd); const fmtG = gamesFor(dd.count).includes(dd.format) ? dd.format : gamesFor(dd.count)[0], rIdx = filledIdx(dd).indexOf(dd.responsable);
        // Pas de jeu : le pointage seulement (un jeu maison chacun pour soi, sans points ni argent)
        const jeu = dd.sansJeu ? { id: 'sansjeu', name: 'Pas de jeu', mode: 'solo', ranks: '', birdie: 0, skin: 0 } : jeuOf(fmtG), neuf = dd.sansJeu || !teamGame(fmtG, dd.count);
        if (dd.sansJeu) { dd.mode = 'full'; dd.stake = ''; dd.perPoint = '0'; dd.leadChangeValue = ''; dd.xsnake = dd.xjunk = dd.xbbb = false; }
        let ancien = null; if (ancienId) { try { ancien = await Store.getGame(ancienId); } catch (e) { } }
        const id = ancien ? ancien.id : await Store.newCode();
        const g = { id, createdAt: Date.now(), ownerUid: Store.uid, course: pv.c, courseId: pv.c.id, mode: dd.mode, responsable: rIdx >= 0 ? rIdx : 0,
          format: jeu ? 'perso' : fmtG, custom: jeu ? JSON.parse(JSON.stringify(jeu)) : null, players: pv.ps, teams: neuf ? null : draftTeams(dd, pv.ps), teamMode: neuf ? null : (dd.teamMode || 'auto'), stake: money(dd.stake), leadChangeValue: money(dd.leadChangeValue), perPoint: String(dd.perPoint || '').trim() === '' ? 1 : money(dd.perPoint), par3Value: String(dd.par3Value ?? '').trim() === '' ? 5 : money(dd.par3Value), currentHole: dd.holes === 'back' ? 10 : 1, firstHole: dd.holes === 'back' ? 10 : 1, lastHole: dd.holes === 'front' ? 9 : 18, scores: {}, events: {}, status: 'en cours', ...(dd.voyage ? { voyage: { id: dd.voyage.id, nom: dd.voyage.nom, jour: dd.voyage.jour } } : {}), extras: { snake: dd.xsnake ? (money(dd.xsnakeV) || 1) : 0, junk: dd.xjunk ? (money(dd.xjunkV) || 1) : 0, bbb: dd.xbbb ? (money(dd.xbbbV) || 1) : 0 } };
        if (ancien) {
          // Les scores suivent chaque joueur (par son nom), même si l'ordre change
          const pos = g.players.map(p => ancien.players.findIndex(x => L.norm(x.name) === L.norm(p.name)));
          Object.keys(ancien.scores || {}).forEach(h => { const row = ancien.scores[h] || [], r = pos.map(o => o >= 0 && row[o] != null ? row[o] : null); if (r.some(x => x != null)) g.scores[h] = r; });
          Object.assign(g, { createdAt: ancien.createdAt || g.createdAt, ownerUid: ancien.ownerUid, events: ancien.events || {}, status: ancien.status || g.status,
            currentHole: ancien.currentHole >= g.firstHole && ancien.currentHole <= g.lastHole ? ancien.currentHole : g.currentHole });
          await Store.saveGame(g); return g;
        }
        await Store.saveGame(g); markStep('partie');
        // Responsable choisi = un autre joueur que moi : la partie lui est confiée (il la prend en l'ouvrant)
        const mi = myIdx(g); if (Store.uid && g.responsable !== mi) { g.ownerUid = ''; await Store.saveGame(g); }
        const inGame = new Set(g.players.map(p => L.norm(p.name)));
        Push.notify({ title: 'La partie commence', body: `${g.course.name} : suivez-la en direct, trou par trou.`, url: './?partie=' + id, tag: 'partie-' + id, playerIds: (S.players || []).filter(p => inGame.has(L.norm(p.name))).map(p => p.id) });
        return g;
      };
      // Préparation sur pause (gardée sur l'invitation, pour reprendre plus tard) ou effacée (demande de Francois, 3 décembre 2026)
      const brouillon = async val => { const [oid, dt] = String(d.offre).split('|'), o = (S.offres || []).find(x => x.id === oid); if (!o) return;
        const b = { ...(o.brouillons || {}) }; if (val) b[dt] = val; else delete b[dt];
        await Store.saveOffre({ id: o.id, groupId: o.groupId, brouillons: b }, true); o.brouillons = b; };
      const pz = v.querySelector('[data-np-pause]'); if (pz) pz.onclick = async () => {
        garderFoursome(d);
        try { await brouillon(JSON.parse(JSON.stringify(d))); S.draft = null; S.confirmEffPrep = false; go('quatuors'); toast('Préparation sur pause. Touche « Reprendre » pour continuer.'); }
        catch (e) { toast('Impossible : ' + e.message); } };
      const ef = v.querySelector('[data-np-effacer]'); if (ef) ef.onclick = async () => { if (!canOrganize()) return toast('Seul l’organisateur peut effacer.');
        if (!S.confirmEffPrep) { S.confirmEffPrep = true; render(); return; }
        try { await brouillon(null); } catch (e) { }
        S.draft = null; S.confirmEffPrep = false; go('quatuors'); toast('Préparation effacée.'); };
      $('#create').onclick = async () => {
        const lots = lotsFoursomes(d);
        for (const { k, dd } of lots) { const m = missingList(dd); if (m.length) { const t = 'Il manque ' + m.slice(0, 2).join(' et ') + (d.groupes ? ` (${nomGroupe(d).toLowerCase()} ${k + 1})` : '') + '.'; toast(t); setReply(t); Voice.say(t); return; } }
        const act = lots.find(x => x.k === (d.gi || 0)) || lots[0]; syncCount(act.dd);
        const fmtA = gamesFor(act.dd.count).includes(act.dd.format) ? act.dd.format : gamesFor(act.dd.count)[0];
        if (!d.sansJeu && teamGame(fmtA, act.dd.count) && !d.teamMode) { toast('Choisissez la formation des équipes (étape Équipes).'); return; }
        const tous = lots.flatMap(x => filledIdx(x.dd).map(i => L.norm(x.dd.players[i].name)));
        if (new Set(tous).size < tous.length) return toast('Le même joueur est choisi deux fois.');
        ls.set('pelland.lastPlayers', lots.flatMap(x => filledIdx(x.dd).map(i => x.dd.players[i])));
        const b = $('#create'); b.disabled = true;
        const faites = [];
        const anciens = d.cartes || [];
        try { for (const [i, { dd }] of lots.entries()) faites.push(await creerUne(dd, anciens[i])); }
        catch (e) { b.disabled = false; return toast('Création impossible : ' + e.message + (faites.length ? ` (${faites.length} partie${faites.length > 1 ? 's' : ''} déjà créée${faites.length > 1 ? 's' : ''})` : '')); }
        // La préparation est terminée : on garde les cartes et ce qui a été choisi, pour pouvoir modifier la carte plus tard
        if (d.offre) { try { const [oid, dt] = String(d.offre).split('|'), o = (S.offres || []).find(x => x.id === oid);
          if (o) { garderFoursome(d); const b = { ...(o.brouillons || {}) }; delete b[dt];
            const prep = JSON.parse(JSON.stringify(d)); delete prep.cartes;
            const cartes = { ...(o.cartes || {}), [dt]: { ids: faites.map(g => g.id), prep, at: Date.now() } };
            await Store.saveOffre({ id: o.id, groupId: o.groupId, brouillons: b, cartes }, true); o.brouillons = b; o.cartes = cartes; } } catch (e) { } }
        const modif = !!d.cartes;
        S.draft = null; S.confirmEffPrep = false;
        const mienne = faites.find(g => myIdx(g) >= 0) || faites[0];
        openGame(mienne.id);
        toast(modif ? (faites.length > 1 ? 'Cartes modifiées.' : 'Carte modifiée.') : faites.length > 1 ? `${faites.length} parties créées, une par ${nomGroupe(d).toLowerCase()}.` : mienne.ownerUid ? 'Partie créée.' : `Partie créée : ${mienne.players[mienne.responsable].name} est le responsable.`);
      };
    },
    game(v) {
      if (!S.game) return;
      // Désigné responsable par l'ancien responsable : on prend la partie à son compte dès l'ouverture
      // Je suis responsable mais l'étoile est sur un autre joueur (parties créées avant la correction) : on la remet sur moi
      if (S.game.ownerUid === Store.uid && !S.claiming) { const mi = myIdx(S.game); if (mi >= 0 && mi !== S.game.responsable) { S.claiming = true; const ng = JSON.parse(JSON.stringify(S.game)); ng.responsable = mi; S.game = ng; Store.saveGame(ng).catch(() => { }).finally(() => { S.claiming = false; }); setTimeout(render, 0); } }
      if (S.game.ownerUid !== Store.uid && isOwner() && Store.uid && !S.claiming) { S.claiming = true; const ng = JSON.parse(JSON.stringify(S.game)); ng.ownerUid = Store.uid; S.game = ng; Store.saveGame(ng).catch(() => { }).finally(() => { S.claiming = false; }); }
      v.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
        const [h0, h1] = L.holeRange(S.game), h = Math.min(h1, Math.max(h0, (S.game.currentHole || 1) + +b.dataset.nav));
        if (isOwner()) commit([{ type: 'goto', hole: h }], false); else { S.game.currentHole = h; render(); }
      });
      v.querySelectorAll('[data-cell]').forEach(b => b.onclick = () => { const [h] = b.dataset.cell.split(':').map(Number); allScoresSheet(h); });
      v.querySelectorAll('[data-allscores]').forEach(b => b.onclick = () => allScoresSheet(+b.dataset.allscores));
      const ac = v.querySelector('[data-askclaim]'); if (ac) ac.onclick = () => { S.confirmClaim = S.game.id; render(); };
      const cc = v.querySelector('[data-cancelclaim]'); if (cc) cc.onclick = () => { S.confirmClaim = null; render(); };
      const cl = v.querySelector('[data-claim]'); if (cl) cl.onclick = async () => {
        const ng = JSON.parse(JSON.stringify(S.game)); ng.ownerUid = Store.uid; const mi = myIdx(ng); if (mi >= 0) ng.responsable = mi;
        try { await Store.saveGame(ng); S.game = ng; S.confirmClaim = null; toast('Vous êtes maintenant le responsable de cette partie.'); render(); }
        catch (e) { toast('Impossible pour l’instant. (' + e.message + ')'); }
      };
      v.querySelectorAll('[data-editmoney]').forEach(em => em.onclick = ev => {
        if (ev && ev.target.closest && ev.target.closest('[data-info]')) return;
        const g = S.game, f = L.formatOf(g), c = g.custom || {};
        const inp = (id, label, val, ph) => `<label style="flex:1">${label}<span class="money-in"><input id="${id}" type="text" inputmode="decimal" placeholder="${ph}" value="${esc(val == null || val === '' ? '' : fmtIn(val))}"><i>$</i></span></label>`;
        const ppLabel = f === 'pelland' ? 'Par point net' : (f === 'perso' ? 'Par point' : ({ neuf: 'Par point', bestball: 'Par trou gagné', match: 'Pour la partie', nassau: 'Par pari', vegas: 'Par point', wolf: 'Par point', sixes: 'Par tranche gagnée', skins: 'Par skin' })[f] || 'Par point');
        const fields = f === 'pelland'
          ? `<div class="row" style="flex-wrap:nowrap">${inp('emStake', 'La game commence à', g.stake, '0')}${inp('emLcv', 'À chaque revirement', g.leadChangeValue, '0')}</div><div class="row" style="flex-wrap:nowrap">${inp('emPp', ppLabel, g.perPoint, '1')}${inp('emP3', 'Chaque normale 3', g.par3Value == null ? 5 : g.par3Value, '5')}</div>`
          : `<div class="row" style="flex-wrap:nowrap">${inp('emPp', ppLabel, g.perPoint, '1')}${f === 'perso' && c.mode === 'equipes' ? inp('emCs', 'Mise à l’équipe qui mène', c.stake, '0') : '<span style="flex:1"></span>'}</div>`;
        openSheet(`<h3>Modifier les montants</h3>${fields}<p class="note">Tous les montants sont par joueur. Les gains sont recalculés pour toute la partie, y compris les trous déjà joués.</p>
          <div class="row"><button class="btn small" id="emSave" type="button">Enregistrer</button><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelector('#emSave').onclick = async () => {
            const val = (id, def) => { const el = sh.querySelector('#' + id); if (!el) return undefined; return String(el.value).trim() === '' ? def : money(el.value); };
            const ng = JSON.parse(JSON.stringify(S.game));
            if (f === 'pelland') { ng.stake = val('emStake', 0); ng.leadChangeValue = val('emLcv', 0); ng.par3Value = val('emP3', 5); }
            ng.perPoint = val('emPp', 1);
            if (sh.querySelector('#emCs')) { ng.custom = { ...(ng.custom || {}), stake: val('emCs', 0) }; }
            try { await Store.saveGame(ng); S.game = ng; closeSheet(); toast('Montants modifiés.'); render(); } catch (e) { toast('Impossible : ' + e.message); }
          };
        });
      });
      const ho = v.querySelector('[data-handoff]'); if (ho) ho.onclick = () => {
        const g = S.game, cur = g.responsable;
        openSheet(`<h3>Changer de responsable</h3><p class="note">Le responsable entre les scores, termine ou efface la partie. Choisissez qui prend la relève :</p>
          <div class="list">${g.players.map((p, i) => i === cur ? '' : `<button class="item" data-newresp="${i}" type="button"><b>${esc(p.name)}</b><span>Il ouvre la partie sur son téléphone et continue là où vous êtes.</span></button>`).join('')}</div>
          <div class="row"><button class="btn ghost small" data-close type="button">Annuler</button></div>`, sh => {
          sh.querySelector('[data-close]').onclick = closeSheet;
          sh.querySelectorAll('[data-newresp]').forEach(b => b.onclick = async () => {
            const i = +b.dataset.newresp, ng = JSON.parse(JSON.stringify(S.game)); ng.responsable = i; ng.ownerUid = '';
            try { await Store.saveGame(ng); S.game = ng; closeSheet(); toast(`${ng.players[i].name} est maintenant responsable de la partie.`); render(); }
            catch (e) { toast('Impossible : ' + e.message); }
          });
        });
      };
      const inv = v.querySelector('[data-invite]'); if (inv) inv.onclick = () => invitePlayers(S.game);
      const fin = v.querySelector('[data-finish]'); if (fin) fin.onclick = async () => {
        // La carte confirmée par chaque joueur (Francois, 13 décembre 2026) : on envoie la carte, la partie se ferme ensuite (confirmation.js)
        try { await envoyerCarte(S.game); render(); } catch (e) { toast('Impossible d’envoyer la carte : ' + e.message); }
      };
      const prs = v.querySelector('[data-partager-resume]'); if (prs) prs.onclick = () => partagerResume(S.game);
      const rv = v.querySelector('[data-revanche]'); if (rv) rv.onclick = () => { go('setup', { draft: revancheDraft(S.game) }); toast('La revanche : mêmes joueurs, même jeu. Vérifiez, puis créez la carte.'); };
      const reo = v.querySelector('[data-reopen]'); if (reo) reo.onclick = async () => { const ng = JSON.parse(JSON.stringify(S.game)); ng.status = 'en cours'; delete ng.finishedAt; S.game = ng; render(); await Store.saveGame(ng); };
      const ask = v.querySelector('[data-askdelthis]'); if (ask) ask.onclick = () => { S.confirmDelGame = S.game.id; render(); };
      const can = v.querySelector('[data-canceldelgame]'); if (can) can.onclick = () => { S.confirmDelGame = null; render(); };
      const del = v.querySelector('[data-delthis]'); if (del) del.onclick = async () => {
        const id = S.game.id;
        try { if (S.unwatch) { S.unwatch(); S.unwatch = null; } await removeGame(id); S.confirmDelGame = null; go('home'); } catch (e) { toast('Effacement impossible : ' + e.message); }
      };
      const hh = S.game.currentHole || 1;
      v.querySelectorAll('[data-press-team]').forEach(b => b.onclick = () => commit([{ type: 'press', hole: hh, team: +b.dataset.pressTeam, player: null }]));
      v.querySelectorAll('[data-unpress]').forEach(b => b.onclick = () => commit([{ type: 'unpress', hole: hh }]));
      v.querySelectorAll('[data-reroll-team]').forEach(b => b.onclick = () => commit([{ type: 'reroll', hole: hh, on: b.dataset.rerollTeam === '1' }]));
      v.querySelectorAll('[data-detail]').forEach(r => r.onclick = () => holeDetail(+r.dataset.detail));
      const sm = v.querySelector('[data-sms]'); if (sm) sm.onclick = () => textPlayers(S.game);
      const cs = v.querySelector('[data-confirmsms]'); if (cs) cs.onclick = () => confirmText(S.game);
      v.querySelectorAll('[data-pres]').forEach(b => b.onclick = async () => {
        const g = S.game, mi = myIndex(g); if (mi < 0) return;
        const k = presKey(g.players[mi].name), ok = b.dataset.pres === '1';
        S.presence = { ...(S.presence || {}), [k]: { ok, at: Date.now() } }; render();
        try { await Store.setPresence(g.id, k, ok); toast(b.dataset.pres === '1' ? 'Présence confirmée.' : 'Absence notée.'); }
        catch (e) { S.presenceBlocked = true; render(); }
      });
      v.querySelectorAll('[data-hole]').forEach(b => b.onclick = () => { const h = +b.dataset.hole; if (isOwner() && isAlt(S.game)) commit([{ type: 'goto', hole: h }], false); else if (isOwner()) holeSheet(h); else { S.game.currentHole = h; render(); } });
    },
  });
