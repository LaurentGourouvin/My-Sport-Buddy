import { Phase, ProgramExercise } from '../../domain/program';

const ex = (exerciseId: string, sets: number, reps: string, restSeconds = 120, rir?: number, note?: string): ProgramExercise => ({
  exerciseId, sets, reps, restSeconds, rir, note,
});

export const PHASES: Phase[] = [
  {
    id: 'phase-0-reprise',
    name: 'Phase 0 — Reprise',
    goal: 'reprise',
    startMonth: 1,
    endMonth: 1,
    sessionsPerWeek: 3,
    summary: 'Full body 3×/semaine (ex. lundi/mercredi/vendredi). Apprendre les machines et la technique, préparer tendons et articulations.',
    progression: 'Garde 3 reps en réserve (RIR 3). Quand tu fais le haut de la fourchette sur toutes les séries, ajoute la plus petite charge possible.',
    workouts: [
      {
        id: 'fb-a', name: 'Full body A', exercises: [
          ex('leg-press', 3, '10-12', 120, 3),
          ex('machine-chest-press', 3, '10-12', 90, 3),
          ex('lat-pulldown', 3, '10-12', 90, 3),
          ex('seated-leg-curl', 2, '10-12', 90, 3),
          ex('cable-lateral-raise', 2, '12-15', 60, 3),
          ex('plank', 2, '30 s', 60),
        ],
      },
      {
        id: 'fb-b', name: 'Full body B', exercises: [
          ex('hack-squat', 3, '10-12', 120, 3),
          ex('machine-shoulder-press', 3, '10-12', 90, 3),
          ex('seated-cable-row', 3, '10-12', 90, 3),
          ex('leg-extension', 2, '12-15', 60, 3),
          ex('cable-curl', 2, '12-15', 60, 3),
          ex('triceps-pushdown', 2, '12-15', 60, 3),
        ],
      },
    ],
  },
  {
    id: 'phase-1-hypertrophie-a',
    name: 'Phase 1 — Hypertrophie (Haut/Bas)',
    goal: 'hypertrophie',
    startMonth: 2,
    endMonth: 4,
    sessionsPerWeek: 4,
    summary: 'Upper/Lower 4×/semaine (Haut, Bas, repos, Haut, Bas). 10 à 14 séries par muscle et par semaine.',
    progression: 'Double progression en 8-12 reps, RIR 1-2. Ajoute 1 série par exercice principal toutes les 3-4 semaines. Décharge en semaine 7.',
    workouts: [
      {
        id: 'upper-1', name: 'Haut du corps 1', exercises: [
          ex('machine-chest-press', 3, '8-12', 120, 2),
          ex('lat-pulldown', 3, '8-12', 120, 2),
          ex('machine-shoulder-press', 3, '8-12', 90, 2),
          ex('machine-row', 3, '10-12', 90, 2),
          ex('cable-lateral-raise', 3, '12-15', 60, 1),
          ex('cable-curl', 2, '10-12', 60, 1),
          ex('triceps-pushdown', 2, '10-12', 60, 1),
        ],
      },
      {
        id: 'lower-1', name: 'Bas du corps 1', exercises: [
          ex('hack-squat', 3, '8-10', 150, 2),
          ex('romanian-deadlift', 3, '8-10', 150, 2),
          ex('leg-extension', 3, '10-15', 90, 1),
          ex('seated-leg-curl', 3, '10-12', 90, 1),
          ex('standing-calf-raise', 3, '10-15', 60, 1),
          ex('cable-crunch', 3, '10-15', 60, 1),
        ],
      },
      {
        id: 'upper-2', name: 'Haut du corps 2', exercises: [
          ex('incline-dumbbell-press', 3, '8-12', 120, 2),
          ex('seated-cable-row', 3, '8-12', 120, 2),
          ex('pec-deck', 3, '12-15', 60, 1),
          ex('lat-pulldown', 3, '10-12', 90, 2, 'Prise serrée ou neutre'),
          ex('reverse-pec-deck', 3, '12-15', 60, 1),
          ex('incline-dumbbell-curl', 2, '10-12', 60, 1),
          ex('overhead-cable-extension', 2, '10-12', 60, 1),
        ],
      },
      {
        id: 'lower-2', name: 'Bas du corps 2', exercises: [
          ex('leg-press', 4, '10-12', 150, 2),
          ex('hip-thrust-machine', 3, '8-12', 120, 2),
          ex('seated-leg-curl', 3, '10-12', 90, 1),
          ex('leg-extension', 2, '12-15', 60, 1),
          ex('standing-calf-raise', 3, '12-15', 60, 1),
          ex('back-extension', 2, '12-15', 60, 2),
        ],
      },
    ],
  },
  {
    id: 'phase-2-hypertrophie-b',
    name: 'Phase 2 — Hypertrophie (PPL + Haut)',
    goal: 'hypertrophie',
    startMonth: 5,
    endMonth: 8,
    sessionsPerWeek: 4,
    summary: 'Push / Pull / Jambes / Haut. Plus de volume (12-18 séries/muscle/sem.), plus de poids libres.',
    progression: 'Fourchettes 6-10 sur les gros mouvements, 10-15 sur l\'isolation. RIR 0-2. Décharge toutes les 6 semaines.',
    workouts: [
      {
        id: 'push', name: 'Push (pecs, épaules, triceps)', exercises: [
          ex('incline-dumbbell-press', 4, '6-10', 150, 1),
          ex('machine-chest-press', 3, '8-12', 120, 1),
          ex('machine-shoulder-press', 3, '8-10', 120, 1),
          ex('cable-crossover', 3, '12-15', 60, 0),
          ex('cable-lateral-raise', 4, '12-20', 60, 0),
          ex('overhead-cable-extension', 3, '10-12', 60, 1),
        ],
      },
      {
        id: 'pull', name: 'Pull (dos, biceps)', exercises: [
          ex('lat-pulldown', 4, '6-10', 150, 1),
          ex('machine-row', 4, '8-12', 120, 1),
          ex('seated-cable-row', 3, '10-12', 90, 1),
          ex('reverse-pec-deck', 3, '12-20', 60, 0),
          ex('incline-dumbbell-curl', 3, '8-12', 60, 1),
          ex('cable-curl', 2, '12-15', 60, 0),
        ],
      },
      {
        id: 'legs', name: 'Jambes', exercises: [
          ex('hack-squat', 4, '6-10', 180, 1),
          ex('romanian-deadlift', 3, '8-10', 150, 1),
          ex('leg-press', 3, '10-15', 120, 1),
          ex('seated-leg-curl', 3, '10-12', 90, 0),
          ex('leg-extension', 3, '12-15', 60, 0),
          ex('standing-calf-raise', 4, '10-15', 60, 0),
        ],
      },
      {
        id: 'upper-mix', name: 'Haut du corps', exercises: [
          ex('machine-chest-press', 3, '8-12', 120, 1),
          ex('lat-pulldown', 3, '8-12', 120, 1),
          ex('pec-deck', 3, '12-15', 60, 0),
          ex('machine-row', 3, '10-12', 90, 1),
          ex('cable-lateral-raise', 3, '15-20', 60, 0),
          ex('triceps-pushdown', 3, '10-15', 60, 0),
          ex('cable-crunch', 3, '10-15', 60, 1),
        ],
      },
    ],
  },
  {
    id: 'phase-3-hypertrophie-cardio',
    name: 'Phase 3 — Hypertrophie + cardio',
    goal: 'hypertrophie',
    startMonth: 9,
    endMonth: 10,
    sessionsPerWeek: 4,
    summary: 'Même split que la phase 2, plus 2 séances de cardio zone 2 de 25-30 min (après la muscu ou un jour off).',
    progression: 'Maintien des charges et du volume. Le cardio monte de 20 à 30 min.',
    workouts: [
      {
        id: 'cardio-z2', name: 'Cardio zone 2', exercises: [
          ex('incline-walk', 1, '25-30 min', 0, undefined, 'Tu dois pouvoir parler'),
        ],
      },
    ],
  },
  {
    id: 'phase-4-endurance',
    name: 'Phase 4 — Endurance',
    goal: 'endurance',
    startMonth: 11,
    endMonth: 12,
    sessionsPerWeek: 6,
    summary: '3 séances muscu full body (garder le muscle) + 3 séances cardio : 2 en zone 2, 1 en intervalles.',
    progression: 'Muscu : 2-3 séries par exercice, RIR 2. Cardio : +5 min/semaine en zone 2, intervalles de 6 à 10 répétitions.',
    workouts: [
      {
        id: 'endurance-strength', name: 'Full body maintien', exercises: [
          ex('leg-press', 3, '8-12', 120, 2),
          ex('machine-chest-press', 3, '8-12', 90, 2),
          ex('lat-pulldown', 3, '8-12', 90, 2),
          ex('romanian-deadlift', 2, '8-10', 120, 2),
          ex('cable-lateral-raise', 2, '12-15', 60, 1),
          ex('plank', 3, '45 s', 45),
        ],
      },
      {
        id: 'endurance-z2', name: 'Zone 2', exercises: [
          ex('rowing-machine', 1, '30-45 min', 0, undefined, 'Alterne rameur et marche inclinée selon l\'envie'),
        ],
      },
      {
        id: 'endurance-hiit', name: 'Intervalles', exercises: [
          ex('stationary-bike-intervals', 1, '25 min', 0),
        ],
      },
    ],
  },
];
