import { Injectable, NotFoundException } from '@nestjs/common';
import { Exercise, Muscle } from '../domain/exercise';
import { Phase } from '../domain/program';
import { EXERCISES } from '../infrastructure/data/exercises.data';
import { PHASES } from '../infrastructure/data/programs.data';

@Injectable()
export class CatalogService {
  listExercises(filter?: { muscle?: string; category?: string }): Exercise[] {
    return EXERCISES.filter(
      (e) =>
        (!filter?.muscle || [...e.primaryMuscles, ...e.secondaryMuscles].includes(filter.muscle as Muscle)) &&
        (!filter?.category || e.category === filter.category),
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

  listPhases(): Phase[] {
    return PHASES;
  }
}
