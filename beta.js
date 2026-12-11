// beta.js — la version bêta du Fanion (beta.lefanion.ai), réservée aux testeurs (décision de Francois, 7 décembre 2026).
// Le serveur du bêta (worker-beta.js) ajoute ce fichier à la page ; sur app.lefanion.ai, il n'est jamais chargé.
// - Seuls les testeurs bêta (code de testeur actif, créé dans la console de L'Établi) passent la porte.
//   Les autres voient « réservé aux testeurs », avec : me connecter, entrer mon code, ou aller à la vraie app.
// - Une pastille « BÊTA » reste en haut, dans la bande verte (demande de Francois, 7 décembre 2026) : elle ouvre un menu pour
//   voir l'app comme participant gratuit, participant payant ou organisateur (mode de testeur), et pour donner son avis.
// - Rien ne part pour vrai : textos, notifications, partages et envois du compte sont simulés (filet ici, et textos-push.js). : elle ouvre l'avis de vive voix (menu de Philippe, porte.js).
// - Tout est bidon : le bêta a sa propre base (« Le Fanion bêta », config.js), où chaque testeur a son monde d'essai
//   (son groupe, 12 faux golfeurs, 2 invitations), créé à sa première visite et remis à neuf par « Recommencer ».
(function () {
  "use strict";
  if (!/^beta\.|\.workers\.dev$|^localhost$/.test(location.hostname)) return;
  const VRAIE = "https://app.lefanion.ai/";
  const VERT = "#2D562B";
  const css = `#beta-porte{position:fixed;inset:0;z-index:2147483100;background:#f2eadb;color:#1d1b18;overflow:auto;
font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:calc(32px + env(safe-area-inset-top)) 20px 32px}
#beta-porte .in{max-width:440px;margin:0 auto}#beta-porte h1{font:800 28px/1.15 Fraunces,Georgia,serif;color:${VERT};margin:8px 0 12px}
#beta-porte .etiq{display:inline-block;background:${VERT};color:#fff;font-weight:700;font-size:13px;letter-spacing:.08em;border-radius:99px;padding:3px 12px}
#beta-porte .carte{background:#fff;border-radius:14px;padding:16px 18px;margin:16px 0}
#beta-porte button,#beta-porte a.b{display:block;box-sizing:border-box;width:100%;min-height:50px;margin:10px 0 0;border:0;border-radius:12px;background:${VERT};color:#fff;
font:600 17px/50px inherit;font-family:inherit;text-align:center;text-decoration:none;cursor:pointer}
#beta-porte a.b.sec,#beta-porte button.sec{background:#fff;color:${VERT};border:1.5px solid ${VERT}}
#beta-porte input{box-sizing:border-box;width:100%;min-height:48px;border:1.5px solid #cfc6b5;border-radius:10px;padding:0 12px;font:600 18px inherit;font-family:inherit;text-transform:uppercase;letter-spacing:.06em}
#beta-porte .err{color:#a1281e;margin:8px 0 0}#beta-porte p{margin:8px 0}
#beta-pastille{position:fixed;top:calc(14px + env(safe-area-inset-top));left:330px;transform:none;z-index:2147483000;background:#fff;color:${VERT};
border:2px solid #fff;border-radius:99px;padding:7px 16px;font:800 15px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;letter-spacing:.06em;
box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer;white-space:nowrap}
@media (max-width:700px){#beta-pastille{left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top));padding:6px 14px;font-size:14px}}
#beta-menu{position:fixed;top:calc(60px + env(safe-area-inset-top));left:330px;transform:none;z-index:2147483001;width:min(320px,calc(100vw - 24px));background:#fff;color:#1d1b18;
border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:10px;font:15px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
#beta-menu .t{margin:4px 8px 6px;font-weight:800;color:${VERT};letter-spacing:.04em;text-transform:uppercase;font-size:12px}
#beta-menu button{display:block;width:100%;text-align:left;background:none;border:0;border-radius:10px;padding:9px 10px;cursor:pointer;font:inherit;color:inherit}
#beta-menu button:hover{background:#f2eadb}#beta-menu button[aria-pressed="true"]{background:#e3eedf}
#beta-menu b{display:block}#beta-menu small{color:#6b665e}#beta-menu hr{border:0;border-top:1px solid #eee5d6;margin:6px 4px}
#beta-menu .n{margin:6px 8px 4px;font-size:12px;color:#6b665e}
@media (max-width:700px){#beta-menu{left:50%;transform:translateX(-50%);top:calc(50px + env(safe-area-inset-top))}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function porte(html) {
    let d = document.getElementById("beta-porte");
    if (!d) {
      d = document.createElement("div"); d.id = "beta-porte"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
      (document.body || document.documentElement).appendChild(d);
    }
    d.innerHTML = `<div class="in"><span class="etiq">BÊTA</span><h1>Le Fanion, version bêta</h1>${html}</div>`;
    document.documentElement.style.overflow = "hidden";
    return d;
  }
  // La base d'essai « Le Fanion bêta » (config.js) : chaque testeur y a son monde d'essai, créé à sa première visite.
  // Renvoie true si la page se recharge (monde tout juste créé ou effacé).
  async function monde(fonction, args) {
    try {
      const C = window.APP_CONFIG || {}, tok = await HoldingAI.jeton();
      if (!tok || !/xeftjlqxiztslnpxgocz/.test(C.supabaseUrl || "")) return false;
      const r = await fetchVrai(C.supabaseUrl + "/rest/v1/rpc/" + fonction, { method: "POST",
        headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + tok }, body: JSON.stringify(args || {}) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && (d.nouveau || fonction === "beta_recommencer")) { location.reload(); return true; }
    } catch (e) { /* rien : l'app reste utilisable */ }
    return false;
  }
  let ou = {};   // { gang: membre du groupe commun, ici: "gang" | "essai" }
  async function rpc(fonction, args) {
    try {
      const C = window.APP_CONFIG || {}, tok = await HoldingAI.jeton();
      if (!tok || !/xeftjlqxiztslnpxgocz/.test(C.supabaseUrl || "")) return null;
      const r = await fetchVrai(C.supabaseUrl + "/rest/v1/rpc/" + fonction, { method: "POST",
        headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + tok }, body: JSON.stringify(args) });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  }
  // Les comptes à essayer (les mêmes que la carte « Mode bêta » du profil) : l'app lit le mode au démarrage
  const MODES = [["gratuit", "Joueur", "Ce que voit un joueur qui ne paie pas"], ["payant", "Joueur Plus", "Le forfait Joueur Plus"],
    ["organisateur", "Capitaine", "Celui qui organise le groupe"]];
  const NOM_MODE = { gratuit: "Joueur", payant: "Joueur Plus", organisateur: "Capitaine" };   // les noms des forfaits (Francois, 8 décembre 2026)
  function ouvrir(t) {
    const d = document.getElementById("beta-porte"); if (d) d.remove();
    document.documentElement.style.overflow = "";
    if (document.getElementById("beta-pastille")) return;
    const mode = (t && t.mode && t.mode("fanion")) || "organisateur";
    const b = document.createElement("button");
    b.id = "beta-pastille"; b.type = "button"; b.setAttribute("aria-expanded", "false");
    b.textContent = "BÊTA · " + NOM_MODE[mode] + " ▾";
    b.title = "Version bêta : changer de compte à essayer, ou donner votre avis.";
    const menu = document.createElement("div");
    menu.id = "beta-menu"; menu.hidden = true;
    menu.innerHTML = `<p class="t">Voir l'app comme</p>${MODES.map(([k, mot, sous]) => `<button type="button" data-mode="${k}" aria-pressed="${k === mode}"><b>${k === mode ? "✓ " : ""}${esc(mot)}</b><small>${esc(sous)}</small></button>`).join("")}
<hr><button type="button" data-visite><b>⛳ Revoir la visite</b><small>Deux minutes avec Samuel</small></button>${ou.gang ? `<button type="button" data-ou="${ou.ici === "gang" ? "essai" : "gang"}"><b>${ou.ici === "gang" ? "Mon monde d'essai" : "La gang du bêta"}</b><small>${ou.ici === "gang" ? "Un groupe fictif juste pour toi" : "Le groupe commun des testeurs"}</small></button>` : ""}${ou.ici === "gang" ? "" : `<button type="button" data-recommencer><b>↺ Recommencer le monde d'essai</b><small>Efface tout et remet le groupe fictif à neuf</small></button>`}
<button type="button" data-avis><b>🎙️ Donner mon avis</b><small>Dis ce qui accroche, l'équipe le lit</small></button>
<p class="n">${ou.ici === "gang" ? "Bêta : ce sont les vrais testeurs, et ce que tu fais se voit par la gang." : "Bêta : groupe, joueurs et invitations sont fictifs."} Textos, notifications et partages sont simulés : rien ne part.</p>`;
    b.addEventListener("click", (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; b.setAttribute("aria-expanded", String(!menu.hidden)); });
    document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; b.setAttribute("aria-expanded", "false"); } });
    menu.addEventListener("click", async (e) => {
      const m = e.target.closest("[data-mode]"), a = e.target.closest("[data-avis]"), r = e.target.closest("[data-recommencer]");
      if (r && confirm("Effacer ton monde d'essai et repartir à neuf ? (Seulement sur le bêta.)")) { r.querySelector("b").textContent = "Un instant…"; await monde("beta_recommencer"); return; }
      if (e.target.closest("[data-visite]") && window.VisiteFanion) { window.VisiteFanion.ouvrir(); return; }
      const w = e.target.closest("[data-ou]");
      if (w) {
        w.querySelector("b").textContent = "Un instant…";
        const z = await rpc("beta_aller", { p_ou: w.dataset.ou });
        if (z && z.ok) location.reload(); else { alert("Impossible de changer de groupe pour l'instant."); menu.hidden = true; }
        return;
      }
      if (a) {
        menu.hidden = true;
        if (window.HoldingAIPorte && HoldingAIPorte.avisVocal) HoldingAIPorte.avisVocal({ app: "fanion", nomApp: "Le Fanion (bêta)" });
        else alert("Pour donner votre avis : l'ampoule 💡 en haut de l'app.");
      }
      if (m && m.dataset.mode !== mode) {
        m.querySelector("b").textContent = "Un instant…";
        try { await HoldingAI.modeTesteur("fanion", m.dataset.mode); location.reload(); }
        catch (x) { alert((x && x.message) || "Impossible de changer de compte."); menu.hidden = true; }
      }
    });
    document.body.appendChild(b); document.body.appendChild(menu);
  }

  // Filet de sécurité : rien ne part pour vrai depuis le bêta, même si l'app oubliait de le simuler
  function pasVrai(texte) {
    const t = document.createElement("div"); t.textContent = texte; t.setAttribute("role", "status");
    t.style.cssText = "position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483002;background:#1d1b18;color:#fff;padding:10px 16px;border-radius:10px;font:15px/1.3 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:calc(100vw - 32px)";
    document.body.appendChild(t); setTimeout(() => t.remove(), 3500);
  }
  const fetchVrai = window.fetch.bind(window);
  window.fetch = function (entree, init) {
    const u = String((entree && entree.url) || entree || ""), methode = ((init && init.method) || (entree && entree.method) || "GET").toUpperCase();
    if (methode === "POST" && (/\/api\/sms$/.test(u) || /\/api\/push$/.test(u) || /\/functions\/v1\/envoyer\b/.test(u))) {
      return Promise.resolve(new Response(JSON.stringify({ ok: true, beta: true, sent: 0, failed: [] }), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return fetchVrai(entree, init);
  };
  try { Object.defineProperty(navigator, "share", { configurable: true, value: async () => { pasVrai("Bêta : partage simulé, rien n'est parti."); } }); } catch (e) { /* rien */ }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="sms:"]');
    if (a) { e.preventDefault(); e.stopPropagation(); pasVrai("Bêta : texto simulé, rien n'est parti."); }
  }, true);

  // Lien personnel d'un testeur (Francois, 11 décembre 2026) : beta.lefanion.ai/?ami=<code de testeur>&gang=<clé du groupe>.
  // Gardé sur l'appareil jusqu'à l'activation, et retiré de l'adresse tout de suite.
  const garde = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ""; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* rien */ } return ""; };
  try {
    const u = new URL(location.href), ami = u.searchParams.get("ami"), gang = u.searchParams.get("gang");
    if (/^[A-Za-z0-9-]{4,30}$/.test(ami || "")) garde("beta.ami", ami.toUpperCase());
    if (/^[A-Za-z0-9]{8,40}$/.test(gang || "")) garde("beta.gang", gang);
    if (ami !== null || gang !== null) { u.searchParams.delete("ami"); u.searchParams.delete("gang"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
  } catch (e) { /* rien */ }
  // La visite guidée (src/golf/visite.js) : à l'arrivée, une seule fois par compte sur cet appareil ; on la reprend où on l'a laissée.
  // Arrivé par l'invitation d'un ami (?offre=…) : on commence comme participant, avec cette vraie invitation, sans visite.
  const adresse = new URLSearchParams(location.search), enVisite = adresse.get("visite") === "1";
  if (/^[\w-]{1,60}$/.test(adresse.get("offre") || "")) garde("beta.offre", adresse.get("offre"));
  async function visite(uid) {
    for (let i = 0; i < 60 && !window.VisiteFanion; i++) await new Promise((r) => setTimeout(r, 100));
    if (!window.VisiteFanion) return;
    const v = window.VisiteFanion.etat(), memes = v.uid === uid, invite = garde("beta.offre");
    window.VisiteFanion.noter({ uid, ...window.BetaNoms, ...(memes ? {} : { etat: "", etape: 1 }) });
    if (invite) {
      garde("beta.offre", null);
      if (!memes || !v.etat) window.VisiteFanion.noter({ etat: "invite" });
      if (!adresse.get("offre")) location.replace(location.pathname + "?offre=" + encodeURIComponent(invite));
      return;
    }
    if (memes && v.etat) return;
    if (["partie", "code", "offre", "joueur", "apercu", "creer", "compte"].some((k) => adresse.has(k))) return;
    window.VisiteFanion.ouvrir({ etape: memes ? v.etape : 1 });
  }

  // Au retour de la page de connexion, l'adresse porte ?code=…&state=… : l'app échange le code contre les jetons un peu plus tard
  const revient = /[?&]state=/.test(location.search) && /[?&](code|error)=/.test(location.search);
  const lienVraie = `<a class="b sec" href="${VRAIE}">Aller à l'app du Fanion</a>`;

  function demanderConnexion() {
    const d = porte(`<div class="carte"><p>Connecte-toi avec ton cellulaire. Pas encore de compte ? Il se crée au même endroit.</p>
<p>Cette version est réservée aux testeurs invités.</p></div><button type="button" id="beta-connexion">Continuer</button>`);
    d.querySelector("#beta-connexion").addEventListener("click", () => { HoldingAI.connecter().catch(() => { location.href = VRAIE; }); });
  }
  function demanderCode(erreur) {
    const d = porte(`<div class="carte"><p>Cette version est réservée aux testeurs. Entre le code que tu as reçu (une seule fois).</p>
<input id="beta-code" type="text" autocapitalize="characters" autocomplete="off" placeholder="ex. BETA-7K2Q" aria-label="Code de testeur">
${erreur ? `<p class="err">${esc(erreur)}</p>` : ""}<button type="button" id="beta-activer">Activer mon code</button></div>${lienVraie}`);
    const champ = d.querySelector("#beta-code");
    const activer = async () => {
      try { const t = await HoldingAI.activerTesteur(champ.value); if (t && t.testeur) { location.reload(); } else demanderCode("Ce code n'est pas actif."); }
      catch (e) { demanderCode(e && e.message ? e.message : "Code refusé."); }
    };
    d.querySelector("#beta-activer").addEventListener("click", activer);
    champ.addEventListener("keydown", (e) => { if (e.key === "Enter") activer(); });
  }

  async function verifier() {
    porte(`<div class="carte"><p>Un instant…</p></div>`);
    // holdingai.js se charge avant ce fichier ; on attend la fin d'un retour de connexion éventuel
    for (let i = 0; i < 50 && !window.HoldingAI; i++) await new Promise((r) => setTimeout(r, 100));
    if (!window.HoldingAI) { porte(`<div class="carte"><p>Le compte ne répond pas. Réessaie dans un moment.</p></div>${lienVraie}`); return; }
    let session = null;
    for (let i = 0; i < (revient ? 60 : 1); i++) {
      try { session = await HoldingAI.session(); } catch (e) { /* rien */ }
      if (session) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!session) return demanderConnexion();   // la visite vient après la connexion, avec le vrai prénom
    let t = await HoldingAI.testeur();
    const ami = garde("beta.ami");
    if (!(t && t.testeur) && ami) {
      try { t = await HoldingAI.activerTesteur(ami); } catch (e) { demanderCode(e && e.message ? e.message : "Code refusé."); return; }
    }
    if (!(t && t.testeur)) return demanderCode();
    garde("beta.ami", null);
    if (enVisite) { const d = document.getElementById("beta-porte"); if (d) d.remove(); document.documentElement.style.overflow = ""; return; }
    const cle = garde("beta.gang");
    const s = cle ? await rpc("beta_rejoindre", { p_cle: cle, p_prenom: session.nom || "" }) : null;
    if (s) { garde("beta.gang", null); if (s.ok && s.change) { location.reload(); return; } }
    if (await monde("beta_accueillir", { p_prenom: session.nom || "" })) return;
    ou = (await rpc("beta_ou", {})) || {};
    ouvrir(t);
    // Les amis : les autres testeurs du groupe commun (beta_amis), jamais les joueurs fictifs du monde d'essai
    const amis = ou.gang ? await rpc("beta_amis", {}) : [];
    window.BetaNoms = { moi: session.nom || "", amis: Array.isArray(amis) ? amis : [] };
    visite(session.uid);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", verifier); else verifier();
})();
