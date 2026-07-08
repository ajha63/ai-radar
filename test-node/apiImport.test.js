import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import handler from "../api/signals/import.js";
import signalsHandler from "../api/signals.js";

test("import endpoint rejects missing token before touching Supabase", async () => {
  const request = Readable.from([JSON.stringify({})]);
  request.method = "POST";
  request.headers = {};

  const response = captureResponse();
  await handler(request, response);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: "Unauthorized." });
});

test("signals endpoint falls back to local fixtures without Supabase env", async () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const request = Readable.from([]);
    request.method = "GET";
    request.url = "/api/signals?limit=1&order=impact";
    request.headers = {};

    const response = captureResponse();
    await signalsHandler(request, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.count, 1);
    assert.equal(response.body.dataSource.kind, "fixture");
  } finally {
    restoreEnv("SUPABASE_URL", originalUrl);
    restoreEnv("SUPABASE_SERVICE_ROLE_KEY", originalKey);
  }
});

function restoreEnv(key, value) {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

function captureResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
}
