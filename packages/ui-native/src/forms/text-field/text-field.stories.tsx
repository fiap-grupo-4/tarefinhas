import type { Meta, StoryObj } from '@storybook/react-native';
import { TextField } from './text-field';

const meta = {
  title: 'Forms/TextField',
  component: TextField,
  args: {
    label: 'Task name',
    value: 'Brush teeth',
    onChangeText: () => {},
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithPlaceholder: Story = {
  args: { value: '', placeholder: 'Type the task name' },
};

export const WithError: Story = {
  args: { error: 'Task name is required' },
};

export const Secure: Story = {
  args: { label: 'Guardian PIN', secureTextEntry: true, value: '1234' },
};

export const Disabled: Story = { args: { disabled: true } };
