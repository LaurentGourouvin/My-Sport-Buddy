export type PhaseGoal = 'reprise' | 'hypertrophie' | 'endurance';

export interface ProgramExercise {
  exerciseId: string;
  sets: number;
  /** ex. "8-12" ou "20 min" */
  reps: string;
  restSeconds: number;
  /** Repetitions In Reserve : reps qu'il resterait en fin de série. */
  rir?: number;
  note?: string;
}

export interface Workout {
  id: string;
  name: string;
  exercises: ProgramExercise[];
}

export interface Phase {
  id: string;
  name: string;
  goal: PhaseGoal;
  startMonth: number;
  endMonth: number;
  sessionsPerWeek: number;
  summary: string;
  progression: string;
  workouts: Workout[];
}

/** Phase courante à partir de la date de début du programme (mois 1 = premier mois). */
export function currentPhase(phases: Phase[], startDate: Date, today = new Date()): Phase {
  const months =
    (today.getFullYear() - startDate.getFullYear()) * 12 + (today.getMonth() - startDate.getMonth()) + 1;
  const month = Math.min(Math.max(months, 1), 12);
  return phases.find((p) => month >= p.startMonth && month <= p.endMonth) ?? phases[phases.length - 1];
}

export type TemplateGoal = 'prise de muscle' | 'force' | 'perte de poids' | 'remise en forme' | 'crossfit' | 'course' | 'vélo';
export type TemplateLevel = 'débutant' | 'intermédiaire';
export type TemplateLocation = 'salle' | 'maison' | 'extérieur';

/** Programme « prêt à l'emploi » du catalogue, copiable en programme perso. */
export interface ProgramTemplate {
  id: string;
  name: string;
  goal: TemplateGoal;
  level: TemplateLevel;
  location: TemplateLocation;
  sessionsPerWeek: number;
  durationWeeks: number;
  summary: string;
  tips: string[];
  workouts: Workout[];
}
