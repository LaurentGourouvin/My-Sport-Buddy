---
name: ajouter-exercice
description: Ajouter ou modifier un exercice de musculation/cardio (machine Keepcool, muscles, consignes, vidéo réelle) dans le catalogue.
---
# Ajouter un exercice

1. Ouvrir `apps/api/src/infrastructure/data/exercises.data.ts`.
2. Ajouter un objet respectant le type `Exercise` (`apps/api/src/domain/exercise.ts`) :
   - `id` : kebab-case anglais unique (ex. `seated-cable-row`).
   - `name` : nom français usuel en salle.
   - `discipline` : `musculation`, `crossfit`, `course`, `vélo` ou `cardio` (filtres du catalogue et de l'éditeur).
   - `equipment` : machine ou matériel (salle Keepcool, box CrossFit, extérieur…).
   - Exercices de salle classiques : `exercises.data.ts`. CrossFit, course, vélo : `exercises-extra.data.ts` (helper `mk`). Élastiques (`category: 'élastique'`) et poids du corps sans matériel : `exercises-home.data.ts`.
   - Matériel (`gear`) déduit : `élastique` → `band` ; un exercice faisable sans rien (tapis, chaise, marche au plus) doit être dans `NO_GEAR` (`exercises.data.ts`) → `none` ; sinon `equipment`.
   - Alternatives (`alternatives`) calculées automatiquement par `domain/alternatives.ts` (muscles principaux en commun, le premier listé = muscle cible, cardio ↔ cardio, 4 max par type de matériel) : bien ordonner `primaryMuscles`.
   - `primaryMuscles` / `secondaryMuscles` : valeurs de l'enum `Muscle`.
   - `instructions` : 4 à 6 étapes courtes, à l'impératif.
   - `commonMistakes` : 2 à 4 erreurs.
   - `video` : `{ channel, title, searchUrl, youtubeId? }`. Chaînes : CrossFit, The Running Channel, GCN pour ces disciplines.
3. **Vidéo** : uniquement une vraie vidéo filmée d'une chaîne reconnue (Jeff Nippard, Renaissance Periodization, Scott Herman Fitness, Athlean-X, ou chaînes FR sérieuses). Ne JAMAIS inventer un `youtubeId`. Si non vérifié, laisser vide et fournir `searchUrl` = `https://www.youtube.com/results?search_query=<chaîne>+<exercice>` (encodé).
4. Si l'exercice entre dans un programme, l'ajouter dans `programs.data.ts` (plan 12 mois) ou `program-templates.data.ts` (catalogue par objectif).
5. Traduire en anglais et en italien dans `infrastructure/data/i18n/{en,it}/exercises.json` (`content.spec.ts` échoue sinon).
6. Lancer `npm test -w apps/api` (unicité des ids, références des programmes, alternatives valides).
