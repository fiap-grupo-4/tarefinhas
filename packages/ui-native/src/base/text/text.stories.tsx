import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from './text';

const meta = {
  title: 'Base/Text',
  component: Text,
  args: {
    children: 'A rotina da família, no ritmo de cada um.',
    variant: 'body',
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Display: Story = {
  args: { variant: 'display' },
};

export const Title: Story = {
  args: { variant: 'title' },
};

export const Subtitle: Story = {
  args: { variant: 'subtitle' },
};

export const BodyChild: Story = {
  args: { variant: 'bodyChild' },
};

export const Label: Story = {
  args: { variant: 'label' },
};

export const Caption: Story = {
  args: { variant: 'caption' },
};
