import { Component, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { ProjectSummary, Task } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';
import { BoardComponent } from '../components/board.component';
import { NotesPanelComponent } from '../components/notes-panel.component';
import { IdeasEditorComponent } from '../components/ideas-editor.component';
import { ProjectFormDialogComponent } from '../components/project-form-dialog.component';

type Tab = 'board' | 'notes' | 'ideas';

/** A project: Tablero (drag & drop) · Notas (own + its tasks') · Ideas (Markdown document). */
@Component({
  selector: 'app-project-detail-page',
  standalone: true,
  imports: [
    RouterLink, ButtonModule, TranslatePipe, DateFormatPipe,
    BoardComponent, NotesPanelComponent, IdeasEditorComponent, ProjectFormDialogComponent,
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
            </button>
          }
        </div>

        @switch (tab()) {
          @case ('board') {
            <div class="tab-actions">
              <p-button severity="contrast" size="small" icon="pi pi-plus" [label]="'projects.quick.button' | translate" (onClick)="quick.open({ projectId: p.id })" />
              <span class="muted hint">{{ 'projects.board.hint' | translate }}</span>
            </div>
            <app-board [tasks]="tasks()" (changed)="reloadTasks()" />
          }
          @case ('notes') {
            <app-notes-panel [projectId]="p.id" />
          }
          @case ('ideas') {
            <app-ideas-editor [projectId]="p.id" />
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
    .tab-actions { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    @media (max-width: 640px) {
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
  tab = signal<Tab>(this.route.snapshot.queryParamMap.get('tab') === 'ideas' ? 'ideas' : 'board');
  showForm = signal(false);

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

  private fail(notFound: boolean): void {
    this.loading.set(false);
    this.error.set(true);
    this.notFound.set(notFound);
  }

  private toastError(): void {
    this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
  }
}
