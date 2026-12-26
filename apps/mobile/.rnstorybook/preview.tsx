import type { Decorator, Preview } from '@storybook/react-native';
import {
  resolveTheme,
  type Area,
  type Complexity,
  type Contrast,
  type FontFamily,
  type FontLevel,
  type ThemeMode,
} from '@app/tokens';
import { UiThemeProvider } from '@app/ui-native';

const withTheme: Decorator = (Story, context) => {
  const globals = context.globals as Record<string, string | number | boolean>;
  const theme = resolveTheme(
    {
      theme: (globals.theme ?? 'light') as ThemeMode,
      contrast: (globals.contrast ?? 'standard') as Contrast,
      fontFamily: (globals.fontFamily ?? 'default') as FontFamily,
      fontLevel: Number(globals.fontLevel ?? 1) as FontLevel,
      complexity: (globals.complexity ?? 'standard') as Complexity,
      reducedMotion: globals.motion === 'reduced',
    },
    {},
    (globals.area ?? 'guardian') as Area,
  );

  return (
    <UiThemeProvider theme={theme}>
      <Story />
    </UiThemeProvider>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  initialGlobals: {
    area: 'guardian',
    theme: 'light',
    contrast: 'standard',
    fontFamily: 'default',
    fontLevel: '1',
    complexity: 'standard',
    motion: 'enabled',
  },
  globalTypes: {
    area: {
      name: 'Area',
      toolbar: {
        items: [
          { value: 'guardian', title: 'Guardian' },
          { value: 'child', title: 'Child' },
        ],
        dynamicTitle: true,
      },
    },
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
