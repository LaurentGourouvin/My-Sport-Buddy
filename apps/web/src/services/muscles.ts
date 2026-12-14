/**
 * Correspondance entre nos muscles (français, cf. domaine API) et les zones du schéma
 * anatomique `body-highlighter` (MIT, https://github.com/lahaxearnaud/body-highlighter).
 */
export const MUSCLE_TO_BODY_PARTS: Record<string, string[]> = {
  pectoraux: ['chest'],
  'haut du dos': ['upper-back', 'trapezius'],
  'grand dorsal': ['upper-back'],
  'deltoïdes antérieurs': ['front-deltoids'],
  'deltoïdes latéraux': ['front-deltoids', 'back-deltoids'],
  'deltoïdes postérieurs': ['back-deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  'avant-bras': ['forearm'],
  quadriceps: ['quadriceps'],
  'ischio-jambiers': ['hamstring'],
  fessiers: ['gluteal'],
  mollets: ['calves', 'left-soleus', 'right-soleus'],
  abdominaux: ['abs'],
  obliques: ['obliques'],
  lombaires: ['lower-back'],
  adducteurs: ['adductor'],
  'système cardio-vasculaire': [],
};

export const toBodyParts = (muscles: string[]) => [...new Set(muscles.flatMap((m) => MUSCLE_TO_BODY_PARTS[m] ?? []))];
