// L'enveloppe bêta : l'avis du testeur (la fenêtre commune de porte.js), proposé une seule fois après le premier geste. Voir noyau.js.
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E) return;
  const F = E.F;
  E.avis = function () {
    if (window.HoldingAIPorte && HoldingAIPorte.avisVocal) HoldingAIPorte.avisVocal({ app: F.app, nomApp: F.nom + " (bêta)" });
    else E.mot("L’avis ne s’ouvre pas. " + E.T("Réessaie dans un instant.", "Réessayez dans un instant."));
  };
  // Après le premier geste (F.premierGeste : le bouton à toucher)
  E.proposerAvis = function () {
    if (!F.premierGeste || E.enVisite || E.garde("avis")) return;
    document.addEventListener("click", function voir(e) {
      if (!e.target.closest || !e.target.closest(F.premierGeste)) return;
      document.removeEventListener("click", voir, true);
      setTimeout(() => {
        E.garde("avis", "1");
        document.querySelectorAll(".eb-rappel").forEach((x) => x.remove());
        const d = document.createElement("div"); d.className = "eb-rappel";
        d.innerHTML = `<p>${E.T("Ça va bien ? Dis-nous ce qui accroche, en une phrase.", "Ça va bien ? Dites-nous ce qui accroche, en une phrase.")}</p><button type="button" data-oui>Donner mon avis</button><button type="button" class="eb-sec">Pas maintenant</button>`;
        d.addEventListener("click", (x) => { const z = x.target.closest("button"); if (!z) return; d.remove(); if ("oui" in z.dataset) E.avis(); });
        document.body.appendChild(d);
      }, 6000);
    }, true);
  };
})();
