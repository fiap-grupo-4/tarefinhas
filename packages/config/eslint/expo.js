import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';
import reactNativeA11y from 'eslint-plugin-react-native-a11y';
import globals from 'globals';

export const expo = [
  ...expoConfig,
  {
    plugins: { 'react-native-a11y': reactNativeA11y },
    rules: reactNativeA11y.configs.all.rules,
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/.rnstorybook/storybook.requires.ts'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  prettier,
];

export default expo;
