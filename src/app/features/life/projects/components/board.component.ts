import { Component, inject, input, linkedSignal, output } from '@angular/core';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragPlaceholder,
  CdkDropList,
  CdkDropListGroup,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { MessageService } from 'primeng/api';
import { BOARD_STATUSES, Task, TaskStatus } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { TranslationService } from '@core/services/translation.service';
import { ProjectsService } from '../services/projects.service';
import { TaskCardComponent } from './task-card.component';

type Columns = Record<TaskStatus, Task[]>;

/** General board order (tasks of many projects): high priority, then nearest due date, then oldest. */
function globalOrder(a: Task, b: Task): number {
  if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
  const da = a.dueDate ?? '9999-12-31';
  const db = b.dueDate ?? '9999-12-31';
  if (da !== db) return da < db ? -1 : 1;
  return a.createdAt < b.createdAt ? -1 : 1;
}

function group(tasks: Task[], general: boolean): Columns {
  const cols = { pending: [], in_progress: [], in_review: [], done: [] } as Columns;
  const sorted = [...tasks].sort(general ? globalOrder : (a, b) => a.position - b.position);
  for (const t of sorted) cols[t.status].push(t);
  return cols;
}

function copy(cols: Columns): Columns {
  return Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, [...v]])) as Columns;
}

/**
 * Project board: fixed columns Pendiente · En curso · En revisión · Hecha.
 * Drag between columns changes the status, inside a column reorders; status + index go
 * in ONE request. The move is optimistic: on error the board snaps back and a toast shows.
 * On touch devices a long press starts the drag so normal scrolling isn't hijacked.
 *
 * `general` = the all-tasks board: cards of many projects, so `position` (per project)
 * has no meaning there — dragging only changes the status (the task goes to the end of
 * its own project's column) and each column is sorted by priority / due date.
 */
@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, CdkDragPlaceholder, TranslatePipe, TaskCardComponent],
  template: `
    <div class="board" cdkDropListGroup>
      @for (status of statuses; track status) {
        <section class="column" [attr.aria-label]="'projects.status.' + status | translate">
          <header>
            <h3>{{ 'projects.status.' + status | translate }}</h3>
            <span class="count">{{ columns()[status].length }}</span>
          </header>
          <div
            class="drop"
            cdkDropList
            [id]="'col-' + status"
            [cdkDropListData]="columns()[status]"
            [cdkDropListSortingDisabled]="general()"
            (cdkDropListDropped)="drop($event, status)"
          >
            @for (task of columns()[status]; track task.id) {
              <div class="drag" cdkDrag [cdkDragData]="task" [cdkDragStartDelay]="{ touch: 350, mouse: 0 }">
                <app-task-card [task]="task" [showProject]="general()" (statusChange)="changeStatus(task, $event)" />
                <div class="placeholder" *cdkDragPlaceholder></div>
              </div>
            } @empty {
              <p class="hint">{{ 'projects.board.dropHere' | translate }}</p>
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: [`
    .board {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.85rem;
      align-items: start;
    }
    .column {
      background: var(--bg-card, var(--bg-secondary));
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius-lg);
      padding: 0.7rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      min-width: 0;
    }
    header { display: flex; align-items: center; justify-content: space-between; padding: 0 0.2rem; }
    h3 { margin: 0; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-color); }
    .count { font-size: 0.78rem; color: var(--text-secondary); }
    .drop { min-height: 5rem; display: flex; flex-direction: column; gap: 0.5rem; border-radius: var(--border-radius); }
    .drop.cdk-drop-list-receiving, .drop.cdk-drop-list-dragging { outline: 1px dashed var(--text-secondary); outline-offset: 3px; }
    .hint {
      margin: 0;
      padding: 1.25rem 0.5rem;
      text-align: center;
      font-size: 0.8rem;
      color: var(--text-secondary);
      border: 1px dashed var(--border-color);
      border-radius: var(--border-radius);
    }
    .drop.cdk-drop-list-receiving .hint { display: none; }
    .drag { touch-action: pan-y; }
    .drag.cdk-drag-preview { box-shadow: var(--shadow-lg); border-radius: var(--border-radius); }
    .placeholder {
      min-height: 3.5rem;
      border: 2px dashed var(--text-color);
      border-radius: var(--border-radius);
      background: var(--bg-hover);
    }
    .cdk-drag-animating, .drop.cdk-drop-list-dragging .drag:not(.cdk-drag-placeholder) {
      transition: transform 200ms cubic-bezier(0, 0, 0.2, 1);
    }
    @media (max-width: 900px) {
      .board {
        display: flex;
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        padding-bottom: 0.5rem;
      }
      .column { flex: 0 0 min(85vw, 320px); scroll-snap-align: start; }
    }
  `],
})
export class BoardComponent {
  private service = inject(ProjectsService);
  private messages = inject(MessageService);
  private ts = inject(TranslationService);

  tasks = input.required<Task[]>();
  general = input(false);
  /** Emitted after a successful save so the parent can refresh counts / the ideas tab. */
  changed = output<void>();

  readonly statuses = BOARD_STATUSES;
  columns = linkedSignal(() => group(this.tasks(), this.general()));

  drop(event: CdkDragDrop<Task[]>, toStatus: TaskStatus): void {
    const task = event.item.data as Task;
    const sameColumn = event.previousContainer === event.container;
    if (sameColumn && (this.general() || event.previousIndex === event.currentIndex)) return;
    if (this.general()) {
      this.changeStatus(task, toStatus);
      return;
    }

    const snapshot = this.columns();
    const next = copy(snapshot);
    const fromStatus = task.status;
    if (sameColumn) {
      moveItemInArray(next[toStatus], event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(next[fromStatus], next[toStatus], event.previousIndex, event.currentIndex);
      next[toStatus] = next[toStatus].map((t) => (t.id === task.id ? { ...t, status: toStatus } : t));
    }
    this.columns.set(next);

    this.service.moveTask(task.id, toStatus, event.currentIndex).subscribe({
      next: () => this.changed.emit(),
      error: () => this.rollback(snapshot),
    });
  }

  /** Menu "move to…": optimistic, lands at the end of the target column. */
  changeStatus(task: Task, status: TaskStatus): void {
    const snapshot = this.columns();
    const next = copy(snapshot);
    next[task.status] = next[task.status].filter((t) => t.id !== task.id);
    next[status] = [...next[status], { ...task, status }];
    if (this.general()) next[status].sort(globalOrder);
    this.columns.set(next);

    this.service.updateTask(task.id, { status }).subscribe({
      next: () => this.changed.emit(),
      error: () => this.rollback(snapshot),
    });
  }

  private rollback(snapshot: Columns): void {
    this.columns.set(snapshot);
    this.messages.add({ severity: 'error', summary: this.ts.t('projects.msg.moveFailed') });
  }
}
