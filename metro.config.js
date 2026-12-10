const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Drizzle's SQL migrations are bundled with the app (see babel.config.js).
config.resolver.sourceExts.push('sql');

module.exports = config;
