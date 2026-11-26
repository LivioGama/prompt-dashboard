import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import type { Generation } from "@/lib/client/store";
import type { GalleryEntry } from "@/lib/spec/gallery";

dayjs.extend(relativeTime);

export const useDashboardHeading = (isOverview: boolean, entry: GalleryEntry | undefined, generation: Generation | null) => ({
  eyebrow: generation
    ? generation.mode === "edit"
      ? "Rebuilding live"
      : "Building live"
    : isOverview
      ? "Standard dashboard"
      : entry
        ? `Community · ${dayjs(entry.createdAt).fromNow()}`
        : "Dashboard",
  prompt: generation?.prompt ?? entry?.prompt,
});
