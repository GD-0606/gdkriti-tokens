import { tailwindTheme } from './generated/tokens.js';

type Scale = Readonly<Record<string, string>>;

/**
 * The parts of a Tailwind v3 config this preset sets. Typed by hand so this package
 * does not need `tailwindcss` installed to build.
 */
export interface TailwindPreset {
  theme: {
    colors: Scale;
    extend: {
      spacing: Scale;
      borderRadius: Scale;
      fontFamily: Scale;
      fontSize: Scale;
      fontWeight: Scale;
      lineHeight: Scale;
      boxShadow: Scale;
    };
  };
}

/**
 * Tailwind v3 preset (also works in v4 through `@config`). Every value is a
 * `var(--gd-*)`, so load `@gdkriti/tokens/tokens.css` too.
 *
 * - `colors` is **replaced**: only semantic colours (`bg-primary`, `text-foreground`)
 *   plus `transparent`, `current` and `inherit`. No raw palette, so UI follows the theme.
 * - Everything else is **extended**: Tailwind's defaults stay available.
 *
 * @example
 * // tailwind.config.ts
 * import { tailwindPreset } from '@gdkriti/tokens/tailwind-preset';
 * export default { presets: [tailwindPreset], content: ['./src/**\/*.tsx'] };
 */
export const tailwindPreset = {
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      inherit: 'inherit',
      ...tailwindTheme.colors,
    },
    extend: {
      spacing: tailwindTheme.spacing,
      borderRadius: tailwindTheme.borderRadius,
      fontFamily: tailwindTheme.fontFamily,
      fontSize: tailwindTheme.fontSize,
      fontWeight: tailwindTheme.fontWeight,
      lineHeight: tailwindTheme.lineHeight,
      boxShadow: tailwindTheme.boxShadow,
    },
  },
} as const satisfies TailwindPreset;
