import { runWidgetQuery } from "@/lib/data/query";
import type { QueryResult } from "@/lib/data/types";
import { validateDashboard } from "@/lib/spec/validate";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";

// The browser only ever sends a spec; the server re-validates it and runs the
// queries through the semantic layer. No raw query or code reaches this route.
export const POST = async (req: Request) => {
  if (!rateLimit(`data:${clientKey(req)}`, 120, 60 * 1000)) return Response.json({ error: "Slow down." }, { status: 429 });

  const result = validateDashboard(await req.json().catch(() => null));
  if (!result.ok) return Response.json({ error: "Invalid dashboard", details: result.errors }, { status: 400 });

  const entries = await Promise.all(
    result.dashboard.widgets.map(async (w): Promise<[string, QueryResult | { error: string }]> => {
      try {
        return [w.id, await runWidgetQuery(w)];
      } catch (error) {
        console.error("query failed", w.id, error);
        return [w.id, { error: "Data source unavailable" }];
      }
    }),
  );
  return Response.json({ results: Object.fromEntries(entries), generatedAt: new Date().toISOString() });
};
