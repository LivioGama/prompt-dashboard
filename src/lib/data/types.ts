import type { Format } from "./catalog";

export type Row = Record<string, string | number>;
export type Column = { name: string; label: string; role: "dimension" | "measure"; time: boolean; format?: Format };
export type QueryResult = { columns: Column[]; rows: Row[]; previous?: Record<string, number>; live: boolean };
export type WidgetData = QueryResult | { error: string };
export type DataResponse = { results: Record<string, WidgetData>; generatedAt: string };
