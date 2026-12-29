import { Workspace } from '@core/services/workspace.service';
import { BudgetAlertStateService } from './budgets/services/budget-alert-state.service';
import { FinancialTipComponent } from './shared/components/financial-tip/financial-tip.component';

/** "Finanzas" workspace: menu, sidebar widget and badges of the finance domain. */
export const FINANCE_WORKSPACE: Workspace = {
  id: 'finance',
  labelKey: 'workspace.finance',
  brand: 'FinancePro',
  icon: 'pi-chart-line',
  home: '/dashboard',
  routePrefix: '', // owns every top-level route not claimed by another workspace
  sidebarWidget: FinancialTipComponent,
  navItems: [
    { labelKey: 'nav.dashboard',       icon: 'pi-home',             route: '/dashboard' },
    { labelKey: 'nav.transactions',    icon: 'pi-money-bill',       route: '/transactions' },
    { labelKey: 'nav.accounts',        icon: 'pi-building-columns', route: '/accounts' },
    { labelKey: 'nav.reconciliations', icon: 'pi-check-square',     route: '/reconciliations' },
    { labelKey: 'nav.cards',           icon: 'pi-credit-card',      route: '/cards' },
    { labelKey: 'nav.cashFlow',        icon: 'pi-dollar',           route: '/cash-flow' },
    { labelKey: 'nav.calendar',        icon: 'pi-calendar-plus',    route: '/calendar' },
    { labelKey: 'nav.msi',             icon: 'pi-percentage',       route: '/msi' },
    { labelKey: 'nav.subscriptions',   icon: 'pi-sync',             route: '/subscriptions' },
    { labelKey: 'nav.debts',           icon: 'pi-arrows-h',         route: '/debts' },
    { labelKey: 'nav.categories',      icon: 'pi-tags',             route: '/categories' },
    { labelKey: 'nav.budgets',         icon: 'pi-wallet',           route: '/budgets', badge: BudgetAlertStateService },
    { labelKey: 'nav.reports',         icon: 'pi-chart-bar',        route: '/reports' },
  ],
};
