import type { Meta, StoryObj } from '@storybook/react-native';
import { RewardCard } from './reward-card';

const meta = {
  title: 'Domain/RewardCard',
  component: RewardCard,
  args: {
    title: 'Movie night',
    cost: 100,
    costLabel: '100 pts',
    iconName: 'gift',
    requestLabel: 'Ask for it',
    onRequest: () => {},
  },
} satisfies Meta<typeof RewardCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NotEnoughPoints: Story = {
  args: {
    missingLabel: 'Missing 40 pts',
    disabled: true,
  },
};
