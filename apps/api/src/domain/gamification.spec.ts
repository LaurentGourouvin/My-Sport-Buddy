import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeGamification, GamificationInput, levelOf, monthlyWrapped, rewardFor, xpForLevel } from './gamification';
import { WorkoutLog } from './progress';

const set = (exerciseId: string, weightKg: number, reps = 10) => ({ exerciseId, setIndex: 0, reps, weightKg });
let n = 0;
const log = (date: string, sets = [set('leg-press', 100)]): WorkoutLog => ({ id: `l${++n}`, userEmail: 'a', date, workoutId: 'base/a', sets });
const profile = { trainingDays: [0, 2], targetWeightKg: 80, nutritionGoal: 'bulk' as const };
/** Les logs arrivent du plus récent au plus ancien, comme depuis la base. */
const input = (logs: WorkoutLog[], today: string, extra: Partial<GamificationInput> = {}): GamificationInput =>
  ({ logs: [...logs].reverse(), weights: [], profile, today, ...extra });

test('levels need 100 more XP each time', () => {
  assert.deepEqual([1, 2, 3, 4].map(xpForLevel), [0, 100, 300, 600]);
  assert.deepEqual(levelOf(0), { level: 1, levelXp: 0, levelSpan: 100 });
  assert.deepEqual(levelOf(350), { level: 3, levelXp: 50, levelSpan: 300 });
});

test('session XP: base, tonnage (capped), real records and full-week bonus', () => {
  // 2026-12-07 lundi, 12-09 mercredi : 2 séances = semaine complète (2 jours prévus).
  const a = log('2026-12-07', [set('leg-press', 100)]); // 1 000 kg, première fois : pas un record
  const b = log('2026-12-09', [set('leg-press', 120), set('lat-pulldown', 60)]); // record leg-press
  const i = input([a, b], '2026-12-10');
  assert.deepEqual(rewardFor(i, a.id!)!.breakdown, { session: 50, tonnage: 5, records: 0, fullWeek: 0 });
  const rb = rewardFor(i, b.id!)!;
  assert.deepEqual(rb.breakdown, { session: 50, tonnage: 5, records: 25, fullWeek: 100 });
  assert.equal(rb.level, 2); // 55 + 180 = 235 XP
  assert.equal(rb.levelUp, true);
  assert.ok(rewardFor(i, a.id!)!.badges.includes('first-session'));
  assert.ok(rb.badges.includes('first-record'));
});

test('weekly streak counts consecutive full weeks; the current week does not break it', () => {
  const logs = [
    log('2026-11-23'), log('2026-11-25'), // semaine complète
    log('2026-11-30'), log('2026-12-02'), // complète
    log('2026-12-07'), // incomplète
    log('2026-12-14'), log('2026-12-16'), // complète
    log('2026-12-21'), // semaine en cours, pas finie
  ];
  const g = computeGamification(input(logs, '2026-12-22'));
  assert.equal(g.streakWeeks, 1);
  assert.equal(g.bestStreak, 2);
  assert.deepEqual(g.week, { done: 1, target: 2 });
});

test('badges carry their progress when locked', () => {
  const g = computeGamification(input([log('2026-12-07')], '2026-12-08'));
  const ten = g.badges.find((b) => b.id === 'sessions-10')!;
  assert.deepEqual([ten.earnedOn, ten.progress, ten.target], [null, 1, 10]);
  assert.equal(g.badges.find((b) => b.id === 'first-session')!.earnedOn, '2026-12-07');
});

test('target weight only counts when crossed', () => {
  const weights = [{ userEmail: 'a', date: '2026-12-01', weightKg: 74 }, { userEmail: 'a', date: '2026-12-20', weightKg: 80.2 }];
  const g = computeGamification(input([], '2026-12-21', { weights }));
  assert.equal(g.badges.find((b) => b.id === 'target-weight')!.earnedOn, '2026-12-20');
  assert.equal(g.xp, 20); // deux pesées, deux semaines différentes
  const already = computeGamification(input([], '2026-12-21', { weights: [weights[1]] }));
  assert.equal(already.badges.find((b) => b.id === 'target-weight')!.earnedOn, null);
});

test('monthly challenge follows the weekly rhythm and recent tonnage', () => {
  const nov = [log('2026-11-02', [set('leg-press', 100, 30)]), log('2026-11-04', [set('leg-press', 100, 30)])]; // 3 000 kg chacune
  const g = computeGamification(input([...nov, log('2026-12-02')], '2026-12-10'));
  assert.deepEqual(g.challenge.sessions, { done: 1, target: 9 }); // 31/7 × 2
  assert.deepEqual(g.challenge.tonnage, { done: 1000, target: 28000 }); // 3 000 × 9 × 1,05
});

test('monthly wrapped: totals, favourite exercise, best session, records and comparison', () => {
  const logs = [
    log('2026-11-10', [set('leg-press', 100)]),
    log('2026-12-01', [set('leg-press', 110), set('leg-press', 110), set('leg-press', 110), set('lat-pulldown', 50)]),
    log('2026-12-03', [set('lat-pulldown', 55)]),
  ];
  logs[1].durationSeconds = 3000;
  const w = monthlyWrapped(input(logs, '2026-12-10'), '2026-12');
  assert.equal(w.sessions, 2);
  assert.equal(w.volumeKg, 3300 + 500 + 550);
  assert.equal(w.durationSeconds, 3000);
  assert.deepEqual(w.favoriteExercise, { exerciseId: 'leg-press', sets: 3 });
  assert.equal(w.bestSession!.logId, logs[1].id);
  assert.deepEqual(w.records.map((r) => [r.exerciseId, r.weightKg, r.previousKg]), [['leg-press', 110, 100], ['lat-pulldown', 55, 50]]);
  assert.deepEqual(w.previous, { sessions: 1, volumeKg: 1000 });
  assert.ok(w.xp > 0);
});
