import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier';

export const next = [...nextVitals, prettier];

export default next;
