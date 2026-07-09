import assert from "node:assert/strict";
import test from "node:test";
import { buildChangeNotificationEmail, normalizeChange } from "../src/server/notificationEmail.js";

test("buildChangeNotificationEmail composes repository update email", () => {
  const email = buildChangeNotificationEmail({
    kind: "repository",
    repository: "ajha63/ai-radar",
    branch: "main",
    commitSha: "abc123",
    commitMessage: "feat: agregar pipeline",
    actor: "alhernan",
    commitUrl: "https://github.com/ajha63/ai-radar/commit/abc123",
    workflowUrl: "https://github.com/ajha63/ai-radar/actions/runs/1",
    changedFiles: ["README.md", "scripts/send_change_notification.mjs"],
    publishedAt: "2026-07-08T12:00:00.000Z",
  });

  assert.equal(email.to, "hernandez.alvaro@gmail.com");
  assert.match(email.subject, /Actualizacion publicada en GitHub/);
  assert.match(email.text, /feat: agregar pipeline/);
  assert.match(email.text, /README\.md/);
  assert.match(email.html, /scripts\/send_change_notification\.mjs/);
});

test("buildChangeNotificationEmail composes Vercel update email", () => {
  const email = buildChangeNotificationEmail({
    kind: "vercel",
    repository: "ajha63/ai-radar",
    vercelProject: "ai-radar",
    vercelEnvironment: "production",
    vercelState: "ready",
    vercelUrl: "https://ai-radar.vercel.app",
  });

  assert.match(email.subject, /Actualizacion publicada en Vercel/);
  assert.match(email.text, /Pagina de Vercel/);
  assert.match(email.text, /https:\/\/ai-radar\.vercel\.app/);
});

test("normalizeChange fills missing optional fields", () => {
  const change = normalizeChange({ repository: "ajha63/ai-radar" });

  assert.equal(change.repository, "ajha63/ai-radar");
  assert.equal(change.branch, "No disponible");
  assert.deepEqual(change.changedFiles, []);
});
