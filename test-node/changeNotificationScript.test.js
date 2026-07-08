import assert from "node:assert/strict";
import test from "node:test";
import {
  collectChangeFromEnv,
  encodeRawEmail,
  runChangeNotification,
  sendWithGmail,
} from "../scripts/send_change_notification.mjs";

test("collectChangeFromEnv maps GitHub deployment status metadata", () => {
  const change = collectChangeFromEnv({
    GITHUB_EVENT_NAME: "deployment_status",
    GITHUB_REPOSITORY: "ajha63/ai-radar",
    GITHUB_REF_NAME: "main",
    GITHUB_SHA: "abc123",
    GITHUB_RUN_ID: "456",
    GITHUB_ACTOR: "alhernan",
    GITHUB_SERVER_URL: "https://github.com",
    CHANGE_COMMIT_MESSAGE: "feat: publicar cambios",
    CHANGE_CHANGED_FILES: "README.md\npublic/app.js",
    VERCEL_PROJECT_NAME: "ai-radar",
    CHANGE_VERCEL_ENVIRONMENT: "production",
    VERCEL_DEPLOYMENT_STATE: "success",
    VERCEL_DEPLOYMENT_URL: "https://ai-radar.vercel.app",
  });

  assert.equal(change.kind, "vercel");
  assert.equal(change.commitUrl, "https://github.com/ajha63/ai-radar/commit/abc123");
  assert.equal(change.workflowUrl, "https://github.com/ajha63/ai-radar/actions/runs/456");
  assert.equal(change.vercelUrl, "https://ai-radar.vercel.app");
  assert.equal(change.changedFiles, "README.md\npublic/app.js");
});

test("runChangeNotification defaults to dry-run and does not call Gmail", async () => {
  let fetchCalls = 0;
  const output = [];
  const result = await runChangeNotification({
    argv: [],
    loadEnv: false,
    env: {
      GITHUB_EVENT_NAME: "push",
      GITHUB_REPOSITORY: "ajha63/ai-radar",
      GITHUB_REF_NAME: "main",
      GITHUB_SHA: "abc123",
      CHANGE_COMMIT_MESSAGE: "feat: pipeline",
      CHANGE_CHANGED_FILES: "README.md",
      NOTIFICATION_EMAIL_TO: "hernandez.alvaro@gmail.com",
    },
    fetchImpl: async () => {
      fetchCalls += 1;
      throw new Error("unexpected network call");
    },
    stdout: (line) => output.push(line),
    stderr: (line) => output.push(line),
  });

  assert.equal(result.exitCode, 0);
  assert.equal(result.mode, "dry-run");
  assert.equal(fetchCalls, 0);

  const payload = JSON.parse(output[0]);
  assert.equal(payload.mode, "dry-run");
  assert.equal(payload.email.to, "hernandez.alvaro@gmail.com");
  assert.match(payload.email.text, /feat: pipeline/);
});

test("sendWithGmail rejects missing secure environment variables before network calls", async () => {
  let fetchCalls = 0;

  await assert.rejects(
    sendWithGmail(
      { to: "test@example.com", from: "AI Radar <bot@example.com>", subject: "Test", text: "Text", html: "<p>Text</p>" },
      {
        env: {},
        fetchImpl: async () => {
          fetchCalls += 1;
          return {};
        },
      },
    ),
    /Missing Gmail API environment variables/,
  );

  assert.equal(fetchCalls, 0);
});

test("sendWithGmail exchanges refresh token and sends encoded message", async () => {
  const calls = [];
  const result = await sendWithGmail(
    {
      to: "hernandez.alvaro@gmail.com",
      from: "AI Radar <bot@example.com>",
      subject: "Pipeline listo",
      text: "Texto del cambio",
      html: "<p>Texto del cambio</p>",
    },
    {
      env: {
        GMAIL_CLIENT_ID: "client-id",
        GMAIL_CLIENT_SECRET: "client-secret",
        GMAIL_REFRESH_TOKEN: "refresh-token",
        GMAIL_FROM: "AI Radar <bot@example.com>",
      },
      fetchImpl: async (url, options) => {
        calls.push({ url, options });
        if (url === "https://oauth2.googleapis.com/token") {
          return jsonResponse({ access_token: "access-token" });
        }
        return jsonResponse({ id: "gmail-message-id" });
      },
    },
  );

  assert.deepEqual(result, { id: "gmail-message-id" });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
  assert.equal(calls[1].options.headers.Authorization, "Bearer access-token");

  const body = JSON.parse(calls[1].options.body);
  const decoded = decodeBase64Url(body.raw);
  assert.match(decoded, /To: hernandez\.alvaro@gmail\.com/);
  assert.match(decoded, /Subject: Pipeline listo/);
  assert.match(decoded, /Texto del cambio/);
});

test("encodeRawEmail returns Gmail API base64url content", () => {
  const raw = encodeRawEmail({
    to: "hernandez.alvaro@gmail.com",
    from: "AI Radar <bot@example.com>",
    subject: "Cambio publicado",
    text: "Texto",
    html: "<p>Texto</p>",
  });

  assert.doesNotMatch(raw, /[+/=]/);
  assert.match(decodeBase64Url(raw), /Content-Type: multipart\/alternative/);
});

function jsonResponse(body, ok = true, status = 200) {
  return {
    ok,
    status,
    async json() {
      return body;
    },
  };
}

function decodeBase64Url(value) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}
