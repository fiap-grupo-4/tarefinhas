import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';

export const expo = [...expoConfig, prettier];

export default expo;
