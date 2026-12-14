import type { Meta, StoryObj } from '@storybook/react-vite';
import { SegmentedControl } from './segmented-control';

const meta = {
  title: 'Forms/SegmentedControl',
  component: SegmentedControl,
  parameters: {
    docs: {
      description: {
        component: `Exclusive choice between a small set of always-visible options, such as the period of the day.

**Usage**

\`\`\`tsx
<SegmentedControl
  label="Period"
  options={[{ label: 'Morning', value: 'MORNING' }, { label: 'Night', value: 'NIGHT' }]}
  value={period}
  onValueChange={setPeriod}
/>
\`\`\``,
      },
    },
  },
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
