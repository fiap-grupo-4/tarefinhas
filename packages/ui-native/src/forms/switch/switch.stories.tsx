import type { Meta, StoryObj } from '@storybook/react-native';
import { Switch } from './switch';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  args: {
    label: 'Enable sounds',
    value: false,
    onValueChange: () => {},
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { value: true } };

export const Disabled: Story = { args: { disabled: true } };
