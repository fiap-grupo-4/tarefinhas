import type { Meta, StoryObj } from '@storybook/react-native';
import { Icon } from './icon';

const meta = {
  title: 'Base/Icon',
  component: Icon,
  args: {
    name: 'sunrise',
    size: 32,
    accessibilityLabel: 'Sol nascendo',
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Large: Story = {
  args: { size: 64 },
};
