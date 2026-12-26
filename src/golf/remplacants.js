  // =====================================================================
  // Remplacer un joueur (Francois, 10 décembre 2026) : la place est offerte aux remplaçants ; le premier qui confirme l'a.
  // La base tranche (fonction offre_prendre_place, une réponse à la fois) : si deux répondent en même temps, un seul est
  // confirmé et l'autre voit que c'est complet. Le foursome se met à jour, et la carte aussi si elle est déjà créée.
  // o.remplace[dt] = { at, partants: [noms], noms: [remplaçants avisés] }
  // =====================================================================
  const placesFoursomes = (o, dt) => ((o.foursomes || {})[dt] || []).reduce((t, g) => t + Math.max(0, 4 - g.joueurs.length), 0);
  // Rend l'invitation à jour si la place est à moi, ou null si c'est complet
  async function prendrePlace(o, dt, cle, rep) {
    if (Store.mode === 'cloud') {
      const r = await Store.sb.rpc('offre_prendre_place', { p_id: o.id, p_dt: String(dt), p_cle: cle, p_rep: rep });
      if (r.error) throw r.error;
      return r.data && r.data.ok ? { ...r.data.offre, id: o.id, groupId: o.groupId } : null;
    }
    const x = (await Store.getOffre(o.id)) || o, fs = ((x.foursomes || {})[dt] || []).map(g => ({ ...g, joueurs: g.joueurs.slice() }));
    if (fs.length) { const g = fs.find(y => y.joueurs.length < 4); if (!g) return null; g.joueurs.push(rep.name); if (!g.responsable) g.responsable = rep.name; }
    else if (placesLibres(x, dt) <= 0) return null;
    const patch = { id: x.id, groupId: x.groupId, [cle]: rep, ...(fs.length ? { foursomes: { ...x.foursomes, [dt]: fs } } : {}) };
    await Store.saveOffre(patch, true); return { ...x, ...patch };
  }
  // La carte déjà créée (aucun score encore) : le remplaçant prend la place d'un partant
  async function remplacerDansCarte(o, dt, nom) {
    const ids = [].concat(((o.cartes || {})[dt] || {}).ids || []), partants = (((o.remplace || {})[dt] || {}).partants || []).map(x => L.norm(x)); if (!ids.length || !partants.length) return;
    for (const id of ids) {
      const g = await Store.getGame(id).catch(() => null); if (!g || g.status === 'terminée' || Object.values(g.scores || {}).some(r => (r || []).some(v => v != null))) continue;
      if (g.players.some(p => L.norm(p.name) === L.norm(nom))) return;
      const i = g.players.findIndex(p => partants.includes(L.norm(p.name))); if (i < 0) continue;
      const fj = (S.players || []).find(p => L.norm(p.name) === L.norm(nom)), h = fj ? hcpJoueur(fj) : '', idx = h ? parseFloat(String(h).replace(',', '.')) : g.players[i].index;
      const voulu = tertreDe(o, nom), tee = voulu && (g.course.tees || []).some(t => t.name === voulu) ? voulu : g.players[i].tee;
      g.players = L.buildPlayers(g.course, g.players.map((p, k) => ({ name: k === i ? nom : p.name, index: k === i ? idx : p.index, tee: k === i ? tee : p.tee })), g.mode);
      await Store.saveGame(g); return;
    }
  }
  // Les remplaçants habituels : l'étiquette « Remplaçants » et ceux choisis la dernière fois, puis ceux qui sont libres d'habitude
  function trouverRemplacant(o, dt) {
    const oui = new Set(inscrits(o, dt).map(x => L.norm(x))), hab = ls.get('fanion.remplacants.' + Store.gid, []) || [], partants = new Set((((o.remplace || {})[dt] || {}).partants || []).map(x => L.norm(x)));
    const ids = etiquettes().filter(x => /rempla/i.test(x.nom)).map(x => x.id), habituel = p => hab.includes(p.id) || (p.etiquettes || []).some(x => ids.includes(x));
    const l = (S.players || []).filter(p => p.membre !== false && !oui.has(L.norm(p.name)) && !partants.has(L.norm(p.name)) && L.norm(p.name) !== L.norm(monNomDans(o.groupId)))
      .sort((a, b) => habituel(b) - habituel(a) || (dispoLe(b, dt) === 'oui') - (dispoLe(a, dt) === 'oui') || a.name.localeCompare(b.name, 'fr'));
    if (!l.length) return toast('Tous tes joueurs jouent déjà ce jour-là.');
    const n = placesFoursomes(o, dt) || placesLibres(o, dt);
    openSheet(`<h3>Trouver un remplaçant</h3><p class="note">${esc(court(o.course))} · ${esc(fmtDate(dt, o))} · ${n} place${n > 1 ? 's' : ''}. Le premier qui dit Oui a la place.</p>
      <div class="choix-noms">${l.map(p => `<label class="org-coche"><input type="checkbox" data-rp="${esc(p.id)}" ${habituel(p) && dispoLe(p, dt) !== 'absent' ? 'checked' : ''}> ${esc(p.name)}${dispoLe(p, dt) === 'absent' ? ' · absent' : dispoLe(p, dt) === 'oui' ? ' · libre d’habitude' : ''}</label>`).join('')}</div>
      <p class="note">Le Fanion garde tes choix pour la prochaine fois.</p><div class="row"><button class="btn" type="button" data-ok>Offrir</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = async () => {
        const ch = [...sh.querySelectorAll('[data-rp]')].filter(x => x.checked).map(x => l.find(p => p.id === x.dataset.rp)); if (!ch.length) return toast('Choisis au moins un joueur.');
        const av = (o.remplace || {})[dt] || {}, remplace = { ...(o.remplace || {}), [dt]: { ...av, at: Date.now(), noms: [...new Set([...(av.noms || []), ...ch.map(p => p.name)])] } };
        // Une invitation envoyée à une étiquette doit s'ouvrir aussi aux remplaçants
        const patch = { id: o.id, groupId: o.groupId, remplace, ...(limitee(o) && o.invites ? { invites: [...new Set([...o.invites, ...ch.map(p => p.name)])], ...(idsConnus(o) ? { invitesIds: [...new Set([...o.invitesIds, ...ch.map(p => p.id)])] } : {}) } : {}) };
        try { await Store.saveOffre(patch, true); Object.assign(o, patch); } catch (e) { return toast('Impossible : ' + e.message); }
        ls.set('fanion.remplacants.' + Store.gid, ch.map(p => p.id)); closeSheet(); render();
        Push.notify({ title: 'Une place se libère – ' + court(o.course), body: `${fmtDate(dt, o)}. Le premier qui dit Oui l’a.`, url: './?offre=' + o.id, tag: 'place-' + o.id, playerIds: ch.map(p => p.id) });
        openSms(ch.filter(p => p.phone), `Une place se libère : ${court(o.course)}, ${fmtDate(dt, o)}. Le premier qui dit Oui l’a : ${lienCommun(o, ch)}`);
      };
    });
  }
  // Sur la page de la ronde : la place à combler
  function remplacantHtml(o, dt, orga) {
    if (o.comp || dt < Date.now() || !(o.foursomes || {})[dt] || !orga) return ''; const n = placesFoursomes(o, dt); if (!n) return '';
    const r = (o.remplace || {})[dt] || {}, pa = r.partants || [], no = r.noms || [];
    return `<section class="card remplace"><h2>${n === 1 ? 'Une place à combler' : `${n} places à combler`}</h2><p class="note">${pa.length ? `${esc(listeFr(pa))} ne ${pa.length > 1 ? 'viennent' : 'vient'} plus. ` : ''}${no.length ? `Place offerte à ${esc(listeFr(no.map(prenomDe)))} : le premier qui dit Oui l’a.` : 'Offre la place à tes remplaçants : le premier qui dit Oui l’a.'}</p>
      <div class="row"><button class="btn small" type="button" data-remplacer="${esc(o.id)}|${dt}">${no.length ? 'Offrir' : 'Remplacer'}</button></div></section>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-remplacer]'); if (!b) return; const [id, dt] = b.dataset.remplacer.split('|'), o = (S.offres || []).find(x => x.id === id); if (o) trouverRemplacant(o, +dt); });
