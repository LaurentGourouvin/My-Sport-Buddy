---
name: ajouter-exercice
description: Ajouter ou modifier un exercice de musculation/cardio (machine Keepcool, muscles, consignes, vidéo réelle) dans le catalogue.
---
# Ajouter un exercice

1. Ouvrir `apps/api/src/infrastructure/data/exercises.data.ts`.
2. Ajouter un objet respectant le type `Exercise` (`apps/api/src/domain/exercise.ts`) :
   - `id` : kebab-case anglais unique (ex. `seated-cable-row`).
   - `name` : nom français usuel en salle.
   - `equipment` : machine ou matériel tel qu'on le trouve chez Keepcool (machine guidée, poulie, haltères, banc, Smith machine, cardio).
   - `primaryMuscles` / `secondaryMuscles` : valeurs de l'enum `Muscle`.
   - `instructions` : 4 à 6 étapes courtes, à l'impératif.
   - `commonMistakes` : 2 à 4 erreurs.
   - `video` : `{ channel, title, searchUrl, youtubeId? }`.
3. **Vidéo** : uniquement une vraie vidéo filmée d'une chaîne reconnue (Jeff Nippard, Renaissance Periodization, Scott Herman Fitness, Athlean-X, ou chaînes FR sérieuses). Ne JAMAIS inventer un `youtubeId`. Si non vérifié, laisser vide et fournir `searchUrl` = `https://www.youtube.com/results?search_query=<chaîne>+<exercice>` (encodé).
4. Si l'exercice entre dans un programme, l'ajouter dans `programs.data.ts`.
5. Lancer `npm test -w apps/api` (un test vérifie l'unicité des ids et les références des programmes).
