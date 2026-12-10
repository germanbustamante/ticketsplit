import { TableApiError } from '@/features/table/http';
import { sessionView, tableCode } from '@/test/live-table';

import { createGuestApi } from './guest-api';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function apiAnswering(answer: () => Promise<Response>) {
  const fetch = jest.fn((_url: RequestInfo | URL, _init?: RequestInit) => answer());
  return { fetch, api: createGuestApi('http://server', { fetch, timeoutMs: 50 }) };
}

async function failureOf(promise: Promise<unknown>): Promise<TableApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof TableApiError) return error;
    throw error;
  }
  throw new Error('it did not fail');
}

describe('createGuestApi', () => {
  it('reads the table', async () => {
    const { api, fetch } = apiAnswering(async () => json(200, sessionView()));

    expect(await api.view(tableCode)).toEqual(sessionView());
    expect(fetch.mock.calls[0]?.[0]).toBe(`http://server/sessions/${tableCode}`);
  });

  it('says a table that is gone with its 404', async () => {
    const { api } = apiAnswering(async () =>
      json(404, { statusCode: 404, message: 'This table does not exist or has expired' }),
    );

    expect(await failureOf(api.view(tableCode))).toMatchObject({ kind: 'rejected', status: 404 });
  });

  it('refuses a table the contract does not describe', async () => {
    const { api } = apiAnswering(async () => json(200, { code: tableCode }));

    expect(await failureOf(api.view(tableCode))).toMatchObject({ kind: 'unexpected' });
  });

  it('joins and answers the seat', async () => {
    const joined = { personId: 'ana', guestToken: 'guest-token' };
    const { api, fetch } = apiAnswering(async () => json(201, joined));

    expect(await api.join(tableCode, { personId: 'ana' })).toEqual(joined);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe(`http://server/sessions/${tableCode}/guests`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ personId: 'ana' });
  });

  it('calls a network failure offline', async () => {
    const { api } = apiAnswering(async () => {
      throw new TypeError('Failed to fetch');
    });

    expect(await failureOf(api.join(tableCode, { displayName: 'Eva' }))).toMatchObject({
      kind: 'offline',
    });
  });
});
