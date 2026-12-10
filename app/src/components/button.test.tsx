import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from './button';

describe('Button', () => {
  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(<Button title="Dividir" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dividir' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire while disabled and says so to screen readers', async () => {
    const onPress = jest.fn();
    await render(<Button title="Dividir" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Dividir' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('shows a spinner and stays labelled while loading', async () => {
    await render(<Button title="Guardar" loading />);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    expect(screen.queryByText('Guardar')).toBeNull();
  });
});
