import { Component, computed, input, output } from '@angular/core';
import { HabitLog } from '@life/models/habit.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { toLocalDateStr } from '@shared/utils/date.util';

const WEEKS = 15;

/** `iso` shifted by `days` local calendar days. */
function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toLocalDateStr(new Date(y, m - 1, d + days));
}

export interface HeatmapDayClick {
  date: string;
  log: HabitLog | undefined;
}

/**
 * GitHub-style calendar: one column per week (Monday on top), last 15 weeks.
 * Days between the start date and today can be clicked to mark / clear them.
 */
@Component({
  selector: 'app-habit-heatmap',
  standalone: true,
  imports: [TranslatePipe, DateFormatPipe],
  template: `
    <div class="grid">
      @for (week of weeks(); track week[0]) {
        <div class="week">
          @for (date of week; track date) {
            <button
              type="button"
              class="cell"
              [class]="'cell ' + cellClass(date)"
              [class.today]="date === today"
              [class.editable]="isEditable(date)"
              [disabled]="!isEditable(date)"
              [title]="(date | dateFormat:'dd/MM/yyyy') + (byDate().get(date)?.completed ? ' ✓' : '')"
              (click)="dayClick.emit({ date, log: byDate().get(date) })"
            ></button>
          }
        </div>
      }
    </div>
    <div class="legend">
      <span><i class="sw done"></i>{{ 'habits.legend.done' | translate }}</span>
      <span><i class="sw grace"></i>{{ 'habits.legend.grace' | translate }}</span>
      <span><i class="sw missed"></i>{{ 'habits.legend.missed' | translate }}</span>
    </div>
    @if (editable()) {
      <p class="hint">{{ 'habits.tapToEdit' | translate }}</p>
    }
  `,
  styles: [`
    :host { display: block; }
    .grid { display: flex; gap: 4px; overflow-x: auto; padding: 2px; }
    .week { display: flex; flex-direction: column; gap: 4px; }
    .cell {
      width: 16px;
      height: 16px;
      border-radius: var(--border-radius-xs);
      border: none;
      padding: 0;
      cursor: default;
    }
    .cell.future { background: transparent; }
    .cell.before { background: transparent; border: 1px solid var(--border-color); }
    .cell.missed { background: var(--bg-hover); }
    .cell.done { background: var(--primary-color); }
    .cell.grace { background: var(--primary-color); opacity: 0.5; }
    .cell.today { outline: 2px solid var(--text-color); outline-offset: 1px; }
    .cell.editable { cursor: pointer; }
    .cell.editable:hover { outline: 2px solid var(--primary-light); outline-offset: 1px; }
    .legend { display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 0.6rem; font-size: 0.75rem; color: var(--text-secondary); }
    .legend span { display: inline-flex; align-items: center; gap: 0.35rem; }
    .sw { width: 12px; height: 12px; border-radius: calc(3px * var(--radius-scale)); display: inline-block; }
    .sw.done { background: var(--primary-color); }
    .sw.grace { background: var(--primary-color); opacity: 0.5; }
    .sw.missed { background: var(--bg-hover); }
    .hint { margin: 0.4rem 0 0; font-size: 0.75rem; color: var(--text-secondary); }
  `],
})
export class HabitHeatmapComponent {
  logs = input.required<HabitLog[]>();
  startDate = input.required<string>();
  editable = input(false);
  dayClick = output<HeatmapDayClick>();

  readonly today = toLocalDateStr();

  byDate = computed(() => new Map(this.logs().map((l) => [l.date, l])));

  weeks = computed<string[][]>(() => {
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const first = addDays(this.today, -mondayOffset - (WEEKS - 1) * 7);
    return Array.from({ length: WEEKS }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)),
    );
  });

  isEditable(date: string): boolean {
    return this.editable() && date >= this.startDate() && date <= this.today;
  }

  cellClass(date: string): string {
    if (date > this.today) return 'future';
    if (date < this.startDate()) return 'before';
    const log = this.byDate().get(date);
    if (log?.completed && log.isGraceDay) return 'grace';
    if (log?.completed) return 'done';
    return 'missed';
  }
}
