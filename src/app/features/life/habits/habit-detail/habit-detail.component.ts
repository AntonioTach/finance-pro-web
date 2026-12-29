import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService } from 'primeng/api';
import { HabitDetail, HabitTip } from '@life/models/habit.model';
import { TranslationService } from '@core/services/translation.service';
import { AppDialogService } from '@shared/services/dialog.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { HabitService } from '../services/habit.service';
import { HabitHeatmapComponent, HeatmapDayClick } from '../components/heatmap.component';
import { TipCardComponent } from '../components/tip-card.component';
import { HabitNotesComponent } from '../components/notes-list.component';

interface PlanField {
  labelKey: string;
  value: string;
}

/** Habit detail: stats, today's log, editable history, plan, tips and notes. */
@Component({
  selector: 'app-habit-detail',
  standalone: true,
  imports: [
    RouterLink, FormsModule, ButtonModule, InputNumberModule, ToastModule, ConfirmDialogModule,
    TranslatePipe, LoadingSpinnerComponent,
    HabitHeatmapComponent, TipCardComponent, HabitNotesComponent,
  ],
  templateUrl: './habit-detail.component.html',
  styleUrls: ['../habits.scss', './habit-detail.component.scss'],
})
export class HabitDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(HabitService);
  private dialogs = inject(AppDialogService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);
  private datePipe = new DateFormatPipe();

  id = this.route.snapshot.paramMap.get('id')!;
  detail = signal<HabitDetail | null>(null);
  tips = signal<HabitTip[]>([]);
  busy = signal(false);
  quantity: number | null = null;
  readonly today = this.service.today();

  todayLog = computed(() => this.detail()?.logs.find((l) => l.date === this.today));

  sinceLabel = computed(() => {
    const habit = this.detail()?.habit;
    return habit ? this.ts.t('habits.since').replace('{date}', this.fmt(habit.startDate)) : '';
  });

  minimumLabel = computed(() =>
    this.ts.t('habits.didMinimum').replace('{minimum}', this.detail()?.habit.minimumVersion ?? ''),
  );

  /** Only the plan fields the user filled in. */
  plan = computed<PlanField[]>(() => {
    const h = this.detail()?.habit;
    if (!h) return [];
    const goal = h.goalDescription
      ? h.goalDescription +
        (h.goalTargetDate ? ` (${this.ts.t('habits.plan.goalBy').replace('{date}', this.fmt(h.goalTargetDate))})` : '')
      : '';
    const fields: PlanField[] = [
      { labelKey: 'habits.plan.minimum', value: h.minimumVersion },
      { labelKey: 'habits.plan.after', value: h.anchorHabit ?? '' },
      { labelKey: 'habits.plan.when', value: [h.reminderTime, h.reminderContext].filter(Boolean).join(' · ') },
      {
        labelKey: 'habits.plan.if',
        value: h.ifObstacle ? `${h.ifObstacle} → ${this.ts.t('habits.plan.then')} ${h.thenSolution ?? '…'}` : '',
      },
      { labelKey: 'habits.plan.reward', value: h.pairedReward ?? '' },
      { labelKey: 'habits.plan.goal', value: goal },
    ];
    return fields.filter((f) => f.value);
  });

  ngOnInit(): void {
    this.load();
    this.service.habitTips(this.id).subscribe({ next: (t) => this.tips.set(t.slice(0, 3)), error: () => undefined });
  }

  mark(completed: boolean, usedMinimum = false): void {
    this.run(
      this.service.logDay(this.id, {
        date: this.today,
        completed,
        usedMinimum,
        quantity: this.detail()?.habit.unit ? this.quantity : null,
      }),
    );
  }

  useGraceDay(): void {
    this.run(this.service.useGraceDay(this.id), 'habits.msg.graceApplied');
  }

  onDayClick({ date, log }: HeatmapDayClick): void {
    const habit = this.detail()!.habit;
    const wasDone = log?.completed ?? false;
    let message = this.ts
      .t(wasDone ? 'habits.day.clearMsg' : 'habits.day.markMsg')
      .replace('{date}', this.fmt(date))
      .replace('{name}', habit.name);
    if (wasDone && log?.isGraceDay) message += ' ' + this.ts.t('habits.day.graceNote');

    this.dialogs
      .confirm({
        title: this.ts.t(wasDone ? 'habits.day.clearTitle' : 'habits.day.markTitle'),
        message,
        icon: 'pi pi-calendar',
        acceptLabel: this.ts.t(wasDone ? 'habits.day.clear' : 'habits.day.mark'),
        rejectLabel: this.ts.t('habits.cancel'),
      })
      .subscribe((ok) => {
        if (ok) this.run(this.service.logDay(this.id, { date, completed: !wasDone }));
      });
  }

  toggleArchive(): void {
    const active = this.detail()!.habit.isActive;
    this.run(active ? this.service.archive(this.id) : this.service.unarchive(this.id));
  }

  remove(): void {
    this.dialogs
      .confirm({
        title: this.ts.t('habits.deleteTitle'),
        message: this.ts.t('habits.deleteConfirm'),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.ts.t('habits.delete'),
        rejectLabel: this.ts.t('habits.cancel'),
        severity: 'danger',
      })
      .subscribe((ok) => {
        if (!ok) return;
        this.service.remove(this.id).subscribe({
          next: () => {
            this.router.navigate(['/life/habits']);
            this.messages.add({ severity: 'success', summary: this.ts.t('habits.msg.deleted') });
          },
          error: (e) => this.fail(e),
        });
      });
  }

  private run(request: Observable<unknown>, successKey?: string): void {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        if (successKey) this.messages.add({ severity: 'success', summary: this.ts.t(successKey) });
        this.load();
      },
      error: (e) => this.fail(e),
    });
  }

  private load(): void {
    this.service.get(this.id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.busy.set(false);
        if (this.quantity === null) {
          this.quantity = d.logs.find((l) => l.date === this.today)?.quantity ?? null;
        }
      },
      error: (e) => {
        this.busy.set(false);
        if (e instanceof HttpErrorResponse && e.status === 404) {
          this.router.navigate(['/life/habits']);
        }
        this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.loadError') });
      },
    });
  }

  private fail(e: unknown): void {
    this.busy.set(false);
    const graceUsed = e instanceof HttpErrorResponse && e.status === 409;
    this.messages.add({ severity: 'error', summary: this.ts.t(graceUsed ? 'habits.msg.graceUsed' : 'habits.msg.error') });
  }

  private fmt(date: string): string {
    return this.datePipe.transform(date, 'dd/MM/yyyy');
  }
}
