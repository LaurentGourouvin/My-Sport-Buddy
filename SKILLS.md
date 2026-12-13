# SKILLS.md — Recettes pour les agents

Chaque skill est une procédure pas à pas. Claude Code les charge automatiquement depuis `.claude/skills/<nom>/SKILL.md`.
Les modèles locaux (Ollama, LM Studio, Continue, Junie…) n'ont pas ce mécanisme : **copiez le contenu du fichier dans le prompt** ou référencez-le (`@.claude/skills/ajouter-exercice/SKILL.md`).

| Skill | Quand l'utiliser | Fichier |
|---|---|---|
| ajouter-exercice | Ajouter/modifier un exercice (machine, muscles, consignes, vidéo) | `.claude/skills/ajouter-exercice/SKILL.md` |
| ajouter-feature-api | Nouvelle fonctionnalité back NestJS en respectant les couches | `.claude/skills/ajouter-feature-api/SKILL.md` |
| ajouter-page-vue | Nouvelle page front responsive avec le thème | `.claude/skills/ajouter-page-vue/SKILL.md` |
| deployer-ovh | Construire et déployer les images Docker sur le serveur OVH | `.claude/skills/deployer-ovh/SKILL.md` |
