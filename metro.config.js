const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle's SQL migrations are bundled with the app (see babel.config.js).
config.resolver.sourceExts.push('sql');
// expo-sqlite's web worker loads SQLite as WebAssembly: an asset, fetched only when the app's own
// screens open the database, never by the guest page (TSA-21).
config.resolver.assetExts.push('wasm');

module.exports = config;
