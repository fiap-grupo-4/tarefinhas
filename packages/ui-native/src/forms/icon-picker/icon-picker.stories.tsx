import type { Meta, StoryObj } from '@storybook/react-native';
import { IconPicker } from './icon-picker';

const meta = {
  title: 'Forms/IconPicker',
  component: IconPicker,
  args: {
    label: 'Task icon',
    value: 'star',
    options: ['star', 'gift', 'book-open', 'bed-double', 'utensils', 'shower-head'],
    onValueChange: () => {},
  },
} satisfies Meta<typeof IconPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
