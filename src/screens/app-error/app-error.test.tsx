import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/i18n';

import { AppError } from './index';

describe('AppError', () => {
  it('says what happened, that the bills are safe, and tries again', async () => {
    const onRetry = jest.fn();
    await render(<AppError onRetry={onRetry} />);

    expect(screen.getByText(t.appError.title)).toBeOnTheScreen();
    expect(screen.getByText(t.appError.body)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t.appError.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
