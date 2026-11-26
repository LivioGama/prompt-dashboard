import type { Dashboard } from "./schema";

export type GalleryEntry = { id: string; spec: Dashboard; prompt: string; model: string; createdAt: string };
