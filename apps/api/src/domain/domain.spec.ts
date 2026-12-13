import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basalMetabolicRate, calorieAdjustment, computeTargets } from './nutrition';
import { suggestNextWeight, weeklyAverages } from './progress';
import { isEmailAllowed } from './user';
import { currentPhase } from './program';
import { EXERCISES } from '../infrastructure/data/exercises.data';
import { PHASES } from '../infrastructure/data/programs.data';

test('allowlist is case-insensitive and closed by default', () => {
  assert.equal(isEmailAllowed('Laurent@Gmail.com', ['laurent@gmail.com']), true);
  assert.equal(isEmailAllowed('other@gmail.com', ['laurent@gmail.com']), false);
  assert.equal(isEmailAllowed('laurent@gmail.com', []), false);
});

test('Mifflin-St Jeor BMR', () => {
  assert.equal(basalMetabolicRate({ weightKg: 71, heightCm: 178, age: 30, sex: 'male' }), 1678);
});

test('bulk targets include surplus and protein', () => {
  const t = computeTargets({ weightKg: 71, heightCm: 178, age: 30, sex: 'male', activity: 'moderate', goal: 'bulk' });
  assert.equal(t.targetKcal, t.maintenanceKcal + 350);
  assert.equal(t.proteinG, 142);
  assert.ok(t.carbsG > 0);
});

test('calorie adjustment', () => {
  assert.equal(calorieAdjustment(0, [0.18, 0.36]), 150);
  assert.equal(calorieAdjustment(0.25, [0.18, 0.36]), 0);
  assert.equal(calorieAdjustment(0.8, [0.18, 0.36]), -150);
});

test('weekly averages group by monday', () => {
  const w = weeklyAverages([
    { userEmail: 'a', date: '2026-12-14', weightKg: 71 },
    { userEmail: 'a', date: '2026-12-16', weightKg: 72 },
    { userEmail: 'a', date: '2026-12-21', weightKg: 72 },
  ]);
  assert.deepEqual(w, [{ weekStart: '2026-12-14', avgKg: 71.5 }, { weekStart: '2026-12-21', avgKg: 72 }]);
});

test('double progression', () => {
  assert.equal(suggestNextWeight([{ exerciseId: 'x', setIndex: 0, reps: 12, weightKg: 40 }], [8, 12]), 42.5);
  assert.equal(suggestNextWeight([{ exerciseId: 'x', setIndex: 0, reps: 10, weightKg: 40 }], [8, 12]), 40);
});

test('current phase by month', () => {
  assert.equal(currentPhase(PHASES, new Date('2026-12-15'), new Date('2026-12-20')).goal, 'reprise');
  assert.equal(currentPhase(PHASES, new Date('2026-12-15'), new Date('2027-11-20')).goal, 'endurance');
});

test('catalog integrity: unique ids, programs reference existing exercises, no invented video ids', () => {
  const ids = new Set(EXERCISES.map((e) => e.id));
  assert.equal(ids.size, EXERCISES.length);
  for (const phase of PHASES) for (const w of phase.workouts) for (const pe of w.exercises) {
    assert.ok(ids.has(pe.exerciseId), `${pe.exerciseId} manquant`);
  }
  for (const e of EXERCISES) {
    assert.ok(e.video.searchUrl.startsWith('https://www.youtube.com/'));
  }
});

test('dev login is never enabled in production', async () => {
  const { loadConfig } = await import('../infrastructure/config');
  assert.equal(loadConfig({ DEV_LOGIN_EMAIL: 'a@b.c', NODE_ENV: 'production' }).devLoginEmail, null);
  assert.equal(loadConfig({ DEV_LOGIN_EMAIL: 'a@b.c' }).devLoginEmail, 'a@b.c');
});

test('custom program validation reports unknown exercises', async () => {
  const { unknownExerciseIds } = await import('./custom-program');
  const program = { workouts: [{ id: 'a', name: 'A', exercises: [
    { exerciseId: 'leg-press', sets: 3, reps: '10', restSeconds: 90 },
    { exerciseId: 'nope', sets: 3, reps: '10', restSeconds: 90 },
  ] }] };
  assert.deepEqual(unknownExerciseIds(program, new Set(['leg-press'])), ['nope']);
});

test('program templates reference existing exercises and have unique ids', async () => {
  const { PROGRAM_TEMPLATES } = await import('../infrastructure/data/program-templates.data');
  const ids = new Set(EXERCISES.map((e) => e.id));
  assert.equal(new Set(PROGRAM_TEMPLATES.map((t) => t.id)).size, PROGRAM_TEMPLATES.length);
  for (const t of PROGRAM_TEMPLATES) {
    assert.ok(t.workouts.length > 0, t.id);
    for (const w of t.workouts) for (const pe of w.exercises) assert.ok(ids.has(pe.exerciseId), `${t.id}: ${pe.exerciseId}`);
  }
});

test('workout summary: volume, fun comparisons and personal records', async () => {
  const { summarizeWorkout } = await import('./progress');
  const history = [{ userEmail: 'a', date: '2026-12-01', workoutId: 'x', sets: [{ exerciseId: 'leg-press', setIndex: 0, reps: 10, weightKg: 100 }] }];
  const sets = [
    { exerciseId: 'leg-press', setIndex: 0, reps: 10, weightKg: 110 },
    { exerciseId: 'leg-press', setIndex: 1, reps: 10, weightKg: 110 },
    { exerciseId: 'plank', setIndex: 0, reps: 0, weightKg: 0 },
  ];
  const s = summarizeWorkout(sets, history);
  assert.equal(s.volumeKg, 2200);
  assert.deepEqual(s.comparisons.find((c) => c.id === 'car'), { id: 'car', label: 'voiture', count: 1.8 });
  assert.equal(s.comparisons.some((c) => c.id === 'elephant'), false);
  assert.deepEqual(s.personalRecords, [{ exerciseId: 'leg-press', weightKg: 110, previousKg: 100 }]);
});
