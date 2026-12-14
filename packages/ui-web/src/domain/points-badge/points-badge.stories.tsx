import type { Meta, StoryObj } from '@storybook/react-vite';
import { PointsBadge } from './points-badge';

const meta = {
  title: 'Domain/PointsBadge',
  component: PointsBadge,
  parameters: {
    docs: {
      description: {
        component: `Compact badge that shows a point balance with a star. The full accessible name arrives via accessibilityLabel.

**Usage**

\`\`\`tsx
<PointsBadge points={120} accessibilityLabel="120 points" />
\`\`\``,
      },
    },
  },
  args: {
    points: 120,
    accessibilityLabel: '120 points',
  },
} satisfies Meta<typeof PointsBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Zero: Story = { args: { points: 0, accessibilityLabel: '0 points' } };
