/** @jest-environment node */
const { readFileSync } = require('node:fs');
const path = require('node:path');

const config = require('../metro.config');

const zodRoot = path.dirname(require.resolve('zod/package.json'));
const ENTRIES = ['v4/core/index.js', 'v4/classic/external.js', 'v4/mini/external.js'];

function resolve(moduleName, originModulePath) {
  const fallback = jest.fn(() => ({ type: 'sourceFile', filePath: 'resolved-by-metro' }));
  const result = config.resolver.resolveRequest(
    { originModulePath, resolveRequest: fallback },
    moduleName,
    'web',
  );
  return { result, fallback };
}

describe('zod with English only', () => {
  // If this fails after a zod upgrade, the resolver below no longer matches: find how zod now
  // pulls in its locales and update metro.config.js, or the 64 locales come back into the bundle.
  it.each(ENTRIES)('zod still pulls its locales into %s through ../locales/index.js', (entry) => {
    expect(readFileSync(path.join(zodRoot, entry), 'utf8')).toContain(
      'export * as locales from "../locales/index.js";',
    );
  });

  it.each(ENTRIES)('sends the locale index of %s to the English-only module', (entry) => {
    const { result, fallback } = resolve('../locales/index.js', path.join(zodRoot, entry));

    expect(result).toEqual({
      type: 'sourceFile',
      filePath: path.join(__dirname, 'zod-locales.js'),
    });
    expect(fallback).not.toHaveBeenCalled();
  });

  it('leaves every other import to Metro', () => {
    const fromZod = resolve('../locales/en.js', path.join(zodRoot, 'v4/classic/schemas.js'));
    const fromApp = resolve('../locales/index.js', path.join(__dirname, '../src/i18n/index.ts'));

    expect(fromZod.result.filePath).toBe('resolved-by-metro');
    expect(fromApp.result.filePath).toBe('resolved-by-metro');
  });

  it('keeps the English that zod itself uses', () => {
    expect(readFileSync(path.join(__dirname, 'zod-locales.js'), 'utf8')).toContain(
      "export { default as en } from 'zod/v4/locales/en.js';",
    );
    expect(readFileSync(path.join(zodRoot, 'v4/classic/schemas.js'), 'utf8')).toContain(
      'import en from "../locales/en.js";',
    );
  });
});
