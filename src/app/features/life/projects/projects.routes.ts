import { Routes } from '@angular/router';

/** Vida → projects, mounted under /life/projects. "Hoy" is the section's start. */
export const PROJECT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./projects-shell.component').then((m) => m.ProjectsShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'today' },
      { path: 'today', data: { view: 'today' }, loadComponent: () => import('./pages/task-view.page').then((m) => m.TaskViewPage) },
      { path: 'pending', data: { view: 'pending' }, loadComponent: () => import('./pages/task-view.page').then((m) => m.TaskViewPage) },
      { path: 'ideas', data: { view: 'ideas' }, loadComponent: () => import('./pages/task-view.page').then((m) => m.TaskViewPage) },
      { path: 'list', loadComponent: () => import('./pages/projects-list.page').then((m) => m.ProjectsListPage) },
      { path: 'list/:id', loadComponent: () => import('./pages/project-detail.page').then((m) => m.ProjectDetailPage) },
      { path: 'tasks/:id', loadComponent: () => import('./pages/task-detail.page').then((m) => m.TaskDetailPage) },
    ],
  },
];
