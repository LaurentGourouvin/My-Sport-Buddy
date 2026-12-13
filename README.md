# Reprise — application de reprise du sport

Coach de salle personnel : programme sur 12 mois (hypertrophie puis endurance), exercices sur machines Keepcool avec muscles, consignes et vidéos réelles, plan nutrition et suivi du poids.

- Contexte métier : [CONTEXT.md](CONTEXT.md)
- Règles pour les agents IA : [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) · [SKILLS.md](SKILLS.md)
- Déploiement : [docs/deploiement-ovh.md](docs/deploiement-ovh.md)

## Démarrer en local
```bash
npm install
docker compose -f docker-compose.dev.yml up -d     # PostgreSQL
cp .env.example apps/api/.env                       # puis remplir GOOGLE_*, ALLOWED_EMAILS, JWT_SECRET
# APP_URL=http://localhost:5173 en local
npm run dev                                         # API :3000, front :5173
```
Variables lues par l'API : voir `.env.example`. En local, exporte-les (ou utilise l'extension EnvFile d'IntelliJ) avant `npm run dev -w apps/api`.

## Structure
```
apps/api   NestJS : presentation / application / domain / infrastructure
apps/web   Vue 3 + Vite + Pinia, mobile-first, 4 thèmes
deploy/    Caddyfile (HTTPS automatique)
```

## Tests
`npm test` : règles du domaine (nutrition, progression, liste blanche) et intégrité du catalogue.
