import type { Meta, StoryObj } from '@storybook/react-native';
import { IconButton } from './icon-button';

const meta = {
  title: 'Actions/IconButton',
  component: IconButton,
  args: {
    accessibilityLabel: 'Add',
    iconName: 'plus',
    onPress: () => {},
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Quiet: Story = {};

export const Primary: Story = { args: { variant: 'primary' } };

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Danger: Story = {
  args: { variant: 'danger', iconName: 'trash', accessibilityLabel: 'Delete' },
};

export const Child: Story = { args: { size: 'child', iconName: 'star' } };
