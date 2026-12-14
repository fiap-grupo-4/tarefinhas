import type { Meta, StoryObj } from '@storybook/react-native';
import { ChoiceCard } from './choice-card';

const meta = {
  title: 'Domain/ChoiceCard',
  component: ChoiceCard,
  args: {
    title: 'Take a shower',
    iconName: 'shower-head',
    selected: false,
    onPress: () => {},
  },
} satisfies Meta<typeof ChoiceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { selected: true } };

export const WithDescription: Story = {
  args: { description: 'Every day before dinner' },
};

export const Reorderable: Story = {
  args: {
    orderLabel: '2nd',
    onMoveUp: () => {},
    onMoveDown: () => {},
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
  },
};
