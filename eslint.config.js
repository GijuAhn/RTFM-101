import globals from 'globals'
import js from '@eslint/js'
export default [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node, CATALOG: 'readonly', WORKER_SOURCE: 'readonly' },
    },
  },
  {
    files: ['src/**/*.js'],
    rules: { 'no-unused-vars': ['error', { args: 'none' }], 'no-control-regex': 'off' },
  },
]
