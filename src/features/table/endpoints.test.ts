import { guestLink, resolveEndpoints } from './endpoints';

describe('resolveEndpoints', () => {
  it('takes the configured URLs, without a trailing slash', () => {
    expect(
      resolveEndpoints({
        apiUrl: 'https://api.ticketsplit.app/',
        webUrl: 'https://ticketsplit.app',
        devHostUri: '192.168.1.20:8081',
        dev: true,
      }),
    ).toEqual({ api: 'https://api.ticketsplit.app', web: 'https://ticketsplit.app' });
  });

  it('in development, finds both on the machine running Metro', () => {
    expect(resolveEndpoints({ devHostUri: '192.168.1.20:8081', dev: true })).toEqual({
      api: 'http://192.168.1.20:3000',
      web: 'http://192.168.1.20:8081',
    });
  });

  it('lets one URL be configured and the other found', () => {
    expect(
      resolveEndpoints({ apiUrl: 'http://10.0.2.2:3000', devHostUri: 'localhost:8081', dev: true }),
    ).toEqual({ api: 'http://10.0.2.2:3000', web: 'http://localhost:8081' });
  });

  it('has nothing to open in a release build that was not told where the server is', () => {
    expect(resolveEndpoints({ devHostUri: '192.168.1.20:8081', dev: false })).toBeNull();
    expect(resolveEndpoints({ apiUrl: 'https://api.ticketsplit.app', dev: false })).toBeNull();
  });
});

describe('guestLink', () => {
  it("points at the table's guest page", () => {
    expect(guestLink({ api: 'a', web: 'https://ticketsplit.app' }, 'AbC_123-xyzAbC_123-xy')).toBe(
      'https://ticketsplit.app/t/AbC_123-xyzAbC_123-xy',
    );
  });
});
