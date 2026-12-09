import type { Preview } from '@storybook/react-native';

const preview: Preview = {
  initialGlobals: {
    theme: 'light',
    contrast: 'standard',
    fontFamily: 'default',
    fontLevel: '1',
    complexity: 'standard',
    motion: 'enabled',
  },
  globalTypes: {
    theme: {
      name: 'Theme',
      toolbar: { items: ['light', 'dark'], dynamicTitle: true },
    },
    contrast: {
      name: 'Contrast',
      toolbar: { items: ['standard', 'high'], dynamicTitle: true },
    },
    fontFamily: {
      name: 'Font',
      toolbar: {
        items: [
          { value: 'default', title: 'Default' },
          { value: 'readable', title: 'Readable' },
          { value: 'dyslexia', title: 'Dyslexia' },
        ],
        dynamicTitle: true,
      },
    },
    fontLevel: {
      name: 'Font size',
      toolbar: {
        items: [
          { value: '1', title: '100%' },
          { value: '2', title: '115%' },
          { value: '3', title: '130%' },
          { value: '4', title: '150%' },
        ],
        dynamicTitle: true,
      },
    },
    complexity: {
      name: 'Density',
      toolbar: { items: ['standard', 'simple'], dynamicTitle: true },
    },
    motion: {
      name: 'Motion',
      toolbar: { items: ['enabled', 'reduced'], dynamicTitle: true },
    },
  },
};

export default preview;
