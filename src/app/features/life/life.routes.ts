import { Routes } from '@angular/router';

/** Tach's Life routes, mounted under /life. */
export const LIFE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'habits' },
  {
    path: 'habits',
    loadChildren: () => import('./habits/habits.routes').then((m) => m.HABIT_ROUTES),
  },
];
