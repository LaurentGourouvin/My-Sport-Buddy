# Mise en production : reprise.gourouvin.dev (VPS OVH, domaine chez Squarespace)

Le VPS suit le dépôt **infra-ovh** : un **Traefik** commun (ports 80/443, certificats Let's Encrypt, réseau Docker `vps-proxy`) et un **PostgreSQL 17 partagé** (conteneur `postgres`, réseau `vps-backend`). Reprise s'y branche comme les autres applis (même modèle que `exoplanets-api`) avec `compose-prod.yml` : deux conteneurs, `reprise-api` et `reprise-web`, sans Caddy ni base dédiée.

## 0. Prérequis
- Connexion SSH au VPS, et `infra-ovh` lancé (`docker ps` montre `traefik` et `postgres`).
- L'IP publique du VPS : `curl -4 ifconfig.me`.

## 1. DNS chez Squarespace
Squarespace → *Domaines* → `gourouvin.dev` → *DNS* → *Paramètres DNS* → *Enregistrements personnalisés* → *Ajouter un enregistrement* :

| Type | Hôte | Données |
|---|---|---|
| A | `reprise` | IP IPv4 du VPS (la même que pour tes autres sous-domaines) |

Si tes autres sous-domaines ont aussi un enregistrement **AAAA**, ajoute le même pour `reprise`. Vérifier : `dig +short reprise.gourouvin.dev`.

## 2. Identifiants Google (une fois)
1. https://console.cloud.google.com/ → nouveau projet « Reprise ».
2. *API et services → Écran de consentement OAuth* : type **Externe**. En statut **Test**, ajoute chaque Gmail autorisé comme utilisateur test.
3. *Identifiants → Créer → ID client OAuth* → **Application Web** :
   - Origine JavaScript autorisée : `https://reprise.gourouvin.dev`
   - URI de redirection autorisée : `https://reprise.gourouvin.dev/api/auth/google/callback`
4. Garde l'ID client et le secret.

## 3. Base de données dans le PostgreSQL partagé
```bash
openssl rand -hex 24   # mot de passe de reprise_user
docker exec -it postgres psql -U postgres_admin -d postgres \
  -c "CREATE USER reprise_user WITH PASSWORD 'LE_MOT_DE_PASSE';" \
  -c "CREATE DATABASE reprise_db OWNER reprise_user;"
```
(`postgres_admin` = `POSTGRES_ADMIN_USER` du `.env` d'infra-ovh.) Les tables, les 3 299 aliments Ciqual et les 385 messages sont créés au premier démarrage de l'API.

## 4. Code et `.env`
```bash
git clone https://github.com/LaurentGourouvin/My-Sport-Buddy.git ~/reprise && cd ~/reprise
cp .env.example .env
openssl rand -hex 32   # → JWT_SECRET
nano .env
```
| Variable | Valeur |
|---|---|
| `DOMAIN` | `reprise.gourouvin.dev` |
| `APP_URL` | `https://reprise.gourouvin.dev` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | étape 2 |
| `ALLOWED_EMAILS` | ton Gmail (et ceux des proches, séparés par des virgules) |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `reprise_user` / mot de passe de l'étape 3 / `reprise_db` |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | rappels d'entraînement : `docker run --rm node:22-alpine npx -y web-push@4 generate-vapid-keys` (une fois, ne plus les changer) |
| `VAPID_SUBJECT` | `mailto:` suivi de ton adresse (contact pour Apple et Google) |

Pas de `DEV_LOGIN_EMAIL` en production (de toute façon ignoré : l'image de l'API tourne en `NODE_ENV=production`). `.env` ne se committe jamais.

## 5. Lancer
```bash
docker compose -f compose-prod.yml up -d --build
docker compose -f compose-prod.yml logs -f reprise-api   # attendre « Nest application successfully started »
curl -fsS https://reprise.gourouvin.dev/api/health       # {"status":"ok"}
```
Traefik voit les labels, route `/api/*` vers `reprise-api` et le reste vers `reprise-web`, et obtient le certificat HTTPS (le DNS doit déjà pointer vers le VPS).

## 6. Première connexion
Ouvre https://reprise.gourouvin.dev → « Se connecter avec Google » avec un compte de `ALLOWED_EMAILS` : l'assistant de profil puis la visite guidée se lancent.

## 7. Mettre à jour
```bash
cd ~/reprise && git pull && docker compose -f compose-prod.yml up -d --build
```
Le schéma suit le code automatiquement (`DB_SYNC=true` par défaut) : sauvegarde avant chaque mise à jour.

## 8. Sauvegarder
```bash
mkdir -p ~/backups
docker exec postgres pg_dump -U reprise_user reprise_db | gzip > ~/backups/reprise-$(date +%F).sql.gz
```
En cron quotidien (`crontab -e`) :
```
0 3 * * * docker exec postgres pg_dump -U reprise_user reprise_db | gzip > ~/backups/reprise-$(date +\%F).sql.gz
```
Idéalement copié hors du VPS. Restaurer : `gunzip -c fichier.sql.gz | docker exec -i postgres psql -U reprise_user reprise_db`.

Photos de progression : fichiers dans le volume Docker `reprise-photos` (monté sur `/data/photos` dans `reprise-api`), à sauvegarder avec la base :
```bash
docker run --rm -v reprise-photos:/data:ro -v ~/backups:/backup alpine tar czf /backup/reprise-photos-$(date +%F).tar.gz -C /data .
```
Restaurer : `docker run --rm -v reprise-photos:/data -v ~/backups:/backup alpine sh -c "tar xzf /backup/FICHIER.tar.gz -C /data && chown -R 1000:1000 /data"`.

## Ajouter quelqu'un
Son e-mail dans `ALLOWED_EMAILS` (et en utilisateur test Google tant que l'écran de consentement est en mode Test), puis `docker compose -f compose-prod.yml up -d reprise-api`.

## En cas de souci
- **« Se connecter avec Google » recharge la page** : `/api` n'arrive pas à l'API. Diagnostic :
  ```bash
  curl -si https://reprise.gourouvin.dev/api/health | head -5          # attendu : 200 + {"status":"ok"}
  curl -si https://reprise.gourouvin.dev/api/auth/google | head -5     # attendu : 302 vers accounts.google.com
  docker ps --filter name=reprise --format '{{.Names}}\t{{.Status}}'   # reprise-api doit être « healthy »
  docker logs --tail 80 reprise-api
  ```
  Une réponse 502 « API unreachable » ou du HTML au lieu de JSON = l'API est arrêtée ou « unhealthy » (Traefik l'ignore alors) : voir ses logs (souvent identifiants de base, étape 3).
- `404 page not found` (réponse de Traefik) : conteneurs pas sur le réseau `vps-proxy`, ou `DOMAIN` vide dans `.env` (les règles `Host()` en dépendent).
- Certificat absent : le DNS ne pointe pas encore vers le VPS ; voir `docker logs traefik`.
- L'API redémarre en boucle : `docker logs reprise-api` (souvent mot de passe ou nom de base faux, étape 3).
- `redirect_uri_mismatch` chez Google : l'URI doit être exactement `APP_URL` + `/api/auth/google/callback`.
- « Compte non autorisé » : l'e-mail n'est pas dans `ALLOWED_EMAILS`.

## Annexe : serveur sans Traefik
Sur une machine vierge, `docker-compose.yml` lance tout seul une base PostgreSQL et Caddy (HTTPS automatique sur 80/443) : remplir `.env` (`DOMAIN`, `POSTGRES_*` libres) puis `docker compose up -d --build`.
