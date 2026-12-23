import vue from 'eslint-plugin-vue'
import ts from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

export default ts.config(
  { ignores: ['src/sw.template.js', 'dist', 'node_modules', 'test-results', 'playwright-report'] },
  ...ts.configs.recommended,
  ...vue.configs['flat/recommended'],
  { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: ts.parser } } },
  prettier,
  {
    // The core layers must not depend on the UI or the network.
    files: ['src/domain/**', 'src/crypto/**', 'src/compare/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['vue', 'vue-router', 'pinia'],
          patterns: ['**/api/**', '**/stores/**', '**/views/**', '**/components/**'],
        },
      ],
      'no-restricted-globals': ['error', 'fetch', 'localStorage', 'document', 'window'],
    },
  },
)
