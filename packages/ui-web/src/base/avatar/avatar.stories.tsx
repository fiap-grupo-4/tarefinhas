import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './avatar';

const meta = {
  title: 'Base/Avatar',
  component: Avatar,
  args: {
    name: 'Lia Silva',
    size: 80,
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithImage: Story = {
  args: {
    imageUrl: 'https://placehold.co/160x160',
  },
};
