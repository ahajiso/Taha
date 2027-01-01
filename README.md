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

## Les îles des petits explorateurs (objectifs CP inspirés de Lumni)

L'accueil propose trois îles : **L'île des Nombres**, **L'île des Sons** et **La forêt du Monde**. Chaque étape réussie rapporte une gemme et chaque île terminée ajoute un autocollant à l'album. Une chouette encourage l'enfant, des confettis et de petits sons synthétisés saluent les réussites (bouton pour couper les sons).

Les nouvelles activités (sons complexes, syllabes, dizaines, bataille de nombres, train des nombres, calcul mental, temps, espace, corps, vivant, matière, objets) suivent les rubriques CP de Lumni. La correspondance complète et les hypothèses sont dans [docs/LUMNI-CP.md](docs/LUMNI-CP.md).

### L'objet du jour

Chaque jour propose un objet à construire (fusée, dinosaure, camion de pompiers… 15 modèles dans `src/constructions.js`). Chaque défi réussi donne 2 ou 3 briques. Après 12 défis, soit deux îles, la boîte est pleine : l'enfant assemble les briques une à une, de bas en haut, en suivant le modèle. Il cherche la bonne longueur et la bonne couleur, puis glisse la brique ou touche sa place. Les 12 défis suivants remplissent la boîte d'un second objet, facultatif. Une boîte pleine peut encore être construite le lendemain.

Les objets terminés sont enregistrés dans le carnet partagé (`constructions`) et rangés sur l'étagère de l'accueil. Une construction commencée est gardée sur l'appareil, à l'étage près. Pour ajouter un modèle, le dessiner avec une lettre par picot : les tests vérifient que chaque brique tient sur celles du dessous.

### Jouer ensemble sur la télé

Les enfants regardent la télé et répondent à voix haute ; un adulte saisit leurs réponses sur son téléphone, sa tablette ou un ordinateur, et la télé les affiche en direct. L'adulte touche « Jouer ensemble sur la télé » sur l'accueil, choisit les joueurs (jusqu'à 8), les îles, le nombre de défis (6, 10 ou 15), le niveau et l'objet à construire.

Chacun répond à son tour, puis une question revient à toute l'équipe. Chaque défi ajoute des briques à un objet commun, toujours terminé à la fin : il n'y a ni classement ni perdant. L'adulte peut répéter la question, donner un indice, compter les dessins un à un avec les enfants, passer au joueur suivant, changer de question ou montrer la réponse.

- Chaque défi réussi remplit la boîte de briques. À la fin, les enfants se passent l'appareil de l'adulte et posent une brique chacun leur tour ; la télé montre la construction en direct.
- « Envoyer à la télé » ouvre l'écran du jeu sur un Chromecast, « Ouvrir sur l'écran branché » sur une télé reliée à l'ordinateur.
- Écran de la télé : `/tele`. Voir [comment l'ouvrir sur une télé](deploy/TAILSCALE.md#le-jeu-à-plusieurs-sur-la-télé).
- Il y a une seule partie à la fois, gardée en mémoire par l'API : elle survit au rechargement des écrans, pas au redémarrage du serveur. Elle n'ajoute rien au carnet de Taha.
- `src/groupe.js` : règles et choix des questions ; `server/tele.js` : partie en cours et diffusion (SSE) ; `src/tele.jsx` : écran de la télé ; `src/Telecommande.jsx` : appareil de l'adulte.

## Des parcours quotidiens en six étapes

L’accueil propose trois parcours, avec **six étapes chacun**, soit 18 propositions par jour. Chaque parcours vise environ 5 à 10 minutes, selon le rythme de l’enfant, avec des pauses possibles :

- **Je compte** : trois problèmes d’addition et trois de soustraction dans des histoires de bus, de jardin, de billes ou de goûter. L’enfant saisit une réponse numérique ou manipule des objets ; le calcul expliqué apparaît après validation. Les séances déjà préparées conservent leurs exercices.
- **Je joue avec les lettres** : deux jeux de syllabes, deux mots à reconstruire, une association entre mot et image, puis un tracé libre d’un mot. Une alternative sur papier permet de poursuivre avec un adulte. Aucun système ne reconnaît ni ne note l’écriture.
- **J’observe** : six petites découvertes sur les plantes, les états de l’eau, les objets qui flottent ou coulent, les sens, les animaux, les ombres et les saisons. L’explication précède le jeu et une activité réelle est proposée avec un adulte.

Chaque étape propose une présentation, une consigne à écouter si une voix française est disponible, un essai et une explication. L’enfant peut corriger son choix ou revoir le modèle. Le parcours n’affiche pas de note.

**Chaque étape terminée se sauvegarde séparément dans PostgreSQL.** En quittant puis en rouvrant le parcours, y compris sur un autre appareil à jour, l’enfant reprend à la première étape non terminée. Après les six étapes, il peut refaire le parcours. Les propositions restent partagées pendant la journée, changent à la date suivante (heure de Paris), et reviennent pour consolider les apprentissages. Le répertoire est fini : des manipulations et variantes de problèmes mathématiques, 54 activités de français et 16 découvertes scientifiques, sans génération par IA.

L’espace parent conserve trois paliers manuels : nombres jusqu’à 6 et mots courts ; nombres jusqu’à 10 et mots plus variés ; nombres jusqu’à 20. Les sciences restent guidées à chaque palier. Aucun passage automatique à un niveau supérieur n’est imposé. L’historique des versions précédentes reste conservé.

La manipulation, la présentation et la répétition s’inspirent de principes associés à Montessori ; l’application ne constitue pas une méthode Montessori certifiée. Le tracé au doigt n’est pas sauvegardé : le carnet conserve seulement la réalisation déclarée de l’étape, les reprises et le recours à une nouvelle démonstration, sans évaluation du geste.

### Parcours précédents


Une séance de 8 activités propose désormais des formats différents :

- **Petits problèmes de maths** : comprendre une histoire, chercher ce qui manque, payer un achat ou partager équitablement. L’enfant saisit sa réponse numérique ; un indice et des objets manipulables peuvent l’aider.
- **Lecture et compréhension** : reconstruire une phrase avec des mots mobiles, lire ou écouter un petit récit, en comprendre les événements et les intentions.
- **Écriture guidée** : copier un mot avec modèle ou écrire le nom d’une image au clavier. Les majuscules/minuscules sont acceptées ; les accents restent enseignés.
- **Création libre** : certains jours, inventer une phrase à partir d’une image et d’une amorce. Un adulte peut saisir les mots dictés par l’enfant. Ces phrases sont conservées dans le carnet d’écriture et ne sont pas corrigées automatiquement.
- **Sciences** : six mini-leçons interactives sur les ombres, la flottabilité, les aimants, la glace, les plantes et le vent. L’enfant lit ou écoute une explication, modifie une illustration puis répond à une question. Il s’agit de modèles illustrés, pas d’une simulation physique générale.

La banque contient 1 174 questions et variantes. Les 891 entrées historiques restent inchangées pour conserver l’interprétation des résultats existants. Le jardin de la semaine se remplit au fil des séances.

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

Cette version utilise un seul carnet familial pour Taha, protégé par l’accès au site. Elle ne fournit pas encore plusieurs comptes ou plusieurs enfants. Les données sont stockées sur le Mac ; les polices sont distribuées avec l’interface, sans publicité ni mesure d’audience. Les voix sont des enregistrements servis par le Mac (voir [scripts/voix](scripts/voix/README.md)) ; la synthèse du navigateur ne sert qu'en secours.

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
- `src/workshops.js`, `src/ActivityControls.jsx` et `src/responses.js` : problèmes, lecture active, écriture, modèles scientifiques et validation des réponses.
- `src/aventures.js` : questions actuelles (syllabes, lecture, maths, monde, couleurs) et choix du parcours du jour.
- `src/GentleSession.jsx`, `src/materiel.jsx` et `src/ColorLab.jsx` : exercices, briques, disque des couleurs.
- `src/voix.js` et `public/voix/` : voix enregistrées.
- `src/installation.jsx` et `src/sw.js` : installation sur téléphone, copie hors ligne et mises à jour.
- `public/icons/` : icônes, redessinées par `node scripts/icones.mjs` à partir du SVG.
- `src/progress.js` : validation des sauvegardes et calcul des récompenses.
- `src/useProgress.js` : carnet partagé, copie locale, sessions en attente et synchronisation.
- `src/main.jsx` et `src/styles.css` : interface et exercices.
- `server/` : API Node.js et transactions PostgreSQL.
- `deploy/` : accès au site, sauvegardes et guide Mac mini.
- `tests/` : règles de calcul, interface et déploiement complet.

### Écrits et évaluation

Les réponses saisies et phrases inventées sont stockées dans PostgreSQL avec la séance, synchronisées entre appareils et incluses dans les exports JSON et dumps. Le serveur vérifie les réponses guidées et refuse un indice de correction qui ne correspond pas au texte réellement envoyé. Les créations libres restent à relire avec le parent : elles ne comptent ni comme réponse juste ni comme réponse fausse dans les statistiques de correction. Les étoiles reposent sur les activités évaluables.

Une séance déjà préparée conserve ses questions, y compris après mise à jour. Les nouveaux formats apparaissent dans une nouvelle séance ou une aventure bonus, sans effacer la séance courante.
