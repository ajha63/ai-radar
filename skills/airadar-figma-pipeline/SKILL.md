---
name: airadar-figma-pipeline
description: Generate and maintain AI Radar visual documentation in Figma. Use when a new AI Radar feature is added, changed, or reviewed; when Codex needs to create or update Figma diagrams, feature cards, product maps, user flows, or architecture views for AI Radar; or when the user asks to keep the AI Radar Figma project synchronized with repository functionality. Always require explicit developer authorization before creating, editing, publishing, or updating anything in Figma.
---

# AI Radar Figma Pipeline

## Overview

Keep AI Radar's Figma project aligned with the repository's real product state. Generate a visual description for each implemented feature and a general product representation, but never publish or modify Figma without explicit developer authorization.

## Workflow

1. Inspect the repository before designing.
   - Read `AGENTS.md`, `README.md`, relevant files under `schemas/`, `data/`, `scripts/`, `src/`, `public/`, `assets/`, and `tests/` when they exist.
   - Use `git status`, recent diffs, or the user's stated change to identify newly added or changed functionality.
   - Distinguish implemented behavior from product vision, future plans, empty directories, ignored files, and aspirational README sections.

2. Build the feature inventory.
   - List each real AI Radar capability with its evidence file paths.
   - Mark changed or newly added capabilities separately.
   - Prefer concrete names such as "daily signal fixture schema", "local signal query", "duplicate signal detection", "Supabase import script", or "local frontend server" only when those behaviors are present in versioned files.

3. Draft the visual proposal before touching Figma.
   - Produce a short textual plan covering:
     - One general AI Radar map.
     - One graphic description per feature.
     - Any user flow, data flow, or architecture diagram needed to explain the change.
     - The target Figma file/page/frame when known.
   - Include assumptions and any uncertainty caused by missing product files or ambiguous implementation.

4. Request developer authorization.
   - Stop before any Figma write action.
   - Ask for explicit approval to create, edit, publish, or update Figma.
   - Do not treat silence, implied consent, or a general task request as authorization.
   - Use the detailed approval checklist in `references/figma-authorization-workflow.md`.

5. After authorization, use the Figma plugin skills.
   - Load `figma:figma-use` before any `use_figma` tool call.
   - Load `figma:figma-generate-diagram` before any `generate_diagram` tool call.
   - Load `figma:figma-generate-design` when translating an app page, multi-section layout, or repository UI into Figma.
   - Follow the Figma skill instructions exactly; this skill only defines the AI Radar pipeline and authorization gate.

6. Publish the visual update.
   - Create or update the general AI Radar representation.
   - Create or update one visual unit per implemented feature.
   - Keep labels traceable to repository artifacts, not invented roadmap items.
   - Add a small "source/evidence" note in the visual content when useful.

7. Report the result.
   - Summarize what changed in Figma.
   - List the AI Radar features represented.
   - Mention files used as evidence.
   - Note any functionality that was skipped because it was only planned, undocumented, or ambiguous.

## Visual Model

Use these visual primitives unless the user requests a different style:

- General map: product overview showing data sources, local processing, storage/export points, and user-facing surfaces.
- Feature card: one compact frame per functionality with purpose, inputs, outputs, owner files, and current status.
- Flow diagram: use for pipelines such as ingest, normalize, dedupe, rank, query, import, or render.
- State badge: implemented, changed, proposed, blocked, or needs evidence.

Keep the design practical and readable. AI Radar is a working product dashboard and agent-ready project, so prefer clean operational diagrams over decorative marketing layouts.

## Authorization Rule

Before writing to Figma, ask a direct question similar to:

`I found these AI Radar features to represent in Figma: <features>. I plan to update <target>. Do you authorize me to create or modify Figma now?`

Proceed only after the developer clearly approves, for example with "yes", "autorizo", "approved", or an equivalent explicit confirmation.

If authorization is denied or absent, stop after delivering the proposed visual plan.

## Reference

Read `references/figma-authorization-workflow.md` whenever preparing the pre-publication approval prompt or when there is uncertainty about what counts as a Figma write action.
