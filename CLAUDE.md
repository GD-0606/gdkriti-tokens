# GDkriti UI Ecosystem

GDkriti (कृति = "creation") is an enterprise-grade React component library,
built as a **polyrepo** of 4 repos that talk only through published npm versions.

| Repo           | Publishes                        | Job                                                   |
| -------------- | -------------------------------- | ----------------------------------------------------- |
| gdkriti-config | @gdkriti/config                  | Shared ESLint, TypeScript, Prettier, Vitest presets   |
| gdkriti-tokens | @gdkriti/tokens                  | Design tokens → CSS variables + TS (light/dark/brand) |
| gdkriti-ui     | @gdkriti/ui (+ @gdkriti/ui/core) | Headless hooks in core, styled components on top      |
| gdkriti-docs   | nothing (deploys)                | Storybook + demo app, installs packages from npm      |

## This repo

gdkriti-tokens publishes @gdkriti/tokens: JSON token sources in src/, a build script that outputs dist/tokens.css (CSS variables) + typed TS exports. Themes: light, dark, brand. Depends only on @gdkriti/config (dev).

## Architecture rules (never break these)

- Dependencies point one way: docs → ui → tokens → config. Never import "upward".
  No circular dependencies.
- Logic apart from looks: behaviour lives in headless hooks (`ui/core`),
  styling is a thin layer on top. Hooks never import styles.
- Repos share code ONLY through published npm packages. No relative paths across repos.
  For local testing across repos use `yalc`, not `npm link`.
- Accessible by default: keyboard support + ARIA + screen reader labels are part of "done".

## Tech stack

- Node 22, **pnpm** (never npm/yarn for installs), TypeScript strict mode
- React 18+, Tailwind CSS, Vite (library mode)
- Vitest + Testing Library, Storybook, axe for a11y
- Changesets for versioning, GitHub Actions for CI/CD
- Dev machine is Windows (PowerShell): give PowerShell-compatible commands

## Coding standards

- TypeScript strict, no `any`. Export types for every public API.
- Components: compound pattern where it fits (`<Table.Header>`), support controlled
  and uncontrolled usage, `forwardRef`, typed props with JSDoc comments.
- Named exports only, no default exports.
- File names: `PascalCase.tsx` for components, `useCamelCase.ts` for hooks.

## Definition of done (every component or change)

1. Code in React + TS + Tailwind, using tokens (no hard-coded colours/spacing)
2. Storybook story
3. Vitest + Testing Library tests
4. Keyboard accessible, passes axe checks
5. README/docs updated, plus a changeset (`pnpm changeset`)

## Git workflow

- `main` is protected: always create a branch and open a PR. Never push to main.
- Branch names: `feat/...`, `fix/...`, `chore/...`, `docs/...`
- Conventional commits: `feat: add data grid sorting`, `fix: ...`
- Semver: breaking change = major, new feature = minor, bug fix = patch.

## Publishing

- Scope `@gdkriti`, public access (`publishConfig.access = "public"`).
- Releases go through Changesets + CI. Don't run `npm publish` by hand except for the
  very first 0.1.0 release.

## How to work with me

- I'm GD, an SE-1 learning architecture. Explain _why_ briefly, in simple Indian English.
- Plan first, then code. Ask before adding a new dependency.
- Keep PRs small and focused.
