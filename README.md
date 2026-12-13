# Reprise — application de reprise du sport

Coach de salle personnel : programme sur 12 mois (hypertrophie puis endurance), exercices sur machines Keepcool avec muscles, consignes et vidéos réelles, plan nutrition et suivi du poids.

- Contexte métier : [CONTEXT.md](CONTEXT.md)
- Règles pour les agents IA : [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) · [SKILLS.md](SKILLS.md)
- Déploiement : [docs/deploiement-ovh.md](docs/deploiement-ovh.md)

## Démarrer en local (sans compte Google ni domaine)
Pré-requis : Node 22+, Docker Desktop.
```bash
npm install
docker compose -f docker-compose.dev.yml up -d     # PostgreSQL local
cp apps/api/.env.example apps/api/.env             # valeurs locales prêtes à l'emploi
npm run dev                                         # API :3000 + front :5173
```
Ouvre http://localhost:5173 et clique sur **Connexion de développement**.
Ce bouton n'existe que si `DEV_LOGIN_EMAIL` est défini, et jamais quand `NODE_ENV=production` (c'est le cas dans l'image Docker).
Au premier démarrage, ce compte reçoit des données de démo (11 semaines de séances et de pesées). Pour les régénérer : Réglages → « Générer les données de démo ».

Pour tester le vrai bouton Google plus tard : crée un ID client OAuth (voir `docs/deploiement-ovh.md`) avec
`http://localhost:5173` en origine et `http://localhost:5173/api/auth/google/callback` en redirection,
puis remplis `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` et `ALLOWED_EMAILS` dans `apps/api/.env`.

## Structure
```
apps/api   NestJS : presentation / application / domain / infrastructure
apps/web   Vue 3 + Vite + Pinia, mobile-first, 4 thèmes
deploy/    Caddyfile (HTTPS automatique)
```

## Tests
`npm test` : règles du domaine (nutrition, progression, liste blanche) et intégrité du catalogue.
