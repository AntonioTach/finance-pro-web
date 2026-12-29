import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { HabitNote } from '@life/models/habit.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { HabitService } from '../services/habit.service';

/** Free notes of a habit (newest first). */
@Component({
  selector: 'app-habit-notes',
  standalone: true,
  imports: [DatePipe, FormsModule, ButtonModule, InputTextModule, TranslatePipe],
  template: `
    <form class="add" (ngSubmit)="add()">
      <input pInputText name="note" [(ngModel)]="text" [placeholder]="'habits.notes.placeholder' | translate" />
      <p-button type="submit" [label]="'habits.notes.add' | translate" [disabled]="!text.trim() || saving()" [loading]="saving()" />
    </form>
    @if (notes().length === 0) {
      <p class="muted">{{ 'habits.notes.empty' | translate }}</p>
    }
    <ul>
      @for (note of notes(); track note.id) {
        <li>
          <div>
            <p class="text">{{ note.text }}</p>
            <span class="muted">{{ note.createdAt | date: 'short' }}</span>
          </div>
          <button type="button" class="del" (click)="remove(note)">{{ 'habits.notes.delete' | translate }}</button>
        </li>
      }
    </ul>
  `,
  styles: [`
    .add { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; }
    .add input { flex: 1; min-width: 0; }
    ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    li { display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.75rem; border-radius: calc(10px * var(--radius-scale)); background: var(--bg-hover); }
    .text { margin: 0 0 0.25rem; white-space: pre-wrap; color: var(--text-color); font-size: 0.9rem; }
    .muted { color: var(--text-secondary); font-size: 0.75rem; margin: 0; }
    .del { background: none; border: none; color: var(--text-secondary); font-size: 0.75rem; cursor: pointer; align-self: flex-start; }
    .del:hover { color: var(--danger-color, #f43f5e); }
  `],
})
export class HabitNotesComponent implements OnInit {
  habitId = input.required<string>();

  private service = inject(HabitService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  notes = signal<HabitNote[]>([]);
  saving = signal(false);
  text = '';

  ngOnInit(): void {
    this.load();
  }

  add(): void {
    const text = this.text.trim();
    if (!text) return;
    this.saving.set(true);
    this.service.addNote(this.habitId(), text).subscribe({
      next: (note) => {
        this.text = '';
        this.notes.update((list) => [note, ...list]);
        this.saving.set(false);
      },
      error: () => this.fail(),
    });
  }

  remove(note: HabitNote): void {
    this.service.removeNote(this.habitId(), note.id).subscribe({
      next: () => this.notes.update((list) => list.filter((n) => n.id !== note.id)),
      error: () => this.fail(),
    });
  }

  private load(): void {
    this.service.notes(this.habitId()).subscribe({ next: (n) => this.notes.set(n), error: () => this.fail() });
  }

  private fail(): void {
    this.saving.set(false);
    this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.error') });
  }
}
