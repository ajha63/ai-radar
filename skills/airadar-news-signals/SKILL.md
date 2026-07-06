---
name: airadar-news-signals
description: Convert recent AI news into AI Radar daily signals, save the local JSON fixture, and hand off to guardar-senales-airadar when Supabase persistence is available.
---

# AI Radar News Signals

## Overview

Turn recent AI news into AI Radar signals that are always stored as a daily JSON fixture and optionally persisted to Supabase through the save skill.

## Source Discovery

Consult configured sources before general web search:

1. Query Notion first for `AI Radar Sources` and use rows where `Status` is `Active`. The known data source is `collection://477924ac-461e-4f13-9040-a421733106f6`; if that is unavailable, search Notion by database title.
2. If Notion is unavailable, missing, or returns no active rows, read the local cache at `data/sources/ai-radar-sources.cache.json` when present.
3. If both Notion and the cache fail, continue with general web search and state the fallback clearly in the final response or fixture notes.

Use source categories to route work:

- `Official`: primary-source subagent for official announcements, docs, release notes, and company posts.
- `Technical repository`: technical-repo subagent for GitHub repos, examples, SDK changes, and implementation patterns.
- `Community`: community-signal subagent for discussion, adoption hints, and early builder feedback.
- `Secondary media`: media-monitor subagent for reporting, context, and leads that need primary-source validation.

## Workflow

1. Resolve active AI Radar sources using Notion first, then local cache, then general search fallback.
2. Search for recent AI news from the requested date range, preferring primary sources first and recognized media second.
3. Select the 5 most relevant items by impact, novelty, regulatory weight, security relevance, or product importance.
4. Normalize each item into a signal with the AI Radar contract.
5. Label evidence conservatively when the source is a news report rather than an official announcement.
6. Save the result as a dated fixture in `data/daily/YYYY-MM-DD.json`.
7. Keep the fixture aligned with `schemas/dailySignals.schema.json` and verify it can be read with `scripts/query_signals.py`.
8. If `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are available, use `guardar-senales-airadar` to persist the fixture server-side.
9. Report whether remote persistence succeeded, was skipped, or failed with local fallback preserved.

## Signal Contract

Use these fields for each signal:

- `id`
- `title`
- `summary`
- `source.name`
- `source.url`
- `source.type`
- `source.publishedAt`
- `evidence.claim`
- `evidence.confidence`
- `evidence.checkedAt`
- `evidence.notes`
- `impact.level`
- `impact.area`
- `impact.why`
- `action.recommendation`
- `action.nextReviewDate`
- `status`

## Contract Rules

- Prefer `source.type: primary` for official announcements, docs, papers, release notes, or company posts.
- Use `source.type: media` for Reuters, AP, FT, WSJ, The Guardian, and similar coverage.
- Set `evidence.confidence` to `high` only when the claim is directly confirmed by the source.
- Use `tracking` for items worth watching, `validate` for claims that need confirmation, `act` for items that should trigger immediate follow-up, and `archived` for stale items.
- Keep timestamps in ISO 8601 and dates in `YYYY-MM-DD`.

## Repository Convention

When working in the AI Radar repo, keep the local schema and fixture layout aligned with the contract:

- `schemas/dailySignals.schema.json`
- `data/daily/YYYY-MM-DD.json`
- `scripts/query_signals.py`
- `skills/guardar-senales-airadar/SKILL.md`

Do not assume there is a frontend, deployed service, database, or `airadar` CLI unless those files or environment variables are present.
