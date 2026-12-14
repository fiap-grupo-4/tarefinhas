import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../actions/button/button';
import { Dialog } from './dialog';

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button label="Open dialog" onPress={() => setOpen(true)} />
      <Dialog
        open={open}
        title="Remove task"
        description="The task will be removed for every child. This cannot be undone."
        closeLabel="Close"
        onClose={() => setOpen(false)}
        primaryAction={{ label: 'Remove', variant: 'primary', onPress: () => setOpen(false) }}
        secondaryAction={{ label: 'Keep', onPress: () => setOpen(false) }}
      />
    </>
  );
}

const meta = {
  title: 'Feedback/Dialog',
  component: Dialog,
  args: {
    open: false,
    title: 'Remove task',
    closeLabel: 'Close',
    onClose: () => {},
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: () => <DialogDemo />,
};

export const Confirmation: Story = {
  args: {
    open: true,
    title: 'Approve all?',
    description: 'Every submitted task will be approved.',
    closeLabel: 'Close',
    onClose: () => {},
    primaryAction: { label: 'Approve', onPress: () => {} },
    secondaryAction: { label: 'Cancel', onPress: () => {} },
  },
};
