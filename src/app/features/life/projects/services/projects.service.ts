import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import {
  Area,
  Note,
  NoteInput,
  NoteType,
  Project,
  ProjectInput,
  ProjectSummary,
  Task,
  TaskInput,
  TaskStatus,
  TaskView,
} from '@life/models/project.model';
import { toLocalDateStr } from '@shared/utils/date.util';

/**
 * One method per `/life/projects`, `/life/tasks` and `/life/notes` endpoint.
 * "Today" is always the browser's LOCAL day, never the server's.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private api = inject(ApiService);

  // ── Projects ──
  listProjects(archived = false): Observable<ProjectSummary[]> {
    return this.api.get<ProjectSummary[]>('/life/projects', { archived: archived || undefined });
  }

  getProject(id: string): Observable<ProjectSummary> {
    return this.api.get<ProjectSummary>(`/life/projects/${id}`);
  }

  createProject(input: ProjectInput): Observable<Project> {
    return this.api.post<Project>('/life/projects', input);
  }

  updateProject(id: string, input: Partial<ProjectInput> & { isArchived?: boolean }): Observable<Project> {
    return this.api.patch<Project>(`/life/projects/${id}`, input);
  }

  // ── Tasks ──
  listView(view: TaskView, filters: { area?: Area | null; projectId?: string | null } = {}): Observable<Task[]> {
    return this.api.get<Task[]>('/life/tasks', {
      view,
      today: view === 'today' ? toLocalDateStr() : undefined,
      area: filters.area,
      projectId: filters.projectId,
    });
  }

  /** Every task of a project (board columns + ideas tab), ordered by status and position. */
  listProjectTasks(projectId: string): Observable<Task[]> {
    return this.api.get<Task[]>('/life/tasks', { projectId });
  }

  getTask(id: string): Observable<Task> {
    return this.api.get<Task>(`/life/tasks/${id}`);
  }

  createTask(input: TaskInput & { title: string }): Observable<Task> {
    return this.api.post<Task>('/life/tasks', input);
  }

  updateTask(id: string, input: TaskInput): Observable<Task> {
    return this.api.patch<Task>(`/life/tasks/${id}`, input);
  }

  /** Drag & drop: status and index inside the target column, saved together. */
  moveTask(id: string, status: TaskStatus, index: number): Observable<Task> {
    return this.api.patch<Task>(`/life/tasks/${id}/move`, { status, index });
  }

  deleteTask(id: string): Observable<void> {
    return this.api.delete<void>(`/life/tasks/${id}`);
  }

  // ── Notes ──
  listNotes(ref: { projectId?: string; taskId?: string }, type?: NoteType | null): Observable<Note[]> {
    return this.api.get<Note[]>('/life/notes', { ...ref, type });
  }

  createNote(input: NoteInput): Observable<Note> {
    return this.api.post<Note>('/life/notes', input);
  }

  updateNote(id: string, input: Partial<Omit<NoteInput, 'projectId' | 'taskId'>>): Observable<Note> {
    return this.api.patch<Note>(`/life/notes/${id}`, input);
  }

  deleteNote(id: string): Observable<void> {
    return this.api.delete<void>(`/life/notes/${id}`);
  }
}
