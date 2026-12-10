# ADR 0001: Backend only for the shared table session

- Status: accepted
- Date: 2026-12-10

## Context

The core flow (scan the receipt, read it on-device, assign lines, compute the split, keep history) works
fully offline on a single phone. The differentiator found in the market research
(`docs/market-research/market-research.md`) is that friends claim their own items from their phones
by scanning a QR code, **without installing the app**. That needs:

- a shared state for one bill visible to several devices (native app plus web),
- real-time updates while people claim lines,
- a short-lived public link (QR) per bill.

None of this can live only on one device.

## Decision

1. The app is **offline-first**: SQLite on the device is the source of truth for the user's own bills.
2. A small backend exists **only** for shared sessions: create a session from a bill, join by code, claim
   or unclaim lines, broadcast changes, and expire after 24-48 h.
3. Stack: **NestJS + TypeScript + WebSockets + PostgreSQL**, run with Docker Compose on **localhost**
   until the go-to-store metric is met.
   - NestJS + TS is what Spanish job ads that use React Native ask for most often, and it shares the
     language and domain types with the app.
   - PostgreSQL rather than Redis-only: sessions are short-lived, but keeping them allows support and analytics
     of the success metric (percentage of guests who complete their part).
4. Receipt OCR stays on-device (native module). Receipt images never leave the phone.

## Consequences

- MVP phases 1-3 need no backend at all.
- Deploy (Render or Fly) only if the go-to-store metric is met; until then real-world tests use a tunnel.
- The split logic (`app/src/domain`) is pure TS and can be shared with the server later.
