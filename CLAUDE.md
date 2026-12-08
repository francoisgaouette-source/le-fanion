# Le Fanion — consignes pour Claude Code

Ce dépôt (`le-fanion`, autrefois `pelland`) contient **Le Fanion**, l'app de golf (personnage : **Samuel**, le caddie), et **L'Échange** (app.lechange.ai), son app sœur des sports de raquette. Les deux partagent le tronc commun `src/commun/`. Le Fanion passe de app.fanion.ai à app.lefanion.ai.

Quelques noms internes (dont l'ancien projet Firebase) gardent le nom technique `pelland` : ne les renomme pas.

Lis `src/LISEZMOI.md` avant tout changement important.

## Règles propres à ce dépôt

- **Ne pas modifier `app.js` directement.** Il est assemblé à partir de `src/` (voir `src/LISEZMOI.md`).
  Modifier les fichiers de `src/commun/` ou `src/golf/`, puis lancer `node outils/assembler.js fanion`
  et envoyer `src/` et `app.js` ensemble.
- `src/commun/` est partagé avec l'app sœur des sports de raquette (`src/raquette/`) : ce qui est propre au golf va
  dans `src/golf/`. Le tronc commun ne parle aux modules que par `MODULE` et `SPORT`.
- Avant d'envoyer : `node outils/assembler.js raquette` et `node outils/tests-raquette.js` doivent réussir.
- Après une modification de `app.js`, changer sa version `?v=` dans `index.html` (sinon les téléphones gardent l'ancienne).
- L'Échange se publie à part : `npx wrangler deploy -c wrangler.lechange.jsonc`, après `node outils/assembler.js raquette`.

## Le bêta : les changements passent d'abord par les testeurs (décision de Francois, 7 décembre 2026)

- Deux versions de l'app, même code, deux bases de données (la vraie, et une base d'essai pour le bêta) :
  - **app.lefanion.ai** : la vraie app des joueurs, servie par GitHub Pages depuis la branche **`main`**.
  - **beta.lefanion.ai** : le bêta, servi par le Worker `fanion-beta` (`wrangler.beta.jsonc`, `worker-beta.js`) depuis la branche **`beta`**.
    Réservé aux testeurs (code de testeur actif, créé dans la console de L'Établi, onglet Comptes) : `beta.js` montre la porte aux autres
    et la pastille « BÊTA · Mon avis » aux testeurs. Les idées 💡 envoyées du bêta sont notées « beta » dans la console (filtre « 🧪 Du bêta »).
- **Tout changement demandé va d'abord sur `beta`**, jamais directement sur `main` :
  `git checkout beta && git pull`, faire le changement (mêmes règles : assembler, tests, `?v=`), envoyer sur `beta`, puis mettre en ligne :
  `npx wrangler deploy -c wrangler.beta.jsonc`. Dis à Francois : « C'est sur le bêta (beta.lefanion.ai). Dis « publie » quand c'est bon. »
- **« publie »** (ou « mets-le en ligne pour tout le monde ») : fusionner `beta` dans `main` (`git checkout main && git pull && git merge --ff-only beta`
  ou, si `main` a bougé, `git merge beta`), envoyer `main`. GitHub Pages met la vraie app à jour en une minute ou deux.
- **Urgence sur la vraie app** (bogue qui bloque les joueurs) : corriger sur `main`, puis ramener la correction dans `beta` (`git checkout beta && git merge main`).
  Après chaque publication, `beta` et `main` doivent être pareils.
- **Rien ne part pour vrai depuis le bêta** : textos, notifications, partages et envois du compte sont simulés (`BETA` dans
  `src/commun/textos-push.js`, et un filet dans `beta.js`). Tout nouvel envoi (texto, courriel, notification, invitation) doit faire de même sur le bêta.
  La pastille « BÊTA » laisse le testeur voir l'app comme participant gratuit, participant payant ou organisateur (`modeBeta()`).
- **Base de données : le bêta a sa propre base d'essai** (décision de Francois, 7 décembre 2026, 10 $ par mois) : projet Supabase
  « Le Fanion bêta » (`xeftjlqxiztslnpxgocz`), à côté de la vraie base « Le Fanion » (`iuoaiambosdpsvsymupz`). `config.js` choisit selon l'adresse.
  Tout y est bidon : chaque testeur a son monde d'essai (son groupe « Les joueurs de <prénom> », 12 faux golfeurs aux numéros 514-555-01xx, 3 parties déjà jouées,
  2 invitations), créé à sa première visite par `beta_accueillir()` et remis à neuf par `beta_recommencer()` (menu de la pastille).
  Ces deux fonctions n'existent QUE dans la base d'essai.
  **Toute migration se fait dans les deux bases, la même** : d'abord la base d'essai (avec le changement sur `beta`), puis la vraie base
  au moment de « publie ». Connexion de la base d'essai : Third-Party Auth, Custom OIDC, émetteur du compte (comme la vraie).
- Le site (lefanion.ai, Worker `pelland`, `wrangler.jsonc`) et L'Échange ne passent pas par le bêta.

## Avec qui tu travailles

- Francois, le propriétaire. Il n'est pas développeur : réponds-lui en français, en mots simples, avec le résultat d'abord et sans jargon inutile.
- Avant toute action difficile à défaire (base de données en production, tables du compte, DNS, suppression), explique ce que tu vas faire et attends son accord.

## Famille d'apps : L'Établi

Cette app fait partie de **L'Établi**, la maison qui regroupe les apps de Francois. L'ancien nom HoldingAI reste dans le code (`holdingai.js`, `HOLDINGAI`, projet Supabase « HoldingAI Compte ») : ces noms techniques ne changent pas, les gens ne les voient jamais.

- Noms officiels des apps : L'Échange, Le Gousset, Le Pourquoi, Le Commis, Le Fanion, Le Seuil, Le Plumeau, Le Vestibule, Le Tiroir, La Voûte, La Donne, La Nostalgie, L'Escale, Le Débours, Le Coup de main, La Remise, L'Accord, L'album, Le Chef. Scotland Cup est un projet à part.
- Structure commune des adresses : `<domaine>` sert le site, `app.<domaine>` sert l'app, `www.<domaine>` renvoie vers `<domaine>`. Le compte commun est à `compte.letabli.ai`.
- Les domaines sont achetés et gérés dans Cloudflare. Un nouveau domaine doit être relié à l'app dans Cloudflare avant qu'on change une adresse dans le code ou dans le compte.
- Compte commun : projet Supabase « HoldingAI Compte » (`wwakxuzuhmdmweluafiz`), dépôt `holdingai-compte`. Le projet Supabase de chaque app accepte ses jetons (Third-Party Auth > Custom OIDC). Ne touche pas aux tables de ce projet sans l'accord de Francois.
- Vocabulaire dans les apps : on dit « votre compte », jamais « compte L'Établi ». Le bouton dit « Continuer ». L'Établi n'apparaît qu'en petit : « Un seul compte pour toutes les apps de L'Établi ».
- `holdingai.js` doit rester **identique** dans toutes les apps. Ne le modifie pas dans une seule app : un changement doit être reporté partout.

## Règles communes

- Le code, les noms de variables et les commentaires sont en français, comme dans le reste du dépôt.
- Ne commite jamais de secret. La clé publique Supabase peut être dans le code ; les clés secrètes (Anthropic, Stripe, Twilio, service_role) vivent seulement dans les secrets Supabase, Cloudflare ou GitHub.
- Tiens le README à jour quand tu changes l'architecture, la mise en ligne ou la liste « À faire ».
