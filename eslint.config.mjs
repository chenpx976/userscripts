import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['**/dist/', '.audit/']),
  js.configs.recommended,
  {
    files: ['**/*.mjs', 'scripts/*/vite.config.js', 'scripts/*/test/**/*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['scripts/*/src/**/*.js'],
    languageOptions: { globals: globals.browser },
  },
]);
