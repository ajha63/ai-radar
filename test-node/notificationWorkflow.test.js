import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflowPath = new URL("../.github/workflows/notify-published-change.yml", import.meta.url);

test("notification workflow keeps dry-run as the default path", async () => {
  const workflow = await readFile(workflowPath, "utf8");

  assert.match(workflow, /push:/);
  assert.match(workflow, /deployment_status:/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /npm run notify:change/);
  assert.match(workflow, /node scripts\/send_change_notification\.mjs --send/);
  assert.match(workflow, /vars\.SEND_CHANGE_EMAIL == 'true'/);
  assert.match(workflow, /github\.event\.inputs\.send_email == 'true'/);
});

test("notification workflow wires required Gmail secrets without hardcoding them", async () => {
  const workflow = await readFile(workflowPath, "utf8");

  assert.match(workflow, /GMAIL_CLIENT_ID: \$\{\{ secrets\.GMAIL_CLIENT_ID \}\}/);
  assert.match(workflow, /GMAIL_CLIENT_SECRET: \$\{\{ secrets\.GMAIL_CLIENT_SECRET \}\}/);
  assert.match(workflow, /GMAIL_REFRESH_TOKEN: \$\{\{ secrets\.GMAIL_REFRESH_TOKEN \}\}/);
  assert.match(workflow, /GMAIL_FROM: \$\{\{ secrets\.GMAIL_FROM \}\}/);
  assert.doesNotMatch(workflow, /client-secret|refresh-token|@gmail\.com.*password/i);
});
