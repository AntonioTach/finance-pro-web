import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { AuthService } from '@core/services/auth.service';
import { PLATFORM_NAV_ITEMS } from '@core/services/workspace.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, TooltipModule, SidebarComponent, TranslatePipe],
  template: `
    <div class="layout" [class.sidebar-collapsed]="isSidebarCollapsed()">
      <app-sidebar
        [isCollapsed]="isSidebarCollapsed()"
        (toggleCollapse)="toggleSidebar()"
      />

      <!-- Mobile overlay -->
      @if (!isSidebarCollapsed()) {
        <div class="mobile-overlay" (click)="toggleSidebar()"></div>
      }

      <main class="main-content">
        <header class="top-header">
          <button class="menu-toggle" (click)="toggleSidebar()" aria-label="Toggle sidebar">
            <i class="pi pi-bars"></i>
          </button>

          <div class="header-right">
            <!-- Platform pages (shared by every workspace) -->
            @for (item of platformItems; track item.route) {
              <a
                class="icon-btn"
                [routerLink]="item.route"
                routerLinkActive="active"
                [pTooltip]="item.labelKey | translate"
                tooltipPosition="bottom"
                [attr.aria-label]="item.labelKey | translate"
              >
                <i class="pi" [ngClass]="item.icon"></i>
              </a>
            }

            <div class="header-sep"></div>

            <!-- User menu -->
            <div class="user-menu" (focusout)="onMenuFocusOut($event)">
              <button
                type="button"
                class="user-chip"
                [class.open]="menuOpen()"
                aria-haspopup="menu"
                [attr.aria-expanded]="menuOpen()"
                (click)="menuOpen.set(!menuOpen())"
              >
                <span class="user-avatar">{{ getInitials() }}</span>
                <span class="user-info">
                  <span class="user-name">{{ currentUser()?.name }}</span>
                  <span class="user-role">{{ currentUser()?.email }}</span>
                </span>
                <i class="pi pi-chevron-down chevron"></i>
              </button>

              @if (menuOpen()) {
                <div class="dropdown" role="menu" (keydown.escape)="menuOpen.set(false)">
                  @for (item of platformItems; track item.route) {
                    <a role="menuitem" class="dropdown-item" [routerLink]="item.route" routerLinkActive="active"
                       (click)="menuOpen.set(false)">
                      <i class="pi" [ngClass]="item.icon"></i>{{ item.labelKey | translate }}
                    </a>
                  }
                  <div class="dropdown-sep"></div>
                  <button type="button" role="menuitem" class="dropdown-item danger" (click)="logout()">
                    <i class="pi pi-sign-out"></i>{{ 'nav.logout' | translate }}
                  </button>
                </div>
              }
            </div>
          </div>
        </header>

        <div class="page-content">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .layout {
      display: flex;
      min-height: 100vh;
      background: var(--bg-color);
    }

    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      margin-left: 260px;
      transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      min-width: 0;
    }

    .layout.sidebar-collapsed .main-content {
      margin-left: 72px;
    }

    /* Header */
    .top-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 1.5rem;
      height: 60px;
      background: var(--bg-secondary);
      border-bottom: 1px solid var(--border-color);
      position: sticky;
      top: 0;
      z-index: 100;
      flex-shrink: 0;
    }

    .menu-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: var(--border-radius-sm);
      background: transparent;
      border: 1px solid transparent;
      cursor: pointer;
      color: var(--text-secondary);
      transition: all 200ms ease;
      font-family: inherit;
    }

    .menu-toggle:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: var(--border-color);
      color: var(--text-color);
    }

    .menu-toggle i { font-size: 1rem; }

    .header-right {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .header-sep {
      width: 1px;
      height: 24px;
      background: var(--border-color);
    }

    .icon-btn {
      width: 36px;
      height: 36px;
      border-radius: calc(10px * var(--radius-scale));
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      text-decoration: none;
      border: 1px solid transparent;
      transition: all 200ms ease;
    }

    .icon-btn:hover {
      background: var(--bg-hover);
      border-color: var(--border-color);
      color: var(--text-color);
    }

    .icon-btn.active {
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      color: var(--primary-light);
    }

    .icon-btn:focus-visible,
    .user-chip:focus-visible,
    .dropdown-item:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }

    .user-menu {
      position: relative;
    }

    .chevron {
      font-size: 0.65rem;
      color: var(--text-muted);
      transition: transform 200ms ease;
    }

    .user-chip.open .chevron { transform: rotate(180deg); }

    .dropdown {
      position: absolute;
      right: 0;
      top: calc(100% + 8px);
      min-width: 210px;
      padding: 0.375rem;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
      display: flex;
      flex-direction: column;
      gap: 2px;
      z-index: 200;
    }

    .dropdown-item {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.55rem 0.75rem;
      border-radius: var(--border-radius-sm);
      border: none;
      background: transparent;
      color: var(--text-color);
      font: inherit;
      font-size: 0.85rem;
      text-decoration: none;
      text-align: left;
      cursor: pointer;
    }

    .dropdown-item i { font-size: 0.85rem; color: var(--text-secondary); width: 1rem; }
    .dropdown-item:hover { background: var(--bg-hover); }
    .dropdown-item.active { color: var(--primary-light); }
    .dropdown-item.active i { color: var(--primary-light); }
    .dropdown-item.danger,
    .dropdown-item.danger i { color: var(--danger-color, #f43f5e); }

    .dropdown-sep {
      height: 1px;
      margin: 0.25rem 0.25rem;
      background: var(--border-color);
    }

    .user-chip {
      font: inherit;
      color: inherit;
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.375rem 0.75rem 0.375rem 0.375rem;
      border-radius: var(--border-radius-full);
      border: 1px solid var(--border-color);
      background: rgba(255, 255, 255, 0.03);
      cursor: pointer;
      transition: all 200ms ease;
    }

    .user-chip:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.12);
    }

    .user-avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--gradient-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
      font-weight: 700;
      color: #fff;
      flex-shrink: 0;
      letter-spacing: 0.05em;
    }

    .user-info {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .user-name {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-color);
      line-height: 1;
    }

    .user-role {
      font-size: 0.65rem;
      color: var(--text-muted);
      line-height: 1;
    }

    .user-info { text-align: left; }

    @media (max-width: 640px) {
      .user-info, .chevron { display: none; }
      .user-chip { padding: 0.25rem; }
    }

    /* Page content */
    .page-content {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
    }

    /* Mobile overlay */
    .mobile-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(4px);
      z-index: 999;
    }

    @media (max-width: 768px) {
      .main-content {
        margin-left: 0 !important;
      }

      .mobile-overlay {
        display: block;
      }
    }
  `],
})
export class LayoutComponent {
  private authService = inject(AuthService);

  isSidebarCollapsed = signal(false);
  menuOpen = signal(false);
  currentUser = this.authService.currentUser;
  readonly platformItems = PLATFORM_NAV_ITEMS;

  toggleSidebar(): void {
    this.isSidebarCollapsed.update((v) => !v);
  }

  /** Close the user menu when focus leaves it (click outside, Tab away). */
  onMenuFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !(event.currentTarget as HTMLElement).contains(next)) this.menuOpen.set(false);
  }

  logout(): void {
    this.menuOpen.set(false);
    this.authService.logout();
  }

  getInitials(): string {
    const name = this.currentUser()?.name ?? '';
    return name.split(' ').slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('');
  }
}
