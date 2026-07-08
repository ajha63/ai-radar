import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { loadLocalEnv, parseEnvFile } from "../src/server/localEnv.js";

test("parseEnvFile reads simple and quoted values", () => {
  assert.deepEqual(parseEnvFile(`
    # ignored
    SUPABASE_URL=https://example.supabase.co
    AIRADAR_API_TOKEN="secret value"
    INVALID LINE
  `), {
    SUPABASE_URL: "https://example.supabase.co",
    AIRADAR_API_TOKEN: "secret value",
  });
});

test("loadLocalEnv preserves existing process values", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "airadar-env-"));
  const envPath = path.join(dir, ".env");
  writeFileSync(envPath, "SUPABASE_URL=https://from-file.example\nEXISTING=file\n");
  const target = { EXISTING: "shell" };

  const result = loadLocalEnv({ envPath, target });

  assert.equal(result.loaded, true);
  assert.equal(target.SUPABASE_URL, "https://from-file.example");
  assert.equal(target.EXISTING, "shell");
});
