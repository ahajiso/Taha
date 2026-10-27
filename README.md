# Les petits explorateurs

Une application web ludique pour Taha, avec un carnet de progrès commun à ses appareils. Le Mac mini héberge l’application, l’API et PostgreSQL 17 ; le navigateur garde seulement une copie de secours et les sessions temporairement en attente.

## Installer sur le Mac mini

```sh
git clone https://github.com/ahajiso/Taha.git
cd Taha
```

Pour l’installation actuelle, suivre le [guide Mac mini et Tailscale](deploy/TAILSCALE.md). Le site reste privé dans le réseau Tailscale, avec HTTPS sur le port 8443. Le [guide OVH et Nginx Proxy Manager](deploy/MAC_MINI.md) reste disponible pour une autre configuration. Docker réutilise l’image `postgres:17` déjà présente et crée un conteneur et un volume dédiés à l’application. Les bases des autres services ne sont pas utilisées.

## Développer

Prérequis : Node.js 24, npm 11, Docker avec Compose et OpenSSL.

```sh
npm ci
bash deploy/create-database-secret.sh
docker compose -f compose.yaml -f deploy/compose.dev.yaml up -d --wait taha-db
npm run dev
```

Le développement démarre l’API sur la boucle locale du port 3000 et Vite sur le port 5173. Le profil de développement ouvre PostgreSQL uniquement sur `127.0.0.1:5433`. Ce port n’est pas publié par la configuration de production.

Le mot de passe PostgreSQL est lu depuis `deploy/secrets/database-password`, jamais incorporé au navigateur. `PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE` et `TAHA_DATABASE_PASSWORD_FILE` permettent de choisir une autre connexion. Un mot de passe déjà injecté sous `PGPASSWORD` est également pris en charge ; ne pas enregistrer de valeur secrète dans le code ou le dépôt.

Dans l’environnement cloud, utiliser `npm ci --cache /workspace/.npm-cache` si le cache du compte n’est pas accessible. Derrière un proxy avec son autorité de certification propre, le Dockerfile accepte le secret de compilation BuildKit `proxy_ca`, sans le conserver dans les images.

`npm run build` compile l’interface. Le déploiement complet utilise les deux cibles `api` et `web` du Dockerfile ainsi que PostgreSQL ; héberger uniquement `dist/` ne suffit plus à enregistrer le carnet.

## Entraînement quotidien

Une séance de 8 défis est proposée chaque jour à partir de 891 questions et variantes : français, maths, découverte du monde et anglais ou arts. Le parcours illustré comprend des objets à toucher pour compter, des images, des morceaux de mots et des suites visuelles. Le jardin de la semaine se remplit au fil des séances.

La sélection mélange nouveautés et révisions à partir des erreurs et réussites récentes. Le niveau progresse selon les 12 dernières réponses de chaque notion. Le serveur conserve le plan du jour pour que tous les appareils retrouvent les mêmes questions ; les séances changent à minuit, heure de Paris. Les révisions sont intentionnelles, la banque est finie et ne dépend pas d’un service d’IA. Des aventures bonus facultatives sont disponibles après la séance du jour. Voir le [fonctionnement détaillé](deploy/TAILSCALE.md).

Les anciens résultats et exports restent compatibles. Chaque nouvelle session enregistre ses identifiants de questions, sa date et son numéro de séance ; les réponses historiques restent interprétables grâce aux identifiants stables de la banque v1.

## Fonctionnalités

- 10 missions de 4 questions : sons et lecture, nombres et calculs, vivant et saisons, premiers mots anglais, couleurs et formes.
- Explications après chaque réponse, sans chronomètre ; la première réponse est comptabilisée.
- Lecture vocale selon les voix disponibles dans le navigateur et le système.
- De 1 à 3 étoiles par mission et quatre badges. Rejouer conserve le meilleur résultat sans multiplier les étoiles.
- Espace parent : sessions, notions abordées, meilleurs résultats et historique.
- Prénom partagé et modifiable ; exports JSON et imports validés avec confirmation.
- Interface adaptée aux petits écrans et au clavier, avec boîtes de dialogue natives.
- Parcours du CP au CM2 ; le CP est disponible, les autres années restent à développer.

Ces premières activités ne couvrent pas tout le programme de CP. Les résultats décrivent les réponses aux exercices proposés et ne constituent pas une évaluation scolaire de maîtrise durable des compétences.

## Un carnet conservé sur le serveur

Les sessions terminées sont ajoutées à PostgreSQL par une transaction. Deux appareils peuvent ajouter des sessions sans s’écraser. Un renvoi de la même session ne crée pas de doublon. Les appareils récupèrent le carnet à l’ouverture, au retour sur la page et toutes les 15 secondes quand elle est ouverte.

Le volume Docker `postgres_data` conserve la base quand les conteneurs sont arrêtés ou recréés. Une suppression volontaire du volume, une perte du disque du Mac ou une réinitialisation des données Docker peut supprimer la base : conserver des sauvegardes hors du Mac.

En cas de coupure, l’interface indique les sessions en attente et les renvoie à la reconnexion. Le navigateur conserve ces sessions si son stockage local est disponible. Il ne faut pas effacer les données du navigateur ou quitter une navigation privée tant que des sessions restent en attente. Le résultat d’une mission précise si l’enregistrement est confirmé ou en attente. L’export JSON reste disponible, y compris pour les sessions en attente.

Un ancien carnet de la première version peut être ajouté grâce au bouton « Récupérer mes progrès » sur l’appareil qui le contient. Les sessions sont ajoutées sans remplacer celles des autres appareils. Un fichier JSON peut aussi être importé : cette opération remplace explicitement le carnet commun, et une vérification de révision refuse le remplacement si un autre appareil l’a modifié entre-temps.

Cette version utilise un seul carnet familial pour Taha, protégé par l’accès au site. Elle ne fournit pas encore plusieurs comptes ou plusieurs enfants. Les données sont stockées sur le Mac ; les polices sont distribuées avec l’interface, sans publicité ni mesure d’audience. La synthèse vocale dépend du service du navigateur.

## Sauvegarder

```sh
bash deploy/backup.sh
```

Le script crée un dump PostgreSQL dans `~/Documents/Sauvegardes-Taha` par défaut. Un autre dossier peut être fourni en argument. Il vérifie que l’archive est lisible avant de la conserver et n’écrase pas de sauvegarde existante. Le [guide de déploiement](deploy/MAC_MINI.md) décrit la restauration dans une base séparée pour préserver l’originale.

## Vérifier

```sh
npm test
npm run test:e2e
npm run test:deployment
```

- Les tests unitaires vérifient les données, les scores, les récompenses et le format des sauvegardes.
- Les tests Playwright de l’interface utilisent une API simulée isolée par test et vérifient les trois tailles d’écran, les coupures et la migration locale.
- `test:deployment` nécessite les images `taha-api:local` et `taha-explorateurs:local`, construites depuis ce dépôt. Il lance une pile Docker temporaire avec un vrai PostgreSQL 17 et vérifie l’accès protégé, les écritures concurrentes, la déduplication, le refus des imports périmés, deux navigateurs distincts, la persistance après recréation des conteneurs et une restauration de sauvegarde. Ses propres volumes temporaires sont supprimés à la fin ; il ne modifie ni le domaine ni Nginx Proxy Manager.

Les tests utilisent `/usr/bin/chromium` lorsqu’il est disponible. Ailleurs, installer Chromium avec `npx playwright install chromium` ou définir `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

## Organisation

- `src/data.js` : matières et missions, avec identifiants stables.
- `src/questionBank.js` et `src/daily.js` : banque versionnée, sélection quotidienne et révisions.
- `src/LearningArt.jsx` : défis visuels et parcours du jardin.
- `src/progress.js` : validation des sauvegardes et calcul des récompenses.
- `src/useProgress.js` : carnet partagé, copie locale, sessions en attente et synchronisation.
- `src/main.jsx` et `src/styles.css` : interface et exercices.
- `server/` : API Node.js et transactions PostgreSQL.
- `deploy/` : accès au site, sauvegardes et guide Mac mini.
- `tests/` : règles de calcul, interface et déploiement complet.
