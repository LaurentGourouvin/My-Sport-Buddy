import { ForbiddenException, Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { CUSTOM_PROGRAM_REPOSITORY, CustomProgramRepository } from '../domain/custom-program';
import { buildDemoHistory } from '../domain/demo-data';
import { WEIGHT_REPOSITORY, WeightRepository, WORKOUT_LOG_REPOSITORY, WorkoutLogRepository } from '../domain/progress';
import { APP_CONFIG, AppConfig } from '../infrastructure/config';
import { PROGRAM_TEMPLATES } from '../infrastructure/data/program-templates.data';
import { ProfileService } from './profile.service';

export const DEMO_PROGRAM_NAME = 'Démo · Push / Pull / Legs';
const DEMO_WEEKS_DONE = 11;

/**
 * Données fictives pour le compte de développement uniquement (DEV_LOGIN_EMAIL, jamais en production) :
 * un programme PPL de 12 semaines presque terminé, ~30 séances et des pesées.
 */
@Injectable()
export class DemoDataService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoDataService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(CUSTOM_PROGRAM_REPOSITORY) private readonly programs: CustomProgramRepository,
    @Inject(WORKOUT_LOG_REPOSITORY) private readonly workouts: WorkoutLogRepository,
    @Inject(WEIGHT_REPOSITORY) private readonly weights: WeightRepository,
    private readonly profiles: ProfileService,
  ) {}

  /** Au démarrage : remplit le compte dev s'il est vide. */
  async onApplicationBootstrap(): Promise<void> {
    const email = this.config.devLoginEmail?.toLowerCase();
    if (!email) return;
    if ((await this.workouts.findByUser(email)).length) return;
    const { sessions } = await this.generate(email);
    this.logger.log(`Compte dev ${email} : ${sessions} séances de démo générées`);
  }

  /** Remplace séances, pesées et programme de démo du compte dev. */
  async generate(email: string): Promise<{ sessions: number; weights: number }> {
    if (!this.config.devLoginEmail || email !== this.config.devLoginEmail.toLowerCase()) {
      throw new ForbiddenException('Réservé au compte de développement');
    }
    const template = PROGRAM_TEMPLATES.find((t) => t.id === 'tpl-ppl');
    if (!template) throw new Error('Modèle tpl-ppl introuvable');

    const today = new Date().toISOString().slice(0, 10);
    const monday = new Date(`${today}T00:00:00Z`);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7) - DEMO_WEEKS_DONE * 7);
    const startedOn = monday.toISOString().slice(0, 10);

    await this.programs.deleteByName(email, DEMO_PROGRAM_NAME);
    const program = await this.programs.save({
      userEmail: email,
      name: DEMO_PROGRAM_NAME,
      description: template.summary,
      workouts: template.workouts,
      durationWeeks: template.durationWeeks,
      startedOn,
    });
    const trainingDays = [0, 2, 4];
    const { logs, weights } = buildDemoHistory({
      userEmail: email, programId: program.id!, workouts: template.workouts, startedOn, today, trainingDays, startWeightKg: 71.2,
    });

    await this.workouts.deleteByUser(email);
    await this.weights.deleteByUser(email);
    for (const log of logs) await this.workouts.save(log);
    for (const w of weights) await this.weights.save(w);

    const profile = await this.profiles.get(email);
    await this.profiles.update(email, {
      activeCustomProgramId: program.id!,
      trainingDays,
      weekPlan: {},
      dayPlan: {},
      heightCm: profile.heightCm ?? 178,
      birthYear: profile.birthYear ?? 1990,
      targetWeightKg: 82,
    });
    return { sessions: logs.length, weights: weights.length };
  }
}
