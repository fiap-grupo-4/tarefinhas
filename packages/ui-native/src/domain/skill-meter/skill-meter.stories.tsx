import type { Meta, StoryObj } from '@storybook/react-native';
import { SkillMeter } from './skill-meter';

const meta = {
  title: 'Domain/SkillMeter',
  component: SkillMeter,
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
