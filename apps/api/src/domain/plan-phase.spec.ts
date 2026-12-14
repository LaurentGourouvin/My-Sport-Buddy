import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planStartDate, sanitizePlanStartDates, startDateForPhase, withPlanStart } from './plan-phase';
import { currentPhase, planPhases } from './program';
import { BANDS_PLAN_ID, BASE_PROGRAM_ID } from './schedule';
import { PHASES } from '../infrastructure/data/programs.data';

test('plan start dates keep only built-in plans with valid dates', () => {
  assert.deepEqual(
    sanitizePlanStartDates({ [BASE_PROGRAM_ID]: '2026-11-14', [BANDS_PLAN_ID]: 'demain', 'my-program': '2026-11-14' }),
    { [BASE_PROGRAM_ID]: '2026-11-14' },
  );
  assert.deepEqual(sanitizePlanStartDates(null), {});
  assert.deepEqual(sanitizePlanStartDates(['2026-11-14']), {});
});

test('a plan starts on its own date, else on the program start date', () => {
  const profile = { programStartDate: '2026-12-13', planStartDates: { [BASE_PROGRAM_ID]: '2026-11-14' } };
  assert.equal(planStartDate(profile, BASE_PROGRAM_ID), '2026-11-14');
  assert.equal(planStartDate(profile, BANDS_PLAN_ID), '2026-12-13');
});

test('starting a phase today moves the plan start back by its first month', () => {
  assert.equal(startDateForPhase({ startMonth: 1 }, '2026-12-14'), '2026-12-14');
  assert.equal(startDateForPhase({ startMonth: 2 }, '2026-12-14'), '2026-11-14');
  assert.equal(startDateForPhase({ startMonth: 5 }, '2027-02-10'), '2026-10-10');
  // Jour ramené au dernier jour du mois.
  assert.equal(startDateForPhase({ startMonth: 2 }, '2027-03-31'), '2027-02-28');
});

test('skipping to the next phase makes it the current one, and later phases follow', () => {
  for (const planId of [BASE_PROGRAM_ID, BANDS_PLAN_ID]) {
    const phases = planPhases(PHASES, planId);
    for (const phase of phases) {
      const start = startDateForPhase(phase, '2026-12-31');
      assert.equal(currentPhase(phases, new Date(start), new Date('2026-12-31')).id, phase.id);
    }
    const start = startDateForPhase(phases[1], '2026-12-14');
    assert.equal(currentPhase(phases, new Date(start), new Date('2027-03-20')).id, phases[2].id);
  }
});

test('a plan start equal to the program start date is not kept', () => {
  const profile = { programStartDate: '2026-12-13', planStartDates: { [BASE_PROGRAM_ID]: '2026-11-14', [BANDS_PLAN_ID]: '2026-10-01' } };
  assert.deepEqual(withPlanStart(profile, BASE_PROGRAM_ID, '2026-12-13'), { [BANDS_PLAN_ID]: '2026-10-01' });
  assert.deepEqual(withPlanStart(profile, BASE_PROGRAM_ID, '2026-09-13'), { [BANDS_PLAN_ID]: '2026-10-01', [BASE_PROGRAM_ID]: '2026-09-13' });
});
