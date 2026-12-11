// L'enveloppe bêta : le filet. Rien ne part pour vrai, même si l'app oubliait de le simuler. Voir noyau.js.
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E) return;
  const F = E.F, COMPTE = "wwakxuzuhmdmweluafiz.supabase.co", RIEN = "Bêta : rien n’est parti.";
  E.compte = { panne: false };   // le compte commun répond-il ? (porte.js)
  const compte = async (p) => {
    try { const r = await p; E.compte.panne = r.status >= 500 || r.status === 429; return r; } catch (e) { E.compte.panne = true; throw e; }
  };
  window.fetch = function (entree, init) {
    let u; try { u = new URL(String((entree && entree.url) || entree || ""), location.href); } catch (e) { return E.fetchVrai(entree, init); }
    const methode = String((init && init.method) || (entree && entree.method) || "GET").toUpperCase(), lit = methode === "GET" || methode === "HEAD";
    if (u.hostname === COMPTE) return compte(E.fetchVrai(entree, init));
    // Pendant la visite : seuls les fichiers de l'app répondent
    if (E.enVisite) return u.origin === location.origin && lit && !/\/api\//.test(u.pathname) ? E.fetchVrai(entree, init) : Promise.reject(new Error("Visite : aucun envoi"));
    if (!lit && (F.envois || []).some((x) => x.test(u.href))) {
      E.mot(RIEN);
      return Promise.resolve(new Response(JSON.stringify({ ok: true, beta: true, sent: 0, failed: [] }), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    // Ce que le bêta a le droit de lire ailleurs (F.lecture) : jamais d'écriture
    if (!lit && (F.lecture || []).some((x) => u.href.startsWith(x))) return Promise.reject(new Error("Bêta : lecture seulement"));
    return E.fetchVrai(entree, init);
  };
  const simuler = (objet, nom, f) => { try { Object.defineProperty(objet, nom, { configurable: true, value: f }); } catch (e) { /* rien */ } };
  simuler(navigator, "share", async () => { E.mot(RIEN); });
  // Textos, courriels, WhatsApp : les liens et les fenêtres
  const sortie = (h) => /^(sms|mailto|whatsapp):/i.test(h) || /^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(h);
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (a && sortie(a.getAttribute("href"))) { e.preventDefault(); e.stopPropagation(); E.mot(RIEN); }
  }, true);
  const ouvrir = window.open;
  window.open = function (u) { if (sortie(String(u || ""))) { E.mot(RIEN); return null; } return ouvrir.apply(window, arguments); };
  if (E.enVisite) {
    simuler(navigator, "sendBeacon", () => true);
    XMLHttpRequest.prototype.open = () => { throw new Error("Visite : aucun envoi"); };
    window.WebSocket = function () { throw new Error("Visite : aucun envoi"); };
  }
})();
