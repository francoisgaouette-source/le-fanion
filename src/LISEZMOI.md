# Code source de l'app (src/)

`app.js` à la racine n'est plus écrit à la main : il est **assemblé** à partir des fichiers de ce dossier.

```
node outils/assembler.js fanion              # refait app.js
node outils/assembler.js fanion --verifier   # vérifie que app.js est à jour (aussi fait par GitHub à chaque envoi)
node outils/assembler.js raquette            # construit l'app raquette dans dist/raquette/ (pas envoyé sur GitHub)
node outils/tests-raquette.js                # teste les règles des six sports et les rotations
```

Pour essayer L’Échange (l'app raquette) sur l'ordinateur : `node outils/assembler.js raquette`, puis servir `dist/raquette/`
(ex. `python3 -m http.server -d dist/raquette 8000` et ouvrir http://localhost:8000/?plein=1). Sans projet
Supabase, elle fonctionne en mode local.

## Les dossiers

- `commun/` : le tronc commun, partagé avec les apps sœurs (dont l'app des sports de raquette) : démarrage,
  base de données (groupes, joueurs, banque, présences, offres de dates, avis, notifications), compte HoldingAI,
  rôles, forfaits et parrainage, accueil des nouveaux, boucle de retour (idées), Samuel, textos et notifications.
- `golf/` : le module golf : terrains et cartes, parties, jeux, quatuors, pointage, compétitions, impressions.
- `raquette/` : le module des sports de raquette : règles des six sports (`regles.js`), rotations (`rotation.js`),
  lieux et soirées (`donnees.js`, `vues.js`), et sa page (`page/` : index.html, manifest, config.js, sw.js, couleurs).
- `apps/<app>.json` : pour chaque app, le fichier produit et la **liste ordonnée** des morceaux.

## Comment ça marche

Les morceaux sont mis bout à bout dans une seule fonction : ils partagent toutes leurs variables, comme avant
dans le gros `app.js`. L'ordre de la liste compte pour ce qui s'exécute au chargement (constantes, écouteurs) :
c'est l'ordre d'origine, golf et commun entremêlés. Les déclarations `function` peuvent être dans n'importe quel
morceau (elles sont hissées).

Chaque module ajoute ses méthodes de base de données (`Object.assign(Store, …)`) et ses interactions
(`Object.assign(bind, …)`), et fournit deux objets lus par le tronc commun :
- `MODULE` (`golf/module.js`, `raquette/module.js`) : ses écrans, ce qu'il fait quand on change d'écran ou qu'on
  touche Retour, les données chargées au démarrage, les liens d'ouverture (`?partie=…`, `?soiree=…`).
- `SPORT` (`golf/sport.js`, `raquette/sport.js`) : les textes du tronc commun qui dépendent du sport.
  `SPORT.sansGroupe` (Le Fanion, depuis le 3 décembre 2026) : le groupe ne se voit plus à l'écran. Il reste dans
  la base comme le « coin » de chaque organisateur (ses joueurs = « Mes joueurs », ses terrains, ses jeux) ; un
  joueur voit les invitations et les parties de tous ses organisateurs ensemble. Dans le tronc commun, `SG()`
  (`commun/base.js`) choisit les textes ; L'Échange garde ses groupes.

Le tronc commun ne doit appeler aucune fonction d'un module directement : seulement `MODULE` et `SPORT`.

## Règles communes de L'Établi (29 novembre 2026)

- **Résultat d'abord** : sans compte, la première visite montre un vrai exemple (`MODULE.essai` : `golf/essai.js`,
  `raquette/essai.js`). « Créer mon groupe » appelle `commencer()` (`commun/connexion.js`) : la connexion, dans le navigateur.
  `HoldingAI.demarrer({ obligatoire: false })` dans `Store.init`.
- **Écran d'accueil** (Francois, 10 décembre 2026) : jamais obligé. `installer.js` et `reglages.js` (racine), copiés tels quels de
  `maquettes-letabli/commun`, identiques dans toutes les apps : les Réglages montrent les étapes (avec `notifications: true`).
- **Style des maquettes** : jetons `--marque`, `--nuit`, `--douce`, `--orange`, `--titre` (Fraunces 800) dans
  `styles.css` ; L'Échange les redéfinit dans `raquette/page/raquette.css`. Couleurs de l'écran d'accueil :
  `couleur` et `douce` dans `apps/<app>.json`. Icônes : symbole à 70 % sur la teinte douce (maskable à 56 %) ;
  celles de L'Échange sont dans `raquette/page/`.

- **L'app selon l'appareil** (gabarit commun, 30 novembre 2026) : `commun/gabarit.js` remplit le menu latéral
  (ordinateur ≥ 1100 px), les onglets de l'en-tête (iPad) et la barre d'onglets en bas (téléphone < 700 px) à partir de
  `MODULE.onglets` ; `MODULE.liste` (iPad paysage) et `MODULE.detail` (colonne de droite, ordinateur) viennent de
  `golf/appareil.js` et `raquette/appareil.js`. En-tête commun : visage de Samuel (`samuel.webp`), nom et promesse
  (`promesse` dans `apps/<app>.json`), puis à droite 💡, ? et le rond du compte (barre commune de L'Établi, 3 décembre 2026 :
  depuis le 5 décembre 2026, le logo de L'Établi (`etabli-symbole.svg`, sur fond crème) à la place des initiales ; c'est un lien vers `https://compte.letabli.ai/compte?app=fanion` (L'Échange : `?app=lechange`), qui ouvre la page du compte commun sur l'onglet de l'app). 💡 et ? ouvrent la petite fenêtre commune `aide.js` (racine, copiée telle quelle de
  `maquettes-letabli/commun/aide.js`, identique dans toutes les apps ; `Aide.regler` dans `commun/gabarit.js`). Plus de cadre iPhone
  sur ordinateur. Actions principales : « Saisir le score » (partie) et « Passer à la ronde suivante » (soirée).

- **Menu commun** (brief UI v2, 6 décembre 2026) : les mêmes entrées sur les trois appareils, dans `golf/appareil.js` :
  Accueil, Groupe (Mes joueurs, organisateur seulement), Ronde, Enjeux (`golf/listes.js` : quatre sortes, `data.sorte` = saison, trou, competition, partie ; onglets En cours / Terminés), Résultats (Parties, Compétitions),
  Apprendre, Réglages (l'écran commun « compte », avec Mon profil ; en bas à gauche sur ordinateur). Plus de bouton « Profil » dans l'en-tête. Un onglet peut
  dire ses écrans de départ par `racine(vue)` (`commun/gabarit.js`) : sur ces écrans, pas de flèche de retour. Maquettes et
  décisions : `docs/etabli/ui-appareils.md` et `docs/ui/prototype/`.
- **Carte de pointage au menu** (`golf/carte.js`, 24 décembre 2026) : l'entrée du menu (ordinateur) ou de « Plus », et, pendant une partie, une bande sous
  l'en-tête (téléphone, tablette), ouvrent ma carte en cours ; s'il y en a plusieurs sans contexte sûr, la page `carte` fait choisir. L'univers du golf et l'Académie
  ne sont plus au menu : « À découvrir », au bas de l'Accueil (fiches approuvées seulement). La Ligue (`golf/ligue.js`) est un format parmi les autres dans Compétition.
  Essais : `node outils/tests-menu.js`.
- **La Ronde** (`golf/ronde.js`, vue `quatuors`) : une ronde = une date d'une invitation (`offres`). En haut, la barre
  « Mes rondes » avec « Créer une ronde » (le formulaire d'invitation d'`organiser.js`) ; puis 5 onglets (`S.rondeTab`) :
  Invités, Lieu et date, Jeu et conditions, Quatuors et départs, Pointage (« Démarrer la ronde » ouvre Nouvelle partie
  remplie ; une fois les cartes créées, on les ouvre d'ici). Pas de bouton « Inviter » dans l'en-tête.
  Comme la maquette (6 décembre 2026) : l'en-tête dit « Sortie du mardi 8 décembre » avec 📍 lieu, 📅 date, 👥 confirmés et l'état ;
  sur ordinateur, les 5 onglets sont dans le menu de gauche sous « Ronde » (`menuGolf`), et la barre du haut dit l'onglet ouvert.
- **Les Enjeux** comme la maquette (6 décembre 2026) : sur ordinateur, « En cours » et « Terminés » sont dans le menu de gauche
  sous « Enjeux » (`menuGolf`), la barre du haut dit l'onglet ouvert et les enjeux sont sur deux colonnes, la cagnotte en gros.
- **Les Résultats** comme la maquette (6 décembre 2026, `golf/historique.js`) : à côté de chaque partie, ce que j'y ai gagné ou
  perdu (`gainsPartie`, le jeu et les extras) ; sur ordinateur, la barre du haut dit « Résultats · Parties » ou « · Compétitions ».
- **Les Réglages** comme la maquette (6 décembre 2026) : `SPORT.reglagesMenu` (Le Fanion seulement) range l'écran en sections
  (Profil, Mon forfait, Factures et paiements, Mes données, Testeur bêta) ; sur ordinateur, un menu à gauche et une section à la
  fois (`sectionsReglages`, `commun/compte.js`). `reglages.js` n'est pas touché : ses blocs (`data-rg`) reçoivent leur section.
- **L'Accueil** (`golf/accueil.js`) : en haut, une seule prochaine action (`prochaineAction`) : reprendre la partie,
  régler le 19e, répondre, préparer la prochaine ronde. Puis « Nouvelles des N derniers jours » (N gardé dans
  `fanion.joursNouvelles`). « Créer une ronde » n'est plus à l'accueil.
- **Le défi de Samuel** (`golf/defi.js`, calculs dans `golf/defi-moteur.js`, essais `node outils/tests-defi.js`; Francois, 20 décembre 2026) :
  après une ronde complète avec 20 % ou plus de doubles bogueys ou pire, une carte à l'Accueil propose de faire mieux, au taux par trou
  (9 ou 18 trous). Figé dans la colonne `defi` de `stats_ronde` (ligne de la ronde de référence; sans compte : `fanion.defi`), rejugé si la carte
  de jugement est corrigée. Un seul défi, sans relance. Le joueur n'est reconnu que si son nom est une seule fois sur la carte.
  Comme la maquette (6 décembre 2026) : sur ordinateur, deux colonnes (à gauche l'action, les nouvelles en liste, les faits
  saillants ; à droite « Réponses manquantes » de ma prochaine ronde avec « Relancer » (texto préparé), les invitations sans
  réponse, « Autres sorties », mes enjeux). Au téléphone, une colonne (ordre fixé par `order` dans styles.css).
- **La suggestion de Samuel** (`golf/suggestion.js`, calculs dans `golf/suggestion-moteur.js`, essais `node outils/tests-suggestion.js`,
  coût et règles dans `docs/samuel-suggestion.md`; Francois, 23 décembre 2026) : un exercice proposé à l'Accueil, sans IA, quand il n'y a
  pas de défi. Le joueur l'ajoute à ses notes ou le refuse ; il coupe tout dans Réglage, section Samuel.
- **« On remet ça? »** (`golf/remet.js`; rush du bêta, 20 décembre 2026) : sur l'Accueil du capitaine, après une sortie qu'il a envoyée
  (au moins 2 Oui), « Remettre » ouvre l'invitation déjà remplie (même terrain, mêmes trous, même heure une semaine plus tard, même délai,
  ceux qui ont joué cochés, les autres invités décochés). Visible 30 jours, jusqu'à sa prochaine ronde ou « Fermer » ; jamais de rappel.
  La nouvelle invitation garde `suiteDe` (l'invitation d'où elle vient) pour compter les gangs qui remettent ça.
- **« Toi aussi, t'organises une gang? »** : au bas de la page Oui / Non de l'invité sans compte (`organiser.js`). « Organiser » passe
  par le compte, puis ouvre la fenêtre pour organiser (`etabli.apresConnexion = 'organiser'`, `demarrage.js`).
- **Le gagnant de la partie** (`resumePartie`, `partie.js`) : l'argent d'abord, sinon le plus bas net parmi ceux qui ont joué tous les trous ;
  les égalités sont dites (« Marc et Simon sont à égalité avec 72 net »).
- **Groupe** : depuis le 6 décembre 2026 (demande de Francois), le menu Groupe ouvre directement « Gérer mes joueurs »
  (écran `players`, `commun/banque.js`, dans le style du Fanion : `body.ui-v2.view-players`). L'ancien tableau
  (`golf/groupe.js`, vue `groupe`) est retiré.
- **Faire connaître** (`golf/faire-connaitre.js`) : à la fin d'une partie où je joue, une fenêtre (une fois par partie,
  au plus une fois par semaine) prépare un texto avec le lien https://lefanion.ai ; la personne l'envoie elle-même.

- **Ressembler à la maquette** (demande de Francois, 6 décembre 2026 ; `docs/ui/prototype/`) : `body.ui-v2` (seulement dans la page du
  Fanion) donne les boutons principaux orange partout et, sur ordinateur, une barre du haut claire avec le titre de l'écran
  (à l'accueil : Samuel et sa phrase), la page pleine largeur et le titre de l'écran en haut de la page (`SPORT.titreEcran`,
  ajouté par `render()`). L'Échange garde le standard commun (barre de la couleur de l'app, rien à gauche).

- **Qui a accès à quoi** (prix du 6 décembre 2026, `commun/forfait.js`, seulement si `SPORT.offre`) : `organisateurPaye()` (le coin
  a un forfait actif : `plan` = `organisateur`, ou un ancien forfait à la saison encore valide), `aParticipant()` (joueur actif chez un
  organisateur qui a son forfait), sinon compte gratuit : seulement les écrans de `SPORT.vuesGratuites` (accueil, partie, invitation,
  Réglages) ; les autres montrent `verrouHtml()`. `canOrganize()` demande aussi `organisateurPaye()`. Samuel, les enjeux, les faits
  saillants et les nouvelles de l'accueil sont pour le Participant. Le forfait d'un groupe se change seulement côté Fanion (console ou
  SQL), jamais par l'app. Le mode testeur bêta l'emporte. Pour essayer hors ligne : `fanion.essaiAcces` = 1 dans le stockage local.

- **Tout est ouvert** (décision de Francois, 10 décembre 2026) : `SPORT.ouvert` rend tout gratuit, jusqu'à 32 joueurs actifs, tant que
  les paiements ne sont pas prêts. Pour remettre les forfaits : enlever cette ligne de `golf/sport.js`.

- **Terrains** (6 décembre 2026) : la banque de terrains ne fait plus partie de l'app. Elle se gère dans la console de L'Établi,
  sous Le Fanion (voir `supabase/LISEZMOI.md`). `golf/terrains.js` garde la fiche d'un terrain et « Demander un terrain ».

## Ce qui reste à faire

- `logic.js` (calculs du golf) est encore chargé par l'app raquette, pour `L.norm`.
- Mise en ligne de L'Échange : `wrangler.lechange.jsonc` (Cloudflare, domaine lechange.ai). Il reste le projet
  Supabase et le client HoldingAI (à mettre dans `raquette/page/config.js`), puis les services du serveur (textos,
  notifications, assistant), qui demandent de rendre `worker.js` multi-app.
- Le dessin de Samuel (caddie-guide.js) n'est pas branché pour L'Échange.
- Le site de L'Échange (lechange.ai) est à part, dans `site-lechange/` : une page qui suit le gabarit commun des
  sites de L'Établi. Il se publie avec `npx wrangler deploy -c wrangler.lechange-site.jsonc` (www renvoie vers
  lechange.ai). Il manque encore le prix du forfait Groupe et les pages Confidentialité et Conditions.

## Laboratoire : les expériences

`golf/experiences-moteur.js` : les calculs (aucun écran), essayés par `node outils/tests-experiences.js`. `golf/experiences.js` : l'écran.
Chaque expérience a son interrupteur dans `EXPERIENCES` : « beta » (bêta seulement), « oui » (tous les joueurs) ou « non ».

## L'enveloppe bêta et la visite guidée (11 décembre 2026)

Rien de tout cela n'est dans `app.js` : le serveur du bêta (`worker-beta.js`) l'ajoute à la page ; app.lefanion.ai ne le charge jamais.

- L'enveloppe commune, pareille pour toutes les apps (porte, filet, visite, programme, pastille, avis) : servie par enveloppe.letabli.ai
  (dépôt `letabli-enveloppe`), jamais copiée ici. `enveloppe-serveur.js` est son petit serveur, copié tel quel (branchée le 16 décembre 2026).
- `beta-fiche.js` : ce qui est propre au Fanion (Samuel, couleurs, adresses, choix de la pastille). `beta-visite.js` : les étapes et les textes.
- Dans l'app : des repères `data-visite="…"`, et une seule ligne dans `golf/module.js` (`lien`) qui prête les outils de l'app à la visite si
  l'enveloppe est là.
- La visite (`?visite=1`) tourne sur une mémoire vide et sans base : rien ne s'écrit, rien ne part. Seul `fanion.visite` reste sur l'appareil.
- Lien personnel : `?ami=<code>&gang=<clé>&role=organisateur|participant` (sans rôle : organisateur). `?offre=…` : la vraie invitation, sans visite.

« Finis la partie » (`golf/finis-partie.js`) n'est plus montrée à l'arrivée ; elle reste dans l'essai sans compte et dans « Plus ».

## Le programme bêta (13 décembre 2026, pilote : du lundi 4 au lundi 11 janvier 2027, décidé le 20 décembre 2026)

Le déroulement commun (enveloppe.letabli.ai : accueil, animation, bénéfices, missions, questions, départ dans une app vide) et `beta-programme.js` (Le Fanion : vidéo et résumé, missions `profil`, `gang`, `sortie`, `jeu`, `quatuors`, `labo`
pour l'organisateur, `reponse` pour le participant, et comment la base confirme chacune). Les événements vont au compte commun (`beta_noter`) ; la console
les montre dans Messages › Programme bêta. Dans l'app : `golf/module.js` prête ses outils à l'enveloppe dès le chargement (`EnveloppeBeta.outils`), et
sur le bêta Samuel accompagne aussi le joueur gratuit (`commun/leo.js`). La vidéo finale de Samuel reste à fournir (voir `beta-programme.js`, `video.src`).
