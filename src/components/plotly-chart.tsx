"use client";

import type { Data, Layout } from "plotly.js";
import { usePlotly } from "@/hooks/use-plotly";

export const PlotlyChart = ({ figure }: { figure: { data: Data[]; layout: Partial<Layout> } }) => {
  const ref = usePlotly(figure);
  return <div ref={ref} className="draw absolute inset-0" />;
};
