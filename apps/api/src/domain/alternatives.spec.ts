import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alternativesFor, similarity } from './alternatives';
import { Gear, Muscle as M } from './exercise';
import { EXERCISES } from '../infrastructure/data/exercises.data';

const ex = (id: string, primaryMuscles: M[], secondaryMuscles: M[] = [], gear: Gear = 'equipment') => ({ id, primaryMuscles, secondaryMuscles, gear });

test('similarity needs a shared primary muscle and stays within cardio, strength or stretching', () => {
  const press = ex('press', [M.Chest], [M.Triceps]);
  assert.equal(similarity(press, press), 0);
  assert.equal(similarity(press, ex('curl', [M.Biceps])), 0);
  assert.equal(similarity(ex('rope', [M.Calves, M.Cardio]), ex('calf', [M.Calves])), 0);
  // Un étirement ne remplace qu'un étirement.
  const stretch = { ...ex('calf-stretch', [M.Calves], [], 'none'), discipline: 'étirement' as const };
  assert.equal(similarity(stretch, ex('calf', [M.Calves])), 0);
  assert.equal(similarity(ex('calf', [M.Calves]), stretch), 0);
  assert.ok(similarity(stretch, { ...ex('deep-squat', [M.Calves, M.Glutes], [], 'none'), discipline: 'étirement' }) > 0);
  assert.ok(similarity(press, ex('push-up', [M.Chest, M.Triceps], [], 'none')) > similarity(press, ex('dip', [M.Triceps, M.Chest, M.FrontDelts])));
});

test('the main muscle (listed first) weighs more than a side one', () => {
  const legPress = ex('leg-press', [M.Quads, M.Glutes], [M.Hamstrings]);
  assert.ok(similarity(legPress, ex('squat', [M.Quads, M.Glutes])) > similarity(legPress, ex('superman', [M.LowerBack, M.Glutes])));
});

test('alternatives are ranked and capped per kind of gear', () => {
  const target = ex('press', [M.Chest]);
  const catalog = [
    target,
    ...['a', 'b', 'c'].map((id) => ex(id, [M.Chest], [], 'band')),
    ex('push-up', [M.Chest, M.Triceps], [], 'none'),
    ex('curl', [M.Biceps], [], 'none'),
  ];
  assert.deepEqual(alternativesFor(target, catalog, 2), ['a', 'b', 'push-up']);
});

test('every exercise of the catalog gets valid alternatives', () => {
  const byId = new Map(EXERCISES.map((e) => [e.id, e]));
  for (const e of EXERCISES) {
    assert.ok(e.alternatives.length > 0, `${e.id} has no alternative`);
    assert.ok(!e.alternatives.includes(e.id), e.id);
    for (const id of e.alternatives) assert.ok(byId.has(id), `${e.id} -> ${id}`);
  }
});

test('a jump rope can be swapped for a no-equipment exercise', () => {
  const rope = EXERCISES.find((e) => e.id === 'jump-rope')!;
  const free = rope.alternatives.filter((id) => EXERCISES.find((e) => e.id === id)?.gear === 'none');
  assert.ok(free.includes('shadow-jump-rope') && free.includes('jumping-jack'), free.join());
});
