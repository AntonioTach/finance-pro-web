import { Workspace } from '@core/services/workspace.service';

/** "Vida" workspace (habits; later projects, calendar, journal). */
export const LIFE_WORKSPACE: Workspace = {
  id: 'life',
  labelKey: 'workspace.life',
  brand: 'Nexo',
  icon: 'pi-sun',
  home: '/life/habits',
  routePrefix: '/life',
  navItems: [
    { labelKey: 'nav.life.habits', icon: 'pi-check-circle', route: '/life/habits' },
  ],
};
