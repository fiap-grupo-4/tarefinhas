import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './skeleton';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  parameters: {
    docs: {
      description: {
        component: `Loading placeholder that mimics the shape of incoming content. Hidden from assistive technology and static when reduced motion is on.

**Usage**

\`\`\`tsx
<Skeleton shape="rect" height={96} />
<Skeleton shape="text" width="70%" />
<Skeleton shape="circle" width={56} height={56} />
\`\`\``,
      },
    },
  },
  args: { shape: 'rect' },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { args: { shape: 'text', width: '70%' } };

export const Rect: Story = { args: { shape: 'rect', height: 96 } };

export const Circle: Story = { args: { shape: 'circle', width: 56, height: 56 } };
