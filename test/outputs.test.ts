import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { generate } from '../build/build.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = generate(root);
const tokensCss = files['dist/tokens.css'] ?? '';
const tailwindCss = files['dist/tailwind.css'] ?? '';

/** Every `--gd-*` variable declared in tokens.css. */
const declared = new Set([...tokensCss.matchAll(/^\s*(--gd-[\w-]+):/gm)].map((m) => m[1]));

describe('dist/tokens.css', () => {
  // Snapshots make every token change visible in PR review. Update with `pnpm test -u`.
  it('matches the snapshot', () => {
    expect(tokensCss).toMatchSnapshot();
  });

  it('puts the light theme on :root and dark behind data-theme and the OS setting', () => {
    expect(tokensCss).toContain(":root,\n[data-theme='light'] {\n  color-scheme: light;");
    expect(tokensCss).toContain("[data-theme='dark'] {\n  color-scheme: dark;");
    expect(tokensCss).toContain(
      '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {',
    );
  });

  it('keeps aliases as var() references', () => {
    expect(tokensCss).toContain('--gd-color-primary: var(--gd-palette-indigo-600);');
  });

  it('only references variables it declares', () => {
    const used = [...tokensCss.matchAll(/var\((--gd-[\w-]+)\)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(0);
    for (const name of used) expect(declared).toContain(name);
  });

  it('quotes font names with spaces', () => {
    expect(tokensCss).toContain('"JetBrains Mono", ui-monospace');
  });
});

describe('dist/tailwind.css (Tailwind v4)', () => {
  it('matches the snapshot', () => {
    expect(tailwindCss).toMatchSnapshot();
  });

  it('uses @theme inline and clears the default colour palette', () => {
    expect(tailwindCss).toContain('@theme inline {\n  --color-*: initial;');
  });

  it('maps every utility to a declared --gd-* variable', () => {
    const used = [...tailwindCss.matchAll(/var\((--gd-[\w-]+)\)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(0);
    for (const name of used) expect(declared).toContain(name);
  });

  it('does not expose the raw palette', () => {
    expect(tailwindCss).not.toContain('palette');
  });
});

describe('src/generated/tokens.ts', () => {
  it('is plain `as const` data', () => {
    const ts = files['src/generated/tokens.ts'] ?? '';
    expect(ts).toMatch(/^\/\/ AUTO-GENERATED/);
    expect(ts).toContain('export const tokens = {');
    expect(ts).toContain('} as const;');
  });
});
