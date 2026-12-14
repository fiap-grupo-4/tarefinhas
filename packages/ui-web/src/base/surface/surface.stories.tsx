import type { Meta, StoryObj } from '@storybook/react-vite';
import { Surface } from './surface';

const meta = {
  title: 'Base/Surface',
  component: Surface,
  args: {
    children: 'Card content',
    padding: 6,
  },
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Elevated: Story = { args: { elevated: true } };
