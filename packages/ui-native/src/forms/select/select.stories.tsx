import type { Meta, StoryObj } from '@storybook/react-native';
import { Select } from './select';

const meta = {
  title: 'Forms/Select',
  component: Select,
  args: {
    label: 'Period',
    value: 'MORNING',
    options: [
      { label: 'Morning', value: 'MORNING' },
      { label: 'Afternoon', value: 'AFTERNOON' },
      { label: 'Night', value: 'NIGHT' },
    ],
    onValueChange: () => {},
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithError: Story = { args: { error: 'Choose a period' } };

export const Disabled: Story = { args: { disabled: true } };
