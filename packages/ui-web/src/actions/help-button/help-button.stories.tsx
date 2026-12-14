import type { Meta, StoryObj } from '@storybook/react-vite';
import { HelpButton } from './help-button';

const meta = {
  title: 'Actions/HelpButton',
  component: HelpButton,
  parameters: {
    docs: {
      description: {
        component: `Opens contextual help or an explanation. Pair it with a heading or field that may need clarification.

**Usage**

\`\`\`tsx
<HelpButton label="How points work" onPress={openHelp} />
\`\`\``,
      },
    },
  },
  args: {
    label: 'I need help',
    onPress: () => {},
  },
} satisfies Meta<typeof HelpButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const IconOnly: Story = { args: { label: '' } };

export const Disabled: Story = { args: { disabled: true } };
