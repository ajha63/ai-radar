#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { importDailyFixture } from "../src/server/supabaseRest.js";

const fixturePath = process.argv[2];
if (!fixturePath) {
  console.error(JSON.stringify({ error: "Usage: node scripts/import_signals_to_supabase.mjs data/daily/YYYY-MM-DD.json" }));
  process.exit(1);
}

try {
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));
  const output = await importDailyFixture(fixture);
  console.log(JSON.stringify(output, null, 2));
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exit(1);
}
