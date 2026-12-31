import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { AREAS, Area, ProjectSummary, TASK_TYPES, Task, TaskType, isBlocked } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';
import { BoardComponent } from '../components/board.component';

/** `null` = every project, `'none'` = tasks without a project. */
type ProjectFilter = string | null;

/**
 * General kanban: every task (projects not archived + tasks without project) in the
 * four columns, with filters. Dragging between columns changes the status.
 */
@Component({
  selector: 'app-board-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule, TranslatePipe, BoardComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ 'projects.board.title' | translate }}</h1>
          <p>{{ 'projects.board.subtitle' | translate }}</p>
        </div>
      </div>

      <div class="panel filters-panel">
        <div class="filters">
          <span class="search">
            <i class="pi pi-search" aria-hidden="true"></i>
            <input pInputText type="search" [ngModel]="search()" (ngModelChange)="search.set($event)"
              [placeholder]="'projects.board.search' | translate" [attr.aria-label]="'projects.board.search' | translate" />
          </span>
          <select class="native-select" [ngModel]="projectId()" (ngModelChange)="projectId.set($event)" [attr.aria-label]="'projects.field.project' | translate">
            <option [ngValue]="null">{{ 'projects.allProjects' | translate }}</option>
            <option ngValue="none">{{ 'projects.noProject' | translate }}</option>
            @for (p of projects(); track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
          </select>
          <select class="native-select" [ngModel]="type()" (ngModelChange)="type.set($event)" [attr.aria-label]="'projects.field.type' | translate">
            <option [ngValue]="null">{{ 'projects.board.allTypes' | translate }}</option>
            @for (t of types; track t) { <option [ngValue]="t">{{ 'projects.type.' + t | translate }}</option> }
          </select>
        </div>
        <div class="filters">
          <div class="chips" role="radiogroup" [attr.aria-label]="'projects.field.area' | translate">
            <button type="button" class="chip" [class.active]="!area()" (click)="area.set(null)">{{ 'projects.all' | translate }}</button>
            @for (a of areas; track a) {
              <button type="button" class="chip" [class.active]="area() === a" (click)="area.set(a)">{{ 'projects.area.' + a | translate }}</button>
            }
          </div>
          <span class="sep" aria-hidden="true"></span>
          <div class="chips">
            <button type="button" class="chip" [class.active]="onlyHigh()" [attr.aria-pressed]="onlyHigh()" (click)="onlyHigh.set(!onlyHigh())">
              <i class="pi pi-flag-fill"></i> {{ 'projects.priority.high' | translate }}
            </button>
            <button type="button" class="chip" [class.active]="onlyBlocked()" [attr.aria-pressed]="onlyBlocked()" (click)="onlyBlocked.set(!onlyBlocked())">
              <i class="pi pi-lock"></i> {{ 'projects.board.onlyBlocked' | translate }}
            </button>
            <button type="button" class="chip" [class.active]="hideDone()" [attr.aria-pressed]="hideDone()" (click)="hideDone.set(!hideDone())">
              <i class="pi pi-eye-slash"></i> {{ 'projects.board.hideDone' | translate }}
            </button>
          </div>
          @if (activeFilters()) {
            <button type="button" class="clear" (click)="clear()">{{ 'projects.board.clear' | translate }}</button>
          }
        </div>
        <p class="muted count">{{ filtered().length }} / {{ tasks().length }} {{ 'projects.board.tasks' | translate }}</p>
      </div>

      @if (loading()) {
        <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
      } @else if (error()) {
        <div class="state">
          <i class="pi pi-exclamation-circle"></i>{{ 'projects.loadError' | translate }}
          <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
        </div>
      } @else if (tasks().length === 0) {
        <div class="state">
          <i class="pi pi-inbox"></i>{{ 'projects.view.pending.empty' | translate }}
          <p-button [outlined]="true" severity="contrast" size="small" icon="pi pi-plus" [label]="'projects.quick.button' | translate" (onClick)="quick.open()" />
        </div>
      } @else {
        <span class="muted hint">{{ 'projects.board.generalHint' | translate }}</span>
        <app-board [tasks]="filtered()" [general]="true" (changed)="load(false)" />
      }
    </div>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .filters-panel { display: flex; flex-direction: column; gap: 0.65rem; padding: 0.85rem; }
    .filters .native-select { width: auto; min-width: 11rem; }
    .search { position: relative; flex: 1; min-width: 14rem; display: flex; }
    .search i { position: absolute; left: 0.7rem; top: 50%; transform: translateY(-50%); color: var(--text-secondary); font-size: 0.85rem; }
    .search input { width: 100%; padding-left: 2.1rem; }
    .chip i { font-size: 0.72rem; }
    .sep { width: 1px; align-self: stretch; background: var(--border-color); }
    .clear { background: none; border: none; padding: 0; font: inherit; font-size: 0.82rem; color: var(--text-secondary); text-decoration: underline; cursor: pointer; }
    .clear:hover { color: var(--text-color); }
    .count { margin: 0; font-size: 0.8rem; }
    .hint { font-size: 0.8rem; }
    @media (max-width: 640px) {
      .filters .native-select, .search { width: 100%; min-width: 0; }
      .sep { display: none; }
    }
  `],
})
export class BoardPage {
  private service = inject(ProjectsService);
  quick = inject(QuickTaskService);

  readonly areas = AREAS;
  readonly types = TASK_TYPES;

  tasks = signal<Task[]>([]);
  projects = signal<ProjectSummary[]>([]);
  loading = signal(true);
  error = signal(false);

  search = signal('');
  area = signal<Area | null>(null);
  projectId = signal<ProjectFilter>(null);
  type = signal<TaskType | null>(null);
  onlyHigh = signal(false);
  onlyBlocked = signal(false);
  hideDone = signal(false);

  activeFilters = computed(
    () =>
      !!this.search().trim() || !!this.area() || this.projectId() !== null || !!this.type() ||
      this.onlyHigh() || this.onlyBlocked() || this.hideDone(),
  );

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const area = this.area();
    const project = this.projectId();
    const type = this.type();
    return this.tasks().filter(
      (t) =>
        (!q || t.title.toLowerCase().includes(q) || (t.nextStep ?? '').toLowerCase().includes(q)) &&
        (!area || t.area === area) &&
        (project === null || (project === 'none' ? !t.projectId : t.projectId === project)) &&
        (!type || t.type === type) &&
        (!this.onlyHigh() || t.priority === 'high') &&
        (!this.onlyBlocked() || isBlocked(t)) &&
        (!this.hideDone() || t.status !== 'done'),
    );
  });

  constructor() {
    effect(() => {
      this.quick.version(); // reload after "+ Tarea"
      untracked(() => this.load());
    });
    this.service.listProjects().subscribe({ next: (p) => this.projects.set(p), error: () => undefined });
  }

  load(spinner = true): void {
    if (spinner) this.loading.set(true);
    this.error.set(false);
    this.service.listView('board').subscribe({
      next: (list) => {
        this.tasks.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  clear(): void {
    this.search.set('');
    this.area.set(null);
    this.projectId.set(null);
    this.type.set(null);
    this.onlyHigh.set(false);
    this.onlyBlocked.set(false);
    this.hideDone.set(false);
  }
}
