import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toast } from '../toast/toast';
import { ToastViewport } from './toast-viewport';

const meta = {
  title: 'Feedback/ToastViewport',
  component: ToastViewport,
  parameters: {
    docs: {
      description: {
        component: `Fixed region that stacks toasts in the corner and announces them through a polite live region.

**Usage**

\`\`\`tsx
<ToastViewport>
  {toasts.map(toast => <Toast key={toast.id} {...toast} />)}
</ToastViewport>
\`\`\``,
      },
    },
  },
} satisfies Meta<typeof ToastViewport>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Stacked: Story = {
  args: {
    children: [
      <Toast key="a" message="Task approved" tone="success" />,
      <Toast key="b" message="New task assigned" tone="info" />,
    ],
  },
};
