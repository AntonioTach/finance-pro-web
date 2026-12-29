import { Component, input } from '@angular/core';

/**
 * Nexo brand mark: a central node linked to its orbiting spaces.
 * `currentColor` drives the strokes, so it adapts to any background.
 */
@Component({
  selector: 'app-nexo-logo',
  standalone: true,
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M16 16 L6.5 9 M16 16 L25.5 9 M16 16 L16 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.55" />
      <circle cx="6.5" cy="9" r="3.25" stroke="currentColor" stroke-width="2" />
      <circle cx="25.5" cy="9" r="3.25" stroke="currentColor" stroke-width="2" />
      <circle cx="16" cy="27" r="3.25" stroke="currentColor" stroke-width="2" stroke-dasharray="2.4 2" />
      <circle cx="16" cy="16" r="4.75" fill="currentColor" />
    </svg>
    @if (wordmark()) {
      <span class="wordmark">Nexo</span>
    }
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: 0.6rem; }
    svg { flex-shrink: 0; display: block; }
    .wordmark {
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 600;
      font-size: 1.35em;
      letter-spacing: -0.02em;
      line-height: 1;
    }
  `],
})
export class NexoLogoComponent {
  size = input(28);
  wordmark = input(false);
}
