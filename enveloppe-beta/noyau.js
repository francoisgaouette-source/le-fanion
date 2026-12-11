// L'enveloppe bêta de L'Établi : la même autour de chaque app en bêta (demande de Francois, 11 décembre 2026).
// Aucun mot propre à une app ici : tout ce qui change d'une app à l'autre vient de sa fiche (window.BETA_FICHE, beta-fiche.js).
// Morceaux : noyau.js (ce fichier), filet.js, visite.js, pastille.js, avis.js, porte.js (lance le tout), enveloppe.css, serveur.js.
(function () {
  "use strict";
  const F = window.BETA_FICHE;
  if (!F) return;
  const C = window.APP_CONFIG || {};
  // Essai sur l'ordinateur : seulement si l'app n'est branchée sur aucune base
  const essai = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !C.supabaseUrl;
  if (location.hostname !== F.adresse && !essai) return;   // ajoutée de force sur une autre adresse : elle ne fait rien
  let base = ""; try { base = new URL(C.supabaseUrl).hostname.split(".")[0]; } catch (e) { /* aucune base */ }
  if (!essai && base !== F.base) { console.error("Bêta : l'app n'est pas branchée sur sa base d'essai."); return; }   // l'écran reste fermé (serveur.js)

  const E = window.EnveloppeBeta = {
    F, config: C, adresse: new URLSearchParams(location.search), fetchVrai: window.fetch.bind(window),
    // Tu ou vous, selon la fiche
    T: (tu, vous) => (F.tu ? tu : vous),
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    pause: (ms) => new Promise((r) => setTimeout(r, ms)),
    // Petite mémoire de l'appareil (« beta.… ») : garde(k) lit, garde(k, v) écrit, garde(k, null) efface
    garde(k, v) { try { if (v === undefined) return localStorage.getItem("beta." + k) || ""; if (v) localStorage.setItem("beta." + k, v); else localStorage.removeItem("beta." + k); } catch (e) { /* rien */ } return ""; },
    // Une fonction de la base d'essai ; null si elle ne répond pas
    async rpc(fonction, args) {
      try {
        const tok = await HoldingAI.jeton(); if (!tok || essai) return null;
        const r = await E.fetchVrai(`https://${F.base}.supabase.co/rest/v1/rpc/` + fonction, { method: "POST",
          headers: { "Content-Type": "application/json", apikey: C.supabaseKey || C.supabaseAnonKey, Authorization: "Bearer " + tok }, body: JSON.stringify(args || {}) });
        return r.ok ? await r.json() : null;
      } catch (e) { return null; }
    },
    // Un mot qui passe, au bas de l'écran
    mot(texte) {
      const t = document.createElement("div"); t.className = "eb-mot"; t.setAttribute("role", "status"); t.textContent = texte;
      document.body.appendChild(t); setTimeout(() => t.remove(), 3500);
    },
    // Un rappel qui reste, jusqu'à « Compris »
    rappel(texte) {
      document.querySelectorAll(".eb-rappel").forEach((x) => x.remove());
      const t = document.createElement("div"); t.className = "eb-rappel"; t.setAttribute("role", "status");
      t.innerHTML = `<p>${E.esc(texte)}</p><button type="button">Compris</button>`;
      t.querySelector("button").onclick = () => t.remove(); document.body.appendChild(t);
    },
    // « Marc, Luc et Julie »
    et: (l) => (l.length < 2 ? l[0] || "" : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]),
    // Les noms de la visite : la personne, ses amis, puis des prénoms d'exemple. Deux prénoms pareils : on ajoute l'initiale du nom.
    noms(moi, amis, combien) {
      const norme = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
      const propre = (n) => String(n || "").trim().replace(/\s+/g, " ").slice(0, 60);
      const prenom = (n) => propre(n).split(" ")[0].replace(/(^|[-’'])(\p{Ll})/gu, (x, a, b) => a + b.toUpperCase());
      const vus = new Set(), l = [propre(moi)];
      (amis || []).map(propre).forEach((n) => { if (n && norme(n) !== norme(moi || "") && !vus.has(norme(n))) { vus.add(norme(n)); l.push(n); } });
      const vrais = l.slice(0, combien), p = vrais.map((n) => prenom(n) || E.T("Toi", "Vous"));
      const noms = p.map((x, i) => { if (!i || !p.some((y, j) => j !== i && norme(y) === norme(x))) return x;
        const fin = vrais[i].match(/ (\d+)$/), mots = vrais[i].split(" "); return fin ? `${x} ${fin[1]}` : mots.length > 1 ? `${x} ${mots[mots.length - 1][0].toUpperCase()}.` : x; });
      const libres = (F.exemples || []).filter((x) => !noms.some((y) => norme(y) === norme(x)));
      return Array.from({ length: combien }, (_, i) => (i < noms.length ? { nom: noms[i], exemple: false } : { nom: libres.shift(), exemple: true }));
    },
    // L'app peut être montrée : on lève le cran de sûreté (serveur.js)
    prete() { document.documentElement.dataset.beta = "prete"; },
    // La prise de l'app : elle prête ses outils à la visite (une ligne dans l'app, sans effet sans l'enveloppe). Vrai si l'enveloppe s'occupe de l'écran.
    prise(app, params) {
      try {
        if (E.visite && E.visite.isolee) { E.visite.demarrer(app); return true; }
        return !!(F.prise && F.prise(app, params, E));
      } catch (e) { console.error(e); return false; }
    },
  };
  E.enVisite = E.adresse.get("visite") === "1";
  const st = document.createElement("style");
  st.textContent = `:root{--eb-couleur:${F.couleurs.principale};--eb-fond:${F.couleurs.fond};--eb-guide:${F.couleurs.guide || F.couleurs.principale};--eb-action:${F.couleurs.action || F.couleurs.principale};--eb-titre:${F.couleurs.titre || "system-ui"}}${F.css || ""}`;
  document.head.appendChild(st);

  // Le lien personnel d'un testeur : ?ami=<code>&role=organisateur|participant, plus ce que la fiche demande (F.liens). Gardé sur
  // l'appareil jusqu'à la connexion, et retiré de l'adresse tout de suite. L'invitation d'un ami (F.invitation) survit à la connexion.
  try {
    const u = new URL(location.href), q = u.searchParams; let change = false;
    const liens = { ami: /^[A-Za-z0-9-]{4,30}$/, role: /^(organisateur|participant)$/, ...(F.liens || {}) };
    Object.entries(liens).forEach(([k, forme]) => { const v = q.get(k); if (v === null) return; if (forme.test(v)) E.garde(k, v); q.delete(k); change = true; });
    if (change) history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    const inv = F.invitation && q.get(F.invitation);
    if (inv && /^[\w-]{1,60}$/.test(inv)) E.garde("invitation", inv);
  } catch (e) { /* rien */ }
})();
