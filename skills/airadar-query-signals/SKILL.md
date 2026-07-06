---
name: airadar-query-signals
description: Use when the user asks to consult, query, list, rank, show, filter, or retrieve saved AI Radar signals. Prefer the server-side API when Supabase persistence is configured; otherwise call scripts/query_signals.py to read local data/daily/YYYY-MM-DD.json fixtures.
---

# AI Radar Query Signals

## Workflow

1. If `AIRADAR_API_BASE_URL` is configured and the user asks for persisted or remote data, query the server-side API:

   ```bash
   curl -sS "$AIRADAR_API_BASE_URL/api/signals?day=YYYY-MM-DD&limit=5&order=impact"
   ```

2. If the API is not configured, unavailable, or the user asks for local fixtures, run the local tool from the repository root:

   ```bash
   python3 scripts/query_signals.py
   ```

3. Map user intent to flags:

   - Day/date requested: `--day YYYY-MM-DD`
   - Amount/count requested: `-n N` or `--limit N`
   - Sort order requested: `--order original|impact|publishedAt|confidence|status|title|id`
   - Sort direction requested: `--direction asc|desc`

4. If the user does not specify a day, omit `--day` locally so the tool uses the latest fixture in `data/daily/`.
5. If the user does not specify a count, omit `-n` locally so the tool returns 5 signals.
6. If the user does not specify an order, omit `--order` locally so the fixture order is preserved.
7. Return or summarize the JSON output according to the user request.

## Repository Contract

The local tool reads daily fixtures from:

```text
data/daily/YYYY-MM-DD.json
```

The local script is:

```text
scripts/query_signals.py
```

The server-side persisted API is:

```text
api/signals.js
```

The output includes:

- `queryDate`
- `sourceFile`
- `count`
- `limit`
- `order`
- `direction`
- `signals`

## Examples

Latest 5 signals:

```bash
python3 scripts/query_signals.py
```

Top 3 signals by impact for a day:

```bash
python3 scripts/query_signals.py --day 2026-07-04 -n 3 --order impact
```

Oldest published signals first:

```bash
python3 scripts/query_signals.py --order publishedAt --direction asc
```
