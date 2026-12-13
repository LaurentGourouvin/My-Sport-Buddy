import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BodyMeasurement, bodyMonths, cleanMeasurements, compareMonths, defaultComparisonMonths, detectImageType, monthMeasurements, monthPhotos,
} from './body';

const m = (date: string, values: BodyMeasurement['values']): BodyMeasurement => ({ userEmail: 'a', date, values });
const photo = (id: string, date: string, pose: 'front' | 'side' | 'back') => ({ id, date, pose });

test('cleanMeasurements keeps known, plausible values rounded to the millimetre', () => {
  assert.deepEqual(cleanMeasurements({ arm: 35.27, waist: 5, chest: 'x', hack: 50, thigh: 400, calf: 37 }), { arm: 35.3, calf: 37 });
});

test('detectImageType trusts the bytes, not the announced type', () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(20)]);
  assert.equal(detectImageType(jpeg)?.type, 'image/jpeg');
  assert.equal(detectImageType(png)?.ext, 'png');
  assert.equal(detectImageType(webp)?.type, 'image/webp');
  assert.equal(detectImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8])), null);
});

test('bodyMonths lists months with data, most recent first', () => {
  assert.deepEqual(bodyMonths([m('2026-12-01', {}), m('2027-02-03', {})], [photo('p', '2027-01-10', 'front')]), ['2027-02', '2027-01', '2026-12']);
});

test('monthMeasurements merges the entries of the month, latest wins', () => {
  const all = [m('2026-12-02', { arm: 34, waist: 80 }), m('2026-12-20', { arm: 34.5 }), m('2027-01-05', { arm: 36 })];
  assert.deepEqual(monthMeasurements(all, '2026-12'), { arm: 34.5, waist: 80 });
});

test('monthPhotos keeps the latest photo of each pose', () => {
  const byPose = monthPhotos([photo('a', '2026-12-20', 'front'), photo('b', '2026-12-02', 'front'), photo('c', '2026-12-05', 'back')], '2026-12');
  assert.equal(byPose.front?.id, 'a');
  assert.equal(byPose.back?.id, 'c');
  assert.equal(byPose.side, undefined);
});

test('compareMonths gives deltas for measurements and average weight', () => {
  const c = compareMonths(
    {
      measurements: [m('2026-12-13', { arm: 34, waist: 80 }), m('2027-03-10', { arm: 36.5, chest: 98 })],
      photos: [photo('a', '2026-12-13', 'front'), photo('b', '2027-03-10', 'front')],
      weights: [{ date: '2026-12-13', weightKg: 71 }, { date: '2026-12-20', weightKg: 72 }, { date: '2027-03-10', weightKg: 75 }],
    },
    '2026-12',
    '2027-03',
  );
  assert.deepEqual(c.weight, { before: 71.5, after: 75, delta: 3.5 });
  assert.deepEqual(c.measurements, [
    { key: 'chest', before: null, after: 98, delta: null },
    { key: 'arm', before: 34, after: 36.5, delta: 2.5 },
    { key: 'waist', before: 80, after: null, delta: null },
  ]);
  assert.deepEqual(c.photos.map((p) => [p.pose, p.before?.id ?? null, p.after?.id ?? null]), [['front', 'a', 'b'], ['side', null, null], ['back', null, null]]);
});

test('defaultComparisonMonths compares the oldest month to the latest', () => {
  assert.deepEqual(defaultComparisonMonths(['2027-03', '2027-01', '2026-12']), { from: '2026-12', to: '2027-03' });
  assert.equal(defaultComparisonMonths([]), null);
});
