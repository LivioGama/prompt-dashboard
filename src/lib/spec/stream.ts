import type { GalleryEntry } from "./gallery";
import type { Dashboard, Widget } from "./schema";

// NDJSON events sent by POST /api/generate, one per line.
export type StreamEvent =
  | { type: "start"; id: string }
  | { type: "delta"; text: string }
  | { type: "meta"; title: string; description: string }
  | { type: "widget"; widget: Widget }
  | { type: "status"; message: string }
  | { type: "rejected"; message: string }
  | { type: "done"; dashboard: Dashboard; model: string }
  | { type: "saved"; entry: GalleryEntry; ownerKey?: string; cached?: boolean }
  | { type: "error"; message: string };
