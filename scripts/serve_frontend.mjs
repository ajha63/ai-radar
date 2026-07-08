import { createReadStream, promises as fs } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { queryLocalSignals } from "../src/server/localFixtures.js";
import { loadLocalEnv } from "../src/server/localEnv.js";
import { querySignals } from "../src/server/supabaseRest.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const port = Number.parseInt(process.env.PORT ?? "4173", 10);
loadLocalEnv({ envPath: path.join(rootDir, ".env") });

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
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      error: error.publicMessage ?? "Unexpected server error.",
      code: error.code ?? "server_error",
    }));
  }
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    process.stderr.write(`Port ${port} is already in use. Try PORT=${port + 1} npm run dev.\n`);
    process.exit(1);
  }
  throw error;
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

  const payload = await queryLocalSignals(params, { rootDir });
  sendJson(response, payload);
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
