import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import handler from "../api/signals/import.js";

test("import endpoint rejects missing token before touching Supabase", async () => {
  const request = Readable.from([JSON.stringify({})]);
  request.method = "POST";
  request.headers = {};

  const response = captureResponse();
  await handler(request, response);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { error: "Unauthorized." });
});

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
