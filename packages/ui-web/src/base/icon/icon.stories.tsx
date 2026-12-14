import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from './icon';

const meta = {
  title: 'Base/Icon',
  component: Icon,
  args: {
    name: 'sunrise',
    size: 64,
    accessibilityLabel: 'Sunrise',
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
