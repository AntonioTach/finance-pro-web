import { Component, computed, input } from '@angular/core';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';

// GitHub-flavoured, single line breaks become <br> (closer to how people type notes).
const md = new Marked({ gfm: true, breaks: true, async: false });

/**
 * Renders Markdown as HTML. Marked does not sanitize, so the output goes through
 * DOMPurify before reaching [innerHTML] (Angular's sanitizer runs on top of that).
 */
@Component({
  selector: 'app-markdown',
  standalone: true,
  template: `<div class="markdown" [innerHTML]="html()"></div>`,
  styles: [`
    :host { display: block; }
    .markdown { color: var(--text-color); font-size: 0.92rem; line-height: 1.6; overflow-wrap: anywhere; }
    .markdown :first-child { margin-top: 0; }
    .markdown :last-child { margin-bottom: 0; }
    .markdown h1, .markdown h2, .markdown h3, .markdown h4 { margin: 1.1em 0 0.45em; line-height: 1.3; font-weight: 700; }
    .markdown h1 { font-size: 1.35rem; }
    .markdown h2 { font-size: 1.15rem; }
    .markdown h3 { font-size: 1rem; }
    .markdown p, .markdown ul, .markdown ol, .markdown blockquote, .markdown pre, .markdown table { margin: 0 0 0.75em; }
    .markdown ul, .markdown ol { padding-left: 1.4em; }
    .markdown li { margin: 0.15em 0; }
    .markdown li > ul, .markdown li > ol { margin: 0.15em 0; }
    .markdown a { color: var(--text-color); text-decoration: underline; }
    .markdown code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.85em; background: var(--bg-hover); border-radius: var(--border-radius-xs); padding: 0.1em 0.35em; }
    .markdown pre { background: var(--bg-hover); border-radius: var(--border-radius-sm); padding: 0.75rem; overflow-x: auto; }
    .markdown pre code { background: none; padding: 0; }
    .markdown blockquote { border-left: 3px solid var(--border-color); padding-left: 0.85em; color: var(--text-secondary); }
    .markdown hr { border: none; border-top: 1px solid var(--border-color); margin: 1em 0; }
    .markdown table { border-collapse: collapse; display: block; overflow-x: auto; }
    .markdown th, .markdown td { border: 1px solid var(--border-color); padding: 0.35em 0.6em; text-align: left; }
    .markdown input[type='checkbox'] { margin-right: 0.4em; }
  `],
})
export class MarkdownComponent {
  text = input<string>('');

  html = computed(() => DOMPurify.sanitize(md.parse(this.text() ?? '') as string));
}
