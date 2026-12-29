import { Routes } from '@angular/router';

export const HABIT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./habit-list/habit-list.component').then((m) => m.HabitListComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./habit-form/habit-form.component').then((m) => m.HabitFormComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./habit-detail/habit-detail.component').then((m) => m.HabitDetailComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./habit-form/habit-form.component').then((m) => m.HabitFormComponent),
  },
];
