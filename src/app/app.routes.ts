import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { noAuthGuard } from '@core/guards/no-auth.guard';
import { WorkspaceService } from '@core/services/workspace.service';
import { LayoutComponent } from '@shared/components/layout/layout.component';
import { FINANCE_ROUTES } from '@finance/finance.routes';

/** Home of the last used workspace (Finanzas or Tach's Life). */
const workspaceHome = () => inject(WorkspaceService).homeRoute();

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('@platform/auth/auth.routes').then((m) => m.AUTH_ROUTES),
    canActivate: [noAuthGuard],
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      // Finanzas — top-level paths (/dashboard, /transactions…)
      ...FINANCE_ROUTES,
      // Tach's Life — everything under /life
      {
        path: 'life',
        loadChildren: () => import('@life/life.routes').then((m) => m.LIFE_ROUTES),
      },
      // Platform — shared by every workspace
      {
        path: 'profile',
        loadChildren: () => import('@platform/profile/profile.routes').then((m) => m.PROFILE_ROUTES),
      },
      {
        path: 'settings',
        loadChildren: () => import('@platform/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
      },
      { path: '', pathMatch: 'full', redirectTo: workspaceHome },
    ],
  },
  { path: '**', redirectTo: workspaceHome },
];
