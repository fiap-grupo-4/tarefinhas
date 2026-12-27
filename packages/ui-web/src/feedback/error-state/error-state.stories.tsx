import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorState } from './error-state';

const meta = {
  title: 'Feedback/ErrorState',
  component: ErrorState,
  parameters: {
    docs: {
      description: {
        component: `Neutral error with icon and text, never red. Uses the info tone in the child area and the attention tone in the guardian area.

**Usage**

\`\`\`tsx
<ErrorState message="Não deu para abrir agora." actionLabel="Tentar de novo" onAction={retry} />
\`\`\``,
      },
    },
  },
  args: {
    message: 'Could not open now. Shall we try again?',
    actionLabel: 'Try again',
    onAction: () => {},
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ChildArea: Story = { globals: { area: 'child' } };
