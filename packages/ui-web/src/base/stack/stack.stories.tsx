import type { Meta, StoryObj } from '@storybook/react-vite';
import { Surface } from '../surface/surface';
import { Stack } from './stack';

const meta = {
  title: 'Base/Stack',
  component: Stack,
  parameters: {
    docs: {
      description: {
        component: `Lays out children vertically or horizontally with token-based spacing, alignment and distribution.

**Usage**

\`\`\`tsx
<Stack direction="vertical" gap={3} align="stretch">
  <Text>First</Text>
  <Text>Second</Text>
</Stack>
\`\`\``,
      },
    },
  },
  args: {
    children: (
      <>
        <Surface padding={4}>One</Surface>
        <Surface padding={4}>Two</Surface>
        <Surface padding={4}>Three</Surface>
      </>
    ),
    gap: 3,
  },
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};

export const Horizontal: Story = { args: { direction: 'horizontal' } };
