// Open Plotly JSON from the model, made safe: any trace/layout attribute is allowed,
// but nothing can load external content, inject markup, or override the design system.

export type FieldRef = { field: string };

export const isFieldRef = (v: unknown): v is FieldRef =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1 && typeof (v as FieldRef).field === "string";

// External loads, tokens, executable-ish or global-template keys.
const BLOCKED = new Set([
  "images", "source", "href", "url", "urls", "accesstoken", "style", "template", "layers", "transforms", "geojson", "topojson",
  "__proto__", "constructor", "prototype",
]);
// Design system owns color and type: stripped unless the value is data-driven ({"field": ...}).
const THEMED = new Set([
  "color", "colors", "colorscale", "fillcolor", "bgcolor", "bordercolor", "linecolor", "gridcolor", "zerolinecolor", "colorway",
  "plot_bgcolor", "paper_bgcolor", "font", "textfont", "insidetextfont", "outsidetextfont", "tickfont", "titlefont", "hoverlabel",
]);

const MAX_DEPTH = 7;
const MAX_KEYS = 60;
const MAX_ITEMS = 64;

const cleanString = (key: string, s: string) => {
  const templated = /template$|format$/i.test(key);
  const kept = s.replace(/<br\s*\/?>/gi, "\u0001").replace(/<b>/gi, "\u0002").replace(/<\/b>/gi, "\u0003");
  const stripped = kept
    .replace(templated ? /[<>`\\]/g : /[<>{}`\\]/g, "")
    .replace(/javascript:|data:|vbscript:/gi, "")
    .replace(/\u0001/g, "<br>")
    .replace(/\u0002/g, "<b>")
    .replace(/\u0003/g, "</b>");
  return stripped.slice(0, 300);
};

export const sanitizePlotly = (value: unknown, key = "", depth = 0): unknown => {
  if (depth > MAX_DEPTH) return undefined;
  if (isFieldRef(value)) return { field: value.field.replace(/[^\w]/g, "").slice(0, 60) };
  if (typeof value === "string") return cleanString(key, value);
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "boolean" || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map((v) => sanitizePlotly(v, key, depth + 1)).filter((v) => v !== undefined);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, MAX_KEYS)) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,40}$/.test(k) || BLOCKED.has(k.toLowerCase())) continue;
      if (THEMED.has(k.toLowerCase()) && !isFieldRef(v)) continue;
      const s = sanitizePlotly(v, k, depth + 1);
      if (s !== undefined) out[k] = s;
    }
    return out;
  }
  return undefined;
};

export const fieldRefs = (value: unknown, acc: string[] = []): string[] => {
  if (isFieldRef(value)) acc.push(value.field);
  else if (Array.isArray(value)) value.forEach((v) => fieldRefs(v, acc));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => fieldRefs(v, acc));
  return acc;
};
