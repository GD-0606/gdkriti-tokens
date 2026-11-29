import { join } from 'node:path';
import { formatCss, formatTailwindCss, formatTypeScript } from './formats.ts';
import { loadTokenSet } from './tokens.ts';

/** Build every output from `<root>/src/tokens`. Returns `{ relativePath: contents }`. */
export function generate(root: string): Record<string, string> {
  const set = loadTokenSet(join(root, 'src', 'tokens'));
  return {
    'dist/tokens.css': formatCss(set),
    'dist/tailwind.css': formatTailwindCss(set),
    'src/generated/tokens.ts': formatTypeScript(set),
  };
}
