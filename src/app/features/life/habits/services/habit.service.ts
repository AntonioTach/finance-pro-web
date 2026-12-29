import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import {
  Habit,
  HabitDetail,
  HabitInput,
  HabitLog,
  HabitNote,
  HabitOverview,
  HabitTip,
  LogDayInput,
} from '@life/models/habit.model';
import { toLocalDateStr } from '@shared/utils/date.util';

/**
 * One method per `/life/habits` endpoint. "Today" is always the browser's LOCAL day
 * so streaks follow the user's calendar, not UTC.
 */
@Injectable({ providedIn: 'root' })
export class HabitService {
  private api = inject(ApiService);

  today(): string {
    return toLocalDateStr();
  }

  list(archived = false): Observable<HabitOverview[]> {
    return this.api.get<HabitOverview[]>('/life/habits', { today: this.today(), archived: archived || undefined });
  }

  get(id: string): Observable<HabitDetail> {
    return this.api.get<HabitDetail>(`/life/habits/${id}`, { today: this.today() });
  }

  create(input: HabitInput): Observable<Habit> {
    return this.api.post<Habit>('/life/habits', input);
  }

  update(id: string, input: Partial<HabitInput>): Observable<Habit> {
    return this.api.patch<Habit>(`/life/habits/${id}`, input);
  }

  remove(id: string): Observable<void> {
    return this.api.delete<void>(`/life/habits/${id}`);
  }

  archive(id: string): Observable<Habit> {
    return this.api.post<Habit>(`/life/habits/${id}/archive`, {});
  }

  unarchive(id: string): Observable<Habit> {
    return this.api.post<Habit>(`/life/habits/${id}/unarchive`, {});
  }

  logDay(id: string, input: LogDayInput): Observable<HabitLog> {
    return this.api.post<HabitLog>(`/life/habits/${id}/logs`, input);
  }

  useGraceDay(id: string): Observable<HabitLog> {
    return this.api.post<HabitLog>(`/life/habits/${id}/grace-day`, { today: this.today() });
  }

  dailyTip(): Observable<{ tip: HabitTip | null }> {
    return this.api.get<{ tip: HabitTip | null }>('/life/habits/tips/daily', { today: this.today() });
  }

  habitTips(id: string): Observable<HabitTip[]> {
    return this.api.get<HabitTip[]>(`/life/habits/${id}/tips`);
  }

  notes(id: string): Observable<HabitNote[]> {
    return this.api.get<HabitNote[]>(`/life/habits/${id}/notes`);
  }

  addNote(id: string, text: string): Observable<HabitNote> {
    return this.api.post<HabitNote>(`/life/habits/${id}/notes`, { text });
  }

  removeNote(id: string, noteId: string): Observable<void> {
    return this.api.delete<void>(`/life/habits/${id}/notes/${noteId}`);
  }
}
