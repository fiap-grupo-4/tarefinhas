import type { Meta, StoryObj } from '@storybook/react-native';
import { ThemePreview } from './theme-preview';

const meta = {
  title: 'Foundation/ThemePreview',
  component: ThemePreview,
  args: {
    title: 'Tarefinhas',
    description: 'A rotina da família, no ritmo de cada um.',
  },
} satisfies Meta<typeof ThemePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const HighContrastDark: Story = {
  globals: {
    theme: 'dark',
    contrast: 'high',
    fontFamily: 'dyslexia',
    fontLevel: '4',
    motion: 'reduced',
  },
};
