import type { Meta, StoryObj } from '@storybook/react-native';
import { ListenButton } from './listen-button';

const meta = {
  title: 'Actions/ListenButton',
  component: ListenButton,
  args: {
    accessibilityLabel: 'Listen',
    onPress: () => {},
  },
} satisfies Meta<typeof ListenButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
