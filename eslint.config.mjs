import js from '@eslint/js'
import ts from 'typescript-eslint'
export default [
  {
    ignores: ['**/.next/**', '**/dist/**', '**/.expo/**', '**/node_modules/**', '**/next-env.d.ts'],
  },
  js.configs.recommended,
  {
    files: ['tests/**/*.mjs'],
    languageOptions: { globals: { URL: 'readonly', structuredClone: 'readonly' } },
  },
  ...ts.configs.recommended,
  {
    files: ['packages/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        'document',
        'window',
        'navigator',
        'localStorage',
        'fetch',
        'Date',
        'performance',
      ],
    },
  },
]
