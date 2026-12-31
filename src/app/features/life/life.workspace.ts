import { Workspace } from '@core/services/workspace.service';

/** "Vida" workspace (habits, projects; later calendar, journal). */
export const LIFE_WORKSPACE: Workspace = {
  id: 'life',
  labelKey: 'workspace.life',
  brand: 'Nexo',
  icon: 'pi-sun',
  home: '/life/habits',
  routePrefix: '/life',
  navItems: [
    { labelKey: 'nav.life.habits', icon: 'pi-check-circle', route: '/life/habits' },
    { labelKey: 'nav.life.projects', icon: 'pi-briefcase', route: '/life/projects' },
  ],
};
