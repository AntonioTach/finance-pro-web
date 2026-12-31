import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IdeasOverview } from '@life/models/project.model';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { MarkdownComponent } from '@shared/components/markdown/markdown.component';
import { ProjectsService } from '../services/projects.service';
import { IdeasEditorComponent } from '../components/ideas-editor.component';

/**
 * Ideas: a free Markdown document of general ideas, plus (read-only here) the ideas
 * document of every active project, each linking to its project's Ideas tab.
 */
@Component({
  selector: 'app-ideas-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe, MarkdownComponent, IdeasEditorComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ 'projects.view.ideas.title' | translate }}</h1>
          <p>{{ 'projects.view.ideas.subtitle' | translate }}</p>
        </div>
      </div>

      <app-ideas-editor [projectId]="null" />

      @if (overview()?.projects?.length) {
        <section class="projects">
          <h2>{{ 'projects.ideas.fromProjects' | translate }}</h2>
          @for (d of overview()!.projects; track d.projectId) {
            <article class="panel">
              <a class="source" [routerLink]="['/life/projects/list', d.project.id]" [queryParams]="{ tab: 'ideas' }">
                <i class="pi pi-folder"></i>{{ d.project.name }}
              </a>
              <app-markdown [text]="d.body" />
            </article>
          }
        </section>
      }
    </div>
  `,
  styleUrls: ['../projects.scss'],
  styles: [`
    .page { max-width: 860px; }
    .projects { display: flex; flex-direction: column; gap: 0.7rem; }
    h2 { margin: 0.5rem 0 0; font-size: 1rem; color: var(--text-color); }
    .panel { display: flex; flex-direction: column; gap: 0.6rem; }
    .source { display: inline-flex; align-items: center; gap: 0.4rem; color: var(--text-color); font-weight: 600; text-decoration: none; font-size: 0.9rem; }
    .source:hover { text-decoration: underline; }
  `],
})
export class IdeasPage {
  private service = inject(ProjectsService);
  overview = signal<IdeasOverview | null>(null);

  constructor() {
    this.service.ideasOverview().subscribe({ next: (o) => this.overview.set(o), error: () => undefined });
  }
}
