import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemePreview } from './theme-preview';

const meta = {
  title: 'Foundation/ThemePreview',
  component: ThemePreview,
  parameters: {
    docs: {
      description: {
        component: `Internal helper that renders a live preview of the resolved theme tokens. Used by the design-system showcase; not part of the product component API.

**Usage**

\`\`\`tsx
<ThemePreview />
\`\`\``,
      },
    },
  },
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
    fontLevel: 4,
    motion: 'reduced',
  },
};
