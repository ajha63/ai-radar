import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { upsertSourceInCache } from "../src/server/sourceCache.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const cachePath = path.join(rootDir, "data", "sources", "ai-radar-sources.cache.json");

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  printHelp();
  process.exit(0);
}

const source = {
  name: required(args, "name"),
  category: required(args, "category"),
  status: args.status ?? "Active",
  url: required(args, "url"),
  frequency: required(args, "frequency"),
  priority: required(args, "priority"),
  lastReviewed: required(args, "last-reviewed"),
  notes: required(args, "notes"),
  syncedAt: args["synced-at"] ?? new Date().toISOString(),
};

const cache = JSON.parse(await fs.readFile(cachePath, "utf8"));
const nextCache = upsertSourceInCache(cache, source);
await fs.writeFile(cachePath, `${JSON.stringify(nextCache, null, 2)}\n`);
process.stdout.write(`Updated ${path.relative(rootDir, cachePath)} with ${source.name}\n`);

function parseArgs(values) {
  const parsed = {};
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--help" || value === "-h") {
      parsed.help = true;
      continue;
    }
    if (!value.startsWith("--")) {
      throw new Error(`Unexpected argument: ${value}`);
    }
    const key = value.slice(2);
    const next = values[index + 1];
    if (!next || next.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }
    parsed[key] = next;
    index += 1;
  }
  return parsed;
}

function required(values, key) {
  if (!values[key]) {
    throw new Error(`Missing --${key}`);
  }
  return values[key];
}

function printHelp() {
  process.stdout.write(`Usage: node scripts/sync_source_cache.mjs \\
  --name "NVIDIA AI Blog" \\
  --url "https://blogs.nvidia.com/blog/category/deep-learning/" \\
  --category "Official" \\
  --frequency "Daily" \\
  --priority "Medium" \\
  --last-reviewed "2026-07-08" \\
  --notes "Operational note"
`);
}
