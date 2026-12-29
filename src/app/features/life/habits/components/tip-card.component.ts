import { Component, input } from '@angular/core';
import { HabitTip } from '@life/models/habit.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** A habit tip, with the "Atomic Habits" law it helps with. */
@Component({
  selector: 'app-tip-card',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div class="tip">
      <div class="tip-head">
        <span><i class="pi pi-lightbulb"></i> {{ titleKey() | translate }}</span>
        @if (tip().law) {
          <span>{{ 'habits.law.' + tip().law | translate }}</span>
        }
      </div>
      <p>{{ tip().text }}</p>
    </div>
  `,
  styles: [`
    .tip {
      border-radius: calc(14px * var(--radius-scale));
      padding: 1.1rem 1.25rem;
      background: var(--gradient-primary);
      color: #fff;
    }
    .tip-head {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.85;
      margin-bottom: 0.4rem;
    }
    p { margin: 0; font-size: 0.92rem; line-height: 1.5; }
  `],
})
export class TipCardComponent {
  tip = input.required<HabitTip>();
  titleKey = input('habits.tipOfDay');
}
