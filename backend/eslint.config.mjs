import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(js.configs.recommended, tseslint.configs.recommended, {
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    // The sql.js wrapper returns untyped rows; tighten this once rows get real types.
    '@typescript-eslint/no-explicit-any': 'warn',
    // `declare global { namespace Express { ... } }` is the standard way to extend Request.
    '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
  },
});
