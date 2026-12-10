import {
  createSessionResponseSchema,
  type CreateSessionResponse,
  type ValidCreateSessionRequest,
} from '@ticketsplit/contract';

import { createHttp, type HttpOptions } from './http';

export { TableApiError, type TableApiErrorKind } from './http';

/** The server's table sessions, as the host's phone uses them (ADR 0005 in ticketsplit-server). */
export interface TableApi {
  /** `POST /sessions`: publishes the bill; answers its code, the host token and when it expires. */
  open(request: ValidCreateSessionRequest): Promise<CreateSessionResponse>;
  /** `DELETE /sessions/:code`. A table that is already gone counts as closed. */
  close(code: string, hostToken: string): Promise<void>;
}

export function createTableApi(baseUrl: string, options: HttpOptions = {}): TableApi {
  const { call, failure, read } = createHttp(baseUrl, options);

  return {
    async open(request) {
      const response = await call('/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      return read(response, 201, createSessionResponseSchema);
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
