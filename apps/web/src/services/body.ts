import { api } from './api';
import type { BodyComparison, BodyMeasurement, BodyOverview, MeasurementValues, PhotoPose, ProgressPhoto } from './types';

export const fetchBody = () => api<BodyOverview>('/body');
export const fetchComparison = (from?: string, to?: string) => {
  const query = new URLSearchParams(Object.entries({ from, to }).filter((e): e is [string, string] => !!e[1])).toString();
  return api<BodyComparison | null>(query ? `/body/compare?${query}` : '/body/compare');
};
export const saveMeasurements = (date: string, values: MeasurementValues) =>
  api<BodyMeasurement>('/body/measurements', { method: 'POST', body: JSON.stringify({ date, values }) });
export const deleteMeasurement = (id: string) => api<void>(`/body/measurements/${id}`, { method: 'DELETE' });
export const deletePhoto = (id: string) => api<void>(`/body/photos/${id}`, { method: 'DELETE' });

/** Adresse de l'image : l'API vérifie que la photo appartient à l'utilisateur connecté (cookie). */
export const photoUrl = (id: string) => `/api/body/photos/${id}`;

export async function uploadPhoto(date: string, pose: PhotoPose, image: Blob): Promise<ProgressPhoto> {
  const form = new FormData();
  form.append('date', date);
  form.append('pose', pose);
  form.append('photo', image, 'photo.jpg');
  return api<ProgressPhoto>('/body/photos', { method: 'POST', body: form });
}

const MAX_SIDE = 1600;

/**
 * Réduit la photo (1600 px max, JPEG) avant l'envoi : plus léger, et le réencodage retire
 * les métadonnées EXIF (position GPS, appareil). L'orientation EXIF est appliquée par le navigateur.
 */
export async function prepareImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode'))), 'image/jpeg', 0.85),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Écart affiché avec son signe (+1,5 / −0,5). */
export function signed(n: number, format: (v: number) => string): string {
  if (n > 0) return `+${format(n)}`;
  if (n < 0) return `−${format(-n)}`;
  return format(0);
}
