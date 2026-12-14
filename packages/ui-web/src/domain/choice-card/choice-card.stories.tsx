import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChoiceCard } from './choice-card';

const meta = {
  title: 'Domain/ChoiceCard',
  component: ChoiceCard,
  parameters: {
    docs: {
      description: {
        component: `Large selectable card for single-choice fields, such as picking a task template. Exposes radio semantics and supports reorder buttons for editable lists.

**Usage**

\`\`\`tsx
<ChoiceCard
  title="Take a shower"
  iconName="shower-head"
  selected={selected}
  onPress={select}
/>
\`\`\``,
      },
    },
  },
  args: {
    title: 'Take a shower',
    iconName: 'shower-head',
    selected: false,
    onPress: () => {},
  },
} satisfies Meta<typeof ChoiceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Selected: Story = { args: { selected: true } };

export const WithDescription: Story = {
  args: { description: 'Every day before dinner' },
};

export const Reorderable: Story = {
  args: {
    orderLabel: '2nd',
    onMoveUp: () => {},
    onMoveDown: () => {},
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
  },
};
