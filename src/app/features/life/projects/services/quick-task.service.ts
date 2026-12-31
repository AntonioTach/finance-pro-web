import { Injectable, signal } from '@angular/core';
import { Task } from '@life/models/project.model';

export interface QuickTaskPrefill {
  title?: string;
  projectId?: string | null;
}

/**
 * Drives the section-wide "+ Tarea" dialog (rendered once by the projects shell) and
 * tells the open page to reload when a task was created anywhere.
 */
@Injectable({ providedIn: 'root' })
export class QuickTaskService {
  readonly visible = signal(false);
  readonly prefill = signal<QuickTaskPrefill>({});
  /** Bumped after every creation; pages read it in an effect to reload. */
  readonly version = signal(0);
  readonly lastCreated = signal<Task | null>(null);

  open(prefill: QuickTaskPrefill = {}): void {
    this.prefill.set(prefill);
    this.visible.set(true);
  }

  created(task: Task): void {
    this.lastCreated.set(task);
    this.visible.set(false);
    this.version.update((v) => v + 1);
  }
}
