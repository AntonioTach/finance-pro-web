import { Component, effect, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { AREAS, Area, Project } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';

/** Create / edit a project (name, area, goal, due date). Changing the area moves its tasks too. */
@Component({
  selector: 'app-project-form-dialog',
  standalone: true,
  imports: [FormsModule, DialogModule, ButtonModule, InputTextModule, TranslatePipe],
  template: `
    <p-dialog
      [(visible)]="visible"
      [header]="(project() ? 'projects.form.editTitle' : 'projects.form.newTitle') | translate"
      [modal]="true"
      [draggable]="false"
      [dismissableMask]="true"
      [style]="{ width: '480px', maxWidth: '94vw' }"
    >
      <form class="form" (ngSubmit)="save()">
        <div class="field">
          <label for="pf-name">{{ 'projects.field.name' | translate }}</label>
          <input pInputText id="pf-name" name="name" [(ngModel)]="name" autocomplete="off" required />
        </div>
        <div class="field">
          <span class="label">{{ 'projects.field.area' | translate }}</span>
          <div class="chips" role="radiogroup">
            @for (a of areas; track a) {
              <button type="button" class="chip" role="radio" [attr.aria-checked]="area === a" [class.active]="area === a" (click)="area = a">
                {{ 'projects.area.' + a | translate }}
              </button>
            }
          </div>
          @if (project() && area !== project()!.area) {
            <span class="muted">{{ 'projects.form.areaCascade' | translate }}</span>
          }
        </div>
        <div class="field">
          <label for="pf-goal">{{ 'projects.field.goal' | translate }}</label>
          <textarea id="pf-goal" class="native-textarea short" name="goal" [(ngModel)]="goal"></textarea>
        </div>
        <div class="field">
          <label for="pf-due">{{ 'projects.field.dueDate' | translate }}</label>
          <input pInputText type="date" id="pf-due" name="due" [(ngModel)]="dueDate" />
        </div>
        <div class="actions">
          <p-button type="button" [text]="true" severity="secondary" [label]="'projects.cancel' | translate" (onClick)="visible.set(false)" />
          <p-button type="submit" severity="contrast" [label]="'projects.save' | translate" [loading]="saving()" [disabled]="!name.trim() || !area" />
        </div>
      </form>
    </p-dialog>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .form { display: flex; flex-direction: column; gap: 1rem; }
    .field .label { font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); }
    .short { min-height: 4rem; }
    .actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
  `],
})
export class ProjectFormDialogComponent {
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  visible = model(false);
  /** Project to edit; null = create. */
  project = input<Project | null>(null);
  saved = output<Project>();

  readonly areas = AREAS;
  saving = signal(false);
  name = '';
  area: Area | null = null;
  goal = '';
  dueDate = '';

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      const p = this.project();
      this.name = p?.name ?? '';
      this.area = p?.area ?? null;
      this.goal = p?.goal ?? '';
      this.dueDate = p?.dueDate?.substring(0, 10) ?? '';
    });
  }

  save(): void {
    if (!this.name.trim() || !this.area) return;
    const input = { name: this.name.trim(), area: this.area, goal: this.goal.trim() || null, dueDate: this.dueDate || null };
    const p = this.project();
    this.saving.set(true);
    (p ? this.service.updateProject(p.id, input) : this.service.createProject(input)).subscribe({
      next: (project) => {
        this.saving.set(false);
        this.visible.set(false);
        this.saved.emit(project);
      },
      error: () => {
        this.saving.set(false);
        this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
      },
    });
  }
}
