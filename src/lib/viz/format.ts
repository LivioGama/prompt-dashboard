import dayjs from "dayjs";
import type { Format } from "@/lib/data/catalog";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const formatValue = (v: number, format?: Format, short = true) => {
  const n = short && Math.abs(v) >= 10000 ? compact.format(v) : full.format(v);
  switch (format) {
    case "currency":
      return `CHF ${n}`;
    case "percent":
      return `${(v * 100).toFixed(1)}%`;
    case "decimal":
      return v.toFixed(2);
    case "hours":
      return `${v.toFixed(1)} h`;
    case "minutes":
      return `${v.toFixed(1)} min`;
    case "celsius":
      return `${v.toFixed(1)} °C`;
    case "mm":
      return `${v.toFixed(1)} mm`;
    case "kmh":
      return `${v.toFixed(0)} km/h`;
    case "score":
      return `${v.toFixed(2)} / 5`;
    default:
      return n;
  }
};

// Plotly d3-format strings for axes and hovers, same semantics as formatValue.
export const plotlyFormat = (format?: Format) => {
  switch (format) {
    case "currency":
      return { tickprefix: "CHF ", tickformat: "~s", hover: "CHF %{V:,.0f}" };
    case "percent":
      return { tickprefix: "", tickformat: ".1%", hover: "%{V:.1%}" };
    case "decimal":
    case "score":
      return { tickprefix: "", tickformat: ".2f", hover: "%{V:.2f}" };
    case "hours":
    case "minutes":
    case "celsius":
    case "mm":
      return { tickprefix: "", tickformat: ".1f", hover: "%{V:.1f}" };
    default:
      return { tickprefix: "", tickformat: "~s", hover: "%{V:,.0f}" };
  }
};

export const formatDate = (iso: string, grain?: string) =>
  grain === "month" || grain === "quarter" ? dayjs(iso).format("MMM YYYY") : grain === "year" ? dayjs(iso).format("YYYY") : dayjs(iso).format("D MMM YYYY");
