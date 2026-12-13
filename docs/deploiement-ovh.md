# Déploiement sur le serveur OVH

## 1. Créer les identifiants Google (une fois)
1. https://console.cloud.google.com/ → nouveau projet « Reprise ».
2. *API et services → Écran de consentement OAuth* : type **Externe**, statut **Test**, ajoute ton adresse Gmail comme utilisateur test (suffisant pour un usage perso).
3. *Identifiants → Créer → ID client OAuth* → **Application Web**.
   - Origine autorisée : `https://ton-domaine.fr`
   - URI de redirection : `https://ton-domaine.fr/api/auth/google/callback`
   - (local) `http://localhost:5173` et `http://localhost:5173/api/auth/google/callback`
4. Copie l'ID et le secret dans `.env`.

## 2. Préparer le serveur
```bash
# Debian/Ubuntu
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # puis se reconnecter
```
- Ouvre les ports 80 et 443 (pare-feu OVH + ufw si actif).
- Crée un enregistrement DNS `A` `sport.ton-domaine.fr` → IP du serveur.

## 3. Déployer
```bash
git clone <ton-depot> reprise && cd reprise
cp .env.example .env && nano .env      # DOMAIN, APP_URL, GOOGLE_*, ALLOWED_EMAILS, JWT_SECRET, POSTGRES_*
docker compose up -d --build
curl -fsS https://sport.ton-domaine.fr/api/health
```
Caddy obtient et renouvelle le certificat HTTPS tout seul.

## 4. Mettre à jour
```bash
git pull && docker compose up -d --build
```

## 5. Sauvegarder
```bash
docker compose exec db pg_dump -U sport sport > backup-$(date +%F).sql
```
Idéalement en cron quotidien, copié hors du serveur.

## Inscriptions fermées
Seuls les e-mails listés dans `ALLOWED_EMAILS` peuvent se connecter. Pour ajouter quelqu'un : modifier `.env` puis `docker compose up -d api`.
