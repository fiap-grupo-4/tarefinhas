import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';
import reactNativeA11y from 'eslint-plugin-react-native-a11y';

export const expo = [
  ...expoConfig,
  {
    plugins: { 'react-native-a11y': reactNativeA11y },
    rules: reactNativeA11y.configs.all.rules,
  },
  prettier,
];

export default expo;
