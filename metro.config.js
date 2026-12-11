const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle's SQL migrations are bundled with the app (see babel.config.js).
config.resolver.sourceExts.push('sql');
// expo-sqlite's web worker loads SQLite as WebAssembly: an asset, fetched only when the app's own
// screens open the database, never by the guest page (TSA-21).
config.resolver.assetExts.push('wasm');

// zod's entry points re-export every locale it ships (about 290 KB, a third of the guest page's
// shared chunk), and the app uses none of them: zod's own English stays (its schemas import it
// directly). The import is matched exactly; metro/zod-locales.test.js fails if zod changes it.
const ZOD_ENTRY = /[\\/]node_modules[\\/]zod[\\/]v4[\\/](?:core|classic|mini)[\\/][^\\/]+$/;
const ZOD_LOCALES_INDEX = '../locales/index.js';
const englishOnly = path.join(__dirname, 'metro', 'zod-locales.js');

config.resolver.resolveRequest = (context, moduleName, platform) =>
  moduleName === ZOD_LOCALES_INDEX && ZOD_ENTRY.test(context.originModulePath)
    ? { type: 'sourceFile', filePath: englishOnly }
    : context.resolveRequest(context, moduleName, platform);

module.exports = config;
