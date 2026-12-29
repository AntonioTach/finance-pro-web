/** Tach's Life habits — mirrors the API (`finance-pro-api/src/habits`). Dates are LOCAL `YYYY-MM-DD`. */

export type HabitComplexity = 'simple' | 'moderate' | 'complex';
export type HabitCategory = 'lectura' | 'ejercicio' | 'mindfulness' | 'trabajo' | 'salud' | 'otro';
export type HabitLaw = 'obvious' | 'attractive' | 'easy' | 'satisfying';

export const HABIT_COMPLEXITIES: HabitComplexity[] = ['simple', 'moderate', 'complex'];
export const HABIT_CATEGORIES: HabitCategory[] = ['lectura', 'ejercicio', 'mindfulness', 'trabajo', 'salud', 'otro'];

export interface Habit {
  id: string;
  name: string;
  purpose: string;
  minimumVersion: string;
  goalDescription: string | null;
  goalTargetDate: string | null;
  anchorHabit: string | null;
  reminderTime: string | null;
  reminderContext: string | null;
  ifObstacle: string | null;
  thenSolution: string | null;
  unit: string | null;
  pairedReward: string | null;
  complexity: HabitComplexity;
  category: HabitCategory | null;
  startDate: string;
  isActive: boolean;
  createdAt: string;
}

/** What is sent to create / edit a habit (on edit `startDate` is ignored). */
export type HabitInput = Omit<Habit, 'id' | 'isActive' | 'createdAt'>;

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  quantity: number | null;
  usedMinimum: boolean;
  isGraceDay: boolean;
}

export interface HabitOverview {
  habit: Habit;
  isCompletedToday: boolean;
  consistencyPercentage: number;
  currentStreak: number;
}

export interface HabitDetail {
  habit: Habit;
  logs: HabitLog[];
  consistencyPercentage: number;
  currentStreak: number;
  bestStreak: number;
  graceDayAvailable: boolean;
}

export interface HabitTip {
  id: string;
  text: string;
  law: HabitLaw | null;
  category: HabitCategory | null;
}

export interface HabitNote {
  id: string;
  habitId: string;
  text: string;
  createdAt: string;
}

export interface LogDayInput {
  date: string;
  completed: boolean;
  quantity?: number | null;
  usedMinimum?: boolean;
}
