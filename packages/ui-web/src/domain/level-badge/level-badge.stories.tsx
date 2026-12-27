import type { Meta, StoryObj } from '@storybook/react-vite';
import { LevelBadge } from './level-badge';

const meta = {
  title: 'Domain/LevelBadge',
  component: LevelBadge,
  parameters: {
    docs: {
      description: {
        component: `Skill level drawn as a growing plant. The shape changes with the level and the name is always visible, so the level never depends on color.

**Usage**

\`\`\`tsx
<LevelBadge level={2} label="Praticando" />
\`\`\``,
      },
    },
  },
  args: { level: 1, label: 'Starting' },
} satisfies Meta<typeof LevelBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Starting: Story = {};

export const Practicing: Story = { args: { level: 2, label: 'Practicing' } };

export const Steady: Story = { args: { level: 3, label: 'Steady' } };

export const Mastered: Story = { args: { level: 4, label: 'I can help' } };
