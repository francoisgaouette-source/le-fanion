// L'enveloppe bêta : la visite guidée (le déroulement). Les étapes et les textes viennent de la fiche (F.visite). Voir noyau.js.
// Elle tourne dans sa propre page (?visite=1), sur les vrais écrans : la mémoire de l'appareil y est une copie vide, l'app n'a plus
// de base, et le filet coupe les envois. La page d'après repart comme avant. Seul « <app>.visite » reste sur l'appareil :
// { uid, moi, amis, role, etape, etat: '' | 'finie' | 'passee' | 'pause' | 'invite' }.
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E || !E.F.visite) return;
  const F = E.F, K = F.app + ".visite", vrai = window.localStorage;
  const lire = () => { try { return JSON.parse(vrai.getItem(K) || "{}") || {}; } catch (e) { return {}; } };
  const noter = (x) => { try { vrai.setItem(K, JSON.stringify({ ...lire(), ...x })); } catch (e) { /* rien */ } };
  const ouvrir = (x) => { noter({ etape: 1, ...(x || {}), etat: "" }); location.href = location.pathname + "?visite=1"; };
  const quitter = (etat, ou) => { noter({ etat }); location.href = location.pathname + (ou || ""); };
  const V = E.visite = { lire, noter, ouvrir, isolee: false };
  // Les événements de la Pratique (programme.js) : mode « pratique »
  const journal = (nom, extra) => { try { if (E.programme) E.programme.visite(nom, extra); } catch (e) { /* rien */ } };

  // ---------- La page à part ----------
  if (E.enVisite) {
    try {
      const m = new Map(), garde = (k) => /^(hai|beta)\./.test(k) || k === K;   // la connexion (son jeton change) reste la vraie
      const faux = { getItem: (k) => (garde(k) ? vrai.getItem(k) : m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (garde(k)) vrai.setItem(k, v); else m.set(String(k), String(v)); },
        removeItem: (k) => { if (garde(k)) vrai.removeItem(k); else m.delete(k); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] || null, get length() { return m.size; } };
      Object.defineProperty(window, "localStorage", { configurable: true, get: () => faux });
      if (window.localStorage !== faux) throw new Error("mémoire");
      delete E.config.supabaseUrl;   // l'app n'a plus de base : elle tourne sur l'appareil seulement
      const t = lire(), noms = E.noms(t.moi, t.moi ? t.amis : [], F.visite.combien);
      V.monde = { noms, n: (i) => noms[i].nom, t, memo: {} };
      Object.entries(F.visite.monde(V.monde)).forEach(([k, v]) => faux.setItem(k, JSON.stringify(v)));
      V.isolee = true;
      // L'app n'a pas pris la visite : on n'y reste pas pris
      setTimeout(() => { if (!document.getElementById("eb-visite")) { console.error("Bêta : la visite n'a pas démarré."); quitter("passee"); } }, 15000);
    } catch (e) { console.error(e); quitter("passee"); }
  }

  // ---------- Le déroulement ----------
  V.demarrer = function (app) {
    if (document.getElementById("eb-visite")) return;
    const suites = F.visite.suites, suite = suites[V.monde.t.role] || suites.organisateur, N = suite.etapes.length;
    let k = Math.min(N, Math.max(1, +lire().etape || 1)), cible = "", aussi = "", marque = null, absente = 0, accord = null, tour = null;
    document.title = "Visite · " + F.nom; document.body.classList.add("eb-en-visite");
    const carte = document.createElement("section"); carte.id = "eb-visite"; carte.setAttribute("aria-label", "Visite guidée"); document.body.appendChild(carte);
    new ResizeObserver(() => document.documentElement.style.setProperty("--eb-h", carte.offsetHeight + "px")).observe(carte);

    const montrer = () => {
      const e = cible && [...document.querySelectorAll(cible)].find((x) => x.getClientRects().length);
      // Le repère a disparu de l'app : après 8 secondes, on saute l'étape au lieu de bloquer la personne
      if (cible && !e && !accord) { absente = absente || Date.now(); if (Date.now() - absente > 8000 && tour) { absente = 0; tour.echec(new Error("repère absent : " + cible)); } } else absente = 0;
      if (marque && marque === e) return;
      document.querySelectorAll(".eb-cible").forEach((x) => x.classList.remove("eb-cible"));
      marque = e || null; if (!e) return;
      e.classList.add("eb-cible"); e.scrollIntoView({ block: "center", behavior: "instant" });
    };
    const viser = (c, a) => { cible = c || ""; aussi = a || ""; marque = null; absente = 0; montrer(); };
    // Les outils d'une étape. dire({ texte, bouton, saisie, cible, aussi, exemples }) : se règle quand on touche le bouton de la carte.
    const outils = (r, i) => ({ app, ...V.monde, reprise: r.reprise, esc: E.esc, et: E.et,
      dire(o) {
        if (r.fini) return new Promise(() => { });
        const ex = [...V.monde.noms.filter((j) => j.exemple).map((j) => j.nom), ...(o.exemples || [])];
        carte.innerHTML = `<div class="eb-haut"><span class="eb-prat">PRATIQUE</span><span class="eb-pas">Étape ${i} sur ${N}</span><b>${E.esc(suite.etapes[i - 1].titre)}</b><button type="button" class="eb-passer" data-eb-pause aria-label="Reprendre plus tard"><span class="eb-long">Reprendre plus tard</span><span class="eb-court">Plus tard</span></button><button type="button" class="eb-passer" data-eb-passer>Passer</button></div>
<div class="eb-dit"><img src="${E.esc(F.guide.portrait)}" alt="${E.esc(F.guide.nom)}" width="44" height="44"><div aria-live="polite">${o.texte}</div></div>
${o.saisie ? `<textarea id="eb-saisie" rows="3" maxlength="160" aria-label="${E.esc(o.saisieNom || "")}">${E.esc(o.saisie)}</textarea>` : ""}${o.bouton ? `<button type="button" class="eb-btn" data-eb-ok>${E.esc(o.bouton)}</button>` : ""}
<p class="eb-note">Pratique : joueurs fictifs, rien n’est envoyé ni gardé.${ex.length ? ` ${E.esc(E.et(ex))} : prénom${ex.length > 1 ? "s" : ""} d’exemple.` : ""}</p>`;
        accord = null; const b = carte.querySelector("[data-eb-ok]"); if (b && !o.saisie) b.focus({ preventScroll: true });
        const p = o.bouton ? new Promise((f) => { accord = f; }) : new Promise(() => { });
        viser(o.cible, o.aussi); return p;
      },
      viser, saisie: () => (document.getElementById("eb-saisie") || {}).value || "",
      async pause(ms) { await E.pause(ms); if (r.fini) await new Promise(() => { }); },
      // max (secondes) : passé ce temps, l'étape est sautée ; sans max, on attend la personne
      async attendre(test, max) {
        for (const d = Date.now(); ;) {
          if (r.fini) await new Promise(() => { });
          let x = null; try { x = test(); } catch (e) { /* pas encore */ } if (x) return x;
          if (max && Date.now() - d > max * 1000) throw new Error("rien après " + max + " secondes");
          await E.pause(150);
        }
      } });
    async function derouler() {
      let reprise = k > 1;
      journal(reprise ? "tour_resumed" : "tour_started", { etape: String(k) });
      for (; k <= N; k++) {
        noter({ etape: k }); window.scrollTo(0, 0);
        const r = { fini: false, reprise };
        journal("step_viewed", { etape: nomEtape(k) });
        try { await new Promise((ok, non) => { tour = { echec: non }; Promise.resolve(suite.etapes[k - 1].jouer(outils(r, k))).then(ok, non); }); reprise = false; journal("step_completed", { etape: nomEtape(k) }); }
        catch (e) { console.error(`Bêta : visite, étape ${k} sautée.`, e); reprise = true; journal("step_skipped", { etape: nomEtape(k), erreur: "automatique" }); }
        r.fini = true; accord = null; viser("");
      }
      journal("tour_completed");
      await E.pause(400);   // laisser partir le dernier mot
      quitter("finie", suite.fin);
    }
    const nomEtape = (i) => String(suite.etapes[i - 1].id || i).slice(0, 40);
    // Pendant la visite, seuls la carte et l'endroit montré répondent ; toucher ailleurs fait signe à la carte
    const permis = (e) => e.target.closest && (e.target.closest("#eb-visite") || (cible && e.target.closest(cible)) || (aussi && e.target.closest(aussi)));
    const garde = (e) => {
      if (permis(e)) {
        if (e.type === "click" && e.target.closest("[data-eb-passer]")) { journal("step_skipped", { etape: nomEtape(k) }); E.pause(300).then(() => quitter("passee")); }
        else if (e.type === "click" && e.target.closest("[data-eb-pause]")) { journal("tour_paused", { etape: nomEtape(k) }); E.pause(300).then(() => quitter("pause")); }
        else if (e.type === "click" && e.target.closest("[data-eb-ok]")) { const f = accord; accord = null; if (f) f(); }
        return;
      }
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.type === "click") { carte.classList.remove("eb-ici"); void carte.offsetWidth; carte.classList.add("eb-ici"); }
    };
    window.addEventListener("click", garde, true); window.addEventListener("submit", garde, true);
    window.addEventListener("keydown", (e) => { if (/^(Tab|Shift|Arrow|Page|Home|End)/.test(e.key) || e.ctrlKey || e.metaKey) return; if (!permis(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    setInterval(montrer, 250);
    derouler();
  };

  // ---------- L'arrivée : une seule fois par compte sur cet appareil ; on la reprend où on l'a laissée ----------
  // Arrivé par l'invitation d'un ami : la vraie invitation d'abord, sans visite.
  V.arrivee = function (uid, moi, amis, o) {
    const v = lire(), memes = v.uid === uid, inv = E.garde("invitation"), role = E.garde("role");
    E.garde("role", null);
    const change = !!role && !(memes && v.etat) && role !== v.role;
    noter({ uid, moi, amis, ...(memes ? {} : { etat: "", etape: 1, role: "" }), ...(change ? { role, etape: 1 } : {}) });
    if (inv) {
      E.garde("invitation", null);
      if (!memes || !v.etat) noter({ etat: "invite" });
      if (!E.adresse.get(F.invitation)) location.replace(location.pathname + "?" + F.invitation + "=" + encodeURIComponent(inv));
      return;
    }
    if ((o && o.sansOuvrir) || (memes && v.etat) || (F.sansVisite || []).some((x) => E.adresse.has(x))) return;
    ouvrir({ etape: memes && !change ? v.etape || 1 : 1 });
  };
})();
