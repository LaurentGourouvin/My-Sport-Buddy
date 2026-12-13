# Mise en production (serveur OVH, domaine chez Squarespace)

Exemple utilisé ici : `reprise.gourouvin.dev`. Remplace-le par le sous-domaine choisi.

## 0. Ce qu'il te faut
- L'IP publique du serveur OVH (`curl -4 ifconfig.me` sur le serveur).
- Docker et docker compose ≥ 2.24 sur le serveur (`docker compose version`).
- Savoir si un **reverse proxy tourne déjà** sur les ports 80/443 (pour tes autres applis) :
  ```bash
  sudo ss -ltnp | grep -E ':(80|443)\b'
  docker ps --format '{{.Names}}\t{{.Ports}}' | grep -E '0.0.0.0:(80|443)'
  ```
  - Rien n'écoute → **cas A** (le Caddy de Reprise prend 80/443 et gère le HTTPS).
  - nginx / Traefik / Caddy écoute déjà → **cas B** (Reprise se branche derrière ton proxy).

## 1. DNS chez Squarespace
Squarespace → *Domaines* → `gourouvin.dev` → *DNS* → *Paramètres DNS* → *Enregistrements personnalisés* → *Ajouter un enregistrement* :

| Type | Hôte | Données |
|---|---|---|
| A | `reprise` | IP IPv4 du serveur OVH |
| AAAA (si le serveur a une IPv6 utilisée par tes autres sous-domaines) | `reprise` | IP IPv6 |

Vérifier (la propagation prend en général quelques minutes) :
```bash
dig +short reprise.gourouvin.dev
```

## 2. Identifiants Google (une fois)
1. https://console.cloud.google.com/ → nouveau projet « Reprise ».
2. *API et services → Écran de consentement OAuth* : type **Externe**. En statut **Test**, ajoute chaque adresse Gmail autorisée comme utilisateur test (suffisant pour un usage perso et quelques proches).
3. *Identifiants → Créer → ID client OAuth* → **Application Web** :
   - Origine JavaScript autorisée : `https://reprise.gourouvin.dev`
   - URI de redirection autorisée : `https://reprise.gourouvin.dev/api/auth/google/callback`
   - (dev local, facultatif) `http://localhost:5173` et `http://localhost:5173/api/auth/google/callback`
4. Garde l'ID client et le secret pour le `.env`.

## 3. Récupérer le code et remplir `.env`
```bash
git clone https://github.com/LaurentGourouvin/My-Sport-Buddy.git reprise && cd reprise
cp .env.example .env
openssl rand -hex 32   # → JWT_SECRET
openssl rand -hex 24   # → POSTGRES_PASSWORD
nano .env
```
| Variable | Valeur |
|---|---|
| `DOMAIN` | `reprise.gourouvin.dev` (cas A uniquement) |
| `APP_URL` | `https://reprise.gourouvin.dev` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | étape 2 |
| `ALLOWED_EMAILS` | ton Gmail (et ceux des proches, séparés par des virgules) |
| `JWT_SECRET` | `openssl rand -hex 32` |
| `POSTGRES_PASSWORD` | un vrai mot de passe |

Ne mets **pas** `DEV_LOGIN_EMAIL` en production (la connexion de développement est de toute façon coupée quand `NODE_ENV=production`, ce que fait l'image de l'API). `.env` ne se committe jamais.

## 4A. Lancer : aucun proxy sur le serveur
Ouvre 80 et 443 (pare-feu OVH si activé, et `sudo ufw allow 80,443/tcp` si ufw est actif), puis :
```bash
docker compose up -d --build
curl -fsS https://reprise.gourouvin.dev/api/health   # {"status":"ok"}
```
Caddy obtient et renouvelle le certificat HTTPS tout seul (le DNS doit déjà pointer vers le serveur).

## 4B. Lancer : un reverse proxy existe déjà
Reprise écoute alors en HTTP sur `127.0.0.1:8088` (changeable avec `PROXY_PORT` dans `.env`) :
```bash
docker compose -f docker-compose.yml -f docker-compose.proxy.yml up -d --build
curl -fsS http://127.0.0.1:8088/api/health
```
Puis ajoute le sous-domaine dans ton proxy, par exemple :

**nginx** (`/etc/nginx/sites-available/reprise`, puis lien dans `sites-enabled`, `sudo certbot --nginx -d reprise.gourouvin.dev`, `sudo nginx -t && sudo systemctl reload nginx`) :
```nginx
server {
  server_name reprise.gourouvin.dev;
  location / {
    proxy_pass http://127.0.0.1:8088;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
**Caddy** existant :
```
reprise.gourouvin.dev {
	reverse_proxy 127.0.0.1:8088
}
```
Si ton proxy tourne lui-même dans Docker, remplace `127.0.0.1` par l'IP du réseau Docker de l'hôte (souvent `172.17.0.1`) et publie le port sur cette IP (`PROXY_PORT` + adapter `docker-compose.proxy.yml`), ou branche les deux sur un même réseau Docker.

## 5. Première connexion
Ouvre `https://reprise.gourouvin.dev`, « Se connecter avec Google » avec un compte de `ALLOWED_EMAILS` : l'assistant de profil puis la visite guidée se lancent. Une base neuve est créée au premier démarrage (tables, 3 299 aliments Ciqual, 385 messages).

## 6. Mettre à jour
```bash
git pull && docker compose up -d --build          # cas A
git pull && docker compose -f docker-compose.yml -f docker-compose.proxy.yml up -d --build   # cas B
```
Le schéma de base suit le code automatiquement (`DB_SYNC=true` par défaut) : fais une sauvegarde avant chaque mise à jour.

## 7. Sauvegarder
```bash
docker compose exec -T db pg_dump -U sport sport | gzip > ~/backups/reprise-$(date +%F).sql.gz
```
En cron quotidien (`crontab -e`) :
```
0 3 * * * cd ~/reprise && docker compose exec -T db pg_dump -U sport sport | gzip > ~/backups/reprise-$(date +\%F).sql.gz
```
Idéalement copié hors du serveur (OVH Object Storage, autre machine…). Restaurer : `gunzip -c fichier.sql.gz | docker compose exec -T db psql -U sport sport`.

## Ajouter quelqu'un
Ajouter son e-mail dans `ALLOWED_EMAILS` (et comme utilisateur test Google tant que l'écran de consentement est en mode Test), puis `docker compose up -d api`.

## En cas de souci
- `docker compose logs -f api` / `caddy` : erreurs de démarrage, certificat.
- `redirect_uri_mismatch` chez Google : l'URI de l'étape 2 doit être exactement `APP_URL` + `/api/auth/google/callback`.
- Page « compte non autorisé » : l'e-mail n'est pas dans `ALLOWED_EMAILS`.
- Pas de certificat (cas A) : le DNS ne pointe pas encore vers le serveur, ou le port 80 est fermé.
