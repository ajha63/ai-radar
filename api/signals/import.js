import { importDailyFixture } from "../../src/server/supabaseRest.js";

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("allow", "POST");
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  const expectedToken = process.env.AIRADAR_API_TOKEN;
  const actualToken = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!expectedToken || actualToken !== expectedToken) {
    response.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const body = await readJsonBody(request);
    const fixture = body.fixture ?? body;
    const output = await importDailyFixture(fixture);
    response.status(200).json(output);
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
}

async function readJsonBody(request) {
  if (request.body && typeof request.body === "object") {
    return request.body;
  }
  if (typeof request.body === "string") {
    return request.body ? JSON.parse(request.body) : {};
  }

  const chunks = [];
  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}
