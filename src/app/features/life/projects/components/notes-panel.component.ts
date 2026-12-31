import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { NOTE_TYPES, Note, NoteType } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { AppDialogService } from '@shared/services/dialog.service';
import { ProjectsService } from '../services/projects.service';
import { QuickTaskService } from '../services/quick-task.service';

interface Draft {
  id: string | null;
  type: NoteType;
  title: string;
  body: string;
  isPinned: boolean;
}

const EMPTY: Draft = { id: null, type: 'note', title: '', body: '', isPinned: false };

/**
 * Notes of a project (its own + its tasks', each labelled with its source) or of a task.
 * Filter by type, pinned first. Body is edited in a textarea and shown as plain text.
 */
@Component({
  selector: 'app-notes-panel',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, ButtonModule, InputTextModule, TranslatePipe],
  template: `
    <div class="toolbar">
      <div class="chips" role="radiogroup" [attr.aria-label]="'projects.notes.filter' | translate">
        <button type="button" class="chip" [class.active]="!typeFilter()" (click)="setFilter(null)">{{ 'projects.all' | translate }}</button>
        @for (t of noteTypes; track t) {
          <button type="button" class="chip" [class.active]="typeFilter() === t" (click)="setFilter(t)">{{ 'projects.noteType.' + t | translate }}</button>
        }
      </div>
      @if (!draft()) {
        <p-button severity="contrast" icon="pi pi-plus" [label]="'projects.notes.new' | translate" (onClick)="edit()" />
      }
    </div>

    @if (draft(); as d) {
      <form class="panel editor" (ngSubmit)="save()">
        <div class="row">
          <input pInputText name="title" [(ngModel)]="d.title" [placeholder]="'projects.field.title' | translate" required />
          <select class="native-select type" name="type" [(ngModel)]="d.type" [attr.aria-label]="'projects.field.type' | translate">
            @for (t of noteTypes; track t) {
              <option [ngValue]="t">{{ 'projects.noteType.' + t | translate }}</option>
            }
          </select>
        </div>
        <textarea class="native-textarea" name="body" [(ngModel)]="d.body" [placeholder]="'projects.notes.bodyPlaceholder' | translate"></textarea>
        <label class="check"><input type="checkbox" name="pinned" [(ngModel)]="d.isPinned" /> {{ 'projects.notes.pin' | translate }}</label>
        <div class="actions">
          <p-button type="button" [text]="true" severity="secondary" [label]="'projects.cancel' | translate" (onClick)="draft.set(null)" />
          <p-button type="submit" severity="contrast" [label]="'projects.save' | translate" [loading]="saving()" [disabled]="!d.title.trim()" />
        </div>
      </form>
    }

    @if (loading()) {
      <div class="state"><i class="pi pi-spin pi-spinner"></i>{{ 'projects.loading' | translate }}</div>
    } @else if (error()) {
      <div class="state">
        <i class="pi pi-exclamation-circle"></i>{{ 'projects.loadError' | translate }}
        <p-button [outlined]="true" severity="contrast" size="small" [label]="'projects.retry' | translate" (onClick)="load()" />
      </div>
    } @else if (notes().length === 0) {
      <div class="state"><i class="pi pi-file"></i>{{ 'projects.notes.empty' | translate }}</div>
    } @else {
      <ul class="notes">
        @for (note of notes(); track note.id) {
          <li class="panel note">
            <div class="head">
              <div class="title-row">
                @if (note.isPinned) {
                  <i class="pi pi-thumbtack" [attr.aria-label]="'projects.notes.pinned' | translate"></i>
                }
                <h4>{{ note.title }}</h4>
              </div>
              <div class="tags">
                <span class="tag">{{ 'projects.noteType.' + note.type | translate }}</span>
                @if (projectId()) {
                  @if (note.task; as t) {
                    <a class="tag source" [routerLink]="['/life/projects/tasks', t.id]"><i class="pi pi-check-square"></i>{{ t.title }}</a>
                  } @else {
                    <span class="tag source"><i class="pi pi-folder"></i>{{ 'projects.notes.fromProject' | translate }}</span>
                  }
                }
              </div>
            </div>
            @if (note.body) {
              <p class="body">{{ note.body }}</p>
            }
            <div class="foot">
              <span class="muted">{{ note.updatedAt | date: 'dd/MM/yyyy HH:mm' }}</span>
              <div class="note-actions">
                <button type="button" class="link" (click)="createTask(note)">{{ 'projects.notes.createTask' | translate }}</button>
                <button type="button" class="link" (click)="togglePin(note)">{{ (note.isPinned ? 'projects.notes.unpin' : 'projects.notes.pin') | translate }}</button>
                <button type="button" class="link" (click)="edit(note)">{{ 'projects.edit' | translate }}</button>
                <button type="button" class="link" (click)="remove(note)">{{ 'projects.delete' | translate }}</button>
              </div>
            </div>
          </li>
        }
      </ul>
    }
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    :host { display: flex; flex-direction: column; gap: 0.85rem; }
    .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .editor { display: flex; flex-direction: column; gap: 0.65rem; }
    .row { display: flex; gap: 0.5rem; }
    .row input { flex: 1; min-width: 0; }
    .row .type { width: auto; }
    .check { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: var(--text-secondary); }
    .actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
    .notes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
    .note { display: flex; flex-direction: column; gap: 0.5rem; }
    .head { display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
    .title-row { display: flex; align-items: center; gap: 0.4rem; min-width: 0; }
    h4 { margin: 0; font-size: 0.95rem; color: var(--text-color); overflow-wrap: anywhere; }
    .tags { display: flex; gap: 0.35rem; flex-wrap: wrap; }
    .source { text-decoration: none; max-width: 16rem; overflow: hidden; text-overflow: ellipsis; }
    a.source:hover { color: var(--text-color); }
    .body { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.88rem; line-height: 1.5; color: var(--text-color); }
    .foot { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .note-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .link { background: none; border: none; padding: 0; font: inherit; font-size: 0.8rem; color: var(--text-secondary); text-decoration: underline; cursor: pointer; }
    .link:hover { color: var(--text-color); }
    @media (max-width: 640px) { .row { flex-direction: column; } }
  `],
})
export class NotesPanelComponent {
  private service = inject(ProjectsService);
  private quick = inject(QuickTaskService);
  private messages = inject(MessageService);
  private dialogs = inject(AppDialogService);
  private ts = inject(TranslationService);

  /** Exactly one of them. */
  projectId = input<string | null>(null);
  taskId = input<string | null>(null);
  /** Project to preselect in "Crear tarea" when listing a task's notes. */
  prefillProjectId = input<string | null>(null);

  readonly noteTypes = NOTE_TYPES;
  notes = signal<Note[]>([]);
  loading = signal(true);
  error = signal(false);
  saving = signal(false);
  typeFilter = signal<NoteType | null>(null);
  draft = signal<Draft | null>(null);

  constructor() {
    effect(() => {
      this.projectId();
      this.taskId();
      this.typeFilter();
      untracked(() => this.load());
    });
  }

  setFilter(type: NoteType | null): void {
    this.typeFilter.set(type);
  }

  load(): void {
    const ref = this.ref();
    if (!ref) return;
    this.loading.set(true);
    this.error.set(false);
    this.service.listNotes(ref, this.typeFilter()).subscribe({
      next: (list) => {
        this.notes.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }

  edit(note?: Note): void {
    this.draft.set(note ? { id: note.id, type: note.type, title: note.title, body: note.body, isPinned: note.isPinned } : { ...EMPTY });
  }

  save(): void {
    const d = this.draft();
    const ref = this.ref();
    if (!d || !ref || !d.title.trim()) return;
    const body = { type: d.type, title: d.title.trim(), body: d.body, isPinned: d.isPinned };
    this.saving.set(true);
    const req = d.id ? this.service.updateNote(d.id, body) : this.service.createNote({ ...ref, ...body });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.draft.set(null);
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.toastError();
      },
    });
  }

  togglePin(note: Note): void {
    this.service.updateNote(note.id, { isPinned: !note.isPinned }).subscribe({
      next: () => this.load(),
      error: () => this.toastError(),
    });
  }

  remove(note: Note): void {
    this.dialogs
      .confirm({
        title: this.ts.t('projects.notes.deleteTitle'),
        message: this.ts.t('projects.notes.deleteConfirm'),
        icon: 'pi pi-trash',
        acceptLabel: this.ts.t('projects.delete'),
        rejectLabel: this.ts.t('projects.cancel'),
        severity: 'danger',
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.deleteNote(note.id).subscribe({ next: () => this.load(), error: () => this.toastError() });
      });
  }

  /** "Crear tarea" from a note: opens "+ Tarea" with the note title prefilled. */
  createTask(note: Note): void {
    this.quick.open({ title: note.title, projectId: this.projectId() ?? this.prefillProjectId() });
  }

  private ref(): { projectId: string } | { taskId: string } | null {
    const projectId = this.projectId();
    const taskId = this.taskId();
    if (projectId) return { projectId };
    if (taskId) return { taskId };
    return null;
  }

  private toastError(): void {
    this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.error') });
  }
}
