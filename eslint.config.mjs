import js from '@eslint/js'
import ts from 'typescript-eslint'
import i18next from 'eslint-plugin-i18next'
export default ts.config(
  { ignores: ['**/dist/**', 'generated/**', '.atl/**', 'references/**', 'docs/**'] },
  {files:['**/*.{ts,tsx}'], extends: [js.configs.recommended, ...ts.configs.recommended]},
  {files:['**/*.tsx'], plugins: { i18next }, rules: {
    'i18next/no-literal-string':['error',{mode:'jsx-only'}]
  }},
)
