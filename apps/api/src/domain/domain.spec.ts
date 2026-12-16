import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basalMetabolicRate, calorieAdjustment, computeTargets } from './nutrition';
import { weeklyAverages } from './progress';
import { isEmailAllowed } from './user';
import { currentPhase, planPhases } from './program';
import { normalizeSupersets } from './superset';
import { BANDS_PLAN_ID, BASE_PROGRAM_ID, BUILT_IN_PLAN_IDS } from './schedule';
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

test('current phase by month, in each built-in plan', () => {
  for (const planId of BUILT_IN_PLAN_IDS) {
    const phases = planPhases(PHASES, planId);
    assert.equal(currentPhase(phases, new Date('2026-12-15'), new Date('2026-12-20')).goal, 'reprise');
    const last = currentPhase(phases, new Date('2026-12-15'), new Date('2027-11-20'));
    assert.equal(last.goal, 'endurance');
    assert.equal(last.planId, planId);
  }
});

test('the band plan follows the gym plan phase by phase, with bands and push-ups only', () => {
  const shape = (planId: string) => planPhases(PHASES, planId).map(({ goal, startMonth, endMonth, sessionsPerWeek }) => ({ goal, startMonth, endMonth, sessionsPerWeek }));
  assert.deepEqual(shape(BANDS_PLAN_ID), shape(BASE_PROGRAM_ID));
  const category = new Map(EXERCISES.map((e) => [e.id, e.category]));
  for (const phase of planPhases(PHASES, BANDS_PLAN_ID)) for (const w of phase.workouts) for (const pe of w.exercises) {
    assert.ok(category.get(pe.exerciseId) === 'élastique' || pe.exerciseId === 'push-up', `${w.id}: ${pe.exerciseId}`);
  }
  // Supersets valides : 3 exercices liés au plus, jamais sur le dernier exercice.
  for (const w of planPhases(PHASES, BANDS_PLAN_ID).flatMap((p) => p.workouts)) assert.deepEqual(normalizeSupersets(w), w, w.id);
  assert.equal(new Set(PHASES.map((p) => p.id)).size, PHASES.length);
});

test('catalog integrity: unique ids, programs reference existing exercises, no invented video ids', () => {
  const ids = new Set(EXERCISES.map((e) => e.id));
  assert.equal(ids.size, EXERCISES.length);
  for (const phase of PHASES) for (const w of phase.workouts) for (const pe of w.exercises) {
    assert.ok(ids.has(pe.exerciseId), `${pe.exerciseId} manquant`);
  }
  for (const e of EXERCISES) {
    assert.ok(e.video.searchUrl.startsWith('https://www.youtube.com/'));
    if (e.video.youtubeId !== undefined) assert.match(e.video.youtubeId, /^[\w-]{11}$/, e.id);
  }
  // Vidéos officielles SmartWorkout (marque des élastiques) : ids vérifiés, réservés aux exercices aux élastiques.
  const smartWorkout = EXERCISES.filter((e) => e.video.channel === 'SmartWorkout');
  assert.ok(smartWorkout.length > 0);
  for (const e of smartWorkout) assert.ok(e.gear === 'band' && e.video.youtubeId, e.id);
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

test('logged sets can be corrected afterwards, without adding or removing any', async () => {
  const { editSets } = await import('./progress');
  const sets = [
    { exerciseId: 'band-row', setIndex: 0, reps: 12, weightKg: 0, superset: 1 },
    { exerciseId: 'band-row', setIndex: 1, reps: 10, weightKg: 0, superset: 1 },
  ];
  const edited = editSets(sets, [
    { exerciseId: 'band-row', setIndex: 1, reps: 11, weightKg: 15 },
    { exerciseId: 'band-row', setIndex: 4, reps: 9, weightKg: 15 },
    { exerciseId: 'other', setIndex: 0, reps: 9, weightKg: 15 },
  ]);
  assert.deepEqual(edited, [sets[0], { exerciseId: 'band-row', setIndex: 1, reps: 11, weightKg: 15, superset: 1 }]);
  assert.equal(sets[1].weightKg, 0, 'input untouched');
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

test('program end date counts whole weeks from the start day', async () => {
  const { programEndDate } = await import('./custom-program');
  assert.equal(programEndDate({ startedOn: '2026-12-07', durationWeeks: 2 }), '2026-12-20');
  assert.equal(programEndDate({ startedOn: null, durationWeeks: 6 }), null);
});

test('schedule plans keep only valid entries and read the old single-entry format', async () => {
  const { sanitizeDayPlan, sanitizeWeekPlan } = await import('./schedule');
  assert.deepEqual(sanitizeWeekPlan({ '0': 'abc/push', '7': 'abc/pull', '2': 'bad key', '3': 4 }), { '0': ['abc/push'] });
  assert.deepEqual(
    sanitizeWeekPlan({ '0': ['abc', 'base/u1', 'abc/push', 'x', 'y'], '1': [] }),
    { '0': ['abc', 'base/u1', 'x'] },
    'one entry per program, 3 at most, empty days dropped',
  );
  assert.deepEqual(
    sanitizeDayPlan({ '2026-12-14': 'rest', '2026-12-15': 'base/u1', '2026-12-16': ['abc', 'rest'], '2026-10-01': 'rest', nope: 'rest' }, '2026-12-13'),
    { '2026-12-14': ['rest'], '2026-12-15': ['base/u1'], '2026-12-16': ['rest'] },
  );
});

test('followed programs: sanitized, migrated from the old active program', async () => {
  const { migratedProgramIds, sanitizeProgramIds } = await import('./schedule');
  assert.deepEqual(sanitizeProgramIds(['base', 'abc', 'base', 'a b', 'd', 'e']), ['base', 'abc', 'd']);
  assert.deepEqual(migratedProgramIds('abc'), ['abc']);
  assert.deepEqual(migratedProgramIds(null), ['base']);
});

test('alignSchedule drops unfollowed programs and non-training weekdays', async () => {
  const { alignSchedule } = await import('./schedule');
  const aligned = alignSchedule({
    programIds: ['abc'],
    trainingDays: [0, 2],
    weekPlan: { '0': ['abc/push', 'base'], '1': ['abc'], '2': ['base/u1'] },
    dayPlan: { '2026-12-14': ['rest'], '2026-12-15': ['base/u1', 'abc'], '2026-12-16': ['base'] },
  });
  assert.deepEqual(aligned.weekPlan, { '0': ['abc/push'] });
  assert.deepEqual(aligned.dayPlan, { '2026-12-14': ['rest'], '2026-12-15': ['abc'] });
});

test('demo history rotates workouts on training days and progresses loads', async () => {
  const { buildDemoHistory } = await import('./demo-data');
  const { PROGRAM_TEMPLATES } = await import('../infrastructure/data/program-templates.data');
  const ppl = PROGRAM_TEMPLATES.find((t) => t.id === 'tpl-ppl')!;
  const { logs, weights } = buildDemoHistory({
    userEmail: 'dev@local', programId: 'p', workouts: ppl.workouts, startedOn: '2026-09-28', today: '2026-12-13',
    trainingDays: [0, 2, 4], startWeightKg: 71.2,
  });
  assert.ok(logs.length >= 25 && logs.length <= 33, `logs: ${logs.length}`);
  assert.equal(logs[0].workoutId, 'p/push');
  assert.ok(logs.every((l) => l.date < '2026-12-13'));
  const bench = logs.filter((l) => l.workoutId === 'p/push').map((l) => l.sets.find((s) => s.exerciseId === 'barbell-bench-press')!.weightKg);
  assert.ok(bench[bench.length - 1] > bench[0]);
  assert.ok(weights.length > 20);
});

test('encouragements: at least 365 unique, well-formed messages', async () => {
  const { ENCOURAGEMENTS } = await import('../infrastructure/data/encouragements.data');
  assert.ok(ENCOURAGEMENTS.length >= 365, `${ENCOURAGEMENTS.length}`);
  assert.equal(new Set(ENCOURAGEMENTS.map((e) => e.text)).size, ENCOURAGEMENTS.length);
  assert.equal(new Set(ENCOURAGEMENTS.map((e) => e.id)).size, ENCOURAGEMENTS.length);
  for (const e of ENCOURAGEMENTS) {
    assert.ok(e.text.length <= 160, e.text);
    assert.equal((e.text.match(/[{}]/g) ?? []).length % 2, 0, e.text);
  }
});

test('genderize picks the right form', async () => {
  const { genderize } = await import('./encouragement');
  assert.equal(genderize('Tu peux être {fier|fière} de toi.', 'male'), 'Tu peux être fier de toi.');
  assert.equal(genderize('Plus {fort|forte}, plus {endurant|endurante}.', 'female'), 'Plus forte, plus endurante.');
});

test('personalize fills goal, first name and gender', async () => {
  const { personalize } = await import('./encouragement');
  const ctx = { locale: 'fr' as const, sex: 'female' as const, targetWeightKg: 82.5, firstName: 'Laurent' };
  assert.equal(personalize('Bravo {prenom}, tu es {prêt|prête} pour tes {objectif} kg.', ctx), 'Bravo Laurent, tu es prête pour tes 82,5 kg.');
  assert.equal(personalize('Bravo {prenom}, continue.', { ...ctx, firstName: ' ' }), 'Bravo, continue.');
});

test('firstNameOf keeps the first word of the Google name', async () => {
  const { firstNameOf } = await import('./user');
  assert.equal(firstNameOf({ name: '  Laurent Gourouvin ' }), 'Laurent');
  assert.equal(firstNameOf({ name: '' }), '');
});

test('eligibleIds matches the kind of session', async () => {
  const { eligibleIds } = await import('./encouragement');
  const cat = [{ id: 1, category: 'effort' }, { id: 2, category: 'endurance' }, { id: 3, category: 'progression' }];
  assert.deepEqual(eligibleIds(cat, 2400), [1, 3]);
  assert.deepEqual(eligibleIds(cat, 0), [1, 2]);
});

test('pickEncouragementId avoids recent messages', async () => {
  const { pickEncouragementId } = await import('./encouragement');
  assert.equal(pickEncouragementId([1, 2, 3], [1, 2], () => 0), 3);
  assert.equal(pickEncouragementId([1, 2], [1, 2], () => 0.99), 2);
  assert.equal(pickEncouragementId([], []), null);
});

test('parseLocale picks the best supported language', async () => {
  const { parseLocale } = await import('./locale');
  assert.equal(parseLocale('en-US,en;q=0.9,fr;q=0.8'), 'en');
  assert.equal(parseLocale('de-DE,de;q=0.9,it;q=0.5'), 'it');
  assert.equal(parseLocale('fr;q=0.3, it;q=0.8'), 'it');
  assert.equal(parseLocale(undefined), 'fr');
  assert.equal(parseLocale('es'), 'fr');
});

test('applyOverlay replaces texts and keeps everything else', async () => {
  const { applyOverlay } = await import('./locale');
  const base = { id: 'a', name: 'Jambes', sets: 3, tips: ['un', 'deux'], workouts: [{ name: 'A', note: 'x' }, { name: 'B' }] };
  const out = applyOverlay(base, { id: 'hack', name: 'Legs', sets: 'x', tips: ['one'], workouts: [{}, { name: 'B2' }], extra: 1 });
  assert.deepEqual(out, { id: 'hack', name: 'Legs', sets: 3, tips: ['un', 'deux'], workouts: [{ name: 'A', note: 'x' }, { name: 'B2' }] });
  assert.equal(applyOverlay(base, undefined), base);
});

test('localizeIngredient uses English names for en and it, custom category per language', async () => {
  const { localizeIngredient } = await import('./recipe');
  const per100g = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  const ciqual = { id: '1', name: 'Poulet', category: 'Viandes', source: 'ciqual' as const, ciqualCode: 1, userEmail: null, per100g, english: { name: 'Chicken', category: 'Meat' } };
  assert.equal(localizeIngredient(ciqual, 'fr').name, 'Poulet');
  assert.equal(localizeIngredient(ciqual, 'it').name, 'Chicken');
  assert.equal('english' in localizeIngredient(ciqual, 'en'), false);
  const custom = { ...ciqual, source: 'custom' as const, name: 'Mon shake', english: null };
  assert.deepEqual([localizeIngredient(custom, 'en').name, localizeIngredient(custom, 'en').category], ['Mon shake', 'My ingredients']);
});

test('messageText falls back to French', async () => {
  const { messageText } = await import('./encouragement');
  const m = { id: 1, category: 'effort', text: 'Bravo', translations: { en: 'Well done' } };
  assert.equal(messageText(m, 'en'), 'Well done');
  assert.equal(messageText(m, 'it'), 'Bravo');
  assert.equal(messageText(m, 'fr'), 'Bravo');
});

test('weekStartOf returns the Monday of the week', async () => {
  const { weekStartOf } = await import('./progress');
  assert.equal(weekStartOf('2026-12-13'), '2026-12-07'); // dimanche
  assert.equal(weekStartOf('2026-12-07'), '2026-12-07'); // lundi
  assert.equal(weekStartOf('2026-12-01T18:00:00Z'), '2026-11-30');
});

test('historyPage filters by month, groups by week and paginates', async () => {
  const { historyPage } = await import('./progress');
  const log = (date: string, kg = 10) => ({ userEmail: 'a', date, workoutId: 'w', sets: [{ exerciseId: 'x', setIndex: 0, reps: 10, weightKg: kg }], durationSeconds: 600 });
  const logs = [log('2026-11-28'), log('2026-12-01'), log('2026-12-02'), log('2026-12-03'), log('2026-12-08', 20), log('2026-12-10')];

  const latest = historyPage(logs, { pageSize: 3 });
  assert.equal(latest.month, '2026-12');
  assert.deepEqual(latest.months, [{ month: '2026-12', sessions: 5 }, { month: '2026-11', sessions: 1 }]);
  assert.equal(latest.total, 5);
  assert.equal(latest.pageCount, 2);
  assert.deepEqual(latest.weeks.map((w) => [w.weekStart, w.logs.map((l) => l.date)]), [
    ['2026-12-07', ['2026-12-10', '2026-12-08']],
    ['2026-11-30', ['2026-12-03']],
  ]);
  // Les totaux couvrent toute la semaine du mois, même la partie sur la page suivante.
  assert.deepEqual([latest.weeks[1].sessions, latest.weeks[1].volumeKg, latest.weeks[1].durationSeconds], [3, 300, 1800]);
  assert.equal(latest.weeks[0].volumeKg, 300);

  const second = historyPage(logs, { pageSize: 3, page: 2 });
  assert.deepEqual(second.weeks.map((w) => w.logs.map((l) => l.date)), [['2026-12-02', '2026-12-01']]);
  assert.equal(historyPage(logs, { pageSize: 3, page: 99 }).page, 2);

  // Une semaine à cheval sur deux mois n'apparaît que pour les séances du mois choisi.
  const november = historyPage(logs, { month: '2026-11' });
  assert.deepEqual(november.weeks.map((w) => [w.weekStart, w.sessions]), [['2026-11-23', 1]]);

  const empty = historyPage([], {});
  assert.deepEqual([empty.month, empty.total, empty.pageCount, empty.weeks.length], [null, 0, 1, 0]);
});

test('displayFirstName prefers the profile first name', async () => {
  const { displayFirstName } = await import('./user');
  assert.equal(displayFirstName({ firstName: ' Lolo ' }, { name: 'Laurent G' }), 'Lolo');
  assert.equal(displayFirstName({ firstName: null }, { name: 'Laurent G' }), 'Laurent');
  assert.equal(displayFirstName({ firstName: '  ' }, { name: 'Laurent G' }), 'Laurent');
});
