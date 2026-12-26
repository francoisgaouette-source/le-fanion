# Le Fanion sur Supabase (remplacement de Firebase)

Projet Supabase **Le Fanion** (`iuoaiambosdpsvsymupz`, ca-central-1), créé le 24 novembre 2026.
`schema.sql` contient tout : tables, règles de sécurité (RLS), déclencheurs et fonctions. Il est déjà appliqué.
Depuis le 25 novembre 2026, l'app en ligne (app.lefanion.ai, branche `main`) utilise Supabase et le compte HoldingAI.

## Connexion
La personne se connecte avec son **compte HoldingAI** (Third-Party Auth, Custom OIDC). Dans la base,
`moi()` = `auth.jwt()->>'sub'` et `mon_numero()` = son cellulaire confirmé (+1…).
Le lien compte → joueur → groupe est dans `liens` (ancienne collection `auth`). On se relie avec
`relier_joueur(joueur)` : le cellulaire du compte doit être celui du joueur (ou son courriel, pour les anciens comptes).

## Correspondance Firestore → Supabase
| Firestore | Supabase | Remarque |
|---|---|---|
| `players/_groupe_<g>` | `groupes` | forfait (`plan`, `paid_until`, `max_joueurs`) modifiable seulement par Fanion |
| `players/<id>` | `joueurs` | `n_players` du groupe tenu par la base (64 au plus) |
| `auth/<uid>` | `liens` | |
| `phones` | `telephones` | |
| `groupdata` | `donnees_groupe` | |
| `offres` | `offres` | |
| `games` | `parties` | temps réel |
| `presence` | `presences` | temps réel; fusion par `presence_maj` |
| `comps` | `competitions` | temps réel; scores par `comp_score`, champs par `comp_maj` |
| `subs` | `abonnements_push` | |
| `avis` | `avis` | `approved` choisi dans la console seulement |
| `requests` | `demandes` | |
| `admins` | `admins` | |
| `gratuits` | `gratuits` | un seul groupe gratuit par compte |
| `courses` | `terrains` | |
| `terrainsProposes` | `terrains_proposes` | |
| `cartesTerrains` | `cartes_terrains` | |

Le reste de chaque document Firestore est gardé tel quel dans la colonne `data` (jsonb).
Un groupe se crée avec `creer_groupe(groupe, joueur, données du groupe, données du joueur)`.

## Testé (24 novembre 2026)
Création de groupe, compteur de joueurs, un seul groupe gratuit, fusion des présences et des scores,
liaison par cellulaire, forfait protégé, seul le propriétaire ajoute des joueurs, partie protégée et reprise,
un étranger ne voit aucun joueur, téléphone ni partie.

## Branche `supabase-holdingai` (25 novembre 2026)
Faite, pas encore en ligne (`main` reste sur Firebase) :
- Connexion : « Continuer avec HoldingAI » (`holdingai.js` version 2, identique aux autres apps), menu de Philippe (`porte.js`), plus de codes texto ni de mots de passe Fanion.
- Couche `Store` de `app.js` réécrite pour Supabase (`config.js`). Hors ligne : les parties sont gardées sur le téléphone et envoyées au retour du réseau (file `fanion.file`).
- Fonctions ajoutées à la base : `joueur_maj`, `groupe_maj`, `groupe_etat`, `donnees_maj`, `offre_maj`, `comp_fusion`, `partie_enregistrer`, `mes_groupes` (migration `fonctions_app_fusions`), testées avec des comptes simulés.
- `worker.js` accepte les jetons HoldingAI (textos, notifications, Samuel, retour) et lit Supabase ; les jetons Firebase restent acceptés pendant la transition.
- `supabase/console/` : nouvelles versions de `retour-fanion` et `journal-caddie` (projet Notre épicerie) qui acceptent aussi les jetons HoldingAI. À déployer.

## Fait le 25 novembre 2026 (suite)
- Client OAuth « Le Fanion » créé dans HoldingAI Compte (`e075c09b-a84c-453b-9ca1-19c3800af8ae`, public, retour `https://app.lefanion.ai/`), noté dans `config.js` et la table `apps`.
- Le Fanion > Third-Party Auth : Custom OIDC, émetteur `https://wwakxuzuhmdmweluafiz.supabase.co/auth/v1`.
- `retour-fanion` et `journal-caddie` (Notre épicerie) déployées : elles acceptent les jetons HoldingAI et Firebase.
- Données Firestore : **pas de migration** (décision de François). Les groupes repartent de zéro sur Supabase.

## Bascule faite (25 novembre 2026)
- `main` est sur Supabase + HoldingAI (GitHub Pages sert app.lefanion.ai). Vérifié : connexion, retour, écran « Créer un groupe ».
- Vue iPhone sur ordinateur : la connexion navigue la fenêtre entière (`holdingai.js`), sinon la page de compte refusait de s'afficher dans le cadre.
- Firebase retiré du code : `firebase-config.js` et `firestore.rules` supprimés, `worker.js` n'accepte plus que les jetons HoldingAI et ne lit plus Firestore, messages d'erreur et page de confidentialité corrigés, aide de Léo mise à jour (connexion HoldingAI).

## Répondre sans compte (4 décembre 2026)
- Décision de Francois : l'invité répond Oui / Non par le lien du texto sans se connecter ; le compte est proposé ensuite.
- Migrations `invitation_sans_compte` et `invitation_sans_compte_cle` : `offre_publique(p_id)` (terrain, dates, réponses, noms des invités, jamais de téléphone ; sans `brouillons`) et `offre_repondre(p_id, p_nom, p_cle, p_rep)` (seulement un nom invité, sa propre réponse, des dates de l'invitation ; marquée `sansCompte`). Les deux ouvertes à `anon`. `offre_invites` (interne) : la liste de l'étiquette, sinon les membres du groupe.
- Limite connue : quelqu'un qui a le lien peut répondre à la place d'un autre invité (l'organisateur le voit en direct).

## Photos et notes d'une partie (5 décembre 2026)
- Migration `souvenirs_partie` : table `souvenirs` (id, group_id, partie_id, auteur_uid, data { type photo|note, image JPEG réduit, texte, auteur, trou, at }). Lire et ajouter : `dans_groupe(group_id)` ; effacer : l'auteur ou `proprio(group_id)`. À part de `parties` pour que les photos n'alourdissent pas l'enregistrement des scores. Code : `src/golf/souvenirs.js`.

## Banque de terrains dans la console (6 décembre 2026)
- Demande de Francois : la banque de terrains sort de l'app et se gère dans la console de L'Établi (console.letabli.ai, Le Fanion, « Banque de terrains »).
- La console lit et change `terrains`, `terrains_proposes` et `cartes_terrains` par la fonction `console-pont` (dépôt `epicerie`, même fichier que les autres projets) **déployée dans ce projet**, avec « Verify JWT » désactivé. Pas de migration : la fonction utilise la clé de service du projet.
- Un terrain retiré par la console garde sa ligne, avec `data.retire = true` : l'app ne le montre plus (les parties déjà jouées gardent leur terrain).
- L'app garde : le choix du terrain dans Créer une partie et les invitations, la fiche d'un terrain, et « Demander un terrain » (organisateurs : nom, site, photos de la carte → `terrains_proposes`, traité dans la console).
- Samuel (carte et fiche trouvées sur le web) : `worker.js`, `/api/terrains`, accepte aussi le jeton de la console (rôle « proprio » ou « gestion », vérifié auprès du projet du Commis).

## Reste à faire
1. Cloudflare « pelland » (fanion.ai) se déploie tout seul depuis `main` : `worker.js` sans Firebase est en ligne. Le 26 novembre 2026 : nouvelle clé Anthropic « Le Fanion » (Léo répond) et nouvelle paire VAPID (clé publique dans `app.js`, `VAPID_PRIVATE_JWK` dans Cloudflare; les téléphones se réabonnent seuls). Textos : pas de numéro Twilio (décision de François) ; l'app ouvre Messages sur le téléphone de l'organisateur.
2. Dans quelques semaines : supprimer le projet Firebase « pelland » (console Firebase → Paramètres du projet → Supprimer).
3. `supabase/console/` : retirer l'acceptation des jetons Firebase de `retour-fanion` et `journal-caddie` (projet Notre épicerie).

## Liste des « STOP » aux textos (21 décembre 2026 ; au bêta, pas encore dans la vraie app)
- Idée 7, retenue par Francois le 14 décembre 2026 : avant le premier vrai texto. Un numéro qui dit STOP ne reçoit plus aucun texto du Fanion.
- Base : `migrations/20261221_textos_arretes.sql`, table `private.inv_arrets` (la même que l'engin Invitation), fonctions `textos_arretes(groupe)` (membres du groupe),
  `mes_textos(recevoir)` (mon choix, dans Réglage) et `textos_recu(numéro, arrêt)` (serveur seulement). « Effacer mes données » garde le STOP, exprès.
- Serveur : `/api/sms` lit la liste avant chaque envoi et ajoute « STOP pour ne plus recevoir de textos. » ; si la liste ne répond pas, rien ne part.
  `/api/sms/recu` reçoit les STOP et les START de Twilio (signature vérifiée).
- App : « Pas de texto » dans Joueur et sur l'Accueil, avis à l'envoi, carte « Texto » dans Réglage.
- Messages : la liste est relue à chaque ouverture avec un destinataire ; lecture ratée ou de plus de 8 secondes = rien ne s'ouvre, même avec une ancienne liste. Rien ne s'ouvre non plus si le compte, le groupe, la page ou la sélection change pendant la lecture. Le numéro retiré est signalé.
- Avis : un STOP vient d'un numéro, jamais d'une personne. Seul le propriétaire du groupe voit des noms, et seulement ceux des joueurs visés ; sinon « Un numéro a été exclu du texto. ». Chaque écran donne donc les joueurs à `openSms`, pas leurs numéros (reste `organiser.js`).
  Un avis différé, ou redit au retour de Messages, ne s'affiche pas si le compte, le groupe ou le droit a changé.
  Dans la vraie app, sans la migration, Messages ne s'ouvrirait donc plus avec un destinataire : l'étape (2) ci-dessous passe avant `main`.
- **Ordre pour l'installer, chaque étape avec le oui de Francois** : (1) base d'essai et branche `beta` : FAIT le 21 décembre 2026 ; (2) vraie base, AVANT de publier `main` (`worker.js` part avec `main` : sans la
  migration, aucun texto automatique ne partirait) ; (3) secret `SUPABASE_SERVICE_ROLE_KEY` du projet « Le Fanion » dans le Worker `pelland`, collé par Francois ;
  (4) chez Twilio, adresse des textos reçus : `https://lefanion.ai/api/sms/recu` (POST).
- L'Échange utilise le même serveur et le même numéro, avec sa propre base : sa liste reste à faire avant ses vrais textos.
- Essais : `node outils/tests-stop.js`, `node outils/tests-stop-messages.js` et `node supabase/tests/textos_arretes.mjs <dossier de @electric-sql/pglite>`.

## Sécurité : numéros, comptes des fiches et terrains (23 décembre 2026, dossier 831d570a ; sur une branche, pas encore appliqué)

- `migrations/20261223_securite.sql` (idempotente, la même pour la base d'essai puis la vraie base) :
  le numéro d'un joueur s'écrit, se change ou s'efface seulement par lui-même (`ma_fiche`) ou par le propriétaire ou un organisateur (`organise`) ;
  `acct` et `auth_email` d'une fiche ne changent jamais depuis l'app (déclencheur `proteger_compte_joueur`) ; `relier_joueur` refuse une fiche
  déjà reliée à un autre compte (sauf son ancien compte Firebase noté dans `anciens_comptes`) ; `reprendre_ancien_compte` ne donne plus `admins` ;
  `terrains` : modifier et créer réservés à l'équipe (`est_admin()`), la console passe par la clé de service.
- Essais : `node supabase/tests/securite.mjs <dossier de @electric-sql/pglite>` et `node outils/tests-securite.js` (photos et filtre d'adresses du serveur).

## Répertoire des terrains du Québec (6 décembre 2026)
- Demande de Francois : Samuel répertorie tous les terrains de golf du Québec avec la mention privé, semi-privé ou public, une photo, un descriptif, le site web et l'adresse, et ils arrivent dans la banque.
- Table `terrains_repertoire` (migration `migrations/20261206_terrains_repertoire.sql`) : une ligne par club, `statut` = `a_verifier`, `en_banque` ou `ecarte`. Aucune règle d'accès : seul `console-pont` (clé de service) la lit et la change. L'app ne la voit jamais.
- `worker.js`, `/api/terrains` : l'action `region` donne maintenant `acces`, `adresse` et `site` pour chaque club; l'action `fiche` aussi (lus sur le site du club). Pour l'équipe de la console, le plafond passe à 250 recherches à l'heure (40 pour les organisateurs).
- Un terrain de la banque peut porter `acces` (`public`, `semi_prive`, `prive`) et `adresse` (dans `data`).

## Cellulaires et anciens joueurs (24 et 25 décembre 2026, dossier 5184cccc ; appliqué nulle part encore)
- `migrations/20261224_cellulaires_organisateurs.sql`, puis `migrations/20261225_anciens_joueurs.sql`, dans cet ordre, avec l'app qui les accompagne.
- Les anciens joueurs quittent `donnees_groupe.data.joueursRetires` pour la table `anciens_joueurs` (propriétaire seulement). Un déclencheur enlève
  cette liste de toute écriture dans `donnees_groupe`. `remettre_ancien(id)` : tout ou rien, jamais de doublon.
- Essai : `node supabase/tests/anciens_joueurs.mjs <dossier de @electric-sql/pglite>`.
- Base d'essai d'abord. Vraie base : décision à part de Francois, au moment de « publie ».
