import {
  apiErrorSchema,
  createSessionResponseSchema,
  type CreateSessionResponse,
  type ValidCreateSessionRequest,
} from '@ticketsplit/contract';

/**
 * What went wrong, in the terms the screen explains it:
 * - `offline`: the request never reached the server (no network, server down, wrong address);
 * - `timeout`: it did not answer in time;
 * - `rejected`: it answered 4xx, with its reason;
 * - `server`: it answered 5xx or 429; trying again later may work;
 * - `unexpected`: it answered something the contract does not describe.
 */
export type TableApiErrorKind = 'offline' | 'timeout' | 'rejected' | 'server' | 'unexpected';

export class TableApiError extends Error {
  constructor(
    readonly kind: TableApiErrorKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'TableApiError';
  }
}

/** The server's table sessions, as the host's phone uses them (ADR 0005 in ticketsplit-server). */
export interface TableApi {
  /** `POST /sessions`: publishes the bill; answers its code, the host token and when it expires. */
  open(request: ValidCreateSessionRequest): Promise<CreateSessionResponse>;
  /** `DELETE /sessions/:code`. A table that is already gone counts as closed. */
  close(code: string, hostToken: string): Promise<void>;
}

const TIMEOUT_MS = 10_000;

export function createTableApi(
  baseUrl: string,
  { fetch = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {},
): TableApi {
  async function call(path: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(`${baseUrl}${path}`, {
        ...init,
        headers: { Accept: 'application/json', ...init.headers },
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted) throw new TableApiError('timeout', 'The server took too long');
      throw new TableApiError('offline', `Could not reach the server: ${String(error)}`);
    } finally {
      clearTimeout(timer);
    }
  }

  async function failure(response: Response): Promise<TableApiError> {
    const body = apiErrorSchema.safeParse(await response.json().catch(() => null));
    const message = body.success ? body.data.message : `HTTP ${response.status}`;
    const kind = response.status >= 500 || response.status === 429 ? 'server' : 'rejected';
    return new TableApiError(kind, message, response.status);
  }

  return {
    async open(request) {
      const response = await call('/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      if (response.status !== 201) throw await failure(response);
      const created = createSessionResponseSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (!created.success) {
        throw new TableApiError('unexpected', 'The server answered a table we cannot read', 201);
      }
      return created.data;
    },

    async close(code, hostToken) {
      const response = await call(`/sessions/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${hostToken}` },
      });
      if (response.status === 204 || response.status === 404) return;
      throw await failure(response);
    },
  };
}
