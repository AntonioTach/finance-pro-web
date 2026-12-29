import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HabitOverview } from '@life/models/habit.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** One habit in the "Today" list: done-today toggle, consistency bar and streak. */
@Component({
  selector: 'app-habit-card',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="habit-card">
      @if (showToggle()) {
        <button
          type="button"
          class="check"
          [class.done]="item().isCompletedToday"
          [disabled]="busy()"
          [attr.aria-label]="(item().isCompletedToday ? 'habits.unmarkToday' : 'habits.markToday') | translate"
          (click)="toggle.emit()"
        >
          @if (item().isCompletedToday) { <i class="pi pi-check"></i> }
        </button>
      }

      <a class="body" [routerLink]="['/life/habits', item().habit.id]">
        <div class="title">
          <span class="name">{{ item().habit.name }}</span>
          @if (item().habit.category) {
            <span class="cat">{{ 'habits.category.' + item().habit.category | translate }}</span>
          }
        </div>
        <span class="min">{{ 'habits.minimum' | translate }}: {{ item().habit.minimumVersion }}</span>
        <div class="bar"><div class="fill" [style.width.%]="item().consistencyPercentage"></div></div>
      </a>

      <div class="stats">
        <strong>{{ item().consistencyPercentage }}%</strong>
        <span [title]="'habits.stats.current' | translate">{{ item().currentStreak }} 🔥</span>
      </div>
    </div>
  `,
  styles: [`
    .habit-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem 1.1rem;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: calc(14px * var(--radius-scale));
    }
    .check {
      width: 40px;
      height: 40px;
      flex-shrink: 0;
      border-radius: 50%;
      border: 2px solid var(--border-color);
      background: transparent;
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 200ms ease;
    }
    .check:hover:not(:disabled) { border-color: var(--primary-color); }
    .check.done { background: var(--gradient-primary); border-color: transparent; }
    .check:disabled { opacity: 0.6; cursor: wait; }
    .body { flex: 1; min-width: 0; text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 0.2rem; }
    .title { display: flex; align-items: baseline; gap: 0.5rem; min-width: 0; }
    .name { font-weight: 600; color: var(--text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cat, .min { font-size: 0.78rem; color: var(--text-secondary); }
    .min { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar { height: 6px; border-radius: calc(99px * var(--radius-scale)); background: var(--bg-hover); overflow: hidden; margin-top: 0.35rem; }
    .fill { height: 100%; background: var(--gradient-primary); transition: width 300ms ease; }
    .stats { display: flex; flex-direction: column; align-items: flex-end; font-size: 0.85rem; color: var(--text-secondary); }
    .stats strong { color: var(--text-color); font-size: 0.95rem; }
  `],
})
export class HabitCardComponent {
  item = input.required<HabitOverview>();
  showToggle = input(true);
  busy = input(false);
  toggle = output<void>();
}
