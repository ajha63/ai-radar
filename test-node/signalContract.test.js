import assert from "node:assert/strict";
import test from "node:test";
import { buildImportPayload, normalizeUrl, sortSignals } from "../src/server/signalContract.js";

function fixture() {
  return {
    contractVersion: "1.0.0",
    queryDate: "2026-07-05",
    generatedAt: "2026-07-05T12:04:46-06:00",
    topic: "Noticias de IA",
    query: "ultimas noticias",
    locale: "es-MX",
    signals: [
      {
        id: "openai-release",
        title: "OpenAI lanza modelo",
        summary: "Resumen",
        source: {
          name: "OpenAI",
          url: "https://openai.com/index/model/?utm=tracking#section",
          type: "primary",
          publishedAt: "2026-07-05",
        },
        evidence: {
          claim: "OpenAI publico el release.",
          confidence: "high",
          checkedAt: "2026-07-05T12:04:46-06:00",
        },
        impact: {
          level: "high",
          area: "modelos",
          why: "Afecta adopcion.",
        },
        action: {
          recommendation: "Validar disponibilidad.",
          nextReviewDate: "2026-07-12",
        },
        status: "tracking",
      },
    ],
  };
}

test("normalizeUrl removes query/hash and trailing slash", () => {
  assert.equal(
    normalizeUrl("https://Example.com/news/item/?utm=1#details"),
    "https://example.com/news/item",
  );
});

test("buildImportPayload maps fixture to Supabase rows", () => {
  const payload = buildImportPayload(fixture());

  assert.equal(payload.batch.query_date, "2026-07-05");
  assert.equal(payload.sources.length, 1);
  assert.equal(payload.sources[0].normalized_url, "https://openai.com/index/model");
  assert.equal(payload.signals[0].fixture_index, 0);
  assert.equal(payload.signals[0].local_id, "openai-release");
  assert.equal(payload.signals[0].source_normalized_url, "https://openai.com/index/model");
});

test("buildImportPayload rejects unsupported contract versions", () => {
  const invalid = fixture();
  invalid.contractVersion = "2.0.0";

  assert.throws(() => buildImportPayload(invalid), /Only contractVersion 1\.0\.0/);
});

test("sortSignals applies impact and title order", () => {
  const signals = [
    { id: "b", title: "Beta", impact: { level: "low" } },
    { id: "a", title: "Alfa", impact: { level: "critical" } },
  ];

  assert.deepEqual(sortSignals(signals, "impact", "desc").map((signal) => signal.id), ["a", "b"]);
  assert.deepEqual(sortSignals(signals, "title", "asc").map((signal) => signal.id), ["a", "b"]);
});
