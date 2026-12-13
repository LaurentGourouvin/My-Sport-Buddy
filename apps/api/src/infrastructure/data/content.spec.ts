import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from '../../domain/locale';
import { contentFor, TRANSLATION_FILES } from './content';
import { ENCOURAGEMENTS } from './encouragements.data';

/** Tous les textes d'une valeur, dans l'ordre (pour comparer source et traduction). */
const texts = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(texts);
  if (value && typeof value === 'object') return Object.values(value).flatMap(texts);
  return [];
};

test('every translated content has the same shape and ids as the French source', () => {
  const fr = contentFor('fr');
  for (const locale of LOCALES) {
    const c = contentFor(locale);
    for (const key of ['exercises', 'phases', 'templates', 'ideas'] as const) {
      assert.deepEqual(c[key].map((x) => x.id), fr[key].map((x) => x.id), `${locale} ${key}`);
    }
    assert.equal(c.advice.sections.length, fr.advice.sections.length);
    assert.equal(c.advice.sampleDay.length, fr.advice.sampleDay.length);
    // Les données non textuelles (muscles, séries, reps, grammes…) ne changent jamais.
    assert.deepEqual(c.phases.map((p) => p.workouts.map((w) => w.exercises.map((e) => [e.exerciseId, e.sets, e.reps]))),
      fr.phases.map((p) => p.workouts.map((w) => w.exercises.map((e) => [e.exerciseId, e.sets, e.reps]))));
  }
});

test('English and Italian translations cover every exercise, phase, template and idea', () => {
  for (const [locale, t] of Object.entries(TRANSLATION_FILES)) {
    const fr = contentFor('fr');
    for (const key of ['exercises', 'phases', 'templates', 'ideas'] as const) {
      const missing = fr[key].filter((x) => !(x.id in t[key])).map((x) => x.id);
      assert.deepEqual(missing, [], `${locale} ${key}`);
    }
    const c = contentFor(locale as 'en' | 'it');
    // Pas un seul texte français oublié dans les exercices (les noms identiques comme « Burpee » sont tolérés).
    const same = c.exercises.filter((e, i) => e.instructions.join() === fr.exercises[i].instructions.join()).map((e) => e.id);
    assert.deepEqual(same, [], `${locale} untranslated instructions`);
    assert.ok(texts(c.templates).length === texts(fr.templates).length);
  }
});

test('every encouragement has an English and Italian version keeping the variables', () => {
  for (const m of ENCOURAGEMENTS) {
    for (const text of [m.textEn, m.textIt]) {
      assert.ok(text, `message ${m.id} not translated`);
      for (const variable of ['{objectif}', '{prenom}']) assert.equal(text.includes(variable), m.text.includes(variable), `${m.id} ${variable}`);
    }
  }
});
