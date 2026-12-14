import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from './icon';

const meta = {
  title: 'Base/Icon',
  component: Icon,
  parameters: {
    docs: {
      description: {
        component: `Renders an icon from the design-system catalog at a fixed size. Decorative icons are hidden from assistive technology; pass accessibilityLabel when the icon carries meaning.

**Usage**

\`\`\`tsx
<Icon name="check" size={32} />
<Icon name="bell" accessibilityLabel="3 notifications" />
\`\`\``,
      },
    },
  },
  args: {
    name: 'sunrise',
    size: 64,
    accessibilityLabel: 'Sunrise',
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
