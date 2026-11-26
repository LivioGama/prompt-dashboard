"use client";

import { useWidgetView } from "@/hooks/use-widget-view";
import type { Widget } from "@/lib/spec/schema";
import { DataTable } from "./data-table";
import { KpiTile } from "./kpi-tile";
import { PlotlyChart } from "./plotly-chart";

type Props = { widget: Widget; fresh: boolean; index: number };

export const WidgetCard = ({ widget, fresh, index }: Props) => {
  const v = useWidgetView(widget);
  const isKpi = widget.viz.kind === "kpi";
  return (
    <article
      className={`glass hairline group relative flex flex-col overflow-hidden rounded-[22px] p-5 transition-[border-color,transform] duration-300 hover:border-white/[0.14] ${isKpi ? "h-[150px]" : "h-[340px]"} ${fresh ? "materialize" : "fade-up"}`}
      style={fresh ? undefined : { animationDelay: `${Math.min(index, 10) * 55}ms` }}
    >
      {fresh && (
        <span
          aria-hidden
          className="flash-edge pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-[linear-gradient(90deg,transparent,#fff,var(--cyan),transparent)] shadow-[0_0_24px_4px_rgba(38,231,255,0.6)]"
          style={{ "--h": isKpi ? "150px" : "340px" } as React.CSSProperties}
        />
      )}
      <header className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[13.5px] font-bold tracking-tight text-white/90">{widget.title}</h2>
          {widget.subtitle && <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">{widget.subtitle}</p>}
        </div>
        {v.live && (
          <span title="Live data" className="flex shrink-0 items-center gap-1.5 rounded-full border border-good/25 bg-good/10 px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.12em] text-good max-sm:p-1">
            <span className="size-1.5 animate-pulse rounded-full bg-good" />
            <span className="max-sm:hidden">LIVE</span>
          </span>
        )}
      </header>
      <div className="relative min-h-0 flex-1">
        {v.isLoading && <div className="shimmer absolute inset-0 rounded-xl bg-white/[0.025]" />}
        {v.error && <p className="text-sm text-critical">{v.error}</p>}
        {v.isEmpty && <p className="text-sm text-white/45">No data for this selection.</p>}
        {v.kpi && <KpiTile {...v.kpi} />}
        {v.figure && <PlotlyChart figure={v.figure} />}
        {v.table && <DataTable columns={v.table.columns} rows={v.table.rows} />}
      </div>
    </article>
  );
};
