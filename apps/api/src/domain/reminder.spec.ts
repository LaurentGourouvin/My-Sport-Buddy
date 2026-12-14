import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTrainingDay, localClock, reminderMessage, reminderSlot } from './reminder';

// 2026-12-14 est un lundi ; 16:00 UTC = 17:00 à Paris (hiver).
const MONDAY_17H_PARIS = new Date('2026-12-14T16:00:00Z');

test('localClock gives the local date, weekday (monday = 0) and minutes', () => {
  assert.deepEqual(localClock(MONDAY_17H_PARIS, 'Europe/Paris'), { date: '2026-12-14', weekday: 0, minutes: 17 * 60 });
  // Même instant, déjà mardi à Tokyo (01:00).
  assert.deepEqual(localClock(MONDAY_17H_PARIS, 'Asia/Tokyo'), { date: '2026-12-15', weekday: 1, minutes: 60 });
});

test('reminderSlot fires once, after the chosen time, within the window', () => {
  const base = { reminderTime: '16:30', timeZone: 'Europe/Paris', lastReminderOn: null };
  assert.equal(reminderSlot(base, MONDAY_17H_PARIS)?.date, '2026-12-14');
  assert.equal(reminderSlot({ ...base, reminderTime: '17:30' }, MONDAY_17H_PARIS), null, 'not yet');
  assert.equal(reminderSlot({ ...base, reminderTime: '13:00' }, MONDAY_17H_PARIS), null, 'too late (server was down)');
  assert.equal(reminderSlot({ ...base, lastReminderOn: '2026-12-14' }, MONDAY_17H_PARIS), null, 'already handled');
  assert.equal(reminderSlot({ ...base, reminderTime: null }, MONDAY_17H_PARIS), null, 'switched off');
  assert.equal(reminderSlot({ ...base, timeZone: 'Not/AZone' }, MONDAY_17H_PARIS)?.date, '2026-12-14', 'falls back to Paris');
});

test('isTrainingDay: day override wins, then the chosen weekdays', () => {
  const clock = localClock(MONDAY_17H_PARIS, 'Europe/Paris');
  assert.equal(isTrainingDay({ trainingDays: [0, 2, 4], dayPlan: {} }, clock), true);
  assert.equal(isTrainingDay({ trainingDays: [1, 3], dayPlan: {} }, clock), false);
  assert.equal(isTrainingDay({ trainingDays: [0], dayPlan: { '2026-12-14': ['rest'] } }, clock), false);
  assert.equal(isTrainingDay({ trainingDays: [], dayPlan: { '2026-12-14': ['base/a'] } }, clock), true);
});

test('reminderMessage is translated and uses the first name when known', () => {
  const fr = reminderMessage('fr', 'Laurent', '2026-12-14');
  assert.match(fr.body, /^Laurent, /);
  const en = reminderMessage('en', null, '2026-12-14');
  assert.equal(en.title, 'Training day');
  assert.match(en.body, /^[A-Z]/);
  assert.ok(!en.body.includes('{prenom}'));
});
