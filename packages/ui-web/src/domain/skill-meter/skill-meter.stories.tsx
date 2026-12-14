import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkillMeter } from './skill-meter';

const meta = {
  title: 'Domain/SkillMeter',
  component: SkillMeter,
  parameters: {
    docs: {
      description: {
        component: `Skill progress display combining an icon, the current level and a progress bar toward the next one.

**Usage**

\`\`\`tsx
<SkillMeter
  name="Reading"
  iconName="book-open"
  level={3}
  progress={40}
  max={100}
  valueText="40 of 100 to level 4"
/>
\`\`\``,
      },
    },
  },
  args: {
    name: 'Reading',
    iconName: 'book-open',
    level: 3,
    progress: 40,
    max: 100,
    valueText: '40 of 100 to level 4',
  },
} satisfies Meta<typeof SkillMeter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AlmostLevelUp: Story = {
  args: { progress: 95, valueText: '95 of 100 to level 4' },
};
