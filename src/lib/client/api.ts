import axios, { isAxiosError } from "axios";
import type { DataResponse } from "@/lib/data/types";
import type { GalleryEntry } from "@/lib/spec/gallery";
import type { Dashboard, Widget } from "@/lib/spec/schema";
import type { StreamEvent } from "@/lib/spec/stream";

export const http = axios.create({ baseURL: "/api", timeout: 300_000 });

export type GenerateBody = { prompt: string; edit?: { id: string; ownerKey: string; spec: Dashboard } };

export const fetchGallery = () => http.get<{ dashboards: GalleryEntry[] }>("/dashboards").then((r) => r.data.dashboards);

export const deleteDashboard = (id: string) => http.delete(`/dashboards/${id}`);

export const fetchWidgetData = (widget: Widget) =>
  http.post<DataResponse>("/data", { title: "w", description: "", widgets: [widget] }).then((r) => r.data.results[widget.id]);

// NDJSON over XHR: axios exposes the growing responseText on each progress tick.
export const streamGenerate = async (body: GenerateBody, onEvent: (e: StreamEvent) => void) => {
  let offset = 0;
  const drain = (text: string, final: boolean) => {
    const end = final ? text.length : text.lastIndexOf("\n") + 1;
    if (end <= offset) return;
    text
      .slice(offset, end)
      .split("\n")
      .filter((l) => l.trim())
      .forEach((line) => {
        try {
          onEvent(JSON.parse(line) as StreamEvent);
        } catch {
          /* partial line, ignored */
        }
      });
    offset = end;
  };
  const res = await http.post<string>("/generate", body, {
    responseType: "text",
    transformResponse: (d) => d,
    onDownloadProgress: (e) => drain(((e.event as ProgressEvent | undefined)?.target as XMLHttpRequest | undefined)?.responseText ?? "", false),
  });
  drain(res.data, true);
};

export const errorMessage = (error: unknown) =>
  isAxiosError<{ error?: string }>(error) ? (error.response?.data?.error ?? error.message) : error instanceof Error ? error.message : "Something went wrong";
