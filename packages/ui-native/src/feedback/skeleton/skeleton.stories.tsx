import type { Meta, StoryObj } from '@storybook/react-native';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  args: { shape: 'rect' },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { args: { shape: 'text', width: '70%' } };

export const Rect: Story = { args: { shape: 'rect', height: 96 } };

export const Circle: Story = { args: { shape: 'circle', width: 56, height: 56 } };
