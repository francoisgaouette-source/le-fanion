// L'enveloppe bêta : la porte des testeurs (connexion, code), puis l'ouverture de l'app. Voir noyau.js. À charger en dernier.
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E) return;
  const F = E.F, T = E.T, esc = E.esc;
  function porte(html) {
    let d = document.getElementById("eb-porte");
    if (!d) { d = document.createElement("div"); d.id = "eb-porte"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); document.documentElement.style.overflow = "hidden"; }
    d.innerHTML = `<div class="eb-in"><span class="eb-etiq">BÊTA</span><h1>${esc(F.nom)}, version bêta</h1>${html}</div>`;
    return d;
  }
  const sortie = F.vraie ? `<a class="eb-b eb-sec" href="${esc(F.vraie)}">Aller à la vraie app</a>` : "";
  function panne() {
    porte(`<div class="eb-carte"><p>Le bêta ne répond pas. ${T("Réessaie dans un instant.", "Réessayez dans un instant.")}</p></div><button type="button" id="eb-encore">Réessayer</button>${sortie}`)
      .querySelector("#eb-encore").onclick = () => location.reload();
  }
  function connexion() {
    porte(`<div class="eb-carte"><p>${T("Connecte-toi avec ton cellulaire.", "Connectez-vous avec votre cellulaire.")} Pas encore de compte ? Il se crée au même endroit.</p>
<p>Cette version est réservée aux testeurs invités.</p></div><button type="button" id="eb-connexion">Continuer</button>${sortie}`)
      .querySelector("#eb-connexion").onclick = () => HoldingAI.connecter().catch(panne);
  }
  function code(erreur) {
    const d = porte(`<div class="eb-carte"><p>Cette version est réservée aux testeurs. ${T("Entre le code que tu as reçu", "Entrez le code que vous avez reçu")} (une seule fois).</p>
<input id="eb-code" type="text" autocapitalize="characters" autocomplete="off" placeholder="ex. BETA-7K2Q" aria-label="Code de testeur">
${erreur ? `<p class="eb-err" role="alert">${esc(erreur)}</p>` : ""}<button type="button" id="eb-activer">Activer mon code</button></div>${sortie}`);
    const champ = d.querySelector("#eb-code"), bouton = d.querySelector("#eb-activer");
    const activer = async () => {
      bouton.disabled = true; E.compte.panne = false;
      try { const t = await HoldingAI.activerTesteur(champ.value); if (t && t.testeur) location.reload(); else code("Ce code n’est pas actif."); }
      catch (e) { if (E.compte.panne) panne(); else code((e && e.message) || "Code refusé."); }
    };
    bouton.onclick = activer; champ.onkeydown = (e) => { if (e.key === "Enter") activer(); };
  }
  function ouvrir() { const d = document.getElementById("eb-porte"); if (d) d.remove(); document.documentElement.style.overflow = ""; E.prete(); }
  // Ce qui suit l'ouverture est un plus : s'il brise, l'app reste utilisable
  const plus = async (f) => { try { return await f(); } catch (e) { console.error("Bêta :", e); } };

  async function verifier() {
    if (!E.compte) return panne();   // sans le filet, l'app reste fermée
    porte(`<div class="eb-carte"><p>Un instant…</p></div>`);
    for (let i = 0; i < 50 && !window.HoldingAI; i++) await E.pause(100);
    if (!window.HoldingAI) return panne();
    // Au retour de la page de connexion, l'app échange le code contre les jetons un peu plus tard
    const revient = E.adresse.has("state") && (E.adresse.has("code") || E.adresse.has("error"));
    let session = null; E.compte.panne = false;
    for (let i = 0; i < (revient ? 60 : 1) && !session; i++) { if (i) await E.pause(200); try { session = await HoldingAI.session(); } catch (e) { /* rien */ } }
    if (!session) return E.compte.panne ? panne() : connexion();
    E.compte.panne = false;
    let t = await HoldingAI.testeur();
    if (!(t && t.testeur) && E.compte.panne) return panne();
    const ami = E.garde("ami").toUpperCase();
    if (!(t && t.testeur) && ami) {
      try { t = await HoldingAI.activerTesteur(ami); } catch (e) { return E.compte.panne ? panne() : code((e && e.message) || "Code refusé."); }
    }
    if (!(t && t.testeur)) return code();
    E.garde("ami", null);
    if (E.enVisite) return E.visite && E.visite.isolee ? ouvrir() : location.replace(location.pathname);   // visite brisée : l’app, sans elle
    // Le monde d'essai de la personne ; vrai si la page doit se recharger (monde tout juste créé)
    if (F.monde && await plus(() => F.monde.accueillir(E, session))) return location.reload();
    ouvrir();
    await plus(async () => { const c = F.choix ? await F.choix(E, t) : null; if (E.pastille) E.pastille(c); });
    await plus(() => { if (E.proposerAvis) E.proposerAvis(); });
    // Le programme bêta (programme.js) : l'accueil, la Pratique et les missions ; sans lui, la visite comme avant
    await plus(async () => {
      const amis = F.monde && F.monde.amis ? await F.monde.amis(E).catch(() => []) : [], l = Array.isArray(amis) ? amis : [];
      if (E.programme) E.programme.arrivee(session.uid, session.nom || "", l); else if (E.visite) E.visite.arrivee(session.uid, session.nom || "", l);
    });
  }
  const lancer = () => verifier().catch((e) => { console.error(e); panne(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lancer); else lancer();
})();
