import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import type { GalleryEntry } from "@/lib/spec/gallery";
import type { Dashboard } from "@/lib/spec/schema";
import { validateDashboard } from "@/lib/spec/validate";

// Shared gallery in a private Vercel Blob store: one JSON file per dashboard.
// Each entry keeps the hash of a secret owner key; only the creator can edit it.
// Deleting only hides a dashboard: it stays as a prompt cache, so the same prompt
// brings it back instantly without calling the model.

const PREFIX = "dashboards/";
const MAX_ENTRIES = 200;

type Stored = GalleryEntry & { ownerHash: string; promptKey?: string; hidden?: boolean };

const hash = (key: string) => createHash("sha256").update(key).digest("hex");

// Same request, same dashboard: case, spacing and trailing punctuation don't matter.
// Bump CACHE_VERSION when the generator gains capabilities, so old answers aren't replayed.
const CACHE_VERSION = "v2-full-plotly";
const promptKeyOf = (prompt: string) => hash(`${CACHE_VERSION}:${prompt.toLowerCase().replace(/\s+/g, " ").trim().replace(/[.!?…]+$/, "")}`);

const toPublic = ({ ownerHash: _o, promptKey: _p, hidden: _h, ...e }: Stored): GalleryEntry => e;

const write = (entry: Stored) =>
  put(`${PREFIX}${entry.id}.json`, JSON.stringify(entry), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });

const validId = (id: string) => /^d_[a-z0-9]+$/.test(id);

const readEntry = async (pathname: string): Promise<Stored | null> => {
  // Entries are overwritten in place (edit, hide, restore): skip the CDN copy or reads go stale.
  const res = await get(pathname, { access: "private", useCache: false });
  if (!res) return null;
  const raw = (await new Response(res.stream).json()) as Stored;
  const v = validateDashboard(raw.spec);
  return v.ok ? { ...raw, spec: v.dashboard } : null;
};

const listPaths = async () => {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt));
};

const readAll = async () => {
  const blobs = (await listPaths()).slice(0, MAX_ENTRIES);
  const entries = await Promise.all(blobs.map((b) => readEntry(b.pathname).catch(() => null)));
  return entries.filter((e): e is Stored => e !== null);
};

export const listGallery = async (): Promise<GalleryEntry[]> => (await readAll()).filter((e) => !e.hidden).map(toPublic);

export const getVisibleEntry = async (id: string): Promise<GalleryEntry | null> => {
  if (!validId(id)) return null;
  const e = await readEntry(`${PREFIX}${id}.json`).catch(() => null);
  return e && !e.hidden ? toPublic(e) : null;
};

// Newest stored dashboard (visible or hidden) built from the same prompt.
// Entries saved before promptKey existed are matched on their stored prompt.
export const findCached = async (prompt: string) => {
  const key = promptKeyOf(prompt);
  return (await readAll()).find((e) => (e.promptKey ?? promptKeyOf(e.prompt)) === key) ?? null;
};

// A hidden cached dashboard comes back as a fresh entry owned by whoever asked again.
export const restoreCached = async (cached: Stored) => {
  if (!cached.hidden) return { entry: toPublic(cached), ownerKey: undefined };
  const ownerKey = randomBytes(24).toString("base64url");
  const entry: Stored = { ...cached, hidden: false, createdAt: new Date().toISOString(), ownerHash: hash(ownerKey) };
  await write(entry);
  return { entry: toPublic(entry), ownerKey };
};

export const newEntryId = () => `d_${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;

export const saveToGallery = async (id: string, spec: Dashboard, prompt: string, model: string) => {
  const ownerKey = randomBytes(24).toString("base64url");
  const entry: Stored = {
    id, spec, prompt: prompt.slice(0, 600), model, createdAt: new Date().toISOString(), ownerHash: hash(ownerKey), promptKey: promptKeyOf(prompt),
  };
  await write(entry);
  // Keep the store bounded.
  const blobs = await listPaths();
  if (blobs.length > MAX_ENTRIES) await del(blobs.slice(MAX_ENTRIES).map((b) => b.pathname));
  return { entry: toPublic(entry), ownerKey };
};

export const updateInGallery = async (id: string, ownerKey: string, spec: Dashboard, prompt: string, model: string) => {
  const existing = await readEntry(`${PREFIX}${id}.json`).catch(() => null);
  if (!existing || existing.ownerHash !== hash(ownerKey)) return null;
  const entry: Stored = { ...existing, spec, prompt: prompt.slice(0, 600), model, createdAt: new Date().toISOString() };
  await write(entry);
  return toPublic(entry);
};

// Anyone can hide a generated dashboard; it stays stored as a prompt cache.
export const hideInGallery = async (id: string) => {
  if (!validId(id)) return false;
  const existing = await readEntry(`${PREFIX}${id}.json`).catch(() => null);
  if (!existing) return false;
  if (!existing.hidden) await write({ ...existing, hidden: true });
  return true;
};
