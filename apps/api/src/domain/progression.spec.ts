import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastLogWith, loadFor, nextTarget, parseRepRange, ProgressionInput, sanitizeIncrements, workoutTargets } from './progression';
import { WorkoutLog } from './progress';
import { applySwaps, parseSwaps } from './program';

const sets = (...pairs: [number, number][]) => pairs.map(([weightKg, reps], setIndex) => ({ exerciseId: 'press', setIndex, weightKg, reps }));
const input = (over: Partial<ProgressionInput> = {}): ProgressionInput => ({
  exerciseId: 'press', repRange: [8, 12], setCount: 3, incrementKg: 2.5,
  last: { date: '2026-12-10', sets: sets([40, 12], [40, 12], [40, 12]), rating: 4, nextTime: null }, ...over,
});
const withLast = (s: ReturnType<typeof sets>, extra: Partial<NonNullable<ProgressionInput['last']>> = {}) =>
  input({ last: { date: '2026-12-10', sets: s, rating: 4, nextTime: null, ...extra } });

test('rep range parsing', () => {
  assert.deepEqual(parseRepRange('8-12'), [8, 12]);
  assert.deepEqual(parseRepRange(' 10 '), [10, 10]);
  assert.equal(parseRepRange('30 s'), null);
  assert.equal(parseRepRange('12-8'), null);
});

test('first time: no load, bottom of the range', () => {
  const t = nextTarget(input({ last: null }));
  assert.equal(t.action, 'start');
  assert.deepEqual(t.sets, [{ weightKg: null, reps: 8 }, { weightKg: null, reps: 8 }, { weightKg: null, reps: 8 }]);
});

test('all sets at the top: add one increment, back to the bottom of the range', () => {
  const t = nextTarget(input());
  assert.equal(t.action, 'increase');
  assert.equal(t.reason, 'allTop');
  assert.deepEqual(t.sets.map((s) => [s.weightKg, s.reps]), [[42.5, 8], [42.5, 8], [42.5, 8]]);
});

test('below the top: same load, one more rep per set (capped)', () => {
  const t = nextTarget(withLast(sets([40, 12], [40, 10], [37.5, 7])));
  assert.equal(t.action, 'reps');
  assert.deepEqual(t.sets.map((s) => [s.weightKg, s.reps]), [[40, 12], [40, 11], [37.5, 8]]);
});

test('missing sets last time count as not done, extra sets copy the last one', () => {
  const t = nextTarget(withLast(sets([40, 12], [40, 12])));
  assert.equal(t.action, 'reps');
  assert.equal(t.sets.length, 3);
  assert.deepEqual(t.sets[2], { weightKg: 40, reps: 12 });
});

test('hard session: hold, even when all sets hit the top', () => {
  const t = nextTarget(withLast(sets([40, 12], [40, 12], [40, 12]), { rating: 2 }));
  assert.equal(t.action, 'hold');
  assert.equal(t.reason, 'hard');
  assert.deepEqual(t.sets.map((s) => s.weightKg), [40, 40, 40]);
});

test('explicit choice wins: lighter = -10 % rounded down to the increment', () => {
  const t = nextTarget(withLast(sets([42.5, 9], [42.5, 8], [42.5, 7]), { nextTime: 'alléger' }));
  assert.equal(t.action, 'deload');
  assert.deepEqual(t.sets.map((s) => [s.weightKg, s.reps]), [[37.5, 8], [37.5, 8], [37.5, 8]]);
  assert.equal(nextTarget(withLast(sets([40, 9], [40, 9], [40, 9]), { nextTime: 'augmenter la charge' })).action, 'increase');
  assert.equal(nextTarget(withLast(sets([40, 12], [40, 12], [40, 12]), { nextTime: 'garder pareil' })).action, 'hold');
});

test('machine increment and bodyweight', () => {
  assert.deepEqual(nextTarget(input({ incrementKg: 5 })).sets[0], { weightKg: 45, reps: 8 });
  const bw = nextTarget({ ...withLast(sets([0, 12], [0, 12], [0, 12])), incrementKg: 0 });
  assert.equal(bw.action, 'reps');
  assert.equal(bw.reason, 'beyondRange');
  assert.deepEqual(bw.sets[0], { weightKg: 0, reps: 13 });
});

test('workout targets use the latest log with the exercise, null for timed work', () => {
  const logs: WorkoutLog[] = [
    { userEmail: 'a', date: '2026-12-12', workoutId: 'base/b', sets: [{ exerciseId: 'row', setIndex: 0, reps: 10, weightKg: 50 }] },
    { userEmail: 'a', date: '2026-12-10', workoutId: 'base/a', sets: sets([40, 12], [40, 12], [40, 12]) },
  ];
  assert.equal(lastLogWith(logs, 'press')?.date, '2026-12-10');
  const targets = workoutTargets(
    { id: 'a', name: 'A', exercises: [{ exerciseId: 'press', sets: 3, reps: '8-12', restSeconds: 90 }, { exerciseId: 'plank', sets: 2, reps: '30 s', restSeconds: 30 }] },
    logs, () => ({ incrementKg: 2.5, bodyweight: false, band: false }),
  );
  assert.equal(targets[0]?.sets[0].weightKg, 42.5);
  assert.equal(targets[1], null);
});

test('exercises without progression (stretching) get no target', () => {
  const targets = workoutTargets(
    { id: 'a', name: 'A', exercises: [{ exerciseId: 'press', sets: 3, reps: '8-12', restSeconds: 90 }, { exerciseId: 'cat-cow', sets: 2, reps: '10', restSeconds: 15 }] },
    [], () => ({ incrementKg: 0, bodyweight: true, band: false }), (pe) => pe.exerciseId !== 'cat-cow',
  );
  assert.ok(targets[0]);
  assert.equal(targets[1], null);
});

test('increments are sanitized', () => {
  assert.deepEqual(sanitizeIncrements({ press: 5, row: 3, 'bad id!': 2.5, curl: '2' }), { press: 5 });
});

test('bodyweight: no load to find, reps only, until a weight step is chosen', () => {
  assert.deepEqual(loadFor('poids du corps', undefined), { incrementKg: 0, bodyweight: true, band: false });
  assert.deepEqual(loadFor('poids du corps', 2.5), { incrementKg: 2.5, bodyweight: false, band: false });
  assert.deepEqual(loadFor('machine', undefined), { incrementKg: 5, bodyweight: false, band: false });
  const t = nextTarget(input({ last: null, incrementKg: 0, bodyweight: true }));
  assert.equal(t.reason, 'firstTimeBodyweight');
  assert.equal(t.bodyweight, true);
  assert.deepEqual(t.sets[0], { weightKg: 0, reps: 8 });
});

test('resistance bands: the band resistance is noted, harder band once every set is at the top', () => {
  assert.deepEqual(loadFor('élastique', undefined), { incrementKg: 0, bodyweight: false, band: true });
  assert.deepEqual(loadFor('élastique', 2.5), { incrementKg: 0, bodyweight: false, band: true });
  const band = { incrementKg: 0, band: true };
  const first = nextTarget(input({ ...band, last: null }));
  assert.equal(first.band, true);
  assert.deepEqual(first.sets[0], { weightKg: null, reps: 8 });
  const harder = nextTarget(input(band));
  assert.equal(harder.action, 'increase');
  assert.equal(harder.reason, 'allTop');
  assert.deepEqual(harder.sets[0], { weightKg: 40, reps: 8 }, 'last resistance kept: the harder band is picked in the session');
  const lighter = nextTarget(input({ ...band, last: { date: '2026-12-10', sets: sets([15, 10]), rating: 4, nextTime: 'alléger' } }));
  assert.deepEqual([lighter.action, lighter.sets[0]], ['deload', { weightKg: 15, reps: 8 }]);
  // Séances notées avant la saisie de la résistance (0 kg) : progression en reps.
  const old = nextTarget(input({ ...band, last: { date: '2026-12-10', sets: sets([0, 12], [0, 12], [0, 12]), rating: 4, nextTime: null } }));
  assert.deepEqual([old.action, old.reason, old.sets[0].reps], ['reps', 'beyondRange', 13]);
});

test('a swapped exercise gets the target of the exercise actually done', () => {
  const workout = { id: 'a', name: 'A', exercises: [{ exerciseId: 'jump-rope', sets: 3, reps: '60 s', restSeconds: 30 }, { exerciseId: 'press', sets: 3, reps: '8-12', restSeconds: 90 }] };
  const swaps = parseSwaps('0:shadow-jump-rope,1:band-chest-press,x:nope,4:');
  assert.deepEqual(swaps, { 0: 'shadow-jump-rope', 1: 'band-chest-press' });
  const done = applySwaps(workout, swaps, (id) => id !== 'shadow-jump-rope');
  assert.deepEqual(done.exercises.map((e) => e.exerciseId), ['jump-rope', 'band-chest-press']);
  assert.equal(workout.exercises[1].exerciseId, 'press');
});
