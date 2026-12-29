import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import {
  HABIT_CATEGORIES,
  HABIT_COMPLEXITIES,
  HabitCategory,
  HabitComplexity,
  HabitInput,
} from '@life/models/habit.model';
import { TranslationService } from '@core/services/translation.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { fromLocalDateStr, toLocalDateStr } from '@shared/utils/date.util';
import { HabitService } from '../services/habit.service';

/** Form model: free text everywhere; "" becomes null when sending. */
interface FormModel {
  name: string;
  purpose: string;
  minimumVersion: string;
  complexity: HabitComplexity;
  category: HabitCategory | null;
  startDate: Date;
  anchorHabit: string;
  reminderTime: string;
  reminderContext: string;
  ifObstacle: string;
  thenSolution: string;
  unit: string;
  pairedReward: string;
  goalDescription: string;
  goalTargetDate: Date | null;
}

const orNull = (v: string): string | null => (v.trim() === '' ? null : v.trim());

/** Create / edit a habit with its "Atomic Habits" plan. */
@Component({
  selector: 'app-habit-form',
  standalone: true,
  imports: [
    RouterLink, FormsModule, ButtonModule, InputTextModule, SelectModule, DatePickerModule, ToastModule,
    TranslatePipe, LoadingSpinnerComponent,
  ],
  templateUrl: './habit-form.component.html',
  styleUrls: ['../habits.scss', './habit-form.component.scss'],
})
export class HabitFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(HabitService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  /** Set when editing. */
  id = this.route.snapshot.paramMap.get('id');
  loading = signal(!!this.id);
  saving = signal(false);
  submitted = signal(false);

  model: FormModel = {
    name: '', purpose: '', minimumVersion: '', complexity: 'simple', category: null, startDate: new Date(),
    anchorHabit: '', reminderTime: '', reminderContext: '', ifObstacle: '', thenSolution: '',
    unit: '', pairedReward: '', goalDescription: '', goalTargetDate: null,
  };

  complexityOptions = HABIT_COMPLEXITIES.map((value) => ({ value, labelKey: `habits.complexity.${value}` }));
  categoryOptions = HABIT_CATEGORIES.map((value) => ({ value, labelKey: `habits.category.${value}` }));

  ngOnInit(): void {
    if (!this.id) return;
    this.service.get(this.id).subscribe({
      next: ({ habit }) => {
        this.model = {
          name: habit.name,
          purpose: habit.purpose,
          minimumVersion: habit.minimumVersion,
          complexity: habit.complexity,
          category: habit.category,
          startDate: fromLocalDateStr(habit.startDate),
          anchorHabit: habit.anchorHabit ?? '',
          reminderTime: habit.reminderTime ?? '',
          reminderContext: habit.reminderContext ?? '',
          ifObstacle: habit.ifObstacle ?? '',
          thenSolution: habit.thenSolution ?? '',
          unit: habit.unit ?? '',
          pairedReward: habit.pairedReward ?? '',
          goalDescription: habit.goalDescription ?? '',
          goalTargetDate: habit.goalTargetDate ? fromLocalDateStr(habit.goalTargetDate) : null,
        };
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.loadError') });
      },
    });
  }

  save(): void {
    this.submitted.set(true);
    const m = this.model;
    if (!m.name.trim() || !m.purpose.trim() || !m.minimumVersion.trim()) {
      this.messages.add({ severity: 'warn', summary: this.ts.t('habits.form.required') });
      return;
    }
    const input: HabitInput = {
      name: m.name.trim(),
      purpose: m.purpose.trim(),
      minimumVersion: m.minimumVersion.trim(),
      complexity: m.complexity,
      category: m.category,
      startDate: toLocalDateStr(m.startDate),
      anchorHabit: orNull(m.anchorHabit),
      reminderTime: orNull(m.reminderTime),
      reminderContext: orNull(m.reminderContext),
      ifObstacle: orNull(m.ifObstacle),
      thenSolution: orNull(m.thenSolution),
      unit: orNull(m.unit),
      pairedReward: orNull(m.pairedReward),
      goalDescription: orNull(m.goalDescription),
      goalTargetDate: m.goalTargetDate ? toLocalDateStr(m.goalTargetDate) : null,
    };

    this.saving.set(true);
    const { startDate, ...editable } = input; // the start date is fixed once the habit exists
    const request = this.id ? this.service.update(this.id, editable) : this.service.create(input);
    request.subscribe({
      next: (habit) => {
        this.saving.set(false);
        this.router.navigate(['/life/habits', habit.id]);
        this.messages.add({ severity: 'success', summary: this.ts.t('habits.msg.saved') });
      },
      error: () => {
        this.saving.set(false);
        this.messages.add({ severity: 'error', summary: this.ts.t('habits.msg.error') });
      },
    });
    void startDate;
  }
}
