// L'enveloppe bêta : la pastille « BÊTA » et son menu. Les choix propres à l'app viennent de la fiche (F.choix). Voir noyau.js.
(function () {
  "use strict";
  const E = window.EnveloppeBeta; if (!E) return;
  const F = E.F, T = E.T, esc = E.esc;
  // plus : { etiquette, recommencer: false pour le cacher, sections: [{ titre, options: [{ nom, sous, actif, faire }] }], note }
  E.pastille = function (plus) {
    if (document.getElementById("eb-pastille")) return;
    plus = plus || {};
    const b = document.createElement("button"); b.id = "eb-pastille"; b.type = "button"; b.setAttribute("aria-expanded", "false");
    b.innerHTML = "BÊTA" + (plus.etiquette ? `<span> · ${esc(plus.etiquette)}</span>` : "") + " ▾";
    const menu = document.createElement("div"); menu.id = "eb-menu"; menu.hidden = true;
    const communs = [
      E.visite && { nom: "Refaire la visite", sous: "Deux minutes avec " + F.guide.nom, faire: () => E.visite.ouvrir() },
      F.monde && F.monde.recommencer && plus.recommencer !== false && { nom: "Recommencer à neuf", sous: T("Efface tes essais, rien d’autre", "Efface vos essais, rien d’autre"),
        faire: async () => { if (confirm(T("Effacer tes essais et repartir à neuf ? (Seulement sur le bêta.)", "Effacer vos essais et repartir à neuf ? (Seulement sur le bêta.)"))) { await F.monde.recommencer(E); location.reload(); } } },
      { nom: "Donner mon avis", sous: T("Dis ce qui accroche, l’équipe le lit", "Dites ce qui accroche, l’équipe le lit"), faire: () => E.avis() },
    ].filter(Boolean);
    const options = [];
    const bouton = (o) => `<button type="button" data-eb="${options.push(o) - 1}"${o.actif === undefined ? "" : ` aria-pressed="${!!o.actif}"`}><b>${o.actif ? "✓ " : ""}${esc(o.nom)}</b>${o.sous ? `<small>${esc(o.sous)}</small>` : ""}</button>`;
    menu.innerHTML = communs.map(bouton).join("") + (plus.sections || []).filter((s) => s.options.length).map((s) => `<hr>${s.titre ? `<p class="eb-t">${esc(s.titre)}</p>` : ""}${s.options.map(bouton).join("")}`).join("")
      + `<p class="eb-n">${esc(plus.note || "")} Rien ne part pour vrai : ni texto, ni courriel, ni paiement.</p>`;
    const montrer = (x) => { menu.hidden = !x; b.setAttribute("aria-expanded", String(!!x)); };
    b.addEventListener("click", (e) => { e.stopPropagation(); montrer(menu.hidden); });
    document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target)) montrer(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { montrer(false); b.focus(); } });
    menu.addEventListener("click", async (e) => {
      const x = e.target.closest("[data-eb]"), o = x && options[+x.dataset.eb]; if (!o) return;
      if (o.actif) { montrer(false); return; }
      const t = x.querySelector("b"), avant = t.textContent; t.textContent = "Un instant…";
      try { await o.faire(); } catch (err) { alert((err && err.message) || "Le bêta ne répond pas."); }
      t.textContent = avant; montrer(false);
    });
    document.body.appendChild(b); document.body.appendChild(menu);
  };
})();
