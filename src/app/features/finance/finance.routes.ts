import { Routes } from '@angular/router';

/**
 * Finance ("Finanzas") routes. Mounted at the app root so the historical
 * URLs (/dashboard, /transactions…) keep working.
 */
export const FINANCE_ROUTES: Routes = [
  {
    path: 'dashboard',
    loadChildren: () => import('./dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  {
    path: 'transactions',
    loadChildren: () => import('./transactions/transactions.routes').then((m) => m.TRANSACTION_ROUTES),
  },
  {
    path: 'categories',
    loadChildren: () => import('./categories/categories.routes').then((m) => m.CATEGORY_ROUTES),
  },
  {
    path: 'cards',
    loadChildren: () => import('./cards/cards.routes').then((m) => m.CARD_ROUTES),
  },
  {
    path: 'cash-flow',
    loadChildren: () => import('./cash-flow/cash-flow.routes').then((m) => m.CASH_FLOW_ROUTES),
  },
  {
    path: 'budgets',
    loadChildren: () => import('./budgets/budgets.routes').then((m) => m.BUDGET_ROUTES),
  },
  {
    path: 'subscriptions',
    loadChildren: () => import('./subscriptions/subscriptions.routes').then((m) => m.SUBSCRIPTION_ROUTES),
  },
  {
    path: 'reports',
    loadChildren: () => import('./reports/reports.routes').then((m) => m.REPORT_ROUTES),
  },
  {
    path: 'calendar',
    loadChildren: () => import('./calendar/calendar.routes').then((m) => m.calendarRoutes),
  },
  {
    path: 'msi',
    loadChildren: () => import('./msi/msi.routes').then((m) => m.msiRoutes),
  },
  {
    path: 'accounts',
    loadChildren: () => import('./accounts/accounts.routes').then((m) => m.ACCOUNT_ROUTES),
  },
  {
    path: 'reconciliations',
    loadChildren: () => import('./reconciliations/reconciliations.routes').then((m) => m.RECONCILIATION_ROUTES),
  },
  {
    path: 'debts',
    loadChildren: () => import('./debts/debts.routes').then((m) => m.DEBT_ROUTES),
  },
];
