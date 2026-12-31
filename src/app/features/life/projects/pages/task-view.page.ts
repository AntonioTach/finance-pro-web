import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { AREAS, Area, ProjectSummary, Task, TaskStatus, TaskView } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';
import { TaskCardComponent } from '../components/task-card.component';

/**
 * The three global lists (route data `view`):
 * - Hoy: planned/due on or before the local today (no ideas, no done)
 * - Pendientes: pending / in progress / in review, filter by area and project
 * - Ideas: status idea, with "Pasar a pendiente"
 * Tasks of archived projects never show here (server rule).
 */
@Component({
  selector: 'app-task-view-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, TranslatePipe, TaskCardComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ 'projects.view.' + view() + '.title' | translate }}</h1>
          <p>{{ 'projects.view.' + view() + '.subtitle' | translate }}</p>
        </div>
      </div>

      @if (view() === 'pending') {
        <div class="filters">
          <div class="chips" role="radiogroup" [attr.aria-label]="'projects.field.area' | translate">
            <button type="button" class="chip" [class.active]="!area()" (click)="area.set(null)">{{ 'projects.all' | translate }}</button>
            @for (a of areas; track a) {
              <button type="button" class="chip" [class.active]="area() === a" (click)="area.set(a)">{{ 'projects.area.' + a | translate }}</button>
            }
          </div>
          <select class="native-select project-filter" [ngModel]="projectId()" (ngModelChange)="projectId.set($event)" [attr.aria-label]="'projects.field.project' | translate">
            <option [ngValue]="null">{{ 'projects.allProjects' | translate }}</option>
            @for (p of projects(); track p.id) {
              <option [ngValue]="p.id">{{ p.name }}</option>
            }
          </select>
        </div>
      }

      @if (loading()) {
        <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
      } @else if (error()) {
        <div class="state">
          <i class="pi pi-exclamation-circle"></i>{{ 'projects.loadError' | translate }}
          <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
        </div>
      } @else if (tasks().length === 0) {
        <div class="state">
          <i class="pi pi-inbox"></i>{{ 'projects.view.' + view() + '.empty' | translate }}
          <p-button [outlined]="true" severity="contrast" size="small" icon="pi pi-plus" [label]="'projects.quick.button' | translate" (onClick)="quick.open()" />
        </div>
      } @else {
        <div class="list">
          @for (task of tasks(); track task.id) {
            <div class="row">
              <app-task-card class="grow" [task]="task" [showProject]="true" (statusChange)="setStatus(task, $event)" />
              @if (view() === 'ideas') {
                <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.ideas.promote' | translate" (onClick)="setStatus(task, 'pending')" />
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .page { max-width: 860px; }
    .project-filter { width: auto; min-width: 12rem; }
    .row { display: flex; align-items: center; gap: 0.6rem; }
    .grow { flex: 1; min-width: 0; }
    @media (max-width: 640px) {
      .row { flex-direction: column; align-items: stretch; }
      .project-filter { width: 100%; }
    }
  `],
})
export class TaskViewPage {
  private route = inject(ActivatedRoute);
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);
  quick = inject(QuickTaskService);

  readonly areas = AREAS;
  view = toSignal(this.route.data.pipe(map((d) => d['view'] as TaskView)), {
    initialValue: this.route.snapshot.data['view'] as TaskView,
  });

  tasks = signal<Task[]>([]);
  projects = signal<ProjectSummary[]>([]);
  loading = signal(true);
  error = signal(false);
  area = signal<Area | null>(null);
  projectId = signal<string | null>(null);

  private filters = computed(() => ({ area: this.area(), projectId: this.projectId() }));

  constructor() {
    effect(() => {
      this.view();
      this.filters();
      this.quick.version(); // reload after "+ Tarea"
      untracked(() => this.load());
    });
    this.service.listProjects().subscribe({ next: (p) => this.projects.set(p), error: () => undefined });
  }

  load(spinner = true): void {
    if (spinner) this.loading.set(true);
    this.error.set(false);
    const view = this.view();
    this.service.listView(view, view === 'pending' ? this.filters() : {}).subscribe({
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

  setStatus(task: Task, status: TaskStatus): void {
    this.service.updateTask(task.id, { status }).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.statusChanged') });
        this.load(false);
      },
      error: () => this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') }),
    });
  }
}
