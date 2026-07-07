import { createReadStream, promises as fs } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { querySignals } from "../src/server/supabaseRest.js";
import { sortSignals } from "../src/server/signalContract.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const port = Number.parseInt(process.env.PORT ?? "4173", 10);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
    if (url.pathname === "/api/signals") {
      await handleSignalsApi(url, response);
      return;
    }

    await serveFile(url.pathname, response);
  } catch (error) {
    response.writeHead(500, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: error.message }));
  }
});

server.listen(port, () => {
  process.stdout.write(`AI Radar frontend: http://localhost:${port}\n`);
});

async function handleSignalsApi(url, response) {
  const params = {
    day: url.searchParams.get("day") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
    order: url.searchParams.get("order") ?? undefined,
    direction: url.searchParams.get("direction") ?? undefined,
  };

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const payload = await querySignals(params);
    sendJson(response, {
      ...payload,
      dataSource: { kind: "api", path: "/api/signals", backing: "supabase" },
    });
    return;
  }

  const payload = await queryLocalFixture(params);
  sendJson(response, payload);
}

async function queryLocalFixture(params) {
  const requestedDay = params.day;
  const fixturePath = requestedDay
    ? path.join(rootDir, "data", "daily", `${requestedDay}.json`)
    : await latestFixturePath();
  const fixture = JSON.parse(await fs.readFile(fixturePath, "utf8"));
  const limit = positiveInteger(params.limit ?? fixture.signals.length);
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
      backing: "local-dev-server",
    },
  };
}

async function latestFixturePath() {
  const dailyDir = path.join(rootDir, "data", "daily");
  const files = (await fs.readdir(dailyDir))
    .filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .sort();
  if (files.length === 0) {
    throw new Error("No local daily fixtures found.");
  }
  return path.join(dailyDir, files.at(-1));
}

async function serveFile(pathname, response) {
  const normalizedPath = pathname === "/" ? "/index.html" : pathname;
  const safePath = path.normalize(decodeURIComponent(normalizedPath)).replace(/^(\.\.[/\\])+/, "");
  const baseDir = safePath.startsWith("/data/") ? rootDir : publicDir;
  const filePath = path.join(baseDir, safePath);
  const relative = path.relative(baseDir, filePath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
    response.end("Forbidden");
    return;
  }

  const stat = await fs.stat(filePath).catch(() => null);
  if (!stat?.isFile()) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  const ext = path.extname(filePath);
  response.writeHead(200, {
    "content-type": contentTypes[ext] ?? "application/octet-stream",
  });
  createReadStream(filePath).pipe(response);
}

function sendJson(response, payload) {
  response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function positiveInteger(value) {
  const number = Number.parseInt(value, 10);
  if (!Number.isInteger(number) || number < 1) {
    throw new Error("limit must be greater than 0.");
  }
  return number;
}
