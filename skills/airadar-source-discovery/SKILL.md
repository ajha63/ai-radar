---
name: airadar-source-discovery
description: Use when the user asks to find, evaluate, add, sync, or refresh AI Radar editorial sources. Search the internet for high-quality AI news sources, dedupe against Notion AI Radar Sources, add selected sources to the Notion editorial admin, and update the local cache grouped by subagent.
---

# AI Radar Source Discovery

## Goal

Discover high-quality sources for AI Radar and register them in the Notion editorial admin.

## Source of Truth

- Notion page: `AI Radar Source Admin`
- Notion database: `AI Radar Sources`
- Data source: `collection://477924ac-461e-4f13-9040-a421733106f6`
- Local cache: `data/sources/ai-radar-sources.cache.json`

## Subagent Roles

- `primary-source`: official lab, company, product, policy, safety, and release-note sources.
- `technical-repo`: technical repositories, research feeds, paper feeds, model hubs, benchmarks, and implementation feeds.
- `community-signal`: community discussion sources that surface early adoption, complaints, and builder feedback.
- `media-monitor`: secondary media sources that provide reporting, context, and leads requiring primary validation.

## Workflow

1. Query Notion first:
   - Read `AI Radar Sources`.
   - Build a dedupe set from `Source` and `Source URL`.
   - Only add sources that are not already present.
2. Search the internet for sources:
   - Prefer URLs with stable topic pages, newsroom pages, RSS-like feeds, or recurring publication streams.
   - Prefer sources with dates, bylines or institutional ownership, and direct links to original claims.
   - Avoid one-off articles, low-trust aggregators, SEO farms, and pages without a durable AI topic/feed surface.
3. Score candidates:
   - `High`: frequent, authoritative, traceable, and useful for multiple AI Radar signals.
   - `Medium`: useful but narrower, secondary, or requires validation.
   - `Low`: niche or noisy; only add if explicitly useful.
4. Map candidates to existing Notion categories:
   - Official announcements -> `Official`
   - Research feeds, model hubs, benchmark feeds, repos -> `Technical repository`
   - Forums, discussion boards, social/community feeds -> `Community`
   - Tech/business/science reporting -> `Secondary media`
5. Add selected sources to Notion:
   - `Status`: `Active`
   - `Frequency`: `Daily`, `Weekly`, or `On release`
   - `Priority`: `High`, `Medium`, or `Low`
   - `Last Reviewed`: current local date
   - `Owner Notes`: one concise operational note explaining why AI Radar should monitor it.
6. Update `data/sources/ai-radar-sources.cache.json` after Notion changes:
   - Keep `sourceOfTruth` metadata.
   - Group every active source under its subagent.
   - Preserve fallback rules for Notion and cache failure.
7. Report:
   - Which sources were added.
   - Which were skipped as duplicates.
   - Whether Notion or cache fallback was used.

## Quality Bar

Add fewer, better sources. A source should help AI Radar produce actionable signals, not just more links.

Do not mark secondary media as high-confidence evidence without validating against primary sources.
