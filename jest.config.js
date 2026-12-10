const { transformIgnorePatterns } = require('jest-expo/jest-preset');

/**
 * jest-expo's preset, plus our own packages from ticketsplit-server: they ship ES modules (ADR 0006
 * there), which Jest runs only once Babel has compiled them, like Expo's own.
 */
module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: transformIgnorePatterns.map((pattern) =>
    pattern.replace('/node_modules/(?!(', '/node_modules/(?!(@ticketsplit|'),
  ),
};
