import { useEffect } from 'react';
import type { Decorator, Preview } from '@storybook/react-vite';
import { resolveTheme } from '@app/tokens';
import type { Area, Complexity, Contrast, FontFamily, FontLevel, ThemeMode } from '@app/tokens';
import '@app/tokens/styles.css';
import '@fontsource/nunito-sans/400.css';
import '@fontsource/nunito-sans/600.css';
import '@fontsource/nunito-sans/700.css';
import '@fontsource/nunito-sans/800.css';
import '@fontsource/nunito-sans/900.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './preview.css';

const withTheme: Decorator = (Story, context) => {
  const globals = context.globals as Record<string, string | number | boolean>;
  const resolved = resolveTheme(
    {
      theme: (globals.theme ?? 'light') as ThemeMode,
      contrast: (globals.contrast ?? 'standard') as Contrast,
      fontFamily: (globals.fontFamily ?? 'default') as FontFamily,
      fontLevel: (globals.fontLevel ?? 1) as FontLevel,
      complexity: (globals.complexity ?? 'standard') as Complexity,
      reducedMotion: globals.motion === 'reduced',
    },
    {},
    (globals.area ?? 'guardian') as Area,
  );

  useEffect(() => {
    for (const [attribute, value] of Object.entries(resolved.attributes)) {
      document.documentElement.setAttribute(attribute, value);
    }
  }, [resolved]);

  return (
    <div data-area={resolved.area} className="sb-area">
      <Story />
    </div>
  );
};

const preview: Preview = {
  tags: ['autodocs'],
  decorators: [withTheme],
  globalTypes: {
    area: {
      name: 'Area',
      description: 'Guardian or child area',
      defaultValue: 'guardian',
      toolbar: {
        items: [
          { value: 'guardian', title: 'Guardians' },
          { value: 'child', title: 'Child' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      name: 'Theme',
      description: 'Color scheme',
      defaultValue: 'light',
      toolbar: { items: ['light', 'dark'], dynamicTitle: true },
    },
    contrast: {
      name: 'Contrast',
      defaultValue: 'standard',
      toolbar: { items: ['standard', 'high'], dynamicTitle: true },
    },
    fontFamily: {
      name: 'Font',
      defaultValue: 'default',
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
      defaultValue: 1,
      toolbar: {
        items: [
          { value: 1, title: '100%' },
          { value: 2, title: '115%' },
          { value: 3, title: '130%' },
          { value: 4, title: '150%' },
        ],
        dynamicTitle: true,
      },
    },
    complexity: {
      name: 'Density',
      defaultValue: 'standard',
      toolbar: { items: ['standard', 'simple'], dynamicTitle: true },
    },
    motion: {
      name: 'Motion',
      defaultValue: 'enabled',
      toolbar: { items: ['enabled', 'reduced'], dynamicTitle: true },
    },
  },
};

export default preview;
