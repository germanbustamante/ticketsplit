import {
  joinSessionResponseSchema,
  sessionViewSchema,
  type JoinSessionRequest,
  type JoinSessionResponse,
  type SessionView,
} from '@ticketsplit/contract';

import { createHttp, type HttpOptions } from '@/features/table/http';

/** The table sessions as the guest page uses them, before it connects live. */
export interface GuestApi {
  /** `GET /sessions/:code`: the table, to pick a seat from. 404 once it is closed or expired. */
  view(code: string): Promise<SessionView>;
  /** `POST /sessions/:code/guests`: a seat the host listed, or someone new; answers the token. */
  join(code: string, request: JoinSessionRequest): Promise<JoinSessionResponse>;
}

export function createGuestApi(baseUrl: string, options: HttpOptions = {}): GuestApi {
  const { call, read } = createHttp(baseUrl, options);
  const path = (code: string) => `/sessions/${encodeURIComponent(code)}`;

  return {
    async view(code) {
      return read(await call(path(code)), 200, sessionViewSchema);
    },

    async join(code, request) {
      const response = await call(`${path(code)}/guests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      return read(response, 201, joinSessionResponseSchema);
    },
  };
}
