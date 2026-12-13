import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  BODY_MEASUREMENT_REPOSITORY, BodyMeasurement, BodyMeasurementRepository, bodyMonths, cleanMeasurements, compareMonths, defaultComparisonMonths,
  detectImageType, mergeMeasurements, PHOTO_STORAGE, PhotoPose, PhotoStorage, PROGRESS_PHOTO_REPOSITORY, ProgressPhoto, ProgressPhotoRepository,
} from '../domain/body';
import { WEIGHT_REPOSITORY, WeightRepository } from '../domain/progress';

/** Ce que le client voit d'une photo : jamais le nom du fichier sur le disque. */
export type PhotoView = Pick<ProgressPhoto, 'id' | 'date' | 'pose'>;
const toView = ({ id, date, pose }: ProgressPhoto): PhotoView => ({ id, date, pose });

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

@Injectable()
export class BodyService {
  constructor(
    @Inject(BODY_MEASUREMENT_REPOSITORY) private readonly measurements: BodyMeasurementRepository,
    @Inject(PROGRESS_PHOTO_REPOSITORY) private readonly photos: ProgressPhotoRepository,
    @Inject(PHOTO_STORAGE) private readonly storage: PhotoStorage,
    @Inject(WEIGHT_REPOSITORY) private readonly weights: WeightRepository,
  ) {}

  /** Tout le suivi du corps : mensurations, photos et mois disponibles pour la comparaison. */
  async overview(email: string) {
    const [measurements, photos] = await Promise.all([this.measurements.findByUser(email), this.photos.findByUser(email)]);
    return { measurements, photos: photos.map(toView), months: bodyMonths(measurements, photos) };
  }

  /** Enregistre les mensurations du jour, fusionnées avec une saisie déjà faite ce jour-là. */
  async saveMeasurements(email: string, date: string, values: Record<string, unknown>): Promise<BodyMeasurement> {
    const clean = cleanMeasurements(values);
    if (Object.keys(clean).length === 0) throw new BadRequestException('No measurement');
    const existing = await this.measurements.findByDate(email, date);
    return this.measurements.save({ ...existing, userEmail: email, date, values: mergeMeasurements(existing?.values ?? {}, clean) });
  }

  async deleteMeasurement(email: string, id: string): Promise<void> {
    if (!(await this.measurements.delete(email, id))) throw new NotFoundException();
  }

  async addPhoto(email: string, date: string, pose: PhotoPose, data: Buffer | undefined): Promise<PhotoView> {
    if (!data?.length) throw new BadRequestException('Missing photo');
    if (data.length > MAX_PHOTO_BYTES) throw new BadRequestException('Photo too large');
    const image = detectImageType(data);
    if (!image) throw new BadRequestException('Unsupported image type');
    const id = randomUUID();
    const fileName = `${id}.${image.ext}`;
    await this.storage.write(fileName, data);
    try {
      return toView(await this.photos.save({ id, userEmail: email, date, pose, fileName, contentType: image.type, sizeBytes: data.length }));
    } catch (error) {
      await this.storage.remove(fileName); // pas de fichier orphelin si la base refuse
      throw error;
    }
  }

  /** Fichier d'une photo, seulement pour son propriétaire (404 sinon : on ne révèle pas qu'elle existe). */
  async photoFile(email: string, id: string): Promise<{ data: Buffer; contentType: string }> {
    const photo = await this.photos.findOne(email, id);
    if (!photo) throw new NotFoundException();
    return { data: await this.storage.read(photo.fileName), contentType: photo.contentType };
  }

  async deletePhoto(email: string, id: string): Promise<void> {
    const photo = await this.photos.findOne(email, id);
    if (!photo) throw new NotFoundException();
    await this.photos.delete(email, id);
    await this.storage.remove(photo.fileName);
  }

  /** Avant / après entre deux mois (par défaut : le premier mois suivi face au dernier). */
  async compare(email: string, from?: string, to?: string) {
    const [measurements, photos, weights] = await Promise.all([
      this.measurements.findByUser(email), this.photos.findByUser(email), this.weights.findByUser(email),
    ]);
    const fallback = defaultComparisonMonths(bodyMonths(measurements, photos));
    const [a, b] = [from ?? fallback?.from, to ?? fallback?.to];
    if (!a || !b) return null;
    const comparison = compareMonths({ measurements, photos, weights }, a, b);
    return {
      ...comparison,
      photos: comparison.photos.map((p) => ({ pose: p.pose, before: p.before && toView(p.before), after: p.after && toView(p.after) })),
    };
  }
}
