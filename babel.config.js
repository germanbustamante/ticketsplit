module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Drizzle's SQL migrations ship inside the bundle as strings (src/data/migrations).
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
