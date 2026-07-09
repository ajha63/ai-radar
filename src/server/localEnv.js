import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export function loadLocalEnv(options = {}) {
  const envPath = options.envPath ?? path.resolve(process.cwd(), ".env");
  const target = options.target ?? process.env;

  if (!existsSync(envPath)) {
    return { loaded: false, path: envPath };
  }

  const entries = parseEnvFile(readFileSync(envPath, "utf8"));
  for (const [key, value] of Object.entries(entries)) {
    if (target[key] === undefined) {
      target[key] = value;
    }
  }

  return { loaded: true, path: envPath, keys: Object.keys(entries) };
}

export function parseEnvFile(contents) {
  const entries = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separator = line.indexOf("=");
    if (separator === -1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      continue;
    }

    entries[key] = unquoteEnvValue(line.slice(separator + 1).trim());
  }
  return entries;
}

function unquoteEnvValue(value) {
  if (value.length < 2) {
    return value;
  }

  const quote = value.at(0);
  if ((quote !== "\"" && quote !== "'") || value.at(-1) !== quote) {
    return value;
  }

  const unquoted = value.slice(1, -1);
  return quote === "\"" ? unquoted.replace(/\\n/g, "\n").replace(/\\"/g, "\"") : unquoted;
}
