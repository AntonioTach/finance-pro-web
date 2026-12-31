import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { IdeaDoc } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { MarkdownComponent } from '@shared/components/markdown/markdown.component';
import { ProjectsService } from '../services/projects.service';

/**
 * An "Ideas" document in Markdown: rendered when reading, a textarea when editing.
 * `projectId` null = the general document.
 */
@Component({
  selector: 'app-ideas-editor',
  standalone: true,
  imports: [DatePipe, FormsModule, ButtonModule, TranslatePipe, MarkdownComponent],
  template: `
    @if (loading()) {
      <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
    } @else if (error()) {
      <div class="state">
        <i class="pi pi-exclamation-circle"></i>{{ 'projects.loadError' | translate }}
        <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
      </div>
    } @else if (editing()) {
      <div class="panel editor">
        <div class="mode" role="tablist">
          <button type="button" role="tab" [attr.aria-selected]="!preview()" [class.active]="!preview()" (click)="preview.set(false)">{{ 'projects.ideas.write' | translate }}</button>
          <button type="button" role="tab" [attr.aria-selected]="preview()" [class.active]="preview()" (click)="preview.set(true)">{{ 'projects.ideas.preview' | translate }}</button>
        </div>
        @if (preview()) {
          <div class="preview">
            @if (draft.trim()) { <app-markdown [text]="draft" /> } @else { <p class="muted">{{ 'projects.ideas.emptyPreview' | translate }}</p> }
          </div>
        } @else {
          <textarea
            class="native-textarea doc"
            [(ngModel)]="draft"
            [placeholder]="'projects.ideas.placeholder' | translate"
            [attr.aria-label]="'projects.tab.ideas' | translate"
          ></textarea>
          <p class="muted help">{{ 'projects.ideas.help' | translate }}</p>
        }
        <div class="actions">
          <p-button type="button" [text]="true" severity="secondary" [label]="'projects.cancel' | translate" (onClick)="cancel()" />
          <p-button type="button" severity="contrast" [label]="'projects.save' | translate" [loading]="saving()" (onClick)="save()" />
        </div>
      </div>
    } @else if (doc()?.body?.trim()) {
      <div class="panel doc-view">
        <div class="view-head">
          @if (doc()?.updatedAt; as u) { <span class="muted">{{ 'projects.ideas.updated' | translate }} {{ u | date: 'dd/MM/yyyy HH:mm' }}</span> }
          <p-button [outlined]="true" severity="contrast" size="small" icon="pi pi-pencil" [label]="'projects.edit' | translate" (onClick)="edit()" />
        </div>
        <app-markdown [text]="doc()!.body" />
      </div>
    } @else {
      <div class="state">
        <i class="pi pi-lightbulb"></i>{{ 'projects.ideas.empty' | translate }}
        <p-button severity="contrast" size="small" icon="pi pi-pencil" [label]="'projects.ideas.start' | translate" (onClick)="edit()" />
      </div>
    }
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    :host { display: block; }
    .editor { display: flex; flex-direction: column; gap: 0.7rem; }
    .mode { display: flex; gap: 0.25rem; }
    .mode button {
      background: none; border: 1px solid transparent; font: inherit; font-size: 0.85rem; font-weight: 600;
      color: var(--text-secondary); padding: 0.3rem 0.75rem; border-radius: var(--border-radius-full); cursor: pointer;
    }
    .mode button.active { color: var(--bg-color); background: var(--text-color); }
    .doc { min-height: 18rem; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.86rem; }
    .preview { min-height: 18rem; padding: 0.25rem 0.1rem; }
    .help { margin: 0; font-size: 0.78rem; }
    .actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
    .doc-view { display: flex; flex-direction: column; gap: 0.75rem; }
    .view-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
  `],
})
export class IdeasEditorComponent {
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  projectId = input<string | null>(null);

  doc = signal<IdeaDoc | null>(null);
  loading = signal(true);
  error = signal(false);
  editing = signal(false);
  preview = signal(false);
  saving = signal(false);
  draft = '';

  constructor() {
    effect(() => {
      this.projectId();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.service.getIdeas(this.projectId()).subscribe({
      next: (doc) => {
        this.doc.set(doc);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  edit(): void {
    this.draft = this.doc()?.body ?? '';
    this.preview.set(false);
    this.editing.set(true);
  }

  cancel(): void {
    this.editing.set(false);
  }

  save(): void {
    this.saving.set(true);
    this.service.saveIdeas(this.projectId(), this.draft).subscribe({
      next: (doc) => {
        this.doc.set(doc);
        this.saving.set(false);
        this.editing.set(false);
        this.messages.add({ severity: 'success', summary: this.ts.t('projects.msg.saved') });
      },
      error: () => {
        this.saving.set(false);
        this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
      },
    });
  }
}
