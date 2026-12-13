import {
  Award, CalendarCheck, Crown, Dumbbell, Flame, Footprints, Medal, Mountain, Scale, Star, Target, Trophy, Weight, Zap,
} from '@lucide/vue';
import type { Component } from 'vue';
import { api } from './api';
import type { Gamification, MonthlyWrapped } from './types';

export const fetchGamification = () => api<Gamification>('/gamification');
export const fetchWrapped = (month?: string) => {
  const query = month ? new URLSearchParams({ month }).toString() : '';
  return api<MonthlyWrapped>(query ? `/gamification/wrapped?${query}` : '/gamification/wrapped');
};

/** Icône de chaque badge (ids définis par l'API, domain/gamification.ts). */
export const BADGE_ICONS: Record<string, Component> = {
  'first-session': Footprints,
  'sessions-10': CalendarCheck,
  'sessions-25': Star,
  'sessions-50': Award,
  'sessions-100': Crown,
  'tonnage-10t': Weight,
  'tonnage-50t': Dumbbell,
  'tonnage-100t': Mountain,
  'tonnage-500t': Zap,
  'elephant-session': Trophy,
  'first-record': Medal,
  'records-10': Medal,
  'records-50': Crown,
  'strength-trio': Trophy,
  'streak-4': Flame,
  'streak-12': Flame,
  'weigh-ins-10': Scale,
  'target-weight': Target,
};

/** Pourcentage borné pour les jauges. */
export const percent = (done: number, target: number) => (target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0);
