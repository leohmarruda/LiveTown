import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'dist/**', 'vendor/**'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      // an empty catch is used where there is nothing to do, with a comment beside it
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }]
    }
  },
  { files: ['engine/**', 'view/**', 'app/**'], languageOptions: { globals: { ...globals.browser, THREE: 'readonly' } } },
  { files: ['*.js', 'docs/**', 'api/**'], languageOptions: { globals: globals.node } },
  // the long test file counts things it does not always print
  { files: ['test.js'], rules: { 'no-unused-vars': 'off' } }
];
