import type { Meta, StoryObj } from '@storybook/react-native';
import { LevelBadge } from './level-badge';

const meta = {
  title: 'Domain/LevelBadge',
  component: LevelBadge,
  args: { level: 1, label: 'Starting' },
} satisfies Meta<typeof LevelBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Mastered: Story = { args: { level: 4, label: 'I can help' } };
