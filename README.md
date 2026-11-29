# @gdkriti/tokens

Design tokens for GDkriti (कृति · creations by GD): colours, spacing, radius, typography and
shadows as **CSS variables**, **typed TypeScript** and a **Tailwind preset**. Light and dark themes.

## Install

```powershell
pnpm add @gdkriti/tokens
```

## Use

### CSS variables

```ts
import '@gdkriti/tokens/tokens.css';
```

```css
.card {
  background: var(--gd-color-surface);
  color: var(--gd-color-foreground);
  padding: var(--gd-spacing-4);
  border-radius: var(--gd-radius-lg);
  box-shadow: var(--gd-shadow-md);
}
```

### Themes

Light is the default. Dark turns on automatically when the OS prefers dark. To force a
theme, set `data-theme` on `<html>` (or on any element, to theme just that part):

```html
<html data-theme="dark"></html>
```

### Tailwind v4

```css
/* app.css */
@import 'tailwindcss';
@import '@gdkriti/tokens/tokens.css';
@import '@gdkriti/tokens/tailwind.css';
```

### Tailwind v3

```ts
// tailwind.config.ts
import { tailwindPreset } from '@gdkriti/tokens/tailwind-preset';

export default { presets: [tailwindPreset], content: ['./src/**/*.{ts,tsx}'] };
```

Also import `@gdkriti/tokens/tokens.css` once in your app.

In both versions:

- **Colours are replaced** by semantic names only: `bg-background`, `text-foreground`,
  `bg-primary text-primary-foreground`, `border-border`, `ring-ring`, and so on. The raw palette
  is not a Tailwind colour, so UI always follows the theme.
- **Everything else extends** Tailwind's defaults: `p-4`, `rounded-lg`, `shadow-md`,
  `font-sans`, `text-sm`, `font-semibold`, `leading-tight`.
- Utilities point at `var(--gd-*)`, so switching `data-theme` re-colours everything with no
  rebuild, and you rarely need the `dark:` variant.
- Opacity modifiers (`bg-primary/50`) work in v4 only. v3 cannot add alpha to a `var()`.

### TypeScript

```ts
import { cssVar, themes, tokens, type ThemeName } from '@gdkriti/tokens';

tokens.spacing['4']; // '1rem' (exact literal type)
themes.dark.color.primary; // '#818cf8'
cssVar('color.primary'); // 'var(--gd-color-primary)' (typo = compile error)
```

| Export                | What                                                               |
| --------------------- | ------------------------------------------------------------------ |
| `tokens`              | Theme-independent values: `palette`, `spacing`, `radius`, `font`   |
| `themes`              | Semantic `color` and `shadow` values per theme, resolved to values |
| `themeNames`          | `['light', 'dark']`                                                |
| `defaultTheme`        | `'light'`                                                          |
| `cssVar(path)`        | `var(--gd-…)` reference, follows the active theme                  |
| `cssVarName(path)`    | `--gd-…` property name                                             |
| `cssVarNames`         | Map of every token path to its property name                       |
| `TokenPath`           | Union of every valid path, e.g. `'color.primary'`                  |
| `ThemeName`           | `'light' \| 'dark'`                                                |
| `ThemeTokens`         | Shape of one theme's semantic tokens                               |
| `Tokens`              | Type of `tokens`                                                   |
| `tailwindPreset`      | Tailwind v3 preset (from `@gdkriti/tokens/tailwind-preset`)        |
| `TailwindPreset` type | Shape of the preset                                                |

## How it works

```
src/tokens/base/*.json    palette, spacing, radius, typography (same in every theme)
src/tokens/themes/*.json  semantic colours + shadows, one file per theme
        │
        ▼  pnpm generate (build/cli.ts)
dist/tokens.css           CSS variables
dist/tailwind.css         Tailwind v4 @theme
src/generated/tokens.ts   typed data ──tsc──▶ dist/*.js + .d.ts
```

**Two layers, so why?** Components use only _semantic_ tokens (`color.primary`), never the raw
palette (`palette.indigo.600`). A theme is just a different mapping from semantic names to the
palette, so adding a theme never touches a component.

Token files use a simplified [W3C Design Tokens](https://www.designtokens.org/) format:

```json
{
  "color": {
    "$type": "color",
    "primary": { "$value": "{palette.indigo.600}" }
  }
}
```

- `$type` (`color`, `dimension`, `fontFamily`, `fontWeight`, `number`, `shadow`) can be set on a
  group and is inherited.
- `{path}` references another token. In CSS it stays as `var(...)`. In TS it is resolved to the
  value.

The build **fails** with a clear message when a reference is missing or circular, a value does
not match its `$type`, a theme is missing a token that another theme has, or two paths map to the
same CSS variable.

### Adding a theme (for example, `brand`)

1. Copy `src/tokens/themes/light.json` to `brand.json` and change the values.
2. Run `pnpm test`. The theme gets the same WCAG AA contrast checks as light and dark.
3. Use it with `data-theme="brand"`.

## Developing

```powershell
pnpm install
pnpm generate   # JSON -> dist/tokens.css, dist/tailwind.css, src/generated/tokens.ts
pnpm build      # clean + generate + tsc
pnpm test       # generate + vitest (snapshots, contrast checks, API types)
pnpm check      # build + typecheck + lint + format check + tests (same as CI)
pnpm changeset  # add a changeset to every PR that changes the published package
```

Changed a token on purpose? The CSS snapshot test will fail. Check the diff, then run
`pnpm test -u` to update it. The snapshot shows reviewers exactly what changed.

### Releasing

Releases go through [Changesets](https://github.com/changesets/changesets):

1. Each PR adds a changeset (`pnpm changeset`). CI fails without one. Use
   `pnpm changeset --empty` for PRs that do not touch the package.
2. On `main`, the Release workflow opens a "Version Packages" PR.
3. When that PR is merged, the workflow publishes to npm. This needs an `NPM_TOKEN` repo secret.

## License

MIT
