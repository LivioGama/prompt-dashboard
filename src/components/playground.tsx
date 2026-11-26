"use client";

import { usePlayground } from "@/hooks/use-playground";
import { DashboardView } from "./dashboard-view";
import { Dock } from "./dock";
import { Header } from "./header";
import { SpecPanel } from "./spec-panel";

export const Playground = () => {
  const p = usePlayground();
  return (
    <div className="relative min-h-dvh">
      <div aria-hidden className="cockpit-bg pointer-events-none fixed inset-0 -z-20" />
      <div aria-hidden className="cockpit-grid pointer-events-none fixed inset-0 -z-10 opacity-80" />
      <Header tabs={p.tabs} activeTab={p.activeTab} busy={!!p.generation} onSelect={p.select} onRemove={p.remove} />
      <main className="mx-auto max-w-[1400px] px-4 pb-40 pt-7 sm:px-8">
        <DashboardView
          key={p.activeTab}
          dashboard={p.dashboard}
          entry={p.entry}
          isOverview={p.activeTab === "overview"}
          generation={p.generation}
          canEdit={p.canEdit}
          onEditWithAI={p.editWithAI}
          showSpec={p.showSpec}
          onToggleSpec={p.toggleSpec}
        />
        {p.showSpec && !p.generation && <SpecPanel dashboard={p.dashboard} />}
      </main>
      <Dock />
    </div>
  );
};
