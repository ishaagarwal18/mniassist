import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A ratchet on form controls: every input, select and textarea in a template has a name a screen reader can read: a wrapping
 * label, a label that points at it, an aria-label, or a placeholder. Controls inside the shared UI components (libs/ui) are
 * named by the component that uses them. A new unlabelled field fails here.
 */
const ROOT = join(process.cwd(), 'libs');

function* sources(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === 'node_modules') continue;
    if (statSync(path).isDirectory()) yield* sources(path);
    else if (/\.(ts|html)$/.test(name) && !/\.(spec|logic)\.ts$/.test(name)) yield path;
  }
}

/** Each control tag and its attribute text, reading quoted values whole (they may contain ">" and quotes of the other kind). */
function controls(text: string): { pos: number; attrs: string }[] {
  const found: { pos: number; attrs: string }[] = [];
  const open = /<(input|select|textarea)\b/g;
  let m: RegExpExecArray | null;
  while ((m = open.exec(text))) {
    let j = open.lastIndex;
    let quote = '';
    while (j < text.length) {
      const c = text[j];
      if (quote) {
        if (c === quote) quote = '';
      } else if (c === '"' || c === "'") quote = c;
      else if (c === '>') break;
      j++;
    }
    found.push({ pos: m.index, attrs: text.slice(open.lastIndex, j) });
    open.lastIndex = j;
  }
  return found;
}

function unlabelled(text: string): number[] {
  const bad: number[] = [];
  for (const { pos, attrs } of controls(text)) {
    if (/aria-label|aria-labelledby|placeholder|type="(hidden|checkbox|radio|file)"/.test(attrs))
      continue;
    const before = text.slice(0, pos);
    const cell = Math.max(before.lastIndexOf('<td'), before.lastIndexOf('<tr'));
    if (
      before.lastIndexOf('<label') > before.lastIndexOf('</label>') &&
      before.lastIndexOf('<label') > cell
    )
      continue;
    const id = /(?:^|\s)id="([^"]+)"/.exec(attrs)?.[1];
    if (id && text.includes(`for="${id}"`)) continue;
    // A bound id with a label bound to it (for example `[id]="'cr-' + t.key"` and `[for]="'cr-' + t.key"`).
    if (/\[id\]=/.test(attrs) && /\[for\]=/.test(text)) continue;
    bad.push(before.split('\n').length);
  }
  return bad;
}

describe('form controls have a name', () => {
  it('every input, select and textarea is labelled', () => {
    const problems: string[] = [];
    for (const file of sources(ROOT)) {
      const rel = relative(ROOT, file).replace(/\\/g, '/');
      if (rel.startsWith('ui/')) continue;
      const lines = unlabelled(readFileSync(file, 'utf8'));
      if (lines.length) problems.push(`${rel}: line ${lines.join(', ')}`);
    }
    expect(
      problems,
      'These controls have no label: add a <label for>, an aria-label or a placeholder',
    ).toEqual([]);
    // It reads every template under libs/ synchronously, which takes about 5 seconds on a loaded machine.
  }, 30_000);
});

describe('the label check itself', () => {
  it('flags a bare control and passes the named ones', () => {
    expect(unlabelled('<div>\n<input class="x" [(ngModel)]="a" />')).toEqual([2]);
    expect(unlabelled('<input aria-label="Quantity" />')).toEqual([]);
    expect(unlabelled('<input placeholder="Search" />')).toEqual([]);
    expect(unlabelled('<label>Name <input /></label>')).toEqual([]);
    expect(unlabelled('<label for="a">Name</label><input id="a" />')).toEqual([]);
    expect(
      unlabelled('<td><input [(ngModel)]="item.qty" [name]="\'q_\' + $index" /></td>'),
    ).toEqual([1]);
    expect(unlabelled('<select (change)="x($event.target.value > 1)"></select>')).toEqual([1]);
  });
});
