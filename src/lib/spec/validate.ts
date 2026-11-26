import { getTable, type Table } from "@/lib/data/catalog";
import { fieldRefs, sanitizePlotly } from "./plotly-safe";
import { dashboardSchema, widgetSchema, type Dashboard, type Trace, type Widget } from "./schema";

// Second gate after the JSON schema: every field reference must exist in the
// semantic layer, every chart must be renderable, and every string is stripped of
// markup. Runs on generation AND every time a stored spec is loaded or queried.

export type Validation = { ok: true; dashboard: Dashboard } | { ok: false; errors: string[] };

const MAX_WIDGETS = 12;
const MAX_TRACES = 4;

const clean = (s: string | undefined, max: number) =>
  s === undefined ? undefined : s.replace(/[<>{}`\\]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));

// Required inputs for the types with a dedicated builder; other Plotly types are free-form.
const TRACE_NEEDS: Partial<Record<Trace["type"], (keyof Trace)[]>> = {
  scatter: ["x", "y"],
  bar: ["x", "y"],
  waterfall: ["x", "y"],
  funnel: ["x", "y"],
  histogram: ["x"],
  box: ["y"],
  heatmap: ["x", "y", "z"],
  pie: ["labels", "values"],
  treemap: ["path", "values"],
  sunburst: ["path", "values"],
  scatterpolar: ["r", "theta"],
};

const checkWidget = (w: Widget, index: number, errors: string[]): Widget | null => {
  const at = `widgets[${index}] "${clean(w.title, 40)}"`;
  const table: Table | undefined = getTable(w.query.table);
  if (!table) {
    errors.push(`${at}: unknown table "${w.query.table}"`);
    return null;
  }
  const dims = new Set(table.dimensions.map((d) => d.name));
  const measures = new Set(table.measures.map((m) => m.name));
  const q = w.query;

  if (q.measures.length < 1 || q.measures.length > 4) errors.push(`${at}: query needs 1 to 4 measures`);
  if (q.dimensions.length > 2) errors.push(`${at}: at most 2 dimensions`);
  q.measures.filter((m) => !measures.has(m)).forEach((m) => errors.push(`${at}: "${m}" is not a measure of ${table.name}`));
  q.dimensions.filter((d) => !dims.has(d)).forEach((d) => errors.push(`${at}: "${d}" is not a dimension of ${table.name}`));
  for (const f of q.filters ?? []) {
    const dim = table.dimensions.find((d) => d.name === f.field);
    if (!dim || dim.kind !== "category") errors.push(`${at}: filter field "${f.field}" must be a category dimension`);
    else f.values.filter((v) => !dim.values?.includes(v)).forEach((v) => errors.push(`${at}: "${v}" is not a value of ${dim.name}`));
  }
  const selected = new Set([...q.dimensions, ...q.measures]);
  if (q.sort && !selected.has(q.sort.by)) errors.push(`${at}: sort.by "${q.sort.by}" must be one of the query's dimensions or measures`);

  const viz = w.viz;
  if (viz.kind === "kpi" && !q.measures.includes(viz.measure)) errors.push(`${at}: kpi measure "${viz.measure}" must be in query.measures`);
  if (viz.kind === "chart") {
    if (viz.traces.length < 1 || viz.traces.length > MAX_TRACES) errors.push(`${at}: 1 to ${MAX_TRACES} traces`);
    viz.traces.forEach((t, ti) => {
      (TRACE_NEEDS[t.type] ?? [])
        .filter((k) => t[k] === undefined || (Array.isArray(t[k]) && (t[k] as string[]).length === 0))
        .forEach((k) => errors.push(`${at}: trace ${ti} (${t.type}) needs "${k}"`));
      const legacy = [t.x, t.y, t.z, t.labels, t.values, t.r, t.theta, t.splitBy, ...(Array.isArray(t.path) ? t.path : [])].filter((r): r is string => typeof r === "string" && !!r);
      const refs = [...legacy, ...fieldRefs(t)];
      if (!refs.length) errors.push(`${at}: trace ${ti} (${t.type}) binds no data: use {"field": "<query field>"} where Plotly expects arrays`);
      refs.filter((r) => !selected.has(r)).forEach((r) => errors.push(`${at}: trace ${ti} references "${r}" which is not in the query`));
      if (t.splitBy && !q.dimensions.includes(t.splitBy)) errors.push(`${at}: splitBy "${t.splitBy}" must be a query dimension`);
    });
  }

  return {
    ...w,
    id: clean(w.id, 40)?.replace(/[^a-zA-Z0-9_-]/g, "") || `w${index}`,
    title: clean(w.title, 80) ?? "",
    subtitle: clean(w.subtitle, 160),
    query: {
      ...q,
      last: q.last ? { n: clamp(q.last.n, 1, q.last.unit === "day" ? 366 : 60), unit: q.last.unit } : undefined,
      limit: q.limit === undefined ? undefined : clamp(q.limit, 1, 5000),
    },
    viz:
      viz.kind === "chart"
        ? {
            ...viz,
            traces: viz.traces.slice(0, MAX_TRACES).map((t) => ({
              ...(sanitizePlotly(t) as typeof t),
              type: t.type,
              name: clean(t.name, 40),
              hole: t.hole === undefined ? undefined : Math.min(0.8, Math.max(0, t.hole)),
            })),
            layout: viz.layout && { ...(sanitizePlotly(viz.layout) as typeof viz.layout), xTitle: clean(viz.layout.xTitle, 60), yTitle: clean(viz.layout.yTitle, 60) },
          }
        : viz,
  };
};

export const validateDashboard = (input: unknown): Validation => {
  const parsed = dashboardSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.slice(0, 20).map((i) => `${i.path.join(".")}: ${i.message}`) };
  const d = parsed.data;
  const errors: string[] = [];
  if (d.widgets.length < 1 || d.widgets.length > MAX_WIDGETS) errors.push(`1 to ${MAX_WIDGETS} widgets`);
  const widgets = d.widgets.slice(0, MAX_WIDGETS).map((w, i) => checkWidget(w, i, errors));
  const ids = new Set<string>();
  const unique = widgets
    .filter((w): w is Widget => w !== null)
    .map((w, i) => {
      const id = ids.has(w.id) ? `${w.id}_${i}` : w.id;
      ids.add(id);
      return { ...w, id };
    });
  if (errors.length) return { ok: false, errors };
  return { ok: true, dashboard: { title: clean(d.title, 80) ?? "Dashboard", description: clean(d.description, 240) ?? "", widgets: unique } };
};

// Single-widget gate used while streaming: each widget is checked the moment it is complete.
export const validateWidget = (input: unknown, index: number): { ok: true; widget: Widget } | { ok: false; errors: string[] } => {
  const parsed = widgetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.slice(0, 8).map((i) => `widgets[${index}].${i.path.join(".")}: ${i.message}`) };
  const errors: string[] = [];
  const widget = checkWidget(parsed.data, index, errors);
  return widget && !errors.length ? { ok: true, widget } : { ok: false, errors };
};

export const cleanText = (s: string | undefined, max: number) => clean(s, max) ?? "";
