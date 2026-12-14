import type { Meta, StoryObj } from '@storybook/react-native';
import { Avatar } from './avatar';

const meta = {
  title: 'Base/Avatar',
  component: Avatar,
  args: {
    name: 'Ana Silva',
    size: 56,
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};

export const Image: Story = {
  args: {
    imageUrl: 'https://example.com/avatar.png',
  },
};

export const Small: Story = {
  args: { size: 40 },
};

export const Large: Story = {
  args: { size: 80 },
};
