import type { ValidCreateSessionRequest } from '@ticketsplit/contract';

import { createTableApi, TableApiError } from './table-api';

const request: ValidCreateSessionRequest = {
  title: 'Bar Manolo',
  currency: 'EUR',
  people: [],
  lines: [{ id: 'l1', description: 'Caña', quantity: 1, totalCents: 250 }],
  assignments: {},
  tip: { kind: 'none' },
};
const created = {
  code: 'AbC_123-xyzAbC_123-xyz',
  hostToken: 'host-token',
  expiresAt: '2026-12-11T20:00:00.000Z',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function apiAnswering(answer: () => Promise<Response>) {
  const fetch = jest.fn((_url: RequestInfo | URL, _init?: RequestInit) => answer());
  return { fetch, api: createTableApi('http://server', { fetch, timeoutMs: 50 }) };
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

describe('createTableApi', () => {
  describe('open', () => {
    it('posts the bill and answers the table the server opened', async () => {
      const { api, fetch } = apiAnswering(async () => json(201, created));

      expect(await api.open(request)).toEqual(created);

      const [url, init] = fetch.mock.calls[0] ?? [];
      expect(url).toBe('http://server/sessions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toMatchObject({ 'Content-Type': 'application/json' });
      expect(JSON.parse(String(init?.body))).toEqual(request);
    });

    it('keeps the reason of a refusal', async () => {
      const { api } = apiAnswering(async () =>
        json(400, { statusCode: 400, message: 'Invalid request', issues: [] }),
      );

      expect(await failureOf(api.open(request))).toMatchObject({
        kind: 'rejected',
        status: 400,
        message: 'Invalid request',
      });
    });

    it.each([500, 503, 429])('calls a %s a server problem', async (status) => {
      const { api } = apiAnswering(async () => new Response('busy', { status }));

      expect(await failureOf(api.open(request))).toMatchObject({ kind: 'server', status });
    });

    it('does not trust an answer the contract does not describe', async () => {
      const { api } = apiAnswering(async () => json(201, { code: 'short' }));

      expect((await failureOf(api.open(request))).kind).toBe('unexpected');
    });

    it('tells an unreachable server from a slow one', async () => {
      const unreachable = apiAnswering(async () => {
        throw new TypeError('Network request failed');
      });
      expect((await failureOf(unreachable.api.open(request))).kind).toBe('offline');

      // A server that never answers: fetch rejects only when the signal aborts.
      const fetch = (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        });
      const slow = createTableApi('http://server', { fetch, timeoutMs: 10 });
      expect((await failureOf(slow.open(request))).kind).toBe('timeout');
    });
  });

  describe('close', () => {
    it('deletes the table with the host token', async () => {
      const { api, fetch } = apiAnswering(async () => new Response(null, { status: 204 }));

      await api.close(created.code, 'host-token');

      const [url, init] = fetch.mock.calls[0] ?? [];
      expect(url).toBe(`http://server/sessions/${created.code}`);
      expect(init?.method).toBe('DELETE');
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer host-token' });
    });

    it('counts a table that is already gone as closed', async () => {
      const { api } = apiAnswering(async () =>
        json(404, { statusCode: 404, message: 'This table does not exist or has closed' }),
      );

      await expect(api.close(created.code, 'host-token')).resolves.toBeUndefined();
    });

    it('fails when the server refuses the token', async () => {
      const { api } = apiAnswering(async () =>
        json(401, { statusCode: 401, message: 'This token does not belong to this table' }),
      );

      expect(await failureOf(api.close(created.code, 'stale'))).toMatchObject({
        kind: 'rejected',
        status: 401,
      });
    });
  });
});
