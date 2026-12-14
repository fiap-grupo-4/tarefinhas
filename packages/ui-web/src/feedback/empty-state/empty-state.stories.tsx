import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState } from './empty-state';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  parameters: {
    docs: {
      description: {
        component: `Placeholder shown when a list or screen has no content yet, optionally with a call to action.

**Usage**

\`\`\`tsx
<EmptyState
  title="No tasks yet"
  description="Create the first task and assign it to a child."
  iconName="notebook-pen"
  actionLabel="Create task"
  onAction={create}
/>
\`\`\``,
      },
    },
  },
  args: {
    title: 'No tasks yet',
    description: 'Create the first task and assign it to a child.',
    iconName: 'notebook-pen',
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: { actionLabel: 'Create task', onAction: () => {} },
};
