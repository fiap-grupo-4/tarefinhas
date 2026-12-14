import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './avatar';

const meta = {
  title: 'Base/Avatar',
  component: Avatar,
  parameters: {
    docs: {
      description: {
        component: `Displays a person as initials or a photo. Use it to represent guardians, children and other family members.

**Usage**

\`\`\`tsx
<Avatar name="Ana Souza" imageUrl={avatarUrl} size={56} />
\`\`\``,
      },
    },
  },
  args: {
    name: 'Lia Silva',
    size: 80,
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithImage: Story = {
  args: {
    imageUrl: 'https://placehold.co/160x160',
  },
};
