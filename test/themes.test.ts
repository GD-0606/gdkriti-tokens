import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrastRatio, WCAG_AA } from '../build/contrast.ts';
import { loadTokenSet } from '../build/tokens.ts';

const set = loadTokenSet(fileURLToPath(new URL('../src/tokens', import.meta.url)));

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#fff')).toBe(1);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

/**
 * Text/background pairs that must pass WCAG AA (4.5:1) in every theme.
 * Add a pair here whenever you add a new `*-foreground` token.
 */
const TEXT_PAIRS: [text: string, background: string][] = [
  ['color.foreground', 'color.background'],
  ['color.foreground', 'color.surface'],
  ['color.foreground', 'color.muted'],
  ['color.muted-foreground', 'color.background'],
  ['color.muted-foreground', 'color.muted'],
  ['color.primary', 'color.background'],
  ['color.danger', 'color.background'],
  ['color.primary-foreground', 'color.primary'],
  ['color.primary-foreground', 'color.primary-hover'],
  ['color.success-foreground', 'color.success'],
  ['color.warning-foreground', 'color.warning'],
  ['color.danger-foreground', 'color.danger'],
];

describe.each(set.themes.map((t) => [t.name, t] as const))('%s theme', (_name, theme) => {
  it.each(TEXT_PAIRS)('%s on %s passes WCAG AA', (text, background) => {
    const fg = theme.resolved.get(text);
    const bg = theme.resolved.get(background);
    expect(typeof fg).toBe('string');
    expect(typeof bg).toBe('string');
    expect(contrastRatio(String(fg), String(bg))).toBeGreaterThanOrEqual(WCAG_AA);
  });

  it('has a matching foreground for every filled colour', () => {
    const paths = [...theme.tokens.keys()];
    for (const path of paths.filter((p) => p.endsWith('-foreground'))) {
      const fill = path.replace(/-foreground$/, '');
      if (fill === 'color.muted') continue; // muted-foreground is used on background too
      expect(paths, `${path} needs ${fill}`).toContain(fill);
    }
  });
});

it('ships light and dark themes', () => {
  expect(set.themes.map((t) => t.name)).toEqual(['light', 'dark']);
});
