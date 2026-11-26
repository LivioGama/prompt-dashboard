import "server-only";

// Best-effort per-instance limiter: enough to stop a casual visitor from burning
// gateway credits on a public playground. Not a substitute for a shared store.
const hits = new Map<string, number[]>();

export const rateLimit = (key: string, max: number, windowMs: number) => {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
};

export const clientKey = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
