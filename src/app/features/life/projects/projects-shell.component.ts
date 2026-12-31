import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { QuickTaskDialogComponent } from './components/quick-task-dialog.component';
import { QuickTaskService } from './services/quick-task.service';

/** Projects section frame: Hoy · Pendientes · Tablero · Proyectos · Ideas + the section-wide "+ Tarea". */
@Component({
  selector: 'app-projects-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, ToastModule, ConfirmDialogModule, TranslatePipe, QuickTaskDialogComponent],
  template: `
    <p-toast />
    <p-confirmdialog />
    <header class="bar">
      <nav class="tabs" [attr.aria-label]="'nav.life.projects' | translate">
        @for (tab of tabs; track tab.route) {
          <a [routerLink]="tab.route" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: tab.exact }">
            {{ tab.label | translate }}
          </a>
        }
      </nav>
      <p-button severity="contrast" icon="pi pi-plus" [label]="'projects.quick.button' | translate" (onClick)="quick.open()" />
    </header>
    <router-outlet />
    <app-quick-task-dialog />
  `,
  styles: [`
    :host { display: block; }
    .bar {
      position: sticky;
      top: 0;
      z-index: 5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.75rem 2rem;
      max-width: 1200px;
      margin: 0 auto;
      background: var(--bg-color);
      border-bottom: 1px solid var(--border-color);
    }
    .tabs { display: flex; gap: 0.25rem; overflow-x: auto; scrollbar-width: none; }
    .tabs a {
      padding: 0.45rem 0.85rem;
      border-radius: var(--border-radius-full);
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 600;
      white-space: nowrap;
    }
    .tabs a:hover { color: var(--text-color); }
    .tabs a.active { background: var(--text-color); color: var(--bg-color); }
    @media (max-width: 640px) {
      .bar { padding: 0.6rem 1rem; }
      .tabs a { padding: 0.4rem 0.65rem; font-size: 0.85rem; }
    }
  `],
})
export class ProjectsShellComponent {
  quick = inject(QuickTaskService);

  readonly tabs = [
    { route: '/life/projects/today', label: 'projects.tab.today', exact: true },
    { route: '/life/projects/pending', label: 'projects.tab.pending', exact: true },
    { route: '/life/projects/board', label: 'projects.tab.board', exact: true },
    { route: '/life/projects/list', label: 'projects.tab.projects', exact: false },
    { route: '/life/projects/ideas', label: 'projects.tab.ideas', exact: true },
  ];
}
