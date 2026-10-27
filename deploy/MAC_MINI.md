# Installer sur le Mac mini avec OVH et Nginx Proxy Manager

Adresse proposée : **https://taha.hodhod.fr**. `hodhod.fr` reste inchangé. Ce sous-domaine peut être remplacé par un autre dans OVH et Nginx Proxy Manager ; aucune modification du code n’est nécessaire.

Le trafic suit ce chemin : navigateur → HTTPS sur Nginx Proxy Manager → application sur le réseau Docker. Le conteneur de l’application vérifie l’identifiant et le mot de passe avant de servir le site, y compris ses fichiers JavaScript. L’accès parent est une vue de l’application ; cette protection concerne tout le site.

## 1. Récupérer les fichiers et choisir le réseau

Prérequis : Docker Desktop installé et démarré, Nginx Proxy Manager fonctionnel. Le Mac peut être Intel ou Apple Silicon : les images utilisées existent pour les deux architectures. L’application ne réclame ni Node.js ni npm sur le Mac ; la compilation se fait dans Docker. L’image `postgres:17` déjà présente est réutilisée pour une nouvelle base dédiée. Le conteneur PostgreSQL, l’API et le site sont séparés ; aucun port de la base n’est exposé sur Internet.

Cloner le dépôt depuis le Terminal du Mac (ou utiliser le dossier existant si le projet est déjà cloné) :

```sh
git clone https://github.com/ahajiso/Taha.git
cd Taha
docker ps --format 'table {{.Names}}\t{{.Image}}'
```

Repérer le nom du conteneur Nginx Proxy Manager, puis afficher ses réseaux, en remplaçant `NOM_DU_CONTENEUR_NPM` :

```sh
docker inspect --format '{{range $name, $config := .NetworkSettings.Networks}}{{println $name}}{{end}}' NOM_DU_CONTENEUR_NPM
```

Choisir le réseau applicatif de Nginx Proxy Manager, auquel l’application pourra être connectée. Si le proxy possède plusieurs réseaux, utiliser celui prévu pour ses applications, pas un réseau réservé à sa base de données. Les réseaux Docker `host` et `none` ne conviennent pas à cette configuration ; si le proxy les utilise, sa configuration réseau doit être adaptée avant de continuer.

Créer le fichier local de configuration uniquement s’il n’existe pas déjà :

```sh
if [ ! -e .env ]; then cp .env.example .env; fi
open -e .env
```

Dans `.env`, remplacer la valeur d’exemple `npm_default` par le nom exact du réseau choisi. Le port `8787` n’est ouvert que sur la boucle locale du Mac. S’il est déjà utilisé, changer `TAHA_PORT` pour un port libre.

## 2. Créer l’accès et démarrer

```sh
bash deploy/setup.sh
docker compose -f compose.yaml -f deploy/compose.proxy.yaml up -d --build
docker compose -f compose.yaml -f deploy/compose.proxy.yaml ps
```

Le script génère un mot de passe interne PostgreSQL dans `deploy/secrets/database-password`, puis demande un mot de passe d’au moins 12 caractères, puis sa confirmation. L’identifiant est **parent**. Conserver ces informations dans un gestionnaire de mots de passe. Ne pas envoyer le mot de passe dans un chat.

Seule une empreinte bcrypt est enregistrée dans `deploy/secrets/access-users.caddy`, un fichier local exclu de Git et de l’image Docker. Le script refuse d’écraser un accès existant. Le fichier est indispensable : le serveur refuse de démarrer s’il manque. Sauvegarder ce fichier de configuration de façon privée.

Vérifier depuis le Terminal du Mac (adapter le port si nécessaire) :

```sh
curl -I http://127.0.0.1:8787/
curl -u parent -I http://127.0.0.1:8787/
```

La première requête doit renvoyer **401 Unauthorized**. La seconde demande le mot de passe dans le Terminal et doit renvoyer **200 OK**. Ne pas ajouter le mot de passe après `parent` dans la commande : il resterait dans l’historique du shell.

Le chemin `/healthz` renvoie uniquement un état de santé sans authentification ; il sert au contrôle interne de santé et n’expose aucune donnée du carnet. Les fichiers de l’application sont protégés.

## 3. Ajouter le sous-domaine dans OVH

Dans le Manager OVH : **Web Cloud → Noms de domaine → hodhod.fr → Zone DNS → Ajouter une entrée**.

Créer une entrée :

| Champ        | Valeur                                                         |
| ------------ | -------------------------------------------------------------- |
| Type         | A                                                              |
| Sous-domaine | taha                                                           |
| Cible        | Adresse IPv4 publique de la connexion où se trouve le Mac mini |

Si tes autres services utilisent déjà un nom DNS qui suit ton IP publique, un CNAME `taha` vers ce nom est aussi possible. Ne pas mettre de CNAME vers un nom déjà redirigé vers un autre hébergement. Un même nom ne doit pas avoir simultanément un CNAME et des entrées A/AAAA. Ne modifier ni la racine du domaine ni ses entrées mail.

Ne créer une entrée AAAA que si l’IPv6 publique est réellement routée vers Nginx Proxy Manager. Une ancienne entrée AAAA incorrecte pour `taha` peut empêcher l’accès et la création du certificat. Attendre la propagation DNS.

Réutiliser les redirections des ports **80 et 443** de la box vers Nginx Proxy Manager si elles existent déjà. L’adresse locale du Mac doit rester stable. Ne pas ouvrir le port 8787, le port 8080 du conteneur ou l’interface d’administration de Nginx Proxy Manager sur Internet.

Si la connexion est sous CGNAT, ou si les ports entrants sont bloqués, une entrée DNS ne suffira pas. Il faudra alors un tunnel ou une autre terminaison publique. Si l’IP publique change, configurer un mécanisme de mise à jour DNS (par exemple DynHost OVH) pour ce nom ou utiliser un CNAME vers un nom déjà tenu à jour.

## 4. Ajouter le Proxy Host dans Nginx Proxy Manager

Dans **Hosts → Proxy Hosts → Add Proxy Host** :

| Champ                 | Valeur                                                                 |
| --------------------- | ---------------------------------------------------------------------- |
| Domain Names          | taha.hodhod.fr                                                         |
| Scheme                | http                                                                   |
| Forward Hostname / IP | taha-explorateurs                                                      |
| Forward Port          | 8080                                                                   |
| Cache Assets          | désactivé                                                              |
| Websockets Support    | désactivé, inutile pour cette version                                  |
| Access List           | Publicly Accessible : l’application demande elle-même son mot de passe |

Le nom `taha-explorateurs` est un alias sur le réseau Docker partagé. Ne pas saisir `localhost` : dans le conteneur Nginx Proxy Manager, il désignerait le proxy lui-même.

Dans l’onglet **SSL** : demander un certificat Let's Encrypt pour `taha.hodhod.fr`, renseigner ton adresse e-mail, accepter les conditions, puis activer **Force SSL** et **HTTP/2 Support**. Le port 80 doit être joignable par Let's Encrypt si tu utilises la validation HTTP habituelle. Une validation DNS avec OVH est une autre possibilité si elle est déjà configurée dans Nginx Proxy Manager.

## 5. Vérifier l’accès public

Depuis un téléphone en 4G/5G, ouvrir **https://taha.hodhod.fr** :

1. Le navigateur doit accepter le certificat sans avertissement.
2. Le site doit demander l’identifiant `parent` et le mot de passe choisi.
3. Terminer une mission, recharger la page et vérifier la conservation des étoiles.
4. Refuser ou annuler l’authentification dans une fenêtre privée : le site ne doit pas être accessible.

Le DNS, le certificat public et la disponibilité du Mac doivent être vérifiés sur place ; les tests dans l’environnement de développement ne les valident pas.

## Garder les progrès et le service disponibles

Les progrès sont enregistrés dans **PostgreSQL 17 sur le Mac**, dans le volume Docker dédié `taha-explorateurs_postgres_data`. Tous les appareils connectés au site utilisent le même carnet. Les changements sont récupérés à l’ouverture, au retour sur l’onglet et toutes les 15 secondes. Les conteneurs peuvent être arrêtés ou recréés sans perdre ce volume. Ne pas utiliser `docker compose down -v`, supprimer le volume ou réinitialiser Docker Desktop sans sauvegarde : ces actions peuvent effacer la base.

En cas de coupure, les sessions sont mises en attente sur l’appareil et renvoyées à la reconnexion. L’application indique si elles sont enregistrées ou en attente. Garder le navigateur et ses données tant qu’elles ne sont pas confirmées ; une navigation privée n’est pas une sauvegarde durable. Un export JSON permet aussi de conserver les progrès.

Sur l’appareil qui possède un ancien carnet local, utiliser « Récupérer mes progrès » pour ajouter ses sessions au carnet commun. Si l’ancienne adresse du site est différente, exporter le carnet depuis celle-ci puis importer le fichier depuis la nouvelle adresse. L’import remplace le carnet commun après confirmation ; exporter l’actuel avant de le remplacer.

### Sauvegarder la base

Depuis le dossier du projet :

```sh
bash deploy/backup.sh
```

Le fichier `.dump` est créé dans `~/Documents/Sauvegardes-Taha`. Un autre dossier peut être fourni en argument. Planifier cette commande quotidiennement avec l’outil de sauvegarde ou de planification du Mac, et conserver une copie sur un autre support. Time Machine peut sauvegarder les dumps ; il ne faut pas compter sur une copie brute du volume PostgreSQL pendant son fonctionnement. Sauvegarder aussi `.env` et les fichiers privés de `deploy/secrets/` hors du dépôt.

### Restaurer sans écraser la base actuelle

Conserver l’ancienne base et restaurer le dump dans une **nouvelle** base. Depuis le dossier du projet, après avoir choisi un fichier de sauvegarde et un nom de base encore inutilisé :

```sh
docker compose exec -T taha-db createdb -U taha taha_restored
docker compose exec -T taha-db pg_restore -U taha -d taha_restored --exit-on-error < /chemin/vers/la-sauvegarde.dump
```

Ajouter `TAHA_DATABASE_NAME=taha_restored` dans `.env`, puis recréer l’API et le site avec la commande de démarrage complète ci-dessous. Vérifier le carnet sur le site. Le script de sauvegarde utilisera ensuite la base choisie. Pour revenir à la base précédente, retirer cette variable de `.env` et recréer les services. Ne supprimer aucune des deux bases avant d’avoir vérifié les données et une sauvegarde extérieure. Une nouvelle restauration nécessite un nouveau nom de base, afin de ne pas mélanger des données existantes.

Ne pas changer le tag majeur `postgres:17` sans procédure de migration PostgreSQL et sauvegarde vérifiée. La présence d’une autre image sur le Mac ne rend pas un volume de données compatible avec une autre version majeure.

Le Mac doit rester allumé, connecté et disponible ; désactiver la mise en veille automatique de l’ordinateur selon les réglages de ta version de macOS. Activer le lancement de Docker Desktop à l’ouverture de session. `restart: unless-stopped` redémarre le conteneur quand Docker redémarre, mais ne lance pas Docker avant la connexion de l’utilisateur. Un redémarrage du Mac peut donc demander une ouverture de session, notamment avec FileVault. Ne pas compter sur cette installation comme un service disponible en permanence avant d’avoir testé ce scénario.

## Mise à jour et diagnostic

Depuis le dossier du dépôt, récupérer les mises à jour puis reconstruire les services. `.env` et `deploy/secrets/` sont exclus de Git et conservés :

```sh
git pull --ff-only
docker compose -f compose.yaml -f deploy/compose.proxy.yaml up -d --build
```

Diagnostic :

```sh
docker compose -f compose.yaml -f deploy/compose.proxy.yaml ps
docker compose -f compose.yaml -f deploy/compose.proxy.yaml logs --tail 80 taha-app
```

- **502 dans Nginx Proxy Manager** : vérifier que l’application est saine, que les deux conteneurs partagent le réseau choisi et que la cible est `taha-explorateurs:8080` en HTTP.
- **401** : le site attend l’identifiant `parent` et le mot de passe ; le certificat ne remplace pas cette protection.
- **Certificat refusé** : vérifier A/AAAA, propagation DNS et arrivée des ports 80/443 sur le proxy.
- **Application indisponible après redémarrage** : vérifier que Docker Desktop et Nginx Proxy Manager sont démarrés et que le Mac est réveillé.

Pour changer le mot de passe : déplacer l’ancien fichier d’accès vers une sauvegarde privée hors du dossier du projet, relancer `bash deploy/create-access.sh`, puis recréer l’application avec la commande précédente et `--force-recreate`. Conserver l’ancienne configuration jusqu’à vérification du nouvel accès.

## Validation technique de la configuration

Après construction de l’image, les développeurs peuvent exécuter `npm run test:deployment` (Node.js et les dépendances npm requis). Ce contrôle crée une pile Docker temporaire, vérifie la création du mot de passe, le refus des accès anonymes et erronés, la protection des fichiers statiques, le réseau du proxy, les transactions PostgreSQL, deux navigateurs distincts, la persistance après recréation des conteneurs et la restauration d’un dump. Il supprime ensuite uniquement ses propres conteneurs, son réseau et ses identifiants et volumes temporaires. Il ne modifie ni le DNS ni Nginx Proxy Manager. Les tests sont effectués sur Linux dans l’environnement de développement ; le déploiement macOS et le domaine public restent à valider sur ton installation.
