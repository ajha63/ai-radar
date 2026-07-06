---
name: guardar-senales-airadar
description: Use when the user asks to save, persist, import, sync, or validate AI Radar signals in Supabase while keeping the local data/daily/YYYY-MM-DD.json fixture as the durable fallback.
---

# Guardar Senales AI Radar

## Goal

Persist an AI Radar daily fixture to Supabase through server-side code, without losing the local fixture workflow.

## Source Of Truth

- Local fixture: `data/daily/YYYY-MM-DD.json`
- Local contract: `schemas/dailySignals.schema.json`
- Duplicate check: `scripts/find_duplicate_signals.py`
- Supabase import script: `node scripts/import_signals_to_supabase.mjs data/daily/YYYY-MM-DD.json`
- Server-side API: `POST /api/signals/import`

## Workflow

1. Confirm the fixture exists under `data/daily/YYYY-MM-DD.json`.
2. Validate local readability:

   ```bash
   python3 scripts/query_signals.py --day YYYY-MM-DD --limit 1
   ```

3. Check probable duplicates:

   ```bash
   python3 scripts/find_duplicate_signals.py --day YYYY-MM-DD --threshold 0.72
   ```

4. Persist to Supabase only when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are available server-side.
5. Prefer the server-side API when it is running:

   ```bash
   curl -sS -X POST "$AIRADAR_API_BASE_URL/api/signals/import" \
     -H "authorization: Bearer $AIRADAR_API_TOKEN" \
     -H "content-type: application/json" \
     --data-binary @data/daily/YYYY-MM-DD.json
   ```

6. If no API server is running, use the local server-side import script:

   ```bash
   node scripts/import_signals_to_supabase.mjs data/daily/YYYY-MM-DD.json
   ```

7. Verify readback through the API when available:

   ```bash
   curl -sS "$AIRADAR_API_BASE_URL/api/signals?day=YYYY-MM-DD&limit=5&order=impact"
   ```

## Fallback Rules

- If Supabase is not connected, keep the fixture in `data/daily/` and report that remote persistence was skipped.
- If import fails, do not delete or rewrite the fixture.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or public logs.
- Treat migration application, project creation, and secret configuration as approval-required steps.
