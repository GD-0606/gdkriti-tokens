import { cssVarNames, themeNames, themes, tokens } from './generated/tokens.js';

export { cssVarNames, themeNames, themes, tokens };

/** Theme-independent tokens: `palette`, `spacing`, `radius`, `font`. */
export type Tokens = typeof tokens;

/** A theme name, e.g. `'light'` or `'dark'`. Use it for `data-theme`. */
export type ThemeName = (typeof themeNames)[number];

/** The theme applied when no `data-theme` is set (and the OS is not in dark mode). */
export const defaultTheme: ThemeName = themeNames[0];

type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly (infer Item)[]
      ? readonly Widen<Item>[]
      : { readonly [K in keyof T]: Widen<T[K]> };

/** Shape of one theme's semantic tokens (`color.*`, `shadow.*`). Same keys in every theme. */
export type ThemeTokens = Widen<(typeof themes)[typeof defaultTheme]>;

/** Every token path, e.g. `'color.primary'` or `'spacing.4'`. */
export type TokenPath = keyof typeof cssVarNames;

/** CSS custom property name for a path, e.g. `'--gd-color-primary'`. */
export type CssVarName<P extends TokenPath = TokenPath> = (typeof cssVarNames)[P];

/**
 * CSS custom property name for a token.
 *
 * @example
 * cssVarName('color.primary'); // '--gd-color-primary'
 */
export function cssVarName<P extends TokenPath>(path: P): CssVarName<P> {
  return cssVarNames[path];
}

/**
 * `var(...)` reference to a token, for inline styles or CSS-in-JS. It follows the
 * active theme automatically, because the variable value changes, not the reference.
 *
 * @example
 * <div style={{ color: cssVar('color.foreground') }} /> // 'var(--gd-color-foreground)'
 */
export function cssVar<P extends TokenPath>(path: P): `var(${CssVarName<P>})` {
  return `var(${cssVarNames[path]})` as `var(${CssVarName<P>})`;
}
