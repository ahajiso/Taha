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

- La carte « Jouer ma séance du jour » démarre 8 questions : 3 de français, 3 de maths, 1 de découverte du monde et 1 d’anglais ou d’arts.
- La banque v1 contient 891 questions et variantes préparées dans le code. Le calcul comporte des variantes numériques ; ce nombre ne signifie pas 891 notions différentes. Les 40 questions des premières missions restent accessibles par matière.
- Le parcours propose des objets à toucher pour compter, des images à reconnaître, des morceaux de mots à assembler et des suites visuelles. Le bouton d’écoute aide pour les consignes. Aucun chronomètre ne limite les réponses.
- La séance du jour est créée dans PostgreSQL et reste identique sur tous les appareils. Une nouvelle sélection est proposée chaque jour, selon la date à Paris, avec des nouveautés et des révisions. Les erreurs peuvent revenir dès le lendemain et les réussites après un délai ; les révisions font volontairement réapparaître certaines questions.
- La difficulté s’ajuste aux 12 dernières réponses de chaque notion. Les questions restent des exercices de CP ; la réussite ne constitue pas une évaluation scolaire de maîtrise durable.
- Une séance terminée est enregistrée. Une séance quittée avant sa fin peut être recommencée avec les mêmes questions ; les réponses partielles ne sont pas enregistrées.
- Après la séance principale, une aventure bonus facultative est disponible, avec jusqu’à 9 bonus par jour. Rejouer une séance ne multiplie pas ses étoiles : le meilleur résultat est conservé.
- Les fleurs de la semaine indiquent les jours où une séance quotidienne a été terminée. Aucun jour manqué n’enlève de récompenses.
- L’espace parent affiche les séances et les résultats récents par notion. Les progrès restent partagés entre appareils et conservés dans PostgreSQL.

La sélection est locale à l’application : pas d’abonnement, d’API d’IA ni de génération de questions non vérifiées au moment du jeu. La banque est finie et les révisions sont intentionnelles. Son contenu peut être enrichi lors de futures mises à jour.
