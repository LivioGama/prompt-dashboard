// Design-system tokens consumed by the Plotly figure builder. The model never
// sees or sets any of this: brand consistency is enforced at render time.

export type ChartTheme = {
  surface: string;
  text: string;
  textMuted: string;
  grid: string;
  axis: string;
  series: readonly string[];
  sequential: readonly string[];
  font: string;
};

const FONT = "Manrope, ui-sans-serif, system-ui, sans-serif";

export const LIGHT: ChartTheme = {
  surface: "#fcfcfb",
  text: "#0b0b0b",
  textMuted: "#52514e",
  grid: "#ecebe8",
  axis: "#d6d5d0",
  series: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"],
  sequential: ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"],
  font: FONT,
};

export const DARK: ChartTheme = {
  surface: "#0b0f1a",
  text: "#f0f0f5",
  textMuted: "rgba(255,255,255,0.55)",
  grid: "rgba(255,255,255,0.06)",
  axis: "rgba(255,255,255,0.12)",
  series: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#0ca30c", "#9085e9", "#e66767"],
  sequential: ["#0d366b", "#184f95", "#256abf", "#3987e5", "#6da7ec", "#9ec5f4", "#cde2fb"],
  font: FONT,
};

// The playground is dark-only (Ship Fast cockpit): one validated dark palette.
export const CHART_THEME = DARK;
