import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from '../text/text';
import { Stack } from './stack';

const meta = {
  title: 'Base/Stack',
  component: Stack,
  args: {
    children: (
      <>
        <Text>Primeiro</Text>
        <Text>Segundo</Text>
        <Text>Terceiro</Text>
      </>
    ),
    direction: 'vertical',
    gap: 2,
    align: 'stretch',
    justify: 'start',
  },
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};

export const Horizontal: Story = {
  args: { direction: 'horizontal' },
};

export const Centered: Story = {
  args: { align: 'center', justify: 'center' },
};
