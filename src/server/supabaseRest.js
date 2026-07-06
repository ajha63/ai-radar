import { buildImportPayload, sortSignals, toPublicSignal } from "./signalContract.js";

const SIGNAL_SELECT = [
  "local_id",
  "fixture_index",
  "title",
  "summary",
  "source_published_at",
  "evidence_claim",
  "evidence_confidence",
  "evidence_checked_at",
  "evidence_notes",
  "impact_level",
  "impact_area",
  "impact_why",
  "action_recommendation",
  "action_next_review_date",
  "status",
  "signal_sources(name,url,type)",
  "signal_batches!inner(query_date)",
].join(",");

export function readSupabaseEnv(env = process.env) {
  const url = env.SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required server-side.");
  }
  return {
    url: url.replace(/\/+$/, ""),
    serviceRoleKey,
  };
}

export async function importDailyFixture(fixture, options = {}) {
  const client = createSupabaseRestClient(options.env);
  const payload = buildImportPayload(fixture);

  const sources = await client.upsert("signal_sources", payload.sources, "normalized_url");
  const sourceByUrl = new Map(sources.map((source) => [source.normalized_url, source.id]));

  const [batch] = await client.upsert("signal_batches", [payload.batch], "query_date,topic");
  if (!batch?.id) {
    throw new Error("Supabase did not return a signal_batches id.");
  }

  const signalRows = payload.signals.map((signal) => {
    const sourceId = sourceByUrl.get(signal.source_normalized_url);
    if (!sourceId) {
      throw new Error(`Missing source id for ${signal.source_normalized_url}.`);
    }

    const { source_normalized_url: _sourceNormalizedUrl, ...row } = signal;
    return {
      ...row,
      batch_id: batch.id,
      source_id: sourceId,
    };
  });

  const signals = await client.upsert("signals", signalRows, "batch_id,local_id");
  return {
    queryDate: payload.batch.query_date,
    batchId: batch.id,
    sourceCount: sources.length,
    signalCount: signals.length,
  };
}

export async function querySignals(params = {}, options = {}) {
  const client = createSupabaseRestClient(options.env);
  const limit = positiveInteger(params.limit ?? 5, "limit");
  const order = params.order ?? "original";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const queryDate = params.day ?? await latestBatchDay(client);

  const query = {
    select: SIGNAL_SELECT,
    limit: String(Math.max(limit, 1000)),
    order: "fixture_index.asc",
    "signal_batches.query_date": `eq.${queryDate}`,
  };

  const rows = await client.get("signals", query);
  const signals = sortSignals(rows.map(toPublicSignal), order, direction).slice(0, limit);
  return {
    queryDate,
    count: signals.length,
    limit,
    order,
    direction: order === "original" ? "fixture" : direction,
    signals,
  };
}

async function latestBatchDay(client) {
  const [latest] = await client.get("signal_batches", {
    select: "query_date",
    order: "query_date.desc",
    limit: "1",
  });
  if (!latest?.query_date) {
    throw new Error("No signal batches found in Supabase.");
  }
  return latest.query_date;
}

export function createSupabaseRestClient(env = process.env) {
  const { url, serviceRoleKey } = readSupabaseEnv(env);

  async function request(path, init = {}) {
    const response = await fetch(`${url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: serviceRoleKey,
        authorization: `Bearer ${serviceRoleKey}`,
        "content-type": "application/json",
        ...init.headers,
      },
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`Supabase request failed (${response.status}): ${details}`);
    }

    if (response.status === 204) {
      return [];
    }
    return response.json();
  }

  return {
    get(table, query) {
      return request(`${table}?${new URLSearchParams(query).toString()}`);
    },
    upsert(table, rows, onConflict) {
      return request(`${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
        method: "POST",
        headers: {
          prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify(rows),
      });
    },
  };
}

function positiveInteger(value, name) {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number) || number < 1) {
    throw new Error(`${name} must be greater than 0.`);
  }
  return number;
}
