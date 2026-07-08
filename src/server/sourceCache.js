const CATEGORY_TO_SUBAGENT = {
  Official: "primary-source",
  "Technical repository": "technical-repo",
  Community: "community-signal",
  "Secondary media": "media-monitor",
};

export function subagentForCategory(category) {
  const subagent = CATEGORY_TO_SUBAGENT[category];
  if (!subagent) {
    throw new Error(`Unsupported source category: ${category}`);
  }
  return subagent;
}

export function upsertSourceInCache(cache, source) {
  validateSource(source);
  const { syncedAt, ...cacheSource } = source;
  const subagentKey = subagentForCategory(source.category);
  const nextCache = structuredClone(cache);
  const subagent = nextCache.subagents?.[subagentKey];
  if (!subagent) {
    throw new Error(`Missing subagent bucket: ${subagentKey}`);
  }

  for (const bucket of Object.values(nextCache.subagents ?? {})) {
    bucket.sources = (bucket.sources ?? []).filter((item) => !sameSource(item, cacheSource));
  }

  subagent.sources = [...(subagent.sources ?? []), cacheSource].sort((left, right) => {
    return left.name.localeCompare(right.name, "en");
  });

  nextCache.generatedAt = syncedAt ?? new Date().toISOString();
  if (nextCache.sourceOfTruth) {
    nextCache.sourceOfTruth.lastSyncedAt = nextCache.generatedAt;
  }

  return nextCache;
}

function validateSource(source) {
  const required = ["name", "category", "status", "url", "frequency", "priority", "lastReviewed", "notes"];
  for (const key of required) {
    if (typeof source[key] !== "string" || source[key].length === 0) {
      throw new Error(`source.${key} is required.`);
    }
  }
  subagentForCategory(source.category);
}

function sameSource(left, right) {
  return normalizeComparable(left.name) === normalizeComparable(right.name)
    || normalizeComparable(left.url) === normalizeComparable(right.url);
}

function normalizeComparable(value) {
  return String(value ?? "").trim().replace(/\/+$/, "").toLowerCase();
}
