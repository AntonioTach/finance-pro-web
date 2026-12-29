import { Component, Injector, inject, input, output, computed, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule, NgComponentOutlet } from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '@core/services/auth.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { NexoLogoComponent } from '../brand/nexo-logo.component';
import {
  NavBadgeSource,
  NavItem,
  WorkspaceService,
} from '@core/services/workspace.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, NgComponentOutlet, RouterLink, RouterLinkActive, TooltipModule, TranslatePipe, NexoLogoComponent],
  template: `
    <aside class="sidebar" [class.collapsed]="isCollapsed()">
      <!-- Logo -->
      <div class="sidebar-header">
        <div class="logo" [class.logo-centered]="isCollapsed()">
          <div class="logo-mark">
            <app-nexo-logo [size]="22" />
          </div>
          @if (!isCollapsed()) {
            <span class="logo-text">{{ workspace.current().brand }}</span>
          }
        </div>

        <!-- Workspace selector -->
        <div class="ws-switch" [class.ws-switch-collapsed]="isCollapsed()" role="tablist"
             [attr.aria-label]="'workspace.switch' | translate">
          @for (ws of workspace.workspaces; track ws.id) {
            <button
              type="button"
              role="tab"
              class="ws-option"
              [class.active]="ws.id === workspace.currentId()"
              [attr.aria-selected]="ws.id === workspace.currentId()"
              [pTooltip]="isCollapsed() ? (ws.labelKey | translate) : ''"
              tooltipPosition="right"
              (click)="workspace.switchTo(ws.id)"
            >
              <i class="pi" [ngClass]="ws.icon"></i>
              @if (!isCollapsed()) {
                <span>{{ ws.labelKey | translate }}</span>
              }
            </button>
          }
        </div>
      </div>

      <!-- Navigation -->
      <nav class="sidebar-nav">
        <div class="nav-section">
          @for (item of navItems(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="active"
              class="nav-item"
              [pTooltip]="isCollapsed() ? (item.labelKey | translate) : ''"
              tooltipPosition="right"
            >
              <span class="nav-icon-wrap">
                <i class="pi" [ngClass]="item.icon"></i>
                @if (badgeCount(item); as count) {
                  <span class="nav-badge">{{ count }}</span>
                }
              </span>
              @if (!isCollapsed()) {
                <span class="nav-label">{{ item.labelKey | translate }}</span>
              }
              @if (!isCollapsed()) {
                <span class="nav-active-indicator"></span>
              }
            </a>
          }
        </div>
      </nav>

      <!-- Workspace widget (e.g. the financial tip) -->
      @if (workspace.current().sidebarWidget; as widget) {
        <div class="sidebar-tip" [class.tip-collapsed]="isCollapsed()">
          <div class="tip-divider"></div>
          <ng-container *ngComponentOutlet="widget; inputs: { isCollapsed: isCollapsed() }" />
        </div>
      }

      <!-- Footer -->
      <div class="sidebar-footer">
        <div class="sidebar-divider"></div>
        <button
          class="nav-item logout-btn"
          (click)="handleLogout()"
          [pTooltip]="isCollapsed() ? ('nav.logout' | translate) : ''"
          tooltipPosition="right"
        >
          <span class="nav-icon-wrap logout-icon">
            <i class="pi pi-sign-out"></i>
          </span>
          @if (!isCollapsed()) {
            <span class="nav-label">{{ 'nav.logout' | translate }}</span>
          }
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      position: fixed;
      left: 0;
      top: 0;
      bottom: 0;
      width: 260px;
      background: var(--bg-secondary);
      border-right: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      z-index: 1000;
      overflow: hidden;
    }

    .sidebar::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 200px;
      background: radial-gradient(ellipse at top left, color-mix(in srgb, var(--primary-color) 8%, transparent) 0%, transparent 70%);
      pointer-events: none;
    }

    .sidebar.collapsed {
      width: 72px;
    }

    /* Header */
    .sidebar-header {
      padding: 1.25rem 1rem;
      border-bottom: 1px solid var(--border-color);
      flex-shrink: 0;
    }

    /* Workspace selector (segmented control) */
    .ws-switch {
      display: flex;
      gap: 4px;
      margin-top: 0.9rem;
      padding: 4px;
      border-radius: calc(10px * var(--radius-scale));
      background: var(--bg-hover);
      border: 1px solid var(--border-color);
    }

    .ws-switch.ws-switch-collapsed {
      flex-direction: column;
    }

    .ws-option {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      padding: 0.45rem 0.5rem;
      border: none;
      border-radius: calc(7px * var(--radius-scale));
      background: transparent;
      color: var(--text-secondary);
      font: inherit;
      font-size: 0.78rem;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: all 200ms ease;
    }

    .ws-option i { font-size: 0.85rem; }

    .ws-option:hover { color: var(--text-color); }

    .ws-option.active {
      background: var(--bg-secondary);
      color: var(--primary-light);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }

    .ws-option:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.25rem 0.25rem;
    }

    .logo.logo-centered {
      justify-content: center;
    }

    .logo-mark {
      width: 36px;
      height: 36px;
      border-radius: calc(10px * var(--radius-scale));
      background: var(--gradient-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--primary-color) calc(35% * var(--glow-strength)), transparent);
    }

    .logo-mark {
      color: #fff;
    }

    .logo-text {
      font-size: 1.2rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      background: var(--gradient-primary);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      white-space: nowrap;
    }

    /* Nav */
    .sidebar-nav {
      flex: 1;
      padding: 0.75rem 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow-y: auto;
      overflow-x: hidden;
    }

    .sidebar-nav::-webkit-scrollbar { width: 3px; }
    .sidebar-nav::-webkit-scrollbar-track { background: transparent; }
    .sidebar-nav::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: calc(99px * var(--radius-scale)); }

    .nav-section {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .nav-item {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.625rem 0.75rem;
      color: var(--text-secondary);
      text-decoration: none;
      border-radius: calc(10px * var(--radius-scale));
      transition: all 200ms cubic-bezier(0.4, 0, 0.2, 1);
      cursor: pointer;
      border: none;
      background: transparent;
      width: 100%;
      font-size: 0.9rem;
      font-weight: 500;
      font-family: inherit;
      white-space: nowrap;
    }

    .nav-item:hover {
      background: var(--bg-hover);
      color: var(--text-color);
    }

    .nav-item:hover .nav-icon-wrap {
      background: color-mix(in srgb, var(--primary-color) 15%, transparent);
      color: var(--primary-light);
    }

    .nav-item.active {
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      color: var(--primary-light);
    }

    .nav-item.active .nav-icon-wrap {
      background: var(--gradient-primary);
      color: #fff;
      box-shadow: 0 4px 12px color-mix(in srgb, var(--primary-color) calc(40% * var(--glow-strength)), transparent);
    }

    .nav-item.active .nav-active-indicator {
      opacity: 1;
    }

    .nav-icon-wrap {
      width: 32px;
      height: 32px;
      border-radius: var(--border-radius-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      background: transparent;
      color: var(--text-muted);
      transition: all 200ms ease;
    }

    .nav-icon-wrap i {
      font-size: 1rem;
    }

    .nav-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 16px;
      height: 16px;
      border-radius: var(--border-radius-full);
      background: var(--danger-color, #ef4444);
      color: #fff;
      font-size: 0.6rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 3px;
      line-height: 1;
      pointer-events: none;
    }

    .logout-icon {
      color: var(--danger-color);
    }

    .nav-label {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 0.875rem;
    }

    .nav-active-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--primary-color);
      opacity: 0;
      margin-left: auto;
      flex-shrink: 0;
      transition: opacity 200ms ease;
    }

    .sidebar.collapsed .nav-item {
      justify-content: center;
      padding: 0.625rem;
    }

    .sidebar.collapsed .nav-item:hover .nav-label,
    .sidebar.collapsed .nav-item .nav-label {
      display: none;
    }

    /* Tip section — always visible, never scrolls with nav items */
    .sidebar-tip {
      padding: 0 0.75rem 0.625rem;
      flex-shrink: 0;   /* never compressed regardless of nav item count */
    }

    .sidebar-tip.tip-collapsed {
      padding: 0 0.75rem 0.625rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      flex-shrink: 0;
    }

    .tip-divider {
      height: 1px;
      background: var(--border-color);
      margin-bottom: 0.75rem;
    }

    /* Footer */
    .sidebar-footer {
      padding: 0.75rem;
      flex-shrink: 0;
    }

    .sidebar-divider {
      height: 1px;
      background: var(--border-color);
      margin-bottom: 0.75rem;
    }

    .logout-btn:hover {
      background: rgba(244, 63, 94, 0.1) !important;
      color: var(--danger-color) !important;
    }

    .logout-btn:hover .logout-icon {
      background: rgba(244, 63, 94, 0.15);
    }

    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        box-shadow: none;
      }

      .sidebar:not(.collapsed) {
        transform: translateX(0);
        box-shadow: 0 0 60px rgba(0, 0, 0, 0.8);
      }
    }
  `],
})
export class SidebarComponent implements OnInit {
  private authService = inject(AuthService);
  private injector    = inject(Injector);
  readonly workspace  = inject(WorkspaceService);

  isCollapsed = input<boolean>(false);
  toggleCollapse = output<void>();

  /** Only the active workspace's items; profile / settings live in the top bar. */
  navItems = computed<NavItem[]>(() => this.workspace.current().navItems);

  /** Badge sources declared by any workspace, resolved once (they are root services). */
  private badges = new Map<NavItem, NavBadgeSource>(
    this.workspace.workspaces
      .flatMap((w) => w.navItems)
      .filter((item) => item.badge)
      .map((item) => [item, this.injector.get(item.badge!)] as const),
  );

  ngOnInit(): void {
    this.badges.forEach((source) => source.refresh());
  }

  /** 0 hides the badge. */
  badgeCount(item: NavItem): number {
    return this.badges.get(item)?.unreadCount() ?? 0;
  }

  handleLogout(): void {
    this.authService.logout();
  }
}
