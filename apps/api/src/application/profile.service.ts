import { Inject, Injectable } from '@nestjs/common';
import { currentPhase, Phase } from '../domain/program';
import { USER_PROFILE_REPOSITORY, UserProfile, UserProfileRepository } from '../domain/user';
import { PHASES } from '../infrastructure/data/programs.data';

@Injectable()
export class ProfileService {
  constructor(@Inject(USER_PROFILE_REPOSITORY) private readonly profiles: UserProfileRepository) {}

  async get(email: string): Promise<UserProfile> {
    return (
      (await this.profiles.findByEmail(email)) ?? {
        email,
        heightCm: null,
        birthYear: null,
        sex: 'male',
        programStartDate: new Date().toISOString().slice(0, 10),
        targetWeightKg: 80,
        activeCustomProgramId: null,
        trainingDays: [0, 2, 4],
      }
    );
  }

  async update(email: string, patch: Partial<Omit<UserProfile, 'email'>>): Promise<UserProfile> {
    const current = await this.get(email);
    return this.profiles.save({ ...current, ...patch, email });
  }

  async currentPhase(email: string): Promise<Phase> {
    const profile = await this.get(email);
    return currentPhase(PHASES, new Date(profile.programStartDate));
  }
}
