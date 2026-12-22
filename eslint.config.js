import js from '@eslint/js'
import globals from 'globals'
export default [
  { ignores: ['dist/**', '.cache/**', '.vercel/**', '.venv-media/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: { ...globals.browser, ...globals.node, __SHELL__: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] },
  },
]
