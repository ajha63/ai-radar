#!/usr/bin/env node

import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { loadLocalEnv } from "../src/server/localEnv.js";
import { buildChangeNotificationEmail } from "../src/server/notificationEmail.js";

if (isDirectRun()) {
  const { exitCode } = await runChangeNotification();
  process.exit(exitCode);
}

export async function runChangeNotification(options = {}) {
  const env = options.env ?? process.env;
  const argv = options.argv ?? process.argv.slice(2);
  const stdout = options.stdout ?? console.log;
  const stderr = options.stderr ?? console.error;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (options.loadEnv !== false) {
    loadLocalEnv({ target: env });
  }

  const args = new Set(argv);
  const shouldSend = args.has("--send");
  const dryRun = !shouldSend || args.has("--dry-run");

  try {
    const change = collectChangeFromEnv(env);
    const email = buildChangeNotificationEmail(change, {
      recipient: env.NOTIFICATION_EMAIL_TO,
      from: env.GMAIL_FROM,
    });

    if (dryRun) {
      stdout(JSON.stringify({ mode: "dry-run", email }, null, 2));
      return { exitCode: 0, mode: "dry-run", email };
    }

    const result = await sendWithGmail(email, { env, fetchImpl });
    stdout(JSON.stringify({ mode: "sent", result }, null, 2));
    return { exitCode: 0, mode: "sent", result };
  } catch (error) {
    stderr(JSON.stringify({ error: error.message }));
    return { exitCode: 1, error };
  }
}

export function collectChangeFromEnv(env = process.env) {
  const repository = env.GITHUB_REPOSITORY || getRepositorySlug();
  const serverUrl = env.GITHUB_SERVER_URL || "https://github.com";
  const commitSha = env.GITHUB_SHA || getGitValue(["rev-parse", "HEAD"]);
  const runId = env.GITHUB_RUN_ID;
  const refName = env.GITHUB_REF_NAME || stripRef(env.GITHUB_REF) || getGitValue(["branch", "--show-current"]);
  const eventName = env.GITHUB_EVENT_NAME;

  return {
    kind: env.CHANGE_KIND || inferKind(eventName),
    repository,
    branch: refName,
    commitSha,
    commitUrl: repository && commitSha ? `${serverUrl}/${repository}/commit/${commitSha}` : "",
    commitMessage: env.CHANGE_COMMIT_MESSAGE || getGitValue(["log", "-1", "--pretty=%s"]),
    actor: env.GITHUB_ACTOR || getGitValue(["log", "-1", "--pretty=%an"]),
    workflowUrl: repository && runId ? `${serverUrl}/${repository}/actions/runs/${runId}` : "",
    changedFiles: env.CHANGE_CHANGED_FILES || getChangedFiles(),
    vercelProject: env.VERCEL_PROJECT_NAME || env.VERCEL_PROJECT_ID,
    vercelEnvironment: env.VERCEL_ENV || env.CHANGE_VERCEL_ENVIRONMENT,
    vercelState: env.CHANGE_VERCEL_STATE || env.VERCEL_DEPLOYMENT_STATE,
    vercelUrl: env.VERCEL_DEPLOYMENT_URL || env.CHANGE_VERCEL_URL,
    publishedAt: env.CHANGE_PUBLISHED_AT || new Date().toISOString(),
  };
}

function inferKind(eventName) {
  return eventName === "deployment_status" ? "vercel" : "repository";
}

function stripRef(ref) {
  if (!ref) {
    return "";
  }
  return ref.replace(/^refs\/heads\//, "").replace(/^refs\/tags\//, "");
}

function getChangedFiles() {
  const workingTreeFiles = getGitValue(["diff", "--name-only", "HEAD"]);
  const untrackedFiles = getGitValue(["ls-files", "--others", "--exclude-standard"]);
  const localFiles = [workingTreeFiles, untrackedFiles].filter(Boolean).join("\n");
  if (localFiles) {
    return localFiles;
  }
  const files = getGitValue(["diff-tree", "--no-commit-id", "--name-only", "-r", "HEAD"]);
  return files || "";
}

function getGitValue(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

function getRepositorySlug() {
  const remoteUrl = getGitValue(["remote", "get-url", "ai-radar"]) || getGitValue(["remote", "get-url", "origin"]);
  const match = remoteUrl.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) {
    return "";
  }
  return `${match.groups.owner}/${match.groups.repo}`;
}

export async function sendWithGmail(email, options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const required = [
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "GMAIL_FROM",
  ];
  const missing = required.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing Gmail API environment variables: ${missing.join(", ")}`);
  }

  const accessToken = await getGmailAccessToken({ env, fetchImpl });
  const response = await fetchImpl("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: encodeRawEmail(email) }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Gmail API send failed (${response.status}): ${JSON.stringify(body)}`);
  }
  return body;
}

async function getGmailAccessToken(options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) {
    throw new Error(`Gmail OAuth refresh failed (${response.status}): ${JSON.stringify(body)}`);
  }
  return body.access_token;
}

export function encodeRawEmail(email) {
  const message = [
    `To: ${email.to}`,
    `From: ${email.from}`,
    `Subject: ${email.subject}`,
    "MIME-Version: 1.0",
    "Content-Type: multipart/alternative; boundary=\"airadar-boundary\"",
    "",
    "--airadar-boundary",
    "Content-Type: text/plain; charset=\"UTF-8\"",
    "",
    email.text,
    "",
    "--airadar-boundary",
    "Content-Type: text/html; charset=\"UTF-8\"",
    "",
    email.html,
    "",
    "--airadar-boundary--",
  ].join("\r\n");

  return Buffer.from(message)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function isDirectRun() {
  return import.meta.url === pathToFileURL(process.argv[1]).href;
}
