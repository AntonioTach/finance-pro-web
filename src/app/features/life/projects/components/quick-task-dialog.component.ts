import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { AREAS, Area, ProjectSummary } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';

/** "+ Tarea": asks only for title and area; the project is optional (then its area wins). */
@Component({
  selector: 'app-quick-task-dialog',
  standalone: true,
  imports: [FormsModule, DialogModule, ButtonModule, InputTextModule, TranslatePipe],
  template: `
    <p-dialog
      [visible]="quick.visible()"
      (visibleChange)="quick.visible.set($event)"
      [header]="'projects.quick.title' | translate"
      [modal]="true"
      [draggable]="false"
      [dismissableMask]="true"
      [style]="{ width: '460px', maxWidth: '94vw' }"
    >
      <form class="form" (ngSubmit)="save()">
        <div class="field">
          <label for="qt-title">{{ 'projects.field.title' | translate }}</label>
          <input pInputText id="qt-title" name="title" [(ngModel)]="title" autocomplete="off" required />
        </div>

        <div class="field">
          <label for="qt-project">{{ 'projects.field.project' | translate }}</label>
          <select id="qt-project" class="native-select" name="project" [(ngModel)]="projectId" (ngModelChange)="onProject($event)">
            <option [ngValue]="null">{{ 'projects.noProject' | translate }}</option>
            @for (p of projects(); track p.id) {
              <option [ngValue]="p.id">{{ p.name }}</option>
            }
          </select>
        </div>

        <div class="field">
          <span class="label">{{ 'projects.field.area' | translate }}</span>
          <div class="chips" role="radiogroup">
            @for (a of areas; track a) {
              <button
                type="button"
                class="chip"
                role="radio"
                [attr.aria-checked]="area === a"
                [class.active]="area === a"
                [disabled]="!!projectId"
                (click)="area = a"
              >{{ 'projects.area.' + a | translate }}</button>
            }
          </div>
          @if (projectId) {
            <span class="muted">{{ 'projects.quick.areaInherited' | translate }}</span>
          }
        </div>

        <div class="actions">
          <p-button type="button" [text]="true" severity="secondary" [label]="'projects.cancel' | translate" (onClick)="quick.visible.set(false)" />
          <p-button type="submit" severity="contrast" [label]="'projects.quick.create' | translate" [loading]="saving()" [disabled]="!title.trim() || !area" />
        </div>
      </form>
    </p-dialog>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .form { display: flex; flex-direction: column; gap: 1rem; }
    .field .label { font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); }
    .chip:disabled { opacity: 0.5; cursor: default; }
    .actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `],
})
export class QuickTaskDialogComponent {
  quick = inject(QuickTaskService);
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  readonly areas = AREAS;
  projects = signal<ProjectSummary[]>([]);
  saving = signal(false);

  title = '';
  area: Area | null = null;
  projectId: string | null = null;

  constructor() {
    // Reset the form (and refresh the project list) every time it opens.
    effect(() => {
      if (!this.quick.visible()) return;
      const prefill = this.quick.prefill();
      this.title = prefill.title ?? '';
      this.projectId = prefill.projectId ?? null;
      this.area = null;
      this.service.listProjects().subscribe({
        next: (list) => {
          this.projects.set(list);
          this.onProject(this.projectId);
        },
        error: () => this.projects.set([]),
      });
    });
  }

  onProject(id: string | null): void {
    const project = this.projects().find((p) => p.id === id);
    if (project) this.area = project.area;
  }

  save(): void {
    if (!this.title.trim() || !this.area) return;
    this.saving.set(true);
    this.service
      .createTask({ title: this.title.trim(), area: this.area, projectId: this.projectId ?? undefined })
      .subscribe({
        next: (task) => {
          this.saving.set(false);
          this.quick.created(task);
          this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.taskCreated') });
        },
        error: () => {
          this.saving.set(false);
          this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
        },
      });
  }
}
