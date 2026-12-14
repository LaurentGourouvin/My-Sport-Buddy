import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CUSTOM_PROGRAM_REPOSITORY, CustomProgramRepository } from '../domain/custom-program';
import { Locale } from '../domain/locale';
import { DEFAULT_TIME_ZONE, isValidTimeZone } from '../domain/reminder';
import { sanitizePlannedLoads, sanitizePlannedReps, withoutWorkout } from '../domain/planned-loads';
import { planStartDate, sanitizePlanStartDates, startDateForPhase, withPlanStart } from '../domain/plan-phase';
import { currentPhase, Phase, planPhases } from '../domain/program';
import { sanitizeIncrements } from '../domain/progression';
import { alignSchedule, BASE_PROGRAM_ID, BUILT_IN_PLAN_IDS, isBuiltInPlan, sanitizeDayPlan, sanitizeProgramIds, sanitizeWeekPlan } from '../domain/schedule';
import { USER_PROFILE_REPOSITORY, UserProfile, UserProfileRepository } from '../domain/user';
import { contentFor } from '../infrastructure/data/content';

const today = () => new Date().toISOString().slice(0, 10);

@Injectable()
export class ProfileService {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY) private readonly profiles: UserProfileRepository,
    @Inject(CUSTOM_PROGRAM_REPOSITORY) private readonly programs: CustomProgramRepository,
  ) {}

  async get(email: string): Promise<UserProfile> {
    const profile = await this.profiles.findByEmail(email);
    return {
      email,
      heightCm: null,
      birthYear: null,
      sex: 'male',
      programStartDate: today(),
      targetWeightKg: 80,
      programIds: [BASE_PROGRAM_ID],
      trainingDays: [0, 2, 4],
      firstName: null,
      activityLevel: 'moderate',
      nutritionGoal: 'bulk',
      onboardedAt: null,
      tourDoneAt: null,
      reminderTime: null,
      timeZone: DEFAULT_TIME_ZONE,
      lastReminderOn: null,
      ...profile,
      planStartDates: sanitizePlanStartDates(profile?.planStartDates),
      weekPlan: profile?.weekPlan ?? {},
      dayPlan: profile?.dayPlan ?? {},
      loadIncrements: profile?.loadIncrements ?? {},
      plannedLoads: sanitizePlannedLoads(profile?.plannedLoads),
      plannedReps: sanitizePlannedReps(profile?.plannedReps),
    };
  }

  async update(email: string, patch: Partial<Omit<UserProfile, 'email'>>): Promise<UserProfile> {
    const current = await this.get(email);
    // Le DTO peut porter des clés à undefined : elles ne doivent pas écraser les valeurs actuelles.
    const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    let next: UserProfile = { ...current, ...defined, email };
    // Nouvelle date de début : les plans repartent de là (les changements de phase sont oubliés).
    if (patch.programStartDate && patch.programStartDate !== current.programStartDate) next.planStartDates = {};
    if (patch.timeZone && !isValidTimeZone(patch.timeZone)) next.timeZone = current.timeZone;
    if (patch.weekPlan) next.weekPlan = sanitizeWeekPlan(patch.weekPlan);
    if (patch.dayPlan) next.dayPlan = sanitizeDayPlan(patch.dayPlan, today());
    if (patch.loadIncrements) next.loadIncrements = sanitizeIncrements(patch.loadIncrements);
    if (patch.plannedLoads) next.plannedLoads = sanitizePlannedLoads(patch.plannedLoads);
    if (patch.plannedReps) next.plannedReps = sanitizePlannedReps(patch.plannedReps);
    if (patch.programIds) next.programIds = sanitizeProgramIds(patch.programIds);
    next = alignSchedule(next);
    // Premier suivi d'un programme perso : on note la date de départ (pour le rappel de fin de programme).
    for (const id of next.programIds.filter((x) => !isBuiltInPlan(x) && !current.programIds.includes(x))) {
      const program = await this.programs.findOne(email, id);
      if (program && !program.startedOn) await this.programs.save({ ...program, startedOn: today() });
    }
    return this.profiles.save(next);
  }

  /** Séance faite : les charges et reps notées à l'avance pour elle ne servent plus. */
  async clearPlanned(email: string, workoutKey: string): Promise<void> {
    const profile = await this.get(email);
    if (!profile.plannedLoads[workoutKey] && !profile.plannedReps[workoutKey]) return;
    await this.profiles.save({
      ...profile,
      plannedLoads: withoutWorkout(profile.plannedLoads, workoutKey),
      plannedReps: withoutWorkout(profile.plannedReps, workoutKey),
    });
  }

  /** Phase en cours de chaque plan intégré (salle, élastiques), dans l'ordre des plans. */
  async currentPhases(email: string, locale: Locale): Promise<Phase[]> {
    const profile = await this.get(email);
    const { phases } = contentFor(locale);
    return BUILT_IN_PLAN_IDS.map((planId) => currentPhase(planPhases(phases, planId), new Date(planStartDate(profile, planId))));
  }

  /**
   * Commence une phase d'un plan intégré aujourd'hui (avant la date prévue, ou retour en arrière) :
   * le départ du plan se décale, les phases suivantes aussi. L'historique n'est pas touché.
   */
  async startPhase(email: string, planId: string, phaseId: string, locale: Locale): Promise<UserProfile> {
    const phase = planPhases(contentFor(locale).phases, planId).find((p) => p.id === phaseId);
    if (!phase) throw new NotFoundException('Phase introuvable');
    const profile = await this.get(email);
    const planStartDates = withPlanStart(profile, planId, startDateForPhase(phase, today()));
    return this.profiles.save({ ...profile, planStartDates });
  }
}
