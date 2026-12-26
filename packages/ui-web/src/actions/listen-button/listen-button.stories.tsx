import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListenButton } from './listen-button';

const meta = {
  title: 'Actions/ListenButton',
  component: ListenButton,
  parameters: {
    docs: {
      description: {
        component: `Round button that reads the screen text aloud in the child area. Hide it when the profile turns read-aloud off.

**Usage**

\`\`\`tsx
<ListenButton accessibilityLabel="Ouvir" onPress={speak} />
\`\`\``,
      },
    },
  },
  args: {
    accessibilityLabel: 'Listen',
    onPress: () => {},
  },
} satisfies Meta<typeof ListenButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = { args: { disabled: true } };
