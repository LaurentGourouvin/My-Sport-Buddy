# AGENTS.md — Règles pour les agents IA (Claude Code, modèles locaux, Junie, Continue…)

Ce fichier est la **source de vérité** pour tout agent qui travaille sur ce dépôt. `CLAUDE.md` l'importe.
Lire aussi `CONTEXT.md` (métier) et `SKILLS.md` (recettes pas à pas).

## Langue
- Code, noms de variables, commits : **anglais**.
- Textes affichés à l'utilisateur, docs, contenu des exercices : **français** à la source.
- L'interface existe en **français, anglais, italien** (vue-i18n). Aucun texte en dur dans les composants :
  - clés dans `apps/web/src/locales/{fr,en,it}.json` (mêmes clés dans les 3 fichiers, regroupées par écran : `dashboard.*`, `calendar.*`…, partagées dans `common.*`) ;
  - `const { t } = useI18n()` dans les composants, `i18n.global.t` dans les services ;
  - pluriels : `"{n} séance | {n} séances"` + `t('clé', n)` (en français, 0 est au singulier) ;
  - dates/nombres : `formatDate`, `formatNumber` de `src/i18n` (jamais `toLocaleDateString('fr-FR')`), jours : `weekdayName`, `relativeDay` (`services/schedule.ts`) ;
  - valeurs venant des données (« prise de muscle », « vélo », muscles…) : on garde la valeur comme id et on affiche `enumLabel(kind, valeur)` (`services/labels.ts`, clés `enum.*`).
  - le français est dans le bundle, l'anglais et l'italien sont chargés à la demande ; l'API reçoit `Accept-Language`.
- Contenus servis par l'API (exercices, phases, modèles, conseils nutrition, idées de recettes) : source française dans `infrastructure/data/*.data.ts`, traductions dans `infrastructure/data/i18n/{en,it}/*.json`, indexées par id et de même forme que la source (`applyOverlay`, `content.ts`). Un contenu ajouté en français doit l'être aussi en anglais et en italien : `content.spec.ts` échoue sinon. La langue vient de `@Lang()` (en-tête Accept-Language).
- Aliments : noms anglais de Ciqual (`import-ciqual.mjs --en=<CSV anglais>`) ; l'italien affiche l'anglais, faute de table Ciqual italienne.
- Messages d'encouragement (`encouragements.json` + `i18n/{en,it}/encouragements.json`, même ordre) : variables `{m|f}` (accord), `{objectif}` (poids visé), `{prenom}` ; ajouter les nouveaux messages **à la fin** (les ids suivent l'ordre du fichier).

## Stack
| Couche | Techno |
|---|---|
| Front | Vue 3 (Composition API, `<script setup lang="ts">`), Vite, Vue Router, Pinia |
| UI | Icônes **@lucide/vue** (ISC), schémas musculaires **body-highlighter** (MIT), polices Oswald (titres) + Inter (texte) via @fontsource (OFL) |
| Back | NestJS, TypeORM, PostgreSQL |
| Auth | Google OAuth 2.0 (passport-google-oauth20) + JWT en cookie httpOnly, liste blanche d'e-mails |
| Infra | Docker, docker compose, Caddy (HTTPS), serveur OVH |
| Monorepo | npm workspaces : `apps/api`, `apps/web` |

## Arborescence
```
apps/
  api/src/
    presentation/    # Controllers HTTP, DTOs, guards. AUCUNE logique métier.
    application/     # Services / cas d'usage. Orchestration.
    domain/          # Types, règles pures (calculs nutrition, progression). Zéro dépendance Nest/TypeORM.
    infrastructure/  # TypeORM (entities, repositories), stratégie Google, config, données statiques.
  web/src/
    views/           # Pages (une par route)
    components/      # Composants réutilisables, sans appel HTTP direct
    stores/          # Pinia : état + appels via services/
    services/        # Client HTTP (api.ts) et appels par domaine
    styles/          # Thèmes (variables CSS) et base
deploy/              # Caddyfile, scripts de déploiement
docs/                # Documentation complémentaire
```

## Architecture en couches (règle de dépendance)
`presentation → application → domain ← infrastructure`
- Le **domaine** ne dépend de rien (pas d'import `@nestjs/*`, `typeorm`).
- Les **controllers** appellent uniquement des services de la couche `application`.
- Les services dépendent d'**interfaces** de repository définies dans `domain`, implémentées dans `infrastructure`.
- Un module Nest par fonctionnalité (`exercises`, `programs`, `nutrition`, `progress`, `auth`) qui câble les couches.

## Commandes
```bash
npm install                 # à la racine
npm run dev                 # api (3000) + web (5173) en parallèle
npm run build               # build des deux apps
npm run lint                # lint
npm test                    # tests unitaires (api : domaine en priorité)
docker compose up -d --build
```

## Conventions
- TypeScript strict partout. Pas de `any` sauf justification en commentaire.
- DTOs validés avec `class-validator`. Toujours `whitelist: true`.
- Front : mobile-first ; tester à 360 px de large. Pas de couleur en dur : utiliser les variables CSS (`var(--accent)`…).
- Designs : `data-design` (`legacy` | `modern`) et `data-theme` (couleurs) sur `<html>`, choisis dans Réglages (`stores/theme.ts`, localStorage). Legacy = `styles/main.css` ; Moderne = couche `styles/modern.css` (jetons + quelques règles, `:where()` pour les classes communes ; accent en aplat via `--gradient` ; design clair, donc texte en accent via `var(--accent-text)`, jamais `color: var(--accent)` ; schémas musculaires via `--muscle-body|primary|secondary|stroke`), pas de composant dupliqué. Transitions de pages dans `App.vue` (sens : `pageTransition`, `services/navigation.ts`), coupées si `prefers-reduced-motion`. Un nouveau composant doit rester correct dans les deux designs (utiliser les variables, `--radius`, `--font-display`).
- Icônes : uniquement `@lucide/vue` (pas d'emoji, pas d'autre librairie). Muscles : composant `MuscleMap.vue` ; la correspondance muscle → zone du schéma est dans `services/muscles.ts`.
- Classes utilitaires globales dans `styles/main.css` (`card`, `btn`, `chip`, `eyebrow`, `notice`, `stack`, `grid-2`…) : les réutiliser avant d'écrire du CSS.
- Navigation : toute page secondaire a un bouton Retour (`<PageHeader back="/chemin-de-repli" />` ou `<BackButton />`).
- Séance en cours : `stores/session.ts` (localStorage). Planning : `services/schedule.ts` (`buildPlan`, priorités dayPlan > weekPlan > programme principal ; une rotation par programme suivi), programmes suivis : `composables/useFollowedPrograms.ts` ; règles côté API dans `domain/schedule.ts` (testées : `sanitizeWeekPlan`, `alignSchedule`…), migration des anciens profils dans `infrastructure/persistence/profile.mapper.ts`. Rappels de fin : `services/milestone.ts` + `components/ProgramMilestoneCard.vue`. Données de démo : `domain/demo-data.ts` (pur, testé) + `application/demo-data.service.ts`. Durées dans les reps : `services/duration.ts`.
- Élastiques : `loadFor` (`domain/progression.ts`) renvoie `band: true` (pas de palier, pas « poids du corps ») ; la résistance se saisit dans `weightKg`, libellés `progression.*Band` côté web (`ProgressionHint.vue`, suffixe `Bodyweight`/`Band`). Charges et reps notées avant le lancement : `profile.plannedLoads` / `plannedReps` (séance → exercice → valeur par série, `domain/planned-loads.ts`), effacées par `logWorkout` ; à la fin d'une séance, seules les séries validées (`done`) sont envoyées. Correction des séries après coup : `components/SetsEditor.vue` dans `WorkoutRecapView` (`editable`).
- Phases du plan 12 mois : calculées depuis `planStartOf(profile, planId)` (web, `services/milestone.ts`) / `planStartDate` (API, `domain/plan-phase.ts`, testé) = `profile.planStartDates[planId]` ou `programStartDate`. Changer de phase : `PUT /api/profile/phase` (`startPhase`, `startDateForPhase` recule le départ pour que la phase commence aujourd'hui).
- Alternatives : règle pure `domain/alternatives.ts` (testée), appliquée au catalogue (`exercise.gear`, `exercise.alternatives`). Remplacement en séance : `swaps` (position → id) dans `stores/session.ts`, envoyés à `GET /api/workouts/targets?swaps=0:id,…` (`applySwaps`, `domain/program.ts`) ; le log garde l'id réellement fait. UI : `ExerciseSwapSheet.vue` (alternatives + recherche dans tout le catalogue), `AlternativeList.vue`, `ExerciseOption.vue`, `GearFilter.vue`.
- Supersets : `supersetNext` sur un exercice de séance = enchaîné avec le suivant (3 au plus). Découpage en blocs : `domain/superset.ts` côté API (testé, `normalizeSupersets` à l'enregistrement d'un programme perso) et `services/superset.ts` côté web (repères, `restAfter` pour le repos en fin de tour, `restRounds` pour la durée estimée). Les séries enregistrées portent `superset` (n° du groupe) pour le récap.
- Séances : identifiées par `programId/workoutId` (`base` = plan 12 mois en salle, `base-elastiques` = plan 12 mois aux élastiques, sinon id du programme perso). Plans intégrés : `BUILT_IN_PLAN_IDS` / `isBuiltInPlan` (`domain/schedule.ts`, même liste dans `stores/programs.ts`), chaque phase porte son `planId` (`planPhases`). Le chrono de repos (`stores/timer.ts`) prend le `restSeconds` de l'exercice. Bips : `services/sound.ts` (un seul `AudioContext`, `unlockAudio()` à appeler depuis un toucher), décompte des 3 dernières secondes et fermeture auto dans `stores/timer.ts`. Séance lancée = mode concentré (`focus` dans `App.vue` : pas de menu, `--nav-h` à 0) ; plein écran et écran allumé via `services/focus.ts` (`enterFocus`/`exitFocus`).
- Nombres à virgule (poids, charges, mensurations, macros) : toujours `components/DecimalInput.vue` (`v-model`, `number | null`), jamais `type="number"` : le clavier français/italien du téléphone propose une virgule, refusée par `type="number"`. Règles dans `services/decimal.ts` (« , » et « . » acceptés). Les entiers (reps, grammes, taille) gardent `type="number" inputmode="numeric"`.
- Pas de nouvelle dépendance sans raison claire ; préférer la plateforme.
- PWA (installable sur iPhone/Android) : `public/manifest.webmanifest`, icônes dans `public/`, balises iOS dans `index.html`, service worker écrit à la main `public/sw.js` (jamais `/api/*` en cache ; changer `CACHE` si la liste `SHELL` change), enregistré par `services/pwa.ts` en production seulement.
- Motivation : règles pures dans `domain/gamification.ts` (testées), exposées par `GET /api/gamification` et `/api/gamification/wrapped?month=` ; la récompense d'une séance (`reward`) part avec le récap. Ids de badges = clés `badge.<id>.title|desc` côté web, icônes dans `services/gamification.ts`.
- Rappels (Web Push) : clés `VAPID_*` (absentes = désactivés). Abonnements en table `push_subscription` (`/api/push`), heure dans le profil (`reminderTime`, `timeZone`). `ReminderScheduler` appelle `ReminderService.tick` chaque minute ; règles pures dans `domain/reminder.ts`. Le service worker affiche `{ title, body, url }`. Sur iPhone : seulement dans l'appli installée, permission demandée depuis un toucher.
- Corps (mensurations, photos) : règles pures dans `domain/body.ts` (testées), API `/api/body` (`BodyModule`). Photos : fichiers dans `PHOTOS_DIR` (volume Docker `/data/photos`), métadonnées en table `progress_photo`, jamais servies en statique : `GET /api/body/photos/:id` vérifie le propriétaire (404 sinon) ; le type est vérifié sur les octets (`detectImageType`), le nom du fichier n'est jamais exposé. Front : `components/body/*`, `stores/body.ts`, `services/body.ts` (`prepareImage` réduit et retire l'EXIF avant l'envoi).
- Ingrédients : `ciqual.json` est **généré** par `node apps/api/scripts/import-ciqual.mjs <CIQUAL_FR.csv>` ; ne pas l'éditer à la main, ne jamais inventer de valeurs nutritionnelles. Les idées de recettes (`recipe-ideas.data.ts`) référencent des codes Ciqual (vérifiés par les tests).
- Contenu sportif/nutrition : prudent, sourcé, jamais de conseil médical. **Jamais d'ID de vidéo YouTube inventé.**

## Sécurité
- Ne jamais committer `.env`. Les secrets passent par variables d'environnement (`.env.example` documente la liste).
- Toute route API est protégée par `JwtAuthGuard` sauf `/api/auth/*` et `/api/health`.
- Les inscriptions restent **fermées** : ne pas ajouter de route de création de compte.

## Avant de dire « terminé »
1. `npm run build` passe.
2. `npm test` passe.
3. Si l'UI a changé : vérifier en 360 px et en desktop.
4. Mettre à jour `CONTEXT.md` / `SKILLS.md` si une règle métier ou une recette change.
