import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import {
  AREAS,
  Area,
  ChecklistItem,
  ProjectSummary,
  TASK_STATUSES,
  TASK_TYPES,
  Task,
  TaskLink,
  TaskPriority,
  TaskStatus,
  TaskType,
} from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { AppDialogService } from '@shared/services/dialog.service';
import { ProjectsService } from '../services/projects.service';
import { NotesPanelComponent } from '../components/notes-panel.component';

interface Form {
  title: string;
  projectId: string | null;
  area: Area;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  nextStep: string;
  description: string;
  plannedDate: string;
  dueDate: string;
  blockedReason: string;
  checklist: ChecklistItem[];
  links: TaskLink[];
}

const isHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/** Every field of a task (editable) + its notes. */
@Component({
  selector: 'app-task-detail-page',
  standalone: true,
  imports: [DatePipe, RouterLink, FormsModule, ButtonModule, InputTextModule, TranslatePipe, NotesPanelComponent],
  template: `
    <div class="page">
      <a class="back-link" [routerLink]="backLink()"><i class="pi pi-arrow-left"></i>{{ backLabel() | translate }}</a>

      @if (loading()) {
        <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
      } @else if (error()) {
        <div class="state">
          <i class="pi pi-exclamation-circle"></i>{{ (notFound() ? 'projects.notFound' : 'projects.loadError') | translate }}
          @if (!notFound()) {
            <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
          }
        </div>
      } @else if (form(); as f) {
        <form class="layout" (ngSubmit)="save()">
          <div class="main">
            <input pInputText class="title-input" name="title" [(ngModel)]="f.title" required [attr.aria-label]="'projects.field.title' | translate" />

            <div class="field">
              <label for="td-next">{{ 'projects.field.nextStep' | translate }}</label>
              <input pInputText id="td-next" name="nextStep" [(ngModel)]="f.nextStep" />
            </div>

            <div class="field">
              <label for="td-desc">{{ 'projects.field.description' | translate }}</label>
              <textarea id="td-desc" class="native-textarea" name="description" [(ngModel)]="f.description"></textarea>
            </div>

            <div class="field">
              <label for="td-blocked">{{ 'projects.field.blockedReason' | translate }}</label>
              <input pInputText id="td-blocked" name="blockedReason" [(ngModel)]="f.blockedReason" [placeholder]="'projects.task.blockedPlaceholder' | translate" />
            </div>

            <section class="panel sub">
              <h2>{{ 'projects.field.checklist' | translate }}
                @if (f.checklist.length) { <span class="muted">{{ doneCount() }}/{{ f.checklist.length }}</span> }
              </h2>
              <ul class="checklist">
                @for (item of f.checklist; track item.id; let i = $index) {
                  <li>
                    <label class="check">
                      <input type="checkbox" [name]="'chk-' + item.id" [(ngModel)]="item.isDone" />
                      <span [class.done]="item.isDone">{{ item.text }}</span>
                    </label>
                    <button type="button" class="icon-btn" [attr.aria-label]="'projects.delete' | translate" (click)="f.checklist.splice(i, 1)"><i class="pi pi-times"></i></button>
                  </li>
                }
              </ul>
              <div class="inline">
                <input pInputText name="newItem" [(ngModel)]="newItem" [placeholder]="'projects.task.addItem' | translate" (keydown.enter)="$event.preventDefault(); addItem()" />
                <p-button type="button" [outlined]="true" severity="contrast" icon="pi pi-plus" (onClick)="addItem()" [disabled]="!newItem.trim()" [attr.aria-label]="'projects.task.addItem' | translate" />
              </div>
            </section>

            <section class="panel sub">
              <h2>{{ 'projects.field.links' | translate }}</h2>
              <ul class="links">
                @for (link of f.links; track $index; let i = $index) {
                  <li>
                    <a [href]="link.url" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
                    <span class="muted url">{{ link.url }}</span>
                    <button type="button" class="icon-btn" [attr.aria-label]="'projects.delete' | translate" (click)="f.links.splice(i, 1)"><i class="pi pi-times"></i></button>
                  </li>
                }
              </ul>
              <div class="inline">
                <input pInputText name="linkLabel" [(ngModel)]="linkLabel" [placeholder]="'projects.task.linkLabel' | translate" />
                <input pInputText name="linkUrl" [(ngModel)]="linkUrl" placeholder="https://…" (keydown.enter)="$event.preventDefault(); addLink()" />
                <p-button type="button" [outlined]="true" severity="contrast" icon="pi pi-plus" (onClick)="addLink()" [disabled]="!linkLabel.trim() || !linkUrl.trim()" [attr.aria-label]="'projects.task.addLink' | translate" />
              </div>
              @if (linkError()) {
                <p class="error" role="alert">{{ 'projects.task.linkInvalid' | translate }}</p>
              }
            </section>
          </div>

          <aside class="side panel">
            <div class="field">
              <label for="td-status">{{ 'projects.field.status' | translate }}</label>
              <select id="td-status" class="native-select" name="status" [(ngModel)]="f.status">
                @for (s of statuses; track s) { <option [ngValue]="s">{{ 'projects.status.' + s | translate }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="td-project">{{ 'projects.field.project' | translate }}</label>
              <select id="td-project" class="native-select" name="projectId" [(ngModel)]="f.projectId" (ngModelChange)="onProject($event)">
                <option [ngValue]="null">{{ 'projects.noProject' | translate }}</option>
                @for (p of projects(); track p.id) { <option [ngValue]="p.id">{{ p.name }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="td-area">{{ 'projects.field.area' | translate }}</label>
              <select id="td-area" class="native-select" name="area" [(ngModel)]="f.area" [disabled]="!!f.projectId">
                @for (a of areas; track a) { <option [ngValue]="a">{{ 'projects.area.' + a | translate }}</option> }
              </select>
              @if (f.projectId) { <span class="muted">{{ 'projects.quick.areaInherited' | translate }}</span> }
            </div>
            <div class="field">
              <label for="td-type">{{ 'projects.field.type' | translate }}</label>
              <select id="td-type" class="native-select" name="type" [(ngModel)]="f.type">
                @for (t of types; track t) { <option [ngValue]="t">{{ 'projects.type.' + t | translate }}</option> }
              </select>
            </div>
            <label class="check">
              <input type="checkbox" name="priority" [ngModel]="f.priority === 'high'" (ngModelChange)="f.priority = $event ? 'high' : 'normal'" />
              {{ 'projects.priority.high' | translate }}
            </label>
            <div class="field">
              <label for="td-planned">{{ 'projects.field.plannedDate' | translate }}</label>
              <input pInputText type="date" id="td-planned" name="plannedDate" [(ngModel)]="f.plannedDate" />
            </div>
            <div class="field">
              <label for="td-due">{{ 'projects.field.dueDate' | translate }}</label>
              <input pInputText type="date" id="td-due" name="dueDate" [(ngModel)]="f.dueDate" />
            </div>
            @if (task()?.completedAt; as c) {
              <p class="muted">{{ 'projects.task.completedAt' | translate }} {{ c | date: 'dd/MM/yyyy HH:mm' }}</p>
            }
            <p-button type="submit" severity="contrast" styleClass="w-full" [label]="'projects.save' | translate" [loading]="saving()" [disabled]="!f.title.trim()" />
            <p-button type="button" [text]="true" severity="secondary" icon="pi pi-trash" [label]="'projects.task.delete' | translate" (onClick)="remove()" />
          </aside>
        </form>

        <section class="notes">
          <h2>{{ 'projects.detail.notes' | translate }}</h2>
          <app-notes-panel [taskId]="task()!.id" [prefillProjectId]="task()!.projectId" />
        </section>
      }
    </div>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 1rem; align-items: start; }
    .main { display: flex; flex-direction: column; gap: 0.9rem; }
    .side { display: flex; flex-direction: column; gap: 0.8rem; position: sticky; top: 4.5rem; }
    .title-input { font-size: 1.2rem; font-weight: 700; }
    .sub h2, .notes h2 { margin: 0 0 0.6rem; font-size: 0.95rem; color: var(--text-color); display: flex; gap: 0.5rem; align-items: baseline; }
    .checklist, .links { list-style: none; margin: 0 0 0.6rem; padding: 0; display: flex; flex-direction: column; gap: 0.35rem; }
    .checklist li, .links li { display: flex; align-items: center; gap: 0.5rem; }
    .check { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.88rem; color: var(--text-color); flex: 1; min-width: 0; }
    .check .done { text-decoration: line-through; color: var(--text-secondary); }
    .links a { color: var(--text-color); font-weight: 600; }
    .url { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .inline { display: flex; gap: 0.4rem; }
    .inline input { flex: 1; min-width: 0; }
    .icon-btn { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.2rem; }
    .icon-btn:hover { color: var(--text-color); }
    .error { margin: 0.4rem 0 0; font-size: 0.8rem; color: var(--text-color); font-weight: 600; }
    .notes { display: flex; flex-direction: column; gap: 0.6rem; }
    :host ::ng-deep .w-full { width: 100%; }
    @media (max-width: 860px) {
      .layout { grid-template-columns: 1fr; }
      .side { position: static; }
      .inline { flex-wrap: wrap; }
    }
  `],
})
export class TaskDetailPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private dialogs = inject(AppDialogService);
  private ts = inject(TranslationService);

  readonly areas = AREAS;
  readonly statuses = TASK_STATUSES;
  readonly types = TASK_TYPES;

  private id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id')!)), {
    initialValue: this.route.snapshot.paramMap.get('id')!,
  });

  task = signal<Task | null>(null);
  form = signal<Form | null>(null);
  projects = signal<ProjectSummary[]>([]);
  loading = signal(true);
  error = signal(false);
  notFound = signal(false);
  saving = signal(false);
  linkError = signal(false);
  newItem = '';
  linkLabel = '';
  linkUrl = '';

  backLink = computed(() => {
    const projectId = this.task()?.projectId;
    return projectId ? ['/life/projects/list', projectId] : ['/life/projects/pending'];
  });
  backLabel = computed(() => (this.task()?.projectId ? 'projects.task.backToProject' : 'projects.tab.pending'));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => this.load());
    });
    this.service.listProjects().subscribe({ next: (p) => this.projects.set(p), error: () => undefined });
  }

  doneCount(): number {
    return this.form()?.checklist.filter((i) => i.isDone).length ?? 0;
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.notFound.set(false);
    this.service.getTask(this.id()).subscribe({
      next: (task) => {
        this.setTask(task);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(true);
        this.notFound.set(err?.status === 404);
      },
    });
  }

  onProject(id: string | null): void {
    const project = this.projects().find((p) => p.id === id);
    const f = this.form();
    if (project && f) f.area = project.area;
  }

  addItem(): void {
    const text = this.newItem.trim();
    if (!text) return;
    this.form()!.checklist.push({ id: crypto.randomUUID(), text, isDone: false });
    this.newItem = '';
  }

  addLink(): void {
    const label = this.linkLabel.trim();
    const url = this.linkUrl.trim();
    if (!label || !url) return;
    if (!isHttpUrl(url)) {
      this.linkError.set(true);
      return;
    }
    this.linkError.set(false);
    this.form()!.links.push({ label, url });
    this.linkLabel = '';
    this.linkUrl = '';
  }

  save(): void {
    const f = this.form();
    if (!f || !f.title.trim()) return;
    this.saving.set(true);
    this.service
      .updateTask(this.id(), {
        ...f,
        title: f.title.trim(),
        plannedDate: f.plannedDate || null,
        dueDate: f.dueDate || null,
      })
      .subscribe({
        next: (task) => {
          this.saving.set(false);
          this.setTask(task);
          this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.saved') });
        },
        error: () => {
          this.saving.set(false);
          this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
        },
      });
  }

  remove(): void {
    this.dialogs
      .confirm({
        title: this.ts.t('projects.task.deleteTitle'),
        message: this.ts.t('projects.task.deleteConfirm'),
        icon: 'pi pi-trash',
        acceptLabel: this.ts.t('projects.delete'),
        rejectLabel: this.ts.t('projects.cancel'),
        severity: 'danger',
      })
      .subscribe((ok) => {
        if (!ok) return;
        const back = this.backLink();
        this.service.deleteTask(this.id()).subscribe({
          next: () => {
            this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.taskDeleted') });
            this.router.navigate(back);
          },
          error: () => this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') }),
        });
      });
  }

  private setTask(task: Task): void {
    this.task.set(task);
    this.form.set({
      title: task.title,
      projectId: task.projectId,
      area: task.area,
      type: task.type,
      status: task.status,
      priority: task.priority,
      nextStep: task.nextStep ?? '',
      description: task.description ?? '',
      plannedDate: task.plannedDate?.substring(0, 10) ?? '',
      dueDate: task.dueDate?.substring(0, 10) ?? '',
      blockedReason: task.blockedReason ?? '',
      checklist: task.checklist.map((i) => ({ ...i })),
      links: task.links.map((l) => ({ ...l })),
    });
  }
}
