import type { Meta, StoryObj } from '@storybook/react-native';
import { SegmentedControl } from './segmented-control';

const meta = {
  title: 'Forms/SegmentedControl',
  component: SegmentedControl,
  args: {
    label: 'Confirmation level',
    value: 'TRUST',
    options: [
      { label: 'Trust', value: 'TRUST' },
      { label: 'Guardian', value: 'GUARDIAN' },
      { label: 'Evidence', value: 'EVIDENCE' },
    ],
    onValueChange: () => {},
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
