import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CUSTOM_PROGRAM_REPOSITORY, CustomProgram, CustomProgramRepository, unknownExerciseIds } from '../domain/custom-program';
import { normalizeSupersets } from '../domain/superset';
import { EXERCISES } from '../infrastructure/data/exercises.data';
import { ProfileService } from './profile.service';

type ProgramInput = Omit<CustomProgram, 'id' | 'userEmail'>;

const withSupersets = (input: ProgramInput): ProgramInput => ({ ...input, workouts: input.workouts.map(normalizeSupersets) });

@Injectable()
export class CustomProgramService {
  private readonly knownIds = new Set(EXERCISES.map((e) => e.id));

  constructor(
    @Inject(CUSTOM_PROGRAM_REPOSITORY) private readonly programs: CustomProgramRepository,
    private readonly profiles: ProfileService,
  ) {}

  list(email: string): Promise<CustomProgram[]> {
    return this.programs.findByUser(email);
  }

  async get(email: string, id: string): Promise<CustomProgram> {
    const program = await this.programs.findOne(email, id);
    if (!program) throw new NotFoundException('Programme introuvable');
    return program;
  }

  create(email: string, input: ProgramInput): Promise<CustomProgram> {
    this.validate(input);
    return this.programs.save({ ...withSupersets(input), userEmail: email });
  }

  async update(email: string, id: string, input: ProgramInput): Promise<CustomProgram> {
    await this.get(email, id);
    this.validate(input);
    return this.programs.save({ ...withSupersets(input), id, userEmail: email });
  }

  async remove(email: string, id: string): Promise<void> {
    await this.get(email, id);
    const profile = await this.profiles.get(email);
    if (profile.programIds.includes(id)) await this.profiles.update(email, { programIds: profile.programIds.filter((x) => x !== id) });
    await this.programs.delete(email, id);
  }

  private validate(input: ProgramInput): void {
    const unknown = unknownExerciseIds(input, this.knownIds);
    if (unknown.length) throw new BadRequestException(`Exercices inconnus : ${unknown.join(', ')}`);
  }
}
