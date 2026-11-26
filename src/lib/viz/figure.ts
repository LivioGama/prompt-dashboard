import type { Data, Layout } from "plotly.js";
import { getTable } from "@/lib/data/catalog";
import type { QueryResult } from "@/lib/data/types";
import { fieldRefs, isFieldRef } from "@/lib/spec/plotly-safe";
import type { Trace, Widget } from "@/lib/spec/schema";
import { plotlyFormat } from "./format";
import type { ChartTheme } from "./theme";

// Binds a spec's field references to query rows and dresses the result in the
// design system. Output is plain Plotly JSON: { data, layout }.

type Obj = Record<string, unknown>;
type Row = QueryResult["rows"][number];

const rgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const col = (r: QueryResult, name?: string) => r.columns.find((c) => c.name === name);

// Color follows the entity, never its rank: slot = position in the catalog's value list.
const colorFor = (widget: Widget, dim: string | undefined, value: string, fallbackIndex: number, theme: ChartTheme) => {
  const values = dim ? getTable(widget.query.table)?.dimensions.find((d) => d.name === dim)?.values : undefined;
  const i = values?.indexOf(value) ?? -1;
  return theme.series[(i >= 0 ? i : fallbackIndex) % theme.series.length];
};

const hoverFor = (r: QueryResult, measure: string | undefined, axisVar: string, seriesName?: string) => {
  const c = col(r, measure);
  const value = plotlyFormat(c?.format).hover.replace("V", axisVar);
  return `${seriesName ? `${seriesName}: ` : `${c?.label ?? ""}: `}${value}<extra></extra>`;
};

const splitRows = (rows: Row[], dim?: string) => {
  if (!dim) return [{ name: undefined as string | undefined, rows }];
  const groups = new Map<string, Row[]>();
  rows.forEach((row) => {
    const k = String(row[dim]);
    groups.set(k, [...(groups.get(k) ?? []), row]);
  });
  return [...groups.entries()].map(([name, rs]) => ({ name, rows: rs }));
};

const pluck = (rows: Row[], f?: string) => (f ? rows.map((r) => r[f]) : undefined);

const cartesian = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme, ti: number): Obj[] =>
  splitRows(r.rows, t.splitBy).map((g, gi) => {
    const color = t.splitBy ? colorFor(w, t.splitBy, g.name ?? "", gi, theme) : theme.series[ti % theme.series.length];
    const horizontal = t.orientation === "h";
    const measure = horizontal ? t.x : t.y;
    const base: Obj = {
      type: t.type,
      name: g.name ?? t.name ?? col(r, measure)?.label,
      x: pluck(g.rows, t.x),
      y: pluck(g.rows, t.y),
      orientation: t.orientation,
      hovertemplate: hoverFor(r, measure, horizontal ? "x" : "y", g.name ?? t.name),
    };
    if (t.type === "scatter") {
      const mode = t.mode ?? "lines";
      return {
        ...base,
        mode,
        line: { color, width: 2, shape: t.lineShape ?? "linear" },
        marker: { color, size: 8, line: { color: theme.surface, width: 2 } },
        ...(t.stackgroup ? { stackgroup: "s", fillcolor: rgba(color, 0.55), line: { color, width: 1.5 } } : {}),
        ...(t.fill && t.fill !== "none" ? { fill: t.fill, fillcolor: rgba(color, 0.18) } : {}),
      };
    }
    if (t.type === "bar") return { ...base, marker: { color, cornerradius: 4, line: { color: theme.surface, width: w.viz.kind === "chart" && w.viz.layout?.barmode === "stack" ? 2 : 0 } } };
    if (t.type === "histogram") return { ...base, y: undefined, marker: { color, line: { color: theme.surface, width: 2 } } };
    if (t.type === "box") return { ...base, x: pluck(g.rows, t.x), marker: { color }, line: { color, width: 1.5 } };
    if (t.type === "funnel") return { ...base, marker: { color: theme.sequential.slice(2).reverse() }, textinfo: "value+percent initial" };
    if (t.type === "waterfall")
      return {
        ...base,
        connector: { line: { color: theme.axis, width: 1 } },
        increasing: { marker: { color: theme.series[0] } },
        decreasing: { marker: { color: theme.series[7] } },
        totals: { marker: { color: theme.textMuted } },
      };
    return base;
  });

const pie = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme): Obj[] => [
  {
    type: "pie",
    labels: pluck(r.rows, t.labels),
    values: pluck(r.rows, t.values),
    hole: t.hole ?? 0.55,
    sort: false,
    direction: "clockwise",
    textinfo: "percent",
    textposition: "inside",
    insidetextorientation: "horizontal",
    textfont: { color: "#ffffff" },
    marker: { colors: r.rows.map((row, i) => colorFor(w, t.labels, String(row[t.labels!]), i, theme)), line: { color: theme.surface, width: 2 } },
    hovertemplate: `%{label}: ${plotlyFormat(col(r, t.values)?.format).hover.replace("V", "value")} (%{percent})<extra></extra>`,
  },
];

const hierarchy = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme): Obj[] => {
  const path = t.path ?? [];
  const nodes = new Map<string, { id: string; label: string; parent: string; value: number; top: string }>();
  r.rows.forEach((row) => {
    path.forEach((dim, depth) => {
      const id = path.slice(0, depth + 1).map((p) => row[p]).join(" / ");
      const parent = depth === 0 ? "" : path.slice(0, depth).map((p) => row[p]).join(" / ");
      const node = nodes.get(id) ?? { id, label: String(row[dim]), parent, value: 0, top: String(row[path[0]]) };
      node.value += Number(row[t.values!] ?? 0);
      nodes.set(id, node);
    });
  });
  const list = [...nodes.values()];
  return [
    {
      type: t.type,
      ids: list.map((n) => n.id),
      labels: list.map((n) => n.label),
      parents: list.map((n) => n.parent),
      values: list.map((n) => n.value),
      branchvalues: "total",
      marker: { colors: list.map((n, i) => colorFor(w, path[0], n.top, i, theme)), line: { color: theme.surface, width: 2 } },
      textfont: { color: "#ffffff" },
      hovertemplate: `%{label}: ${plotlyFormat(col(r, t.values)?.format).hover.replace("V", "value")}<extra></extra>`,
    },
  ];
};

const heatmap = (t: Trace, r: QueryResult, theme: ChartTheme): Obj[] => {
  const xs = [...new Set(r.rows.map((row) => String(row[t.x!])))].sort();
  const ys = [...new Set(r.rows.map((row) => String(row[t.y!])))];
  const z = ys.map((y) => xs.map((x) => r.rows.find((row) => String(row[t.x!]) === x && String(row[t.y!]) === y)?.[t.z!] ?? null));
  return [
    {
      type: "heatmap",
      x: xs,
      y: ys,
      z,
      xgap: 2,
      ygap: 2,
      colorscale: theme.sequential.map((c, i) => [i / (theme.sequential.length - 1), c]),
      colorbar: { thickness: 8, outlinewidth: 0, tickfont: { color: theme.textMuted, size: 11 } },
      hovertemplate: `%{y} · %{x}: ${plotlyFormat(col(r, t.z)?.format).hover.replace("V", "z")}<extra></extra>`,
    },
  ];
};

const polar = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme, ti: number): Obj[] =>
  splitRows(r.rows, t.splitBy).map((g, gi) => {
    const color = t.splitBy ? colorFor(w, t.splitBy, g.name ?? "", gi, theme) : theme.series[ti];
    return { type: "scatterpolar", name: g.name ?? t.name, r: pluck(g.rows, t.r), theta: pluck(g.rows, t.theta), fill: "toself", fillcolor: rgba(color, 0.2), line: { color, width: 2 } };
  });

// ── Any other Plotly trace: bind {"field"} refs, then dress it in the design system ──

const LEGACY_DATA = ["x", "y", "z", "labels", "values", "r", "theta"] as const;
const LEGACY_OPTS = new Set(["splitBy", "stackgroup", "hole", "lineShape", "path"]);
const BUILT = new Set(["scatter", "bar", "histogram", "box", "funnel", "waterfall", "pie", "treemap", "sunburst", "heatmap", "scatterpolar"]);
const DATA_KEYS = ["x", "y", "z", "labels", "values", "r", "theta", "locations", "lat", "lon", "text", "ids", "parents", "a", "b", "c", "open", "high", "low", "close", "u", "v", "w"];
const Z_COLORED = new Set(["heatmap", "histogram2d", "histogram2dcontour", "contour", "choropleth", "densitymap", "surface", "volume", "isosurface", "contourcarpet"]);

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

const deepMerge = (a: Obj, b: Obj): Obj => {
  const out: Obj = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k] as Obj, v) : v;
  return out;
};

const resolve = (v: unknown, rows: Row[]): unknown =>
  isFieldRef(v)
    ? rows.map((r) => r[v.field])
    : Array.isArray(v)
      ? v.map((x) => resolve(x, rows))
      : isObj(v)
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, rows)]))
        : v;

const sequentialScale = (theme: ChartTheme) => theme.sequential.map((c, i) => [i / (theme.sequential.length - 1), c]);
const colorbar = (theme: ChartTheme) => ({ thickness: 8, outlinewidth: 0, tickfont: { color: theme.textMuted, size: 11 } });

// Bubble sizes: area-proportional, largest ≈ 44px.
const bubble = (marker: Obj) => {
  const size = marker.size;
  if (!Array.isArray(size)) return marker;
  const max = Math.max(...size.map(Number).filter(Number.isFinite), 1);
  return { sizemode: "area", sizeref: (2 * max) / 44 ** 2, sizemin: 3, ...marker };
};

const styleGeneric = (trace: Obj, color: string, theme: ChartTheme): Obj => {
  const type = String(trace.type);
  const marker = isObj(trace.marker) ? trace.marker : {};
  const dataColor = Array.isArray(marker.color) && marker.color.some((c) => typeof c === "number");
  const styledMarker = dataColor
    ? { ...marker, colorscale: sequentialScale(theme), showscale: marker.showscale ?? true, colorbar: colorbar(theme) }
    : { ...marker, color: Array.isArray(marker.color) ? marker.color : color };
  const out: Obj = { ...trace };

  if (Z_COLORED.has(type)) Object.assign(out, { colorscale: sequentialScale(theme), colorbar: colorbar(theme) });
  if (type === "choropleth")
    return { locationmode: "country names", ...out, marker: { line: { color: theme.surface, width: 0.6 } }, zmin: out.zmin ?? 0 };
  if (type === "densitymap")
    return { radius: 18, ...out, colorscale: [[0, "rgba(13,54,107,0)"], ...sequentialScale(theme).slice(1)], showscale: false };
  if (type === "scattergeo")
    return { ...(out.locations ? { locationmode: "country names" } : {}), ...out, marker: bubble({ opacity: 0.8, line: { color: theme.surface, width: 1 }, ...styledMarker }) };
  if (type === "scattermap") {
    const cluster = isObj(out.cluster) ? out.cluster : null;
    return {
      ...out,
      marker: bubble({ size: 8, opacity: 0.85, ...styledMarker }),
      ...(cluster ? { cluster: { size: [16, 22, 30], step: [10, 50], ...cluster, maxzoom: 14, color: "rgba(38,231,255,0.78)", opacity: 0.9 } } : {}),
    };
  }
  if (type === "sankey") {
    const link = isObj(out.link) ? out.link : {};
    const src = Array.isArray(link.source) ? link.source.map(String) : [];
    const dst = Array.isArray(link.target) ? link.target.map(String) : [];
    const named = src.some((s) => Number.isNaN(Number(s)));
    const labels = named ? [...new Set([...src, ...dst])] : ((out.node as Obj | undefined)?.label as string[] | undefined) ?? [];
    const colors = labels.map((_, i) => theme.series[i % theme.series.length]);
    return {
      ...out,
      node: { pad: 14, thickness: 14, ...(isObj(out.node) ? out.node : {}), label: labels, color: colors, line: { color: theme.surface, width: 1 } },
      link: {
        ...link,
        ...(named ? { source: src.map((s) => labels.indexOf(s)), target: dst.map((d) => labels.indexOf(d)) } : {}),
        color: (named ? src.map((s) => labels.indexOf(s)) : (link.source as number[] | undefined) ?? []).map((i) => rgba(colors[Number(i)] ?? theme.series[0], 0.35)),
      },
    };
  }
  if (type === "parcoords") {
    const line = isObj(out.line) ? out.line : {};
    return { ...out, line: Array.isArray(line.color) ? { ...line, colorscale: sequentialScale(theme), showscale: true, colorbar: colorbar(theme) } : { ...line, color } };
  }
  if (type === "indicator") {
    const value = Array.isArray(out.value) ? out.value.reduce((s: number, v) => s + Number(v ?? 0), 0) : out.value;
    return { mode: "number", ...out, value, number: { font: { color: theme.text } } };
  }
  if (type === "table")
    return {
      ...out,
      header: { ...(isObj(out.header) ? out.header : {}), fill: { color: "rgba(255,255,255,0.04)" }, line: { color: theme.grid }, font: { color: theme.textMuted, size: 11 } },
      cells: { ...(isObj(out.cells) ? out.cells : {}), fill: { color: "rgba(0,0,0,0)" }, line: { color: theme.grid }, font: { color: theme.text, size: 12 } },
    };
  if (type === "pie" || type === "funnelarea") {
    const labels = Array.isArray(out.labels) ? out.labels : [];
    return { hole: type === "pie" ? 0.55 : undefined, textinfo: "percent", textposition: "inside", ...out, marker: { colors: labels.map((_, i) => theme.series[i % theme.series.length]), line: { color: theme.surface, width: 2 } } };
  }
  if (type === "violin" || type === "box") return { ...out, line: { color, width: 1.5 }, fillcolor: rgba(color, 0.25), marker: { color } };
  if (type === "candlestick" || type === "ohlc") return { ...out, increasing: { line: { color: theme.series[2] } }, decreasing: { line: { color: theme.series[7] } } };
  if (type === "bar" || type === "barpolar") return { ...out, marker: { cornerradius: type === "bar" ? 4 : undefined, ...styledMarker } };
  if (type.startsWith("scatter")) {
    const line = isObj(out.line) ? out.line : {};
    return { mode: "lines", ...out, line: { width: 2, ...line, color }, marker: bubble({ size: 7, ...styledMarker }) };
  }
  return { ...out, ...(isObj(trace.marker) ? { marker: styledMarker } : {}) };
};

const generic = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme, ti: number): Obj[] =>
  splitRows(r.rows, t.splitBy).map((g, gi) => {
    const color = t.splitBy ? colorFor(w, t.splitBy, g.name ?? "", gi, theme) : theme.series[ti % theme.series.length];
    const raw: Obj = Object.fromEntries(Object.entries(t).filter(([k]) => !LEGACY_OPTS.has(k)));
    // Bare field names on data attributes are accepted too.
    DATA_KEYS.forEach((k) => {
      if (typeof raw[k] === "string" && col(r, raw[k] as string)) raw[k] = { field: raw[k] };
    });
    const trace = resolve(raw, g.rows) as Obj;
    if (g.name ?? t.name) trace.name = g.name ?? t.name;
    return styleGeneric(trace, color, theme);
  });

// Built-in builders keep their polish; refs on their main data keys are folded back to names.
const routeTrace = (w: Widget, t: Trace, r: QueryResult, theme: ChartTheme, ti: number): Obj[] => {
  const norm: Trace = { ...t };
  LEGACY_DATA.forEach((k) => {
    const v = norm[k];
    if (isFieldRef(v)) (norm as Obj)[k] = v.field;
  });
  if (!BUILT.has(t.type) || fieldRefs(norm).length) return generic(w, norm, r, theme, ti);
  const extras = Object.fromEntries(Object.entries(norm).filter(([k]) => !LEGACY_OPTS.has(k) && !(LEGACY_DATA as readonly string[]).includes(k) && !["type", "name", "mode", "orientation", "fill"].includes(k)));
  const built =
    t.type === "pie" ? pie(w, norm, r, theme)
    : t.type === "treemap" || t.type === "sunburst" ? hierarchy(w, norm, r, theme)
    : t.type === "heatmap" ? heatmap(norm, r, theme)
    : t.type === "scatterpolar" ? polar(w, norm, r, theme, ti)
    : cartesian(w, norm, r, theme, ti);
  return Object.keys(extras).length ? built.map((b) => deepMerge(b, extras)) : built;
};

// Fit a tile map to its points.
const mapView = (traces: Obj[]) => {
  const lats = traces.flatMap((t) => (Array.isArray(t.lat) ? t.lat.map(Number) : [])).filter(Number.isFinite);
  const lons = traces.flatMap((t) => (Array.isArray(t.lon) ? t.lon.map(Number) : [])).filter(Number.isFinite);
  if (!lats.length) return { center: { lat: 46, lon: 6 }, zoom: 2 };
  const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const span = Math.max((lo1 - lo0) * 1.5, (la1 - la0) * 3, 0.4);
  return { center: { lat: (la0 + la1) / 2, lon: (lo0 + lo1) / 2 }, zoom: Math.min(11, Math.max(0.6, Math.log2(360 / span))) };
};

const timeTicks = (grain?: string) =>
  grain === "month" ? { tickformat: "%b %Y", dtick: "M1" } : grain === "quarter" ? { tickformat: "Q%q %Y", dtick: "M3" } : grain === "year" ? { tickformat: "%Y", dtick: "M12" } : {};

export const buildFigure = (w: Widget, r: QueryResult, theme: ChartTheme): { data: Data[]; layout: Partial<Layout> } => {
  if (w.viz.kind !== "chart") return { data: [], layout: {} };
  const traces = w.viz.traces.flatMap((t, ti) => routeTrace(w, t, r, theme, ti));
  const types = new Set(traces.map((t) => String(t.type)));

  const first = w.viz.traces[0];
  const horizontal = first.orientation === "h";
  const nameOf = (v: unknown) => (typeof v === "string" ? v : isFieldRef(v) ? v.field : undefined);
  const xCol = col(r, nameOf(first.x));
  const yCol = col(r, nameOf(first.y));
  const measureCol = horizontal ? xCol : yCol;
  const fmt = plotlyFormat(measureCol?.format);
  const isLine = first.type === "scatter" && (first.mode ?? "lines") !== "markers";
  const axis = { gridcolor: theme.grid, linecolor: theme.axis, zeroline: false, tickfont: { color: theme.textMuted, size: 11 }, automargin: true };
  const valueAxis = { ...axis, tickformat: fmt.tickformat, tickprefix: fmt.tickprefix, rangemode: "tozero" as const };
  const categoryAxis = { ...axis, showgrid: false };

  const layout: Partial<Layout> = {
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: theme.font, color: theme.text, size: 12 },
    margin: { l: 8, r: 8, t: 8, b: 8 },
    showlegend: w.viz.layout?.showLegend ?? traces.length > 1,
    legend: { orientation: "h", x: 0, y: 1.02, yanchor: "bottom", font: { color: theme.textMuted, size: 11 } },
    hovermode: isLine ? "x unified" : "closest",
    hoverlabel: { bgcolor: theme.surface, bordercolor: theme.axis, font: { color: theme.text, family: theme.font, size: 12 } },
    barmode: w.viz.layout?.barmode ?? "group",
    bargap: 0.35,
    // Missing from @types/plotly.js but supported by plotly.js: hides slice labels that don't fit.
    ...({ uniformtext: { mode: "hide", minsize: 10 } } as Partial<Layout>),
    xaxis: {
      ...(horizontal ? valueAxis : categoryAxis),
      ...(xCol?.time ? { type: "date" as const, ...timeTicks(w.query.grain) } : {}),
      title: w.viz.layout?.xTitle ? { text: w.viz.layout.xTitle, font: { color: theme.textMuted, size: 11 } } : undefined,
    },
    yaxis: {
      ...(horizontal ? { ...categoryAxis, autorange: "reversed" as const } : valueAxis),
      title: w.viz.layout?.yTitle ? { text: w.viz.layout.yTitle, font: { color: theme.textMuted, size: 11 } } : undefined,
    },
    polar: { bgcolor: "rgba(0,0,0,0)", radialaxis: { gridcolor: theme.grid, tickfont: { color: theme.textMuted } }, angularaxis: { gridcolor: theme.grid, tickfont: { color: theme.textMuted } } },
  };
  if (first.type === "heatmap") layout.yaxis = { ...categoryAxis };

  const ink = { gridcolor: theme.grid, linecolor: theme.axis, color: theme.textMuted, backgroundcolor: "rgba(0,0,0,0)", showbackground: false };
  const defaults: Obj = {
    ...(types.has("choropleth") || types.has("scattergeo")
      ? {
          geo: {
            bgcolor: "rgba(0,0,0,0)", showframe: false, showocean: false, showlakes: false, showland: true, landcolor: "rgba(255,255,255,0.05)",
            showcountries: true, countrycolor: "rgba(255,255,255,0.16)", coastlinecolor: "rgba(255,255,255,0.16)", projection: { type: "natural earth" }, fitbounds: "locations",
          },
        }
      : {}),
    ...(types.has("scattermap") || types.has("densitymap") ? { map: mapView(traces) } : {}),
    scene: { xaxis: ink, yaxis: ink, zaxis: ink, bgcolor: "rgba(0,0,0,0)" },
    ternary: { bgcolor: "rgba(0,0,0,0)", aaxis: ink, baxis: ink, caxis: ink },
  };
  // The model's layout (already sanitized) on top of the defaults; design-system keys always win.
  const { xTitle: _x, yTitle: _y, showLegend: _s, barmode: _b, ...modelLayout } = (w.viz.layout ?? {}) as Obj;
  const merged = deepMerge(deepMerge(layout as Obj, defaults), modelLayout);
  if (types.has("scattermap") || types.has("densitymap")) merged.map = { ...(merged.map as Obj), style: "carto-darkmatter" };
  Object.assign(merged, { paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", font: layout.font, colorway: [...theme.series] });
  return { data: traces as Data[], layout: merged as Partial<Layout> };
};
