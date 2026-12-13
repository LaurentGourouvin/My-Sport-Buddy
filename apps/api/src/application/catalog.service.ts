import { Injectable, NotFoundException } from '@nestjs/common';
import { Exercise, Muscle } from '../domain/exercise';
import { Phase, ProgramTemplate } from '../domain/program';
import { EXERCISES } from '../infrastructure/data/exercises.data';
import { PHASES } from '../infrastructure/data/programs.data';
import { PROGRAM_TEMPLATES } from '../infrastructure/data/program-templates.data';

@Injectable()
export class CatalogService {
  listExercises(filter?: { muscle?: string; category?: string; discipline?: string }): Exercise[] {
    return EXERCISES.filter(
      (e) =>
        (!filter?.muscle || [...e.primaryMuscles, ...e.secondaryMuscles].includes(filter.muscle as Muscle)) &&
        (!filter?.category || e.category === filter.category) &&
        (!filter?.discipline || e.discipline === filter.discipline),
    );
  }

  getExercise(id: string): Exercise {
    const exercise = EXERCISES.find((e) => e.id === id);
    if (!exercise) throw new NotFoundException(`Exercice ${id} introuvable`);
    return exercise;
  }

  listMuscles(): string[] {
    return Object.values(Muscle);
  }

  listTemplates(): ProgramTemplate[] {
    return PROGRAM_TEMPLATES;
  }

  listPhases(): Phase[] {
    return PHASES;
  }
}
