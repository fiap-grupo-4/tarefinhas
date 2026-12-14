import type { Meta, StoryObj } from '@storybook/react-native';
import { Button } from './button';

const meta = {
  title: 'Actions/Button',
  component: Button,
  args: {
    label: 'Save task',
    onPress: () => {},
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Quiet: Story = { args: { variant: 'quiet' } };

export const Danger: Story = { args: { variant: 'danger', label: 'Delete task' } };

export const WithIcon: Story = { args: { iconName: 'plus' } };

export const Loading: Story = { args: { loading: true } };

export const Disabled: Story = { args: { disabled: true } };

export const Child: Story = { args: { size: 'child', iconName: 'star', label: 'Done!' } };
