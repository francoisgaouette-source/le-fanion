# L'enveloppe bêta

La même autour de chaque app de L'Établi en bêta (standard : `equipe-produit/standards/enveloppe-beta.md`). Pas un mot propre à une app ici.

- `noyau.js` (fiche, adresse et base exigées, liens personnels), `filet.js` (rien ne part), `visite.js` (déroulement), `programme.js` (programme bêta), `pastille.js`, `avis.js`,
  `porte.js` (connexion, code, ouverture), `enveloppe.css`, `serveur.js` (Worker : ajoute l'enveloppe, cran de sûreté, adresses permises).
- Une app fournit : `beta-fiche.js` (`window.BETA_FICHE`, avec `visite`), un Worker qui importe `serveur.js`, des repères `data-visite`, et une ligne
  `if (window.EnveloppeBeta && EnveloppeBeta.prise({ …outils }, params)) …` au moment où l'app ouvre son premier écran.
- L'app doit charger `config.js` (`window.APP_CONFIG`) puis `holdingai.js` avant son propre code.
- Essai sur l'ordinateur : `node outils/essai-enveloppe.mjs` (Le Fanion, et une fausse app « Commis » au vous).

## Le programme bêta (`programme.js`, 13 décembre 2026, pilote du 19 décembre)

Seulement si la fiche a `programme` (Le Fanion : `beta-programme.js`). Interrupteur : `programme.actif: false` dans la fiche, ou `beta.programme.off` sur l'appareil.
- **Journal** : chaque geste part au compte commun par `rpc('beta_noter', { p })` (base L'Établi – Compte, migration `20261213201503_programme_beta`),
  avec la session du testeur. File gardée sur l'appareil (`beta.programme.file`), renvoyée au retour du réseau ; un id UUID par événement (pas de double).
  Jamais de nom, de numéro, de jeton ni de contenu de formulaire. Dans la Pratique (`?visite=1`), `mode: 'pratique'`.
- **Accueil** : le rôle (lien `?role=`, sinon la question), « Une minute avec le guide » (Voir la vidéo / Passer). Sans vidéo (`programme.video.src` vide)
  ou si elle ne joue pas : le résumé écrit. « À moi de jouer » ouvre la Pratique (la visite isolée), « Reprendre plus tard » la met en pause.
- **Missions** : une à la fois (Je me lance, Un indice, Plus tard), résumé en haut de l'accueil (`programme.ancre()`), petite barre ailleurs.
  `mission_succeeded` seulement quand `reussie(ctx)` de la fiche l'a vérifié dans la base. Après le premier succès : les 3 questions de sortie et la
  note de facilité (`rpc('beta_repondre')`, une à la fois, gardées et renvoyées au besoin). Pastille : Mes missions, la Pratique, la vidéo, Mes 3 questions, changer de rôle.
