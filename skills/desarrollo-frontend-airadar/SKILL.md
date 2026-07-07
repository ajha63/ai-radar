---
name: desarrollo-frontend-airadar
description: Use when building, modifying, reviewing, or QAing the AI Radar frontend or dashboard. Enforce real APIs or explicitly declared fixtures, complete UI states, responsive behavior, accessibility, clean browser console, and screenshots as evidence before considering frontend work done.
---

# Desarrollo Frontend AI Radar

## Overview

Build AI Radar frontend work as a verifiable product surface, not a static mockup. Every implementation must declare its data source, cover expected states, work across viewports, meet basic accessibility, run with a clean console, and include screenshots in the final report.

## Non-Negotiables

- Use real project APIs when they exist and are configured.
- Use local fixtures only when the fixture source is explicitly declared in code or UI-adjacent configuration.
- Do not invent live services, routes, credentials, commands, or data contracts.
- Do not hardcode demo data directly inside rendering logic unless the task is explicitly a disposable prototype.
- Treat visual work as incomplete until it has browser verification and screenshots.

## Data Source Rules

Prefer this order:

1. Configured API, such as `GET /api/signals?day=YYYY-MM-DD&limit=5&order=impact`, when server-side environment is present.
2. Existing local fixtures under `data/daily/YYYY-MM-DD.json`.
3. A new fixture added under `fixtures/` or `data/` only when the source, date, and purpose are documented.

When using fixture data:

- Name the fixture path in the code path or data loader.
- Preserve the AI Radar signal contract fields: source, evidence, impact, action, and status.
- Keep data loading separate from rendering so a real API can replace the fixture later.
- Show the chosen source in the final response.

## Required UI States

Implement and verify every relevant state:

- Loading: visible while data is being requested or parsed.
- Success with data: realistic signal cards, rows, charts, or dashboard sections.
- Empty: clear result when no signals match the filter or date.
- Error: user-safe message when API or fixture loading fails.
- Partial or stale data: distinguish cached fixture data from live API data when applicable.
- Interaction states: hover, focus, selected filters, disabled controls, and active navigation.

## Responsive Requirements

Check at minimum:

- Mobile around 390 x 844.
- Tablet around 768 x 1024.
- Desktop around 1440 x 900.

Require:

- No horizontal page overflow.
- No clipped or overlapping text.
- Controls remain usable by touch and mouse.
- Tables or dense lists adapt with wrapping, stacking, or horizontal containers that are intentional.
- Primary dashboard information remains visible without relying on decorative landing-page structure.

## Accessibility Requirements

At minimum:

- Use semantic HTML for landmarks, headings, buttons, forms, lists, tables, and status messages.
- Provide labels for inputs and accessible names for icon-only buttons.
- Keep keyboard focus visible and logical.
- Avoid color-only meaning for status, impact, confidence, or source type.
- Respect contrast for text, badges, controls, and charts.
- Use `aria-live` or equivalent only for dynamic status messages that need announcement.

## Verification Workflow

Before finalizing:

1. Run available tests and document any missing test command instead of inventing one.
2. Start the local frontend with the repository's documented command, or add and document a new command when creating the frontend.
3. Open the page in a real browser, preferably Playwright or the in-app browser.
4. Capture screenshots for mobile, tablet, and desktop.
5. Check the browser console and network panel for errors.
6. Exercise loading, empty, error, and interaction states. Use temporary fixture variants or controlled API failures when needed.
7. Fix layout, accessibility, and console issues discovered during verification.

## Final Report

Include:

- Data source used: API URL or fixture path.
- States verified.
- Responsive viewport screenshots captured.
- Accessibility checks performed.
- Console result: explicitly say whether it was clean.
- Commands run.
- Any known gaps or skipped checks with the reason.
