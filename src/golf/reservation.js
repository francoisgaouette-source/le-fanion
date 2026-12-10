  // =====================================================================
  // Coller le courriel de réservation (Francois, 10 décembre 2026) : on colle la confirmation du club ; l'app en tire le terrain,
  // la date, les heures de départ, le prix et la limite d'annulation. L'organisateur vérifie, puis l'invitation est remplie.
  // Tout se lit dans l'app : le courriel n'est envoyé nulle part.
  // =====================================================================
  const MOIS_LUS = { janv: 1, jan: 1, fevr: 2, fev: 2, feb: 2, mars: 3, mar: 3, avril: 4, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aout: 8, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12 };
  const sansAccent = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[  ]/g, ' ').toLowerCase().replace(/[’`]/g, "'");
  // Toutes les dates d'un texte : [{ iso, pos }]. Sans année : la prochaine fois que ce jour arrive.
  function datesLues(texte, auj) {
    const t = sansAccent(texte), out = [], a0 = new Date(auj), mois = 'janvier|janv|january|jan|fevrier|fevr|fev|february|feb|mars|march|mar|avril|avr|april|apr|mai|may|juin|june|jun|juillet|juil|july|jul|aout|august|aug|septembre|september|sept|sep|octobre|october|oct|novembre|november|nov|decembre|december|dec';
    const noMois = m => MOIS_LUS[Object.keys(MOIS_LUS).filter(x => m.startsWith(x)).sort((x, y) => y.length - x.length)[0]];
    const ajout = (a, m, j, pos) => {
      if (!(m >= 1 && m <= 12 && j >= 1 && j <= 31)) return; let an = a;
      if (!an) { an = a0.getFullYear(); if (new Date(an, m - 1, j, 23, 59) < a0) an++; }
      if (new Date(an, m - 1, j).getMonth() !== m - 1) return; out.push({ iso: `${an}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`, pos });
    };
    [
      [/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})\b/g, x => [+x[1], +x[2], +x[3]]],
      [/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d\d)\b/g, x => +x[2] > 12 ? [+x[3], +x[1], +x[2]] : [+x[3], +x[2], +x[1]]],   // jour/mois/année, sauf si c'est impossible
      [new RegExp(`\\b(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(?:de\\s+)?(${mois})\\b\\.?,?(?:\\s+(20\\d\\d))?`, 'g'), x => [+x[3] || 0, noMois(x[2]), +x[1]]],
      [new RegExp(`\\b(${mois})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d|\\s*[:h])(?:,?\\s+(20\\d\\d))?`, 'g'), x => [+x[3] || 0, noMois(x[1]), +x[2]]],
    ].forEach(([e, f]) => { let r; while ((r = e.exec(t))) ajout(...f(r), r.index); });
    return out.sort((x, y) => x.pos - y.pos);
  }
  // Toutes les heures : « 8 h 12 », « 8h », « 13:40 », « 8:12 AM »
  function heuresLues(texte) {
    const t = sansAccent(texte), out = [], e = /(?:^|[^\d:.,$-])(\d{1,2})(?:\s*:\s*(\d\d)(?::\d\d)?\s*(a\.?m\b|p\.?m\b)?|\s*h(?:eures?)?\s*(\d\d)?(?![a-z\d])|\s?(a\.?m\b|p\.?m\b))/g; let r;
    while ((r = e.exec(t))) {
      let h = +r[1]; const m = +(r[2] || r[4] || 0), ap = (r[3] || r[5] || '')[0]; if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
      if (h <= 23 && m <= 59) out.push({ h: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, pos: r.index });
    }
    return out;
  }
  function lireReservation(texte, courses, maintenant) {
    const auj = maintenant || Date.now(), t = sansAccent(texte);
    // Le bout de phrase qui parle d'annulation ne sert qu'à l'annulation ; celui qui dit quand le courriel est parti ne sert à rien
    const bouts = String(texte || '').split(/\n|(?<=[.;!?])\s+(?=[A-ZÉÀ])/), dAnn = b => /annul|cancel|rembours|refund/.test(sansAccent(b)), dEnvoi = b => /^\s*(envoye|sent|received|recu le|reserve le|booked on|commande le|date de reservation|booking date)\b/.test(sansAccent(b));
    const ann = bouts.filter(dAnn).join(' '), corps = bouts.filter(b => !dAnn(b) && !dEnvoi(b)).join('\n'), c0 = sansAccent(corps);
    const dates = datesLues(corps, auj), date = (dates.find(d => d.iso >= isoJour(auj)) || dates[0] || {}).iso || '';
    let hs = heuresLues(corps).filter(x => x.h >= '05:00' && x.h <= '20:30');
    const pres = hs.filter(x => /depart|tee|start|heure/.test(c0.slice(Math.max(0, x.pos - 45), x.pos + 1)) && !/arriv/.test(c0.slice(Math.max(0, x.pos - 30), x.pos + 1))); if (pres.length) hs = pres;
    const heures = [...new Set(hs.map(x => x.h))].sort();
    // Terrain : celui de la liste dont les mots propres sont dans le courriel
    const vides = ['club', 'golf', 'les', 'des', 'centre', 'activites', 'footgolf', 'course'];
    const note = c => { const m = sansAccent(c.name).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !vides.includes(x)), ok = m.filter(x => t.includes(x)).length; return m.length && ok / m.length >= .6 ? ok / m.length + m.length / 100 : 0; };
    const ter = (courses || []).map(c => ({ c, n: note(c) })).filter(x => x.n).sort((a, b) => b.n - a.n)[0];
    const nomLu = ter ? '' : (String(texte).match(/(?:[Cc]lub de golf|[Gg]olf [Cc]lub|[Gg]olf)\s+[A-ZÉÈÀ][\wÀ-ÿ'’-]*(?:[ -][A-ZÉÈÀ0-9][\wÀ-ÿ'’-]*){0,3}/) || String(texte).match(/(?:[A-ZÉÈÀ][\wÀ-ÿ'’-]* ){1,3}Golf(?: Club| Course)?/) || [''])[0];
    const prix = [], ep = /(\d{1,4}(?:[.,]\d{2})?)[ \t]*\$|\$[ \t]*(\d{1,4}(?:[.,]\d{2})?)/g; let r;
    while ((r = ep.exec(t))) { const v = parseFloat(String(r[1] || r[2]).replace(',', '.')); if (v > 0) prix.push({ v, par: /^[^\d$]{0,12}(par (joueur|personne|golfeur)|chacun|\/\s*(joueur|pers|player)|per (player|person|golfer)|each)/.test(t.slice(r.index + r[0].length).split('\n')[0]) || /(par|per) (joueur|personne|player|person)[^\n$]{0,6}$/.test(t.slice(Math.max(0, r.index - 24), r.index)) }); }
    const nj = t.match(/\b(\d{1,2})\s*(?:joueurs?|golfeurs?|players?|golfers?|personnes?)\b/) || t.match(/(?:joueurs|golfeurs|players|golfers|personnes)\s*:?\s*(\d{1,2})\b/);
    const n = nj ? +nj[1] : 0, pp = prix.find(p => p.par), tot = prix.length ? Math.max(...prix.map(p => p.v)) : 0;
    // Annulation : « 24 heures avant », ou une date
    let annule = ''; const av = sansAccent(ann).match(/(\d{1,3})\s*(h\b|heures?|hours?|jours?|days?)/);
    if (av && date) { const ms = new Date(`${date}T${heures[0] || '08:00'}`).getTime() - +av[1] * (/^(j|d)/.test(av[2]) ? 864e5 : 3600e3); annule = isoJour(ms) + 'T' + new Date(ms).toTimeString().slice(0, 5); }
    else if (ann) { const d = datesLues(ann, auj)[0], h = heuresLues(ann)[0]; if (d) annule = `${d.iso}T${h ? h.h : '17:00'}`; }
    return { course: ter ? ter.c.name : '', nomLu, date, heure: heures[0] || '', fin: heures.length > 1 ? heures[heures.length - 1] : '', departs: Math.max(1, heures.length > 1 ? heures.length : Math.ceil((n || 4) / 4)),
      prix: pp ? pp.v : tot && n > 1 && tot > 150 ? Math.round(tot / n * 100) / 100 : tot || '', annule };
  }
  function reservationSheet() {
    lireFormulaire();
    openSheet(`<h3>Coller le courriel de réservation</h3><p class="note">Copie le courriel de confirmation du club et colle-le ici. Il reste dans ton appareil.</p><textarea id="resaTxt" rows="9" aria-label="Le courriel du club"></textarea><div class="row"><button class="btn" type="button" data-lire>Lire le courriel</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-lire]').onclick = () => { const txt = sh.querySelector('#resaTxt').value; if (txt.trim().length < 10) return toast('Colle d’abord le courriel.'); verifierReservation(lireReservation(txt, S.courses)); };
    });
  }
  function verifierReservation(r) {
    const manque = [!r.course && 'le terrain', !r.date && 'la date', !r.heure && 'l’heure'].filter(Boolean);
    openSheet(`<h3>Vérifie avant de continuer</h3>${manque.length ? `<p class="note"><b>Je n’ai pas trouvé ${esc(listeFr(manque))}.</b>${!r.course && r.nomLu ? ` Le courriel parle de « ${esc(r.nomLu)} », qui n’est pas dans ta liste.` : ''}</p>` : '<p class="note">Voici ce que j’ai trouvé.</p>'}
      <div class="org-form"><label>Terrain<select id="rvT"><option value="">Choisir</option>${(S.courses || []).map(c => `<option value="${esc(c.name)}" ${c.name === r.course ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>Date<input type="date" id="rvD" value="${esc(r.date)}"></label><div class="org-2"><label>Premier départ<input type="time" id="rvH" value="${esc(r.heure)}"></label><label>Dernier départ<input type="time" id="rvF" value="${esc(r.fin)}"></label></div>
      <div class="org-2"><label>Foursomes réservés<input type="number" id="rvN" min="1" max="20" inputmode="numeric" value="${r.departs}"></label><label>Prix par joueur ($)<input type="number" id="rvP" min="0" step="0.01" inputmode="decimal" value="${esc(String(r.prix))}"></label></div>
      <label>Annulation possible jusqu’au<input type="datetime-local" id="rvA" value="${esc(r.annule)}"></label></div>
      <div class="row"><button class="btn" type="button" data-ok>Remplir l’invitation</button><button class="btn ghost small" type="button" data-close>Annuler</button></div>`, sh => {
      const v = s => sh.querySelector(s).value; sh.querySelector('[data-close]').onclick = closeSheet;
      sh.querySelector('[data-ok]').onclick = () => {
        const f = S.orgDraft; if (!f) return closeSheet(); if (!v('#rvT') || !v('#rvD') || !v('#rvH')) return toast('Il faut le terrain, la date et l’heure.');
        Object.assign(f, { course: v('#rvT'), dates: [v('#rvD') + 'T' + v('#rvH')], fins: [v('#rvF') > v('#rvH') ? v('#rvF') : ''], departs: Math.max(1, Math.min(20, +v('#rvN') || 1)), prix: Math.max(0, parseFloat(v('#rvP')) || 0), annule: v('#rvA') });
        // La date butoir : avant la limite d'annulation s'il y en a une, sinon avant la partie
        const jeu = new Date(f.dates[0]).getTime(), lim = f.annule ? Math.min(jeu, new Date(f.annule).getTime()) : jeu, dl = new Date(f.deadline + 'T' + f.heure).getTime();
        if (!(dl < lim)) { const b = Math.max(lim - 12 * 3600e3, Math.min(Date.now() + 3600e3, jeu - 3600e3)); f.deadline = isoJour(b); f.heure = new Date(b).toTimeString().slice(0, 5); }
        closeSheet(); render(); toast('L’invitation est remplie. Vérifie, puis envoie-la.');
      };
    });
  }
  // Le prix et la limite d'annulation, sur l'invitation et sur la page de la ronde
  const infosResa = o => [o.prix ? `${fmt$(o.prix)} par joueur` : '', o.annule > Date.now() ? `Annulation jusqu’au ${new Date(o.annule).toLocaleString('fr-CA', { weekday: 'short', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}` : ''].filter(Boolean);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-resa]') && S.orgDraft) { e.preventDefault(); reservationSheet(); } });
