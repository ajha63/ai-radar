import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

test("frontend fallback fixture path points to an available daily fixture", async () => {
  const appSource = await readFile("public/app.js", "utf8");
  const match = appSource.match(/const FALLBACK_FIXTURE_PATH = "([^"]+)";/);

  assert.ok(match, "FALLBACK_FIXTURE_PATH must be declared in public/app.js");

  const fallbackPath = match[1];
  assert.match(fallbackPath, /^\/data\/daily\/\d{4}-\d{2}-\d{2}\.json$/);

  const fixturePath = fallbackPath.replace(/^\//, "");
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));

  assert.equal(fixture.contractVersion, "1.0.0");
  assert.equal(fixture.queryDate, path.basename(fixturePath, ".json"));
  assert.ok(Array.isArray(fixture.signals));
  assert.ok(fixture.signals.length > 0);
});
