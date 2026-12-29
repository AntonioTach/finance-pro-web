import { Workspace } from '@core/services/workspace.service';

/** "Tach's Life" workspace. */
export const LIFE_WORKSPACE: Workspace = {
  id: 'life',
  labelKey: 'workspace.life',
  brand: "Tach's Life",
  icon: 'pi-sun',
  home: '/life/habits',
  routePrefix: '/life',
  navItems: [
    { labelKey: 'nav.life.habits', icon: 'pi-check-circle', route: '/life/habits' },
  ],
};
