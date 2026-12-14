import type { Meta, StoryObj } from '@storybook/react-native';
import { HelpButton } from './help-button';

const meta = {
  title: 'Actions/HelpButton',
  component: HelpButton,
  args: {
    label: 'I need help',
    onPress: () => {},
  },
} satisfies Meta<typeof HelpButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const IconOnly: Story = { args: { label: '' } };

export const Disabled: Story = { args: { disabled: true } };
