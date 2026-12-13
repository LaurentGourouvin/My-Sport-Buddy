---
name: deployer-ovh
description: Construire les images Docker et déployer l'application sur le serveur OVH de Laurent avec docker compose et Caddy.
---
# Déployer sur OVH

Toujours demander confirmation à Laurent avant d'agir sur le serveur de prod.

1. Pré-requis serveur (une fois) : Docker + plugin compose, ports 80/443 ouverts, DNS `A` du domaine vers l'IP du serveur.
2. Sur le serveur : `git pull` dans le dossier de l'app, vérifier `.env` (copie de `.env.example` remplie).
3. `docker compose up -d --build`
4. Vérifier : `docker compose ps`, `curl -fsS https://$DOMAIN/api/health`.
5. Logs : `docker compose logs -f api`.
6. Sauvegarde BDD : `docker compose exec db pg_dump -U $POSTGRES_USER $POSTGRES_DB > backup-$(date +%F).sql`.
Détails : `docs/deploiement-ovh.md`.
