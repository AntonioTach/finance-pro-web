import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuModule } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { TASK_STATUSES, Task, TaskStatus, isBlocked } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DateFormatPipe } from '@shared/pipes/date-format.pipe';
import { TranslationService } from '@core/services/translation.service';
import { toLocalDateStr } from '@shared/utils/date.util';

/**
 * A task card: only title, next step, due date, high priority and blocked — plus a
 * menu to change the status without dragging.
 */
@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [RouterLink, MenuModule, TranslatePipe, DateFormatPipe],
  template: `
    <article class="card" [class.done]="task().status === 'done'">
      <div class="top">
        <a class="title" [routerLink]="['/life/projects/tasks', task().id]">{{ task().title }}</a>
        <button
          type="button"
          class="menu-btn"
          [attr.aria-label]="'projects.card.changeStatus' | translate"
          (click)="menu.toggle($event); $event.stopPropagation()"
          (mousedown)="$event.stopPropagation()"
          (touchstart)="$event.stopPropagation()"
        >
          <i class="pi pi-ellipsis-v"></i>
        </button>
        <p-menu #menu [model]="menuItems()" [popup]="true" appendTo="body" />
      </div>

      @if (task().nextStep) {
        <p class="next"><i class="pi pi-arrow-right" aria-hidden="true"></i> {{ task().nextStep }}</p>
      }

      @if (task().dueDate || task().priority === 'high' || blocked() || showProject()) {
        <div class="meta">
          @if (task().priority === 'high') {
            <span class="tag strong"><i class="pi pi-flag-fill" aria-hidden="true"></i>{{ 'projects.priority.high' | translate }}</span>
          }
          @if (blocked()) {
            <span class="tag strong" [title]="task().blockedReason"><i class="pi pi-lock" aria-hidden="true"></i>{{ 'projects.card.blocked' | translate }}</span>
          }
          @if (task().dueDate; as due) {
            <span class="tag" [class.strong]="overdue()"><i class="pi pi-calendar" aria-hidden="true"></i>{{ due | dateFormat: 'dd/MM/yyyy' }}</span>
          }
          @if (showProject() && task().project; as p) {
            <span class="tag"><i class="pi pi-folder" aria-hidden="true"></i>{{ p.name }}</span>
          }
        </div>
      }
    </article>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius);
      padding: 0.75rem 0.8rem;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      color: var(--text-color);
    }
    .card.done .title { text-decoration: line-through; color: var(--text-secondary); }
    .top { display: flex; align-items: flex-start; gap: 0.5rem; }
    .title {
      flex: 1;
      min-width: 0;
      color: var(--text-color);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.92rem;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }
    .title:hover { text-decoration: underline; }
    .menu-btn {
      background: none;
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      padding: 0.15rem 0.3rem;
      border-radius: var(--border-radius-sm);
      flex-shrink: 0;
    }
    .menu-btn:hover, .menu-btn:focus-visible { color: var(--text-color); background: var(--bg-hover); }
    .next { margin: 0; font-size: 0.82rem; color: var(--text-secondary); overflow-wrap: anywhere; }
    .next i { font-size: 0.7rem; }
    .meta { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .tag i { font-size: 0.7rem; }
    .tag.strong { color: var(--text-color); border-color: var(--text-color); font-weight: 600; }
  `],
})
export class TaskCardComponent {
  private ts = inject(TranslationService);

  task = input.required<Task>();
  showProject = input(false);
  statusChange = output<TaskStatus>();

  blocked = computed(() => isBlocked(this.task()));
  overdue = computed(() => {
    const t = this.task();
    return !!t.dueDate && t.status !== 'done' && t.dueDate.substring(0, 10) < toLocalDateStr();
  });

  menuItems = computed<MenuItem[]>(() => {
    return [
      { label: this.ts.t('projects.card.moveTo'), disabled: true },
      ...TASK_STATUSES.filter((s) => s !== this.task().status).map((s) => ({
        label: this.ts.t('projects.status.' + s),
        command: () => this.statusChange.emit(s),
      })),
    ];
  });
}
