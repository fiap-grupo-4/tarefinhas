import type { Meta, StoryObj } from '@storybook/react-vite';
import { Heading } from './heading';

const meta = {
  title: 'Base/Heading',
  component: Heading,
  parameters: {
    docs: {
      description: {
        component: `Semantic heading (levels 1–3) styled with the theme typography scale. Use one level-1 heading per screen.

**Usage**

\`\`\`tsx
<Heading level={2}>Morning tasks</Heading>
\`\`\``,
      },
    },
  },
  args: {
    children: 'Tarefinhas',
    level: 1,
  },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Level1: Story = {};
export const Level2: Story = { args: { level: 2 } };
export const Level3: Story = { args: { level: 3 } };
