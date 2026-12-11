# L'enveloppe bêta

La même autour de chaque app de L'Établi en bêta (standard : `equipe-produit/standards/enveloppe-beta.md`). Pas un mot propre à une app ici.

- `noyau.js` (fiche, adresse et base exigées, liens personnels), `filet.js` (rien ne part), `visite.js` (déroulement), `pastille.js`, `avis.js`,
  `porte.js` (connexion, code, ouverture), `enveloppe.css`, `serveur.js` (Worker : ajoute l'enveloppe, cran de sûreté, adresses permises).
- Une app fournit : `beta-fiche.js` (`window.BETA_FICHE`, avec `visite`), un Worker qui importe `serveur.js`, des repères `data-visite`, et une ligne
  `if (window.EnveloppeBeta && EnveloppeBeta.prise({ …outils }, params)) …` au moment où l'app ouvre son premier écran.
- L'app doit charger `config.js` (`window.APP_CONFIG`) puis `holdingai.js` avant son propre code.
- Essai sur l'ordinateur : `node outils/essai-enveloppe.mjs` (Le Fanion, et une fausse app « Commis » au vous).
