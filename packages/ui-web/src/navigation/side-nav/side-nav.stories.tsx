import type { Meta, StoryObj } from '@storybook/react-vite';
import { SideNav } from './side-nav';

const meta = {
  title: 'Navigation/SideNav',
  component: SideNav,
  parameters: {
    docs: {
      description: {
        component: `Guardian-area navigation with groups. The current item gets a soft background and a 4 px bar, never an inverted fill. Counters carry an accessible label.

**Usage**

\`\`\`tsx
<SideNav groups={groups} activeKey="dashboard" onChange={navigate} accessibilityLabel="Área dos pais" />
\`\`\``,
      },
    },
  },
  args: {
    accessibilityLabel: 'Guardian area',
    activeKey: 'dashboard',
    onChange: () => {},
    groups: [
      {
        key: 'day',
        label: 'Day to day',
        items: [
          { key: 'dashboard', label: 'Dashboard', iconName: 'layout-dashboard' },
          {
            key: 'queue',
            label: 'Confirmations',
            iconName: 'circle-check',
            count: 3,
            countLabel: 'waiting',
          },
          { key: 'alerts', label: 'Alerts', iconName: 'bell' },
        ],
      },
      {
        key: 'routine',
        label: 'Routine',
        items: [
          { key: 'tasks', label: 'Tasks', iconName: 'list' },
          { key: 'calendar', label: 'Calendar', iconName: 'calendar' },
          { key: 'store', label: 'Rewards', iconName: 'repeat' },
        ],
      },
      {
        key: 'more',
        items: [{ key: 'settings', label: 'Settings', iconName: 'sliders-horizontal' }],
      },
    ],
  },
} satisfies Meta<typeof SideNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
