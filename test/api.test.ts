import { readFileSync } from 'node:fs';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  cssVar,
  cssVarName,
  cssVarNames,
  defaultTheme,
  themeNames,
  themes,
  tokens,
  type ThemeName,
  type ThemeTokens,
  type TokenPath,
} from '../src/index.ts';
import { tailwindPreset } from '../src/tailwind-preset.ts';

const json = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../src/tokens/${file}`, import.meta.url), 'utf8'));

describe('TypeScript exports', () => {
  it('match the JSON sources', () => {
    const spacing = json('base/spacing.json') as { spacing: Record<string, { $value: string }> };
    expect(tokens.spacing['4']).toBe(spacing.spacing['4']?.$value);
    expect(tokens.palette.indigo['600']).toBe('#4f46e5');
    expect(tokens.font.family.mono[0]).toBe('JetBrains Mono');
    expect(tokens.font.weight.bold).toBe(700);
  });

  it('resolve theme aliases to real values', () => {
    expect(themes.light.color.primary).toBe(tokens.palette.indigo['600']);
    expect(themes.dark.color.background).toBe(tokens.palette.gray['950']);
  });

  it('list themes with light as the default', () => {
    expect(themeNames).toEqual(['light', 'dark']);
    expect(defaultTheme).toBe('light');
  });

  it('give exact literal types', () => {
    expectTypeOf(tokens.spacing['4']).toEqualTypeOf<'1rem'>();
    expectTypeOf<ThemeName>().toEqualTypeOf<'light' | 'dark'>();
    expectTypeOf(themes.dark).toExtend<ThemeTokens>();
    expectTypeOf<'color.primary'>().toExtend<TokenPath>();
  });
});

describe('cssVar / cssVarName', () => {
  it('build var() references', () => {
    expect(cssVarName('color.primary')).toBe('--gd-color-primary');
    expect(cssVar('spacing.4')).toBe('var(--gd-spacing-4)');
    expectTypeOf(cssVar('color.primary')).toEqualTypeOf<'var(--gd-color-primary)'>();
  });

  it('cover every base and theme token', () => {
    expect(Object.keys(cssVarNames)).toContain('palette.gray.50');
    expect(Object.keys(cssVarNames)).toContain('shadow.md');
  });

  it('reject unknown paths at compile time', () => {
    // @ts-expect-error: not a token path
    cssVar('color.nope');
  });
});

describe('tailwindPreset (Tailwind v3)', () => {
  const { theme } = tailwindPreset;

  it('replaces colours with semantic tokens only', () => {
    expect(theme.colors.primary).toBe('var(--gd-color-primary)');
    expect(theme.colors.transparent).toBe('transparent');
    expect(Object.keys(theme.colors)).not.toContain('palette');
    expect(Object.keys(theme.colors)).not.toContain('gray');
  });

  it('extends the other scales with token variables', () => {
    expect(theme.extend.spacing['4']).toBe('var(--gd-spacing-4)');
    expect(theme.extend.borderRadius.md).toBe('var(--gd-radius-md)');
    expect(theme.extend.fontFamily.sans).toBe('var(--gd-font-family-sans)');
    expect(theme.extend.fontSize.base).toBe('var(--gd-font-size-base)');
    expect(theme.extend.fontWeight.bold).toBe('var(--gd-font-weight-bold)');
    expect(theme.extend.lineHeight.tight).toBe('var(--gd-font-line-height-tight)');
    expect(theme.extend.boxShadow.lg).toBe('var(--gd-shadow-lg)');
  });

  it('only references real tokens', () => {
    const known = new Set(Object.values(cssVarNames).map((name) => `var(${name})`));
    const values = [theme.colors, ...Object.values(theme.extend)].flatMap((scale) =>
      Object.values(scale),
    );
    for (const value of values.filter((v) => v.startsWith('var('))) {
      expect(known).toContain(value);
    }
  });
});
