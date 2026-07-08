import assert from "node:assert/strict";
import test from "node:test";
import { queryLocalSignals } from "../src/server/localFixtures.js";

test("queryLocalSignals reads the latest daily fixture by default", async () => {
  const payload = await queryLocalSignals({ limit: 1, order: "impact" });

  assert.equal(payload.count, 1);
  assert.equal(payload.dataSource.kind, "fixture");
  assert.match(payload.dataSource.path, /^data\/daily\/\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(payload.signals.length, 1);
});

test("queryLocalSignals returns public errors for missing fixtures", async () => {
  await assert.rejects(
    () => queryLocalSignals({ day: "2099-01-01", limit: 1 }),
    (error) => {
      assert.equal(error.statusCode, 404);
      assert.equal(error.code, "fixture_not_found");
      assert.match(error.publicMessage, /2099-01-01/);
      return true;
    },
  );
});
