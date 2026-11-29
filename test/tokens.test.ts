import { describe, expect, it } from 'vitest';
import {
  buildTokenSet,
  cssVarName,
  flattenTokens,
  mergeTokenMaps,
  resolveValue,
  TokenError,
  type TokenMap,
} from '../build/tokens.ts';

const flat = (tree: unknown): TokenMap => flattenTokens(tree, 'test');

describe('flattenTokens', () => {
  it('flattens nested groups into dotted paths and inherits $type', () => {
    const map = flat({ color: { $type: 'color', brand: { main: { $value: '#fff' } } } });
    expect([...map.values()]).toEqual([{ path: 'color.brand.main', type: 'color', value: '#fff' }]);
  });

  it('lets a token override the group $type', () => {
    const map = flat({ g: { $type: 'color', n: { $type: 'number', $value: 1 } } });
    expect(map.get('g.n')?.type).toBe('number');
  });

  it('fails when a token has no $type', () => {
    expect(() => flat({ a: { $value: '1px' } })).toThrow(/"a" has no \$type/);
  });

  it('fails on an unknown $type', () => {
    expect(() => flat({ a: { $type: 'colour', $value: '#fff' } })).toThrow(/unknown \$type/);
  });

  it('fails on keys that would make bad CSS variable names', () => {
    expect(() => flat({ 'a b': { $type: 'number', $value: 1 } })).toThrow(/letters, digits/);
  });
});

describe('mergeTokenMaps', () => {
  it('fails when two files define the same path', () => {
    const a = flat({ x: { $type: 'number', $value: 1 } });
    expect(() => mergeTokenMaps([a, a], 'base')).toThrow(/"x" is defined more than once/);
  });
});

describe('resolveValue', () => {
  const tokens = flat({
    $type: 'color',
    red: { $value: '#f00' },
    danger: { $value: '{red}' },
    alert: { $value: '{danger}' },
    border: { $type: 'shadow', $value: '0 0 0 1px {red}' },
  });

  it('follows alias chains', () => {
    expect(resolveValue('alert', tokens)).toBe('#f00');
  });

  it('replaces aliases embedded in a string', () => {
    expect(resolveValue('border', tokens)).toBe('0 0 0 1px #f00');
  });

  it('names the referencing token when a ref is missing', () => {
    const broken = flat({ $type: 'color', a: { $value: '{nope}' } });
    expect(() => resolveValue('a', broken)).toThrow('"a" references unknown token "{nope}"');
  });

  it('detects circular references', () => {
    const loop = flat({ $type: 'color', a: { $value: '{b}' }, b: { $value: '{a}' } });
    expect(() => resolveValue('a', loop)).toThrow('Circular reference: a -> b -> a');
  });
});

describe('buildTokenSet', () => {
  const base = flat({ palette: { $type: 'color', white: { $value: '#fff' } } });
  const theme = (value: string): TokenMap =>
    flat({ color: { $type: 'color', bg: { $value: value } } });

  it('puts the light theme first', () => {
    const set = buildTokenSet(
      base,
      new Map([
        ['dark', theme('#000')],
        ['light', theme('{palette.white}')],
      ]),
    );
    expect(set.themes.map((t) => t.name)).toEqual(['light', 'dark']);
    expect(set.themes[0]?.resolved.get('color.bg')).toBe('#fff');
  });

  it('requires a light theme', () => {
    expect(() => buildTokenSet(base, new Map([['dark', theme('#000')]]))).toThrow(
      /"light" theme is required/,
    );
  });

  it('requires every theme to have the same tokens', () => {
    const extra = flat({
      color: { $type: 'color', bg: { $value: '#000' }, fg: { $value: '#fff' } },
    });
    expect(() =>
      buildTokenSet(
        base,
        new Map([
          ['light', theme('#fff')],
          ['dark', extra],
        ]),
      ),
    ).toThrow('Theme "dark" must match "light" exactly: extra color.fg.');
  });

  it('stops a theme redefining a base token', () => {
    const clash = flat({ palette: { $type: 'color', white: { $value: '#eee' } } });
    expect(() => buildTokenSet(base, new Map([['light', clash]]))).toThrow(/redefines base token/);
  });

  it('stops base tokens referencing theme tokens', () => {
    const bad = flat({ $type: 'color', a: { $value: '{color.bg}' } });
    expect(() => buildTokenSet(bad, new Map([['light', theme('#fff')]]))).toThrow(
      /references unknown token/,
    );
  });

  it('validates values against their $type', () => {
    expect(() => buildTokenSet(base, new Map([['light', theme('blue')]]))).toThrow(
      /"color.bg" \(color\) must be a hex colour/,
    );
    const size = flat({ s: { $type: 'dimension', $value: '12' } });
    expect(() => buildTokenSet(size, new Map([['light', theme('#fff')]]))).toThrow(
      /must be 0 or a px\/rem\/em\/% length/,
    );
  });

  it('fails when two paths map to the same CSS variable', () => {
    const clash = flat({
      $type: 'number',
      a: { 'b-c': { $value: 1 } },
      'a-b': { c: { $value: 2 } },
    });
    expect(() => buildTokenSet(clash, new Map([['light', theme('#fff')]]))).toThrow(
      /both become CSS variable --gd-a-b-c/,
    );
  });
});

describe('cssVarName', () => {
  it('prefixes and dashes the path', () => {
    expect(cssVarName('color.primary-foreground')).toBe('--gd-color-primary-foreground');
  });
});

it('TokenError is an Error', () => {
  expect(new TokenError('x')).toBeInstanceOf(Error);
});
