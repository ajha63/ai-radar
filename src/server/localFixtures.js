import { promises as fs } from "node:fs";
import path from "node:path";
import { sortSignals } from "./signalContract.js";

export async function queryLocalSignals(params = {}, options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const requestedDay = params.day;
  const fixturePath = requestedDay
    ? path.join(rootDir, "data", "daily", `${requestedDay}.json`)
    : await latestFixturePath(rootDir);
  const stat = await fs.stat(fixturePath).catch(() => null);
  if (!stat?.isFile()) {
    const message = requestedDay
      ? `No local fixture is available for ${requestedDay}. Configure Supabase or generate data/daily/${requestedDay}.json.`
      : "No local daily fixture is available. Configure Supabase or add a fixture under data/daily/.";
    throw Object.assign(new Error(message), {
      statusCode: 404,
      code: "fixture_not_found",
      publicMessage: message,
    });
  }

  const fixture = JSON.parse(await fs.readFile(fixturePath, "utf8"));
  const limit = positiveInteger(params.limit ?? fixture.signals.length, "limit");
  const order = params.order ?? "original";
  const direction = params.direction === "asc" ? "asc" : "desc";
  const signals = sortSignals(fixture.signals, order, direction).slice(0, limit);

  return {
    queryDate: fixture.queryDate,
    count: signals.length,
    limit,
    order,
    direction: order === "original" ? "fixture" : direction,
    signals,
    dataSource: {
      kind: "fixture",
      path: path.relative(rootDir, fixturePath),
      backing: "local-fixture",
    },
  };
}

async function latestFixturePath(rootDir) {
  const dailyDir = path.join(rootDir, "data", "daily");
  const files = (await fs.readdir(dailyDir))
    .filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .sort();
  if (files.length === 0) {
    throw new Error("No local daily fixtures found.");
  }
  return path.join(dailyDir, files.at(-1));
}

function positiveInteger(value, name) {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number) || number < 1) {
    throw Object.assign(new Error(`${name} must be greater than 0.`), {
      statusCode: 400,
      code: "invalid_limit",
      publicMessage: `${name} must be greater than 0.`,
    });
  }
  return number;
}
