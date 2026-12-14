import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stack } from '../stack/stack';
import { Divider } from './divider';

const meta = {
  title: 'Base/Divider',
  component: Divider,
  decorators: [
    (Story) => (
      <Stack gap={4}>
        <span>Above</span>
        <Story />
        <span>Below</span>
      </Stack>
    ),
  ],
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};

export const Vertical: Story = { args: { orientation: 'vertical' } };
