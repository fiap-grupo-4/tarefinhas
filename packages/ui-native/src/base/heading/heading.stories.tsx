import type { Meta, StoryObj } from '@storybook/react-native';
import { Heading } from './heading';

const meta = {
  title: 'Base/Heading',
  component: Heading,
  args: {
    children: 'Tarefinhas',
    level: 1,
  },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Level1: Story = {
  args: { level: 1 },
};

export const Level2: Story = {
  args: { level: 2 },
};

export const Level3: Story = {
  args: { level: 3 },
};
