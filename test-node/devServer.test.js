import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";

test("dev server returns a domain error when a requested fixture is missing", async () => {
  const port = "4197";
  const server = spawn(process.execPath, ["scripts/serve_frontend.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: port,
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  try {
    await waitForServer(server);
    const response = await fetch(`http://localhost:${port}/api/signals?day=2099-01-01&limit=1`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.code, "fixture_not_found");
    assert.match(body.error, /No local fixture is available for 2099-01-01/);
    assert.doesNotMatch(body.error, /\/Users\//);
  } finally {
    server.kill("SIGTERM");
    await waitForExit(server);
  }
});

test("dev server startup failure includes stderr in diagnostics", async () => {
  const server = spawn(process.execPath, [
    "-e",
    "process.stderr.write('startup failed on stderr\\n'); process.exit(1);",
  ], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
  });

  await assert.rejects(
    () => waitForServer(server),
    (error) => {
      assert.match(error.message, /startup failed on stderr/);
      return true;
    },
  );
});

function waitForServer(server) {
  return new Promise((resolve, reject) => {
    let output = "";
    let stderr = "";
    const timeout = setTimeout(() => {
      reject(new Error(formatServerOutput("Timed out waiting for dev server.", output, stderr)));
    }, 5000);

    server.stdout.on("data", (chunk) => {
      output += chunk.toString();
      if (output.includes("AI Radar frontend:")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    server.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    server.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    server.once("exit", (code) => {
      if (!output.includes("AI Radar frontend:")) {
        clearTimeout(timeout);
        reject(new Error(formatServerOutput(`Dev server exited before ready with code ${code}.`, output, stderr)));
      }
    });
  });
}

function formatServerOutput(message, stdout, stderr) {
  return `${message} Stdout: ${stdout || "(empty)"} Stderr: ${stderr || "(empty)"}`;
}

function waitForExit(server) {
  return new Promise((resolve) => {
    if (server.exitCode !== null) {
      resolve();
      return;
    }
    server.once("exit", resolve);
  });
}
