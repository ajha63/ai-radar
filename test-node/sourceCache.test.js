import assert from "node:assert/strict";
import test from "node:test";
import { subagentForCategory, upsertSourceInCache } from "../src/server/sourceCache.js";

function cacheFixture() {
  return {
    contractVersion: "1.0.0",
    generatedAt: "2026-07-05T12:32:40-06:00",
    sourceOfTruth: { lastSyncedAt: "2026-07-05T12:32:40-06:00" },
    subagents: {
      "primary-source": { sources: [] },
      "technical-repo": { sources: [] },
      "community-signal": { sources: [] },
      "media-monitor": { sources: [] },
    },
  };
}

test("subagentForCategory maps Notion categories to source buckets", () => {
  assert.equal(subagentForCategory("Official"), "primary-source");
  assert.equal(subagentForCategory("Technical repository"), "technical-repo");
  assert.equal(subagentForCategory("Community"), "community-signal");
  assert.equal(subagentForCategory("Secondary media"), "media-monitor");
});

test("upsertSourceInCache inserts active source in the expected bucket", () => {
  const cache = cacheFixture();
  const updated = upsertSourceInCache(cache, {
    name: "NVIDIA AI Blog",
    category: "Official",
    status: "Active",
    url: "https://blogs.nvidia.com/blog/category/deep-learning/",
    frequency: "Daily",
    priority: "Medium",
    lastReviewed: "2026-07-08",
    notes: "Fuente oficial para anuncios NVIDIA.",
    syncedAt: "2026-07-08T07:00:00-06:00",
  });

  assert.equal(updated.subagents["primary-source"].sources.length, 1);
  assert.equal(updated.subagents["primary-source"].sources[0].name, "NVIDIA AI Blog");
  assert.equal(updated.sourceOfTruth.lastSyncedAt, "2026-07-08T07:00:00-06:00");
});
