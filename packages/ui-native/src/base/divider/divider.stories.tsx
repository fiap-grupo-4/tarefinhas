import type { Meta, StoryObj } from '@storybook/react-native';
import { Divider } from './divider';

const meta = {
  title: 'Base/Divider',
  component: Divider,
  args: {
    orientation: 'horizontal',
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = {
  args: { orientation: 'vertical' },
};

export const WithInset: Story = {
  args: { inset: 4 },
};
