import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toast } from './toast';

const meta = {
  title: 'Feedback/Toast',
  component: Toast,
  parameters: {
    docs: {
      description: {
        component: `Transient status message announced politely (assertively for the danger tone). Auto-dismisses when durationMs is set; usually rendered inside a ToastViewport.

**Usage**

\`\`\`tsx
<Toast
  message="Task approved"
  tone="success"
  durationMs={4000}
  onDismiss={dismiss}
  actionLabel="Undo"
  onAction={undo}
/>
\`\`\``,
      },
    },
  },
  args: {
    message: 'Task approved',
    tone: 'success',
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const Info: Story = { args: { tone: 'info', message: 'New task assigned' } };

export const Attention: Story = {
  args: { tone: 'attention', message: 'A task is waiting for review' },
};

export const Warning: Story = {
  args: { tone: 'warning', message: 'The day is almost over' },
};

export const Danger: Story = { args: { tone: 'danger', message: 'Could not save the task' } };

export const WithAction: Story = {
  args: { actionLabel: 'Undo', onAction: () => {} },
};
