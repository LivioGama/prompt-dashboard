import "server-only";
import dayjs, { type Dayjs } from "dayjs";
import { getTable, type Measure, type TimeGrain } from "./catalog";
import { loadRows } from "./sources";
import type { Column, QueryResult, Row } from "./types";
import type { Query, Widget } from "@/lib/spec/schema";


const bucket = (d: Dayjs, grain: TimeGrain) => {
  if (grain === "week") return d.subtract((d.day() + 6) % 7, "day").format("YYYY-MM-DD");
  if (grain === "quarter") return d.month(Math.floor(d.month() / 3) * 3).date(1).format("YYYY-MM-DD");
  if (grain === "day") return d.format("YYYY-MM-DD");
  return d.startOf(grain).format("YYYY-MM-DD");
};

const aggregate = (rows: Row[], m: Measure) => {
  const num = (f: string) => rows.reduce((s, r) => s + Number(r[f] ?? 0), 0);
  if (m.agg.type === "sum") return num(m.agg.field);
  if (m.agg.type === "avg") return rows.length ? num(m.agg.field) / rows.length : 0;
  const den = num(m.agg.den);
  return den ? (num(m.agg.num) / den) * (m.agg.scale ?? 1) : 0;
};

const windowOf = (rows: Row[], timeField: string, q: Query, shift: number) => {
  if (!q.last) return rows;
  const max = rows.reduce((acc, r) => (String(r[timeField]) > acc ? String(r[timeField]) : acc), "");
  const end = dayjs(max).subtract(shift * q.last.n, q.last.unit);
  const start = end.subtract(q.last.n, q.last.unit);
  return rows.filter((r) => {
    const t = dayjs(String(r[timeField]));
    return t.isAfter(start) && !t.isAfter(end);
  });
};

const run = (all: Row[], q: Query, shift = 0) => {
  const table = getTable(q.table)!;
  const timeField = table.timeDimension;
  const grain = (q.grain ?? table.nativeGrain) as TimeGrain;
  const measures = q.measures.map((n) => table.measures.find((m) => m.name === n)!);
  // Filter before windowing so "last N" anchors on the latest row that survives the filters
  // (e.g. observed weather only, not the forecast days).
  const matching = all.filter((r) =>
    (q.filters ?? []).every((f) => (f.op === "in" ? f.values.includes(String(r[f.field])) : !f.values.includes(String(r[f.field])))),
  );
  const filtered = windowOf(matching, timeField, q, shift);

  const groups = new Map<string, { key: Row; rows: Row[] }>();
  for (const r of filtered) {
    const key: Row = Object.fromEntries(
      q.dimensions.map((d) => [d, d === timeField ? bucket(dayjs(String(r[d])), grain) : String(r[d])]),
    );
    const id = JSON.stringify(key);
    const g = groups.get(id) ?? { key, rows: [] };
    g.rows.push(r);
    groups.set(id, g);
  }
  if (!q.dimensions.length && !groups.size) groups.set("{}", { key: {}, rows: [] });

  // Rolled-up time buckets cut by the window or by "today" would show fake dips: keep complete ones only.
  const rollup = q.dimensions.includes(timeField) && grain !== table.nativeGrain && filtered.length > 0;
  const dates = filtered.map((r) => String(r[timeField])).sort();
  const isComplete = (start: string) => {
    const unit = grain === "quarter" ? "month" : grain;
    const lastNative = dayjs(start).add(grain === "quarter" ? 3 : 1, unit).subtract(1, table.nativeGrain as "day" | "month");
    return start >= dates[0] && lastNative.format("YYYY-MM-DD") <= dates[dates.length - 1];
  };
  if (rollup) [...groups.entries()].filter(([, g]) => !isComplete(String(g.key[timeField]))).forEach(([id]) => groups.delete(id));

  const rows = [...groups.values()].map(({ key, rows: rs }) => ({
    ...key,
    ...Object.fromEntries(measures.map((m) => [m.name, Math.round(aggregate(rs, m) * 10000) / 10000])),
  }));

  const sortBy = q.sort?.by ?? (q.dimensions.includes(timeField) ? timeField : q.measures[0]);
  const dir = q.sort?.dir ?? (sortBy === timeField ? "asc" : "desc");
  rows.sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    const c = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
    return dir === "asc" ? c : -c;
  });
  return rows.slice(0, q.limit ?? 5000);
};

export const runWidgetQuery = async (w: Widget): Promise<QueryResult> => {
  const table = getTable(w.query.table)!;
  const all = await loadRows(table.name);
  const columns: Column[] = [
    ...w.query.dimensions.map((n) => {
      const d = table.dimensions.find((x) => x.name === n)!;
      return { name: n, label: d.label, role: "dimension" as const, time: d.kind === "time" };
    }),
    ...w.query.measures.map((n) => {
      const m = table.measures.find((x) => x.name === n)!;
      return { name: n, label: m.label, role: "measure" as const, time: false, format: m.format };
    }),
  ];
  const rows = run(all, w.query);
  // Only compare against a previous window the data fully covers, otherwise the delta is fake.
  const coversPrevious = (q: Query) => {
    if (!q.last) return false;
    const times = all.map((r) => String(r[table.timeDimension])).sort();
    const prevStart = dayjs(times[times.length - 1]).subtract(2 * q.last.n, q.last.unit);
    return !prevStart.isBefore(dayjs(times[0]).subtract(1, "day"));
  };
  const previous =
    w.viz.kind === "kpi" && w.viz.compare && !w.query.dimensions.length && coversPrevious(w.query)
      ? (run(all, w.query, 1)[0] as Record<string, number> | undefined)
      : undefined;
  return { columns, rows, previous, live: table.live };
};
