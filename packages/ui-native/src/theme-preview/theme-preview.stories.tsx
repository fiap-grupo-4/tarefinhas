import type { Meta, StoryObj } from '@storybook/react-native';
import {
  resolveTheme,
  type Complexity,
  type Contrast,
  type FontFamily,
  type FontLevel,
  type ThemeMode,
} from '@app/tokens';
import { ThemePreview } from './theme-preview';

const meta = {
  title: 'Foundation/ThemePreview',
  component: ThemePreview,
  args: {
    title: 'Tarefinhas',
    description: 'A rotina da família, no ritmo de cada um.',
    theme: resolveTheme(),
  },
} satisfies Meta<typeof ThemePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: ({ title, description }, { globals }) => {
    const values = globals as Record<string, string | number | boolean>;
    const theme = resolveTheme({
      theme: (values.theme ?? 'light') as ThemeMode,
      contrast: (values.contrast ?? 'standard') as Contrast,
      fontFamily: (values.fontFamily ?? 'default') as FontFamily,
      fontLevel: Number(values.fontLevel ?? 1) as FontLevel,
      complexity: (values.complexity ?? 'standard') as Complexity,
      reducedMotion: values.motion === 'reduced',
    });
    return (
      <ThemePreview
        {...(title === undefined ? {} : { title })}
        {...(description === undefined ? {} : { description })}
        theme={theme}
      />
    );
  },
};

export const HighContrastDark: Story = {
  ...Default,
  globals: {
    theme: 'dark',
    contrast: 'high',
    fontFamily: 'dyslexia',
    fontLevel: '4',
    motion: 'reduced',
  },
};
