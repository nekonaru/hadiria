# Load test

A small, honest load test of the participant page.

## Environment

- Windows laptop, Node.js 24, production build served with `next start`.
- SQLite driver (`DATABASE_FILE=data/e2e.db`), not Supabase and not Vercel.
- Target: the participant page `/a/[id]` of a static event, which renders the form and issues a ticket.

## Command

```bash
node scripts/load-test.mjs "http://localhost:3000/a/<event-id>" 300 50
```

## Result

```json
{
  "total": 300,
  "concurrency": 50,
  "errors": 0,
  "p50": 237,
  "p90": 467,
  "p95": 469,
  "p99": 474,
  "max": 490
}
```

All values in milliseconds, measured on 2026-12-10.

## What this shows

- 300 requests at 50 concurrent finished with zero errors.
- The 95th percentile stayed under half a second on a laptop.

## What this does not show

- It is not a benchmark of Vercel or Supabase; their network latency and cold starts are not included.
- It measures page rendering only. The check-in write path needs a valid ticket and is covered by the end-to-end tests instead.
- Run it again against a preview deployment before a very large event.
