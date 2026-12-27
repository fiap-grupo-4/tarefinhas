import type { Meta, StoryObj } from '@storybook/react-native';
import { Stat } from './stat';

const meta = {
  title: 'Domain/Stat',
  component: Stat,
  args: { value: 12, label: 'Done', tone: 'mint' },
} satisfies Meta<typeof Stat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hero: Story = { args: { value: 3, label: 'Waiting', tone: 'vanilla', hero: true } };
