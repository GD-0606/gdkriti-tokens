// `pnpm generate` runs this file with Node's built-in TypeScript type stripping.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from './build.ts';
import { TokenError } from './tokens.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

try {
  for (const [file, contents] of Object.entries(generate(root))) {
    const full = join(root, file);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, contents);
    console.log(`  wrote ${relative(root, full)}`);
  }
} catch (error) {
  if (!(error instanceof TokenError)) throw error;
  console.error(`Token error: ${error.message}`);
  process.exit(1);
}
