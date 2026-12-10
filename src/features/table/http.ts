import { apiErrorSchema } from '@ticketsplit/contract';
import type { z } from 'zod';

/**
 * What went wrong, in the terms a screen explains it:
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

export interface HttpOptions {
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
}

const TIMEOUT_MS = 10_000;

/**
 * The server's REST API as the host's phone and the guest page both call it: one timeout, the
 * contract's error body, and every success parsed with the contract before anyone reads it.
 */
export function createHttp(
  baseUrl: string,
  { fetch = globalThis.fetch, timeoutMs = TIMEOUT_MS }: HttpOptions = {},
) {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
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

  /** The body of a response with the expected status, as the contract describes it. */
  async function read<T>(response: Response, status: number, schema: z.ZodType<T>): Promise<T> {
    if (response.status !== status) throw await failure(response);
    const parsed = schema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) {
      throw new TableApiError('unexpected', 'The server answered something we cannot read', status);
    }
    return parsed.data;
  }

  return { call, failure, read };
}
