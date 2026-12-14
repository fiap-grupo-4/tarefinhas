import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from '../text/text';
import { Surface } from './surface';

const meta = {
  title: 'Base/Surface',
  component: Surface,
  args: {
    children: <Text>Conteúdo dentro de uma superfície</Text>,
    padding: 4,
    elevated: false,
  },
} satisfies Meta<typeof Surface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Elevated: Story = {
  args: { elevated: true },
};
