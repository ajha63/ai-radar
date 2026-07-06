const IMPACT_ORDER = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const CONFIDENCE_ORDER = {
  high: 3,
  medium: 2,
  low: 1,
};

const STATUS_ORDER = {
  act: 5,
  validate: 4,
  tracking: 3,
  new: 2,
  archived: 1,
};

const SOURCE_TYPES = new Set(["primary", "media", "analyst", "social"]);
const CONFIDENCE_VALUES = new Set(Object.keys(CONFIDENCE_ORDER));
const IMPACT_VALUES = new Set(Object.keys(IMPACT_ORDER));
const STATUS_VALUES = new Set(Object.keys(STATUS_ORDER));

export function normalizeUrl(value) {
  if (typeof value !== "string" || value.length === 0) {
    return "";
  }

  const parsed = new URL(value.trim());
  parsed.hash = "";
  parsed.search = "";
  parsed.hostname = parsed.hostname.toLowerCase();
  parsed.pathname = parsed.pathname.replace(/\/+$/, "") || parsed.pathname;
  return parsed.toString();
}

export function assertDailyFixture(fixture) {
  if (!fixture || typeof fixture !== "object" || Array.isArray(fixture)) {
    throw new Error("Fixture must be a JSON object.");
  }

  requiredString(fixture, "contractVersion");
  if (fixture.contractVersion !== "1.0.0") {
    throw new Error("Only contractVersion 1.0.0 is supported.");
  }
  requiredString(fixture, "queryDate");
  requiredString(fixture, "generatedAt");
  requiredString(fixture, "topic");
  if (!Array.isArray(fixture.signals) || fixture.signals.length === 0) {
    throw new Error("Fixture must contain at least one signal.");
  }

  for (const [index, signal] of fixture.signals.entries()) {
    validateSignal(signal, index);
  }
}

export function buildImportPayload(fixture) {
  assertDailyFixture(fixture);

  const batch = {
    contract_version: fixture.contractVersion,
    query_date: fixture.queryDate,
    generated_at: fixture.generatedAt,
    topic: fixture.topic,
    query: fixture.query ?? null,
    locale: fixture.locale ?? null,
    raw_batch: fixture,
  };

  const sources = fixture.signals.map((signal) => ({
    name: signal.source.name,
    url: signal.source.url,
    normalized_url: normalizeUrl(signal.source.url),
    type: signal.source.type,
    last_seen_at: new Date().toISOString(),
  }));

  const signals = fixture.signals.map((signal, index) => ({
    fixture_index: index,
    local_id: signal.id,
    title: signal.title,
    summary: signal.summary ?? null,
    source_normalized_url: normalizeUrl(signal.source.url),
    source_published_at: signal.source.publishedAt ?? null,
    evidence_claim: signal.evidence.claim,
    evidence_confidence: signal.evidence.confidence,
    evidence_checked_at: signal.evidence.checkedAt,
    evidence_notes: signal.evidence.notes ?? null,
    impact_level: signal.impact.level,
    impact_area: signal.impact.area,
    impact_why: signal.impact.why,
    action_recommendation: signal.action.recommendation,
    action_next_review_date: signal.action.nextReviewDate,
    status: signal.status,
    raw_signal: signal,
  }));

  return {
    batch,
    sources: uniqueBy(sources, (source) => source.normalized_url),
    signals,
  };
}

export function sortSignals(signals, order = "original", direction = "desc") {
  if (order === "original") {
    return [...signals];
  }

  const sorted = [...signals].sort((left, right) => {
    const leftValue = sortValue(left, order);
    const rightValue = sortValue(right, order);
    if (leftValue < rightValue) return -1;
    if (leftValue > rightValue) return 1;
    return 0;
  });

  return direction === "asc" ? sorted : sorted.reverse();
}

export function toPublicSignal(row) {
  return {
    id: row.local_id,
    title: row.title,
    summary: row.summary ?? undefined,
    source: {
      name: row.signal_sources?.name,
      url: row.signal_sources?.url,
      type: row.signal_sources?.type,
      publishedAt: row.source_published_at ?? undefined,
    },
    evidence: {
      claim: row.evidence_claim,
      confidence: row.evidence_confidence,
      checkedAt: row.evidence_checked_at,
      notes: row.evidence_notes ?? undefined,
    },
    impact: {
      level: row.impact_level,
      area: row.impact_area,
      why: row.impact_why,
    },
    action: {
      recommendation: row.action_recommendation,
      nextReviewDate: row.action_next_review_date,
    },
    status: row.status,
  };
}

function validateSignal(signal, index) {
  if (!signal || typeof signal !== "object" || Array.isArray(signal)) {
    throw new Error(`Signal at index ${index} must be an object.`);
  }

  requiredString(signal, "id", `signals[${index}]`);
  requiredString(signal, "title", `signals[${index}]`);
  validateSource(signal.source, index);
  validateEvidence(signal.evidence, index);
  validateImpact(signal.impact, index);
  validateAction(signal.action, index);
  if (!STATUS_VALUES.has(signal.status)) {
    throw new Error(`signals[${index}].status is invalid.`);
  }
}

function validateSource(source, index) {
  if (!source || typeof source !== "object") {
    throw new Error(`signals[${index}].source is required.`);
  }
  requiredString(source, "name", `signals[${index}].source`);
  requiredString(source, "url", `signals[${index}].source`);
  normalizeUrl(source.url);
  if (!SOURCE_TYPES.has(source.type)) {
    throw new Error(`signals[${index}].source.type is invalid.`);
  }
}

function validateEvidence(evidence, index) {
  if (!evidence || typeof evidence !== "object") {
    throw new Error(`signals[${index}].evidence is required.`);
  }
  requiredString(evidence, "claim", `signals[${index}].evidence`);
  requiredString(evidence, "checkedAt", `signals[${index}].evidence`);
  if (!CONFIDENCE_VALUES.has(evidence.confidence)) {
    throw new Error(`signals[${index}].evidence.confidence is invalid.`);
  }
}

function validateImpact(impact, index) {
  if (!impact || typeof impact !== "object") {
    throw new Error(`signals[${index}].impact is required.`);
  }
  requiredString(impact, "area", `signals[${index}].impact`);
  requiredString(impact, "why", `signals[${index}].impact`);
  if (!IMPACT_VALUES.has(impact.level)) {
    throw new Error(`signals[${index}].impact.level is invalid.`);
  }
}

function validateAction(action, index) {
  if (!action || typeof action !== "object") {
    throw new Error(`signals[${index}].action is required.`);
  }
  requiredString(action, "recommendation", `signals[${index}].action`);
  requiredString(action, "nextReviewDate", `signals[${index}].action`);
}

function requiredString(object, key, prefix = "") {
  if (typeof object[key] !== "string" || object[key].length === 0) {
    throw new Error(`${prefix ? `${prefix}.` : ""}${key} is required.`);
  }
}

function uniqueBy(items, keyFn) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function sortValue(signal, order) {
  if (order === "impact") return IMPACT_ORDER[signal.impact?.level] ?? 0;
  if (order === "confidence") return CONFIDENCE_ORDER[signal.evidence?.confidence] ?? 0;
  if (order === "status") return STATUS_ORDER[signal.status] ?? 0;
  if (order === "publishedAt") return signal.source?.publishedAt ?? "";
  if (order === "title") return signal.title?.toLocaleLowerCase("es-MX") ?? "";
  if (order === "id") return signal.id ?? "";
  return 0;
}
