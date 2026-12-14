import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from './text';

const meta = {
  title: 'Base/Text',
  component: Text,
  parameters: {
    docs: {
      description: {
        component: `Renders text with the theme typography scale. Use body for paragraphs, bodyChild for child-facing text, label for short UI labels and caption for supporting text.

**Usage**

\`\`\`tsx
<Text variant="body">Every approved task earns points.</Text>
\`\`\``,
      },
    },
  },
  args: {
    children: 'The quick brown fox jumps over the lazy dog.',
    variant: 'body',
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Display: Story = { args: { variant: 'display' } };
export const Title: Story = { args: { variant: 'title' } };
export const Subtitle: Story = { args: { variant: 'subtitle' } };
export const Label: Story = { args: { variant: 'label' } };
export const Caption: Story = { args: { variant: 'caption' } };
export const BodyChild: Story = { args: { variant: 'bodyChild' } };
