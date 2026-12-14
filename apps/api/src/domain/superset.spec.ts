import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exerciseBlocks, normalizeSupersets } from './superset';

const pe = (exerciseId: string, supersetNext?: boolean) => ({ exerciseId, sets: 3, reps: '10', restSeconds: 90, supersetNext });

test('exercises without links stay on their own', () => {
  assert.deepEqual(exerciseBlocks([pe('a'), pe('b'), pe('c')]), [[0], [1], [2]]);
});

test('linked exercises form doublesets and trisets', () => {
  assert.deepEqual(exerciseBlocks([pe('a', true), pe('b'), pe('c', true), pe('d', true), pe('e'), pe('f')]), [[0, 1], [2, 3, 4], [5]]);
});

test('a chain longer than three is cut, and a link on the last exercise is ignored', () => {
  assert.deepEqual(exerciseBlocks([pe('a', true), pe('b', true), pe('c', true), pe('d', true), pe('e', true)]), [[0, 1, 2], [3, 4]]);
});

test('normalizeSupersets keeps only the links that are played', () => {
  const workout = { id: 'w', name: 'W', exercises: [pe('a', true), pe('b', true), pe('c', true), pe('d'), pe('e', true)] };
  assert.deepEqual(
    normalizeSupersets(workout).exercises.map((e) => e.supersetNext ?? false),
    [true, true, false, false, false],
  );
});

test('catalogue supersets are played as written (2 or 3 exercises, no dangling link)', async () => {
  const { PROGRAM_TEMPLATES } = await import('../infrastructure/data/program-templates.data');
  for (const workout of PROGRAM_TEMPLATES.flatMap((t) => t.workouts)) {
    assert.deepEqual(normalizeSupersets(workout), workout, workout.name);
  }
});
