import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReminderService } from './reminder.service';
import { PushMessage, PushResult, PushSender, PushSubscriptionRecord, PushSubscriptionRepository, ReminderProfileRepository } from '../domain/reminder';
import { WorkoutLog, WorkoutLogRepository } from '../domain/progress';
import { UserProfile } from '../domain/user';

const NOW = new Date('2026-12-14T16:00:00Z'); // lundi 17:00 à Paris

function setup(opts: { profile?: Partial<UserProfile>; logs?: Partial<WorkoutLog>[]; result?: PushResult } = {}) {
  const profile = {
    email: 'a@b.c', trainingDays: [0], dayPlan: {}, firstName: 'Laurent',
    reminderTime: '16:45', timeZone: 'Europe/Paris', lastReminderOn: null, ...opts.profile,
  } as UserProfile;
  const subs: PushSubscriptionRecord[] = [{ endpoint: 'https://push/1', userEmail: 'a@b.c', p256dh: 'k', auth: 'x', locale: 'fr' }];
  const sent: PushMessage[] = [];
  const sender: PushSender = {
    enabled: true, publicKey: 'pub',
    send: async (_s, m) => { sent.push(m); return opts.result ?? 'sent'; },
  };
  const subRepo: PushSubscriptionRepository = {
    findByUser: async (e) => subs.filter((s) => s.userEmail === e),
    save: async (s) => { subs.push(s); },
    delete: async (endpoint) => { subs.splice(subs.findIndex((s) => s.endpoint === endpoint), 1); },
  };
  const profiles: ReminderProfileRepository = {
    findWithReminders: async () => [profile],
    markReminded: async (_e, date) => { profile.lastReminderOn = date; },
  };
  const logs = { findByUser: async () => (opts.logs ?? []) as WorkoutLog[] } as unknown as WorkoutLogRepository;
  return { service: new ReminderService(sender, subRepo, profiles, logs), sent, subs, profile };
}

test('tick sends one reminder on a training day, then not again the same day', async () => {
  const { service, sent, profile } = setup();
  await service.tick(NOW);
  await service.tick(new Date(NOW.getTime() + 60_000));
  assert.equal(sent.length, 1);
  assert.match(sent[0].body, /^Laurent, /);
  assert.equal(profile.lastReminderOn, '2026-12-14');
});

test('tick stays quiet on rest days and when the session is already done', async () => {
  const rest = setup({ profile: { trainingDays: [2] } });
  await rest.service.tick(NOW);
  assert.equal(rest.sent.length, 0);
  const done = setup({ logs: [{ date: '2026-12-14' }] });
  await done.service.tick(NOW);
  assert.equal(done.sent.length, 0);
});

test('a subscription the push service reports as gone is removed', async () => {
  const { service, subs } = setup({ result: 'gone' });
  assert.deepEqual(await service.sendTest('a@b.c'), { sent: 0 });
  assert.equal(subs.length, 0);
});
