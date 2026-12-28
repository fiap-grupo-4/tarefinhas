import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../actions/button/button';
import { IconPicker } from './icon-picker/icon-picker';
import { TextField } from './text-field/text-field';
import { Stepper } from './stepper/stepper';

describe('web form support', () => {
  it('lets a button submit its form', () => {
    const submit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <Button label="Save" submit />
      </form>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(submit).toHaveBeenCalledOnce();
  });

  it('passes autocomplete to password managers and keeps the numeric keyboard when hidden', () => {
    render(
      <TextField
        label="PIN"
        value=""
        onChangeText={() => {}}
        keyboardType="numeric"
        secureTextEntry
        autoComplete="off"
      />,
    );
    const input = screen.getByLabelText('PIN');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('inputmode')).toBe('numeric');
  });

  it('names icon options with the given labels', () => {
    render(
      <IconPicker
        label="Avatar"
        options={['star', 'sun']}
        optionLabels={{ star: 'Estrela', sun: 'Sol' }}
        onValueChange={() => {}}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Estrela' })).toBeTruthy();
  });

  it('marks every icon option invalid when the picker has an error, so a form can focus it', () => {
    render(
      <IconPicker
        label="Ícone"
        options={['backpack', 'book-open']}
        value={undefined}
        onValueChange={() => {}}
        error="Escolha um ícone."
      />,
    );
    for (const option of screen.getAllByRole('radio')) {
      expect(option.getAttribute('aria-invalid')).toBe('true');
    }
  });

  it('takes the increase and decrease names from the caller', () => {
    render(
      <Stepper
        label="Pontos"
        value={5}
        onValueChange={() => {}}
        increaseLabel="Aumentar pontos"
        decreaseLabel="Diminuir pontos"
      />,
    );
    expect(screen.getByRole('button', { name: 'Aumentar pontos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Diminuir pontos' })).toBeTruthy();
  });
});
