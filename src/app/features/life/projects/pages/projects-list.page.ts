import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { Project, ProjectSummary } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';
import { ProjectFormDialogComponent } from '../components/project-form-dialog.component';

/** Project cards (name, area, open tasks) + create. Archived ones behind a toggle. */
@Component({
  selector: 'app-projects-list-page',
  standalone: true,
  imports: [RouterLink, ButtonModule, TranslatePipe, DateFormatPipe, ProjectFormDialogComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ (archived() ? 'projects.list.archivedTitle' : 'projects.list.title') | translate }}</h1>
          <p>{{ 'projects.list.subtitle' | translate }}</p>
        </div>
        <p-button severity="contrast" icon="pi pi-plus" [label]="'projects.list.new' | translate" (onClick)="showForm.set(true)" />
      </div>

      @if (loading()) {
        <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
      } @else if (error()) {
        <div class="state">
          <i class="pi pi-exclamation-circle"></i>{{ 'projects.loadError' | translate }}
          <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
        </div>
      } @else if (projects().length === 0) {
        <div class="state">
          <i class="pi pi-folder-open"></i>{{ (archived() ? 'projects.list.emptyArchived' : 'projects.list.empty') | translate }}
        </div>
      } @else {
        <div class="grid">
          @for (p of projects(); track p.id) {
            <a class="panel card" [routerLink]="['/life/projects/list', p.id]">
              <h2>{{ p.name }}</h2>
              <div class="meta">
                <span class="tag">{{ 'projects.area.' + p.area | translate }}</span>
                @if (p.dueDate) {
                  <span class="tag"><i class="pi pi-calendar"></i>{{ p.dueDate | dateFormat: 'dd/MM/yyyy' }}</span>
                }
              </div>
              <p class="count"><strong>{{ p.openTaskCount }}</strong> {{ (p.openTaskCount === 1 ? 'projects.list.openOne' : 'projects.list.openMany') | translate }}</p>
            </a>
          }
        </div>
      }

      <button type="button" class="link-btn" (click)="archived.set(!archived())">
        {{ (archived() ? 'projects.list.backToActive' : 'projects.list.showArchived') | translate }}
      </button>
    </div>

    <app-project-form-dialog [(visible)]="showForm" (saved)="created($event)" />
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.85rem; }
    .card { display: flex; flex-direction: column; gap: 0.6rem; text-decoration: none; color: var(--text-color); transition: border-color var(--transition-fast); }
    .card:hover, .card:focus-visible { border-color: var(--text-color); }
    h2 { margin: 0; font-size: 1.02rem; font-weight: 700; overflow-wrap: anywhere; }
    .meta { display: flex; gap: 0.35rem; flex-wrap: wrap; }
    .tag i { font-size: 0.7rem; }
    .count { margin: 0; font-size: 0.85rem; color: var(--text-secondary); }
    .count strong { color: var(--text-color); font-size: 1.05rem; }
    .link-btn { background: none; border: none; padding: 0; font: inherit; font-size: 0.85rem; color: var(--text-secondary); text-decoration: underline; cursor: pointer; align-self: flex-start; }
    .link-btn:hover { color: var(--text-color); }
  `],
})
export class ProjectsListPage {
  private service = inject(ProjectsService);
  private router = inject(Router);
  private quick = inject(QuickTaskService);

  projects = signal<ProjectSummary[]>([]);
  loading = signal(true);
  error = signal(false);
  archived = signal(false);
  showForm = signal(false);

  constructor() {
    effect(() => {
      this.archived();
      this.quick.version();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.service.listProjects(this.archived()).subscribe({
      next: (list) => {
        this.projects.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  created(project: Project): void {
    this.router.navigate(['/life/projects/list', project.id]);
  }
}
