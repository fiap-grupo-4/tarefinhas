import type { Meta, StoryObj } from '@storybook/react-vite';
import { Surface } from './surface';

const meta = {
  title: 'Base/Surface',
  component: Surface,
  parameters: {
    docs: {
      description: {
        component: `Container that applies surface colors, token-based padding and optional card elevation. Use it for cards and page sections.

**Usage**

\`\`\`tsx
<Surface padding={4} elevated>
  <Heading level={2}>Today</Heading>
</Surface>
\`\`\``,
      },
    },
  },
  args: {
    children: 'Card content',
    padding: 6,
  },
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Elevated: Story = { args: { elevated: true } };
