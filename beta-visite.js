// La visite du Fanion sur le bêta : le monde d'essai en mémoire, les étapes et les textes de Samuel. Le déroulement (carte, « Passer »,
// reprise, ce qu'on peut toucher) est dans l’enveloppe commune (enveloppe.letabli.ai). L'app prête ses outils par EnveloppeBeta.prise (src/golf/module.js).
// Outils d'une étape (v) : app, noms, n(i), memo (partagé entre les étapes), reprise, dire, viser, saisie, pause, attendre, esc, et.
(function () {
  "use strict";
  const F = window.BETA_FICHE; if (!F) return;
  const $ = (s) => document.querySelector(s);
  const TERRAIN = { id: "visite-versant", name: "Centre de golf Le Versant – Versant 2", city: "Terrebonne",
    holes: [[5, 11], [4, 9], [4, 5], [3, 17], [4, 1], [3, 13], [4, 15], [4, 3], [5, 7], [3, 18], [4, 8], [3, 12], [5, 4], [4, 16], [4, 14], [5, 10], [3, 6], [4, 2]].map(([par, si]) => ({ par, si })),
    tees: [{ name: "Onyx", rating: 70.2, slope: 125 }] };
  // Qui gagne chaque trou, du 1 au 15 (-1 : égalité) ; au 16 : les scores des trois autres
  const GAGNANTS = [1, 0, 2, 1, 3, 0, 1, 0, 2, 1, 0, 3, 2, 1, -1], AU_16 = [null, 5, 6, 5];
  const sansAccent = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  // Celui qui dit non est toujours un prénom d'exemple
  const refus = (v) => F.exemples.find((x) => !v.noms.some((j) => sansAccent(j.nom) === sansAccent(x)));

  // ---------- Le monde (en mémoire) ----------
  function monde(v) {
    const ids = [...v.noms.map((j) => j.nom), refus(v)].map((nom, i) => ({ id: "v" + i, name: nom, groupId: "visite", membre: i !== 3, acct: "visite", authEmail: "visite", phone: "514555010" + i, createdAt: 1 }));   // v3 : le remplaçant, pas invité au départ
    return { "pelland.group": "visite", "pelland.me": v.n(0), "pelland.uid": "visite", "pelland.players": ids, "pelland.courses": [TERRAIN], "pelland.terrainPrincipal.visite": TERRAIN.name,
      "pelland.groups": { visite: { id: "visite", name: "Les joueurs de " + v.n(0), owner: "v0", nPlayers: 5 } },
      "pelland.mygroups": [{ gid: "visite", name: "Visite", playerId: "v0", playerName: v.n(0), owner: true }],
      "fanion.connaitre.pause": Date.now() + 9e9 };   // pas de fenêtre « faire connaître » à la fin de la partie d'essai
  }
  const quand = (dt) => { const d = new Date(dt); return d.toLocaleDateString("fr-CA", { weekday: "long" }) + " à " + d.getHours() + " h" + (d.getMinutes() ? " " + String(d.getMinutes()).padStart(2, "0") : ""); };
  // Le jour, l'heure et la mise écrits dans la phrase (sans IA) ; à défaut : samedi, 7 h 30, 2 $. Toujours au moins deux jours plus loin.
  function phrase(texte) {
    const t = sansAccent(texte), jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
    let j = jours.findIndex((x) => t.includes(x)); if (j < 0) j = 6;
    const m = String(texte || "").match(/\b(\d{1,2})\s*[h:]\s*([0-5]\d)?/i), h = m && +m[1] >= 5 && +m[1] <= 20 ? [+m[1], +(m[2] || 0)] : [7, 30];
    const d = new Date(); d.setHours(h[0], h[1], 0, 0); do d.setDate(d.getDate() + 1); while (d.getDay() !== j || d - Date.now() < 2 * 864e5);
    const p = String(texte || "").match(/(\d{1,3})\s*\$/);
    return { dt: d.getTime(), mise: p && +p[1] > 0 && +p[1] <= 20 ? +p[1] : 2 };
  }
  const champs = (dt) => { const d = new Date(dt), z = (x) => String(x).padStart(2, "0"); return { jour: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, heure: `${z(d.getHours())}:${z(d.getMinutes())}` }; };
  function partie(v, finie) {
    const L = v.app.L, scores = {}; GAGNANTS.forEach((w, k) => { const par = TERRAIN.holes[k].par;
      scores[k + 1] = [0, 1, 2, 3].map((i) => w < 0 ? par + (i > 1 ? 1 : 0) : i === w ? par - (k % 5 === 1 ? 1 : 0) : par + 1 + ((i + k) % 3 === 0 ? 1 : 0)); });
    scores[16] = AU_16.slice();
    const g = { id: "VISITE", groupId: "visite", ownerUid: "visite", responsable: 0, createdAt: Date.now(), course: TERRAIN, mode: "bas", format: "skins", perPoint: v.memo.mise || 2, stake: 0,
      players: L.buildPlayers(TERRAIN, v.noms.map((j) => ({ name: j.nom, index: 12, tee: "Onyx" })), "bas"), currentHole: 16, firstHole: 1, lastHole: 18, scores, events: {}, status: "en cours" };
    return finie ? finir(g) : g;
  }
  // Les deux derniers trous : égalité au 17, et le 18 va à la personne qui visite
  function finir(g) { if (g.scores[16][0] == null) g.scores[16][0] = 5; g.scores[17] = [3, 3, 4, 4]; g.scores[18] = [4, 5, 5, 6]; g.currentHole = 18; g.status = "terminée"; g.finishedAt = Date.now(); return g; }
  // Qui paie qui : [[de, à, montant]…]
  function reglement(gains) {
    const doit = gains.map((x, i) => ({ i, v: -x })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v), recoit = gains.map((x, i) => ({ i, v: x })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v), l = [];
    for (const d of doit) for (const r of recoit) { const x = Math.min(d.v, r.v); if (x > 0) { l.push([d.i, r.i, x]); d.v -= x; r.v -= x; } }
    return l;
  }
  const argent = (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x) + " $";
  async function enregistrer(v, patch) {
    const { Store, S } = v.app, o = { ...(await Store.getOffre(v.memo.o.id)), ...patch }; await Store.saveOffre(o); v.memo.o = o;
    S.offres = await Store.listOffres(); if (S.view === "offre") S.offre = o; v.app.render();
  }
  const reponse = (v, nom, dt, oui) => ({ ["rep_" + v.app.presKey(nom)]: { name: nom, dates: oui ? [dt] : [], non: oui ? [] : [dt], at: Date.now() } });
  // L'invitation telle qu'elle est après l'envoi (aussi quand on reprend au milieu)
  function invitation(v, jour, par) {
    const d = phrase(""), dt = jour || d.dt, p = par || 0; v.memo.mise = v.memo.mise || d.mise;
    return { id: "visite", groupId: "visite", course: TERRAIN.name, place: "", dates: [dt], deadline: Math.max(Date.now() + 36e5, dt - 14 * 36e5), departs: 1, rappels: [], relanceH: 0, trous: "18", by: v.n(p), createdAt: Date.now(),
      invites: [v.n(0), v.n(1), v.n(2), p ? v.n(3) : refus(v)], jeux: { [dt]: { format: "skins", perPoint: v.memo.mise } }, ...reponse(v, v.n(p), dt, true) };
  }
  const formulaire = (v, jour, heure, butoir) => { v.app.nouvelleInvitation(); Object.assign(v.app.S.orgDraft, { departs: 1, deadline: butoir, dates: [jour ? jour + "T" + heure : ""], course: TERRAIN.name }); v.app.render(); };
  // Se mettre à la place d'un joueur (0 : soi)
  async function suis(v, i, organise) {
    const { ls, S, Store } = v.app, l = ls.get("pelland.players", []); l.forEach((p) => { p.membre = true; }); ls.set("pelland.players", l); S.players = await Store.listPlayers();
    ls.set("pelland.me", v.n(i)); ls.set("pelland.mygroups", [{ gid: "visite", name: "Visite", playerId: "v" + i, playerName: v.n(i), owner: organise }]); S.myPlayers = await Store.myGroupList();
  }
  const fermee = () => $("#sheetWrap").hidden;

  // ---------- Les étapes ----------
  const creer = { id: "creer", titre: "Organise ta partie", async jouer(v) {
    const { S, go, render } = v.app; S.offres = []; go("quatuors", { rondeSel: null, rondeTab: null, orgDraft: null });
    const toi = v.n(0) === "Toi" ? "" : " " + v.esc(v.n(0)), non = refus(v);
    await v.dire({ texte: `<b>Salut${toi} ! Je suis Samuel, ton caddie.</b> Deux minutes, rien ne part. On organise ta partie de samedi : écris-la en une phrase, ou garde la mienne.`,
      saisie: `Samedi à 7 h 30 au Versant avec ${v.n(1)}, ${v.n(2)} et ${non}. On joue aux skins à 2 $.`, saisieNom: "Ta partie, en une phrase", bouton: "Créer ma partie", exemples: [non] });
    const d = phrase(v.saisie()), q = champs(d.dt); v.memo.mise = d.mise; v.memo.dt = d.dt;
    v.dire({ texte: "<b>Parfait.</b> Regarde : je remplis la partie pour toi.", exemples: [non] });
    formulaire(v, "", "", champs(d.dt - 864e5).jour);
    v.viser("#ofCourse"); await v.pause(900);
    S.orgDraft.dates = [q.jour]; render(); v.viser('[data-ofd="0"]'); await v.pause(900);
    S.orgDraft.dates = [q.jour + "T" + q.heure]; render(); v.viser('[data-ofdeb="0"]'); await v.pause(900);
  } };
  const inviter = { id: "inviter", titre: "Invite ta gang", async jouer(v) {
    const { S, go, ls, Store } = v.app, non = refus(v), exemples = [non];
    if (v.reprise || !S.orgDraft) {   // le formulaire déjà rempli
      const d = phrase(""), q = champs(d.dt); v.memo.dt = d.dt; v.memo.mise = d.mise; S.offres = [];
      go("quatuors", { rondeSel: null, rondeTab: null, orgDraft: null }); formulaire(v, q.jour, q.heure, champs(d.dt - 864e5).jour);
    }
    v.dire({ texte: `<b>Ta partie est prête : ${v.esc(quand(v.memo.dt))}, au Versant.</b> Touche « Envoyer l’invitation » pour inviter ${v.esc(v.et([v.n(1), v.n(2), non]))}.`, cible: '[data-of="envoyer"]', exemples });
    await v.attendre(() => (S.offres || []).length && !S.orgDraft);
    const dt = S.offres[0].dates[0], anc = S.offres[0].id;
    v.dire({ texte: "<b>C’est parti.</b> Les réponses rentrent toutes seules…", exemples });
    await Store.deleteOffre(anc); v.memo.o = invitation(v, dt); await Store.saveOffre(v.memo.o); S.offres = await Store.listOffres();
    go("quatuors", { rondeSel: v.memo.o.id + "|" + dt, rondeTab: null, orgDraft: null }); v.viser('[data-visite="reponses"]');
    for (const [nom, oui, mot] of [[v.n(1), true, "J’y serai !"], [v.n(2), true, "Compte sur moi."], [non, false, "Désolé, je suis au chalet."]]) {
      await v.pause(1700); await enregistrer(v, reponse(v, nom, dt, oui));
      v.dire({ texte: `<b>${v.esc(nom)} ${oui ? "vient" : "ne vient pas"}.</b> « ${mot} »`, cible: '[data-visite="reponses"]', exemples });
    }
    await v.pause(2200);
    const l = ls.get("pelland.players", []); l.forEach((p) => { p.membre = true; }); ls.set("pelland.players", l); S.players = await Store.listPlayers();
    ls.set("fanion.remplacants.visite", ["v3"]);
    await enregistrer(v, { foursomes: { [dt]: [{ joueurs: [v.n(0), v.n(1), v.n(2)], responsable: v.n(0) }] }, remplace: { [dt]: { partants: [non] } } });
    for (;;) {
      v.dire({ texte: `<b>Il manque une personne.</b> Je te propose ${v.esc(v.n(3))}. Touche « Trouver un remplaçant ».`, cible: "[data-remplacer]", exemples });
      await v.attendre(() => !fermee() && $("#sheet [data-rp]"));
      v.dire({ texte: `${v.esc(v.n(3))} est déjà coché. Touche <b>« Offrir la place »</b>.`, cible: "#sheet [data-ok]", exemples });
      await v.attendre(fermee);
      const x = await Store.getOffre(v.memo.o.id); if ((((x.remplace || {})[dt] || {}).noms || []).length) { v.memo.o = x; break; }
    }
  } };
  const recevoir = { id: "recevoir", titre: "Le côté de l’invité", async jouer(v) {
    const { S, go, Store } = v.app, non = refus(v);
    if (!v.memo.o || v.reprise) {   // la place déjà offerte
      const o = invitation(v), dt = o.dates[0];
      v.memo.o = Object.assign(o, reponse(v, v.n(1), dt, true), reponse(v, v.n(2), dt, true), reponse(v, non, dt, false), { foursomes: { [dt]: [{ joueurs: [v.n(0), v.n(1), v.n(2)], responsable: v.n(0) }] }, remplace: { [dt]: { partants: [non], noms: [v.n(3)] } } });
      await Store.saveOffre(o); S.offres = await Store.listOffres();
    }
    const dt = v.memo.o.dates[0];
    await suis(v, 3, false); go("offre", { offreId: v.memo.o.id });
    v.dire({ texte: `<b>Voici ce que ${v.esc(v.n(3))} reçoit.</b> Le texto ouvre cette page. Mets-toi à sa place : touche « Oui ».`, cible: `[data-orep="${dt}|1"]` });
    await v.attendre(() => S.offre && ((S.offre["rep_" + v.app.presKey(v.n(3))] || {}).dates || []).length);
    await v.dire({ texte: `<b>Un toucher, et c’est fait.</b> ${v.esc(v.n(3))} a la place : vous êtes quatre. Pas d’appels, pas de chaîne de textos.`, bouton: "Aller jouer", cible: '[data-visite="foursome"]' });
    await suis(v, 0, true);
  } };
  // Qui arrive comme participant (lien role=participant) : l'invitation d'un ami, dans ses propres souliers
  const repondre = { id: "repondre", titre: "On t’invite", async jouer(v) {
    const { S, go, Store } = v.app, o = invitation(v, 0, 1), dt = o.dates[0]; v.memo.o = Object.assign(o, reponse(v, v.n(2), dt, true), reponse(v, v.n(3), dt, true));
    await Store.saveOffre(o); S.offres = await Store.listOffres(); await suis(v, 0, false); go("offre", { offreId: o.id });
    const toi = v.n(0) === "Toi" ? "" : " " + v.esc(v.n(0));
    v.dire({ texte: `<b>Salut${toi} ! Je suis Samuel, ton caddie.</b> Deux minutes, rien ne part. ${v.esc(v.n(1))} t’invite à jouer : touche « Oui ».`, cible: `[data-orep="${dt}|1"]` });
    await v.attendre(() => S.offre && ((S.offre["rep_" + v.app.presKey(v.n(0))] || {}).dates || []).length);
    await v.dire({ texte: "<b>Un toucher, et tu as ta place.</b> Je te rappelle la date, et tout le monde voit qui vient.", bouton: "Aller jouer" });
    await suis(v, 0, true);
  } };
  const jouer = { id: "jouer", titre: "Au 16e trou", async jouer(v) {
    const { S, Store, openGame, neufGains, L } = v.app;
    const g = partie(v, false); S.historyList = []; await Store.saveGame(g); openGame(g.id); await v.attendre(() => S.game && S.view === "game", 10);
    const p = g.perPoint, gn = neufGains(g), m = gn.indexOf(Math.max(...gn)), d = (x) => `${x} $`;
    for (;;) {
      v.dire({ texte: `<b>Vous êtes au 16, aux skins à ${d(p)}.</b> Le plus bas score, s’il est seul, gagne ${d(p)} de chacun. Le 15 a fini égal : ce trou compte double. ${v.esc(v.n(m))} mène à ${d(gn[m])}, tu es à ${d(gn[0])}. Touche « Saisir le score ».`, cible: '[data-visite="score"]' });
      await v.attendre(() => !fermee() && $("#sheet [data-save]"));
      v.dire({ texte: `La normale est 5. <b>Choisis ton score</b> : 4 pour gagner ${d(p * 6)}, 5 pour l’égalité.`, cible: "#sheet .as-row:first-child .as-opts" });
      await v.attendre(() => fermee() || $('#sheet .as-n[data-p="0"][aria-pressed="true"]'));
      if (!fermee()) v.dire({ texte: "Touche <b>« Enregistrer »</b> et regarde l’argent bouger.", cible: "#sheet [data-save]", aussi: "#sheet .as-row:first-child .as-opts" });
      await v.attendre(fermee);
      if (S.game && L.getScore(S.game, 16, 0) != null) break;
    }
    const a = neufGains(S.game), gagne = a[0] > gn[0], perd = a[0] < gn[0];
    await v.dire({ texte: `<b>${gagne ? `Tu gagnes ${d(p * 6)} !` : perd ? `${v.esc(v.n(a.findIndex((x, i) => x > gn[i])))} gagne le trou.` : "Égalité : l’argent passe au 17."}</b> Tu es à ${argent(a[0])}. Je compte tout, et tout le monde le voit.`, bouton: "Finir la partie", cible: '[data-visite="classement"]' });
    v.memo.partie = JSON.parse(JSON.stringify(S.game));
  } };
  const regler = (bouton) => ({ id: "regler", titre: "C’est réglé", async jouer(v) {
    const { S, Store, openGame, neufGains } = v.app;
    const g = v.memo.partie ? finir(v.memo.partie) : partie(v, true); S.historyList = []; await Store.saveGame(g); openGame(g.id);
    await v.attendre(() => S.game && S.game.status === "terminée" && S.view === "game", 10); window.scrollTo(0, 0);
    const gn = neufGains(g), l = reglement(gn);
    await v.dire({ texte: `<b>${gn[0] > 0 ? `Tu finis à ${argent(gn[0])} !` : "La partie est finie."}</b> ${l.map(([x, y, m]) => x === 0 ? `Tu dois ${m} $ à ${v.esc(v.n(y))}` : `${v.esc(v.n(x))} ${y === 0 ? `te doit ${m} $` : `doit ${m} $ à ${v.esc(v.n(y))}`}`).join(", ")}. Pas de calcul, pas de chicane.`, bouton, cible: '[data-visite="argent"]' });
  } });

  F.visite = { combien: 4, monde, suites: {
    organisateur: { etapes: [creer, inviter, recevoir, jouer, regler("À moi de jouer")], fin: "" },   // ensuite : les missions (beta-programme.js)
    participant: { etapes: [repondre, jouer, regler("Voir mes invitations")], fin: "" },
  } };
})();
