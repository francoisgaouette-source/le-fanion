  // =====================================================================
  // La saison de la gang (Francois, 10 décembre 2026) : une mini-coupe. Le classement additionne les meilleures rondes de
  // 18 trous de chacun (cinq au départ, l'organisateur peut changer), au net par rapport à la normale. Plus les duels, les
  // records et le bilan de fin de saison. Tout est calculé avec les parties ; seul le réglage est gardé (données du groupe).
  // =====================================================================
  Object.assign(Store, {
    async lireGroupe(k, defaut) { if (this.mode === 'cloud') { const g = await this.gdata(); return g && g[k] != null ? g[k] : defaut; } return ls.get('fanion.groupe.' + k + '.' + this.gid, defaut); },
    async ecrireGroupe(k, v) { if (this.mode === 'cloud') return this.setGdata(k, v); ls.set('fanion.groupe.' + k + '.' + this.gid, v); },
  });
  const partiesSaison = an => (S.historyList || []).filter(g => g.status === 'terminée' && g.course && (g.players || []).length && anneeDe(g) === an);
  const deNom = n => { const p = prenomDe(n); return (/^[aeiouyhàâéèêëîïôùû]/i.test(p) ? "d’" : "de ") + p; };
  const signeClass = n => n === 0 ? 'E' : (n > 0 ? '+' : '−') + Math.abs(n);
  function classementSaison(parties, n) {
    const b = {};
    parties.forEach(g => g.players.forEach((p, i) => { const k = normGang(p.name); if (!k) return; const t = L.totals(g, i); if (t.played !== 18) return;
      (b[k] = b[k] || { k, nom: p.name, r: [] }).r.push(t.netToPar); }));
    return Object.values(b).map(x => { const m = x.r.slice().sort((p, q) => p - q).slice(0, n); return { ...x, compte: m.length, rondes: x.r.length, total: m.reduce((a, v) => a + v, 0), meilleures: m }; })
      .sort((x, y) => y.compte - x.compte || x.total - y.total || y.rondes - x.rondes || x.nom.localeCompare(y.nom, 'fr'));
  }
  function duelsSaison(parties) {
    const noms = {}, paires = {};
    parties.forEach(g => g.players.forEach((p, i) => { noms[normGang(p.name)] = p.name; g.players.slice(i + 1).forEach(q => { const k = [normGang(p.name), normGang(q.name)].sort(); if (k[0] && k[1] && k[0] !== k[1]) paires[k.join('|')] = k; }); }));
    return Object.values(paires).map(([a, b]) => ({ a: noms[a], b: noms[b], ka: a, kb: b, d: duel(parties, a, b) })).filter(x => x.d.n >= 2)
      .map(x => x.d.b > x.d.a ? { a: x.b, b: x.a, ka: x.kb, kb: x.ka, d: { ...x.d, a: x.d.b, b: x.d.a } } : x).sort((x, y) => y.d.n - x.d.n || (x.d.a - x.d.b) - (y.d.a - y.d.b));
  }
  // Les records : le meilleur de toute la gang, et le mien à côté
  function recordsSaison(parties) {
    const R = [['Meilleure ronde (brut)', -1, (g, i) => { const t = L.totals(g, i); return t.played === 18 ? t.gross : null; }, v => v + ' coups'],
      ['Meilleure ronde (net)', -1, (g, i) => { const t = L.totals(g, i); return t.played === 18 ? t.netToPar : null; }, signeClass],
      ['Meilleur neuf d’aller', -1, (g, i) => sommeTrous(g, i, 1, 9), v => v + ' coups'], ['Meilleur neuf de retour', -1, (g, i) => sommeTrous(g, i, 10, 18), v => v + ' coups'],
      ['Le plus d’oiselets en une ronde', 1, (g, i) => oiseletsDe(g, i) || null, v => v], ['Le plus gros gain', 1, (g, i) => { const v = Math.round(gainsPartie(g)[i] * 100) / 100; return v > 0 ? v : null; }, v => fmt$(v)]];
    return R.map(([titre, sens, f, txt]) => { let m = null, moi = null;
      parties.forEach(g => { const k = moiDans(g); g.players.forEach((p, i) => { const v = f(g, i); if (v == null) return; const mieux = x => !x || (sens < 0 ? v < x.v : v > x.v); if (mieux(m)) m = { v, nom: p.name }; if (i === k && mieux(moi)) moi = { v }; }); });
      return m ? { titre, nom: m.nom, v: txt(m.v), moi: moi ? txt(moi.v) : '' } : null; }).filter(Boolean);
  }
  // Le bilan : la remontée de l'année, les beaux coups, la rivalité, le plus assidu
  function bilanSaison(parties, n) {
    const out = [], cl = classementSaison(parties, n); if (!parties.length) return out;
    if (cl[0] && cl[0].compte) out.push(['🏆', 'En tête', `${cl[0].nom}, ${signeClass(cl[0].total)} au net sur ${cl[0].compte} ronde${cl[0].compte > 1 ? 's' : ''}.`]);
    let rem = null;
    parties.forEach(g => { if (g.custom && g.custom.id === 'sansjeu') return; let c = null; try { c = coursePartie(g); } catch (e) { } if (!c) return;
      const pire = c.suite.reduce((a, x) => x.avance < a.avance ? x : a, c.suite[0]), val = pire.avance; if (val < 0 && (!rem || val < rem.p)) rem = { p: val, h: pire.h, qui: listeFr(c.camp.map(i => prenomDe(g.players[i].name))), g }; });
    if (rem) out.push(['🚀', 'La plus grande remontée', `${rem.qui} : en arrière de ${String(Math.abs(Math.round(rem.p * 10) / 10)).replace('.', ',')} après le ${rem.h}, et la victoire à la fin (${court(rem.g.course.name)}).`]);
    const coups = [];
    parties.forEach(g => { const [a, b] = L.holeRange(g); for (let h = a; h <= b; h++) g.players.forEach((p, i) => { const v = L.getScore(g, h, i); if (v == null) return; const d = v - L.holeInfo(g, h, i).par; if (v === 1) coups.push([9, `Trou d’un coup ${deNom(p.name)} au ${h}, ${court(g.course.name)}`]); else if (d <= -2) coups.push([-d, `Aigle ${deNom(p.name)} au ${h}, ${court(g.course.name)}`]); }); });
    coups.sort((a, b) => b[0] - a[0]).slice(0, 3).forEach(c => out.push(['⛳', 'Coup de l’année', c[1] + '.']));
    const d = duelsSaison(parties).filter(x => x.d.n >= 3 && Math.abs(x.d.a - x.d.b) <= 1)[0]; if (d) out.push(['⚔️', 'La rivalité', `${prenomDe(d.a)} contre ${prenomDe(d.b)} : ${d.d.a}–${d.d.b} en ${d.d.n} parties.`]);
    const pres = {}; parties.forEach(g => g.players.forEach(p => { if (p.name) pres[p.name] = (pres[p.name] || 0) + 1; }));
    const as = Object.entries(pres).sort((a, b) => b[1] - a[1])[0]; if (as && as[1] > 1) out.push(['📅', 'Toujours là', `${as[0]}, ${as[1]} parties.`]);
    return out;
  }
  function anneeSaison() {
    const ans = [...new Set((S.historyList || []).filter(g => g.status === 'terminée').map(anneeDe))].filter(a => a > 2000).sort((a, b) => b - a);
    return { ans, an: S.saisonAn && ans.includes(S.saisonAn) ? S.saisonAn : ans[0] || new Date().getFullYear() };
  }
  const ligneAr = (rang, nom, petit, val) => `<li>${rang ? `<span class="ar-rang">${rang}</span>` : ''}<span class="ar-nom">${nom}${petit ? `<small>${petit}</small>` : ''}</span><b>${val}</b></li>`;
  const blocCarte = (t, corps) => `<section class="card"><h2>${t}</h2>${corps}</section>`;
  function vSaison() {
    $('#barTitle').textContent = 'La saison';
    if (S.historyList == null) { Store.listGames().then(l => { S.historyList = l; if (S.view === 'saison') render(); }).catch(() => { S.historyList = []; render(); }); return '<p class="note">Chargement…</p>'; }
    if (S.saison == null) { Store.lireGroupe('saison', {}).then(x => { S.saison = x || {}; if (S.view === 'saison') render(); }).catch(() => { S.saison = {}; render(); }); return '<p class="note">Chargement…</p>'; }
    const { ans, an } = anneeSaison(), n = +S.saison.n || 5, nom = S.saison.nom || 'La Coupe de la gang', parties = partiesSaison(an), cl = classementSaison(parties, n), moi = mesNoms(Store.gid);
    const du = duelsSaison(parties), miens = du.filter(x => moi.includes(x.ka) || moi.includes(x.kb)), rec = recordsSaison(parties), bi = bilanSaison(parties, n), monRang = cl.findIndex(x => moi.includes(x.k));
    const ligneDuel = x => { const inv = moi.includes(x.kb), a = inv ? x.b : x.a, b = inv ? x.a : x.b, va = inv ? x.d.b : x.d.a, vb = inv ? x.d.a : x.d.b;
      return ligneAr('', `${moi.includes(normGang(a)) ? 'Toi' : esc(a)} contre ${esc(b)}`, `${x.d.n} parties${x.d.egal ? `, ${x.d.egal} égalité${x.d.egal > 1 ? 's' : ''}` : ''}`, `${va}–${vb}`); };
    return mrTete(nom, `Saison ${an} : les ${n} meilleures rondes de chacun, au net.`, `${ans.length > 1 ? `<select id="saisonAn" aria-label="Saison">${ans.map(a => `<option ${a === an ? 'selected' : ''}>${a}</option>`).join('')}</select>` : ''}<button class="btn ghost mr-creer" type="button" data-saison="resultats">‹ Résultats</button>${parties.length ? '<button class="btn mr-creer" type="button" data-saison="partager">Partager</button>' : ''}`)
      + mrMoi('Ma saison', [[monRang >= 0 ? (monRang + 1) + (monRang ? 'e' : 'er') : '–', 'au classement', monRang === 0], [monRang >= 0 ? cl[monRang].rondes : 0, 'rondes de 18 trous']], '')
      + blocCarte('Le classement', cl.length ? `<ol class="ar-liste">${cl.map((x, i) => ligneAr(i + 1, esc(x.nom), `${x.compte} / ${n} ronde${x.compte > 1 ? 's' : ''} : ${x.meilleures.map(signeClass).join(', ')}`, signeClass(x.total))).join('')}</ol><p class="note">Seules les rondes de 18 trous complètes comptent. D’abord ceux qui ont le plus de rondes comptées, puis le plus petit total net.</p>` : '<p class="note">Le classement commence à la première ronde de 18 trous terminée.</p>')
      + `<div class="saison-2">${blocCarte('Les duels', du.length ? `<ul class="ar-liste">${(miens.length ? miens : du).slice(0, 6).map(ligneDuel).join('')}</ul><p class="note">Au net, quand les deux ont joué la même partie.</p>` : '<p class="note">Un duel commence quand deux joueurs ont fait deux parties ensemble.</p>')}
        ${blocCarte('Les records', rec.length ? `<ul class="ar-liste">${rec.map(r => ligneAr('', esc(r.titre), esc(r.nom) + (r.moi !== '' ? ` · toi : ${esc(String(r.moi))}` : ''), esc(String(r.v)))).join('')}</ul>` : '<p class="note">Les records arrivent avec les premières rondes.</p>')}</div>`
      + (bi.length ? blocCarte(an < new Date().getFullYear() || new Date().getMonth() >= 9 ? 'Le bilan de la saison' : 'La saison jusqu’ici', `<ul class="saison-bilan">${bi.map(([ic, t, x]) => `<li><span aria-hidden="true">${ic}</span><span><b>${esc(t)}</b>${esc(x)}</span></li>`).join('')}</ul>`) : '')
      + (canOrganize() ? `<section class="card org-form"><h2>Réglages de la coupe</h2><div class="org-2"><label>Nom<input id="saisonNom" type="text" maxlength="40" value="${esc(nom)}"></label><label>Rondes comptées<input id="saisonN" type="number" min="1" max="20" inputmode="numeric" value="${n}"></label></div><div class="row"><button class="btn small" type="button" data-saison="regler">Enregistrer</button></div></section>` : '');
  }
  async function partagerTexte(titre, text) {
    if (navigator.share) { try { await navigator.share({ title: titre, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    openSheet(`<h3>${esc(titre)}</h3><textarea id="ptTxt" rows="9">${esc(text)}</textarea><div class="row"><button class="btn small" id="ptCopie" type="button">Copier</button><button class="btn ghost small" data-close type="button">Fermer</button></div>`, sh => {
      sh.querySelector('#ptCopie').onclick = async () => { try { await navigator.clipboard.writeText(sh.querySelector('#ptTxt').value); toast('Copié.'); } catch (e) { sh.querySelector('#ptTxt').select(); } };
      sh.querySelector('[data-close]').onclick = closeSheet; });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-saison]'); if (!b) return; const a = b.dataset.saison;
    if (a === 'ouvrir') { go('saison', { saison: null }); return; }
    if (a === 'resultats') { go('live', { histTab: 'tout' }); return; }
    if (a === 'partager') { const n = +S.saison.n || 5, { an } = anneeSaison(), p = partiesSaison(an), cl = classementSaison(p, n), nom = S.saison.nom || 'La Coupe de la gang';
      partagerTexte(nom, [`🏆 ${nom}, saison ${an}`, ...cl.slice(0, 8).map((x, i) => `${i + 1}. ${x.nom} : ${signeClass(x.total)} (${x.compte}/${n})`), '', ...bilanSaison(p, n).slice(1).map(([ic, t, x]) => `${ic} ${t} : ${x}`)].join('\n')); return; }
    if (a === 'regler') { const v = { nom: ($('#saisonNom').value || '').trim().slice(0, 40), n: Math.max(1, Math.min(20, parseInt($('#saisonN').value, 10) || 5)) }; Store.ecrireGroupe('saison', v).then(() => { S.saison = v; render(); toast('C’est enregistré.'); }).catch(x => toast('Impossible : ' + x.message)); }
  });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'saisonAn') { S.saisonAn = +e.target.value; render(); } });
