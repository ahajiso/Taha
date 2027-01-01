# Installation et mises à jour sur le Mac mini avec Tailscale

Le site est accessible dans le réseau Tailscale :

**https://nom-du-mac.nom-du-tailnet.ts.net:8443/** (utiliser l’adresse exacte affichée par `tailscale serve status`).

Le Mac mini doit rester allumé, Tailscale actif et Docker Desktop démarré. Cette installation ne nécessite ni Nginx Proxy Manager, ni configuration OVH, ni port entrant sur la box.

## Mettre à jour l’installation existante

Depuis le Terminal du Mac :

```sh
cd /opt/Taha
git pull --ff-only
bash deploy/backup.sh
docker compose -f compose.yaml up -d --build --wait
```

La sauvegarde est effectuée après récupération du script à jour et avant la reconstruction des conteneurs. Elle utilise directement `compose.yaml`, sans réseau Nginx Proxy Manager.

Ne pas supprimer le volume PostgreSQL et ne pas modifier les fichiers de `deploy/secrets/`. Les résultats des missions existantes sont conservés ; les nouveaux plans quotidiens et leurs réponses sont ajoutés au même carnet. Aucun changement de version majeure PostgreSQL n’est nécessaire : l’image reste `postgres:17`.

Recharger ensuite le site sur chaque appareil pour utiliser la nouvelle interface. Les appareils doivent être connectés au même réseau Tailscale. La route Serve existante vers `http://127.0.0.1:8787` est conservée.

## Installer l’appli sur un téléphone ou une tablette

Tailscale doit être actif sur l’appareil, et le site ouvert avec son adresse HTTPS habituelle. L’espace parent affiche les étapes adaptées à l’appareil :

- **iPhone et iPad** : dans Safari, bouton Partager (parfois dans le menu « ••• »), puis « Sur l’écran d’accueil » et « Ajouter ».
- **Android** : dans Chrome, bouton « Installer l’appli » de l’espace parent, ou menu « ⋮ » puis « Ajouter à l’écran d’accueil ».

L’appli installée garde l’interface et les voix (environ 13 Mo) sur l’appareil. Si le Mac ne répond pas, elle s’ouvre quand même ; un parcours déjà préparé dans la journée reste jouable et ses étapes sont envoyées au retour de la connexion. Les nouvelles versions s’installent toutes seules, quand l’appli est quittée et qu’aucune activité n’est en cours. Le mot de passe du site peut être redemandé après une fermeture complète.

Le nom et l’icône de l’appli (`/manifest.webmanifest` et `/icons/`) sont lisibles sans mot de passe, car le téléphone les demande sans l’envoyer. Le reste du site demande toujours le mot de passe.

## Le jeu à plusieurs sur la télé

L'adulte garde l'appli habituelle sur son téléphone. Pour l'écran de la télé, au choix :

- **Un Chromecast ou une Google TV** : ouvrir l'appli dans Chrome, sur un ordinateur ou un téléphone Android, puis « Jouer ensemble sur la télé » et « Envoyer à la télé ». L'appareil et la télé doivent être sur le même réseau. Il faut avoir lancé une fois, sur le Mac mini :

  ```sh
  cd /opt/Taha && bash deploy/ouvrir-tele.sh
  ```

  Ce script note dans `.env` l'adresse du Mac sur le réseau de la maison (`TAHA_TV_ADRESSE`), ouvre le port 8788 à ce réseau (`TAHA_TV_BIND=0.0.0.0`) et relance l'appli. Le relancer si l'adresse du Mac change.
- **Un écran branché à l'ordinateur** (câble HDMI ou AirPlay en bureau étendu) : « Ouvrir sur l'écran branché ». Chrome demande une fois l'autorisation de gérer les écrans. Rien à régler sur le Mac mini.
- **Le navigateur de la télé** : après le même script, ouvrir `http://adresse-du-mac:8788`, affichée dans l'appli.

**Une télé hors de la maison** (vacances, famille) ne peut pas joindre le Mac sur son réseau local. Pour que « Envoyer à la télé » marche partout :

```sh
cd /opt/Taha && bash deploy/ouvrir-tele.sh --internet
```

Le script met l'écran du jeu sur Internet, avec Tailscale Funnel (port 10000), derrière un lien secret que seule l'appli protégée connaît. Sans ce lien, on ne voit qu'une page d'attente, sans partie ni prénom. Le carnet, les réponses et le reste du site n'y sont pas accessibles. Si Tailscale demande d'activer Funnel, suivre le lien affiché, puis relancer la commande. `bash deploy/ouvrir-tele.sh --fermer` referme tout ; relancer `--internet` change le lien.

L'envoi à la télé passe par le script Cast de Google (`www.gstatic.com`), chargé seulement quand on touche le bouton, et par DashCast, un récepteur public qui ouvre l'adresse sur la télé.

Avec ce réglage, tout appareil du réseau de la maison peut voir la partie en cours, prénoms compris, sans mot de passe. Il ne peut ni lire le carnet, ni répondre, ni ouvrir le reste du site. Sans ce réglage, le port 8788 reste réservé au Mac.

Si la télé affiche « Appuie sur OK pour mettre le son », appuyer une fois sur la touche OK de sa télécommande.

## Première installation depuis GitHub

```sh
git clone https://github.com/ahajiso/Taha.git
cd Taha
bash deploy/setup.sh
docker compose -f compose.yaml up -d --build --wait
tailscale serve --bg --https=8443 http://127.0.0.1:8787
```

Si la commande `tailscale` n’est pas dans le PATH, utiliser `/Applications/Tailscale.app/Contents/MacOS/Tailscale`. Choisir un autre port Serve uniquement si 8443 est déjà affecté à un autre service. L’identifiant du site est `parent` et le mot de passe est choisi pendant `setup.sh`.

## L’entraînement quotidien

- La carte « Jouer ma séance du jour » démarre 8 activités : lecture active, sons ou compréhension, écriture, nombres, un problème de maths, calcul ou problème, une mini-leçon de sciences et anglais ou arts.
- La banque contient 1 174 questions et variantes préparées dans le code, dont les 891 entrées historiques conservées à l’identique. Le calcul comporte des variantes numériques ; ce nombre ne signifie pas autant de notions différentes. Les 40 questions des premières missions restent accessibles par matière.
- Le parcours propose des problèmes avec réponses à saisir et partage d’objets, des phrases à reconstruire avec des mots mobiles, des petits récits, de l’écriture guidée et des phrases à inventer. Une activité d’écriture revient chaque jour ; une proposition de création libre remplace l’écriture guidée environ un jour sur trois. Le bouton d’écoute aide pour les consignes. Aucun chronomètre ne limite les réponses.
- Les sciences sont enseignées par une explication suivie d’une illustration interactive : lumière et ombre, liège et caillou dans l’eau, aimant et matériaux, glace et eau liquide, besoins d’une plante et effets du vent. La question vient après la découverte. Les illustrations précisent quand du temps est supposé avoir passé.
- La séance du jour est créée dans PostgreSQL et reste identique sur tous les appareils. Une nouvelle sélection est proposée chaque jour, selon la date à Paris, avec des nouveautés et des révisions. Les erreurs peuvent revenir dès le lendemain et les réussites après un délai ; les révisions font volontairement réapparaître certaines questions.
- La difficulté s’ajuste aux 12 dernières réponses de chaque notion. Les questions restent des exercices de CP ; la réussite ne constitue pas une évaluation scolaire de maîtrise durable.
- Une séance terminée est enregistrée. Une séance quittée avant sa fin peut être recommencée avec les mêmes questions ; les réponses partielles ne sont pas enregistrées.
- Après la séance principale, une aventure bonus facultative est disponible, avec jusqu’à 9 bonus par jour. Rejouer une séance ne multiplie pas ses étoiles : le meilleur résultat est conservé.
- Les fleurs de la semaine indiquent les jours où une séance quotidienne a été terminée. Aucun jour manqué n’enlève de récompenses.
- Le carnet d’écriture de l’espace parent conserve les mots et phrases saisis. Les phrases inventées restent à relire ensemble : l’application ne prétend pas en évaluer la grammaire et les exclut des réponses corrigées.
- Une séance déjà préparée garde ses questions après mise à jour. Une aventure bonus ou la séance d’un jour suivant utilise les nouveaux formats.
- L’espace parent affiche les séances et les résultats récents par notion. Les progrès restent partagés entre appareils et conservés dans PostgreSQL.

La sélection est locale à l’application : pas d’abonnement, d’API d’IA ni de génération de questions non vérifiées au moment du jeu. La banque est finie et les révisions sont intentionnelles. Son contenu peut être enrichi lors de futures mises à jour.

## Parcours quotidiens et progression

L’accueil propose trois parcours de six étapes : « Je compte », « Je joue avec les lettres » et « J’observe ». Chaque étape terminée est enregistrée séparément dans PostgreSQL. Un parcours interrompu reprend à la première étape non terminée du jour ; l’essai en cours, avant validation, n’est pas conservé. Les propositions du jour sont identiques sur les différents appareils et changent à la date suivante, à l’heure de Paris.

Le parent choisit le palier dans « Espace parent » ; aucun passage automatique à un niveau supérieur n’est imposé. L’ancienne progression reste conservée, et les anciennes séances restent accessibles par « Parcours précédents (parent) ».
