import { Routes } from '@angular/router';

/** Vida routes, mounted under /life. */
export const LIFE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'habits' },
  {
    path: 'habits',
    loadChildren: () => import('./habits/habits.routes').then((m) => m.HABIT_ROUTES),
  },
  {
    path: 'projects',
    loadChildren: () => import('./projects/projects.routes').then((m) => m.PROJECT_ROUTES),
  },
];
