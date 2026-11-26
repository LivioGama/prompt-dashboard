import { isAxiosError } from "axios";
import type { GalleryEntry } from "@/lib/spec/gallery";
import type { Widget } from "@/lib/spec/schema";
import type { StreamEvent } from "@/lib/spec/stream";
import { streamGenerate, type GenerateBody } from "./api";
import { queryClient } from "./query-client";
import { prefs$, ui$, type Generation } from "./store";

export const GALLERY_KEY = ["gallery"] as const;
const REVEAL_GAP_MS = 260;
const RAW_TAIL = 5000;

const set = (patch: Partial<Generation>) => {
  const g = ui$.generation.peek();
  if (g) ui$.generation.set({ ...g, ...patch });
};

// Widgets can arrive in bursts; release them one by one so each gets its entrance.
const createRevealQueue = () => {
  const queue: Widget[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let onIdle: (() => void) | null = null;
  const tick = () => {
    const next = queue.shift();
    if (!next) {
      timer = null;
      onIdle?.();
      onIdle = null;
      return;
    }
    const g = ui$.generation.peek();
    if (g) set({ widgets: [...g.widgets, next], status: `Rendering ${next.title}` });
    timer = setTimeout(tick, REVEAL_GAP_MS);
  };
  return {
    push: (w: Widget) => {
      queue.push(w);
      if (!timer) tick();
    },
    whenIdle: (fn: () => void) => (timer ? (onIdle = fn) : fn()),
  };
};

const upsertGallery = (entry: GalleryEntry) =>
  queryClient.setQueryData<GalleryEntry[]>(GALLERY_KEY, (list = []) => [entry, ...list.filter((e) => e.id !== entry.id)]);

const failMessage = (error: unknown) => {
  if (isAxiosError(error) && typeof error.response?.data === "string") {
    try {
      return (JSON.parse(error.response.data) as { error?: string }).error ?? error.message;
    } catch {
      return error.message;
    }
  }
  return error instanceof Error ? error.message : "Generation failed";
};

export const runGeneration = async (body: GenerateBody) => {
  if (ui$.generation.peek() && !["rejected", "error"].includes(ui$.generation.peek()!.phase)) return;
  const previousTab = prefs$.activeTab.peek();
  const reveal = createRevealQueue();
  const mode = body.edit ? "edit" : "new";
  ui$.generation.set({
    id: body.edit?.id ?? null,
    mode,
    prompt: body.prompt,
    phase: "guard",
    status: "Checking your request",
    title: "",
    description: "",
    widgets: [],
    raw: "",
    message: null,
    startedAt: Date.now(),
  });
  ui$.dockOpen.set(false);

  const end = (phase: "rejected" | "error", message: string) => {
    set({ phase, message, status: message });
    setTimeout(() => {
      const g = ui$.generation.peek();
      if (g?.phase === phase) {
        ui$.generation.set(null);
        if (mode === "new" && prefs$.activeTab.peek() === g.id) prefs$.activeTab.set(previousTab);
      }
    }, 4500);
  };

  const onEvent = (e: StreamEvent) => {
    const g = ui$.generation.peek();
    if (!g) return;
    switch (e.type) {
      case "start":
        set({ id: e.id });
        prefs$.activeTab.set(e.id);
        break;
      case "delta":
        set({ raw: (g.raw + e.text).slice(-RAW_TAIL), phase: g.phase === "guard" ? "writing" : g.phase, status: g.phase === "guard" ? "Writing the spec" : g.status });
        break;
      case "meta":
        set({ title: e.title, description: e.description, phase: "writing", status: "Designing widgets" });
        break;
      case "widget":
        reveal.push(e.widget);
        break;
      case "status":
        set({ status: e.message });
        break;
      case "done":
        set({ phase: "finishing", status: "Saving to the gallery" });
        break;
      case "saved":
        if (e.ownerKey) prefs$.ownerKeys.set({ ...prefs$.ownerKeys.peek(), [e.entry.id]: e.ownerKey });
        reveal.whenIdle(() => {
          upsertGallery(e.entry);
          setTimeout(() => ui$.generation.set(null), 700);
        });
        break;
      case "rejected":
        end("rejected", e.message);
        break;
      case "error":
        end("error", e.message);
        break;
    }
  };

  try {
    await streamGenerate(body, onEvent);
  } catch (error) {
    end("error", failMessage(error));
  }
};
