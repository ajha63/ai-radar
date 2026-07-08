# Figma Authorization Workflow

Use this reference before any AI Radar Figma write action.

## Actions that require authorization

Ask for explicit developer authorization before:

- Creating a Figma file, page, frame, component, diagram, FigJam board, or slide.
- Editing existing Figma nodes, text, frames, styles, variables, components, or connectors.
- Publishing generated diagrams or designs into Figma.
- Reorganizing, renaming, deleting, or replacing existing Figma content.
- Running any Figma tool that could mutate remote state.

Read-only inspection can proceed when needed, but prefer telling the user what is being inspected.

## Approval request contents

The approval request must include:

- The features detected from the repository.
- The proposed visual outputs.
- The target Figma file, page, or area if known.
- A statement that the next step will modify Figma.

Example:

`I found three implemented AI Radar capabilities: daily signal schema, local query script, and duplicate detection. I plan to update the AI Radar overview map and add one feature card for each capability in Figma. This next step will modify Figma. Do you authorize me to proceed?`

## Valid approval

Proceed only when the developer gives clear affirmative approval such as:

- `yes`
- `approved`
- `autorizo`
- `adelante`
- `procede`
- A sentence that explicitly says to update, publish, create, or modify Figma.

Do not proceed when the response is ambiguous, silent, or only acknowledges the plan.

## If approval is missing

Return the prepared visual plan and state that Figma was not modified because authorization is required.
