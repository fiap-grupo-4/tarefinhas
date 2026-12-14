import type { Meta, StoryObj } from '@storybook/react-vite';
import { Banner } from './banner';

const meta = {
  title: 'Feedback/Banner',
  component: Banner,
  parameters: {
    docs: {
      description: {
        component: `Persistent, prominent message rendered inside the page flow for states the user should notice and possibly act on.

**Usage**

\`\`\`tsx
<Banner
  title="All caught up"
  message="Every task for today was reviewed."
  tone="success"
/>
\`\`\``,
      },
    },
  },
  args: {
    title: 'All caught up',
    message: 'Every task for today was reviewed.',
    tone: 'success',
  },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};

export const Info: Story = { args: { tone: 'info' } };

export const Attention: Story = { args: { tone: 'attention' } };

export const Warning: Story = { args: { tone: 'warning' } };

export const Danger: Story = { args: { tone: 'danger', title: 'Something went wrong' } };

export const WithAction: Story = {
  args: { actionLabel: 'Review now', onAction: () => {} },
};
