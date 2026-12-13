import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BodyService } from './body.service';
import { BodyMeasurement, BodyMeasurementRepository, PhotoStorage, ProgressPhoto, ProgressPhotoRepository } from '../domain/body';
import { WeightRepository } from '../domain/progress';

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);

function setup() {
  const rows: BodyMeasurement[] = [];
  const photos: ProgressPhoto[] = [];
  const files = new Map<string, Buffer>();
  const measurements: BodyMeasurementRepository = {
    findByUser: async (e) => rows.filter((r) => r.userEmail === e),
    findByDate: async (e, d) => rows.find((r) => r.userEmail === e && r.date === d) ?? null,
    save: async (m) => {
      const saved = { ...m, id: m.id ?? `m${rows.length}` };
      rows.splice(0, rows.length, ...rows.filter((r) => r.id !== saved.id), saved);
      return saved;
    },
    delete: async (e, id) => {
      const i = rows.findIndex((r) => r.userEmail === e && r.id === id);
      if (i >= 0) rows.splice(i, 1);
      return i >= 0;
    },
  };
  const photoRepo: ProgressPhotoRepository = {
    findByUser: async (e) => photos.filter((p) => p.userEmail === e),
    findOne: async (e, id) => photos.find((p) => p.userEmail === e && p.id === id) ?? null,
    save: async (p) => { photos.push(p); return p; },
    delete: async (e, id) => { photos.splice(photos.findIndex((p) => p.userEmail === e && p.id === id), 1); },
  };
  const storage: PhotoStorage = {
    write: async (name, data) => { files.set(name, data); },
    read: async (name) => files.get(name) as Buffer,
    remove: async (name) => { files.delete(name); },
  };
  const weights = { findByUser: async () => [{ userEmail: 'a', date: '2026-12-13', weightKg: 71 }] } as unknown as WeightRepository;
  return { service: new BodyService(measurements, photoRepo, storage, weights), rows, files };
}

test('measurements of the same day are merged, unknown keys dropped', async () => {
  const { service, rows } = setup();
  await service.saveMeasurements('a', '2026-12-13', { arm: 34, waist: 80 });
  await service.saveMeasurements('a', '2026-12-13', { arm: 34.5, evil: 3 });
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].values, { arm: 34.5, waist: 80 });
  await assert.rejects(service.saveMeasurements('a', '2026-12-13', { evil: 3 }), /No measurement/);
});

test('photos: only real images, never served to another user, file removed on delete', async () => {
  const { service, files } = setup();
  await assert.rejects(service.addPhoto('a', '2026-12-13', 'front', Buffer.from('<svg onload="x"></svg>    ')), /Unsupported/);
  const view = await service.addPhoto('a', '2026-12-13', 'front', JPEG);
  assert.deepEqual(Object.keys(view).sort(), ['date', 'id', 'pose']);
  assert.equal((await service.photoFile('a', view.id)).contentType, 'image/jpeg');
  await assert.rejects(service.photoFile('intruder', view.id), /Not Found/);
  await assert.rejects(service.deletePhoto('intruder', view.id), /Not Found/);
  await service.deletePhoto('a', view.id);
  assert.equal(files.size, 0);
});

test('compare defaults to first vs latest month and hides file names', async () => {
  const { service } = setup();
  assert.equal(await service.compare('a'), null);
  await service.saveMeasurements('a', '2026-12-13', { arm: 34 });
  await service.addPhoto('a', '2026-12-13', 'front', JPEG);
  await service.saveMeasurements('a', '2027-02-10', { arm: 35 });
  const c = await service.compare('a');
  assert.equal(c?.from, '2026-12');
  assert.equal(c?.to, '2027-02');
  assert.deepEqual(c?.weight, { before: 71, after: null, delta: null });
  assert.equal(c?.measurements[0].delta, 1);
  assert.equal(c?.photos[0].before && 'fileName' in c.photos[0].before, false);
});
