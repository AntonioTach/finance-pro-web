import { Component, computed, inject, input } from '@angular/core';
import { WORKSPACES } from '@core/services/workspace.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { NexoLogoComponent } from '@shared/components/brand/nexo-logo.component';

interface Node {
  x: number;
  y: number;
  labelKey: string;
  icon: string;
  accent: string;
  soon?: boolean;
}

/** Accent per workspace id; any new workspace falls back to the neutral one. */
const ACCENTS: Record<string, string> = { finance: '#5eead4', life: '#f5b544' };
const FALLBACK_ACCENT = '#c4b5fd';

/**
 * Left panel of the auth pages: the Nexo "constellation" — a central node
 * linked to every workspace the platform provides (read from WORKSPACES, so
 * a new domain appears here automatically) plus a dashed "coming soon" node.
 */
@Component({
  selector: 'app-auth-brand',
  standalone: true,
  imports: [TranslatePipe, NexoLogoComponent],
  template: `
    <aside class="brand">
      <div class="grain" aria-hidden="true"></div>

      <header class="brand-top">
        <app-nexo-logo [size]="30" [wordmark]="true" />
      </header>

      <div class="constellation" aria-hidden="true">
        <svg viewBox="0 0 400 400" class="links">
          <circle cx="200" cy="200" r="150" class="ring" />
          <circle cx="200" cy="200" r="92" class="ring ring-inner" />
          @for (n of nodes(); track n.labelKey; let i = $index) {
            <line x1="200" y1="200" [attr.x2]="n.x" [attr.y2]="n.y"
              class="link" [class.soon]="n.soon" [style.stroke]="n.accent"
              [style.animation-delay]="(0.35 + i * 0.18) + 's'" />
          }
        </svg>

        <div class="core">
          <span class="pulse"></span>
          <app-nexo-logo [size]="34" />
        </div>

        @for (n of nodes(); track n.labelKey; let i = $index) {
          <div class="node" [class.soon]="n.soon"
            [style.left.%]="n.x / 4" [style.top.%]="n.y / 4"
            [style.--accent]="n.accent" [style.animation-delay]="(0.6 + i * 0.18) + 's'">
            <span class="dot"><i class="pi" [class]="'pi ' + n.icon"></i></span>
            <span class="label">{{ n.labelKey | translate }}</span>
          </div>
        }
      </div>

      <div class="copy">
        <p class="eyebrow">{{ 'auth.brand.eyebrow' | translate }}</p>
        <h2>
          {{ 'auth.brand.' + mode() + '.tagline' | translate }}
          <em>{{ 'auth.brand.' + mode() + '.taglineAccent' | translate }}</em>
        </h2>
        <p class="lead">{{ 'auth.brand.' + mode() + '.description' | translate }}</p>
      </div>
    </aside>
  `,
  styles: [`
    :host { display: contents; }

    .brand {
      --ink: #0b0d12;
      --paper: #f4efe6;
      --muted: rgba(244, 239, 230, 0.58);
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2rem;
      padding: 2.5rem 3rem;
      color: var(--paper);
      background:
        radial-gradient(60% 50% at 70% 35%, rgba(94, 234, 212, 0.10), transparent 70%),
        radial-gradient(50% 45% at 25% 70%, rgba(245, 181, 68, 0.10), transparent 70%),
        var(--ink);
    }

    .grain {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0.07;
      background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
    }

    .brand-top { position: relative; z-index: 1; color: var(--paper); }

    /* ── Constellation ─────────────────────────────── */
    .constellation {
      position: relative;
      width: min(100%, 420px);
      aspect-ratio: 1;
      margin: 0 auto;
    }

    .links { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }

    .ring { fill: none; stroke: rgba(244, 239, 230, 0.08); stroke-width: 1; }
    .ring-inner { stroke-dasharray: 2 6; animation: spin 90s linear infinite; transform-origin: 200px 200px; }

    .link {
      stroke-width: 1.5;
      stroke-linecap: round;
      opacity: 0.7;
      stroke-dasharray: 160;
      stroke-dashoffset: 160;
      animation: draw 0.9s cubic-bezier(0.65, 0, 0.35, 1) forwards;
    }
    .link.soon { opacity: 0.35; }

    .core {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 76px;
      height: 76px;
      margin: -38px 0 0 -38px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      color: var(--ink);
      background: var(--paper);
      box-shadow: 0 0 0 8px rgba(244, 239, 230, 0.06), 0 18px 50px rgba(0, 0, 0, 0.5);
      animation: pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }

    .pulse {
      position: absolute;
      inset: -8px;
      border-radius: 50%;
      border: 1px solid rgba(244, 239, 230, 0.35);
      animation: pulse 3.2s ease-out 1.2s infinite;
    }

    .node {
      position: absolute;
      transform: translate(-50%, -50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      opacity: 0;
      animation: rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards, float 6s ease-in-out 1.6s infinite;
    }

    .dot {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      color: var(--accent);
      background: color-mix(in srgb, var(--accent) 14%, var(--ink));
      border: 1.5px solid color-mix(in srgb, var(--accent) 70%, transparent);
      box-shadow: 0 0 28px color-mix(in srgb, var(--accent) 30%, transparent);
    }
    .dot i { font-size: 1.05rem; }

    .label {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--paper);
      white-space: nowrap;
    }

    .node.soon .dot {
      background: transparent;
      border-style: dashed;
      box-shadow: none;
      color: var(--muted);
      border-color: rgba(244, 239, 230, 0.35);
    }
    .node.soon .label { color: var(--muted); }

    /* ── Copy ──────────────────────────────────────── */
    .copy { position: relative; z-index: 1; max-width: 30rem; }

    .eyebrow {
      margin: 0 0 0.9rem;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #f5b544;
    }

    h2 {
      margin: 0 0 0.9rem;
      font-family: 'Fraunces', Georgia, serif;
      font-weight: 500;
      font-size: clamp(2rem, 3.2vw, 2.9rem);
      line-height: 1.05;
      letter-spacing: -0.025em;
    }

    h2 em {
      font-style: italic;
      font-weight: 400;
      color: #f5b544;
    }

    .lead { margin: 0; font-size: 0.98rem; line-height: 1.6; color: var(--muted); }

    /* ── Motion ────────────────────────────────────── */
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes pop { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    @keyframes rise { from { opacity: 0; margin-top: 14px; } to { opacity: 1; margin-top: 0; } }
    @keyframes float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -6px; } }
    @keyframes pulse { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(1.9); opacity: 0; } }
    @keyframes spin { to { transform: rotate(360deg); } }

    @media (prefers-reduced-motion: reduce) {
      .link, .node, .core, .pulse, .ring-inner { animation: none; }
      .link { stroke-dashoffset: 0; }
      .node { opacity: 1; }
    }

    /* ── Mobile: compact header band ───────────────── */
    @media (max-width: 960px) {
      .brand { padding: 1.5rem 1.5rem 1.75rem; gap: 1.25rem; }
      .constellation { display: none; }
      h2 { font-size: 1.75rem; }
      .lead { font-size: 0.9rem; }
    }
  `],
})
export class AuthBrandComponent {
  /** Which copy to show. */
  mode = input<'login' | 'register'>('login');

  private workspaces = inject(WORKSPACES);

  /** Workspaces spread on a circle around the core, plus one "coming soon" slot. */
  nodes = computed<Node[]>(() => {
    const items = [
      ...this.workspaces.map((w) => ({
        labelKey: w.labelKey,
        icon: w.icon,
        accent: ACCENTS[w.id] ?? FALLBACK_ACCENT,
      })),
      { labelKey: 'auth.brand.soon', icon: 'pi-plus', accent: FALLBACK_ACCENT, soon: true },
    ];
    const start = -150; // degrees: first node top-left, then clockwise
    const step = 360 / items.length;
    return items.map((item, i) => {
      const rad = ((start + i * step) * Math.PI) / 180;
      return { ...item, x: 200 + 150 * Math.cos(rad), y: 200 + 150 * Math.sin(rad) };
    });
  });
}
