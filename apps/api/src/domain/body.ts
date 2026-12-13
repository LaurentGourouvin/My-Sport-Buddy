import { WeightEntry } from './progress';

/** Mensurations suivies, en cm. L'ordre est celui de l'affichage (de haut en bas). */
export const MEASUREMENT_KEYS = ['neck', 'shoulders', 'chest', 'arm', 'forearm', 'waist', 'hips', 'thigh', 'calf'] as const;
export type MeasurementKey = (typeof MEASUREMENT_KEYS)[number];
export type MeasurementValues = Partial<Record<MeasurementKey, number>>;

/** Prises de vue des photos de progression : toujours les mêmes, pour pouvoir comparer. */
export const PHOTO_POSES = ['front', 'side', 'back'] as const;
export type PhotoPose = (typeof PHOTO_POSES)[number];

export interface BodyMeasurement {
  id?: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  values: MeasurementValues;
}

export interface ProgressPhoto {
  id: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  pose: PhotoPose;
  /** Nom du fichier dans le dossier des photos (jamais exposé au client). */
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface BodyMeasurementRepository {
  findByUser(userEmail: string): Promise<BodyMeasurement[]>;
  findByDate(userEmail: string, date: string): Promise<BodyMeasurement | null>;
  save(entry: BodyMeasurement): Promise<BodyMeasurement>;
  delete(userEmail: string, id: string): Promise<boolean>;
}
export const BODY_MEASUREMENT_REPOSITORY = Symbol('BODY_MEASUREMENT_REPOSITORY');

export interface ProgressPhotoRepository {
  findByUser(userEmail: string): Promise<ProgressPhoto[]>;
  findOne(userEmail: string, id: string): Promise<ProgressPhoto | null>;
  save(photo: ProgressPhoto): Promise<ProgressPhoto>;
  delete(userEmail: string, id: string): Promise<void>;
}
export const PROGRESS_PHOTO_REPOSITORY = Symbol('PROGRESS_PHOTO_REPOSITORY');

/** Stockage des fichiers photo (disque du serveur, volume Docker). */
export interface PhotoStorage {
  write(fileName: string, data: Buffer): Promise<void>;
  read(fileName: string): Promise<Buffer>;
  remove(fileName: string): Promise<void>;
}
export const PHOTO_STORAGE = Symbol('PHOTO_STORAGE');

const IMAGE_SIGNATURES: { type: string; ext: string; matches: (b: Buffer) => boolean }[] = [
  { type: 'image/jpeg', ext: 'jpg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/png', ext: 'png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: 'image/webp', ext: 'webp', matches: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
];

/** Type réel d'une image d'après ses premiers octets (on ne croit pas le type annoncé par le client). */
export function detectImageType(data: Buffer): { type: string; ext: string } | null {
  const found = IMAGE_SIGNATURES.find((s) => data.length >= 12 && s.matches(data));
  return found ? { type: found.type, ext: found.ext } : null;
}

/** Garde seulement les mensurations connues et plausibles (en cm), arrondies au millimètre. */
export function cleanMeasurements(values: Record<string, unknown>): MeasurementValues {
  const clean: MeasurementValues = {};
  for (const key of MEASUREMENT_KEYS) {
    const v = values[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 10 && v <= 300) clean[key] = Math.round(v * 10) / 10;
  }
  return clean;
}

/** Fusionne une nouvelle saisie dans celle du même jour (une saisie partielle ne doit rien effacer). */
export const mergeMeasurements = (previous: MeasurementValues, next: MeasurementValues): MeasurementValues => ({ ...previous, ...next });

const monthOf = (date: string) => date.slice(0, 7);

/** Mois (YYYY-MM, du plus récent au plus ancien) où il y a au moins une mensuration ou une photo. */
export function bodyMonths(measurements: Pick<BodyMeasurement, 'date'>[], photos: Pick<ProgressPhoto, 'date'>[]): string[] {
  return [...new Set([...measurements, ...photos].map((e) => monthOf(e.date)))].sort((a, b) => b.localeCompare(a));
}

/** Dernière valeur connue de chaque mensuration dans le mois (les saisies du mois se complètent). */
export function monthMeasurements(measurements: BodyMeasurement[], month: string): MeasurementValues {
  return measurements
    .filter((m) => monthOf(m.date) === month)
    .sort((a, b) => a.date.localeCompare(b.date))
    .reduce<MeasurementValues>((acc, m) => mergeMeasurements(acc, m.values), {});
}

/** Dernière photo de chaque pose dans le mois. */
export function monthPhotos<P extends Pick<ProgressPhoto, 'date' | 'pose'>>(photos: P[], month: string): Partial<Record<PhotoPose, P>> {
  const byPose: Partial<Record<PhotoPose, P>> = {};
  for (const p of photos.filter((x) => monthOf(x.date) === month).sort((a, b) => a.date.localeCompare(b.date))) byPose[p.pose] = p;
  return byPose;
}

/** Poids moyen du mois (null sans pesée). */
export function monthAverageWeight(entries: Pick<WeightEntry, 'date' | 'weightKg'>[], month: string): number | null {
  const ws = entries.filter((e) => monthOf(e.date) === month).map((e) => e.weightKg);
  return ws.length ? Math.round((ws.reduce((s, w) => s + w, 0) / ws.length) * 10) / 10 : null;
}

export interface MeasurementDelta {
  key: MeasurementKey;
  before: number | null;
  after: number | null;
  /** Écart en cm, seulement si les deux mois ont une valeur. */
  delta: number | null;
}

export interface BodyComparison<P> {
  from: string;
  to: string;
  weight: { before: number | null; after: number | null; delta: number | null };
  measurements: MeasurementDelta[];
  photos: { pose: PhotoPose; before: P | null; after: P | null }[];
}

const diff = (before: number | null, after: number | null) => (before !== null && after !== null ? Math.round((after - before) * 10) / 10 : null);

/** Avant / après entre deux mois : mensurations, poids moyen et photos de chaque pose. */
export function compareMonths<P extends Pick<ProgressPhoto, 'date' | 'pose'>>(
  input: { measurements: BodyMeasurement[]; photos: P[]; weights: Pick<WeightEntry, 'date' | 'weightKg'>[] },
  from: string,
  to: string,
): BodyComparison<P> {
  const [mBefore, mAfter] = [monthMeasurements(input.measurements, from), monthMeasurements(input.measurements, to)];
  const [pBefore, pAfter] = [monthPhotos(input.photos, from), monthPhotos(input.photos, to)];
  const [wBefore, wAfter] = [monthAverageWeight(input.weights, from), monthAverageWeight(input.weights, to)];
  return {
    from,
    to,
    weight: { before: wBefore, after: wAfter, delta: diff(wBefore, wAfter) },
    measurements: MEASUREMENT_KEYS.filter((key) => mBefore[key] !== undefined || mAfter[key] !== undefined).map((key) => {
      const before = mBefore[key] ?? null;
      const after = mAfter[key] ?? null;
      return { key, before, after, delta: diff(before, after) };
    }),
    photos: PHOTO_POSES.map((pose) => ({ pose, before: pBefore[pose] ?? null, after: pAfter[pose] ?? null })),
  };
}

/** Mois comparés par défaut : le plus ancien avec des données face au plus récent. */
export function defaultComparisonMonths(months: string[]): { from: string; to: string } | null {
  if (months.length === 0) return null;
  return { from: months.at(-1) as string, to: months[0] };
}
