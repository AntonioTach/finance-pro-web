import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { ProjectSummary, Task, TaskStatus } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';
import { BoardComponent } from '../components/board.component';
import { NotesPanelComponent } from '../components/notes-panel.component';
import { TaskCardComponent } from '../components/task-card.component';
import { ProjectFormDialogComponent } from '../components/project-form-dialog.component';

type Tab = 'board' | 'notes' | 'ideas';

/** A project: Tablero (drag & drop) · Notas (own + its tasks') · Ideas. */
@Component({
  selector: 'app-project-detail-page',
  standalone: true,
  imports: [
    RouterLink, FormsModule, ButtonModule, InputTextModule, TranslatePipe, DateFormatPipe,
    BoardComponent, NotesPanelComponent, TaskCardComponent, ProjectFormDialogComponent,
  ],
  template: `
    <div class="page">
      <a class="back-link" routerLink="/life/projects/list"><i class="pi pi-arrow-left"></i>{{ 'projects.tab.projects' | translate }}</a>

      @if (loading()) {
        <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
      } @else if (error()) {
        <div class="state">
          <i class="pi pi-exclamation-circle"></i>{{ (notFound() ? 'projects.notFound' : 'projects.loadError') | translate }}
          @if (!notFound()) {
            <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
          }
        </div>
      } @else if (project(); as p) {
        <div class="page-header">
          <div>
            <h1>{{ p.name }}</h1>
            <div class="meta">
              <span class="tag">{{ 'projects.area.' + p.area | translate }}</span>
              @if (p.dueDate) {
                <span class="tag"><i class="pi pi-calendar"></i>{{ p.dueDate | dateFormat: 'dd/MM/yyyy' }}</span>
              }
              @if (p.isArchived) {
                <span class="tag strong"><i class="pi pi-box"></i>{{ 'projects.archived' | translate }}</span>
              }
            </div>
            @if (p.goal) {
              <p class="goal">{{ p.goal }}</p>
            }
          </div>
          <div class="head-actions">
            <p-button [outlined]="true" severity="contrast" icon="pi pi-pencil" [label]="'projects.edit' | translate" (onClick)="showForm.set(true)" />
            <p-button [text]="true" severity="secondary" [icon]="p.isArchived ? 'pi pi-replay' : 'pi pi-box'"
              [label]="(p.isArchived ? 'projects.unarchive' : 'projects.archive') | translate" (onClick)="toggleArchive()" />
          </div>
        </div>

        <div class="tabs" role="tablist">
          @for (t of tabs; track t) {
            <button type="button" role="tab" [attr.aria-selected]="tab() === t" [class.active]="tab() === t" (click)="tab.set(t)">
              {{ 'projects.detail.' + t | translate }}
              @if (t === 'ideas' && ideas().length) { <span class="badge">{{ ideas().length }}</span> }
            </button>
          }
        </div>

        @switch (tab()) {
          @case ('board') {
            <div class="tab-actions">
              <p-button severity="contrast" size="small" icon="pi pi-plus" [label]="'projects.quick.button' | translate" (onClick)="quick.open({ projectId: p.id })" />
              <span class="muted hint">{{ 'projects.board.hint' | translate }}</span>
            </div>
            <app-board [tasks]="boardTasks()" (changed)="reloadTasks()" />
          }
          @case ('notes') {
            <app-notes-panel [projectId]="p.id" />
          }
          @case ('ideas') {
            <form class="idea-form" (ngSubmit)="addIdea()">
              <input pInputText name="idea" [(ngModel)]="ideaTitle" [placeholder]="'projects.ideas.placeholder' | translate" />
              <p-button type="submit" severity="contrast" [label]="'projects.ideas.add' | translate" [disabled]="!ideaTitle.trim()" />
            </form>
            @if (ideas().length === 0) {
              <div class="state"><i class="pi pi-lightbulb"></i>{{ 'projects.view.ideas.empty' | translate }}</div>
            } @else {
              <div class="list">
                @for (task of ideas(); track task.id) {
                  <div class="row">
                    <app-task-card class="grow" [task]="task" (statusChange)="setStatus(task, $event)" />
                    <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.ideas.promote' | translate" (onClick)="setStatus(task, 'pending')" />
                  </div>
                }
              </div>
            }
          }
        }
      }
    </div>

    <app-project-form-dialog [(visible)]="showForm" [project]="project()" (saved)="load()" />
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .meta { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-top: 0.4rem; }
    .tag i { font-size: 0.7rem; }
    .tag.strong { color: var(--text-color); border-color: var(--text-color); }
    .goal { white-space: pre-wrap; max-width: 60ch; }
    .head-actions { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .tabs { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--border-color); overflow-x: auto; }
    .tabs button {
      background: none; border: none; font: inherit; font-size: 0.9rem; font-weight: 600;
      color: var(--text-secondary); padding: 0.55rem 0.9rem; cursor: pointer;
      border-bottom: 2px solid transparent; margin-bottom: -1px; white-space: nowrap;
      display: inline-flex; align-items: center; gap: 0.4rem;
    }
    .tabs button:hover { color: var(--text-color); }
    .tabs button.active { color: var(--text-color); border-bottom-color: var(--text-color); }
    .badge { font-size: 0.72rem; border: 1px solid currentColor; border-radius: var(--border-radius-full); padding: 0 0.4rem; }
    .tab-actions { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .idea-form { display: flex; gap: 0.5rem; }
    .idea-form input { flex: 1; min-width: 0; }
    .row { display: flex; align-items: center; gap: 0.6rem; }
    .grow { flex: 1; min-width: 0; }
    @media (max-width: 640px) {
      .row { flex-direction: column; align-items: stretch; }
      .hint { display: none; }
    }
  `],
})
export class ProjectDetailPage {
  private route = inject(ActivatedRoute);
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);
  quick = inject(QuickTaskService);

  readonly tabs: Tab[] = ['board', 'notes', 'ideas'];
  private id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id')!)), {
    initialValue: this.route.snapshot.paramMap.get('id')!,
  });

  project = signal<ProjectSummary | null>(null);
  tasks = signal<Task[]>([]);
  loading = signal(true);
  error = signal(false);
  notFound = signal(false);
  tab = signal<Tab>('board');
  showForm = signal(false);
  ideaTitle = '';

  boardTasks = computed(() => this.tasks().filter((t) => t.status !== 'idea'));
  ideas = computed(() => this.tasks().filter((t) => t.status === 'idea'));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
    // A task created with "+ Tarea" may belong to this project.
    effect(() => {
      if (this.quick.version() === 0) return;
      untracked(() => this.reloadTasks());
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.notFound.set(false);
    this.service.getProject(this.id()).subscribe({
      next: (p) => {
        this.project.set(p);
        this.service.listProjectTasks(p.id).subscribe({
          next: (tasks) => {
            this.tasks.set(tasks);
            this.loading.set(false);
          },
          error: () => this.fail(false),
        });
      },
      error: (err) => this.fail(err?.status === 404),
    });
  }

  reloadTasks(): void {
    const p = this.project();
    if (!p) return;
    this.service.listProjectTasks(p.id).subscribe({ next: (t) => this.tasks.set(t), error: () => undefined });
  }

  toggleArchive(): void {
    const p = this.project()!;
    this.service.updateProject(p.id, { isArchived: !p.isArchived }).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.ts.t(p.isArchived ? 'projects.msg.unarchived' : 'projects.msg.archived') });
        this.load();
      },
      error: () => this.toastError(),
    });
  }

  addIdea(): void {
    const p = this.project()!;
    const title = this.ideaTitle.trim();
    if (!title) return;
    this.service.createTask({ title, area: p.area, projectId: p.id, status: 'idea' }).subscribe({
      next: () => {
        this.ideaTitle = '';
        this.reloadTasks();
      },
      error: () => this.toastError(),
    });
  }

  setStatus(task: Task, status: TaskStatus): void {
    this.service.updateTask(task.id, { status }).subscribe({
      next: () => {
        this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.statusChanged') });
        this.reloadTasks();
      },
      error: () => this.toastError(),
    });
  }

  private fail(notFound: boolean): void {
    this.loading.set(false);
    this.error.set(true);
    this.notFound.set(notFound);
  }

  private toastError(): void {
    this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
  }
}
