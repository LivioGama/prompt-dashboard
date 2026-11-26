import { useValue } from "@legendapp/state/react";
import { useMemo } from "react";
import { deleteDashboard } from "@/lib/client/api";
import { GALLERY_KEY } from "@/lib/client/generation";
import { queryClient } from "@/lib/client/query-client";
import { OVERVIEW_TAB, prefs$, ui$ } from "@/lib/client/store";
import type { GalleryEntry } from "@/lib/spec/gallery";
import { STANDARD_DASHBOARD } from "@/lib/spec/standard";
import { validateDashboard } from "@/lib/spec/validate";
import { useGallery } from "./use-gallery";
import { useShareUrl } from "./use-share-url";

export type Tab = { id: string; label: string; mine: boolean; building: boolean };

export const usePlayground = () => {
  const { entries, isLoading } = useGallery();
  const activeTab = useValue(prefs$.activeTab);
  const ownerKeys = useValue(prefs$.ownerKeys);
  const generation = useValue(ui$.generation);
  const showSpec = useValue(ui$.showSpec);

  const building = !!generation && generation.id === activeTab;
  const pendingNew = generation?.mode === "new" && generation.id && !entries.some((e) => e.id === generation.id) ? generation : null;

  const tabs = useMemo<Tab[]>(
    () => [
      { id: OVERVIEW_TAB, label: "Overview", mine: false, building: false },
      ...(pendingNew ? [{ id: pendingNew.id!, label: pendingNew.title || "Building…", mine: true, building: true }] : []),
      ...entries.map((e) => ({ id: e.id, label: e.spec.title, mine: !!ownerKeys[e.id], building: generation?.id === e.id })),
    ],
    [entries, ownerKeys, pendingNew, generation?.id],
  );

  const entry: GalleryEntry | undefined = entries.find((e) => e.id === activeTab);

  // Gallery and stored specs are untrusted: re-validate before rendering.
  const dashboard = useMemo(() => {
    if (building && generation) return { title: generation.title, description: generation.description, widgets: generation.widgets };
    const raw = activeTab === OVERVIEW_TAB ? STANDARD_DASHBOARD : entry?.spec;
    if (!raw) return null;
    const v = validateDashboard(raw);
    return v.ok ? v.dashboard : null;
  }, [building, generation, activeTab, entry]);

  const select = (id: string) => prefs$.activeTab.set(id);

  const remove = async (id: string) => {
    if (id === OVERVIEW_TAB) return;
    await deleteDashboard(id).catch(() => undefined);
    queryClient.setQueryData<GalleryEntry[]>(GALLERY_KEY, (list = []) => list.filter((e) => e.id !== id));
    const { [id]: _, ...rest } = prefs$.ownerKeys.peek();
    prefs$.ownerKeys.set(rest);
    if (prefs$.activeTab.peek() === id) prefs$.activeTab.set(OVERVIEW_TAB);
  };

  const editWithAI = () => {
    ui$.dockMode.set("edit");
    ui$.dockOpen.set(true);
  };

  const toggleSpec = () => ui$.showSpec.set(!ui$.showSpec.peek());

  // Fall back to Overview when the stored tab no longer exists (deleted, expired from gallery).
  const resolvedTab = dashboard || building ? activeTab : OVERVIEW_TAB;
  useShareUrl(resolvedTab, !isLoading);

  return {
    tabs,
    activeTab: resolvedTab,
    dashboard: dashboard ?? STANDARD_DASHBOARD,
    building,
    generation: building ? generation : null,
    canEdit: !!ownerKeys[activeTab] && !generation,
    entry,
    select,
    remove,
    editWithAI,
    showSpec,
    toggleSpec,
  };
};
