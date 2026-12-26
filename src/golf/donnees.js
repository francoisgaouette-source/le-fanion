  // Base de données : ce qui est propre au golf (terrains, parties, quatuors, jeux, compétitions)
  Object.assign(Store, {
    async ensureSeed() { return this.listCourses(); },
    async listCourses() {
      let list;
      if (this.mode === 'cloud') list = (ok(await this.sb.from('terrains').select('id, data')) || []).map(r => ({ ...(r.data || {}), id: r.id }));
      else list = ls.get('pelland.courses', []);
      // Le bêta : sa base d'essai n'a pas de terrains. Il lit (lecture seule) la banque de la vraie base, avec le même compte.
      if (this.mode === 'cloud' && BETA) {
        try {
          const r = await fetch('https://iuoaiambosdpsvsymupz.supabase.co/rest/v1/terrains?select=id,data', { headers: { apikey: 'sb_publishable_OyJAYcd00NPMK0_yiW54dA_ySQhECPK', Authorization: 'Bearer ' + await HoldingAI.jeton() } });
          if (r.ok) (await r.json()).forEach(x => { if (!list.some(c => c.id === x.id)) list.push({ ...(x.data || {}), id: x.id }); });
          else console.warn('terrains (vraie base)', r.status);
        } catch (e) { console.warn('terrains (vraie base)', e.message); }
      }
      // Terrains retirés : par l'équipe dans la console (« retire », pour tous) ou, autrefois, par ce groupe seulement
      const out = [...await this.retiredCourses(), ...list.filter(c => c.retire).map(c => c.id)];
      this.retired = list.filter(c => out.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      return list.filter(c => !out.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    },
    async retiredCourses() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.terrainsRetires) || []; }
      return ls.get('pelland.terrainsRetires.' + this.gid, []);
    },
    // Demande d'un terrain (nom, site, photos de la carte) : l'équipe la traite dans la console de L'Établi
    async proposeCourse(course, meta) {
      const p = { course: JSON.parse(JSON.stringify(course)), statut: 'propose', groupe: this.gid, cree: Date.now(), ...meta, proposeUid: this.uid || '' };
      if (this.mode === 'cloud') { const r = ok(await this.sb.from('terrains_proposes').insert({ groupe: this.gid, propose_uid: this.uid, statut: 'propose', data: p }).select('id').single()); return { ...p, id: r.id }; }
      const l = ls.get('pelland.terrainsProposes', []); p.id = 'p' + Date.now(); l.push(p); ls.set('pelland.terrainsProposes', l); return p;
    },
    async newCode() {
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      for (let n = 0; n < 20; n++) {
        const code = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
        let used = null; try { used = await this.getGame(code); } catch (e) { return code; }
        if (!used) return code;
      }
      return 'P' + Date.now().toString(36).toUpperCase().slice(-5);
    },
    // Les cartes pas encore envoyées (file), leur point de départ et leurs conflits appartiennent à un compte : sur un appareil
    // partagé, le compte suivant ne les voit pas, ne les envoie pas et ne peut pas les faire effacer par un refus de la base.
    cleFile(quoi) { return 'fanion.' + quoi + (this.mode === 'cloud' && this.uid ? '.' + this.uid : ''); },
    // Un autre compte sur cet appareil, même sans être passé par « Déconnecter » : les copies de lecture du précédent partent
    compteCourant() {
      const avant = ls.get('fanion.compte', null), snaps = Object.keys(localStorage).filter(k => k.startsWith('fanion.snap.'));
      if (avant ? avant !== this.uid : snaps.some(k => !k.endsWith('.' + this.uid))) this.viderCopies();
      ls.set('fanion.compte', this.uid);
    },
    // Une réponse tardive (déconnexion, ou un autre onglet resté sur l'ancien compte) ne remplit pas les copies du compte suivant
    copiesAMoi() { return !this.sorti && (this.mode !== 'cloud' || !this.uid || ls.get('fanion.compte', this.uid) === this.uid); },
    // La session gardée sur l'appareil est-elle encore celle de cet onglet? Sinon, un envoi partirait sous un autre compte
    async compteOuvert() { if (this.sorti) return false; if (!this.uid || !window.HoldingAI || !HoldingAI.session) return true; const s = await HoldingAI.session(); return !!s && s.uid === this.uid; },
    // L'ancienne file commune (avant le 21 décembre 2026) ne dit pas qui a inscrit les scores. On reprend seulement les cartes de ce
    // compte. Être le seul compte visible sur l'appareil ne prouve rien (ChatGPT, dossier 7afb153f) : les autres cartes restent sur
    // l'appareil, sans être montrées ni envoyées.
    // Si ce compte a déjà une autre version de la même carte en attente, l'ancienne attend son tour (au prochain démarrage) : rien n'est
    // effacé. Une fois reprise, elle est toujours fusionnée avec la carte en ligne, jamais envoyée par-dessus (appareil « ancien »).
    // Sans point de départ, on ne peut pas fusionner deux versions : elle reste sur l'appareil, sans être envoyée (aPart).
    rangerFile() {
      if (this.cleFile('file') === 'fanion.file') return;
      const lire = (quoi, cle) => ls.get(cle || 'fanion.' + quoi, {}) || {}, Q = ['file', 'depart', 'conflits'];
      const de = {}, a = {}; Q.forEach(quoi => { de[quoi] = lire(quoi); a[quoi] = lire(quoi, this.cleFile(quoi)); });
      const ids = Object.keys(de.file).filter(id => de.file[id].ownerUid === this.uid && !de.file[id].aPart); if (!ids.length) return;
      const pris = ids.filter(id => { if (!a.file[id]) return true; if (!de.depart[id]) de.file[id].aPart = true; return false; });
      pris.forEach(id => {
        a.file[id] = de.depart[id] ? { ...de.file[id], appareil: 'ancien' } : de.file[id];
        if (de.depart[id]) a.depart[id] = de.depart[id]; else delete a.depart[id];
        if (de.conflits[id]) a.conflits[id] = (a.conflits[id] || []).concat(de.conflits[id]);
      });
      Q.forEach(quoi => ls.set(this.cleFile(quoi), a[quoi]));
      const garde = lire('file', this.cleFile('file')); pris.filter(id => garde[id]).forEach(id => Q.forEach(quoi => { delete de[quoi][id]; }));   // effacée seulement si la copie est bien écrite
      Q.forEach(quoi => ls.set('fanion.' + quoi, de[quoi]));
    },
    // Les copies de lecture (cartes, accueil, derniers joueurs, dernière partie) partent ; les scores en attente restent, pour leur compte
    viderCopies() {
      try { Object.keys(localStorage).filter(k => ['pelland.lastPlayers', 'pelland.lastGame', 'pelland.lastGameInfo'].includes(k) || k === 'fanion.parties' || k.startsWith('fanion.parties.') || k.startsWith('fanion.snap.') || k.startsWith('fanion.mesfiches.')).forEach(k => localStorage.removeItem(k)); } catch (e) { }
    },
    cacheGame(g) { this.cacheGames([g]); },
    // Les parties reçues en ligne restent aussi sur l'appareil (les 40 plus récentes) : hors réseau, « Les comptes du 19e » reste juste (Banc d'essai, cas 7, 24 décembre 2026)
    // La copie des parties est rangée par compte (comme la file) : un autre compte sur l'appareil ne la lit jamais (Banc d'essai, cas 7b, 24 décembre 2026)
    cleParties() { return this.cleFile('parties'); },
    cacheGames(l) { if (!this.copiesAMoi() || !(l || []).length) return; const cle = this.cleParties(), all = ls.get(cle, {}); l.forEach(g => { if (g && g.id) all[g.id] = g; }); const ids = Object.keys(all); if (ids.length > 40) ids.sort((a, b) => (all[a].updatedAt || 0) - (all[b].updatedAt || 0)).slice(0, ids.length - 40).forEach(k => delete all[k]); ls.set(cle, all); },
    // Les parties de ce groupe gardées sur l'appareil pour ce compte, avec les cartes en attente (sans attendre la base)
    partiesCopie() { let list = Object.values(ls.get(this.cleParties(), {})).filter(g => g.groupId === this.gid); const q = ls.get(this.cleFile('file'), {}); Object.values(q).filter(g => g.groupId === this.gid).forEach(g => { list = list.filter(x => x.id !== g.id).concat(g.effacee ? [] : [g]); }); return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); },
    // Une partie effacée (par moi, ou par quelqu'un d'autre) : sa copie part de l'appareil. Une carte en attente d'envoi reste toujours.
    oublierCopies(ids) { if (!this.copiesAMoi()) return; const c = ls.get(this.cleParties(), {}), l = ids.filter(id => c[id] && !this.pending(id)); if (l.length) { l.forEach(id => { delete c[id]; }); ls.set(this.cleParties(), c); } },
    cachedGame(id) { return ls.get(this.cleParties(), {})[id] || null; },
    async getGame(id) {
      if (this.mode === 'cloud') {
        try { const r = ok(await this.sb.from('parties').select('data').eq('id', id).maybeSingle()); if (r) { const g = fromDb(r.data); this.vueServeur(g); return this.pending(id) || g; } return this.pending(id) || null; }
        catch (e) { const c = this.cachedGame(id); if (c) return c; throw e; }
      }
      return ls.get('pelland.games', {})[id] || null;
    },
    pending(id) { const q = ls.get(this.cleFile('file'), {}); return q[id] ? q[id] : null; },
    // La dernière version de chaque carte lue dans la base de données : le point de départ de nos changements (corrections.js)
    _serveur: {},
    vueServeur(g) { if (g && g.id) this._serveur[g.id] = JSON.stringify(g); },
    async saveGame(g) {
      try { noterCorrections(this.mode === 'cloud' ? this.cachedGame(g.id) || this.pending(g.id) : ls.get('pelland.games', {})[g.id], g); } catch (e) { }
      g.appareil = APPAREIL_ID(); delete g.effacee;   // un nouveau score : flush revérifie si la partie existe encore
      g.updatedAt = Date.now(); if (!g.groupId) g.groupId = this.gid;
      if (this.mode === 'cloud') {
        if (!g.ownerUid) g.ownerUid = this.uid;
        // App rouverte sans réseau : la dernière copie de la carte sert de point de départ. Sans lui, l'envoi écraserait les scores des autres
        const q = ls.get(this.cleFile('file'), {}), connue = this._serveur[g.id] || JSON.stringify(this.cachedGame(g.id)); this.cacheGame(g);
        if (!q[g.id] && connue !== 'null') { const b = ls.get(this.cleFile('depart'), {}); b[g.id] = JSON.parse(connue); ls.set(this.cleFile('depart'), b); }
        q[g.id] = g; ls.set(this.cleFile('file'), q);
        this._emit(g);
        // hors ligne : la partie reste dans la file et part au retour du réseau ; on n'attend pas plus de 5 s
        const p = this.flush(); await Promise.race([p, new Promise(r => setTimeout(r, navigator.onLine ? 5000 : 0))]); return;
      }
      const all = ls.get('pelland.games', {}); all[g.id] = g; ls.set('pelland.games', all);
      this._emit(g);
    },
    async flush() {
      if (this.mode !== 'cloud' || this._flushing || navigator.onLine === false) return;
      this._flushing = true; let suite = false;
      try {
        const q = ls.get(this.cleFile('file'), {});
        for (const id of Object.keys(q)) {
          const g = q[id];
          if (this.sorti) break;
          // Un autre onglet a changé de compte ou l'a fermé : la carte attend son compte, elle ne part pas sous un autre nom
          if (!await this.compteOuvert()) { if (!this.sorti) toast('Score gardé sur cet appareil. Recharge la page pour l’envoyer.'); break; }
          // Effacée en ligne : la personne choisit (corrections.js). D'ici là, on revérifie seulement qu'elle est encore du groupe ; sinon l'avis perd tout détail
          const r = g.effacee ? await this.carteEffacee(g) : await this.envoyerPartie(g);
          if (g.effacee && r.error && r.error.code !== '42501') continue;
          if (r.error && (this.sorti || /JWT|permission denied for function/i.test(r.error.message || ''))) break;   // refus causé par la session (fermée ou expirée) : le score reste en attente
          if (r.fusion) continue;
          // Seul un vrai refus de droits retire la carte de la file, d'après le code de la base et jamais d'après le texte seul :
          // 42501 (règles d'accès), P0001 + « appartient » (proteger_partie). Et seulement si la session est encore la nôtre.
          const droits = r.error && (r.error.code === '42501' || (r.error.code === 'P0001' && /appartient/i.test(r.error.message || '')));
          if (droits && !await this.compteOuvert()) break;
          const now = ls.get(this.cleFile('file'), {});   // lue après toute attente : un score tapé entre-temps y est
          if (!r.error || droits) {
            if (now[id] && now[id].updatedAt === g.updatedAt) { delete now[id]; ls.set(this.cleFile('file'), now); }
            if (!r.error) { this.vueServeur(g); const b = ls.get(this.cleFile('depart'), {}); if (now[id]) b[id] = JSON.parse(JSON.stringify(g)); else delete b[id]; ls.set(this.cleFile('depart'), b); if (now[id]) suite = true; }
            if (r.error) { toast('Non enregistré : ' + r.error.message); if (!now[id]) await this.noterRefus(g); }
          } else if (!/fetch|network|Failed/i.test(r.error.message || '')) toast('Score gardé sur cet appareil. Il repartira plus tard.');   // refus passager ou inconnu : rien n'est effacé, on réessaie au prochain score, au retour du réseau ou à l'ouverture
          else break;
        }
      } catch (e) { /* réseau : on réessaiera */ } finally { this._flushing = false; }
      if (suite) return this.flush();   // un score tapé pendant l'envoi : il part maintenant
    },
    // Envoie une carte sans jamais écraser celle de quelqu'un d'autre (Francois, dossier 68b8d28e, 24 décembre 2026) :
    // - chaque écriture porte la version qu'on a lue : si la carte a changé entre la lecture et l'écriture, rien n'est écrit et on relit ;
    // - une carte absente est créée, jamais posée par-dessus une carte apparue entre-temps ;
    // - quelqu'un d'autre l'a changée : on fusionne, et la carte fusionnée repart (au prochain passage, ci-dessous) ;
    // - une carte déjà vue en ligne et qui n'y est plus a été effacée par quelqu'un : elle ne revient jamais toute seule ;
    // - lecture impossible, ou carte qui change sans arrêt : le score attend dans la file.
    async envoyerPartie(g) {
      const base = ls.get(this.cleFile('depart'), {})[g.id], connue = base && base.updatedAt;
      const ecrire = (version, resp) => {
        let q = this.sb.from('parties').update({ data: toDb(g), ...(g.ownerUid ? { owner_uid: g.ownerUid } : {}) }).eq('id', g.id);
        q = version ? q.eq('data->>updatedAt', String(version)) : q.is('data->>updatedAt', null);
        return (resp === undefined ? q : q.eq('owner_uid', resp)).select('id');
      };
      if (connue) { const u = await ecrire(base.updatedAt); if (u.error || (u.data || []).length) return u; }
      for (let n = 0; n < 3; n++) {
        const s = await this.sb.from('parties').select('data, owner_uid').eq('id', g.id).maybeSingle();
        if (s.error) return s;
        if (!s.data) {
          if (connue || (ls.get(this.cleFile('laissees'), {}) || {})[g.id]) return this.carteEffacee(g);   // laissée ici : la carte restée ouverte dans un autre onglet ne la recrée pas
          const r = await this.sb.from('parties').insert({ id: g.id, group_id: g.groupId, owner_uid: g.ownerUid || this.uid, data: toDb(g) });
          if (r.error && r.error.code === '23505') continue;   // créée entre-temps : on la lit
          return r;
        }
        const eux = fromDb(s.data.data), resp = s.data.owner_uid;
        // Notre propre envoi, dont la réponse s'est perdue. Plus récente que la nôtre, elle vient d'un autre compte de cet appareil : on fusionne
        if (eux.appareil === g.appareil && (eux.updatedAt || 0) <= (g.updatedAt || 0)) {
          if (eux.updatedAt === g.updatedAt) return { data: [{ id: g.id }] };
          const u = await ecrire(eux.updatedAt, resp); if (u.error || (u.data || []).length) return u;
          continue;
        }
        return this.reunirPartie(g, connue ? base : baseInconnue(eux, g), eux);
      }
      return { error: { code: '40001', message: 'La carte change en ce moment.' } };
    },
    async carteEffacee(g) {
      const m = await this.sb.from('groupes').select('id').eq('id', g.groupId).maybeSingle();
      if (m.error) return m;
      if (!m.data) return { error: { code: '42501', message: 'accès retiré.' } };   // plus membre du groupe : l'avis sans donnée (noterRefus)
      const q = ls.get(this.cleFile('file'), {});
      if (q[g.id] && q[g.id].updatedAt === g.updatedAt && !q[g.id].effacee) { q[g.id].effacee = true; ls.set(this.cleFile('file'), q); if (S.historyList) S.historyList = S.historyList.filter(x => x.id !== g.id); render(); }   // l'avis la garde ; les listes et la bande « Carte » ne la proposent plus
      return { fusion: true };
    },
    // Le choix de la personne : remettre la partie avec ses scores, ou la laisser effacée
    // vu : la version que l'avis montrait. Un score entré depuis (autre onglet) : rien n'est fait, l'avis se remet à jour et la personne choisit de nouveau
    async choisirEffacee(id, remettre, vu) {
      const q = ls.get(this.cleFile('file'), {}), b = ls.get(this.cleFile('depart'), {}); if (!q[id] || !q[id].effacee || (vu != null && String(q[id].updatedAt) !== String(vu))) return false;
      if (remettre) delete q[id].effacee; else delete q[id];
      // Retenir la partie laissée (90 jours) : c'est la seule trace, sur cet appareil, qu'elle a été effacée en ligne
      const lt = ls.get(this.cleFile('laissees'), {}) || {}; Object.keys(lt).forEach(k => { if (Date.now() - lt[k] > 90 * 864e5) delete lt[k]; });
      if (remettre) delete lt[id]; else lt[id] = Date.now(); ls.set(this.cleFile('laissees'), lt);
      delete b[id]; ls.set(this.cleFile('depart'), b); ls.set(this.cleFile('file'), q);
      if (remettre) { await this.flush(); return true; }
      const cle = this.cleFile('parties'), t = ls.get(cle, {}); if (t[id]) { delete t[id]; ls.set(cle, t); }
      delete this._serveur[id]; return true;
    },
    reunirPartie(g, base, eux) {
      const { g: fus, conflits, joueurs } = fusionnerCartes(base, eux, g);
      // Le responsable a changé en ligne : un renvoi automatique ne le remet jamais à l'ancien (sinon, notre geste « devenir responsable » compte)
      if ((eux.ownerUid || '') !== (base.ownerUid || '')) { fus.ownerUid = eux.ownerUid; fus.responsable = eux.responsable; }
      fus.id = g.id; fus.groupId = g.groupId; fus.updatedAt = Date.now(); fus.appareil = g.appareil;
      const q = ls.get(this.cleFile('file'), {}), b = ls.get(this.cleFile('depart'), {});
      if (q[g.id] && q[g.id].updatedAt !== g.updatedAt) return { fusion: true };   // un nouveau score vient d'arriver : on refera la fusion avec lui
      q[g.id] = fus; ls.set(this.cleFile('file'), q); b[g.id] = eux; ls.set(this.cleFile('depart'), b); this.vueServeur(eux);
      if (conflits.length) { const t = ls.get(this.cleFile('conflits'), {}) || {}; t[g.id] = (t[g.id] || []).concat(conflits); ls.set(this.cleFile('conflits'), t); }
      this.cacheGame(fus); this._emit(fus); S.undo = [];
      toast(joueurs ? 'Les joueurs de cette carte ont été changés ailleurs : vérifiez vos derniers scores.' : conflits.length ? 'Quelqu’un d’autre a corrigé la même carte : regardez les scores à confirmer.' : 'Vos changements et ceux d’un autre joueur ont été réunis.');
      setTimeout(() => this.flush(), 50);
      return { fusion: true };
    },
    // La base a refusé la carte pour de bon : un avis reste, pour ce compte, jusqu'à ce que la personne le ferme (corrections.js).
    // La carte encore visible : les scores refusés. L'accès est retiré : un avis sans aucune donnée de la ronde.
    async noterRefus(g) {
      const s = await this.sb.from('parties').select('data').eq('id', g.id).maybeSingle().then(r => r, e => ({ error: e }));
      const eux = !s.error && s.data ? fromDb(s.data.data) : null, retire = !s.error && !s.data;
      const t = ls.get(this.cleFile('refus'), {}) || {}, cf = ls.get(this.cleFile('conflits'), {}) || {}, cle = retire ? 'acces' : g.id;
      if (retire) {   // plus d'accès : ni l'avis, ni la copie de l'appareil, ni l'écran ne gardent la partie
        delete t[g.id]; t[cle] = { at: Date.now() };
        const kp = this.cleFile('parties'), c = ls.get(kp, {}); if (c[g.id]) { delete c[g.id]; ls.set(kp, c); }
        if (S.historyList) S.historyList = S.historyList.filter(x => x.id !== g.id);
        if (ls.get('pelland.lastGame', null) === g.id) { ls.set('pelland.lastGame', null); ls.set('pelland.lastGameInfo', null); }   // terrain et noms de la dernière partie ouverte
        if (S.game && S.game.id === g.id) { S.game = null; if (S.view === 'game') go('home'); }
      }
      else {
        const vus = new Map(((t[cle] || {}).scores || []).map(x => [x.h + ':' + x.i, x])), base = ls.get(this.cleFile('depart'), {})[g.id];
        scoresRefuses(base, eux, g).concat((cf[g.id] || []).map(x => ({ h: x.h, i: x.i, moi: x.moi }))).forEach(x => vus.set(x.h + ':' + x.i, x));
        t[cle] = { at: Date.now(), scores: [...vus.values()].sort((a, b) => a.h - b.h || a.i - b.i) };
      }
      ls.set(this.cleFile('refus'), t);
      if (cf[g.id]) { delete cf[g.id]; ls.set(this.cleFile('conflits'), cf); }   // la question n'a plus de sens : la réponse serait refusée aussi
      const b = ls.get(this.cleFile('depart'), {}); if (b[g.id] && !this.pending(g.id)) { delete b[g.id]; ls.set(this.cleFile('depart'), b); }
      if (eux && !this.pending(g.id)) { this.vueServeur(eux); this.cacheGame(eux); this._emit(eux); }   // l'écran montre la carte telle qu'elle est en ligne
      if (S.view === 'home') render();
    },
    watchGame(id, cb) {
      (this._subs[id] = this._subs[id] || []).push(cb);
      if (this.mode === 'cloud') {
        const c = this.cachedGame(id); if (c) cb(c);
        // La base répond « rien » pour ce compte : la partie est effacée (ou n'est plus à nous). L'ancien lien ne rouvre pas la copie de l'appareil.
        this.getGame(id).then(async g => { if (g) return cb(g); if (await this.compteOuvert()) { this.oublierCopies([id]); cb(null); } }).catch(e => toast('Lecture impossible : ' + e.message));
        const off = this.watch('parties', 'id', id, r => { if (!this.pending(id)) { const g = fromDb(r.data); this.vueServeur(g); this.cacheGame(g); cb(g); } });
        return () => { off(); this._subs[id] = (this._subs[id] || []).filter(x => x !== cb); };
      }
      this.getGame(id).then(g => g && cb(g));
      const onStorage = e => { if (e.key === 'pelland.games') this.getGame(id).then(g => g && cb(g)); };
      window.addEventListener('storage', onStorage);
      return () => { this._subs[id] = (this._subs[id] || []).filter(x => x !== cb); window.removeEventListener('storage', onStorage); };
    },
    async listQuatuors() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.quatuors) || []; }
      return ls.get('pelland.quatuors.' + this.gid, this.gid === 'pelland' ? ls.get('pelland.quatuors', []) : []);
    },
    async saveQuatuors(list) {
      if (this.mode === 'cloud') { await this.setGdata('quatuors', list); return; }
      ls.set('pelland.quatuors.' + this.gid, list);
    },
    async saveGameRequest(req) {
      if (this.mode === 'cloud') { ok(await this.sb.from('demandes').insert({ data: req })); return; }
      ls.set('pelland.demandesJeux', ls.get('pelland.demandesJeux', []).concat([req]));
    },
    // Voyages du groupe (voyages.js) : dans les données privées du groupe, comme les quatuors
    async listVoyages() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.voyages) || []; }
      return ls.get('pelland.voyages.' + this.gid, []);
    },
    async saveVoyages(list) {
      if (this.mode === 'cloud') { await this.setGdata('voyages', list); return; }
      ls.set('pelland.voyages.' + this.gid, list);
    },
    async listJeux() {
      if (this.mode === 'cloud') { const g = await this.gdata(); return (g && g.jeux) || []; }
      return ls.get('pelland.jeux.' + this.gid, []);
    },
    async saveJeux(list) {
      if (this.mode === 'cloud') { await this.setGdata('jeux', list); return; }
      ls.set('pelland.jeux.' + this.gid, list);
    },
    async deleteGame(id) {
      if (this.mode === 'cloud') { const q = ls.get(this.cleFile('file'), {}); delete q[id]; ls.set(this.cleFile('file'), q); ok(await this.sb.from('parties').delete().eq('id', id));
        this.oublierCopies([id]);   // effacée pour vrai : la copie de l'appareil aussi, la bande « Carte » ne la propose plus
        return; }
      const all = ls.get('pelland.games', {}); delete all[id]; ls.set('pelland.games', all);
    },
    async listComps() {
      if (this.mode === 'cloud') { try { return (ok(await this.sb.from('competitions').select('id, data, scores').eq('group_id', this.gid)) || []).map(r => ({ ...(r.data || {}), id: r.id, scores: r.scores || {} })).sort((a, b) => (b.date || '').localeCompare(a.date || '')); } catch (e) { return []; } }
      return Object.values(ls.get('pelland.comps', {})).filter(c => c.groupId === this.gid).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    },
    async saveComp(c) {
      if (this.mode === 'cloud') { const { scores, ...rest } = c; ok(await this.sb.rpc('comp_fusion', { p_id: c.id, p_group: c.groupId || this.gid, p_patch: JSON.parse(JSON.stringify(rest)) })); return; }
      const all = ls.get('pelland.comps', {}); all[c.id] = { ...(all[c.id] || {}), ...c }; ls.set('pelland.comps', all);
    },
    async setCompScore(id, tid, h, arr) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('comp_score', { p_comp: id, p_equipe: String(tid), p_trou: String(h), p_valeur: arr })); return; }
      const all = ls.get('pelland.comps', {}); const c = all[id]; if (!c) return; c.scores = c.scores || {}; c.scores[tid] = c.scores[tid] || {}; c.scores[tid][h] = arr; ls.set('pelland.comps', all);
    },
    async setCompField(id, path, value) {
      if (this.mode === 'cloud') { ok(await this.sb.rpc('comp_maj', { p_comp: id, p_chemin: path.split('.'), p_valeur: value === undefined ? null : value })); return; }
      const all = ls.get('pelland.comps', {}); const c = all[id]; if (!c) return; const ks = path.split('.'); let o = c; ks.slice(0, -1).forEach(k => { o[k] = o[k] || {}; o = o[k]; }); o[ks[ks.length - 1]] = value; ls.set('pelland.comps', all);
    },
    async deleteComp(id) {
      if (this.mode === 'cloud') { ok(await this.sb.from('competitions').delete().eq('id', id)); return; }
      const all = ls.get('pelland.comps', {}); delete all[id]; ls.set('pelland.comps', all);
    },
    watchComp(id, cb) {
      if (this.mode === 'cloud') {
        const get = () => this.sb.from('competitions').select('id, data, scores').eq('id', id).maybeSingle().then(r => { if (r.data) cb({ ...(r.data.data || {}), id: r.data.id, scores: r.data.scores || {} }); });
        get();
        return this.watch('competitions', 'id', id, r => cb({ ...(r.data || {}), id: r.id, scores: r.scores || {} }));
      }
      const get = () => { const c = ls.get('pelland.comps', {})[id]; if (c) cb(c); };
      get(); const on = e => { if (e.key === 'pelland.comps') get(); }; window.addEventListener('storage', on);
      return () => window.removeEventListener('storage', on);
    },
    async listGames() {
      if (this.mode === 'cloud') {
        let list = [], copie = false; const debut = Date.now(), gid = this.gid;
        try { if (navigator.onLine === false) throw new Error('hors ligne');   // hors réseau : la copie de l'appareil, sans attendre la base (Banc d'essai, 24 décembre 2026)
          list = (ok(await this.sb.from('parties').select('data').eq('group_id', gid).order('updated_at', { ascending: false }).limit(200)) || []).map(r => fromDb(r.data)); list.forEach(g => { if (!this.pending(g.id)) this.vueServeur(g); }); this.cacheGames(list.filter(g => !this.pending(g.id)));
          // La liste complète du groupe : une copie qui n'y est plus a été effacée par quelqu'un d'autre. Pas une partie créée pendant la lecture.
          if (list.length < 200 && await this.compteOuvert()) { const la = new Set(list.map(g => g.id)); this.oublierCopies(Object.values(ls.get(this.cleParties(), {})).filter(g => g.groupId === gid && !la.has(g.id) && Math.max(g.updatedAt || 0, g.createdAt || 0) < debut - 60e3).map(g => g.id)); } }
        catch (e) { list = this.partiesCopie(); copie = true; }
        const q = ls.get(this.cleFile('file'), {}); Object.values(q).filter(g => g.groupId === this.gid).forEach(g => { list = list.filter(x => x.id !== g.id).concat(g.effacee ? [] : [g]); });
        this.lectureCopie = copie;   // la dernière lecture vient de la copie de l'appareil (base injoignable) : la page le dit (Banc d'essai L1, 24 décembre 2026)
        return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 200);
      }
      return Object.values(ls.get('pelland.games', {})).filter(g => (g.groupId || 'pelland') === this.gid).sort((a, b) => b.createdAt - a.createdAt);
    },
  });
  // Les parties gardent les équipes sous la forme { e1: [...], e2: [...] } (comme avant).
  function toDb(g) {
    const o = JSON.parse(JSON.stringify(g));
    if (Array.isArray(o.teams)) o.teams = { e1: o.teams[0], e2: o.teams[1] };
    return o;
  }
  function fromDb(o) {
    if (o && o.teams && !Array.isArray(o.teams)) o.teams = [o.teams.e1, o.teams.e2];
    return o;
  }
