import { hideInGallery } from "@/lib/server/gallery";
import { clientKey, rateLimit } from "@/lib/server/rate-limit";

// Delete = hide from the gallery. The spec stays stored as the cache for its prompt.
export const DELETE = async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  if (!rateLimit(`del:${clientKey(req)}`, 30, 10 * 60 * 1000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const { id } = await params;
  return (await hideInGallery(id)) ? Response.json({ ok: true }) : Response.json({ error: "Dashboard not found." }, { status: 404 });
};
