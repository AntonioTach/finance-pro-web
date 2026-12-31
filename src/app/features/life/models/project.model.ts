// Vida → projects: projects, tasks and notes (mirrors finance-pro-api `life/projects`).

export type Area = 'work' | 'school' | 'personal';
export type TaskType = 'task' | 'bug' | 'documentation';
export type TaskStatus = 'pending' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'normal' | 'high';
export type NoteType = 'note' | 'decision' | 'meeting';

export const AREAS: Area[] = ['work', 'school', 'personal'];
export const TASK_TYPES: TaskType[] = ['task', 'bug', 'documentation'];
export const TASK_STATUSES: TaskStatus[] = ['pending', 'in_progress', 'in_review', 'done'];
export const NOTE_TYPES: NoteType[] = ['note', 'decision', 'meeting'];
/** Fixed board columns of a project, in order. */
export const BOARD_STATUSES: TaskStatus[] = ['pending', 'in_progress', 'in_review', 'done'];

export interface Project {
  id: string;
  name: string;
  area: Area;
  goal: string | null;
  dueDate: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary extends Project {
  openTaskCount: number;
}

export interface ChecklistItem {
  id: string;
  text: string;
  isDone: boolean;
}

export interface TaskLink {
  label: string;
  url: string;
}

export interface ProjectRef {
  id: string;
  name: string;
  area: Area;
  isArchived: boolean;
}

export interface Task {
  id: string;
  projectId: string | null;
  area: Area;
  title: string;
  type: TaskType;
  status: TaskStatus;
  position: number;
  priority: TaskPriority;
  nextStep: string | null;
  description: string | null;
  plannedDate: string | null;
  dueDate: string | null;
  blockedReason: string | null;
  checklist: ChecklistItem[];
  links: TaskLink[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  project?: ProjectRef | null;
  notes?: Note[];
}

export interface Note {
  id: string;
  projectId: string | null;
  taskId: string | null;
  type: NoteType;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  /** Source task, present when listing a project's notes. */
  task?: { id: string; title: string } | null;
}

export interface ProjectInput {
  name: string;
  area: Area;
  goal?: string | null;
  dueDate?: string | null;
}

export type TaskInput = Partial<Omit<Task, 'id' | 'position' | 'completedAt' | 'createdAt' | 'updatedAt' | 'project' | 'notes'>>;

export interface NoteInput {
  projectId?: string;
  taskId?: string;
  type?: NoteType;
  title: string;
  body?: string;
  isPinned?: boolean;
}

export type TaskView = 'today' | 'pending' | 'board';

/** A free Markdown "ideas" document: the general one (projectId null) or a project's. */
export interface IdeaDoc {
  projectId: string | null;
  body: string;
  updatedAt: string | null;
}

export interface IdeasOverview {
  general: IdeaDoc;
  projects: (IdeaDoc & { project: { id: string; name: string; area: Area } })[];
}

/** Blocked is not a status: a task is blocked while it has a reason. */
export function isBlocked(task: Pick<Task, 'blockedReason'>): boolean {
  return !!task.blockedReason?.trim();
}
