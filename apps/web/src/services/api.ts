import { currentLocale } from '../i18n';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Appel à l'API : cookie de session, JSON (ou formulaire multipart pour un fichier), et langue courante pour les contenus traduits. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  // FormData : le navigateur pose lui-même le Content-Type (avec la frontière multipart).
  const contentType: Record<string, string> = init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' };
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: { ...contentType, 'Accept-Language': currentLocale(), ...init.headers },
  });
  if (!res.ok) throw new ApiError(res.status, await res.text());
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
