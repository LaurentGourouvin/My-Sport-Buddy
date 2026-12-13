import { applyOverlay, Locale, TranslatedLocale } from '../../domain/locale';
import { Exercise } from '../../domain/exercise';
import { Phase, ProgramTemplate } from '../../domain/program';
import { EXERCISES } from './exercises.data';
import { AdviceSection, MealExample, NUTRITION_ADVICE, NUTRITION_DISCLAIMER, SAMPLE_DAY } from './nutrition-advice.data';
import { PHASES } from './programs.data';
import { PROGRAM_TEMPLATES } from './program-templates.data';
import { RECIPE_IDEAS, RecipeIdea } from './recipe-ideas.data';
import enAdvice from './i18n/en/advice.json';
import enExercises from './i18n/en/exercises.json';
import enIdeas from './i18n/en/ideas.json';
import enPhases from './i18n/en/phases.json';
import enTemplates from './i18n/en/templates.json';
import itAdvice from './i18n/it/advice.json';
import itExercises from './i18n/it/exercises.json';
import itIdeas from './i18n/it/ideas.json';
import itPhases from './i18n/it/phases.json';
import itTemplates from './i18n/it/templates.json';

/** Contenus statiques servis par l'API, dans une langue. */
export interface Content {
  exercises: Exercise[];
  phases: Phase[];
  templates: ProgramTemplate[];
  advice: { disclaimer: string; sections: AdviceSection[]; sampleDay: MealExample[] };
  ideas: RecipeIdea[];
}

/** Traductions d'une langue : objets indexés par id, de même forme que la source (voir applyOverlay). */
interface Translations {
  exercises: Record<string, unknown>;
  phases: Record<string, unknown>;
  templates: Record<string, unknown>;
  advice: { disclaimer: string; sections: Record<string, unknown>; sampleDay: unknown[] };
  ideas: Record<string, unknown>;
}

const TRANSLATIONS: Record<TranslatedLocale, Translations> = {
  en: { exercises: enExercises, phases: enPhases, templates: enTemplates, advice: enAdvice, ideas: enIdeas },
  it: { exercises: itExercises, phases: itPhases, templates: itTemplates, advice: itAdvice, ideas: itIdeas },
};

const SOURCE: Content = {
  exercises: EXERCISES,
  phases: PHASES,
  templates: PROGRAM_TEMPLATES,
  advice: { disclaimer: NUTRITION_DISCLAIMER, sections: NUTRITION_ADVICE, sampleDay: SAMPLE_DAY },
  ideas: RECIPE_IDEAS,
};

const byId = <T extends { id: string }>(list: T[], translations: Record<string, unknown>) =>
  list.map((item) => applyOverlay(item, translations[item.id]));

function translate(t: Translations): Content {
  return {
    exercises: byId(SOURCE.exercises, t.exercises),
    phases: byId(SOURCE.phases, t.phases),
    templates: byId(SOURCE.templates, t.templates),
    advice: {
      disclaimer: t.advice.disclaimer,
      sections: byId(SOURCE.advice.sections, t.advice.sections),
      sampleDay: applyOverlay(SOURCE.advice.sampleDay, t.advice.sampleDay),
    },
    ideas: byId(SOURCE.ideas, t.ideas),
  };
}

/** Calculé une fois par langue au démarrage : les contenus ne changent pas pendant l'exécution. */
const CONTENT: Record<Locale, Content> = { fr: SOURCE, en: translate(TRANSLATIONS.en), it: translate(TRANSLATIONS.it) };

export const contentFor = (locale: Locale): Content => CONTENT[locale];

/** Pour les tests : traductions brutes, afin de vérifier qu'elles couvrent toute la source. */
export const TRANSLATION_FILES = TRANSLATIONS;
