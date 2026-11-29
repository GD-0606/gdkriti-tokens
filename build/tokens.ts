import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

/**
 * Token types we support. A simplified subset of the W3C Design Tokens (DTCG) format:
 * `shadow` is a plain CSS string here instead of the DTCG object form.
 */
export const TOKEN_TYPES = [
  'color',
  'dimension',
  'fontFamily',
  'fontWeight',
  'number',
  'shadow',
] as const;
export type TokenType = (typeof TOKEN_TYPES)[number];

/** A raw `$value`: a string (may contain `{alias}` refs), a number, or a font list. */
export type TokenValue = string | number | readonly string[];

/** One token after flattening, e.g. path `color.primary`. */
export interface Token {
  path: string;
  type: TokenType;
  value: TokenValue;
}

/** Tokens keyed by dotted path. */
export type TokenMap = Map<string, Token>;

/** A theme after validation: its own tokens plus every value fully resolved. */
export interface Theme {
  name: string;
  tokens: TokenMap;
  resolved: Map<string, TokenValue>;
}

/** Everything the formatters need. Default theme is always `themes[0]`. */
export interface TokenSet {
  base: TokenMap;
  baseResolved: Map<string, TokenValue>;
  themes: Theme[];
}

export const DEFAULT_THEME = 'light';
export const CSS_VAR_PREFIX = 'gd';

/** Thrown for any problem in the token sources, so the build fails with a clear message. */
export class TokenError extends Error {
  override name = 'TokenError';
}

const ALIAS = /\{([^{}]+)\}/g;
const WHOLE_ALIAS = /^\{([^{}]+)\}$/;
const KEY = /^[a-zA-Z0-9-]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTokenType(value: unknown): value is TokenType {
  return typeof value === 'string' && (TOKEN_TYPES as readonly string[]).includes(value);
}

function isTokenValue(value: unknown): value is TokenValue {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string'))
  );
}

/**
 * Turn a nested DTCG-style tree into a flat map. A node with `$value` is a token;
 * `$type` set on a group is inherited by everything inside it.
 */
export function flattenTokens(tree: unknown, source: string): TokenMap {
  const out: TokenMap = new Map();

  const walk = (node: unknown, path: string[], inherited: TokenType | undefined): void => {
    const where = path.length > 0 ? path.join('.') : '(root)';
    if (!isRecord(node)) {
      throw new TokenError(`${source}: "${where}" must be an object.`);
    }

    const ownType = node.$type;
    let type = inherited;
    if (ownType !== undefined) {
      if (!isTokenType(ownType)) {
        throw new TokenError(`${source}: "${where}" has unknown $type ${JSON.stringify(ownType)}.`);
      }
      type = ownType;
    }

    if ('$value' in node) {
      if (type === undefined) {
        throw new TokenError(
          `${source}: "${where}" has no $type (set it on the token or a group).`,
        );
      }
      const value = node.$value;
      if (!isTokenValue(value)) {
        throw new TokenError(`${source}: "${where}" has an invalid $value.`);
      }
      out.set(where, { path: where, type, value });
      return;
    }

    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue;
      if (!KEY.test(key)) {
        throw new TokenError(
          `${source}: key "${key}" in "${where}" may only use letters, digits and dashes.`,
        );
      }
      walk(child, [...path, key], type);
    }
  };

  walk(tree, [], undefined);
  return out;
}

/** Merge maps, failing if two sources define the same path. */
export function mergeTokenMaps(maps: readonly TokenMap[], label: string): TokenMap {
  const out: TokenMap = new Map();
  for (const map of maps) {
    for (const [path, token] of map) {
      if (out.has(path)) {
        throw new TokenError(`${label}: "${path}" is defined more than once.`);
      }
      out.set(path, token);
    }
  }
  return out;
}

/** Follow `{alias}` refs until we reach a real value. Detects missing refs and cycles. */
export function resolveValue(
  path: string,
  tokens: TokenMap,
  stack: readonly string[] = [],
): TokenValue {
  const token = tokens.get(path);
  if (token === undefined) {
    const from = stack.at(-1);
    throw new TokenError(
      from === undefined
        ? `Unknown token "${path}".`
        : `"${from}" references unknown token "{${path}}".`,
    );
  }
  if (stack.includes(path)) {
    throw new TokenError(`Circular reference: ${[...stack, path].join(' -> ')}.`);
  }

  const { value } = token;
  if (typeof value !== 'string') return value;

  const next = [...stack, path];
  const whole = WHOLE_ALIAS.exec(value);
  if (whole?.[1] !== undefined) return resolveValue(whole[1], tokens, next);

  return value.replace(ALIAS, (_match, ref: string) => {
    const resolved = resolveValue(ref, tokens, next);
    if (typeof resolved !== 'string' && typeof resolved !== 'number') {
      throw new TokenError(`"${path}" cannot embed "{${ref}}" inside a string (it is a list).`);
    }
    return String(resolved);
  });
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const DIMENSION = /^(?:0|-?(?:\d+|\d*\.\d+)(?:px|rem|em|%))$/;

/** Check a resolved value matches its `$type`, so typos fail the build, not the browser. */
export function validateValue(path: string, type: TokenType, value: TokenValue): void {
  const fail = (expected: string): never => {
    throw new TokenError(`"${path}" (${type}) must be ${expected}, got ${JSON.stringify(value)}.`);
  };
  switch (type) {
    case 'color':
      if (typeof value !== 'string' || !HEX_COLOR.test(value)) fail('a hex colour like #4f46e5');
      return;
    case 'dimension':
      if (typeof value !== 'string' || !DIMENSION.test(value)) fail('0 or a px/rem/em/% length');
      return;
    case 'fontFamily':
      if (typeof value === 'number' || value.length === 0) fail('a non-empty font list');
      return;
    case 'fontWeight':
      if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 1000) {
        fail('an integer from 1 to 1000');
      }
      return;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) fail('a number');
      return;
    case 'shadow':
      if (typeof value !== 'string' || value.trim() === '') fail('a CSS box-shadow string');
      return;
  }
}

/** Resolve and validate the given paths against a lookup map. */
function resolveAll(paths: Iterable<string>, lookup: TokenMap): Map<string, TokenValue> {
  const out = new Map<string, TokenValue>();
  for (const path of paths) {
    const token = lookup.get(path);
    if (token === undefined) throw new TokenError(`Unknown token "${path}".`);
    const value = resolveValue(path, lookup);
    validateValue(path, token.type, value);
    out.set(path, value);
  }
  return out;
}

/** `color.primary` -> `--gd-color-primary` */
export function cssVarName(path: string): string {
  return `--${CSS_VAR_PREFIX}-${path.replaceAll('.', '-')}`;
}

/**
 * Validate base + themes together and resolve every value.
 *
 * Rules: base tokens may not reference theme tokens, a theme may not redefine a base
 * token, every theme must define exactly the same paths, and no two paths may map to
 * the same CSS variable name.
 */
export function buildTokenSet(base: TokenMap, themes: ReadonlyMap<string, TokenMap>): TokenSet {
  const baseResolved = resolveAll(base.keys(), base);

  const defaultTokens = themes.get(DEFAULT_THEME);
  if (defaultTokens === undefined) {
    throw new TokenError(`A "${DEFAULT_THEME}" theme is required (it is the default).`);
  }

  const expected = [...defaultTokens.keys()].sort();
  const built: Theme[] = [];
  const names = [DEFAULT_THEME, ...[...themes.keys()].filter((n) => n !== DEFAULT_THEME).sort()];

  for (const name of names) {
    const tokens = themes.get(name);
    if (tokens === undefined) continue;

    for (const path of tokens.keys()) {
      if (base.has(path)) {
        throw new TokenError(`Theme "${name}" redefines base token "${path}".`);
      }
    }

    const actual = [...tokens.keys()].sort();
    const missing = expected.filter((p) => !tokens.has(p));
    const extra = actual.filter((p) => !defaultTokens.has(p));
    if (missing.length > 0 || extra.length > 0) {
      const parts = [
        missing.length > 0 ? `missing ${missing.join(', ')}` : '',
        extra.length > 0 ? `extra ${extra.join(', ')}` : '',
      ].filter(Boolean);
      throw new TokenError(
        `Theme "${name}" must match "${DEFAULT_THEME}" exactly: ${parts.join('; ')}.`,
      );
    }

    const lookup = new Map([...base, ...tokens]);
    built.push({ name, tokens, resolved: resolveAll(tokens.keys(), lookup) });
  }

  const seen = new Map<string, string>();
  for (const path of [...base.keys(), ...expected]) {
    const name = cssVarName(path);
    const other = seen.get(name);
    if (other !== undefined) {
      throw new TokenError(`"${path}" and "${other}" both become CSS variable ${name}.`);
    }
    seen.set(name, path);
  }

  return { base, baseResolved, themes: built };
}

function readJsonDir(dir: string): [name: string, tree: unknown, file: string][] {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const full = join(dir, file);
      try {
        return [basename(file, '.json'), JSON.parse(readFileSync(full, 'utf8')) as unknown, file];
      } catch (error) {
        throw new TokenError(`${file}: invalid JSON (${(error as Error).message}).`);
      }
    });
}

/**
 * Load `<dir>/base/*.json` (merged) and `<dir>/themes/*.json` (one theme per file,
 * named after the file) and build the token set.
 */
export function loadTokenSet(dir: string): TokenSet {
  const base = mergeTokenMaps(
    readJsonDir(join(dir, 'base')).map(([, tree, file]) => flattenTokens(tree, `base/${file}`)),
    'base',
  );
  const themes = new Map(
    readJsonDir(join(dir, 'themes')).map(([name, tree, file]) => [
      name,
      flattenTokens(tree, `themes/${file}`),
    ]),
  );
  return buildTokenSet(base, themes);
}
