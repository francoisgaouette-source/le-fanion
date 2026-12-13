// L'enveloppe bêta : le programme bêta (lot 1, pilote du 19 décembre 2026). Voir noyau.js. Aucun mot propre à une app ici :
// les missions, la vidéo et les textes viennent de la fiche (F.programme, ex. beta-programme.js).
//  - le journal : chaque geste part au compte commun (rpc beta_noter, avec la session du testeur), dans une file gardée sur l'appareil.
//    Jamais de nom, de numéro, de jeton ni de contenu de formulaire. Un échec ne bloque jamais l'app : l'événement attend et repart.
//  - l'accueil : le rôle (s'il n'est pas connu), « Une minute avec <guide> » (Voir la vidéo / Passer), puis « À moi de jouer » (la Pratique).
//  - les missions : une à la fois (Je me lance, Un indice, Plus tard) ; la réussite est vérifiée par la fiche dans la base, jamais sur un clic.
//  - les questions de sortie (rpc beta_repondre) : facultatives, gardées une à une.
// Interrupteur : F.programme.actif === false, ou « beta.programme.off » sur l'appareil, coupe tout (l'app reste normale).
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E || !E.F.programme) return;
  const F = E.F, P0 = F.programme, T = E.T, esc = E.esc;
  if (P0.actif === false || E.garde("programme.off")) return;
  const COMPTE = "https://wwakxuzuhmdmweluafiz.supabase.co";
  const CLE = ((E.config.HOLDINGAI || {}).cle) || "sb_publishable_OyU2dc38EwE-kS8qdbkqpg_w2g-rTYd";
  const PARCOURS = P0.version || "pilote-1";
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const lireJ = (k, d) => { try { return JSON.parse(E.garde(k) || "null") || d; } catch (e) { return d; } };
  const ecrireJ = (k, v) => E.garde(k, v == null ? null : JSON.stringify(v));

  // ---------- Le compte commun (comme testeur_avis) ----------
  async function rpcCompte(fn, args) {
    const tok = window.HoldingAI && (await HoldingAI.jeton());
    if (!tok) throw new Error("sans session");
    const r = await E.fetchVrai(COMPTE + "/rest/v1/rpc/" + fn, { method: "POST",
      headers: { "Content-Type": "application/json", apikey: CLE, Authorization: "Bearer " + tok }, body: JSON.stringify(args || {}) });
    const d = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error((d && d.message) || "HTTP " + r.status), { statut: r.status, motif: (d && d.message) || "" });
    return d;
  }

  // ---------- Le journal ----------
  const appareil = () => { const w = Math.min(window.innerWidth || 0, screen.width || 9999); return w < 700 ? "telephone" : w < 1100 ? "tablette" : "ordinateur"; };
  const versionApp = () => { const s = document.querySelector('script[src*="app.js?v="]'); return s ? (s.getAttribute("src").split("v=")[1] || "").slice(0, 40) : ""; };
  function sessionId() { let s = ""; try { s = sessionStorage.getItem("beta.session") || ""; if (!s) { s = uuid(); sessionStorage.setItem("beta.session", s); } } catch (e) { s = s || uuid(); } return s; }
  const journal = [];   // ce qui est parti (ou aurait dû partir), pour l'essai sur l'ordinateur et la console du navigateur
  let envoiEnCours = false;
  async function vider() {
    if (envoiEnCours) return; envoiEnCours = true;
    try {
      let file = lireJ("programme.file", []);
      while (file.length) {
        const ev = file[0];
        try { await rpcCompte("beta_noter", { p: ev }); }
        catch (e) {
          // Refus définitif (événement mal formé, réservé, plafond) : on le laisse tomber ; panne ou sans session : on réessaiera
          if (e.statut && e.statut < 500 && e.statut !== 401 && e.statut !== 429) console.warn("Bêta : événement refusé", ev.nom, e.motif);
          else break;
        }
        file = lireJ("programme.file", []).filter((x) => x.id !== ev.id); ecrireJ("programme.file", file);
      }
    } finally { envoiEnCours = false; }
  }
  // noter("mission_offered", { mission: "sortie" }) : jamais d'exception
  function noter(nom, extra) {
    try {
      const ev = { id: uuid(), app: F.app, nom, le: new Date().toISOString(), role: P.role() || undefined, mode: E.enVisite ? "pratique" : "reel",
        session: sessionId(), version_app: versionApp() || undefined, version_parcours: PARCOURS, appareil: appareil(), ...(extra || {}) };
      Object.keys(ev).forEach((k) => ev[k] === undefined && delete ev[k]);
      journal.push(ev); if (P0.trace) console.info("Bêta · événement", ev.nom, ev);
      const file = lireJ("programme.file", []); file.push(ev); ecrireJ("programme.file", file.slice(-300));
      setTimeout(() => vider().catch(() => { }), 50);
    } catch (e) { /* le journal ne bloque jamais l'app */ }
  }
  const toutRenvoyer = () => { vider().catch(() => { }); if (P.questions) P.questions.renvoyer().catch(() => { }); };
  window.addEventListener("online", toutRenvoyer);
  setInterval(toutRenvoyer, 60000);

  // ---------- L'état du parcours (sur l'appareil, par compte) ----------
  // { uid, debut, role, accueil: '' | 'vu', missions: { id: { etat, aide, tentative } }, base: {}, premier: 0, questions: {}, questionsVues }
  const lire = () => lireJ("programme", {});
  const ecrire = (x) => { const v = { ...lire(), ...x }; ecrireJ("programme", v); return v; };
  const majMission = (id, x) => { const m = lire().missions || {}; m[id] = { ...(m[id] || {}), ...x }; ecrire({ missions: m }); return m[id]; };

  const P = E.programme = { noter, journal, lire, ecrire, vider, rpcCompte,
    role() { return lire().role || ""; } };

  // ---------- Petites fenêtres ----------
  function fenetre(html, classe) {
    fermer();
    const d = document.createElement("div"); d.id = "eb-prog"; d.className = "eb-prog " + (classe || ""); d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = `<div class="eb-prog-in"><div class="eb-prog-tete"><img src="${esc(F.guide.portrait)}" alt="" width="56" height="56"><span class="eb-etiq">BÊTA</span></div>${html}</div>`;
    document.body.appendChild(d); document.documentElement.classList.add("eb-prog-ouvert");
    const b = d.querySelector("button"); if (b) b.focus({ preventScroll: true });
    return d;
  }
  function fermer() { const d = document.getElementById("eb-prog"); if (d) d.remove(); document.documentElement.classList.remove("eb-prog-ouvert"); }
  P.fermer = fermer;

  // ---------- Le rôle ----------
  function choisirRole(ensuite) {
    const d = fenetre(`<h2>${T("Tu veux surtout…", "Vous voulez surtout…")}</h2><p>${esc(P0.questionRole || "")}</p>
<button type="button" class="eb-p-btn" data-role="organisateur">${esc(P0.roles.organisateur)}</button>
<button type="button" class="eb-p-btn eb-p-sec" data-role="participant">${esc(P0.roles.participant)}</button>
<p class="eb-p-note">${T("Tu pourras changer plus tard, dans la pastille BÊTA.", "Vous pourrez changer plus tard, dans la pastille BÊTA.")}</p>`);
    d.addEventListener("click", (e) => { const b = e.target.closest("[data-role]"); if (!b) return; fixerRole(b.dataset.role); fermer(); ensuite && ensuite(); });
  }
  function fixerRole(r) {
    if (r !== "organisateur" && r !== "participant") return;
    const avant = lire().role; ecrire({ role: r });
    if (E.visite) E.visite.noter({ role: r });
    if (avant !== r) noter("role_selected", { etape: avant ? "change" : "accueil" });
    Missions.dessiner();
  }
  P.fixerRole = fixerRole; P.choisirRole = choisirRole;

  // ---------- L'accueil : une minute avec le guide ----------
  const V0 = P0.video || {};
  function accueil(force) {
    ecrire({ accueil: "vu" });
    noter("video_shown");
    const d = fenetre(`<h2>${esc(V0.titre || "Une minute avec " + F.guide.nom)}</h2><p>${V0.accroche || ""}</p>
<button type="button" class="eb-p-btn" data-voir>Voir la vidéo</button><button type="button" class="eb-p-btn eb-p-sec" data-passer>Passer</button>`, "eb-accueil");
    d.querySelector("[data-voir]").onclick = () => video();
    d.querySelector("[data-passer]").onclick = () => { noter("video_skipped"); resume(false); };
    if (force) d.dataset.force = "1";
  }
  function resumeHtml() { return `<ol class="eb-p-resume">${(V0.resume || []).map((x) => `<li>${x}</li>`).join("")}</ol>`; }
  // Après la vidéo, ou sans elle : le résumé écrit et la suite
  function resume(apresVideo, panne) {
    const d = fenetre(`<h2>${apresVideo ? esc(V0.apres || "À toi de jouer") : esc(V0.titreResume || "En bref")}</h2>
${panne ? `<p class="eb-p-note">${T("La vidéo ne joue pas pour l’instant. Voici l’essentiel, en mots.", "La vidéo ne joue pas pour l’instant. Voici l’essentiel, en mots.")}</p>` : ""}
${apresVideo ? "" : resumeHtml()}<p>${esc(V0.invitation || "")}</p>
<button type="button" class="eb-p-btn" data-jouer>À moi de jouer</button><button type="button" class="eb-p-btn eb-p-sec" data-missions>${T("Aller tout de suite à mes missions", "Aller tout de suite à mes missions")}</button>`);
    d.querySelector("[data-jouer]").onclick = () => { fermer(); pratique(); };
    d.querySelector("[data-missions]").onclick = () => { fermer(); Missions.dessiner(true); };
  }
  function video() {
    if (!V0.src) { noter("video_error", { erreur: "video_absente" }); return resume(false, true); }
    const d = fenetre(`<h2>${esc(V0.titre || "")}</h2><video class="eb-p-video" controls playsinline preload="metadata" ${V0.affiche ? `poster="${esc(V0.affiche)}"` : ""}>
<source src="${esc(V0.src)}">${V0.sousTitres ? `<track kind="captions" srclang="fr" label="Français" src="${esc(V0.sousTitres)}" default>` : ""}</video>
<details class="eb-p-trans"><summary>Transcription</summary>${resumeHtml()}</details>
<button type="button" class="eb-p-btn" data-jouer>À moi de jouer</button>`, "eb-accueil");
    const v = d.querySelector("video"), vus = new Set(); let parti = false, fini = false;
    const panne = () => { if (fini) return; fini = true; noter("video_error", { erreur: "lecture" }); resume(false, true); };
    v.addEventListener("play", () => { if (!parti) { parti = true; noter("video_started"); } });
    v.addEventListener("timeupdate", () => { if (!v.duration) return; const q = Math.floor((v.currentTime / v.duration) * 4) * 25; if (q > 0 && q < 100 && !vus.has(q)) { vus.add(q); noter("video_progress", { etape: String(q), valeur: q }); } });
    v.addEventListener("ended", () => { if (fini) return; fini = true; noter("video_completed"); resume(true); });
    v.addEventListener("error", panne, true); v.querySelector("source").addEventListener("error", panne);
    d.querySelector("[data-jouer]").onclick = () => { if (!fini && parti) noter("video_progress", { etape: "quitte", valeur: v.duration ? Math.round((v.currentTime / v.duration) * 100) : 0 }); fermer(); pratique(); };
    v.play().catch(() => { /* le navigateur attend un toucher : les contrôles sont là */ });
  }
  P.accueil = accueil; P.video = video;

  // ---------- La Pratique (la visite isolée de l'enveloppe : visite.js) ----------
  function pratique() { if (!E.visite) return Missions.dessiner(true); E.garde("programme.retourPratique", "1"); E.visite.ouvrir({ role: P.role() || "organisateur" }); }
  P.pratique = pratique;

  // ---------- Les missions ----------
  const Missions = {
    liste() { return (P0.missions && P0.missions[P.role()]) || []; },
    etat(id) { return (lire().missions || {})[id] || {}; },
    restantes() { return this.liste().filter((m) => this.etat(m.id).etat !== "reussie"); },
    // La mission montrée : la première non réussie et non remise ; si toutes sont remises, elles reviennent
    courante() {
      const r = this.restantes(); if (!r.length) return null;
      const libre = r.find((m) => this.etat(m.id).etat !== "remise");
      if (libre) return libre;
      r.forEach((m) => majMission(m.id, { etat: "" })); return r[0];
    },
    offrir(m) {
      const s = this.etat(m.id);
      if (s.offerte) return;
      const t = (s.tentative || 0) + 1; majMission(m.id, { offerte: true, tentative: t });
      noter("mission_offered", { mission: m.id, tentative: t });
    },
    lancer(m) { majMission(m.id, { etat: "commencee" }); noter("mission_started", { mission: m.id, tentative: this.etat(m.id).tentative || 1 }); this.dessiner(); if (P0.lancer) try { P0.lancer(m, E); } catch (e) { /* rien */ } },
    indice(m) {
      const s = majMission(m.id, { aide: true, etat: "commencee" });
      noter("help_requested", { mission: m.id, tentative: s.tentative || 1 });
      E.rappel(F.guide.nom + " : " + m.indice); this.dessiner();
    },
    plusTard(m) {
      const s = majMission(m.id, { etat: "remise", offerte: false });
      noter("mission_deferred", { mission: m.id, tentative: s.tentative || 1 }); this.dessiner();
    },
    // Réussie, vérifiée par la fiche dans la base
    reussir(m) {
      const s = this.etat(m.id); if (s.etat === "reussie") return;
      majMission(m.id, { etat: "reussie", le: Date.now() });
      noter("mission_succeeded", { mission: m.id, tentative: s.tentative || 1, ...(s.aide ? { etape: "avec-indice" } : {}) });
      if (m.valeur) noter(m.valeur, { mission: m.id });
      const premier = m.premier && !lire().premier;
      if (premier) ecrire({ premier: Date.now() });
      const suite = this.courante();
      E.rappel(`${F.guide.nom} : ${m.bravo || "Bravo, c’est fait."}${suite ? " " + T("Prochaine mission : ", "Prochaine mission : ") + suite.titre + "." : ""}`);
      this.dessiner();
      if (premier && !lire().questionsVues) setTimeout(() => Questions.ouvrir("premier-succes"), 2500);
    },
    // Le résumé sur l'accueil (la fiche dit où : P0.ancre()), et la barre de la mission en cours ailleurs
    dessiner(montrer) {
      if (E.enVisite) return;
      document.querySelectorAll("#eb-missions").forEach((x) => x.remove());
      const barre = document.getElementById("eb-mission-barre"); if (barre) barre.remove();
      if (!P.role()) return;
      let ancre = null; try { ancre = P0.ancre && P0.ancre(); } catch (e) { ancre = null; }
      const liste = this.liste(), m = this.courante();
      let attente = false; try { attente = !!(m && P0.enAttente && P0.enAttente(m, P.ctx())); } catch (e) { attente = false; }
      if (ancre) {
        const c = document.createElement("section"); c.id = "eb-missions"; c.className = "eb-missions"; c.setAttribute("aria-label", "Mes missions bêta");
        const faites = liste.filter((x) => this.etat(x.id).etat === "reussie").length;
        const etapes = `<ul class="eb-m-liste">${liste.map((x) => { const s = this.etat(x.id).etat; return `<li class="${s === "reussie" ? "fait" : x === m ? "ici" : ""}">${s === "reussie" ? "✓" : x === m ? "●" : "○"} ${esc(x.titre)}${x.facultative ? " <small>(facultative)</small>" : ""}</li>`; }).join("")}</ul>`;
        let corps;
        if (!m) corps = `<h3>${T("Tes missions sont faites. Merci !", "Vos missions sont faites. Merci !")}</h3>${etapes}<div class="eb-m-actions"><button type="button" class="eb-p-btn eb-p-sec" data-m="questions">${T("Mes 3 questions (1 minute)", "Mes 3 questions (1 minute)")}</button></div>`;
        else if (attente) corps = `<h3>${esc(m.titre)}</h3><p><b>En attente d’une invitation.</b> ${esc(P0.attente || "")}</p><div class="eb-m-actions"><button type="button" class="eb-p-btn" data-m="pratique">${T("Essayer dans la Pratique", "Essayer dans la Pratique")}</button></div>`;
        else {
          const s = this.etat(m.id), enCours = s.etat === "commencee";
          corps = `<p class="eb-m-pas">Mission ${liste.indexOf(m) + 1} sur ${liste.length}${m.premier ? " · la plus importante" : ""}</p><h3>${esc(m.titre)}</h3><p>${esc(m.resultat)}</p>
<div class="eb-m-actions">${enCours ? `<span class="eb-m-encours">${T("C’est parti : à toi de trouver !", "C’est parti : à vous de trouver !")}</span>` : `<button type="button" class="eb-p-btn" data-m="lancer">Je me lance</button>`}
<button type="button" class="eb-p-btn eb-p-sec" data-m="indice">Un indice</button><button type="button" class="eb-p-lien" data-m="tard">Plus tard</button></div>
<details class="eb-m-reste"><summary>${T("Il te reste", "Il vous reste")} ${liste.length - faites} étape${liste.length - faites > 1 ? "s" : ""} sur ${liste.length}</summary>${etapes}</details>`;
        }
        c.innerHTML = `<div class="eb-m-tete"><img src="${esc(F.guide.portrait)}" alt="" width="40" height="40"><span class="eb-etiq">BÊTA · MES MISSIONS</span></div>${corps}`;
        ancre.prepend(c);
        if (m && !attente) this.offrir(m);
        if (montrer) c.scrollIntoView({ block: "start", behavior: "smooth" });
      } else if (m && !attente && this.etat(m.id).etat === "commencee") {
        const b = document.createElement("div"); b.id = "eb-mission-barre"; b.setAttribute("role", "status");
        b.innerHTML = `<span>🎯 ${esc(m.titre)}</span><button type="button" data-m="indice">Un indice</button><button type="button" data-m="tard">Plus tard</button>`;
        document.body.appendChild(b);
      } else if (montrer && P0.allerAccueil) { try { P0.allerAccueil(); } catch (e) { /* rien */ } }
    },
  };
  P.missions = Missions;
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("#eb-missions [data-m], #eb-mission-barre [data-m]"); if (!b) return;
    const m = Missions.courante(), a = b.dataset.m;
    if (a === "questions") return Questions.ouvrir("missions");
    if (a === "pratique") return pratique();
    if (!m) return;
    if (a === "lancer") Missions.lancer(m); else if (a === "indice") Missions.indice(m); else if (a === "tard") Missions.plusTard(m);
  });

  // Le contexte donné à la fiche pour vérifier : ses outils (prêtés par l'app), le début du parcours, une petite mémoire
  P.ctx = () => ({ app: E.outils || null, debut: lire().debut || Date.now(), base: lire().base || {}, garderBase: (k, v) => { const b = lire().base || {}; if (!(k in b)) { b[k] = v; ecrire({ base: b }); } return (lire().base || {})[k]; } });
  // La boucle : l'écran change → on redessine ; toutes les 6 secondes → la fiche vérifie dans la base
  let vue = null, verif = false, dernier = 0;
  async function verifier() {
    if (verif || document.hidden || !P.role() || !E.outils) return; verif = true; dernier = Date.now();
    try {
      const ctx = P.ctx(), cache = {};
      ctx.une = (k, f) => cache[k] || (cache[k] = Promise.resolve().then(f));   // une seule lecture de la base par tour
      for (const m of Missions.restantes()) {
        let ok = false; try { ok = await m.reussie(ctx); } catch (e) { ok = false; }
        if (ok) Missions.reussir(m);
      }
    } finally { verif = false; }
  }
  function boucle() {
    if (E.enVisite) return;
    let v = ""; try { v = P0.vue ? P0.vue() : ""; } catch (e) { v = ""; }
    const ancre = document.getElementById("eb-missions");
    if (v !== vue || (P0.ancre && !ancre && P0.ancre())) { vue = v; Missions.dessiner(); verifier(); }
    if (Date.now() - dernier > 6000) verifier();
  }

  // ---------- Les questions de sortie ----------
  const QS = [["expliquer", T("Comment expliquerais-tu " + F.nom + " à un ami ?", "Comment expliqueriez-vous " + F.nom + " à un ami ?")],
    ["aide", T("Qu’est-ce qui t’a le plus aidé ?", "Qu’est-ce qui vous a le plus aidé ?")],
    ["hesite", T("Où as-tu hésité ou décidé d’arrêter ?", "Où avez-vous hésité ou décidé d’arrêter ?")]];
  const Questions = {
    // Gardée sur l'appareil, puis envoyée ; sinon elle attend (renvoyer) et repart avec les événements
    async garder(q, texte, note) {
      const r = lire().questions || {}; r[q] = note != null ? note : texte; ecrire({ questions: r });
      const att = lireJ("programme.reponses", {}); att[q] = note != null ? { note } : { texte }; ecrireJ("programme.reponses", att);
      return this.renvoyer();
    },
    async renvoyer() {
      const att = lireJ("programme.reponses", {});
      for (const [q, v] of Object.entries(att)) {
        try { await rpcCompte("beta_repondre", { p_app: F.app, p_question: q, ...("note" in v ? { p_note: v.note } : { p_texte: v.texte }) }); }
        catch (e) { if (e.statut && e.statut < 500 && e.statut !== 401 && e.statut !== 429) { /* refusée pour de bon */ } else return false; }
        const a2 = lireJ("programme.reponses", {}); if (JSON.stringify(a2[q]) === JSON.stringify(v)) delete a2[q]; ecrireJ("programme.reponses", a2);
        noter("survey_answered", { etape: q, ...("note" in v ? { valeur: v.note } : {}) });
      }
      return true;
    },
    ouvrir(source) {
      ecrire({ questionsVues: Date.now() });
      const r = lire().questions || {};
      const d = fenetre(`<h2>${T("Une minute pour ton avis", "Une minute pour votre avis")}</h2><p class="eb-p-note">${T("Tout est facultatif. Chaque réponse est gardée dès que tu passes à la suivante.", "Tout est facultatif. Chaque réponse est gardée dès que vous passez à la suivante.")}</p>
${QS.map(([k, q]) => `<label class="eb-p-q">${esc(q)}<textarea rows="2" maxlength="2000" data-q="${k}">${esc(typeof r[k] === "string" ? r[k] : "")}</textarea></label>`).join("")}
<p class="eb-p-q">${T("C’était facile ? 1 = très difficile, 5 = très facile.", "C’était facile ? 1 = très difficile, 5 = très facile.")}</p>
<div class="eb-p-notes" role="group" aria-label="Facilité de 1 à 5">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-note="${n}" aria-pressed="${r.facilite === n}">${n}</button>`).join("")}</div>
<p class="eb-p-etat" role="status"></p><button type="button" class="eb-p-btn" data-fini>${T("C’est tout", "C’est tout")}</button>`, "eb-questions");
      const etat = d.querySelector(".eb-p-etat"), dit = (t) => { etat.textContent = t; };
      d.querySelectorAll("[data-q]").forEach((t) => t.addEventListener("change", async () => { dit(await this.garder(t.dataset.q, t.value.trim()) ? "Gardé." : "Pas envoyé pour l’instant : c’est gardé sur l’appareil."); }));
      d.querySelectorAll("[data-note]").forEach((b) => b.onclick = async () => {
        d.querySelectorAll("[data-note]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        dit(await this.garder("facilite", "", +b.dataset.note) ? "Gardé." : "Pas envoyé pour l’instant.");
      });
      d.querySelector("[data-fini]").onclick = async () => {
        // Une réponse tapée sans quitter la case
        for (const t of d.querySelectorAll("[data-q]")) { const v = t.value.trim(); if (v && v !== (lire().questions || {})[t.dataset.q]) await this.garder(t.dataset.q, v); }
        fermer(); E.mot(T("Merci ! L’équipe lit chaque réponse.", "Merci ! L’équipe lit chaque réponse."));
      };
      if (source) d.dataset.source = source;
    },
  };
  P.questions = Questions;

  // ---------- L'arrivée (porte.js) ----------
  // Dans la Pratique : la visite s'occupe de tout ; on note seulement le rôle connu
  P.arrivee = function (uid, moi, amis) {
    let s = lire();
    if (s.uid !== uid) { ecritureNeuve(uid); s = lire(); noter("first_login"); }
    // Le rôle donné par le lien personnel (?role=…) l'emporte la première fois ; sinon celui de la visite
    const v = E.visite ? E.visite.lire() : {}, lien = E.garde("role");
    if (E.visite) E.visite.arrivee(uid, moi, amis, { sansOuvrir: true });
    if (!s.role && (lien || v.role)) fixerRole(lien || v.role);
    else if (P.role() && E.visite) E.visite.noter({ role: P.role() });
    if (E.garde("programme.retourPratique")) {
      E.garde("programme.retourPratique", null);
      E.rappel(T("Tu es maintenant dans ton compte. Aucun message n’a été envoyé.", "Vous êtes maintenant dans votre compte. Aucun message n’a été envoyé."));
    }
    const plusTard = E.garde("invitation") || (F.sansVisite || []).some((x) => E.adresse.has(x));
    if (!plusTard && !lire().accueil) { if (!P.role()) choisirRole(() => accueil()); else accueil(); }
    else if (!P.role() && !plusTard) choisirRole();
    setInterval(boucle, 1000); boucle(); toutRenvoyer();
  };
  function ecritureNeuve(uid) { ecrireJ("programme", { uid, debut: Date.now(), missions: {}, base: {}, questions: {} }); }

  // ---------- Dans la Pratique : les événements de la visite (visite.js appelle P.visite) ----------
  P.visite = (nom, extra) => noter(nom, extra);
})();
