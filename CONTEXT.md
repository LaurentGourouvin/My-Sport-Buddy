# CONTEXT — Application de reprise du sport

> Contexte métier du projet. À lire avant toute modification. Les décisions techniques sont dans `AGENTS.md`.

## Pourquoi cette application
Laurent reprend le sport pendant **1 an** (salle **Keepcool**, https://www.keepcool.fr/) pour une meilleure hygiène de vie et un meilleur physique.
L'application est son **coach de poche** : quoi faire à la salle, sur quelle machine, comment, et quoi manger.

## Utilisateur
- Un seul utilisateur principal (Laurent), éventuellement quelques proches.
- **Inscriptions fermées** : connexion Google uniquement, et seuls les e-mails de la liste blanche (`ALLOWED_EMAILS`) peuvent entrer.
- Usage principal : **sur téléphone, à la salle**. L'interface doit être 100 % responsive, lisible d'une main, mobile-first.

## Point de départ et objectif
| | Valeur |
|---|---|
| Poids mesuré au départ (13/12/2026) | 73,5 kg (habillé / après repas) |
| Poids « réel » estimé | ~71 kg |
| Objectif à 12 mois | 80 à 85 kg |
| Priorité phase 1 | **Hypertrophie** (prise de masse musculaire) |
| Priorité phase 2 | **Endurance** (cardio, capacité de travail) |

**Réalisme** : +9 à +14 kg en un an, c'est ambitieux. Un débutant peut gagner environ 0,5 à 1 kg de muscle par mois la 1re année ; le reste sera un peu de gras, ce qui est normal en prise de masse. L'application vise une prise de **+0,25 à +0,5 % du poids de corps par semaine** (≈ 0,7 à 1,5 kg/mois) et ajuste les calories selon la courbe réelle.

## Périodisation sur 12 mois
| Phase | Mois | Objectif | Séances/sem. |
|---|---|---|---|
| 0. Reprise | 1 | Apprendre les machines, technique, tendons | 3 × full body |
| 1. Hypertrophie A | 2–4 | Volume progressif, 8–12 reps | 3–4 (Upper/Lower) |
| 2. Hypertrophie B | 5–8 | Plus de volume, intro poids libres | 4 (Push/Pull/Legs/Upper) |
| 3. Hypertrophie + cardio | 9–10 | Maintien muscle, 2 cardio courts | 4 + 2 cardio |
| 4. Endurance | 11–12 | Capacité cardio, circuits, garder le muscle | 3 muscu + 3 cardio |

Une semaine de **décharge** (volume −40 %) toutes les 6 à 8 semaines.

Les phases suivent la date de début, mais on peut **changer de phase avant la date** (Programmes > Plan 12 mois, plan suivi) : « Passer à la phase suivante » sur la phase en cours, « Commencer maintenant » ou « Revenir à cette phase » sur les autres, après confirmation. La phase choisie commence aujourd'hui et les suivantes se décalent d'autant (`planStartDates` du profil : départ propre à chaque plan, salle et élastiques séparés). L'historique ne change pas. Changer la date de début dans Réglages efface ces décalages.

Le plan existe en deux versions, à choisir dans Programmes > Plan 12 mois : **en salle** (`base`) et **aux élastiques** (`base-elastiques`, élastiques à poignées, en boucle et mini-band, plus les pompes au poids du corps). Mêmes phases, mêmes mois, même rythme ; aux élastiques, fourchettes de reps plus hautes et cardio en circuits d'élastiques. On progresse avec un élastique plus dur, plus de tension (un pas de plus), un élastique doublé ou une descente plus lente.

## Fonctionnalités clés
- **Première connexion** : tant que le profil n'est pas complété (`onboardedAt` vide), toute page renvoie vers `/bienvenue`, un assistant en 4 étapes sans menu : toi (prénom, accords, année de naissance, taille), poids (première pesée, poids visé), objectif et programme (plan 12 mois, modèle du catalogue pour cet objectif, ou garder l'actuel), rythme (jours suggérés selon le nombre de séances, activité, date de début). L'objectif nutrition est déduit de l'objectif choisi. Ensuite, une **visite guidée** (10 étapes) met en lumière chaque entrée du menu (`data-tour`) et explique le déroulé d'une séance (objectifs par série, repos, XP) ; passable (Échap) et relançable depuis Réglages (`tourDoneAt` remis à vide). Quand on change son contenu, avancer `TOUR_UPDATED_AT` (`services/tour.ts`) : la visite est reproposée une fois à ceux qui l'avaient vue avant. Réglages permet aussi de refaire l'assistant.
- **Catalogue de programmes** : 17 programmes prêts à l'emploi par objectif (prise de muscle, force, perte de poids, remise en forme, CrossFit, course, vélo, souplesse, abdos), en salle, à la maison ou en extérieur. « Choisir » le copie dans Mes programmes et l'active en un clic.
- **Abdos et gainage** : objectif `abdos`, 3 programmes courts (≈ 15 min) à suivre en plus du programme principal : niveau 1 et niveau 2 à la maison (sol + élastiques), et un bloc chargé en salle à faire en fin de séance. Chaque séance couvre grand droit, obliques (muscle `obliques`), anti-extension et anti-rotation ; on progresse en reps, puis élastique plus dur, charge à la poulie ou passage au niveau 2. Exercices dans `exercises-core.data.ts`.
- **Exercices** : musculation en salle (Keepcool), mais aussi CrossFit, course à pied, vélo et cardio, aux **élastiques** et **sans matériel**, plus des **étirements** et de la mobilité. Filtre par matériel dans la bibliothèque (sans matériel, élastique, matériel).
- **Alternatives** : chaque exercice a ses équivalents (mêmes muscles principaux, le cardio se remplace par du cardio, un étirement par un étirement), classés par matériel et visibles sur sa fiche. Pendant une séance, « Changer » remplace un exercice **pour cette séance seulement**, par une alternative (proposées d'abord, filtre « Sans matériel » par défaut) ou par n'importe quel exercice : la liste « Tous les exercices » montre tout le catalogue (mêmes muscles en tête, recherche et filtre par muscle, par paquets de 20) (ex. corde à sauter → corde imaginaire), avant ou après le lancement, avec retour possible à l'exercice prévu. C'est l'exercice réellement fait qui est enregistré : records, XP et objectifs de progression suivent cet exercice. Pour un changement définitif, on modifie le programme perso.
- **Étirements et mobilité** : discipline `étirement` (`exercises-stretch.data.ts`, sans matériel), positions tenues 20 à 30 s, sans douleur. Trois programmes « souplesse » : récupération après la séance (haut / bas du corps), souplesse corps entier, mobilité dos et hanches au quotidien. Un étirement d'un seul côté se fait en séries par deux (une par côté, en alternant). Pas de charge ni d'objectif de progression : en séance, on lance le chrono (positions tenues) ou on coche les séries (mouvements comptés).
- **Supersets (doublesets, trisets)** : dans l'éditeur, « Lier au suivant » enchaîne 2 ou 3 exercices au plus (repères A1, A2, B1…). En séance, on fait une série de chaque exercice sans repos ; le chrono de repos (celui du dernier exercice du groupe) se lance à la fin du tour (« Tour 2 / 3 »). Chaque exercice garde ses séries, objectifs de progression, records et XP ; le récap montre les repères.
- **Programmes perso** : création guidée en 3 étapes (départ, infos, séances). L'utilisateur crée ses séances (exercices, séries, reps, temps de repos), ou part d'une phase du plan 12 mois. Un programme perso peut être « suivi » (3 au plus en même temps) : l'accueil propose alors sa prochaine séance.
- **Déroulé d'une séance** : « Lancer la séance » (chrono global, état gardé dans le navigateur) → validation des séries → « Séance terminée » → écran de célébration (durée, tonnage, équivalences voitures/motos/sumos…, records) → ressenti (1 à 5), « la prochaine fois » et commentaire, visibles dans Progrès et le calendrier.
- **Récap de séance** : un même composant (`WorkoutRecapView`) sert en fin de séance et en carte (modale) quand on touche une séance faite dans le calendrier ou dans l'historique de Progrès : titre basé sur le chrono global (« Séance bouclée en 52 min »…), message d'encouragement, durée, tonnage, équivalences, records, exercices en version compacte (schéma des muscles, « 4 × 7–9 · 62,5 kg », fourchettes si les séries varient, détail série par série en infobulle), ressenti. « Corriger les séries » (fin de séance, calendrier, historique) modifie après coup la charge (ou la résistance de l'élastique) et les reps des séries enregistrées (`PATCH /api/workouts/:id/sets`, `editSets` dans `domain/progress.ts`) ; on n'ajoute ni ne retire de série ; tonnage et records sont recalculés. Le chrono global peut être masqué pendant la séance (il continue de tourner).
- **Messages d'encouragement** : 385 messages originaux (aucune citation de tiers) dans `encouragements.data.ts`, chargés en base (table `encouragement`) au démarrage. Un message est tiré à chaque fin de séance (pas un des 60 derniers, pas de message « cardio » après une séance de fonte) et son id est gardé dans la séance. Syntaxe `{masculin|féminin}` accordée selon le profil.
- **Programmes suivis en parallèle** : jusqu'à **3** programmes suivis en même temps (`programIds`, le plan 12 mois compte comme un programme, `base`), le premier est le principal. « Suivre » / « Ne plus suivre » dans Programmes. Migration douce : un ancien profil suit son ancien programme actif (`activeCustomProgramId`, gardé en base pour ça), sinon le plan 12 mois.
- **Calendrier** : l'utilisateur choisit ses jours d'entraînement, puis, dans la semaine type, pour chaque jour et chaque programme suivi : pas ce jour-là, dans l'ordre (rotation) ou une séance fixe (`weekPlan` : jour → liste d'entrées `programId` ou `programId/workoutId` ; jour absent = programme principal dans l'ordre). Chaque programme a sa propre rotation (lettres A, B, C…), en reprenant après sa dernière séance faite. Un jour précis peut être changé (`dayPlan` : date → entrées, ou `["rest"]`). Priorités : `dayPlan` > `weekPlan` > programme principal. Ce n'est qu'un guide : rien n'empêche de faire une autre séance. L'accueil affiche la séance du jour (ou la prochaine) et les autres séances prévues le même jour.
- **Fin de programme / de phase** : un programme perso a une durée (`durationWeeks`) et une date de départ (`startedOn`, posée à la première activation). 10 jours avant la fin, un rappel propose : prolonger de 4 semaines, refaire un cycle, changer de programme, revoir ses objectifs. Pour le plan 12 mois, le rappel annonce la phase suivante. L'historique (séances, stats) n'est jamais supprimé, même si le programme l'est.
- **Données de démo** : compte dev uniquement (`DEV_LOGIN_EMAIL`, jamais en production). Rempli automatiquement au démarrage s'il est vide, régénérable depuis Réglages (`POST /api/dev/demo-data`) : 11 semaines de PPL, ~30 séances, pesées.
- **Historique (Progrès)** : un mois à la fois (sélecteur, le plus récent par défaut), séances regroupées par semaine (lundi) avec le total de la semaine (séances, tonnage, durée), 10 séances par page. Calcul et pagination côté API (`GET /api/workouts/history?month=YYYY-MM&page=N`, `historyPage` dans `domain/progress.ts`).
- **Rappels d'entraînement** : notification (Web Push) les jours d'entraînement prévus (changement ponctuel du calendrier, sinon jours choisis), à l'heure choisie dans Réglages, dans le fuseau du téléphone. Un seul rappel par jour, rien si la séance du jour est déjà faite ou si l'heure est passée de plus de 2 h. Sur iPhone, il faut l'appli installée sur l'écran d'accueil (iOS 16.4+). Chaque appareil s'abonne séparément ; « Envoyer un essai » vérifie la chaîne.
- **Motivation (XP, séries, badges)** : tout est recalculé depuis l'historique (`domain/gamification.ts`), rien n'est stocké. XP : 50 par séance, +5 par tonne (max 50), +25 par vrai record (charge battue, pas une première fois), +100 quand la semaine est complète (autant de séances que de jours d'entraînement choisis), +10 pour une pesée par semaine. Niveaux : chaque niveau demande 100 XP de plus que le précédent. Série = semaines complètes d'affilée (la semaine en cours ne la casse pas). 18 badges (séances, tonnage, records, trio de force, séries, pesées, objectif de poids franchi). Défi du mois : séances selon le rythme, tonnage = moyenne des 90 derniers jours + 5 %. Bilan du mois façon « Wrapped » dans Progrès > Trophées. L'XP et les nouveaux badges s'affichent seulement en fin de séance : aucune notification de plus.
- **Mensurations et photos (Progrès > Corps)** : mensurations au mètre ruban (cou, épaules, poitrine, bras, avant-bras, taille, hanches, cuisse, mollet ; toutes facultatives, saisies du même jour fusionnées) et photos de progression par pose (face, profil, dos). Comparaison **avant / après** entre deux mois (par défaut le premier mois suivi face au dernier) : photos de la même pose côte à côte, poids moyen du mois et écarts de mensurations. Les photos sont **privées** : réduites à 1600 px et réencodées en JPEG dans le navigateur (plus de GPS ni d'EXIF), stockées sur le disque du serveur (volume Docker), servies uniquement à leur propriétaire.
- **Chrono d'effort** : les exercices dont les reps sont une durée (« 30 s », « 20 min ») ont un bouton qui lance un compte à rebours ; à la fin, la série est validée et le repos démarre.
- **Chrono de repos** : se lance tout seul quand on valide une série, avec le temps de repos défini dans le programme (+/-15 s, pause). Un bip par seconde sur les 3 dernières secondes, un bip long et une vibration à la fin, puis il se ferme seul (2,5 s) : on enchaîne sans toucher l'appli.
- **Écran de séance concentré** : une fois la séance lancée, le menu disparaît (plein écran sur Android, l'appli installée l'est déjà sur iPhone) et l'écran reste allumé (Wake Lock). Le bouton « Quitter » du bandeau ramène à l'accueil, la séance reste en cours (« Reprendre »). Sur iPhone, le son est débloqué au lancement et à chaque série validée (règle iOS) ; le bouton silencieux coupe les bips, la vibration n'existe pas.
- **Schéma du corps** : chaque exercice montre les muscles principaux (couleur pleine) et secondaires (atténués), face et dos.
- **Surcharge progressive guidée** (double progression, `domain/progression.ts`, `GET /api/workouts/targets?workout=`) : charge et reps se saisissent pendant la séance ; pour la suivante, chaque série reçoit un objectif (placeholder ; valider une série vide = objectif réalisé). Toutes les séries au haut de la fourchette → +1 palier et retour au bas ; sinon même charge, +1 rep par série ; ressenti 1-2 → on garde ; « la prochaine fois » (alléger −10 %, garder, plus lourd, plus de reps) passe avant la règle. Palier par défaut selon le matériel (2,5 kg poids libre/poulie, 5 kg machine, 0 au poids du corps), réglable par exercice (`loadIncrements` du profil, en base). Poids du corps sans lest : pas de colonne kg ni de palier, progression en reps seulement ; « Ajouter du lest » le repasse en mode charge. **Élastiques** : la colonne « Élastique kg » sert à noter la résistance indiquée sur l'élastique (avant le lancement, pendant ou après) ; notées avant le lancement (ex. depuis le calendrier pour mercredi), les charges et les reps (tous exercices) sont gardées dans le profil pour cette séance (`plannedLoads`, `plannedReps`), reprises au lancement et effacées une fois la séance enregistrée ; seules les séries validées sont enregistrées ; une valeur notée sur une série est reprise par les suivantes encore vides. Pas de palier : même élastique et +1 rep tant que la fourchette n'est pas remplie, puis « passe à l'élastique plus dur » (l'objectif garde la dernière résistance, on note la nouvelle). Les anciennes séances sans résistance (0 kg) progressent en reps. La résistance compte dans le tonnage et les records comme une charge.

## Nutrition (principes)
- Surplus calorique modéré : **maintenance + 300 à 400 kcal**.
- Protéines : **1,6 à 2,2 g/kg/jour** (≈ 120–160 g pour Laurent), réparties en 4 prises.
- Lipides : ~0,8–1 g/kg. Glucides : le reste.
- Whey : pratique, pas obligatoire. Créatine monohydrate 3–5 g/j : le complément le mieux étudié.
- Ajustement : si la moyenne hebdo du poids ne bouge pas pendant 2 semaines → +150 kcal.
- L'application **ne remplace pas un médecin ou un diététicien**. Afficher cet avertissement.

## Recettes
- L'utilisateur crée ses recettes à partir d'une **base d'ingrédients** en Postgres : la table **Ciqual 2025 de l'Anses** (~3 300 aliments, valeurs pour 100 g, Licence Ouverte), chargée au démarrage de l'API, plus ses **ingrédients perso** (whey, produits du commerce : on recopie l'étiquette).
- Une recette = ingrédients en grammes + nombre de portions. Calories, protéines, glucides, lipides calculés au total et par portion. L'écran de détail ajuste les quantités au nombre de portions voulu.
- Quelques **idées de recettes** prise de masse (statiques) peuvent être copiées puis adaptées.
- Les valeurs sont des estimations : préciser l'état de l'aliment (cru, cuit, égoutté).

## Contenu des exercices
Chaque exercice contient : machine/matériel (typique d'une salle Keepcool), muscles principaux et secondaires, consignes pas à pas, erreurs fréquentes, et **une vidéo réelle (non générée par IA)** issue d'une chaîne reconnue.
Règle : **ne jamais inventer d'identifiant de vidéo YouTube**. Si l'ID exact n'a pas été vérifié, on stocke une recherche YouTube ciblée sur la chaîne (`video.searchUrl`) et on laisse `video.youtubeId` vide.
Exercices aux élastiques : vidéos officielles de **SmartWorkout** (marque des élastiques de Laurent) quand une vidéo correspond, id vérifié sur la chaîne et titre exact de la vidéo (`SW` dans `exercises-home.data.ts`) ; sinon recherche ciblée (Jeremy Ethier).
Autres exercices : vidéo d'une chaîne officielle ou reconnue (CrossFit, Scott Herman Fitness, GCN, The Running Channel, OPEX…), kinés reconnus pour les étirements et la mobilité (**AskDoctorJo** `ADJ`, **Hinge Health** `HH`, Bob & Brad), sinon **Live Lean TV Daily Exercises** (`LL`, démonstrations courtes de presque tous les mouvements) ; chaque id est vérifié avec YouTube oEmbed (auteur et titre exact). Sans vidéo vérifiée, on garde la recherche ciblée.

## Identité visuelle
Fond sombre. 5 couleurs au choix : noir/cyan (défaut), noir/orange, noir/violet, noir/lime, bleu/violet.
Deux designs au choix dans Réglages, chacun avec les 5 couleurs :
- **Legacy** (défaut) : le design d'origine, sportif, titres Oswald en majuscules, angles plus marqués.
- **Moderne** (direction « Clair » choisie par Laurent sur maquettes, inspirée des applis de sport type Nike Run Club) : fond clair, cartes blanches sans bord, titres Inter noirs très gras, éléments noirs relevés par la couleur vive du thème (boutons, jours prévus, tuile principale), carte de la séance du jour en bloc noir avec anneau de couleur, onglets et boutons en pilule, menu en pilule noire flottante (en bas sur mobile, en haut sur desktop), zone de l'encoche peinte en noir dans l'appli installée. Transitions entre les pages (dans le sens de la navigation) et micro-animations (entrée des blocs, série validée, barres qui se remplissent) ; coupées si le téléphone demande moins d'animations.

## Hébergement
Serveur personnel **OVH**, déploiement par **images Docker** (`docker compose`), HTTPS automatique via Caddy.

## Hors périmètre (pour l'instant)
Inscription publique, paiement, réseau social, génération de programmes par IA.
