import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mascot } from './mascot';

const meta = {
  title: 'Domain/Mascot',
  component: Mascot,
  parameters: {
    docs: {
      description: {
        component: `Tico, the child-area mascot, in four poses: hello, happy, resting and pointing. Decorative unless a label is given.

**Usage**

\`\`\`tsx
<Mascot pose="happy" size={96} />
\`\`\``,
      },
    },
  },
  args: { pose: 'hello', size: 120 },
} satisfies Meta<typeof Mascot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Hello: Story = {};

export const Happy: Story = { args: { pose: 'happy' } };

export const Resting: Story = { args: { pose: 'resting' } };

export const Pointing: Story = { args: { pose: 'pointing' } };
