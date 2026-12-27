import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stat } from './stat';

const meta = {
  title: 'Domain/Stat',
  component: Stat,
  parameters: {
    docs: {
      description: {
        component: `Highlighted number for dashboards. In the guardian area pastel tones appear only as the background of these numbers, never alone as a status color.

**Usage**

\`\`\`tsx
<Stat value={12} label="Feitas" tone="mint" />
<Stat value={3} label="Aguardando" tone="vanilla" hero />
\`\`\``,
      },
    },
  },
  args: { value: 12, label: 'Done', tone: 'mint' },
} satisfies Meta<typeof Stat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hero: Story = { args: { value: 3, label: 'Waiting', tone: 'vanilla', hero: true } };

export const Card: Story = { args: { tone: 'card' } };
