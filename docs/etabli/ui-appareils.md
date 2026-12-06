# Le Fanion — interface sur ordinateur, iPad et téléphone

Source : *Brief_UI_Le_Fanion (2).docx* (version 2, décembre 2026 ; remplace la version 1). Gabarit : compétence `etabli-ui-appareils`.
Maquettes cliquables : [`docs/ui/prototype/index.html`](../ui/prototype/index.html), à servir depuis la racine du dépôt
(`npx http-server . -p 8123`, puis `http://localhost:8123/docs/ui/prototype/`).

## 1. Principe

Le Fanion offre **les mêmes fonctions sur ordinateur, iPad et téléphone** pour un même rôle et un même forfait. Seule la disposition change avec la largeur.
La ronde, les choix, la saisie et l’avancement suivent le joueur d’un appareil à l’autre.

| Appareil | Disposition |
|---|---|
| Ordinateur | barre latérale : Accueil, Ronde (+ ses 6 onglets), Résultats (+ Argent, Compétitions, Parties), Apprendre ; **Réglages en bas à gauche** |
| iPad paysage | rail d’icônes avec les 5 entrées ; 2 ou 3 volets |
| iPad portrait, écran partagé, téléphone | en-tête « Le Fanion » + rond du profil ; barre du bas avec les 5 entrées : Accueil, Ronde, Résultats, Apprendre, Réglages ; un volet ou une étape à la fois |

## 2. Écrans × appareils

| Écran | Ordinateur | iPad | Téléphone |
|---|---|---|---|
| Accueil | Prochaine action, **Créer une ronde**, Nouvelles des N derniers jours, réponses manquantes, autres sorties | Même contenu, deux colonnes | Même contenu, une colonne ; une seule action principale |
| Le groupe | Joueurs, réponses, invitations en attente | Liste à gauche, fiche à droite | Réponses du groupe, invitation par texto |
| Lieu et date | L’organisateur choisit le terrain (banque, ★ principal) et fixe la date et le premier départ | Les deux sur le même écran | Une étape à la fois : terrain, puis date |
| Jeu et conditions | Jeu, montants, résumé ; **Créer un bet** | Réglages et résumé côte à côte ; bets | Résumé, un réglage à la fois ; bets |
| Quatuors et départs | Disponibles, quatuors, glisser ou **Déplacer vers…**, aperçu, confirmer | Paysage : disponibles + quatuors ; portrait : un quatuor à la fois | Mon départ, puis un quatuor à la fois ; mêmes commandes (Déplacer, Confirmer) |
| Pointage | Carte complète, trou choisi, classement, corrections | Trous, trou choisi **ou carte de pointage**, classement | Trou courant, dictée ou saisie, puis « Voir la carte complète » |
| Résultat et 19e | Classement, détail du calcul, règlements | Classement et règlements côte à côte | Qui doit quoi à qui, puis le détail sur demande |
| Résultats | Argent, Compétitions, Parties (sous-menu) | Onglets | Onglets |
| Apprendre | Académie, Laboratoire, Règles, Étiquette | Liste + animation | Animation plein écran, commandes en haut |
| Réglages | Profil, Carte de membre, Mon forfait, Factures et paiements, Testeur bêta | Paysage : menu + section ; portrait : une section à la fois | Une section à la fois |

## 3. Ce qui a changé avec la version 2

- **Plus de vote.** L’organisateur choisit directement le terrain et la date avec les fonctions actuelles (banque de terrains, terrain principal).
- **Créer une ronde** : la même commande dans Accueil et dans Ronde ; une fenêtre demande le terrain et la date, puis la ronde est en **Préparation en cours**.
- **États** : *Préparation en cours* remplace *Ronde vide* ; *Partie en cours* seulement après **Démarrer la ronde**.
- **Ordre des onglets** : Le groupe, Lieu et date, **Jeu et conditions**, Quatuors et départs, Pointage, Résultat et 19e.
- **Créer un bet** (anciennement *Liste*) dans Jeu et conditions. Quatre sortes (décision de Francois, 6 déc. 2026) : **la saison**, **le trou d’un coup** (comme `src/golf/listes.js`), **une compétition**, **cette partie**. Même formulaire : nom, montant par joueur, joueurs, cagnotte ; l’année pour la saison et le trou d’un coup, la compétition choisie pour une compétition. Le bet d’une partie se règle au 19e.
- **Navigation commune** à 5 entrées sur les trois formats, avec **Résultats** (Argent, Compétitions, Parties) et **Réglages**.
- **Invitations** : le bouton général « Inviter » de l’en-tête est retiré. Il reste « Inviter à cette ronde » dans le dossier. À la fin de la ronde, une fenêtre : « Vous voulez faire connaître Le Fanion? Dites-moi le nom des personnes à qui vous aimeriez le faire découvrir. », avec la saisie des noms et **Pas maintenant** ; **Continuer** montre un texto préparé pour chaque nom, que la personne envoie elle-même.
- **Accueil** : la prochaine action de la ronde ; *Nouvelles des 7 derniers jours* ; le champ **Nombre de jours** change le titre et filtre la liste.
- **Réglages** : profil (photo par le rond, nom, index, terrain principal, tertre par défaut, Enregistrer, avec la mention que les organisateurs voient ces informations et que le tertre par défaut sert quand on répond Oui sans en choisir), carte de membre (photo ou Téléverser ma carte), Mon forfait (3 comptes, prix avant taxes, tout gratuit jusqu’à l’activation des paiements), Factures et paiements (vide, puis reçus), Testeur bêta (J’ai un code de testeur).

## 4. Règles communes

- **Permissions.** Propriétaire et organisateur : configurer, démarrer, confirmer un trou, corriger. Participant : répondre, voir son départ et les scores. Le pointage dit qui tient la carte.
- **Forfaits** (Réglages > Mon forfait, prix avant taxes) : Participant gratuit 0 $ ; Participant payant 5 $ / mois ou 50 $ / an ; Organisateur payant 25 $ / mois ou 250 $ / an. Dans les maquettes, rien n’est bloqué (gratuit jusqu’à l’activation des paiements).
- **Pointage.** Les questions et les points viennent du moteur existant (`logic.js` : `nextPrompt`, `holeTotal`, `describeHolePoints`, `describeSkin`, `par3Results`, `leadChanges`). Le règlement reprend `leaderMoney` (`src/golf/pointage.js`).
- **États.** Préparation en cours · invitations en attente · partie en cours · score incomplet / confirmé · corrigé · connexion interrompue (bandeau + « en attente de synchronisation ») · ronde terminée.
- **Terrain.** Cibles d’au moins 44 px (52 px pour la saisie), chiffres en DM Mono, statuts écrits, distances en verges.
- **Samuel** (portrait officiel `samuel.webp`) explique la proposition de quatuors, chaque trou confirmé, le 19e et la fenêtre de fin de ronde.

## 5. Ronde de référence (la même dans les trois maquettes)

- Sortie du samedi 12 juin 2027, 8 h 10, Club de golf de la Rivière (**terrain d’exemple** : normales, difficulté et verges inventées). Elle affiche « Préparation en cours » avant le départ.
- 10 invités : 8 présents, Bob en attente, Sylvie absente. Quatuor 1 (8 h 10) : François, Marc, Daniel, Luc ; quatuor 2 (8 h 20) : Julie, Éric, Paul, Ana.
- Game à Pelland au quatuor 1 : Rouges = Marc et Luc, Bleus = François et Daniel. 10 $ la game, 5 $ par revirement, 1 $ par point, 5 $ la normale 3.
- Trois bets : « Trou d’un coup 2027 » (50 $, 6 joueurs), « Meilleur net de la saison » (20 $, 4 joueurs), « Le moins de putts aujourd’hui » (5 $, cette partie).
- Trou 4 corrigé (Daniel 5 → 4, par Marc). « Partie en cours » s’arrête au trou 6 ; « Ronde terminée » a les 18 trous.
- Nouvelles, historique des sorties, compétitions et soldes : **exemples**.

## 6. Test de réception (panneau à droite de la maquette)

Même rôle et même forfait : créer une ronde → ouvrir **Créer un bet** dans Jeu et conditions → retrouver les quatuors → vérifier le pointage → ouvrir les historiques (Résultats) → ouvrir les Réglages → reprendre sur un autre appareil (l’avancement est gardé) → ronde terminée : la fenêtre « faire connaître Le Fanion » apparaît et peut être ignorée. Les étapes se cochent toutes seules.

## 7. Écarts et questions pour Francois

### Décidé par Francois (6 décembre 2026)

- **Bets** : quatre sortes, pour la saison, pour un trou d’un coup, pour une compétition et pour une partie.
- **« Démarrer la ronde »** : on ajoute ce bouton dans l’app ; « Partie en cours » s’affiche seulement après.
- **Nouvelles des N derniers jours** : d’accord ; il faut une liste d’événements datés (oiselets, règlements, nouveaux joueurs, capsules).
- **Le groupe** : d’accord pour garder l’écran par ronde (à revoir avec `SPORT.sansGroupe`).
- **Banque de terrains** : d’accord ; elle vit dans la console, et « Lieu et date » continue de la lire pour choisir le terrain.
- **Fenêtre « faire connaître »** : Samuel prépare un texto pour chaque nom (prénom, une phrase sur Le Fanion, le lien https://lefanion.ai, signé du joueur). La personne l’envoie elle-même : « Ouvrir Messages » au téléphone, « Copier le texto » sur ordinateur et iPad. L’app n’envoie rien elle-même.

### Encore à décider

- **Proposition de quatuors** : elle suppose un historique de qui a joué avec qui.
