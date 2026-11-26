import { listGallery } from "@/lib/server/gallery";

export const GET = async () => {
  try {
    return Response.json({ dashboards: await listGallery() }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("gallery list failed", error);
    return Response.json({ dashboards: [], error: "Gallery unavailable" }, { status: 503 });
  }
};
