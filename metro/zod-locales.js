// What `z.locales` holds in this app: English only. zod re-exports its 64 locales as a namespace
// (`export * as locales`), which no bundler can shake, and nothing here switches zod's language:
// error messages are ours, from `src/i18n`. metro.config.js points zod's locale index here.
export { default as en } from 'zod/v4/locales/en.js';
