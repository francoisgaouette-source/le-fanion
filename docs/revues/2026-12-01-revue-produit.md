# Revue produit — Le Fanion (1er décembre 2026)

Faite avec la compétence `etabli-revue-produit`, en local (app servie telle quelle sur http://127.0.0.1:8816, site sur
http://127.0.0.1:8817), à l’ordinateur (1280 px) et au téléphone (375 px). Rien n’a été modifié dans l’application.
Version revue : `main` (`ee470cc`). L’Échange (app sœur des sports de raquette, même dépôt) n’a pas été revue.

> **Mise à jour (1er décembre 2026)** : les deux P0 et les constats 3 et 4 sont déjà réglés sur la branche
> `claude/app-selon-appareil` (16 commits, envoyée sur GitHub mais pas encore fusionnée dans `main`) : essai sans compte ni
> installation (« Du premier départ au dernier dollar », exemple de partie au Versant), nom « Le Fanion », maquettes (site et
> app), app selon l’appareil. L’app y tutoie déjà; le **site, lui, vouvoie encore** (« Votre gang de golf »). Vérifié dans le
> navigateur au téléphone. Petit détail vu dans l’exemple : « au Le Versant » (au lieu de « au Versant »). La fusion dans
> `main` se fait sans conflit; elle publiera le site et l’app en ligne au prochain envoi.

## En bref

Le site du Fanion vend bien l’idée (« Votre gang de golf, organisée. Fini les 40 textos du jeudi soir »), avec une offre claire
(gratuit jusqu’à 4 joueurs, forfait Groupe à 49 $ prix fondateur) et une réponse sans compte pour les invités. Mais **l’app ne
se laisse pas essayer** : au téléphone, un mur « Installez le fanion.ai » avant tout; à l’ordinateur, envoi direct à la page de
connexion. Comme La Donne, Le Fanion n’a pas encore reçu les règles communes du 28 au 30 novembre (résultat d’abord, maquettes,
app selon l’appareil), et l’app s’appelle encore **« le fanion.ai »**. L’idée la plus prometteuse : **une carte de pointage
d’exemple** à remplir sans compte, qui montre le calcul de « qui doit quoi » en 30 secondes.

## Ce qui accroche

| # | Écran | Problème | Gravité | Preuve |
|---|---|---|---|---|
| 1 | App, première visite au téléphone | Mur « Installez le fanion.ai… les notifications, le pointage et la connexion fonctionnent seulement ainsi » avant de voir quoi que ce soit | **P0** | Vu à 375 px |
| 2 | App, première visite à l’ordinateur | Envoi automatique vers la page de connexion du compte commun | **P0** | Vu à 1280 px; `app.js` ligne 112 : `demarrer({ obligatoire: !window.FANION_INSTALL_REQUISE })` |
| 3 | App | Ancien nom affiché : « le fanion.ai », « Installez le fanion.ai » (le nom officiel est Le Fanion, et l’adresse passe à app.lefanion.ai) | P1 | Titre de l’onglet et textes de l’app |
| 4 | Site | Pas encore au style des maquettes : bouton jaune au lieu de l’orange commun, pas de « Fait à L’Établi », pas de carte de Samuel | P1 | Vu; comparer avec `maquettes-letabli/LISEZMOI.md` |
| 5 | Site | Pas de phrase sur l’écran d’accueil sous le bouton (règle du 28 novembre) | P2 | Texte du site |
| 6 | Connexion | « Continuer avec L’Établi » et « Philippe s’en occupe » (la règle : « Continuer », L’Établi en petit) | P2 | Texte de l’app |
| 7 | Site au téléphone | La bulle ronde de Samuel est posée sur la maquette du téléphone | P2 | Vu à 375 px |

Ce qui va bien : promesse concrète et drôle; « Répondre sans compte » pour les invités (texto ou Messenger); prix clair, avec un
« prix fondateur » daté (31 mars 2027) : une vraie date, pas une fausse urgence, à condition de la respecter; parrainage
honnête (5 $ de rabais quand un groupe passe au forfait grâce à vous); rien ne déborde au téléphone (les rangées de boutons défilent).

## Nouvelles fonctions

| Idée | Pour qui | Valeur | Effort | Comment vérifier |
|---|---|---|---|---|
| **Essai sans compte** : une partie d’exemple (quatuor, carte de pointage, jeu « skins » ou « nassau ») qu’on remplit et qui calcule « qui doit quoi » | Visiteurs | Très haute | Moyen (le moteur existe) | Visiteurs qui finissent l’essai |
| **Retirer le mur d’installation avant l’essai** (le demander seulement pour le compte, comme les autres apps) | Visiteurs au téléphone | Très haute | Petit | Abandons sur l’écran d’installation |
| **Carte de fin de partie à partager** (score, gagnant du jeu, photo du groupe) | Joueurs | Haute, fait connaître l’app | Petit | Partages |
| **Saison du groupe** : classement cumulatif et moyenne de chacun | Groupes réguliers | Haute | Moyen (classement en direct existe) | Retours hebdomadaires |
| **Météo et heure de départ** dans l’invitation | Organisateurs | Moyenne | Petit | — |

## Donner envie de revenir

**Idées saines** :
- **La prochaine partie** : invitation, qui vient, quatuors formés : la raison naturelle d’ouvrir.
- **Le 19e trou** : bilan de la partie (qui doit quoi, meilleur coup, anecdote), à garder.
- **Saison du groupe** (ci-dessus), avec une fin de saison claire.
- **Inviter un nouveau joueur** : il répond sans compte, et y gagne.

**Idées écartées** :
- Notifications à chaque coup joué pendant la partie : en rafale.
- « Plus que X places au prix fondateur » si ce n’est pas vrai : fausse rareté (protection du consommateur).
- Paris d’argent gérés ou encaissés par l’app : jeux d’argent, hors de portée.
- Messages aux contacts du téléphone pour « compléter le quatuor » sans que l’organisateur les envoie lui-même : loi anti-pourriel.

## Priorités

- **P0** : essai sans compte et sans installation (résultat d’abord).
- **P1** : nom « Le Fanion » partout dans l’app; maquettes et app selon l’appareil; carte de fin de partie.
- **P2** : phrase de l’écran d’accueil; bouton « Continuer »; bulle de Samuel au téléphone; saison du groupe; météo.

### À faire : la valeur pour les joueurs (ordre retenu par François, 1er décembre 2026)

Tiré de la recommandation « Le Fanion et la valeur pour les joueurs ». But : que le même groupe joue une **deuxième ronde
ensemble dans les 30 jours**.

1. **Résumé de partie à partager + bouton « Revanche »** : une carte avec le résultat et un fait marquant (« François et Daniel
   gagnent 2 et 1. Le match se décide au 17. Revanche dimanche? »). Le bouton ouvre une nouvelle invitation qui reprend les
   réglages de la partie; seule la date change. À fusionner avec la nouveauté « Rejouer avec la même gang » déjà annoncée
   sur le site. Rejoint la « carte de fin de partie » (P1) ci-dessus.
2. **Équipes équilibrées dans une partie ordinaire** : en deux contre deux, l’app propose les équipes selon les handicaps et
   montre les coups reçus par trou. L’équilibrage existe déjà dans les compétitions. Samuel explique le calcul avant le
   premier trou (« Tu reçois un coup au trou 4. Un 5 pour toi compte comme un 4 dans le match. »).
3. **Mini-Coupe de la saison** : classement, duels et résultats du groupe; formule des cinq meilleures rondes de l’été pour
   rester dans la course malgré quelques absences. Le classement et la saison existent déjà dans les compétitions. Rejoint
   la « saison du groupe » (P2) ci-dessus.
4. **« J’ai le goût de jouer »** (en dernier) : un joueur indique un moment, une distance et un budget; si trois amis sont
   compatibles, Le Fanion propose une partie. À faire seulement après « Un créneau commun » et les disponibilités habituelles,
   qui fourniront ces disponibilités. Il faudra aussi des données sur les terrains (distance, prix).

**Mesure** : noter dans l’app les parties jouées par un même groupe, les parties nées d’une Revanche et celles confirmées à
partir d’une suggestion, pour suivre la proportion de groupes qui rejouent dans les 30 jours.

**Décision pour François** : faire passer Le Fanion et La Donne aux règles communes (résultat d’abord, maquettes) en même temps,
puisque les deux ont le même retard?

## Limites

- **Vu** : site (ordinateur, téléphone), mur d’installation (téléphone), redirection vers la connexion (ordinateur).
- **Pas vu** : tout l’intérieur de l’app (compte requis) : invitations, quatuors, pointage, compétitions, paiement, Samuel;
  L’Échange; tablette.
- Une page de connexion du compte commun a été ouverte (redirection automatique), sans rien saisir. Aucun compte créé.
