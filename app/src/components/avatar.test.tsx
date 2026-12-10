import { render, screen } from '@testing-library/react-native';

import { Avatar, initials } from './avatar';

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Ana María López')).toBe('AM');
    expect(initials('  luis ')).toBe('L');
    expect(initials('álvaro')).toBe('Á');
  });

  it('is empty for a blank name', () => {
    expect(initials('   ')).toBe('');
  });
});

describe('Avatar', () => {
  it('shows the initials and stays out of the accessibility tree', async () => {
    await render(<Avatar name="Rocío Ruiz" colorIndex={3} />);
    expect(screen.getByText('RR', { includeHiddenElements: true })).toBeTruthy();
    // The person's name is read next to the avatar; the initials would be noise.
    expect(screen.queryByText('RR')).toBeNull();
  });
});
