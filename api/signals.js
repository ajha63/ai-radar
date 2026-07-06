import { querySignals } from "../src/server/supabaseRest.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("allow", "GET");
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const url = new URL(request.url, "http://localhost");
    const output = await querySignals({
      day: url.searchParams.get("day") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      order: url.searchParams.get("order") ?? undefined,
      direction: url.searchParams.get("direction") ?? undefined,
    });
    response.status(200).json(output);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
}
