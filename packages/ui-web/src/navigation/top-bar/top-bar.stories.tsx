import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopBar } from './top-bar';

const meta = {
  title: 'Navigation/TopBar',
  component: TopBar,
  parameters: {
    docs: {
      description: {
        component: `Screen header with a title, an optional back button and trailing icon actions.

**Usage**

\`\`\`tsx
<TopBar
  title="Today's tasks"
  onBack={goBack}
  backLabel="Back"
  actions={[{ iconName: 'settings', accessibilityLabel: 'Settings', onPress: openSettings }]}
/>
\`\`\``,
      },
    },
  },
  args: {
    title: "Today's tasks",
  },
} satisfies Meta<typeof TopBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithBack: Story = {
  args: { onBack: () => {}, backLabel: 'Back' },
};

export const WithActions: Story = {
  args: {
    actions: [
      { accessibilityLabel: 'Notifications', iconName: 'bell', onPress: () => {} },
      { accessibilityLabel: 'Settings', iconName: 'settings', onPress: () => {} },
    ],
  },
};
