import { observable } from "@legendapp/state";
import { ObservablePersistLocalStorage } from "@legendapp/state/persist-plugins/local-storage";
import { syncObservable } from "@legendapp/state/sync";
import type { Widget } from "@/lib/spec/schema";

export const OVERVIEW_TAB = "overview";

export type GenerationPhase = "guard" | "writing" | "finishing" | "rejected" | "error";

export type Generation = {
  id: string | null;
  mode: "new" | "edit";
  prompt: string;
  phase: GenerationPhase;
  status: string;
  title: string;
  description: string;
  widgets: Widget[];
  raw: string;
  message: string | null;
  startedAt: number;
};

type Persisted = { activeTab: string; ownerKeys: Record<string, string> };

// Per-browser: which tab is open and the secret keys proving which gallery
// dashboards this browser created (needed to edit them).
export const prefs$ = observable<Persisted>({ activeTab: OVERVIEW_TAB, ownerKeys: {} });
syncObservable(prefs$, { persist: { name: "prompt-dashboard:v2", plugin: ObservablePersistLocalStorage } });

// A shared link (?d=<id>) wins over the last tab this browser had open.
if (typeof window !== "undefined") {
  const shared = new URL(window.location.href).searchParams.get("d");
  if (shared && /^d_[a-z0-9]+$/.test(shared)) prefs$.activeTab.set(shared);
}

export const ui$ = observable({
  generation: null as Generation | null,
  dockOpen: false,
  dockMode: "new" as "new" | "edit",
  showSpec: false,
});
