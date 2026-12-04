module.exports = {
  parser: '@typescript-eslint/parser',
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
  ],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { 'argsIgnorePattern': '^_' }],
    // The sql.js wrapper returns untyped rows; tighten this once rows get real types.
    '@typescript-eslint/no-explicit-any': 'warn',
    // `declare global { namespace Express { ... } }` is the standard way to extend Request.
    '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
  },
};
