import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizePlannedLoads, sanitizePlannedReps, withoutWorkout } from './planned-loads';

test('planned loads keep only valid workouts, exercises and kg', () => {
  const planned = sanitizePlannedLoads({
    'base-elastiques/el-fb-a': { 'band-squat': [15, null, 15, null, null], 'band-row': [null, null], 'bad id!': [10] },
    'base-elastiques/el-fb-b': { 'band-press': [-5, 'x', 2000] },
    'not a key': { 'band-squat': [15] },
    'base/a': [12],
  });
  assert.deepEqual(planned, { 'base-elastiques/el-fb-a': { 'band-squat': [15, null, 15] } });
  assert.deepEqual(sanitizePlannedLoads(null), {});
  assert.deepEqual(sanitizePlannedLoads([1, 2]), {});
});

test('planned reps are whole numbers up to 200', () => {
  const planned = sanitizePlannedReps({ 'base-elastiques/el-fb-a': { 'band-squat': [12, 10.5, 250, 0, 15] } });
  assert.deepEqual(planned, { 'base-elastiques/el-fb-a': { 'band-squat': [12, null, null, null, 15] } });
});

test('planned loads of a workout are dropped once it is done', () => {
  const planned = { 'base-elastiques/a': { squat: [15] }, 'base-elastiques/b': { row: [10] } };
  assert.deepEqual(withoutWorkout(planned, 'base-elastiques/a'), { 'base-elastiques/b': { row: [10] } });
  assert.deepEqual(withoutWorkout(planned, 'nope/x'), planned);
});
