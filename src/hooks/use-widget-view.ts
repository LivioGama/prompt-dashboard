import { useMemo } from "react";
import { LOWER_IS_BETTER } from "@/lib/data/catalog";
import type { Widget } from "@/lib/spec/schema";
import { buildFigure } from "@/lib/viz/figure";
import { formatDate, formatValue } from "@/lib/viz/format";
import { CHART_THEME } from "@/lib/viz/theme";
import { useCountUp } from "./use-count-up";
import { useWidgetData } from "./use-widget-data";

export const useWidgetView = (widget: Widget) => {
  const { data, isLoading } = useWidgetData(widget);
  const result = data && !("error" in data) ? data : undefined;
  const error = data && "error" in data ? data.error : undefined;

  const figure = useMemo(() => (result && widget.viz.kind === "chart" ? buildFigure(widget, result, CHART_THEME) : null), [widget, result]);

  const kpiBase = useMemo(() => {
    if (!result || widget.viz.kind !== "kpi") return null;
    const measure = widget.viz.measure;
    const format = result.columns.find((c) => c.name === measure)?.format;
    const current = Number(result.rows[0]?.[measure] ?? 0);
    const previous = result.previous ? Number(result.previous[measure] ?? 0) : undefined;
    const change = previous ? (current - previous) / Math.abs(previous) : undefined;
    const better = change === undefined || change === 0 ? undefined : LOWER_IS_BETTER.has(measure) ? change < 0 : change > 0;
    return {
      current,
      format,
      change: change === undefined ? undefined : `${change > 0 ? "+" : ""}${(change * 100).toFixed(1)}%`,
      direction: change === undefined ? undefined : change >= 0 ? ("up" as const) : ("down" as const),
      better,
      previous: previous === undefined ? undefined : formatValue(previous, format),
    };
  }, [widget, result]);

  const animated = useCountUp(kpiBase?.current);
  const kpi = kpiBase && { ...kpiBase, value: formatValue(animated, kpiBase.format) };

  const table = useMemo(() => {
    if (!result || widget.viz.kind !== "table") return null;
    const grain = widget.query.grain;
    return {
      columns: result.columns,
      rows: result.rows.map((row) =>
        result.columns.map((c) => (c.role === "measure" ? formatValue(Number(row[c.name]), c.format, false) : c.time ? formatDate(String(row[c.name]), grain) : String(row[c.name]))),
      ),
    };
  }, [widget, result]);

  return { figure, kpi, table, error, isLoading, isEmpty: !!result && result.rows.length === 0, live: !!result?.live };
};
