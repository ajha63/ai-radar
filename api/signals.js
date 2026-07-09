import { querySignals } from "../src/server/supabaseRest.js";
import { queryLocalSignals } from "../src/server/localFixtures.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("allow", "GET");
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const url = new URL(request.url, "http://localhost");
    const params = {
      day: url.searchParams.get("day") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      order: url.searchParams.get("order") ?? undefined,
      direction: url.searchParams.get("direction") ?? undefined,
    };
    const output = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ? {
          ...await querySignals(params),
          dataSource: { kind: "api", path: "/api/signals", backing: "supabase" },
        }
      : await queryLocalSignals(params);
    response.status(200).json(output);
  } catch (error) {
    response.status(error.statusCode ?? 500).json({
      error: error.publicMessage ?? error.message,
      code: error.code ?? "server_error",
    });
  }
}
