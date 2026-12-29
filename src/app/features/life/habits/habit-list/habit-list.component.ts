import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { HabitOverview, HabitTip } from '@life/models/habit.model';
import { TranslationService } from '@core/services/translation.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { HabitService } from '../services/habit.service';
import { HabitCardComponent } from '../components/habit-card.component';
import { TipCardComponent } from '../components/tip-card.component';

/** "Hoy": active habits with a done-today toggle, plus the tip of the day. */
@Component({
  selector: 'app-habit-list',
  standalone: true,
  imports: [RouterLink, ButtonModule, ToastModule, TranslatePipe, LoadingSpinnerComponent, HabitCardComponent, TipCardComponent],
  template: `
    <p-toast />
    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ (showArchived() ? 'habits.archivedTitle' : 'habits.today') | translate }}</h1>
          @if (!showArchived() && habits().length > 0) {
            <p>{{ doneLabel() }}</p>
          }
        </div>
        <p-button [label]="'habits.new' | translate" icon="pi pi-plus" routerLink="/life/habits/new" />
      </div>

      @if (!showArchived() && tip(); as t) {
        <app-tip-card [tip]="t" />
      }

      @if (loading()) {
        <app-loading-spinner />
      } @else if (habits().length === 0) {
        <div class="panel empty">
          {{ (showArchived() ? 'habits.emptyArchived' : 'habits.empty') | translate }}
        </div>
      } @else {
        <div class="list">
          @for (item of habits(); track item.habit.id) {
            <app-habit-card
              [item]="item"
              [showToggle]="!showArchived()"
              [busy]="busyId() === item.habit.id"
              (toggle)="toggle(item)"
            />
          }
        </div>
      }

      <button type="button" class="link-btn" (click)="setArchived(!showArchived())">
        {{ (showArchived() ? 'habits.backToActive' : 'habits.showArchived') | translate }}
      </button>
    </div>
  `,
  styleUrls: ['../habits.scss'],
  styles: [`.list { display: flex; flex-direction: column; gap: 0.75rem; }`],
})
export class HabitListComponent implements OnInit {
  private service = inject(HabitService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  habits = signal<HabitOverview[]>([]);
  tip = signal<HabitTip | null>(null);
  loading = signal(true);
  showArchived = signal(false);
  busyId = signal<string | null>(null);

  doneLabel = computed(() =>
    this.ts
      .t('habits.doneOf')
      .replace('{done}', String(this.habits().filter((h) => h.isCompletedToday).length))
      .replace('{total}', String(this.habits().length)),
  );

  ngOnInit(): void {
    this.load();
    this.service.dailyTip().subscribe({ next: (r) => this.tip.set(r.tip), error: () => undefined });
  }

  setArchived(value: boolean): void {
    this.showArchived.set(value);
    this.load();
  }

  toggle(item: HabitOverview): void {
    this.busyId.set(item.habit.id);
    this.service
      .logDay(item.habit.id, { date: this.service.today(), completed: !item.isCompletedToday })
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.load(false);
        },
        error: () => {
          this.busyId.set(null);
          this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.error') });
        },
      });
  }

  private load(showSpinner = true): void {
    if (showSpinner) this.loading.set(true);
    this.service.list(this.showArchived()).subscribe({
      next: (list) => {
        this.habits.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.error') });
      },
    });
  }
}
