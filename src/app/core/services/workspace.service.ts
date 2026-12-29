import { Injectable, InjectionToken, Signal, Type, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Workspaces: the app hosts several projects (domains) behind one login. Each
 * domain declares its own workspace in `features/<domain>/<domain>.workspace.ts`
 * and the composition root (`app.config.ts`) provides the list through
 * `WORKSPACES`, so neither `core/` nor `shared/` import any domain.
 *
 * Finance routes keep their historical top-level paths (/dashboard,
 * /transactions…); every other workspace lives under its own prefix (/life/…).
 */
export type WorkspaceId = 'finance' | 'life';

/** A service that feeds a counter badge on a nav item (e.g. unread budget alerts). */
export interface NavBadgeSource {
  readonly unreadCount: Signal<number>;
  refresh(): void;
}

export interface NavItem {
  labelKey: string;
  icon: string;
  route: string;
  badge?: Type<NavBadgeSource>;
}

export interface Workspace {
  id: WorkspaceId;
  labelKey: string;
  /** Brand shown in the sidebar logo. */
  brand: string;
  icon: string;
  home: string;
  /** Route prefix that belongs to this workspace ('' = everything not claimed by another). */
  routePrefix: string;
  navItems: NavItem[];
  /** Optional widget rendered at the bottom of the sidebar (e.g. the financial tip). */
  sidebarWidget?: Type<unknown>;
}

export const WORKSPACES = new InjectionToken<Workspace[]>('WORKSPACES');

/**
 * Platform pages shared by every workspace. They live in the top bar (user menu),
 * not in the sidebar, and visiting them keeps the active workspace.
 */
export const PLATFORM_NAV_ITEMS: NavItem[] = [
  { labelKey: 'nav.profile',  icon: 'pi-user',    route: '/profile' },
  { labelKey: 'nav.settings', icon: 'pi-cog',     route: '/settings' },
];

const STORAGE_KEY = 'fp_workspace';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private router = inject(Router);
  readonly workspaces = inject(WORKSPACES);
  private _current = signal<WorkspaceId>(this.readStored());

  readonly currentId = this._current.asReadonly();
  readonly current = computed(() => this.byId(this._current()));

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        const id = this.workspaceForUrl(e.urlAfterRedirects);
        if (id) this.set(id);
      });
  }

  /** Home route of the last used workspace (for `/`, unknown routes and after login). */
  homeRoute(): string {
    return this.current().home;
  }

  switchTo(id: WorkspaceId): void {
    this.set(id);
    this.router.navigateByUrl(this.current().home);
  }

  private byId(id: WorkspaceId): Workspace {
    return this.workspaces.find((w) => w.id === id) ?? this.workspaces[0];
  }

  /** null = the URL is shared (profile, settings, `/`): keep the active workspace. */
  private workspaceForUrl(url: string): WorkspaceId | null {
    const path = url.split(/[?#]/)[0] || '/';
    if (path === '/') return null;
    if (PLATFORM_NAV_ITEMS.some((i) => path === i.route || path.startsWith(i.route + '/'))) return null;
    const prefixed = this.workspaces.find(
      (w) => w.routePrefix && (path === w.routePrefix || path.startsWith(w.routePrefix + '/')),
    );
    return (prefixed ?? this.workspaces.find((w) => !w.routePrefix) ?? this.workspaces[0]).id;
  }

  private readStored(): WorkspaceId {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return this.workspaces.some((w) => w.id === v) ? (v as WorkspaceId) : this.workspaces[0].id;
    } catch {
      return this.workspaces[0].id;
    }
  }

  private set(id: WorkspaceId): void {
    if (this._current() === id) return;
    this._current.set(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* storage unavailable: keep it in memory */
    }
  }
}
