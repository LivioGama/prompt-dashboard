"use client";

import { useDashboardHeading } from "@/hooks/use-dashboard-heading";
import { useForge } from "@/hooks/use-forge";
import { useShareLink } from "@/hooks/use-share-url";
import type { Generation } from "@/lib/client/store";
import type { GalleryEntry } from "@/lib/spec/gallery";
import type { Dashboard } from "@/lib/spec/schema";
import { ForgeBackdrop } from "./forge-backdrop";
import { ForgeStatus } from "./forge-status";
import { GhostCard } from "./ghost-card";
import { WidgetCard } from "./widget-card";

type Props = {
  dashboard: Dashboard;
  entry: GalleryEntry | undefined;
  isOverview: boolean;
  generation: Generation | null;
  canEdit: boolean;
  onEditWithAI: () => void;
  showSpec: boolean;
  onToggleSpec: () => void;
};

export const SPAN = { sm: "col-span-1", md: "col-span-2", lg: "col-span-2 lg:col-span-3", full: "col-span-2 lg:col-span-4" } as const;

const pill =
  "inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-semibold text-white/70 backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.08] hover:text-white";

export const DashboardView = ({ dashboard, entry, isOverview, generation, canEdit, onEditWithAI, showSpec, onToggleSpec }: Props) => {
  const heading = useDashboardHeading(isOverview, entry, generation);
  const forge = useForge(generation);
  const building = !!forge;
  const link = useShareLink(entry?.id ?? "overview");
  return (
    <section>
      <div className="fade-up mb-6 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div className="min-w-0 flex-[1_1_20rem]">
          <p className="flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cyan/75">
            {building && <span className="size-1.5 animate-pulse rounded-full bg-cyan shadow-[0_0_10px_var(--cyan)]" />}
            {heading.eyebrow}
          </p>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[34px]">
            {building && !dashboard.title ? (
              <span className="bg-[linear-gradient(90deg,#f0f0f5,var(--cyan),var(--magenta),#f0f0f5)] bg-[length:300%_100%] bg-clip-text text-transparent [animation:progress-sweep_3s_linear_infinite]">
                Forging your dashboard
              </span>
            ) : (
              dashboard.title
            )}
            {building && <span className="caret ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.1em] rounded-full bg-cyan" />}
          </h1>
          {(dashboard.description || heading.prompt) && (
            <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-white/55">
              {dashboard.description || `“${heading.prompt}”`}
            </p>
          )}
        </div>
        {!building && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onToggleSpec} className={pill}>
              <span className="font-mono text-[11px] text-cyan/80">{"{}"}</span>
              {showSpec ? "Hide spec" : "View spec"}
            </button>
            <button type="button" onClick={link.share} className={pill}>
              <svg viewBox="0 0 16 16" className="size-3.5 text-cyan/80" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                {link.copied ? <path d="M3 8.5l3 3 7-7" /> : <path d="M6.5 9.5a3 3 0 004.2 0l2.1-2.1a3 3 0 00-4.2-4.2l-.7.7M9.5 6.5a3 3 0 00-4.2 0L3.2 8.6a3 3 0 004.2 4.2l.7-.7" />}
              </svg>
              {link.copied ? "Link copied" : "Share"}
            </button>
            {canEdit && (
              <button type="button" onClick={onEditWithAI} className={`${pill} border-cyan/30 text-cyan-50 hover:bg-cyan/10`}>
                <span className="text-cyan">✦</span> Edit with AI
              </button>
            )}
          </div>
        )}
      </div>

      {forge && <ForgeStatus forge={forge} />}

      <div className="relative">
        {forge && <ForgeBackdrop lines={forge.lines} />}
        <div className="relative z-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {dashboard.widgets.map((w, i) => (
            <div key={w.id} className={SPAN[w.size]}>
              <WidgetCard widget={w} fresh={building} index={i} />
            </div>
          ))}
          {forge && !forge.failed && forge.ghosts.map((size, i) => <GhostCard key={`ghost-${forge.count + i}`} size={size} index={i} />)}
        </div>
      </div>
    </section>
  );
};
