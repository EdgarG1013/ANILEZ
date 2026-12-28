import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // Sugerencias de rendimiento del React Compiler: se muestran como aviso para ir
      // corrigiéndolas sin bloquear el CI. Los errores reales (reglas de hooks, TypeScript)
      // siguen siendo errores.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      // Solo afecta a Fast Refresh en desarrollo (p. ej. un archivo que exporta provider + hook)
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
])
