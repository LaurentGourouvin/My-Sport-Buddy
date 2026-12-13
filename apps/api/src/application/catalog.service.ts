import { Injectable, NotFoundException } from '@nestjs/common';
import { Exercise, Muscle } from '../domain/exercise';
import { Locale } from '../domain/locale';
import { Phase, ProgramTemplate } from '../domain/program';
import { contentFor } from '../infrastructure/data/content';

@Injectable()
export class CatalogService {
  listExercises(locale: Locale, filter?: { muscle?: string; category?: string; discipline?: string }): Exercise[] {
    return contentFor(locale).exercises.filter(
      (e) =>
        (!filter?.muscle || [...e.primaryMuscles, ...e.secondaryMuscles].includes(filter.muscle as Muscle)) &&
        (!filter?.category || e.category === filter.category) &&
        (!filter?.discipline || e.discipline === filter.discipline),
    );
  }

  getExercise(locale: Locale, id: string): Exercise {
    const exercise = contentFor(locale).exercises.find((e) => e.id === id);
    if (!exercise) throw new NotFoundException(`Exercice ${id} introuvable`);
    return exercise;
  }

  listMuscles(): string[] {
    return Object.values(Muscle);
  }

  listTemplates(locale: Locale): ProgramTemplate[] {
    return contentFor(locale).templates;
  }

  listPhases(locale: Locale): Phase[] {
    return contentFor(locale).phases;
  }
}
