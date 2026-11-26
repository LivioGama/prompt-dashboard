import type { Data, Layout } from "plotly.js";
import { useEffect, useRef } from "react";

const loadPlotly = () => import("plotly.js-dist-min").then((m) => m.default);

export const usePlotly = (figure: { data: Data[]; layout: Partial<Layout> } | null) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !figure) return;
    let cancelled = false;
    loadPlotly().then((Plotly) => {
      if (!cancelled) Plotly.react(el, figure.data, { ...figure.layout, autosize: true }, { displayModeBar: false, responsive: true });
    });
    return () => {
      cancelled = true;
    };
  }, [figure]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => loadPlotly().then((Plotly) => (el as HTMLDivElement & { data?: unknown }).data && Plotly.Plots.resize(el)));
    observer.observe(el);
    return () => {
      observer.disconnect();
      loadPlotly().then((Plotly) => Plotly.purge(el));
    };
  }, []);

  return ref;
};
